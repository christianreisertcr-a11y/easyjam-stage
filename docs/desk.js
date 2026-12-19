let extras=false
const mainSet=s=>/^(?:set\s*)?\d+/i.test(s.name.trim())
const pinned=s=>s.pinned??mainSet(s)
function library(other){extras=other;$('findSet').value='';renderHome();document.querySelector('.shelf').scrollTop=0}
const icons=['M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z','M3 5h7l2 3h9v12H3z','M12 5v14M5 12h14','M3 5h7l2 3h9v12H3z M12 11v6m-3-3h6','M3 7V4h7l2 3h9v3M4 20l-2-9h20l-2 9Z','M4 19l1-5L17 2l5 5L10 19z M14 5l5 5','M4 15v5h16v-5M12 3v12m-5-5 5 5 5-5','M4 5h16M4 10h16M4 15h16M4 20h16','M4 10a8 8 0 0 1 14-4l2 3m0-5v5h-5M20 14a8 8 0 0 1-14 4l-2-3m0 5v-5h5','M4 15v5h16v-5M12 3v12m-5-5 5 5 5-5','M4 15v5h16v-5M12 15V3m-5 5 5-5 5 5','M4 11a8 8 0 1 1 2 7M4 5v6h6M12 7v5l3 2']
document.querySelectorAll('#shelf,#other,#primaryLoad,#upload').forEach((b,i)=>b.insertAdjacentHTML('afterbegin','<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[[0,1,3,6][i]]+'"/></svg>'))
new MutationObserver(()=>{
 const ok=$('offlineState').textContent.includes('Offline bereit')
 $('health').textContent=ok?'Offline bereit':'Offline-Check'
 $('health').classList.toggle('ready',ok)
}).observe($('offlineState'),{childList:true})
function markChecked(info){
 try{
 if(info.reset)localStorage.removeItem('stage035-check')
 else localStorage.setItem('stage035-check',JSON.stringify({...info,time:Date.now()}))
 }catch{}
 showChecked()
}
function showChecked(){
 let check
 try{check=JSON.parse(localStorage.getItem('stage035-check'))}catch{}
 $('syncTime').textContent=check?(check.packet?'Letzter Paketabgleich · ':'Letzte Prüfung · ')+new Date(check.time).toLocaleString('de-DE',{dateStyle:'short',timeStyle:'short'})+' · '+check.count+' Sets':'Ordner noch nicht abgeglichen'
 if(check?.exportedAt)$('syncTime').textContent='Importdatei vom '+new Date(check.exportedAt).toLocaleString('de-DE')+' · '+check.count+' Sets'
 $('syncTime').title=check?.root||''
}
function renderHome(){
 $("hideChords").checked=!!state.hideChords;showChecked()
 const t=$('tiles'),query=$('findSet').value.trim().toLowerCase()
 t.replaceChildren()
 $('shelf').classList.toggle('selected',!extras);$('other').classList.toggle('selected',extras)
 $('pageTitle').textContent=extras?'Sonstiges':'Meine Sets'
 const other=state.sets.filter(s=>!mainSet(s)||!pinned(s))
 function card(title,top,sub,color,open,s){
 const c=document.createElement('div')
 c.className='cover';c.style.setProperty('--accent',color)
 const i=state.sets.indexOf(s)+1
 if(s)c.innerHTML='<svg class="wave" viewBox="0 0 180 72" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round">'+Array.from({length:42},(_,n)=>{let y=2+Math.abs(Math.sin(n*.18+i)*Math.cos(n*.48+i))*27;return '<path d="M'+n*4+' '+(36-y)+'v'+2*y+'"/>'}).join('')+'</svg>'
 const b=document.createElement('button');b.className='tile';b.onclick=open
 const num=document.createElement('span'),count=document.createElement('small')
 num.className='num';num.textContent=top;count.textContent=sub
 b.append(num,title,count);c.append(b);t.append(c)
 if(s){
 const active=pinned(s),star=document.createElement('button')
 star.className='star';star.textContent=active?'★':'☆';star.title=active?'Von Startseite nehmen':'Auf Startseite anzeigen'
 star.setAttribute('aria-label',star.title+' · '+s.name);star.setAttribute('aria-pressed',active)
 star.onclick=()=>{s.pinned=!active;persist();renderHome()}
 c.append(star)
 }
 }
 const colors=['#68edc0','#a4a1ff','#ffae79','#65c6ff','#ec93bd','#e7d578']
 for(const s of extras?other:state.sets.filter(pinned)){
 if(!s.name.toLowerCase().includes(query))continue
 const m=s.name.match(/^(?:set\s*)?(\d+)[\s.:_-]*(.*)/i),path=s.name.split(' / ')
 const title=m?.[2]||path.at(-1),top=m?'SET '+m[1].padStart(2,'0'):path.length>2?path.at(-2):'SET'
 card(title,top,s.ids.length+(s.ids.length===1?' Song':' Songs'),colors[state.sets.indexOf(s)%colors.length],()=>{sid=s.id;idx=0;view('setview');render()},s)
 }
 if(!extras&&state.sets.length&&!query)card('Sonstiges','ORDNER  ↗',other.length+' Sets','#9caac5',()=>library(true))
 if(!t.children.length){
 if(!state.sets.length&&!extras)t.innerHTML='<div class="empty"><i></i><h2>Dein erstes Set</h2><p>Wähle den gemeinsamen iCloud-Ordner oder eine Importdatei der Band.</p><button class="primary" onclick="Band.show()">Hauptordner laden</button><button onclick="document.getElementById(&quot;bandFile&quot;).click()">Importdatei laden</button></div>'
 else t.textContent=query?'Kein Set gefunden.':'Hier sind noch keine weiteren Sets.'
 }
 if(extras){const b=document.createElement('button');b.textContent='‹ Meine Sets';b.onclick=()=>library(false);t.prepend(b);b.style.gridColumn='1/-1';b.style.justifySelf='start'}
}
let inkOn=false,typing=false,split=innerWidth>600,tz=1,inkRedo=[],mode='pen',color='#da3038',activeKey,undo=[],activeStroke=null
function pageFor(k){
 state.pages??={}
 return state.pages[k]??={ink:[],height:0,z:1}
}
let splitChosen=false
function toggleNotes(){
 splitChosen=true
 split=!split
 $('divider').hidden=$('notearea').hidden=!split
 $('noteButton').setAttribute('aria-pressed',split)
 if(split){fitText();sizePad()}
}
function openPage(){
 const k=key()
 if(!splitChosen)split=innerWidth>600
 Player.sync(k); Metro.sync()
 $('songtitle').textContent=song()?.name||'Kein Song'
 if(activeKey!==k){undo=[];inkRedo=[];typing=inkOn=false;activeKey=k;activeStroke=null}
 $('notes').value=state.notes[k]||''
 tz=state.pages?.[k]?.z||1
 $('notearea').style.width=(state.splitWidth||41)+'%'
 $('divider').hidden=$('notearea').hidden=!split||!k
 $('noteButton').setAttribute('aria-pressed',split)
 renderSheet()
 renderTabs()
 for(const el of [$('sheet'),$('tabview')])restorePosition(el,k)
}
function fitText(){
 const el=$('notes')
 el.hidden=!typing&&!el.value
 el.readOnly=!typing
 if(!el.hidden){el.style.height='auto';el.style.height=Math.max(typing?135:45,el.scrollHeight+3)+'px'}
}
function editInline(){
 if(!key())return
 inkOn=false;typing=!typing
 controls();fitText()
 if(typing){$('tabview').scrollTop=0;$('notes').focus()}
 else $('notes').blur()
 sizePad()
}
$('notes').oninput=()=>{
 if(!key())return
 state.notes[key()]=$('notes').value;fitText();sizePad();syncNotes();persist()
}
function controls(){
 $('typeBtn').textContent=typing?'Fertig':'Bearbeiten'
 $('typeBtn').setAttribute('aria-pressed',typing)
 $('inkButton').setAttribute('aria-pressed',inkOn)
 $('paper').classList.toggle('drawing',inkOn)
 $('inkTools').hidden=!inkOn
}
function toggleInk(){inkOn=!inkOn;typing=false;fitText();controls();sizePad()}
function sizePad(){
 const pad=$('parts').querySelector('.pad')
 if(!pad||!pad.clientWidth)return
 const h=Math.max(880,state.pages?.[key()]?.height||0,Math.ceil($('tabview').clientHeight*1000/pad.clientWidth))
 pad.style.aspectRatio='1000 / '+h
 pad.firstChild.setAttribute('viewBox','0 0 1000 '+h)
}
const svgNS='http://www.w3.org/2000/svg'
function paintStroke(svg,s){
 let path=document.createElementNS(svgNS,'polyline')
 path.setAttribute('stroke',s.color);path.setAttribute('fill','none')
 path.setAttribute('stroke-width',s.mode==='marker'?23:5)
 path.setAttribute('stroke-opacity',s.mode==='marker'?.34:1)
 path.setAttribute('stroke-linecap','round');path.setAttribute('stroke-linejoin','round')
 path.setAttribute('points',s.points.map(p=>p.join(',')).join(' '))
 svg.append(path);return path
}
function layer(box,ink,height){
 const svg=document.createElementNS(svgNS,'svg');box.classList.add('surface')
 svg.setAttribute('viewBox','0 0 1000 '+height);svg.setAttribute('preserveAspectRatio','none')
 box.append(svg);for(const s of ink)paintStroke(svg,s)
 const pad=box.classList.contains('pad')
 function point(e){
 const r=svg.getBoundingClientRect(),h=svg.viewBox.baseVal.height
 return [Math.max(0,Math.min(1000,(e.clientX-r.left)*1000/r.width)),Math.max(0,Math.min(h,(e.clientY-r.top)*h/r.height))]
 }
 function erase(p){
 const i=ink.findIndex(s=>s.points.some(a=>Math.hypot(a[0]-p[0],a[1]-p[1])<26))
 if(i<0)return
 const [s]=ink.splice(i,1);svg.children[i].remove();undo.push({ink,s,i,erase:true});inkRedo=[];persist()
 }
 svg.onpointerdown=e=>{
 if(!inkOn||activeStroke||e.pointerType==='touch'||e.button!==0)return
 e.preventDefault();svg.setPointerCapture(e.pointerId)
 const p=point(e)
 if(mode==='erase'){erase(p);return}
 const s={mode,color,points:[p,p]}
 activeStroke={id:e.pointerId,s,path:paintStroke(svg,s)}
 }
 svg.onpointermove=e=>{
 if(!svg.hasPointerCapture(e.pointerId))return
 if(mode==='erase'){erase(point(e));return}
 if(activeStroke?.id!==e.pointerId)return
 const p=point(e)
 activeStroke.s.points.push(p)
 const pt=svg.createSVGPoint();[pt.x,pt.y]=p;activeStroke.path.points.appendItem(pt)
 if(pad&&p[1]>svg.viewBox.baseVal.height-95){pageFor(key()).height=Math.ceil(p[1]+700);sizePad()}
 }
 svg.onpointercancel=svg.onlostpointercapture=svg.onpointerup=e=>{
 if(activeStroke?.id!==e.pointerId)return
 const s=activeStroke.s;activeStroke=null
 undo.push({ink,s,i:ink.length,erase:false});ink.push(s);inkRedo=[]
 if(pad)pageFor(key()).height=Math.max(pageFor(key()).height,...s.points.map(p=>p[1]+90))
 syncNotes();sizePad();persist()
 }
}
function historyStep(from,to,redo){
 const op=from.pop();if(!op)return
 if(op.erase!==redo)op.ink.splice(op.i,0,op.s);else op.ink.splice(op.i,1)
 to.push(op);renderTabs();persist()
}
for(const [label,fn] of [['Stift',()=>mode='pen'],['Marker',()=>mode='marker'],['Radierer',()=>mode='erase'],['Rot',()=>color='#da3038'],['Blau',()=>color='#185cc3'],['Schwarz',()=>color='#17191f'],['↶',()=>historyStep(undo,inkRedo,false)],['↷',()=>historyStep(inkRedo,undo,true)],['+ Platz',()=>{let p=pageFor(key());p.height=$('parts').querySelector('.pad svg').viewBox.baseVal.height+900;sizePad();persist();$('tabview').scrollBy(0,220)}]]){
 const b=btn33($('inkTools'),label,()=>{fn();if(label.length>1&&label!=='+ Platz')for(const el of $('inkTools').children)el.setAttribute('aria-pressed',el===b)})
 if(label==='Stift')b.setAttribute('aria-pressed','true')
}
function renderTabs(){
 const k=key(),v=$('parts');v.replaceChildren();controls()
 $('tabtitle').textContent=(song()?.name||'')+'  ·  '+Math.round(tz*100)+' %'
 $('paper').style.width=100*tz+'%';$('paper').style.fontSize=17*tz+'px'
 fitText()
 if(!k)return
 const page=pageFor(k)
 for(const b of ensureBlocks(k)){
 if(b.type!=='image'){drawBlocks(v,[b],tz);continue}
 if(b.title){let h=document.createElement('div');h.className='blocktitle';h.textContent=b.title;v.append(h)}
 let box=document.createElement('div'),im=new Image()
 box.style.width=(b.width||100)+'%';im.src=b.src;box.append(im);v.append(box)
 im.onload=()=>{if(box.isConnected)layer(box,b.ink??=[],1000*im.naturalHeight/im.naturalWidth)}
 }
 const pad=document.createElement('div');pad.className='pad';v.append(pad);layer(pad,page.ink,1000);sizePad()
}
new ResizeObserver(()=>{fitText();sizePad()}).observe($('tabview'))
div.addEventListener('pointerup',()=>{state.splitWidth=parseFloat($('notearea').style.width);persist()})

function restorePosition(el,k){
 const storageKey='stage035-'+el.id+'-'+k
 const save=()=>{try{localStorage.setItem(storageKey,JSON.stringify([el.scrollLeft,el.scrollTop]))}catch{}}
 let pos
 try{pos=JSON.parse(localStorage.getItem(storageKey))}catch{}
 const place=()=>{if(k===key()&&el.clientHeight)el.scrollTo(...(pos||[0,0]))}
 el.onscroll=()=>{if(k===key()&&el.clientHeight&&!gesture)save()}
 place()
 for(const im of el.querySelectorAll('img'))if(!im.complete)im.addEventListener('load',place,{once:true})
}
let gesture=null
const limit=z=>Math.max(.5,Math.min(4,Math.round(z*100)/100))
function startZoom(el,x,y){
 const r=el.getBoundingClientRect(),right=el.id==='tabview',z=right?tz:state.zoom[key()]||1
 const ax=x-r.left,ay=y-r.top
 const content=el.firstElementChild
 if(!content)return
 const target=document.elementFromPoint(x,y)?.closest('.word,pre,.surface,textarea')
 const anchor=target&&el.contains(target)?target:null
 const items=()=>el.querySelectorAll('.word,pre,.surface,textarea')
 const index=anchor?Array.from(items()).indexOf(anchor):-1
 const rect=anchor?.getBoundingClientRect()
 return {el,right,content,z,n:z,ax,ay,sx:el.scrollLeft+ax,sy:el.scrollTop+ay,index,items,fraction:rect?(y-rect.top)/Math.max(1,rect.height):0}
}
function endZoom(g){
 if(!g)return
 const {el,right,content,n,z,ax,ay,index,items,fraction}=g
 content.style.transform=''
 if(right){tz=pageFor(key()).z=n;renderTabs()}
 else {state.zoom[key()]=n;renderSheet()}
 const anchor=items()[index],r=anchor?.getBoundingClientRect()
 const y=r?r.top-el.getBoundingClientRect().top+el.scrollTop+r.height*fraction:g.sy*n/z
 el.scrollTo(g.sx*n/z-ax,y-ay)
 persist()
}
function adjust(right,value){
 if(!key())return
 const el=$(right?'tabview':'sheet'),r=el.getBoundingClientRect()
 const g=startZoom(el,r.left+r.width/2,r.top+r.height/2)
 if(g){g.n=limit(value);endZoom(g)}
}
function zoom(d){adjust(false,(state.zoom[key()]||1)+d)}
function tabZoom(d){adjust(true,tz+d)}
function resetZoom(){adjust(false,1)}
function fit(){
 let el=$('sheet'),t=el.firstElementChild
 if(!t)return
 const pre=[...t.querySelectorAll('pre')]
 const longest=Math.max(1,...pre.map(l=>l.textContent.length))
 adjust(false,pre.length?(el.clientWidth-48)/(longest*10.9):1)
}
const distance=([a,b])=>Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)
for(const el of [$('sheet'),$('tabview')]){
 el.addEventListener('touchstart',e=>{
 if(e.touches.length!==2||busy||!key()||activeStroke)return
 const [a,b]=e.touches
 if(!el.contains(a.target)||!el.contains(b.target))return
 e.preventDefault()
 gesture=startZoom(el,(a.clientX+b.clientX)/2,(a.clientY+b.clientY)/2)
 if(gesture)gesture.distance=Math.max(1,distance(e.touches))
 },{passive:false})
 el.addEventListener('touchmove',e=>{
 const g=gesture
 if(!g||g.el!==el||e.touches.length!==2)return
 e.preventDefault()
 g.n=limit(g.z*distance(e.touches)/g.distance)
 const r=g.content.getBoundingClientRect(),base=el.getBoundingClientRect()
 if(!g.content.style.transform)g.content.style.transformOrigin=(base.left+g.ax-r.left)+'px '+(base.top+g.ay-r.top)+'px'
 g.content.style.transform='scale('+g.n/g.z+')'
 },{passive:false})
 for(const name of ['touchend','touchcancel'])el.addEventListener(name,()=>{
 if(gesture?.el!==el)return
 const g=gesture;gesture=null;endZoom(g)
 })
 for(const name of ['gesturestart','gesturechange','gestureend'])el.addEventListener(name,e=>e.preventDefault(),{passive:false})
}

