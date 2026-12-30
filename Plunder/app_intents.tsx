import { AppIntentManager, AppIntentProtocol } from "scripting"
import { type Command, apply, readGame, saveGame, revision } from "./game"
import { publish } from "./sync"
// Register the activity builder in the intent host as well as the main app.
import "./live_activity"

export type Request={cmd:Command,stamp:number}
export async function perform({cmd,stamp}:Request){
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
export const Play=AppIntentManager.register<Request>({
  name:"PlunderPlay",protocol:AppIntentProtocol.LiveActivityIntent,perform
})
export const WidgetPlay=AppIntentManager.register<Request>({
  name:"PlunderWidgetPlay",protocol:AppIntentProtocol.AppIntent,perform
})
