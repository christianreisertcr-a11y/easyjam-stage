// Match only within the selected set or an unambiguous numbered source set.
function titleKey(t){
 return t.toLowerCase().replace(/^\s*\d+(?:\s*[.:–—-]\s*|\s+|(?=[a-z]))/,'').replace(/\([^()]*\)\s*$/,'').replace(/[-–]\s*tabs?\s*$/,'').normalize('NFD').replace(/ß/g,'ss').replace(/[^a-z0-9]/g,'')
}
function similarity(a,b){
 if(!a||!b)return 0
 if(a===b)return 1
 let prev=Array.from({length:b.length+1},(_,i)=>i)
 for(let i=0;i<a.length;i++){
 const row=[i+1]
 for(let j=0;j<b.length;j++)row.push(Math.min(row[j]+1,prev[j+1]+1,prev[j]+Number(a[i]!==b[j])))
 prev=row
 }
 return 1-prev[b.length]/Math.max(a.length,b.length)
}
function suggest(title,keys){
 const target=titleKey(title)
 const ranked=keys.map(k=>({k,score:similarity(target,titleKey(state.songs[k].name))})).sort((a,b)=>b.score-a.score)
 if(!ranked.length||ranked[0].score<.62||ranked[0].score===ranked[1]?.score)return {}
 return {k:ranked[0].k,exact:ranked[0].score===1}
}
async function pdfPages(bytes,handle){
 const lib=await import('./pdf.mjs')
 lib.GlobalWorkerOptions.workerSrc=new URL('./pdf.worker.mjs',location.href).href
 const job=lib.getDocument({data:bytes})
 try{
 const doc=await job.promise
 for(let i=1;i<=doc.numPages;i++){
 const p=await doc.getPage(i),vp=p.getViewport({scale:Math.min(2,1750/p.getViewport({scale:1}).width)}),c=document.createElement('canvas')
 c.width=vp.width;c.height=vp.height
 try{await p.render({canvasContext:c.getContext('2d'),viewport:vp}).promise;await handle(c,p,vp,i)}
 finally{p.cleanup();c.width=c.height=0}
 }
 }finally{await job.destroy()}
}
function cropBlock(canvas,top,end){
 const c=document.createElement('canvas')
 c.width=canvas.width;c.height=end-top
 c.getContext('2d').drawImage(canvas,0,top,c.width,c.height,0,0,c.width,c.height)
 const src=c.toDataURL();c.width=c.height=0
 return {type:'image',src,width:100,title:''}
}
async function sections(f,sets){
 const setNumber=f.name.match(/^set\s*0*(\d+)\b/i)?.[1]
 const scoped=setNumber?sets.filter(s=>s.name.match(/^(?:set\s*)?0*(\d+)\b/i)?.[1]===setNumber):[]
 const keys=[...new Set((scoped.length===1?scoped:sets).flatMap(s=>s.ids))]
 const base=f.name.replace(/\.[^.]+$/,''),ext=f.name.split('.').pop().toLowerCase()
 let rows=[],active={title:base,...suggest(base,keys)}
 if(ext==='pdf'){
 await pdfPages(await f.arrayBuffer(),async(c,p,vp,i)=>{
 const lines=pdfLines((await p.getTextContent()).items)
 const heads=[]
 for(const l of lines){
 const title=l.str.replace(/^(\d)\s+(\d)(?=\s*[-–—.])/,'$1$2')
 if(l.height<10||!/^\d{1,3}\s*[-–—.:)]\s*[^\d\s-]/.test(title))continue
 const y=Math.max(0,Math.floor(vp.convertToViewportPoint(l.x,l.y)[1]-l.height*vp.scale-6))
 if(y<c.height)heads.push({y,title,...suggest(title,keys)})
 }
 heads.sort((a,b)=>a.y-b.y)
 let top=0
 const cut=end=>{
 if(end-top<3)return
 rows.push({...active,source:f.name+' · S. '+i,b:cropBlock(c,top,end)})
 }
 for(const h of heads){
 if(h.y-top>100||top>0){
 const pixels=c.getContext('2d').getImageData(0,top,c.width,h.y-top).data
 if(pixels.some((x,j)=>j%4!==3&&x<210))cut(h.y)
 }
 active=h;top=h.y
 }
 cut(c.height)
 })
 }else if(supported.test(f.name)){
 const b=['txt','rtf'].includes(ext)?{type:'tab',text:ext==='rtf'?rtf(await f.text()).textContent:await f.text(),title:''}:{type:'image',src:await read(f),width:100,title:''}
 rows.push({...active,b,source:f.name})
 }
 return rows
}
function assign(rows,sets){
 return new Promise(resolve=>{
 const p=panel33('Tabs zuordnen'),bar=document.createElement('div')
 bar.className='actions';p.append(bar)
 const count=document.createElement('span')
 const refresh=()=>count.textContent=rows.filter(r=>r.k).length+' von '+rows.length+' zugeordnet'
 btn33(bar,'Zuordnung prüfen',()=>{p.remove();resolve(true)})
 btn33(bar,'Abbrechen',()=>{p.remove();resolve(false)})
 bar.append(count);refresh()
 const template=document.createElement('select')
 template.append(new Option('Überspringen',''))
 for(const s of sets){
 const g=document.createElement('optgroup');g.label=s.name
 for(const k of s.ids)g.append(new Option(s.name+' · '+state.songs[k].name,k))
 template.append(g)
 }
 rows.sort((a,b)=>Number(!!a.exact)-Number(!!b.exact))
 for(const r of rows){
 const d=document.createElement('div'),label=document.createElement('strong'),meta=document.createElement('small'),sel=template.cloneNode(true)
 d.className='mapRow';label.textContent=r.title;meta.textContent=r.source+' · '+(r.exact?'Titel erkannt':r.k?'Vorschlag prüfen':'Ziel auswählen')
 if(!r.exact)meta.style.color='#ffce79'
 sel.value=r.k||'';sel.onchange=()=>{r.k=sel.value;refresh()}
 d.append(meta,document.createElement('br'),label,document.createElement('br'),sel)
 if(r.b.type==='image'){const im=new Image();im.loading='lazy';im.src=r.b.src;im.onclick=()=>im.classList.toggle('large');d.append(im)}
 else drawBlocks(d,[r.b])
 p.append(d)
 }
 })
}
async function tabBulk(fs,all){
 const sets=all?state.sets:[current()].filter(Boolean)
 if(!sets.some(s=>s.ids.length))throw Error('Zuerst Songs importieren.')
 const rows=[],lines=[]
 for(const f of fs)rows.push(...await sections(f,sets))
 if(!rows.length)throw Error('Keine unterstützten Tabs gefunden.')
 if(!await assign([...rows],sets))throw cancelled
 const found=new Map()
 for(const r of rows){
 if(!r.k){lines.push(r.title+' – übersprungen');continue}
 if(!found.has(r.k))found.set(r.k,[])
 found.get(r.k).push(r.b)
 }
 state.tabSources??={}
 let allYes=false
 for(const [k,blocks] of found){
 const old=ensureBlocks(k),name=state.songs[k].name
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(blocks))))).join('-')
 if(state.tabSources[k]===hash&&old.some(b=>b.type!=='text')){lines.push(name+' – unverändert');continue}
 const annotated=old.some(b=>b.ink?.length)
 let choice=old.length&&(!allYes||annotated)?await compare33(name+(annotated?' · Markierungen vorhanden. Ergänzen behält sie.':''),old,blocks,(d,x)=>drawBlocks(d,x),true):'yes'
 if(choice==='cancel')throw cancelled
 if(choice==='no'){lines.push(name+' – beibehalten');continue}
 if(choice==='all')allYes=true
 if(annotated&&choice!=='add'&&!confirm('Markierte Tabs wirklich ersetzen? Die Markierungen auf diesen Bildern werden entfernt.'))throw cancelled
 state.blocks[k]=choice==='add'?[...old,...blocks]:[...blocks,...old.filter(b=>b.type==='text')]
 state.tabSources[k]=hash;lines.push(name+' · '+blocks.length+' Abschnitte')
 }
 return lines
}
