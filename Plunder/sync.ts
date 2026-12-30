import { LiveActivity, Widget } from "scripting"
import { type Snapshot, snapshot, readGame, revision } from "./game"
export const activityKey="plunder.live.id"
export const activityName="PlunderBoard"
export function liveID(){return Storage.get<string>(activityKey)}
export async function existing(){
  const id=liveID()
  if(!id)return null
  const status=await LiveActivity.getActivityState(id)
  if(status==="active"||status==="stale")return await LiveActivity.from<Snapshot>(id,activityName)
  if(liveID()===id)Storage.remove(activityKey)
  return null
}
let pending=Promise.resolve()
export function publish(){
  pending=pending.then(async()=>{
    try{Widget.reloadAll()}catch{}
    const live=await existing()
    if(live)await live.update(snapshot(readGame(),revision()))
  }).catch(e=>console.log("Plunder refresh",String(e)))
  return pending
}
