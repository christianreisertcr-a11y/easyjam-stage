// Plan against a private working copy. Only exclusive() may commit the completed plan.
const supported = /\.(txt|rtf|pdf|png|jpe?g)$/i;
const ignored = (f) => /^(?:~\$|\.|desktop\.ini$|thumbs\.db$)/i.test(f.name);
const canonical = (s) => s.normalize("NFC").toLowerCase();
function source(f, mode) {
  const [root, ...parts] = f.webkitRelativePath.split("/");
  if (!root || !parts.length)
    throw Error("Keine Ordnerpfade verfügbar. Bitte Einzeldateien auswählen.");
  parts.pop();
  if (mode === "single") return { name: root, path: root };
  const set = /^set\s*\d+\b/i.test(parts[0] || "");
  const name = set ? parts[0] : ["Sonstiges", ...parts].join(" / ");
  return { name, path: [root, ...(set ? [parts[0]] : parts)].join("/") };
}
function node(parent,tag,text,cls){
 const el=document.createElement(tag)
 if(text!=null)el.textContent=text
 if(cls)el.className=cls
 parent.append(el)
 return el
}
function fold(parent,label,lines=[]){
 const d=node(parent,'details')
 node(d,'summary',label)
 for(const line of lines)node(d,'div',line,'entry')
 return d
}
function choose(parent,title,value,change){
 const label=node(parent,'label',null,'pick')
 const box=node(label,'input');box.type='checkbox';box.checked=value
 box.onchange=()=>change(box.checked)
 node(label,'span',title)
 return box
}
function importPanel(title){
 const p=panel33(title);p.classList.add('importPanel')
 const panel=node(p,'div',null,'importBody')
 panel.append(p.querySelector('h2'))
 return panel
}
function closeImport(p,resolve,value){
 p.closest('#review33').remove()
 resolve(value)
}
function report33(title,lines){
 const p=importPanel(title)
 node(p,'p',lines[0],'lead')
 if(lines.length>1)fold(p,'Protokoll anzeigen',lines.slice(1))
 btn33(node(p,'div',null,'actions'),'Fertig',()=>p.closest('#review33').remove())
}
function review(title,lines,options=[],action="Änderungen speichern"){
 return new Promise(resolve=>{
 const p=importPanel(title)
 node(p,'p',lines[0],'lead')
 for(const entry of lines.slice(1).filter(t=>t.match(/^(BPM-Liste|Banddatei) · /)))node(p,'p',entry)
 const changes=lines.slice(1).filter(l=>/ – (neu|aktualisiert|beibehalten)$/.test(l))
 if(changes.length&&title==='Abgleich prüfen')fold(p,'Betroffene Songs · '+changes.length,changes).open=changes.length<=6
 const warnings=lines.slice(1).filter(l=>/mehrdeutig|fehlt,|keine passende|weitere gleichnamige|kein verknüpft/.test(l))
 if(warnings.length)fold(p,warnings.length+' Hinweise prüfen',warnings).className='warn'
 if(lines.length>1)fold(p,'Alle Einzelheiten',lines.slice(1))
 for(const [text,change,checked] of options)choose(p,text,checked,change)
 const bar=node(p,'div',null,'actions')
 btn33(bar,action,()=>closeImport(p,resolve,true))
 btn33(bar,'Abbrechen',()=>closeImport(p,resolve,false))
 })
}
function chooseFolders(files,lists,skipped,mode,first){
 return new Promise(resolve=>{
 const p=importPanel(first?'Bibliothek einrichten':'Songordner prüfen')
 const summary=node(p,'p','','lead')
 const grouped=new Map()
 for(const f of files){
 if(lists.includes(f))continue
 const name=mode==='files'?current()?.name||'Dateien':source(f,mode).name
 if(!grouped.has(name))grouped.set(name,[])
 grouped.get(name).push(f)
 }
 const selected=new Set(files.filter(f=>!lists.includes(f)))
 let submit
 function refresh(){
 summary.textContent=selected.size+' von '+files.length+' Dateien ausgewählt'
 submit.disabled=!selected.size
 }
 const sets=[...grouped].sort(([a],[b])=>a.localeCompare(b,'de',{numeric:true}))
 for(const other of [false,true]){
 const entries=sets.filter(([name])=>name.startsWith('Sonstiges')===other)
 if(!entries.length)continue
 const group=fold(p,(other?'Sonstiges':'Hauptsets')+' · '+entries.length+' Ordner')
 const boxes=[]
 const toggle=choose(group,'Alle auswählen',true,on=>{for(const box of boxes){box.checked=on;box.onchange()}})
 for(const [name,items] of entries){
 const box=choose(group,name.replace(/^Sonstiges \/ /,'')+' · '+items.length,true,on=>{
 for(const f of items)if(on)selected.add(f);else selected.delete(f)
 toggle.checked=boxes.every(b=>b.checked);toggle.indeterminate=!toggle.checked&&boxes.some(b=>b.checked)
 refresh()
 })
 boxes.push(box)
 }
 }
 if(lists.length){
 const d=fold(p,'Listen-PDFs · '+lists.length+' optional')
 for(const f of lists)choose(d,f.name,false,on=>{if(on)selected.add(f);else selected.delete(f);refresh()})
 }
 if(skipped.length)fold(p,skipped.length+' Dateien ignoriert',skipped)
 const bar=node(p,'div',null,'actions')
 submit=btn33(bar,first?'Songs importieren':'Weiter',()=>closeImport(p,resolve,files.filter(f=>selected.has(f))))
 btn33(bar,'Abbrechen',()=>closeImport(p,resolve,null))
 refresh()
 })
}

