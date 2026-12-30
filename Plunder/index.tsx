import { Navigation, Script, GeometryReader, ZStack, Rectangle, Circle, Text, Image, Button, useEffect, useRef, useState } from "scripting"

// Short, damped wooden taps. No recordings, network or microphone.
type Cue = "roll"|"spin"|"land"|"battle"
let soundOn=true, touchOn=true
let engine:AVAudioEngine|undefined, player:AVAudioPlayerNode|undefined
let buffers:Partial<Record<Cue,AVAudioPCMBuffer>>={}
let restoreSession:(()=>Promise<void>)|undefined
let audioQueue=Promise.resolve()
function knocks(cue:Cue){
  const hits=cue==="roll"?[0,.049,.119]:cue==="spin"?[0,.045,.105,.19]:cue==="battle"?[0,.065]:[0]
  const data=new Float32Array(Math.ceil(48000*(hits[hits.length-1]+.068)))
  hits.forEach((at,i)=>{
    const start=Math.round(at*48000),freq=(cue==="spin"?1280:cue==="battle"?395:cue==="land"?610:795)*(1+i*.117)
    for(let j=0;j<3200;j++){
      const t=j/48000,p=2*Math.PI*freq*t
      data[start+j]+=(Math.sin(p)+.36*Math.sin(p*2.32)+.18*Math.sin(p*3.63))*Math.min(1,j/24)*Math.exp(-t*112)*.105
    }
  })
  return data
}
async function releaseAudio(){
  try{await engine?.stop()}catch{}
  try{await engine?.dispose()}catch{}
  try{await player?.dispose()}catch{}
  for(const buffer of Object.values(buffers)){try{await buffer?.dispose()}catch{}}
  engine=undefined; player=undefined; buffers={}
  try{await restoreSession?.()}catch{}
  restoreSession=undefined
}
async function playCue(cue:Cue){
  if(!soundOn||typeof AVAudioEngine==="undefined")return
  if(!engine){
    const category=await SharedAudioSession.category,options=await SharedAudioSession.categoryOptions
    const mode=await SharedAudioSession.mode
    await SharedAudioSession.setCategory("ambient",[])
    restoreSession=async()=>{
      try{await SharedAudioSession.setActive(false)}catch{}
      await SharedAudioSession.setCategory(category,options)
      await SharedAudioSession.setMode(mode)
    }
    await SharedAudioSession.setActive(true)
    engine=await AVAudioEngine.create()
    player=await AVAudioPlayerNode.create()
    const format=new AVAudioFormat({sampleRate:48000,channelCount:1})
    await engine.attach(player)
    await engine.connect(player,await engine.getMainMixerNode(),{format})
    for(const type of ["roll","spin","land","battle"] as Cue[]){
      buffers[type]=await AVAudioPCMBuffer.fromChannels([knocks(type)],format)
    }
    await engine.start()
  }
  const buffer=buffers[cue]
  if(soundOn&&buffer&&player){await player.scheduleBuffer(buffer);await player.play()}
}
function feedback(cue?:Cue){
  if(touchOn)try{
    if(cue==="battle")HapticFeedback.mediumImpact()
    else if(cue==="land")HapticFeedback.lightImpact()
    else if(cue)HapticFeedback.softImpact()
    else HapticFeedback.selection()
  }catch{}
  if(cue&&soundOn)audioQueue=audioQueue.then(()=>playCue(cue)).catch(releaseAudio)
}
function allowRotation(){
  try{Device.supportedInterfaceOrientations=["all"]}catch{}
}

