// Read standard UTF-8 ZIPs from Files or Shortcuts without sending the archive anywhere.
const StageSync = (() => {
 const MAX_ZIP=32*1024*1024, MAX_OUTPUT=64*1024*1024, MAX_ENTRIES=4096
 const invalid='Unvollständiges oder ungültiges ZIP. Bitte den Kurzbefehl erneut ausführen.'
 const sizeError='Paket zu groß. Bitte den Ordner direkt abgleichen.'
 const table=Uint32Array.from({length:256},(_,i)=>{
   for(let j=0;j<8;j++) i=i&1?0xedb88320^(i>>>1):i>>>1
   return i
 })
 function crc32(data){
   let crc=-1
   for(const c of data)crc=(crc>>>8)^table[(crc^c)&255]
   return (crc^-1)>>>0
 }
 function check(ok,msg=invalid){if(!ok)throw Error(msg)}
 function decode(text){
   check(typeof text==='string'&&text.length<MAX_ZIP*1.6,sizeError)
   const clean=text.replace(/\s+/g,'')
   check(clean.startsWith('UEsDB')&&clean.length<=Math.ceil(MAX_ZIP/3)*4,'Kein EasyJam-ZIP gefunden. Kopiere das Ergebnis der Base64-Aktion oder wähle eine ZIP-Datei.')
   let raw
   try{raw=atob(clean)}catch{throw Error(invalid)}
   const bytes=new Uint8Array(raw.length)
   for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i)
   return bytes
 }
 async function inflate(data,length){
   let stream
   try{stream=new DecompressionStream('deflate-raw')}
   catch{throw Error('ZIP-Entpacken wird hier nicht unterstützt. Nutze „Ordner abgleichen“.')}
   const reader=new Blob([data]).stream().pipeThrough(stream).getReader()
   const out=new Uint8Array(length)
   let pos=0
   try{
    while(true){
     const {value,done}=await reader.read()
     if(done)break
     check(pos+value.length<=length)
     out.set(value,pos);pos+=value.length
    }
    check(pos===length)
    return out
   }catch{await reader.cancel().catch(()=>{});throw Error(invalid)}
 }
 async function unzip(bytes){
   check(bytes.length<=MAX_ZIP,sizeError)
   const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength)
   function get(p,w){check(p>=0&&p+w<=bytes.length);return w===2?view.getUint16(p,true):view.getUint32(p,true)}
   const u16=p=>get(p,2),u32=p=>get(p,4)
   let end=bytes.length-22
   while(end>=Math.max(0,bytes.length-65557)&&(u32(end)!==0x06054b50||end+22+u16(end+20)!==bytes.length))end--
   check(end>=0&&u32(end)===0x06054b50&&u32(end+4)===0&&u16(end+8)===u16(end+10))
   const count=u16(end+10),directory=u32(end+16)
   check(count>0&&count<=MAX_ENTRIES&&directory+u32(end+12)===end)
   const decoder=new TextDecoder('utf-8',{fatal:true})
   const seen=new Set(),entries=[]
   let pos=directory,total=0
   for(let n=0;n<count;n++){
     check(pos+46<=end&&u32(pos)===0x02014b50)
     const flags=u16(pos+8),method=u16(pos+10),crc=u32(pos+16),packed=u32(pos+20),length=u32(pos+24),nameSize=u16(pos+28),offset=u32(pos+42)
     const start=pos+46
     pos=start+nameSize+u16(pos+30)+u16(pos+32)
     check(pos<=end&&nameSize>0&&nameSize<4096)
     let name
     try{name=decoder.decode(bytes.subarray(start,start+nameSize)).normalize('NFC')}catch{throw Error('Dateinamen sind nicht UTF-8. Bitte direkt per Ordner abgleichen.')}
     check(!/^[A-Za-z]:|^\/|\\|[\x00-\x1f]/.test(name)&&!name.split('/').some(x=>x==='..'||x==='.'),'Ungültiger Pfad im ZIP.')
     if(name.endsWith('/')||name.split('/').includes('__MACOSX'))continue
     const parts=name.split('/'),file=parts.at(-1)
     check(!parts.includes(''))
     check(!/\.icloud$/i.test(file),'iCloud-Dateien fehlen im Paket. Lade den Ordner in „Dateien“ vollständig herunter.')
     if(parts.some(x=>x.startsWith('.'))||ignored({name:file})||(!supported.test(file)&&!Catalog.accepts(file)))continue
     check(!seen.has(canonical(name)),'Doppelte Datei im ZIP: '+name)
     seen.add(canonical(name))
     check(!(flags&1)&&[0,8].includes(method),'Bitte ein unverschlüsseltes Standard-ZIP verwenden.')
     total+=length
     check(total<=MAX_OUTPUT&&length<=MAX_ZIP,sizeError)
     check(length>0,'Leere Datei: '+file+'. Bitte vor dem Abgleich prüfen.')
     check(offset+30<=directory&&u32(offset)===0x04034b50&&u16(offset+8)===method&&u16(offset+26)===nameSize)
     const dataAt=offset+30+nameSize+u16(offset+28)
     check(dataAt+packed<=directory&&bytes.subarray(start,start+nameSize).every((v,i)=>bytes[offset+30+i]===v))
     entries.push({name,packed,length,dataAt,method,crc})
   }
   check(pos===end)
   check(entries.length,'Keine unterstützten Songdateien im ZIP gefunden.')
   const files=[]
   for(const [i,e] of entries.entries()){
     const data=bytes.subarray(e.dataAt,e.dataAt+e.packed)
     const content=e.method===8?await inflate(data,e.length):data
     check(content.length===e.length&&crc32(content)===e.crc,'Datei beschädigt: '+e.name)
     if(!(i%12))$('busy').textContent='Prüfe Datei '+(i+1)+' von '+entries.length
     const name=e.name.split('/').pop()
     const type=({csv:'text/csv',txt:'text/plain',rtf:'application/rtf',png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',pdf:'application/pdf'})[name.split('.').pop().toLowerCase()]
     files.push({path:e.name,file:new File([content],name,{type})})
   }
   return files
 }
 function archivePaths(entries){
   const roots=[...new Set(state.sets.filter(s=>s.sourcePath&&s.sourceMode!=='single').map(s=>s.sourcePath.split('/')[0]))]
   const top=[...new Set(entries.map(e=>e.path.split('/')[0]))]
   const wrapped=top.length===1&&entries.every(e=>e.path.includes('/'))&&!/^set\s*\d+\b/i.test(top[0])
   let root=wrapped?top[0]:roots.length===1?roots[0]:null
   if(!root){
     root=prompt('Das ZIP enthält nur den Inhalt des Hauptordners. Wie heißt der gemeinsame Hauptordner in iCloud?')?.trim()
     if(!root)throw cancelled
     check(!/[\\/]/.test(root)&&root!=='.'&&root!=='..','Ungültiger Ordnername.')
   }
   if(roots.length)check(roots.some(r=>canonical(r)===canonical(root)),'Der Ordner „'+root+'“ passt nicht zum bisherigen Hauptordner. Bitte die Quelle des Kurzbefehls prüfen.')
   const list=entries.map(({path,file})=>{
     Object.defineProperty(file,'webkitRelativePath',{value:wrapped?path:root+'/'+path})
     return file
   })
   const setFiles=list.some(f=>f.webkitRelativePath.split('/').length>2)
   if(!setFiles&&state.sets.some(s=>s.sourcePath?.startsWith(root+'/')))throw Error('Die Unterordner fehlen. Übergib den Hauptordner direkt an „Archiv erstellen“.')
   return list
 }
 async function processPacket(input){
   return exclusive(async()=>{
    try{
     $('busy').textContent='Paket prüfen …'
     let bytes
     if(typeof input==='string')bytes=decode(input)
     else{check(input.size<=MAX_ZIP,sizeError);bytes=new Uint8Array(await input.arrayBuffer())}
     const entries=await unzip(bytes)
     const files=archivePaths(entries)
     const result=await songImport(files,state.sets.length?'all':'main','sync')
     return result
    }finally{$('busy').textContent='Bitte warten …'}
   })
 }
 function show(){
   if(busy||blocked||!initialized)return
   const panel=importPanel('iCloud-Abgleich')
   panel.classList.add('syncPanel')
   const close=()=>panel.closest('#review33')?.remove()
   const dismiss=btn33(panel,'×',close)
   dismiss.className='closeSync';dismiss.setAttribute('aria-label','Schließen')
   node(panel,'p','Gemeinsame Songs auf diesem iPad aktualisieren. Deine Notizen und Tabs bleiben lokal.','syncIntro')
   const setup=fold(panel,'Einmalig auf dem iPad einrichten')
   const steps=node(setup,'ol')
   for(const step of [
    'In „Kurzbefehle“ auf + tippen. Den Kurzbefehl genau EasyJam Sync nennen.',
    '„Ordner“ hinzufügen und den gemeinsamen iCloud-Hauptordner mit den Sets fest auswählen. Nicht „Jedes Mal fragen“ verwenden.',
    '„Archiv erstellen“ hinzufügen. Als Eingabe den Ordner aus Schritt 2 verwenden. Format ZIP, ohne Passwort.',
    '„Base64 codieren“ hinzufügen. Das Archiv codieren, möglichst ohne Zeilenumbrüche.',
    '„In Zwischenablage kopieren“ hinzufügen. Den Base64-Text kopieren und „Nur lokal“ aktivieren. Wenn möglich nach wenigen Minuten ablaufen lassen.',
    'Speichern und zu EasyJam zurückkehren. Jedes Bandmitglied wählt seinen eigenen Zugang zum geteilten Ordner.'
   ])node(steps,'li',step)
   const launch=node(panel,'a','1   EasyJam Sync starten','launchSync')
   launch.href='shortcuts://run-shortcut?name=EasyJam%20Sync'
   node(panel,'p','Nach dem Kopieren zu diesem Fenster zurückkehren.','syncHint')
   const paste=btn33(panel,'2   Paket einfügen und prüfen',async()=>{
    paste.disabled=true
    try{
     const text=await navigator.clipboard.readText()
     if(!panel.isConnected)return
     if(!text.trim().startsWith('UEsDB')){fallback('Kein ZIP-Text gefunden. Starte zuerst „EasyJam Sync“.');return}
     close();await processPacket(text)
    }catch{fallback('Gedrückt halten und „Einsetzen“ wählen.')}
    finally{paste.disabled=false}
   })
   paste.id='pasteSync';paste.className='primary'
   const manual=node(panel,'div');manual.hidden=true
   const hint=node(manual,'p')
   const field=node(manual,'textarea');field.placeholder='Hier den kopierten Text einsetzen';field.autocomplete='off';field.spellcheck=false
   function fallback(msg){manual.hidden=false;hint.textContent=msg;field.focus()}
   field.onpaste=e=>{
    const data=e.clipboardData?.getData('text/plain')
    if(data){e.preventDefault();close();processPacket(data)}
   }
   field.oninput=()=>{if(field.value.trim()){const data=field.value;field.value='';close();processPacket(data)}}
   const alt=node(panel,'div',null,'syncAlt')
   btn33(alt,'Manuell einsetzen',()=>fallback('Gedrückt halten und „Einsetzen“ wählen.'))
   const file=node(panel,'input');file.type='file';file.hidden=true;file.accept='.zip,application/zip';file.id='zipSync'
   file.onchange=()=>{const f=file.files[0];if(f){close();processPacket(f)}}
   btn33(alt,'ZIP auswählen',()=>file.click())
   btn33(alt,'Ordner auswählen',()=>{close();pickFolder(!!state.sets.length,!state.sets.length)})
   node(panel,'p','Der Kurzbefehl ersetzt die Zwischenablage. EasyJam liest sie erst auf deinen Tipp. Vor dem Speichern kannst du Änderungen prüfen.','syncHint')
 }
 return {show}
})()

