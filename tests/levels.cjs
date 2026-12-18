const fs = require("fs"),
  assert = require("node:assert/strict");
function measure(file, sound, accent, boost) {
  const rate = 48000,
    read = fs.readFileSync(__dirname + "/" + file, "utf8");
  const run = Function(
    "AudioWorkletProcessor",
    "sampleRate",
    "let currentFrame=0,Click;function registerProcessor(name,C){Click=C}\n" +
      read +
      "\nreturn {Click,set:n=>currentFrame=n}",
  )(
    class {
      constructor() {
        this.port = { postMessage() {} };
      }
    },
    rate,
  );
  const n = new run.Click({
    processorOptions: {
      sound,
      accent,
      boost,
      bpm: 120,
      beats: 4,
      division: 1,
      count: 0,
      emphasis: 100,
      normal: 85,
    },
  });
  let peak = 0,
    sum = 0;
  for (let f = 0; f < rate * 0.25; f += 128) {
    const buf = new Float32Array(128);
    run.set(f);
    n.process([], [[buf]]);
    for (const x of buf) {
      peak = Math.max(peak, Math.abs(x));
      sum += x * x;
    }
  }
  return [peak, Math.sqrt(sum / (rate * 0.25))];
}
for (const sound of ["Holz", "Ping", "Tick"])
  for (const accent of [false, true]) {
    const prev = measure(
        "../../EasyJam_Stage_0.3.9/docs/click-worklet.js",
        sound,
        accent,
        false,
      ),
      legacy = measure("../docs/click-worklet.js", sound, accent, false),
      next = measure("../docs/click-worklet.js", sound, accent, true);
    assert.deepEqual(prev, legacy);
    assert.ok(next[0] < 1 && next[1] > prev[1]);
    const db = (v) => (20 * Math.log10(v)).toFixed(1);
    console.log(
      sound,
      accent ? "accent" : "normal",
      prev.map(db),
      next.map(db),
      db(next[1] / prev[1]),
    );
  }
