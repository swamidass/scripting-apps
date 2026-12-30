import { Button, Circle, Rectangle, Image, Text, ZStack } from "scripting"
import type { Kind } from "./game"
export function position(square:string) {
  return {x:Number(square.slice(2))-1,y:"ABCDEFGHIJKL".indexOf(square[0])}
}
export const navy="#0C2738", ink="#153449", sea="#066D72", gold="#FFCB6B", ivory="#FFF9EB"
export const red="#BA2536", black="#181C25", brown="#985129", muted="#516A74"
export const clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(v,b))
export const box=(w:number,h:number)=>({width:w,height:h})
export const fill=(color:string,r:number)=>({style:color as any,shape:{type:"rect" as const,cornerRadius:r}})
// Positions are local to each card. Explicit frames keep every state the same size.
export function surface(w:number,h:number,color:string,r:number,children:any){
  return <ZStack frame={box(w,h)} background={fill(color,r)}>{children}</ZStack>
}
export function place(x:number,y:number,child:any){
  return <ZStack offset={{x,y}}>{child}</ZStack>
}
export function label(t:string,size:number,color:string,w:number,weight:"bold"|"heavy"|"semibold"="bold"){
  return <Text font={size} minScaleFactor={0.7} fontWeight={weight} foregroundStyle={color as any} lineLimit={1} frame={box(w,size*1.32)}>{t}</Text>
}
export function symbol(name:string,size:number,color:string){
  return <Image systemName={name} font={size} foregroundStyle={color as any}/>
}
export function tap(w:number,h:number,action:()=>void,child:any,disabled=false){
  return <Button action={action} disabled={disabled} buttonStyle="plain">
    <ZStack frame={box(w,h)} background={fill("rgba(0,0,0,0.001)",8)}>{child}</ZStack>
  </Button>
}
export function cross(size:number){
  return <ZStack>
    <Rectangle fill={red} frame={box(size,size*.24)} rotationEffect={45}/>
    <Rectangle fill={red} frame={box(size,size*.24)} rotationEffect={-45}/>
  </ZStack>
}
export const pips:number[][]=[[],[4],[0,8],[0,4,8],[0,2,6,8],[0,2,4,6,8],[0,2,3,5,6,8]]
export function cube(n:number,d:number,c:string,phase:number,sailing=false){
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
export function mapGrid(square:string|undefined,u:number,kind?:Kind){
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
