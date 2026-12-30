import { ZStack, Rectangle, Navigation, Script, GeometryReader, ScrollView, VStack, HStack, Spacer, Text, Button, Image, useState, useRef } from "scripting"

type Panel = "Sail" | "Compass" | "Battle"
type Bonus = { red: number, black: number }
type Sail = { id: number, die: number, storm?: string }
type Spin = { id: number, square: string, auto: boolean }
type Fight = Bonus & { id: number, attack: number, defense: number }
type Game = { Sail: Sail[], Compass: Spin[], Battle: Fight[], bonus: Bonus, serial: number }
const start: Game = { Sail: [], Compass: [], Battle: [], bonus: { red: 0, black: 0 }, serial: 0 }
const die = () => Math.floor(Math.random()*6)+1
const coordinate = () => "ABCDEFGHIJKL"[Math.floor(Math.random()*12)]+"-"+(1+Math.floor(Math.random()*18))
function push<T>(x:T, xs:T[]) { return [x,...xs].slice(0,8) }
function roll(g:Game, p:Panel):Game {
  const id = g.serial+1
  const next = {...g,serial:id}
  if (p==="Battle") return {...next,Battle:push({id,attack:die(),defense:die(),...g.bonus},g.Battle)}
  if (p==="Compass") return {...next,Compass:push({id,square:coordinate(),auto:false},g.Compass)}
  const n=die(), storm=n===1 ? coordinate() : undefined
  return {...next,Sail:push({id,die:n,storm},g.Sail),
    Compass:storm ? push({id,square:storm,auto:true},g.Compass) : g.Compass}
}
function undo(g:Game,p:Panel):Game {
  if (!g[p].length) return g
  if (p==="Compass") return {...g,Compass:g.Compass.slice(1)}
  if (p==="Sail") return {...g,Sail:g.Sail.slice(1), Compass:g.Compass.filter(x=>x.id!==g.Sail[0].id)}
  const Battle=g.Battle.slice(1), prev=Battle[0]
  return {...g,Battle,bonus:prev ? {red:prev.red,black:prev.black}:g.bonus}
}
function adjust(g:Game,side:keyof Bonus,n:number):Game {
  const bonus={...g.bonus,[side]:Math.min(3,Math.max(0,g.bonus[side]+n))}
  return {...g,bonus,Battle:g.Battle.map((b,i)=>i===0?{...b,...bonus}:b)}
}
function winner(b:Fight) {
  const a=b.attack+b.red,d=b.defense+b.black
  return a===d ? "Attack wins on tie" : a>d ? "Attack wins" : "Defense wins"
}
function history(g:Game,p:Panel) {
  if (p==="Sail") return g.Sail.map(s=>"#"+s.id+"    "+(s.storm?"1   ·   Storm → "+s.storm:s.die+" moves"))
  if (p==="Compass") return g.Compass.map(c=>"#"+c.id+"    "+c.square+(c.auto?"   ·   Storm":"   ·   Manual"))
  return g.Battle.map(b=>"#"+b.id+"    "+winner(b)+"\nAttack "+b.attack+" + "+b.red+" = "+(b.attack+b.red)+"    Defense "+b.defense+" + "+b.black+" = "+(b.defense+b.black))
}
const ink="#102F40", teal="#096B70", brown="#854922", red="#B62F35", black="#181D24", paper="#FFFBF1"
const bg=(style:string,cornerRadius=16)=>({style:style as any,shape:{type:"rect" as const,cornerRadius}})
function Log({panel,rows}:{panel:Panel,rows:string[]}) {
  const close=Navigation.useDismiss()
  return <ScrollView><VStack spacing={12} padding={18}>
    <HStack><Text font="title2" fontWeight="bold">{panel+" history"}</Text><Spacer/><Button title="Done" action={()=>close()}/></HStack>
    <Text font="footnote">Last eight rolls • newest first</Text>
    {rows.map((r,i)=><Text key={String(i)} font={16} foregroundStyle={ink} padding={12} frame={{maxWidth:"infinity"}} background={bg(i===0?"#D7ECE8":paper,10)}>{r}</Text>)}
  </VStack></ScrollView>
}
function position(square:string) {
  return {x:Number(square.slice(2))-1,y:"ABCDEFGHIJKL".indexOf(square[0])}
}
function Board({square,unit:u}:{square?:string,unit:number}){
  const w=18*u,h=12*u
  const pos=square?position(square):null
  return <ZStack frame={{width:w,height:h}}>
    <Rectangle fill="#D6ECE7" frame={{width:w,height:h}}/>
    {Array.from({length:19},(_,i)=><Rectangle key={"v"+i} fill={i%6?"#9FC6C2":"#225864"} frame={{width:i%6?0.6:1.7,height:h}} offset={{x:(i-9)*u,y:0}}/>)}
    {Array.from({length:13},(_,i)=><Rectangle key={"h"+i} fill={i%6?"#9FC6C2":"#225864"} frame={{width:w,height:i%6?0.6:1.7}} offset={{x:0,y:(i-6)*u}}/>)}
    {pos?<ZStack offset={{x:(pos.x-8.5)*u,y:(pos.y-5.5)*u}}>
      <Rectangle fill="#FFFFFF" frame={{width:u+3,height:u+3}}/>
      <Rectangle fill="#C52623" frame={{width:u+1,height:u+1}}/>
    </ZStack>:null}
  </ZStack>
}
function App() {
  const close=Navigation.useDismiss()
  const [game,setGame]=useState(start)
  const live=useRef(start)
  const last=useRef<Record<Panel,number>>({Sail:0,Compass:0,Battle:0})
  function change(next:Game){live.current=next;setGame(next)}
  function toss(p:Panel){
    const now=Date.now()
    if(now-last.current[p]<600) return
    last.current[p]=now
    change(roll(live.current,p))
  }
  const s=game.Sail[0], c=game.Compass[0], b=game.Battle[0]
  function header(p:Panel,icon:string){
    const count=game[p].length
    return <HStack spacing={5}>
      <Image systemName={icon} foregroundStyle={teal} font={16}/>
      <Text font={17} fontWeight="bold" foregroundStyle={ink}>{p}</Text>
      <Spacer/>
      <Button disabled={!count} buttonStyle="plain" action={()=>{void Navigation.present(<Log panel={p} rows={history(live.current,p)}/>)}}>
        <HStack spacing={3} frame={{minWidth:44,height:34}}><Image systemName="clock.arrow.circlepath"/><Text font={13}>{String(count)}</Text></HStack>
      </Button>
      <Button disabled={!count} buttonStyle="plain" action={()=>change(undo(live.current,p))}>
        <Text font={14} fontWeight="semibold" frame={{minWidth:44,height:34}}>Undo</Text>
      </Button>
    </HStack>
  }
  function trigger(p:Panel,label:string,color:string){
    return <Button action={()=>toss(p)} buttonStyle="plain">
      <Text font={17} fontWeight="bold" foregroundStyle="#FFFFFF" frame={{maxWidth:"infinity",height:46}} background={bg(color,12)}>{label}</Text>
    </Button>
  }
  function smallPanel(sail:boolean,wide:boolean){
    const u=wide?10:6
    if(!sail) return <VStack spacing={4} padding={{horizontal:12,vertical:8}} frame={{maxWidth:"infinity"}} background={bg(paper)}>
      {header("Compass","location.north.circle.fill")}
      <HStack spacing={14}>
        <Board square={c?.square} unit={u}/>
        <VStack spacing={4} frame={{maxWidth:"infinity"}}>
          <Text font={wide?31:24} fontWeight="bold" foregroundStyle={ink}>{c?.square??"– –"}</Text>
          <Text font={13} foregroundStyle={teal}>{(c?.auto?"Storm":"Storm or X")+(c?"  #"+c.id:"")}</Text>
          {wide?null:trigger("Compass","Spin",teal)}
        </VStack>
      </HStack>
      {wide?trigger("Compass","Spin compass",teal):null}
    </VStack>
    const size=wide?76:46
    const face=<ZStack frame={{width:size,height:size}} background={bg(brown,10)}>
      {s?.die===1?<Rectangle fill="#FFFFFF" frame={{width:size-10,height:size-10}}/>:null}
      <Text font={wide?42:26} fontWeight="bold" foregroundStyle="#FFFFFF" frame={{width:size-14,height:size-14}} background={bg(brown,0)}>{String(s?.die??"–")}</Text>
    </ZStack>
    return <VStack spacing={5} padding={{horizontal:12,vertical:8}} frame={{maxWidth:"infinity"}} background={bg(paper)}>
      {header("Sail","sailboat.fill")}
      {wide?face:<HStack spacing={12}>{face}{trigger("Sail","Roll sail",brown)}</HStack>}
      <Text font={wide?18:14} fontWeight="semibold" foregroundStyle={s?.storm?brown:teal}>{(s?.storm?"Move storm → "+s.storm:s?"Fleet movement":"1 moves storm")+(s?"   ·   #"+s.id:"")}</Text>
      {wide?trigger("Sail","Roll sail",brown):null}
    </VStack>
  }
  function side(key:keyof Bonus){
    const a=key==="red",n=a?b?.attack:b?.defense,k=game.bonus[key],color=a?red:black
    function step(delta:number){
      return <Button buttonStyle="plain" disabled={delta<0?k===0:k===3} action={()=>change(adjust(live.current,key,delta))}>
        <Text font={22} fontWeight="semibold" foregroundStyle={ink} frame={{width:37,height:38}} background={bg("#E6EBE6",10)}>{delta<0?"−":"+"}</Text>
      </Button>
    }
    return <VStack spacing={5} frame={{maxWidth:"infinity"}}>
      <Text font={14} fontWeight="bold" foregroundStyle={color}>{a?"ATTACK":"DEFENSE"}</Text>
      <HStack spacing={6}>
        <Text font={24} fontWeight="bold" foregroundStyle="#FFFFFF" frame={{width:40,height:40}} background={bg(color,9)}>{String(n??"–")}</Text>
        <Text font={19} fontWeight="semibold" foregroundStyle={ink}>{"+ "+k+" = "+(n?n+k:"–")}</Text>
      </HStack>
      <HStack spacing={7}>{step(-1)}<Text font={18} fontWeight="bold" foregroundStyle={color}>{"+"+k}</Text>{step(1)}</HStack>
    </VStack>
  }
  function battle(){
    return <VStack spacing={7} padding={{horizontal:10,vertical:9}} frame={{maxWidth:"infinity"}} background={bg(paper)}>
      {header("Battle","shield.lefthalf.filled")}
      <HStack spacing={4}>{side("red")}{side("black")}</HStack>
      <Text font={16} fontWeight="bold" foregroundStyle={b&&winner(b).startsWith("Attack")?red:ink}>{b?winner(b)+"   ·   #"+b.id:"Ties go to attack"}</Text>
      {trigger("Battle","Roll both dice",ink)}
    </VStack>
  }
  return <GeometryReader background={bg(ink,0)}>{({size})=>{
    const landscape=size.width>=626&&size.height<500, wide=size.width>=660||landscape
    const title=<HStack><Text font={19} fontWeight="bold" foregroundStyle={paper}>PLUNDER</Text><Spacer/><Button title="Done" tint="#F4C976" action={()=>close()}/></HStack>
    return <ScrollView><VStack spacing={10} padding={10} frame={{maxWidth:850}} foregroundStyle={teal}>
      {landscape?<HStack spacing={10}><VStack spacing={6}>{title}{smallPanel(true,false)}{smallPanel(false,false)}</VStack>{battle()}</HStack>:
      <VStack spacing={10}>{title}
        {wide?<HStack spacing={12}>{smallPanel(true,true)}{smallPanel(false,true)}</HStack>:<VStack spacing={9}>{smallPanel(true,false)}{smallPanel(false,false)}</VStack>}
        {battle()}
      </VStack>}
    </VStack></ScrollView>
  }}</GeometryReader>
}
Navigation.present({element:<App/>,modalPresentationStyle:"fullScreen"}).then(()=>Script.exit())
