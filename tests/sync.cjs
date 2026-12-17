// Produce ZIP fixtures in memory. No real clipboard or iCloud account is used.
const fs=require('node:fs'),zlib=require('node:zlib'),assert=require('node:assert/strict')
function zip(entries,method=8){
 const local=[],central=[]
 let pos=0
 for(const [path,data] of entries){
 const name=Buffer.from(path),raw=Buffer.from(data),packed=method?zlib.deflateRawSync(raw):raw
 const head=Buffer.alloc(30)
 head.writeUInt32LE(0x04034b50);head.writeUInt16LE(20,4);head.writeUInt16LE(2048,6)
 head.writeUInt16LE(method,8);head.writeUInt32LE(zlib.crc32(raw),14)
 head.writeUInt32LE(packed.length,18);head.writeUInt32LE(raw.length,22);head.writeUInt16LE(name.length,26)
 const record=Buffer.alloc(46)
 record.writeUInt32LE(0x02014b50);record.writeUInt16LE(20,4);head.copy(record,6,4)
 record.writeUInt32LE(pos,42)
 local.push(head,name,packed);central.push(record,name)
 pos+=head.length+name.length+packed.length
 }
 const end=Buffer.alloc(22)
 end.writeUInt32LE(0x06054b50)
 end.writeUInt16LE(entries.length,8);end.writeUInt16LE(entries.length,10)
 const index=Buffer.concat(central)
 end.writeUInt32LE(index.length,12);end.writeUInt32LE(pos,16)
 return Buffer.concat([...local,index,end])
}
module.exports=async({p,ev,click,wait,engine,root,log})=>{
 const out=process.env.STAGE_PROOFS
 const files=fs.readdirSync(root,{recursive:true}).filter(x=>fs.statSync(root+'/'+x).isFile()).map(x=>[root.split('/').pop()+'/'+x.replaceAll('\\','/'),fs.readFileSync(root+'/'+x)])
 if(process.env.STAGE_CSV)files.push([root.split("/").pop()+"/EasyJam-BPM.csv",fs.readFileSync(process.env.STAGE_CSV)])
 const packet=zip(files)
 const rev=await ev(()=>revision)
 const open=async()=>{await click('#syncNow');await p.waitForSelector('#pasteSync')}
 const select=buffer=>p.setInputFiles('#zipSync',{name:'Probe.zip',mimeType:'application/zip',buffer})
 const finish=async()=>{await click('#review33 .actions button');await wait(()=>!busy);await click('#review33 button')}
 await open()
 assert.equal(await p.getAttribute('.launchSync','href'),'shortcuts://run-shortcut?name=EasyJam%20Sync')
 if(out)await p.screenshot({path:out+'/'+engine+'-sync37.png'})
 await ev(text=>Object.defineProperty(navigator,'clipboard',{value:{readText:async()=>text},configurable:true}),packet.toString('base64').match(/.{1,76}/g).join('\n'))
 await click('#pasteSync')
 await p.waitForSelector('.lead')
 if(process.env.STAGE_CSV)assert.match(await p.innerText('#review33'),/BPM-Liste/)
 log('ZIP',await p.innerText('.lead'))
 assert.match(await p.innerText('.lead'),/216 unverändert/)
 await finish()
 assert.equal(await ev(()=>revision),rev)
 assert.match(await p.innerText('#syncTime'),/Paketabgleich/)
 await open()
 await ev(()=>Object.defineProperty(navigator,'clipboard',{value:{readText:async()=>{throw Error('Denied')}},configurable:true}))
 await click('#pasteSync')
 await p.fill('.syncPanel textarea',zip(files.map(([f,b])=>[f.slice(f.indexOf('/')+1),b]),0).toString('base64'))
 await p.waitForSelector('.lead')
 assert.match(await p.innerText('.lead'),/216 unverändert/)
 await finish()
 const badCRC=zip([['Set 1 Schlager/Test.txt','Am']],0)
 badCRC[30+Buffer.byteLength('Set 1 Schlager/Test.txt')]=12
 for(const data of [packet.subarray(0,200),badCRC,zip([['Root/../test.txt','oops']]),zip([['Falsch/Set 1/Test.txt','Am']])]){
 await open();const dialog=p.waitForEvent('dialog')
 await select(data);assert.match((await dialog).message(),/Keine Änderungen gespeichert/)
 await wait(()=>!busy);assert.equal(await ev(()=>revision),rev)
 }
 const title='1 Cordula Grün'
 const modified=files.map(([f,b])=>[f,f.endsWith(title+'.txt')?'TEST AKKORD':b])
 await open();await select(zip(modified))
 await click('#review33 button:nth-of-type(4)')
 await wait(()=>!busy)
 assert.equal(await ev(()=>revision),rev)
 await open();await select(zip(modified))
 await click('#review33 button')
 assert.match(await p.innerText('.lead'),/1 aktualisiert/)
 await finish()
 assert.equal(await ev(t=>Object.values(state.songs).find(s=>s.name===t).text,title),'TEST AKKORD')
 await click('#recover');await wait(()=>!busy)
 assert.notEqual(await ev(t=>Object.values(state.songs).find(s=>s.name===t).text,title),'TEST AKKORD')
 await ev(()=>{delete navigator.clipboard})
 log('Sync PASS')
}
