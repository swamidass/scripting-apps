export type Panel = "Sail" | "Compass" | "Battle"
export type Bonus = { red: number, black: number }
export type Sail = { at:number, id: number, die: number }
export type Kind = "Storm" | "X" | "Other"
export type Spin = { at:number, id: number, square: string, kind: Kind }
export type Fight = Bonus & { at:number, id: number, attack: number, defense: number }
export type Game = { Sail: Sail[], Compass: Spin[], Battle: Fight[], bonus: Bonus, serial: number }
export const start: Game = { Sail: [], Compass: [], Battle: [], bonus: { red: 0, black: 0 }, serial: 0 }
export const die = () => Math.floor(Math.random()*6)+1
export const coordinate = () => "ABCDEFGHIJKL"[Math.floor(Math.random()*12)]+"-"+(1+Math.floor(Math.random()*18))
export function push<T>(x:T, xs:T[]) { return [x,...xs] }
export function roll(g:Game, p:Panel, kind:Kind="Other"):Game {
  const id = g.serial+1, at=Date.now()
  const next = {...g,serial:id}
  if (p==="Battle") return {...next,Battle:push({at,id,attack:die(),defense:die(),...g.bonus},g.Battle)}
  if (p==="Compass") return {...next,Compass:push({at,id,square:coordinate(),kind},g.Compass)}
  return {...next,Sail:push({at,id,die:die()},g.Sail)}
}
export type Indices = Record<Panel,number>
export const zeros = ():Indices => ({Sail:0,Compass:0,Battle:0})
export type State = { cleared:boolean, game:Game, view:Indices, motion:Indices }
export function initial():State {return {cleared:false,game:start,view:zeros(),motion:zeros()}}
// A cleared battle uses a blank slot newer than the newest recorded roll.
export function clearBattle(s:State):State{
  if(s.motion.Battle)return s
  return {...s,cleared:true,view:{...s.view,Battle:-1},game:{...s.game,bonus:{red:0,black:0}}}
}
export function firstIndex(s:State,p:Panel){return p==="Battle"&&s.cleared?-1:0}
export function flip(s:State,p:Panel,delta:number) {
  const i=s.view[p]+delta
  if(s.motion[p] || i<firstIndex(s,p) || i>=s.game[p].length) return s
  return {...s,view:{...s.view,[p]:i}}
}
export function pick(s:State,side:keyof Bonus,n:number):State {
  if(s.motion.Battle || n<1 || n>(side==="red"?2:3)) return s
  const g=s.game, i=s.view.Battle, b=g.Battle[i]
  const value=(b??g.bonus)[side]===n ? 0 : n
  const bonus=i===firstIndex(s,"Battle") ? {...g.bonus,[side]:value} : g.bonus
  return {...s,game:{...g,bonus,Battle:g.Battle.map((x,j)=>i===j?{...x,[side]:value}:x)}}
}
export function attackWins(b:Fight){return b.attack+b.red>=b.defense+b.black}

// Only the latest values go to ActivityKit. Full history stays in this script's storage.
export type Snapshot = {sail:number,kind:string,square:string,red:number,black:number,
  attack:number,defense:number,active:boolean,serial:number,at:number}
export function snapshot(s:State,at=Date.now()):Snapshot {
  const g=s.game,b=g.Battle[0],c=g.Compass[0]
  return {sail:g.Sail[0]?.die??0,kind:c?.kind??"",square:c?.square??"",
    red:g.bonus.red,black:g.bonus.black,attack:b?.attack??5,defense:b?.defense??3,
    active:!!b&&!s.cleared,serial:g.serial,at}
}
const key="plunder.game.v1", mark="plunder.changed", idle=12*3600000
export function revision(){return Storage.get<number>(mark)??0}
export function readGame():State {
  const at=revision()
  if(!at || Date.now()-at>=idle){
    if(at){Storage.remove(key);Storage.remove(mark)}
    return initial()
  }
  const saved=Storage.get<{game:Game,cleared:boolean}>(key)
  if(!saved?.game)return initial()
  const s={...initial(),...saved}
  if(s.cleared)s.view.Battle=-1
  return s
}
export function saveGame(s:State){
  const at=Math.max(Date.now(),revision()+1)
  if(!Storage.set(key,{game:s.game,cleared:s.cleared}))throw Error("Could not save Plunder history")
  Storage.set(mark,at)
  return at
}
export type Command="sail"|"Storm"|"X"|"Other"|"battle"|"clear"|"red1"|"red2"|"black1"|"black2"|"black3"
export function apply(s:State,cmd:Command):State {
  const active=!!s.game.Battle[0]&&!s.cleared
  if(cmd==="clear")return active?clearBattle(s):s
  if(cmd==="battle")return active?s:{...s,game:roll(s.game,"Battle"),cleared:false,view:{...s.view,Battle:0}}
  if(cmd==="sail"){
    const g=roll(s.game,"Sail")
    return {...s,game:g.Sail[0].die===1?roll(g,"Compass","Storm"):g}
  }
  if(cmd==="X"||cmd==="Storm"||cmd==="Other")return {...s,game:roll(s.game,"Compass",cmd)}
  return pick(s,cmd.startsWith("red")?"red":"black",Number(cmd.slice(-1)))
}
