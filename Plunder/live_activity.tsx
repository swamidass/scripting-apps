import { Button, HStack, VStack, Text, Image, LiveActivity, LiveActivityUI, LiveActivityUIExpandedBottom, LiveActivityUIExpandedLeading, LiveActivityUIExpandedTrailing } from "scripting"
import type { Snapshot,Command } from "./game"
import { activityName } from "./sync"
import { Play } from "./app_intents"

function controls(s:Snapshot){
  const a=s.attack+s.red,d=s.defense+s.black
  function key(cmd:Command,title:string,color:string,fg="#FFFFFF",font=14){
    return <Button buttonStyle="plain" intent={Play({cmd,stamp:s.at})}>
      <Text font={font} fontWeight="bold" foregroundStyle={fg as any} lineLimit={1} minScaleFactor={0.65}
        frame={{maxWidth:"infinity",height:34}} background={{style:color as any,shape:{type:"rect",cornerRadius:9}}}>{title}</Text>
    </Button>
  }
  return <VStack spacing={5}>
    <HStack spacing={4}>
      {key("sail","Sail "+(s.sail||"›"),"#914722")}
      {key("Storm",s.kind==="Storm"?"⚡ "+s.square:"Storm","#284F92")}
      {key("X",s.kind==="X"?"X "+s.square:"X","#B52134")}
      {key("Other",s.kind==="Other"?s.square:"Other","#0A676E")}
    </HStack>
    <HStack spacing={4}>
      {key("red1","+1",s.red>=1?"#B52134":"#F0E6DB",s.red>=1?"#FFFFFF":"#90312D")}
      {key("red2","+2",s.red>=2?"#B52134":"#F0E6DB",s.red>=2?"#FFFFFF":"#90312D")}
      {key("black1","+1",s.black>=1?"#151821":"#C8D9DD",s.black>=1?"#FFFFFF":"#192632")}
      {key("black2","+2",s.black>=2?"#151821":"#C8D9DD",s.black>=2?"#FFFFFF":"#192632")}
      {key("black3","+3",s.black>=3?"#151821":"#C8D9DD",s.black>=3?"#FFFFFF":"#192632")}
    </HStack>
    {s.active?key("clear",(a>=d?"Attack wins":"Defense wins")+"   "+a+" : "+d+"   ·   Clear",a>=d?"#B52134":"#151821"):
      key("battle","Battle!     Attack +"+s.red+"    Defense +"+s.black,"#FFCB6B","#102B3D")}
  </VStack>
}
function registerBoard(){
  return LiveActivity.register<Snapshot>(activityName,s=>
  <LiveActivityUI
    content={<VStack padding={10} activityBackgroundTint="#103448">{controls(s)}</VStack>}
    compactLeading={<HStack spacing={3}><Image systemName="sailboat.fill"/><Text>{String(s.sail||"–")}</Text></HStack>}
    compactTrailing={<Text>{s.square||"Roll"}</Text>}
    minimal={<Image systemName="sailboat.fill"/>}>
    <LiveActivityUIExpandedLeading><Text>Plunder</Text></LiveActivityUIExpandedLeading>
    <LiveActivityUIExpandedTrailing><Text>{s.square?s.kind+" "+s.square:"Ready"}</Text></LiveActivityUIExpandedTrailing>
    <LiveActivityUIExpandedBottom>{controls(s)}</LiveActivityUIExpandedBottom>
  </LiveActivityUI>)
}
// A single scripting runtime can evaluate the same entry from multiple hosts.
const scope=globalThis as typeof globalThis & {__plunderBoard?: ReturnType<typeof registerBoard>}
export const createBoard=scope.__plunderBoard ?? (scope.__plunderBoard=registerBoard())