async function songImport(list, mode, via) {
  const lines = [],
    groups = new Map(),
    options = [],
    skipped = [],
    known = new Set();
  let same = 0,
    changed = 0,
    acceptAll = false,
    sort = false;
  if(list.some(f=>/\.icloud$/i.test(f.name)))throw Error("Nicht alle Dateien sind lokal geladen. Bitte in Dateien zuerst herunterladen.");
  const tables=list.filter(f=>Catalog.accepts(f.name));
  if(tables.length>1)throw Error('Mehrere EasyJam-BPM.csv gefunden. Bitte nur eine Liste verwenden.');
  let filtered = list.filter((f) => {
    if(f.webkitRelativePath?.split("/").some(part=>part.startsWith(".")))return false;
    if(Catalog.accepts(f.name)||f.webkitRelativePath?.split("/").some(part=>canonical(part)==="protokolle für webapp"))return false;
    if (ignored(f) || !supported.test(f.name)) {
      skipped.push(f.name + " – temporär oder nicht unterstützt");
      return false;
    }
    return true;
  });
  const lists = filtered.filter(
    (f) => /\.pdf$/i.test(f.name) && /(?:set|song)[ _-]*list/i.test(f.name),
  );
  if(!filtered.length)throw Error("Keine Songdateien erhalten. Bitte den Hauptordner mit Sets auswählen.");
  const first=mode==='main'&&!state.sets.length
  if (mode==='main'||(lists.length&&mode!=='all')){
    filtered=await chooseFolders(filtered,lists,skipped,mode,first)
    if(!filtered)throw cancelled
  }else if(mode==='all'){
    filtered=filtered.filter(f=>!lists.includes(f)||state.sets.some(s=>canonical(s.sourcePath||'')===canonical(source(f,mode).path)&&s.ids.some(k=>state.songs[k].name===f.name.replace(/\.pdf$/i,''))))
  }
  let addedCount=0,updatedCount=0,missingCount=0
  if (mode === "files" && !current()) {
    const name = prompt("Name des neuen Sets");
    if (!name) throw cancelled;
    sid = crypto.randomUUID();
    state.sets.push({ id: sid, name, ids: [] });
  }
  for (const f of filtered) {
    const src =
      mode === "files" ? { name: current().name, path: "" } : source(f, mode);
    const id = canonical(src.path);
    if (!groups.has(id)) groups.set(id, { ...src, items: [] });
    groups.get(id).items.push(f);
  }
  const include = new Set()
  if(mode==='all'){
    const unknown=[...groups.values()].filter(g=>!state.sets.some(s=>
      s.sourcePath ? canonical(s.sourcePath)===canonical(g.path) || (s.sourceMode==='single'&&canonical(s.sourcePath)===canonical(g.path.split('/').at(-1))) :
      canonical(s.sourceFolder||s.name)===canonical(g.name)))
    if(unknown.length){
      const what=unknown.map(g=>[g.name+' · '+g.items.length+' Dateien',on=>on?include.add(g.path):include.delete(g.path),false])
      if(!await review('Weitere Ordner', ['Welche zusätzlichen Sets möchtest du aufnehmen? Ohne Auswahl werden nur bekannte Sets geprüft.'],what,'Weiter'))throw cancelled
    }
  }
  let processed=0; const plans = [],reordered=[];
  for (const { name, path, items } of groups.values()) {
    let candidates =
      mode === "files"
        ? [current()]
        : state.sets.filter((s) =>
            s.sourcePath
              ? canonical(s.sourcePath) === canonical(path) &&
                (!s.sourceMode ||
                  s.sourceMode === (mode === "single" ? "single" : "main"))
              : canonical(s.sourceFolder || s.name) === canonical(name),
          );
    if (!candidates.length && mode === "all" && path.includes("/")) {
      // Folders selected individually have no parent path in the File API.
      candidates = state.sets.filter(
        (s) =>
          s.sourceMode === "single" &&
          canonical(s.sourcePath) === canonical(path.split("/").at(-1)),
      );
    }
    if (candidates.length > 1 || candidates.some((s) => known.has(s.id)))
      throw Error("Mehrdeutige Set-Zuordnung für " + name);
    let set = candidates[0];
    if (!set) {
      if (mode === "all" && !include.has(path)) {
        skipped.push(
          path + " – kein verknüpftes Set (" + items.length + " Dateien)",
        );
        continue;
      }
      set = { id: crypto.randomUUID(), name, sourceFolder: name, ids: [] };
      state.sets.push(set);
      lines.push("Neues Set · " + name);
    }
    if (mode !== "files" && !(mode === "all" && set.sourceMode === "single")) {
      set.sourcePath = path;
      set.sourceMode = mode === "single" ? "single" : "main";
    }
    known.add(set.id);
    const incoming = new Set(),
      added = [];
    for (const f of items) {
      $("busy").textContent="Songs lesen · "+(++processed)+" / "+filtered.length+" · "+name;
      if(processed%12===1)await new Promise(r=>setTimeout(r,0));
      if(!f.size)throw Error("Leere Datei: "+f.name);
      const title = f.name.replace(/\.[^.]+$/, ""),
        ext = f.name.split(".").pop().toLowerCase();
      const matches = set.ids.filter(
        (k) => norm(state.songs[k].name) === norm(title),
      );
      const exact = matches.filter(
        (k) => canonical(state.songs[k].name) === canonical(title),
      );
      let k =
        exact.length === 1
          ? exact[0]
          : matches.length === 1
            ? matches[0]
            : null;
      if (!k && matches.length) {
        skipped.push(name + " · " + title + " – mehrdeutig");
        continue;
      }
      if (k && incoming.has(k)) {
        skipped.push(name + " · " + title + " – weitere gleichnamige Datei");
        continue;
      }
      k ??= set.id + ":" + crypto.randomUUID();
      incoming.add(k);
      const old = state.songs[k],
        data = await read(f);
      const sameContent=old&&old.ext===ext&&old.data.slice(old.data.indexOf(",")+1)===data.slice(data.indexOf(",")+1);
      if(sameContent&&old.name===title){
        same++;
        continue;
      }
      const next = {
        ...old,
        name: title,
        ext,
        data,
        text: /^(txt|rtf)$/.test(ext) ? await f.text() : null,
      };
      if (old && !sameContent && !acceptAll) {
        const choice = await compare33(
          set.name + " · " + title,
          old,
          next,
          songPreview,
        );
        if (choice === "cancel") throw cancelled;
        if (choice === "no") {
          lines.push(set.name + " · " + title + " – beibehalten");
          continue;
        }
        acceptAll = choice === "all";
      }
if(!old){added.push(k);addedCount++}else updatedCount++;
      state.songs[k] = next;
      changed++;
      lines.push(
        set.name + " · " + title + (old ? " – aktualisiert" : " – neu"),
      );
    }
    if (mode !== "files")
      for (const k of set.ids)
        if (!incoming.has(k)){
          missingCount++;lines.push(
            set.name +
              " · " +
              state.songs[k].name +
              " – fehlt, bleibt erhalten",
          );
    }
    const order = (a, b) =>
      (num(state.songs[a].name) ?? Infinity) -
        (num(state.songs[b].name) ?? Infinity) ||
      state.songs[a].name.localeCompare(state.songs[b].name, "de", {
        numeric: true,
      });
    set.ids.push(...added.sort(order));
    if(set.ids.some((k,i)=>i&&order(set.ids[i-1],k)>0)){reordered.push(set.name);plans.push(()=>set.ids.sort(order))}
  }
  if (mode === "all")
    for (const s of state.sets)
      if (!known.has(s.id))
        skipped.push(s.name + " – keine passende Quelle, unverändert");
  if (mode !== "files" && mode !== "all")
    state.sets.sort((a, b) =>
      a.name.localeCompare(b.name, "de", { numeric: true }),
    );
  const root=list[0]?.webkitRelativePath?.split('/')[0]||''
  if(via==="band")lines.unshift("Banddatei · Persönliche Daten bleiben lokal. Eine enthaltene BPM-Liste ersetzt die bisherigen Vorschläge.");
  if(tables.length){const previous=JSON.stringify(state.bpmTable);lines.unshift(await Catalog.apply(tables[0]));if(previous!==JSON.stringify(state.bpmTable))changed++}
  const summary=[(via==='sync'?root+' · ':'')+known.size+' Sets · '+addedCount+' neu · '+updatedCount+' aktualisiert · '+same+' unverändert'+(missingCount?' · '+missingCount+' fehlen':''),...skipped,...lines]
  if (!known.size) {
    report33("Keine passende Quelle", summary);
    return;
  }
  if(reordered.length)options.push([
    "Reihenfolge nach Dateinummern übernehmen · "+reordered.join(", "),
    (on) => (sort = on),
    false,
  ]);
  const noChange=mode==='all'&&!changed&&!reordered.length&&via!=='band'
  if(!first&&!(await review(mode==='all'?'Abgleich prüfen':'Import prüfen',summary,noChange?[]:options,noChange?'Prüfung abschließen':'Änderungen speichern')))throw cancelled;
  if (sort) plans.forEach((fn) => fn());
  return {
    title: mode==='all'?'Abgleich abgeschlossen':'Import abgeschlossen',check:mode==='all'||mode==='main'?{root,count:known.size,packet:via==="sync"}:null,
    lines: summary,
    view: mode === "files" ? "setview" : "home",
  };
}
function selected(input, fn) {
  const list = Array.from(input.files);
  if (list.length)
    exclusive(() => fn(list)).finally(() => {
      input.value = "";
    });
}
files.onchange = () => selected(files, (list) => songImport(list, "files"));
folder.onchange = () => {
  const mode = refreshAll ? "all" : bulkMain ? "main" : "single";
  refreshAll = bulkMain = false;
  if(Band.got(Array.from(folder.files)))selected(folder, (list) => songImport(list, mode));
};
function importTabs(input, all) {
  selected(input, async (list) => {
    const lines = await tabBulk(
      list.filter((f) => !ignored(f)),
      all,
    );
    if (lines.some((l) => l.includes(" – Fehler: ")))
      throw Error(lines.filter((l) => l.includes(" – Fehler: ")).join("\n"));

    return { title: "Tab-Import", lines, view: all ? "home" : "setview" };
  });
}
$("tabpack").onchange = () => {
  const all = document.body.classList.contains("home");
  importTabs($("tabpack"), all);
};
$("bulkTabs").onchange = () => importTabs($("bulkTabs"), true);
$("tabfile").onchange = () =>
  selected($("tabfile"), async ([f]) => {
    const k = key();
    if (!k || !supported.test(f.name)) throw Error("Song oder Dateityp fehlt");
    const ext = f.name.split(".").pop().toLowerCase();
    if (
      !confirm(
        f.name +
          " als Tab für " +
          song().name +
          " verwenden? Bisherige Tabs ersetzen?",
      )
    )
      throw cancelled;
    const notes = blocksFor(k).filter((b) => b.type === "text");
    (state.tabs ??= {})[k] = {
      ext,
      data: await read(f),
      text: /^(txt|rtf)$/.test(ext) ? await f.text() : null,
    };
    if (state.blocks) delete state.blocks[k];
    if (state.tabSources) delete state.tabSources[k];
    const blocks = ensureBlocks(k);
    for (const n of notes)
      if (!blocks.some((b) => b.type === "text" && b.text === n.text))
        blocks.push(n);
    return { view: "live" };
  });
