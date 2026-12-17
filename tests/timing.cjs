const assert = require("node:assert/strict"),
  fs = require("fs");
const read = (f) =>
  fs.readFileSync(__dirname + "/../docs/" + f + ".js", "utf8");
const Tempo = Function(
  "norm",
  "requireValid",
  read("catalog")+";"+read("tempo") + ";return Tempo",
)((s) => s.replace(/^\d+[. -]+/, ""), assert.ok);
const tap = Tempo.tap();
assert.equal(tap(0), null);
for (const time of [500, 1000, 1500, 2400, 2900, 3400, 3900]) tap(time);
assert.equal(tap(4400), 120);
assert.equal(tap(7000), null);
assert.equal(tap(7600), 100);
const x = Tempo.prepare({
  songs: {
    a: { name: "1 Example", text: "Artist: One\nTempo: 132" },
    b: { name: "2 Example", text: "Artist: Two\nBPM 88" },
    c: { name: "Medley", text: "138 BPM" },
    d: { name: "4 Example 132 BPM", text: "Interpret: One" },
  },
});
assert.notEqual(x.songs.a.tempoId, x.songs.b.tempoId);
assert.equal(x.songs.a.tempoId, x.songs.d.tempoId);
assert.equal(x.tempos[x.songs.c.tempoId].bpm, null);
assert.equal(x.tempos[x.songs.a.tempoId].bpm, 132);
assert.throws(() =>
  Tempo.prepare({ ...x, metroPrefs: { ...x.metroPrefs, volume: 200 } }),
);
console.log("Tap, metadata, variants, validation PASS");
for (const rate of [44100, 48000]) {
  const events = [];
  const harness = Function(
    "sampleRate",
    "AudioWorkletProcessor",
    "let currentFrame=0,Click;function registerProcessor(name,C){Click=C}\n" +
      read("click-worklet") +
      "\nreturn {Click,set:n=>currentFrame=n}",
  )(
    rate,
    class {
      constructor() {
        this.port = { postMessage: (data) => events.push(data) };
      }
    },
  );
  const cfg = {
    division: 3,
    beats: 2,
    bpm: 137,
    sound: "Holz",
    count: 2,
    accent: true,
  };
  const node = new harness.Click({ processorOptions: cfg });
  const out = new Float32Array(128),
    outputs = [[out]];
  const duration = 1800;
  let pulses = 0,
    prev = false,
    err = 0;
  for (let f = 0; f < duration * rate; f += 128) {
    harness.set(f);
    out.fill(0);
    node.process([], outputs);
    for (let i = 0; i < 128; i++) {
      const hit = out[i] !== 0;
      if (hit && !prev) {
        const target = rate * 0.04 + (pulses * rate * 60) / (137 * 3);
        err = Math.max(err, Math.abs(f + i - 1 - target));
        pulses++;
      }
      prev = hit;
    }
  }
  assert.equal(pulses, Math.ceil(((duration - 0.04) * 137 * 3) / 60));
  assert.ok(err < 1.01, err);
  assert.deepEqual(
    events.slice(0, 5).map((e) => [e.lead, e.beat]),
    [
      [4, 1],
      [3, 2],
      [2, 1],
      [1, 2],
      [0, 1],
    ],
  );
  assert.equal(events.length, 4110);
  node.port.onmessage({ data: { ...cfg, bpm: 98 } });
  for (let f = duration * rate; f < (duration + 2) * rate; f += 128) {
    harness.set(f);
    node.process([], outputs);
  }
  assert.equal(events[4110].bpm, 98);
  assert.ok(Math.abs(events[4111].time - events[4110].time - 60 / 98) < 1e-8);
  node.port.onmessage({ data: { stop: true } });
  assert.equal(node.process([], outputs), false);
  console.log(
    rate,
    "Hz",
    duration,
    "seconds",
    pulses,
    "clicks, max error",
    err.toFixed(5),
    "samples PASS",
  );
}
