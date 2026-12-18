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
 const setNumber=(f.webkitRelativePath?.split('/').reverse().find(p=>/^set\s*\d+/i.test(p))||f.name).match(/^set\s*0*(\d+)\b/i)?.[1]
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
 const p=importPanel('Tabs zuordnen')
 p.classList.add('tabQueue')
 const targets=sets.flatMap(s=>s.ids.map(k=>({k,set:s.name,name:state.songs[k].name})))
 const names=new Map(targets.map(t=>[t.k,t.set+' · '+t.name]))
 const pending=()=>rows.filter(r=>!r.exact&&!r.checked)
 const picked=()=>rows.filter(r=>r.k)
 const lead=node(p,'p','','lead')
 const focus=node(p,'div',null,'focus')
 const all=fold(p,'Alle Ausschnitte')
 const find=node(all,'input');find.type='search';find.placeholder='Titel oder Set suchen'
 const listing=node(all,'div',null,'summaryList')
 const bar=node(p,'div',null,'actions')
 const ok=btn33(bar,'Zuordnung übernehmen',()=>closeImport(p,resolve,true))
 btn33(bar,'Abbrechen',()=>closeImport(p,resolve,false))
 function list(){
 listing.replaceChildren()
 const rowsBySource=new Map()
 for(const r of rows){
 const text=r.title+' '+(names.get(r.k)||'')+' '+r.source
 if(find.value&&!canonical(text).includes(canonical(find.value)))continue
 if(!rowsBySource.has(r.source))rowsBySource.set(r.source,[])
 rowsBySource.get(r.source).push(r)
 }
 for(const [src,items] of rowsBySource){
 node(listing,'small',src)
 for(const r of items){
 const b=btn33(listing,'',()=>show(r))
 node(b,'strong',r.title)
 node(b,'span',pending().includes(r)?'Prüfen':names.get(r.k)||'Übersprungen')
 }
 }
 if(!rowsBySource.size)node(listing,'p','Keine Treffer')
 }
 find.oninput=list
 function show(r=pending()[0]){
 focus.replaceChildren();all.open=false
 p.parentElement.scrollTop=0
 const open=pending().length
 const count=picked().length
 lead.textContent=open?(count-pending().filter(a=>a.k).length)+' zugeordnet · '+open+' zu prüfen':count+' von '+rows.length+' Ausschnitten für '+new Set(picked().map(a=>a.k)).size+' Songs'
 ok.hidden=!!r;ok.disabled=!count
 all.querySelector('summary').textContent='Alle '+rows.length+' Ausschnitte ansehen und ändern'
 list()
 if(!r)return
 const d=node(focus,'div',null,'mapRow')
 node(d,'small',r.source)
 node(d,'h3',r.title)
 const grid=node(d,'div',null,'mapGrid')
 const preview=node(grid,'div',null,'preview')
 if(r.b.type==='image'){
 const im=new Image();im.src=r.b.src;im.alt=r.title;preview.append(im)
 im.onclick=()=>im.classList.toggle('large')
 }else drawBlocks(preview,[r.b])
 const side=node(grid,'div')
 node(side,'small',r.k?'Vorschlag':'Noch kein Treffer')
 node(side,'strong',names.get(r.k)||'Song auswählen')
 const actions=node(side,'div',null,'decide')
 const commit=k=>{r.k=k;r.checked=true;show()}
 if(r.k)btn33(actions,'Passt',()=>commit(r.k)).className='primary'
 const other=btn33(actions,'Song suchen',()=>{search.hidden=false;paint();input.focus()})
 btn33(actions,'Überspringen',()=>commit(null))
 const search=node(side,'div');search.hidden=!!r.k
 const input=node(search,'input');input.type='search';input.placeholder='Song oder Set …'
 const results=node(search,'div',null,'matches')
 const paint=()=>{
 const terms=canonical(input.value).trim().split(/\s+/)
 const matches=targets.filter(t=>terms.every(x=>canonical(names.get(t.k)).includes(x)))
 results.replaceChildren()
 for(const t of matches){
 const b=btn33(results,'',()=>commit(t.k))
 node(b,'strong',t.name);node(b,'small',t.set)
 }
 if(!matches.length)node(results,'p','Kein Treffer')
 }
 input.oninput=paint
 if(!r.k){other.hidden=true;paint()}
 if(r.exact||r.checked)btn33(side,'Zurück',()=>show())
 }
 show()
 })
}
async function tabBulk(fs,all){
 const sets=all?state.sets:[current()].filter(Boolean)
 if(!sets.some(s=>s.ids.length))throw Error('Zuerst Songs importieren.')
 const rows=[],lines=[]
 for(const [i,f] of fs.entries()){
 $('busy').textContent='Tabs lesen · '+(i+1)+' / '+fs.length+' · '+f.name
 try{rows.push(...await sections(f,sets))}finally{$('busy').textContent='Bitte warten …'}
 }
 if(!rows.length)throw Error('Keine unterstützten Tabs gefunden.')
 if(rows.some(r=>!r.exact)&&!await assign([...rows],sets))throw cancelled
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
 return [found.size+' Songs geprüft · '+rows.filter(r=>!r.k).length+' Ausschnitte übersprungen',...lines]
}
