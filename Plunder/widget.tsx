import { Link, Script, Widget, Button, Text, ZStack } from "scripting"
import { readGame, revision, snapshot, type Command, type Kind } from "./game"
import { WidgetPlay } from "./app_intents"
import { brown, ink, navy, ivory, red, black, sea, gold, label, surface, place, cube, mapGrid, clamp, box } from "./art"

function Large(){
  const state=readGame(), s=snapshot(state,revision())
  const w=Widget.displaySize.width-34,h=Widget.displaySize.height-34
  const gap=7, col=(w-gap)/2, top=h*.403, low=h-top-gap
  const bh=clamp(h*.118,29,46)
  const attack=s.attack+s.red,defense=s.defense+s.black,won=attack>=defense
  const color=s.kind==="Storm"?"#254A8F":s.kind==="X"?red:sea
  function key(cmd:Command,title:string,width:number,height:number,bg:string,fg="#FFFFFF",font=15){
    return <Button intent={WidgetPlay({cmd,stamp:s.at})} buttonStyle="plain">
      {surface(width,height,bg,9,label(title,font,fg,width-3,"bold"))}
    </Button>
  }
  function side(left:boolean){
    const add=left?s.red:s.black,n=left?s.attack:s.defense,c=left?red:black
    const area=low-bh-gap,d=Math.min(area*.34,col*.31), cell=(col-12)/3
    const heading=left?"ATTACK":"DEFENSE"
    const levels=left?[1,2]:[1,2,3]
    return surface(col,area,left?"#FFEDE4":"#EDF4F5",14,<>
      {place(0,-area*.38,label(heading,Math.min(15,area*.13),c,col))}
      {place(-col*.27,-area*.073,cube(n,d,c,0))}
      {place(col*.17,-area*.073,label(s.active?"+"+add+" = "+(n+add):"Bonus +"+add,
        Math.min(18,col*.12),c,col*.57,"heavy"))}
      {levels.map(level=><ZStack key={String(level)} offset={{x:(level-(levels.length+1)/2)*cell,y:area*.305}}>
        {key(((left?"red":"black")+level) as Command,String(level),cell-3,Math.min(area*.29,44),
          level<=add?c:"#DDE3E3",level<=add?"#FFFFFF":ink)}
      </ZStack>)}
    </>)
  }
  const spinW=(col-12)/3, controlY=top/2-bh/2-5, chart=top-bh-12
  return <ZStack widgetBackground={navy} frame={box(w,h)}>
    {place(-(col+gap)/2,(top-h)/2,surface(col,top,ivory,14,<>
      {place(-col*.24,-bh/2,cube(s.sail||4,Math.min(chart*.69,col*.36),brown,0,true))}
      {place(col*.2,-bh/2-chart*.19,label(!s.sail?"SAIL":s.sail===1?"STORM":s.sail+" moves",Math.min(18,col*.104),brown,col*.54))}
      {place(col*.2,-bh/2+chart*.2,<Link url={Script.createRunSingleURLScheme(Script.name)} buttonStyle="plain">
        {surface(col*.47,Math.min(32,chart*.41),"#D8EBE6",9,label("Open",Math.min(15,col*.095),sea,col*.46))}
      </Link>)}
      {place(0,controlY,key("sail","Roll sail",col-10,bh,brown))}
    </>))}
    {place((col+gap)/2,(top-h)/2,surface(col,top,s.kind==="X"?"#FFE0DF":s.kind==="Storm"?"#D8E7FF":"#D9F1EB",14,<>
      {place(0,-top/2+chart*.2,label(s.square?s.kind+"  "+s.square:"COMPASS",Math.min(17,chart*.26),color,col-4))}
      {place(0,-top/2+chart*.72,mapGrid(s.square||undefined,Math.min(chart*.054,col/21),s.kind as Kind))}
      {place(-spinW,controlY,key("Storm","Storm",spinW-2,bh,"#254A8F","#FFFFFF",Math.min(14,spinW*.29)))}
      {place(0,controlY,key("X","X",spinW-2,bh,"#FFFFFF",red,22))}
      {place(spinW,controlY,key("Other","Other",spinW-2,bh,sea,"#FFFFFF",Math.min(14,spinW*.29)))}
    </>))}
    {place(-(col+gap)/2,(top-bh)/2,side(true))}
    {place((col+gap)/2,(top-bh)/2,side(false))}
    {place(0,(h-bh)/2,key(s.active?"clear":"battle",s.active?
      (won?"ATTACK":"DEFENSE")+" WINS  ·  Tap to clear":"Battle!",w,bh,s.active?(won?red:black):gold,s.active?"#FFFFFF":navy,s.active?16:20))}
  </ZStack>
}
Widget.present(Widget.family==="systemLarge"?<Large/>:<Text>Choose the large Plunder widget.</Text>)
