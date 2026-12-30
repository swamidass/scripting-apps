import { Notification, Navigation, Script, ScrollView, VStack, HStack, Spacer, Button, Text, Image, useState, useRef, useEffect } from "scripting"
import { sources, type Source, type Reading, type Access, login, read, message, degrees, isFresh, bridgeURL } from "./devices"
import { type Cook, current, recent, save, record, archive, exportCook } from "./journal"

const rust="#BA4922",green="#08746A"
const bg={style:"secondarySystemGroupedBackground" as const,shape:{type:"rect" as const,cornerRadius:18}}
const secret=(src:Source)=>"cookhub.access."+src
function access(src:Source):Access|null{
  const value=Keychain.get(secret(src))
  return value?JSON.parse(value):null
}
function clock(at:number){return new Date(at).toLocaleTimeString([], {hour:"numeric",minute:"2-digit"})}
function duration(seconds:number){
  const m=Math.floor(Math.max(0,seconds)/60)
  return m>=60?Math.floor(m/60)+"h "+m%60+"m":m+"m "+Math.floor(Math.max(0,seconds)%60)+"s"
}
function times(r:Reading){
  const t:string[]=[]
  if(r.elapsed!=null)t.push(duration(r.elapsed)+" elapsed")
  if(r.remaining!=null&&r.remaining>=0)t.push(duration(r.remaining)+" left")
  return t.join("   ·   ")
}
function Metric({title,value}:{title:string,value:string}){
  return <VStack alignment="leading" spacing={3} frame={{maxWidth:"infinity",alignment:"leading"}}>
    <Text font="caption" foregroundStyle="secondary">{title}</Text>
    <Text font="title3" fontWeight="semibold" monospacedDigit lineLimit={1} minScaleFactor={0.6}>{value}</Text>
  </VStack>
}
function ReadingView({r,f,now}:{key?:string,r:Reading,f:boolean,now:number}){
  const fresh=isFresh(r,now)
  return <VStack alignment="leading" spacing={9} padding={15} background={bg}>
    <HStack><Text font="headline">{r.name}</Text><Spacer/>
      <Text font="caption" foregroundStyle={fresh?green:rust}>{fresh?clock(r.at):r.at?"Stale · "+clock(r.at):"Time unknown"}</Text></HStack>
    <Text font={38} fontWeight="bold" foregroundStyle={fresh?"primary":"secondary"} monospacedDigit>{degrees(r.c,f)}</Text>
    {r.ambient!=null||r.target!=null||r.peak!=null?<HStack spacing={8}>
      {r.ambient!=null?<Metric title="Ambient" value={degrees(r.ambient,f)}/>:null}
      {r.target!=null?<Metric title="Target" value={degrees(r.target,f)}/>:null}
      {r.peak!=null?<Metric title="Peak" value={degrees(r.peak,f)}/>:null}
    </HStack>:null}
    {r.state?<Text font="subheadline" fontWeight="semibold">{r.state}</Text>:null}
    {times(r)?<Text font="footnote" foregroundStyle="secondary">{times(r)}</Text>:null}
  </VStack>
}
type Feed={rows:Reading[],note:string,connected:boolean,checked?:number,issue?:boolean}
type Timer={name:string,end:number}
const timerKey="cookhub.timers"
function listTimers(){return (Storage.get<Timer[]>(timerKey)??[]).filter(t=>t.end>Date.now())}
async function timer(){
  const name=(await Dialog.prompt({title:"Kitchen timer",placeholder:"Rest brisket"}))?.trim()
  if(!name)return
  const raw=await Dialog.prompt({title:name,message:"How many minutes?",placeholder:"15"})
  if(raw==null)return
  const seconds=Math.round(Number(raw)*60)
  if(!(seconds>=1&&seconds<=86400))return Dialog.alert({message:"Enter a duration between one second and 24 hours."})
  try{
    const ok=await Notification.schedule({title:"CookHub",body:name+" · Timer finished",
      trigger:new TimeIntervalNotificationTrigger({timeInterval:seconds,repeats:false})})
    if(ok===false)throw Error()
    Storage.set(timerKey,[...listTimers(),{name,end:Date.now()+seconds*1000}])
  }catch{await Dialog.alert({message:"Timer could not be scheduled. Check notification access for Scripting."})}
}
async function exportJournal(c:Cook){
  try{const file=exportCook(c);await Dialog.alert({title:"Saved to iCloud Drive",message:file+" in Scripting’s documents."})}
  catch{await Dialog.alert({message:"Saved locally. Enable iCloud Drive for Scripting and retry from History."})}
}
function Log({cook,f}:{cook:Cook,f:boolean}){
  const close=Navigation.useDismiss()
  const ids=Array.from(new Set(cook.samples.map(r=>r.id)))
  return <ScrollView><VStack alignment="leading" padding={18} spacing={15}>
    <HStack><Text font="title2" fontWeight="bold">{cook.title}</Text><Spacer/><Button title="Done" action={()=>close()}/></HStack>
    <Text foregroundStyle="secondary">{new Date(cook.started).toLocaleString()+" · "+cook.samples.length+" readings"}</Text>
    {ids.map(id=>{
      const rows=cook.samples.filter(r=>r.id===id),last=rows[rows.length-1]
      return <VStack key={id} alignment="leading" spacing={7} padding={14} background={bg}>
        <Text font="headline">{last.name}</Text>
        <HStack><Metric title="First" value={degrees(rows[0].c,f)}/><Metric title="Peak" value={degrees(rows.reduce((m,r)=>Math.max(m,r.c),-Infinity),f)}/><Metric title="Last" value={degrees(last.c,f)}/></HStack>
        {rows.slice(-6).reverse().map((r,i)=><Text key={String(i)} font="footnote">{clock(r.at)+"    "+degrees(r.c,f)+(r.ambient!=null?"    Ambient "+degrees(r.ambient,f):"")}</Text>)}
      </VStack>
    })}
    {cook.notes.map((n,i)=><Text key={String(i)}>{clock(n.at)+"  "+n.text}</Text>)}
    <Button title="Export full log to iCloud" action={()=>void exportJournal(cook)}/>
  </VStack></ScrollView>
}
const firstCook=current(),firstLogs=recent(),firstTimers=listTimers()
const firstFeeds:Partial<Record<Source,Feed>>={}
for(const src of sources){
  if(Keychain.contains(secret(src)))firstFeeds[src]={connected:true,rows:[],note:"Waiting for device refresh…"}
}
function Hub(){
  const close=Navigation.useDismiss()
  const [f,setF]=useState(Storage.get<boolean>("cookhub.F")??true)
  const [now,setNow]=useState(Date.now())
  const [feeds,setFeeds]=useState<Partial<Record<Source,Feed>>>(firstFeeds)
  const ref=useRef(feeds),busy=useRef(new Set<Source>()),alive=useRef(true)
  const [cook,setCook]=useState<Cook|null>(firstCook)
  const active=useRef(cook)
  const [timers,setTimers]=useState(firstTimers)
  const [warning,setWarning]=useState("")
  const [logs,setLogs]=useState(firstLogs)
  function write(c:Cook){
    try{save(c);active.current=c;setCook(c);setWarning("");return true}
    catch{setWarning("The journal could not be saved. Check available storage.");return false}
  }
  function publish(src:Source,feed:Feed){
    if(!alive.current)return
    ref.current={...ref.current,[src]:feed};setFeeds(ref.current)
    if(active.current&&feed.rows.length){
      const c=record(active.current,src,feed.rows,Date.now())
      if(c!==active.current)write(c)
    }
  }
  function cooldown(src:Source,ms:number){Storage.set("cookhub.next."+src,Date.now()+ms)}
  async function refresh(src:Source,manual=false){
    if(busy.current.has(src)||!alive.current)return
    if(!ref.current[src]?.connected)return
    const wait=(Storage.get<number>("cookhub.next."+src)??0)-Date.now()
    if(wait>0){
      if(manual)await Dialog.alert({message:"Next "+src+" refresh in "+Math.ceil(wait/1000)+" seconds."})
      return
    }
    busy.current.add(src)
    try{
      const key=access(src)
      if(!key)return
      cooldown(src,30000)
      const rows=await read(src,key)
      const note=rows.length?"":src==="MEATER"?"No online probes. Check Bluetooth and Cloud in MEATER. New probes may need a completed cloud cook.":"No current readings. Check that the device and probes are online."
      publish(src,{connected:true,rows,checked:Date.now(),note})
    }catch(e){
      const note=message(e)
      if(note.startsWith("Rate limited"))cooldown(src,300000)
      if(note.startsWith("Access denied"))cooldown(src,300000)
      publish(src,{connected:true,rows:[],note,issue:true})
    }finally{busy.current.delete(src)}
  }
  useEffect(()=>{
    alive.current=true
    const poll=()=>{for(const src of sources)void refresh(src)}
    poll()
    const t=setInterval(()=>setNow(Date.now()),1000),p=setInterval(poll,5000)
    return ()=>{alive.current=false;clearInterval(t);clearInterval(p)}
  },[])
  async function manage(src:Source){
    if(busy.current.has(src))return Dialog.alert({message:"Wait for the current refresh to finish."})
    if(Keychain.contains(secret(src))){
      const choice=await Dialog.actionSheet({title:src,actions:[{label:"Refresh"},{label:"Reconnect"},{label:"Disconnect",destructive:true}]})
      if(choice==null)return
      if(choice===0)return refresh(src,true)
      if(choice===2){
        if(busy.current.has(src))return
        if(!Keychain.remove(secret(src)))return Dialog.alert({message:"Could not remove this connection."})
        cooldown(src,0);publish(src,{connected:false,rows:[],note:""});return
      }
    }
    if(busy.current.has(src))return
    busy.current.add(src)
    try{
      let key:Access
      if(src==="Pit Boss"){
        const url=(await Dialog.prompt({title:"Pit Boss bridge",message:"Enter your CookHub bridge HTTPS address. This is not the grill IP or your Pit Boss account.",placeholder:"https://cook.example.org"}))?.trim()
        if(!url)return
        bridgeURL(url)
        const token=(await Dialog.prompt({title:"Bridge access token",message:"Use the token you created on your server.",obscureText:true}))?.trim()
        if(!token)return
        key={url,token}
        await read(src,key)
      }else{
        const name=(await Dialog.prompt({title:src+" Cloud",message:"Sign in directly with "+src+". Only the access token is saved in Keychain.",placeholder:src==="MEATER"?"Email":"Email or username"}))?.trim()
        if(!name)return
        const password=await Dialog.prompt({title:src+" password",obscureText:true})
        if(!password)return
        key=await login(src,name,password)
      }
      if(!Keychain.set(secret(src),JSON.stringify(key)))return Dialog.alert({message:"Could not save token to Keychain."})
      cooldown(src,0)
      publish(src,{connected:true,note:"Checking devices…",rows:[]})
    }catch(e){await Dialog.alert({title:src,message:message(e)});return}
    finally{busy.current.delete(src)}
    await refresh(src)
  }
  async function begin(){
    const title=(await Dialog.prompt({title:"Start a cook",placeholder:"Sunday roast",message:"Record connected sensors while CookHub is open. You can also enter readings by hand."}))?.trim()
    if(!title)return
    let c:Cook={title,started:Date.now(),samples:[],notes:[]}
    for(const src of sources)c=record(c,src,ref.current[src]?.rows??[],Date.now())
    write(c)
  }
  async function add(manual:boolean){
    const text=(await Dialog.prompt({title:manual?"Thermometer name":"Cook note",placeholder:manual?"Instant read":"Wrapped and returned to pit"}))?.trim()
    if(!text)return
    const value=manual?await Dialog.prompt({title:text,message:"Temperature in °"+(f?"F":"C")}):null
    if(manual&&(!value?.trim()||!Number.isFinite(Number(value))))return
    const c=active.current
    if(!c)return
    const at=Date.now()
    if(manual)write({...c,samples:[...c.samples,{id:"manual/"+text,name:text,at,c:f?(Number(value)-32)/1.8:Number(value),source:"Manual"}]})
    else write({...c,notes:[...c.notes,{text,at}]})
  }
  async function finish(){
    if(!await Dialog.confirm({title:"Finish cook?",message:"Save this log locally and export to iCloud Drive. Connected devices will keep running.",confirmLabel:"Finish"}))return
    if(!active.current)return
    const c={...active.current,ended:Date.now()}
    try{archive(c);active.current=null;setCook(null);setLogs(recent());await exportJournal(c)}
    catch{setWarning("Could not archive the cook. Your active log is still available.")}
  }
  return <ScrollView background="systemGroupedBackground"><VStack alignment="leading" spacing={16} padding={16} frame={{maxWidth:700}}>
    <HStack><Image systemName="flame.fill" font={24} foregroundStyle={rust}/><Text font="largeTitle" fontWeight="bold">CookHub</Text><Spacer/>
      <Button title={f?"°F":"°C"} action={()=>{Storage.set("cookhub.F",!f);setF(!f)}} buttonStyle="bordered"/>
      <Button title="Done" action={()=>close()}/></HStack>
    <VStack alignment="leading" spacing={12} padding={17} background={{style:"#123D3B",shape:{type:"rect",cornerRadius:20}}}>
      <HStack><Text font="title2" fontWeight="bold" foregroundStyle="#FFFFFF">{cook?.title||"Kitchen"}</Text><Spacer/>
        {cook?<Text foregroundStyle="#FFD198" monospacedDigit>{duration((now-cook.started)/1000)}</Text>:null}</HStack>
      {cook?<Button title={cook.samples.length+" readings · "+cook.notes.length+" notes  ›"} tint="#FFFFFF" action={()=>{void Navigation.present(<Log cook={cook} f={f}/>)}}/>:null}
      <HStack><Button title={cook?"Finish":"Start cook"} tint={rust} buttonStyle="borderedProminent" action={()=>void (cook?finish():begin())}/>
        <Button title="+ Timer" tint="#FFFFFF" action={()=>void timer().then(()=>setTimers(listTimers()))}/>
        {cook?<Button title="+ Note" tint="#FFFFFF" action={()=>void add(false)}/>:null}</HStack>
      {cook?<Button title="Log manual temperature" tint="#FFD198" action={()=>void add(true)}/>:null}
      {timers.filter(t=>t.end>now).map((t,i)=><HStack key={String(i)} foregroundStyle="#FFFFFF"><Text>{t.name}</Text><Spacer/><Text monospacedDigit>{duration((t.end-now)/1000)}</Text></HStack>)}
    </VStack>
    {warning?<Text foregroundStyle={rust}>{warning}</Text>:null}
    <Text font="title2" fontWeight="bold">Devices</Text>
    {sources.map(src=>{
      const feed=feeds[src],on=feed?.connected??false
      return <VStack key={src} alignment="leading" spacing={9}>
        <HStack><Text font="headline">{src}</Text><Spacer/>
          <Button title={on?"Manage":src==="Pit Boss"?"Connect bridge":"Connect"} tint={rust} buttonStyle="bordered" action={()=>void manage(src)}/></HStack>
        {feed?.note?<Text font="footnote" foregroundStyle={feed.issue?rust:"secondary"}>{feed.note}</Text>:null}
        {feed?.rows.map(r=><ReadingView key={r.id} r={r} f={f} now={now}/>)}
      </VStack>
    })}
    <Text font="footnote" foregroundStyle="secondary">Refreshes every 30 seconds while open. Keep vendor apps connected for alerts. Timers use Scripting notifications.</Text>
    {logs.length?<Text font="title2" fontWeight="bold">Recent cooks</Text>:null}
    {logs.map(c=><Button key={String(c.started)} title={c.title+" · "+new Date(c.started).toLocaleDateString()} action={()=>{void Navigation.present(<Log cook={c} f={f}/>)}}/>)}
  </VStack></ScrollView>
}
Navigation.present(<Hub/>).then(()=>Script.exit())
