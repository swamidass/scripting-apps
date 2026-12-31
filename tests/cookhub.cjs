// Run with Node 22+ and TypeScript 5 installed. No vendor accounts required.
const ts=require(process.env.TS_COMPILER || "typescript"),fs=require("node:fs"),assert=require("node:assert/strict"),path=require("node:path")
const mem=new Map(),keys=new Map(),files=new Map(),notifications=[],calls=[],dialogs=[],answers=[]
let replies=[],clock=Date.now(),root,index=0,hooks=[],callbacks=[],refresh
const api=m=>({set:(k,v)=>{m.set(k,structuredClone(v));return true},get:k=>m.get(k)??null,contains:k=>m.has(k),remove:k=>m.delete(k)})
const Dialog={prompt:async()=>answers.shift(),actionSheet:async()=>answers.shift(),alert:async d=>dialogs.push(d),confirm:async()=>true}
const FileManager={isiCloudEnabled:true,iCloudDocumentsDirectory:"/icloud",removeSync:k=>files.delete(k),existsSync:k=>files.has(k),readAsStringSync:k=>files.get(k),readDirectorySync:k=>[...files.keys()].map(x=>x.slice(k.length)),writeAsStringSync:(k,v)=>files.set(k,v)}
function render(t,p,...kids){if(typeof t==="function")return t(p);return {t,p:p??{},kids:kids.flat().filter(Boolean)}}
const mock=new Proxy({
 fetch:async(url,init)=>{calls.push([url,init]);let [status,data]=replies.shift();return {status,json:async()=>data}},
 Navigation:{present(node){root=node;return new Promise(()=>{})},useDismiss(){return ()=>{}}},
 Notification:{schedule:async n=>{notifications.push(n);return true}},
 useState(v){const j=index++;if(!(j in hooks))hooks[j]=v;return [hooks[j],x=>hooks[j]=x]},
 useRef(v){return hooks[index++]??={current:v}},useEffect(fn){if(!callbacks.length)fn()}
},{get:(o,k)=>o[k]||k})
const mods={}
function load(name){
 if(name==="scripting")return mock
 if(mods[name])return mods[name]
 const file=name+(name==="./index"?".tsx":".ts")
 const source=fs.readFileSync(path.join(__dirname,"..","CookHub",file),"utf8")
 const r=ts.transpileModule(source,{fileName:file,compilerOptions:{jsx:2,module:1,target:7},reportDiagnostics:true})
 assert(!r.diagnostics.length)
 const e=mods[name]={}
 new Function("exports","require","React","Storage","Keychain","Dialog","FileManager","setInterval","TimeIntervalNotificationTrigger",r.outputText+(name==="./index"?";exports.view=Hub":""))(e,load,{createElement:render},api(mem),api(keys),Dialog,FileManager,fn=>callbacks.push(fn),class{constructor(p){Object.assign(this,p)}})
 return e
}
const devices=load("./devices"),journal=load("./journal")
const meater={data:{devices:[{id:"abc1234",temperature:{internal:60,ambient:100},cook:{name:"Roast",temperature:{target:70,peak:61},time:{elapsed:123,remaining:-1}},updated_at:Math.floor(clock/1000)},{id:"probe2",temperature:{internal:20,ambient:30},cook:null,updated_at:clock-180000}]}}
const fire=[{uuid:"dev",title:"Edge",channels:[{channel:1,channel_label:"Pit"}],latest_temps:[{channel:1,degreetype:2,temp:212,created:new Date(clock).toISOString()},{channel:2,temp:19,degreetype:1,created:new Date(clock).toISOString()}]}]
const pit={readings:[{id:"p",name:"Grill",unit:"F",value:257,target:275,at:clock}]}
const app=load("./index")
function paint(){index=0;root=app.view()}
function all(n){return !n?.kids?[]:[n,...n.kids.flatMap(all)]}
async function press(title,i=0){
 const b=all(root).filter(n=>n.p.title===title)[i];assert(b,title)
 b.p.action();await new Promise(r=>setImmediate(r));paint()
}
;(async()=>{
 assert.equal(devices.degrees(60,true),"140°F")
 assert.equal(devices.parse("MEATER",meater).length,2)
 assert.deepEqual(devices.parse("FireBoard",fire).map(r=>r.c),[100,19])
 assert.deepEqual(devices.parse("MEATER",{data:{devices:[]}}),[])
 assert.throws(()=>devices.parse("MEATER",{}))
 assert.throws(()=>devices.bridgeURL("http://example.com"))
 assert.throws(()=>devices.bridgeURL("https://user@example.com"))
 assert.equal(devices.parse("Pit Boss",pit)[0].target,135)
 replies.push([200,{data:{token:"secretA"}}],[200,meater])
 assert.equal(journal.devices().length,0)
 answers.push(1,"Probe","example@example.org","passwordA")
 await press("+ Add device")
 assert.equal(calls[1][1].headers.Authorization,"Bearer secretA")
 assert.equal(calls[0][0],"https://public-api.cloud.meater.com/v1/login")
 assert.equal(await calls[0][1].handleRedirect(),null)
 answers.push("Roast")
 await press("Start cook")
 assert.equal(journal.current().samples.length,1)
 replies.push([200,{key:"secretB"}],[200,fire]);answers.push(2,"Board","user","passwordB")
 await press("+ Add device")
 assert.equal(calls[3][1].headers.Authorization,"Token secretB")
 assert.equal(journal.current().samples.length,3)
 replies.push([200,pit],[200,pit]);answers.push(0,"Patio","https://bridge.example.org","secretC")
 await press("+ Add device")
 assert.equal(journal.current().samples.length,4)
 assert.equal(calls[4][1].headers.Authorization,"Bearer secretC")
 assert.equal(calls[4][0],"https://bridge.example.org/v1/readings")
 answers.push("Rest","20")
 await press("+ Timer")
 assert.equal(notifications[0].trigger.timeInterval,1200)
 answers.push("Wrapped");await press("+ Note")
 answers.push("Center","167");await press("Log manual temperature")
 assert.equal(journal.current().samples.at(-1).c,75)
 for(const d of journal.devices())mem.delete("cookhub.next."+d.id)
 replies.push([200,meater],[200,fire],[200,pit])
 callbacks[1]();await new Promise(r=>setImmediate(r));paint()
 assert.equal(journal.current().samples.length,5)
 replies.push([200,pit],[200,pit]);answers.push(0,"Second","https://second.example.org","secretD")
 await press("+ Add device")
 assert.equal(journal.current().samples.length,6)
 assert.equal(journal.devices().length,4)
 assert.equal(new Set(journal.current().samples.map(r=>r.id)).size,6)
 FileManager.isiCloudEnabled=false
 await press("Finish")
 assert.equal(journal.current().samples.length,6)
 FileManager.isiCloudEnabled=true
 await press("Finish")
 assert.equal(journal.current(),null);assert.equal(files.size,2)
 assert.equal(journal.recent()[0].notes[0].text,"Wrapped")
 assert(!/secret|password/.test(JSON.stringify([...mem,...files])))
 assert(!JSON.stringify([...keys]).includes("password"))
 answers.push(2);await press("Manage");assert.equal(keys.size,3)
 assert.equal(journal.devices().length,3)
 mem.clear()
 assert.equal((await journal.fromCloud(journal.historyFiles()[0])).samples.length,6)
 answers.push(3,"Oven");await press("+ Add device")
 assert.equal(journal.devices()[3].kind,"Manual")
 answers.push(0,"Kitchen oven");await press("Manage",3)
 assert.equal(journal.devices()[3].name,"Kitchen oven")
 for(const status of [401,403,429,503]){
   replies.push([status,{}]);await assert.rejects(devices.read("MEATER",{token:"x"}))
 }
 assert.equal(replies.length,0)
 console.log("PASS • multi-source sign-in, units, stale/offline data, timer, manual log, deduplication, Keychain, archive, iCloud, disconnect and HTTP errors")
})().catch(e=>{console.error(e);process.exit(1)})