type Panel = "Sail" | "Compass" | "Battle"
type Bonus = { red: number, black: number }
type Sail = { at:number, id: number, die: number }
type Kind = "Storm" | "X" | "Other"
type Spin = { at:number, id: number, square: string, kind: Kind }
type Fight = Bonus & { at:number, id: number, attack: number, defense: number }
type Game = { Sail: Sail[], Compass: Spin[], Battle: Fight[], bonus: Bonus, serial: number }
const start: Game = { Sail: [], Compass: [], Battle: [], bonus: { red: 0, black: 0 }, serial: 0 }
const die = () => Math.floor(Math.random()*6)+1
const coordinate = () => "ABCDEFGHIJKL"[Math.floor(Math.random()*12)]+"-"+(1+Math.floor(Math.random()*18))
function push<T>(x:T, xs:T[]) { return [x,...xs] }
function roll(g:Game, p:Panel, kind:Kind="Other"):Game {
  const id = g.serial+1, at=Date.now()
  const next = {...g,serial:id}
  if (p==="Battle") return {...next,Battle:push({at,id,attack:die(),defense:die(),...g.bonus},g.Battle)}
  if (p==="Compass") return {...next,Compass:push({at,id,square:coordinate(),kind},g.Compass)}
  return {...next,Sail:push({at,id,die:die()},g.Sail)}
}
type Indices = Record<Panel,number>
const zeros = ():Indices => ({Sail:0,Compass:0,Battle:0})
type State = { cleared:boolean, game:Game, view:Indices, motion:Indices }
function initial():State {return {cleared:false,game:start,view:zeros(),motion:zeros()}}
// A cleared battle uses a blank slot newer than the newest recorded roll.
function clearBattle(s:State):State{
  if(s.motion.Battle)return s
  return {...s,cleared:true,view:{...s.view,Battle:-1},game:{...s.game,bonus:{red:0,black:0}}}
}
function firstIndex(s:State,p:Panel){return p==="Battle"&&s.cleared?-1:0}
function flip(s:State,p:Panel,delta:number) {
  const i=s.view[p]+delta
  if(s.motion[p] || i<firstIndex(s,p) || i>=s.game[p].length) return s
  return {...s,view:{...s.view,[p]:i}}
}
function pick(s:State,side:keyof Bonus,n:number):State {
  if(s.motion.Battle || n<1 || n>(side==="red"?2:3)) return s
  const g=s.game, i=s.view.Battle, b=g.Battle[i]
  const value=(b??g.bonus)[side]===n ? 0 : n
  const bonus=i===firstIndex(s,"Battle") ? {...g.bonus,[side]:value} : g.bonus
  return {...s,game:{...g,bonus,Battle:g.Battle.map((x,j)=>i===j?{...x,[side]:value}:x)}}
}
function attackWins(b:Fight){return b.attack+b.red>=b.defense+b.black}
function position(square:string) {
  return {x:Number(square.slice(2))-1,y:"ABCDEFGHIJKL".indexOf(square[0])}
}
const navy="#0C2738", ink="#153449", sea="#066D72", gold="#FFCB6B", ivory="#FFF9EB"
const red="#BA2536", black="#181C25", brown="#985129", muted="#516A74"
const clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(v,b))
const box=(w:number,h:number)=>({width:w,height:h})
const fill=(color:string,r:number)=>({style:color as any,shape:{type:"rect" as const,cornerRadius:r}})
// Positions are local to each card. Explicit frames keep every state the same size.
function surface(w:number,h:number,color:string,r:number,children:any){
  return <ZStack frame={box(w,h)} background={fill(color,r)}>{children}</ZStack>
}
function place(x:number,y:number,child:any){
  return <ZStack offset={{x,y}}>{child}</ZStack>
}
function label(t:string,size:number,color:string,w:number,weight:"bold"|"heavy"|"semibold"="bold"){
  return <Text font={size} minScaleFactor={0.7} fontWeight={weight} foregroundStyle={color as any} lineLimit={1} frame={box(w,size*1.32)}>{t}</Text>
}
function symbol(name:string,size:number,color:string){
  return <Image systemName={name} font={size} foregroundStyle={color as any}/>
}
function tap(w:number,h:number,action:()=>void,child:any,disabled=false){
  return <Button action={action} disabled={disabled} buttonStyle="plain">
    <ZStack frame={box(w,h)} background={fill("rgba(0,0,0,0.001)",8)}>{child}</ZStack>
  </Button>
}
function cross(size:number){
  return <ZStack>
    <Rectangle fill={red} frame={box(size,size*.24)} rotationEffect={45}/>
    <Rectangle fill={red} frame={box(size,size*.24)} rotationEffect={-45}/>
  </ZStack>
}
const pips:number[][]=[[],[4],[0,8],[0,4,8],[0,2,6,8],[0,2,4,6,8],[0,2,3,5,6,8]]
function cube(n:number,d:number,c:string,phase:number,sailing=false){
  const deep=c===brown?"#56290F":c===red?"#781727":"#060B12"
  const size=d*.182
  const tilt=phase ? [0,-14,16,-11,13,-9,8,-6,4,-2][phase] : 0
  return <ZStack rotationEffect={tilt} offset={{x:0,y:phase%2?-d*.05:0}}>
    {place(0,d*.055,surface(d,d,deep,d*.21,null))}
    {surface(d,d,c,d*.21,<>
      {sailing&&n===1?surface(d*.68,d*.68,ivory,d*.07,surface(d*.60,d*.60,c,d*.04,null)):null}
      {pips[n].map(k=><Circle key={String(k)} fill={ivory} frame={box(size,size)}
        offset={{x:(k%3-1)*d*.278,y:(Math.floor(k/3)-1)*d*.278}}/>)}
      {!n?symbol(sailing?"sailboat.fill":"shield.fill",d*.46,ivory):null}
    </>)}
  </ZStack>
}
function mapGrid(square:string|undefined,u:number,kind?:Kind){
  const w=18*u,h=12*u,pos=square?position(square):null
  return <ZStack frame={box(w,h)}>
    <Rectangle fill="#D6EFEB" frame={box(w,h)}/>
    {Array.from({length:19},(_,i)=><Rectangle key={"v"+i} fill={i%6?"#93C3C2":"#185765"}
      frame={box(i%6?.65:1.7,h)} offset={{x:(i-9)*u,y:0}}/>)}
    {Array.from({length:13},(_,i)=><Rectangle key={"h"+i} fill={i%6?"#93C3C2":"#185765"}
      frame={box(w,i%6?.65:1.7)} offset={{x:0,y:(i-6)*u}}/>)}
    {pos?place((pos.x-8.5)*u,(pos.y-5.5)*u,<ZStack>
      {kind==="X"?<ZStack>
        <Circle fill="#FFFFFF" frame={box(u*2.25,u*2.25)}/>
        <Rectangle fill={red} frame={box(u*1.95,u*.48)} rotationEffect={45}/>
        <Rectangle fill={red} frame={box(u*1.95,u*.48)} rotationEffect={-45}/>
      </ZStack>:<>
      <Circle fill="#FFFFFF" frame={box(u*1.85,u*1.85)}/>
      <Circle fill="#CE2736" frame={box(u*1.4,u*1.4)}/>
      <Circle fill="#FFFFFF" frame={box(u*.45,u*.45)}/>
      </>}
    </ZStack>):symbol("location.north.circle.fill",Math.min(w,h)*.52,sea)}
  </ZStack>
}
function stamp(at:number,now:number) {
  const date=new Date(at), hour=date.getHours()
  const time=(hour%12||12)+":"+String(date.getMinutes()).padStart(2,"0")+":"+String(date.getSeconds()).padStart(2,"0")+(hour<12?" AM":" PM")
  const seconds=Math.max(0,Math.floor((now-at)/1000)),m=Math.floor(seconds/60)
  return time+" · "+(m>=60?Math.floor(m/60)+"h ":"")+(m?m%60+"m":seconds+"s")+" ago"
}
function App(){
  const close=Navigation.useDismiss()
  const [s,show]=useState(initial())
  const live=useRef(s), alive=useRef(true)
  const [now,setNow]=useState(Date.now())
  useEffect(()=>{
    allowRotation()
    const timer=setInterval(()=>setNow(Date.now()),1000)
    return ()=>clearInterval(timer)
  },[])
  function timestamp(p:Panel,w:number,h:number,onDark=false){
    const at=s.game[p][s.view[p]]?.at
    return place(0,h/2-clamp(h*.044,11,20),label(at&&!s.motion[p]?stamp(at,now):"",Math.min(w*.065,clamp(h*.043,10,16)),onDark?ivory:muted,w-8,"semibold"))
  }
  function update(next:State){live.current=next;show(next)}
  const pendingStorm=useRef(false)
  // One shared clock advances independent reveals. The dice are sampled once.
  function tick(){
    if(!alive.current)return
    const cur=live.current,m={...cur.motion}
    for(const p of ["Sail","Compass","Battle"] as Panel[])if(m[p])m[p]=(m[p]+1)%10
    if(cur.motion.Battle===9)feedback("battle")
    else if(cur.motion.Sail===9||cur.motion.Compass===9)feedback("land")
    // Let the boxed one paint first. Finish any manual spin before starting the storm.
    const launch=pendingStorm.current && !cur.motion.Compass
    if(cur.motion.Sail===9 && cur.game.Sail[0].die===1)pendingStorm.current=true
    if(launch){
      feedback("spin")
      pendingStorm.current=false
      m.Compass=1
      update({...cur,game:roll(cur.game,"Compass","Storm"),view:{...cur.view,Compass:0},motion:m})
    }else update({...cur,motion:m})
    if(pendingStorm.current||m.Sail||m.Compass||m.Battle)setTimeout(tick,105)
  }
  function toss(p:Panel,kind:Kind="Other"){
    const cur=live.current
    if(!alive.current || cur.motion[p] || (pendingStorm.current&&p!=="Battle"))return
    feedback(p==="Compass"?"spin":"roll")
    const game=roll(cur.game,p,kind),view={...cur.view,[p]:0},motion={...cur.motion,[p]:1}
    update({game,view,motion,cleared:p==="Battle"?false:cur.cleared})
    if(!pendingStorm.current&&!cur.motion.Sail&&!cur.motion.Compass&&!cur.motion.Battle)setTimeout(tick,105)
  }
  function pager(p:Panel,w:number,h:number,onDark=false){
    const i=s.view[p], count=s.game[p].length, busy=!!s.motion[p]
    const step=Math.min((w-46)/2,h*2.45)
    function arrow(delta:number){
      const off=busy||i+delta<firstIndex(s,p)||i+delta>=count
      return tap(Math.min(60,step),h,()=>{feedback();update(flip(live.current,p,delta))},
        symbol(delta>0?"chevron.left":"chevron.right",h*.41,onDark?ivory:off?"#879A9D":ink),off)
    }
    return <ZStack frame={box(w,h)}>
      {place(-step,0,arrow(1))}
      {tap(step,h,()=>{
        const current=live.current
        if(!current.motion[p]&&current.game[p].length)update({...current,view:{...current.view,[p]:0}})
      },label(count&&i>=0?(count-i)+"/"+count:"– / –",Math.min(17,h*.39),onDark?ivory:muted,step))}
      {place(step,0,arrow(-1))}
    </ZStack>
  }
  function action(p:Panel,w:number,h:number,text:string,color:string){
    return tap(w,h,()=>toss(p),surface(w,h,color,Math.min(h*.31,19),
      label(text,Math.min(h*.41,w/(text.length*.72),29),color===gold?navy:"#FFFFFF",w-4,"heavy")))
  }
  function small(p:"Sail"|"Compass",w:number,h:number){
    const sail=p==="Sail", a=s.game.Sail[s.view.Sail],c=s.game.Compass[s.view.Compass],phase=s.motion[p]
    const inset=Math.min(w*.07,h*.045),ph=clamp(h*.132,32,54),ah=clamp(h*.175,40,78)
    const head=clamp(h*.081,15,29),val=clamp(h*.104,17,39)
    const foot=clamp(h*.086,21,40)
    const top=inset+head*1.47, bottom=h-foot-ah-ph
    const artH=bottom-top-val*1.38
    const square=phase?"ABCDEFGHIJKL"[(phase*5)%12]+"-"+(1+phase*7%18):c?.square
    const result=phase?(sail?"Rolling…":"Spinning…"):sail?(a?.die===1?"Move storm":a?a.die+" moves":"Set sail"):(square??"Find a spot")
    const kind=c?.kind
    const title=sail?"SAIL":kind==="X"?"X MARKS":kind==="Storm"?"STORM":kind==="Other"?"OTHER":"COMPASS"
    const color=sail?ink:kind==="X"?red:kind==="Storm"?"#254A8F":sea
    const card=sail||!kind?ivory:kind==="X"?"#FFE0DF":kind==="Storm"?"#D8E7FF":"#CAF1E7"
    function spinButton(type:Kind,index:number){
      const cell=(w-inset*2)/3, width=cell-3
      const hue=type==="X"?red:type==="Storm"?"#254A8F":sea
      const icon=type==="Storm"?"cloud.bolt.rain.fill":"location.north.fill"
      const fs=Math.min(width*.31,ah*.29,21)
      return <ZStack key={type} offset={{x:(index-1)*cell,y:0}}>
        {tap(cell,ah,()=>toss("Compass",type),surface(width,ah,type==="X"?"#FFFFFF":hue,Math.min(14,cell*.23),<>
          {type==="X"?surface(width,ah,red,Math.min(14,cell*.23),surface(width-4,ah-4,"#FFFFFF",Math.min(12,cell*.22),cross(Math.min(ah*.66,width*.74)))):<>
            {place(0,-ah*.16,symbol(icon,ah*.37,"#FFFFFF"))}
            {place(0,ah*.22,label(type,fs,"#FFFFFF",width))}
          </>}
        </>))}
      </ZStack>
    }
    const span=Math.min(w*.84,artH*1.39)
    const wide=w>h*1.14
    const centered=wide?-w*.218:0
    return surface(w,h,card,Math.min(w*.12,28),<>
      {place(0,-h/2+inset+head*.66,label(title,Math.min(head,(w-14)/(title.length*.78)),color,w))}
      {place(centered,-h/2+top+(wide?(bottom-top)*.49:artH*.49),sail?
        cube(phase?(phase*5)%6+1:a?.die??4,Math.min(wide?(bottom-top)*.78:artH*.81,w*.66),brown,phase,true):
        mapGrid(square,(wide?Math.min(w*.48,(bottom-top)*1.3):span)/18,kind))}
      {place(-centered*1.25,wide?-h/2+(top+bottom)/2:-h/2+bottom-val*.62,label(result,Math.min(wide?val*1.2:val,(wide?w*.40:w-16)/(.62*result.length)),sail?brown:color,wide?w*.41:w-6,"heavy"))}
      {place(0,h/2-foot-ah-ph/2,pager(p,w,ph))}
      {timestamp(p,w,h)}
      {place(0,h/2-foot-ah/2,sail?action(p,w-inset*2,ah,"Roll sail",brown):<ZStack>{spinButton("Storm",0)}{spinButton("X",1)}{spinButton("Other",2)}</ZStack>)}
    </>)
  }
  const battleReadyAt=useRef(0)
  function battle(w:number,h:number){
    const phase=s.motion.Battle,b=s.game.Battle[s.view.Battle],bonus=b??s.game.bonus
    const win=b&&attackWins(b),tie=b&&b.attack+b.red===b.defense+b.black
    const edge=Math.min(w*.032,h*.035),ph=clamp(h*.108,32,56)
    const banner=clamp(h*.205,52,118)
    const top=-h/2+edge*.46+ph, base=h/2-clamp(h*.084,22,40)-banner
    const area=base-top-edge*.65, width=(w-edge*3)/2, compact=area<175
    const title=phase?"ROLLING…":!b?"Battle!":win?"ATTACK WINS":"DEFENSE WINS"
    const decided=!!b&&!phase
    const tone=decided?(win?"#AA1028":"#101117"):navy
    function side(k:keyof Bonus){
      const left=k==="red", n=bonus[k], color=left?red:black
      const last=b??s.game.Battle[0]
      const raw=left?(last?.attack??5):(last?.defense??3)
      const face=phase?(phase*(left?5:7)+(left?0:2))%6+1:raw
      const levels=left?[1,2]:[1,2,3]
      const buttonH=clamp(area*.23,34,74), cell=Math.min((width-8)/3,buttonH*1.42)
      const size=Math.min(buttonH-2,cell-4), zone=area-buttonH-7
      const d=compact?Math.min(width*.32,zone*.56):Math.min(width*.51,zone*.47)
      const activeSide=decided&&left===win
      const back=left?"#FFF0E9":"#EFF3F4"
      const score=phase?"Rolling…":decided?raw+" + "+n+" = "+(raw+n):"Bonus +"+n
      const card=surface(width-5,area-5,back,15,<>
        {place(0,-area/2+zone*.15+3,label(left?"ATTACK":"DEFENSE",Math.min(width*.115,zone*.17,28),color,width-8,"heavy"))}
        {place(compact?-width*.255:0,-area/2+zone*(compact?.65:.515),cube(face,d,color,phase))}
        {place(compact?width*.185:0,-area/2+zone*(compact?.67:.895),label(score,
          compact?Math.min(width*.092,zone*.21):Math.min(zone*.16,width*.13,36),color,compact?width*.55:width*.95,"heavy"))}
        {levels.map(level=>{
          const active=level<=n
          const paint=active?[left?"#E59124":"#85CBCE",left?red:"#386784",black][level-1]:left?"#F2E2DB":"#DFE6E8"
          return <ZStack key={k+level} offset={{x:(level-(levels.length+1)/2)*cell,y:area/2-buttonH/2-6}}>
            {tap(cell,buttonH,()=>{if(!live.current.motion.Battle){feedback();update(pick(live.current,k,level))}},surface(size,size,paint,size*.25,
              label(String(level),size*(active?.54:.45),active?(level===1?navy:"#FFFFFF"):"#65737A",size,active?"heavy":"semibold")))}
          </ZStack>
        })}
      </>)
      return place((left?-1:1)*(width+edge)/2,top+area/2,surface(width,area,activeSide?gold:back,17,card))
    }
    return surface(w,h,decided?tone:ivory,24,<>
      {place(0,-h/2+edge*.23+ph*.5,pager("Battle",w,ph,decided))}
      {side("red")}{side("black")}
      {place(0,base+banner/2,tap(w-edge*2,banner,()=>{
        const current=live.current
        if(current.motion.Battle || Date.now()<battleReadyAt.current)return
        if(current.game.Battle[current.view.Battle]){
          battleReadyAt.current=Date.now()+400
          feedback()
          update(clearBattle(current))
        }else toss("Battle")
      },surface(w-edge*2,banner,decided||phase?tone:gold,16,<>
        {place(0,decided?-banner*.115:0,label(title,Math.min(banner*.48,w*.093),decided?"#FFFFFF":phase?gold:navy,w-2*edge,"heavy"))}
        {decided?place(0,banner*.255,label((tie?"Tie goes to attack":"By "+Math.abs(b.attack+b.red-b.defense-b.black))+"  ·  Tap to clear",Math.min(21,banner*.225),gold,w*.85)):null}
      </>),!!phase))}
      {timestamp("Battle",w,h,decided)}
    </>)
  }
  return <GeometryReader background={fill(navy,0)}>{({size})=>{
    const W=size.width,H=size.height,land=W>H&&W>=560,stack=land&&H>=530
    const gap=clamp(Math.min(W,H)*.028,7,23),w=W-gap*2
    const bar=clamp(H*.054,36,Math.min(65,W*.117)),h=H-bar-gap*1.6
    const left=land?(w-gap)*(stack?.39:.465):w
    const upper=land?h:(h-gap)*.423, sw=stack?left:(left-gap)/2,sh=stack?(upper-gap)/2:upper
    const bw=land?w-left-gap:w,bh=land?h:h-upper-gap
    const origin=-H/2+bar+gap*.6
    return <ZStack frame={box(W,H)}>
      {W>=540?place(-bar*2,-H/2+bar/2,symbol("sailboat.fill",bar*.49,gold)):null}
      {place(0,-H/2+bar/2,label("PLUNDER",bar*.52,ivory,bar*3.4,"heavy"))}
      {place(w/2-22,-H/2+bar/2,tap(44,bar,()=>{alive.current=false;close()},symbol("xmark.circle.fill",Math.min(bar*.65,33),"#ACC4C9")))}
      {place(-w/2+sw/2,origin+sh/2,small("Sail",sw,sh))}
      {place(-w/2+left-sw/2,origin+upper-sh/2,small("Compass",sw,sh))}
      {place((w-bw)/2,origin+h-bh/2,battle(bw,bh))}
      {place(-w/2+19,-H/2+bar/2,tap(39,bar,()=>{
        soundOn=!soundOn
        if(soundOn)feedback("land")
        else audioQueue=audioQueue.then(releaseAudio)
        update({...live.current})
      },symbol(soundOn?"speaker.wave.2.fill":"speaker.slash.fill",Math.min(23,bar*.49),soundOn?gold:"#95ABB5")))}
      {place(-w/2+59,-H/2+bar/2,tap(39,bar,()=>{
        touchOn=!touchOn
        if(touchOn)feedback("land")
        update({...live.current})
      },symbol(touchOn?"waveform":"waveform.slash",Math.min(23,bar*.49),touchOn?gold:"#95ABB5")))}
    </ZStack>
  }}</GeometryReader>
}
async function main(){
  allowRotation()
  try{await Navigation.present({element:<App/>,modalPresentationStyle:"fullScreen"})}
  finally{
    try{Device.supportedInterfaceOrientations=Device.userConfiguredInterfaceOrientations}catch{}
    soundOn=false
    await audioQueue
    await releaseAudio()
    Script.exit()
  }
}
void main()
