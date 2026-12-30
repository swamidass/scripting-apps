import { AppIntentManager, AppIntentProtocol } from "scripting"
import { type Command, apply, readGame, saveGame, revision } from "./game"
import { liveID, publish } from "./sync"

export type Request={cmd:Command,stamp:number}
export async function perform({cmd,stamp}:Request){
  if(liveID() && !scope.__plunderBoard)await import("./live_activity")
  const current=readGame()
  // If a second tap arrives from a stale view, redraw instead of double-rolling.
  const last=revision()
  if(last!==stamp){
    await publish()
    return
  }
  const next=apply(current,cmd)
  if(next!==current)saveGame(next)
  await publish()
}
function registerControls(){
  const Play=AppIntentManager.register<Request>({
  name:"PlunderPlay",protocol:AppIntentProtocol.LiveActivityIntent,perform
})
  const WidgetPlay=AppIntentManager.register<Request>({
  name:"PlunderWidgetPlay",protocol:AppIntentProtocol.AppIntent,perform
})

  return {Play,WidgetPlay}
}
const scope=globalThis as typeof globalThis & {
  __plunderBoard?:unknown
  __plunderControls?:ReturnType<typeof registerControls>
}
export const {Play,WidgetPlay}=scope.__plunderControls ?? (scope.__plunderControls=registerControls())
