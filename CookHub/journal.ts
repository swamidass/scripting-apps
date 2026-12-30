import { type Reading, type Source, isFresh } from "./devices"
export type Sample=Reading & {source:Source|"Manual"}
export type Cook={title:string,started:number,ended?:number,samples:Sample[],notes:{at:number,text:string}[]}
const active="cookhub.active",history="cookhub.history"
export function current(){return Storage.get<Cook>(active)}
export function recent(){return Storage.get<Cook[]>(history)??[]}
export function save(c:Cook){if(!Storage.set(active,c))throw Error("Could not store the cook.")}
export function record(c:Cook,source:Source,rows:Reading[],now:number){
  const latest=new Map<string,number>()
  for(const s of c.samples)latest.set(s.id,s.at)
  const add=rows.filter(r=>isFresh(r,now)&&r.at>=c.started-120000&&r.at>(latest.get(r.id)??0)).map(r=>({...r,source}))
  return add.length?{...c,samples:c.samples.concat(add)}:c
}
export function archive(c:Cook){
  if(!Storage.set(history,[c,...recent().filter(x=>x.started!==c.started)].slice(0,20)))throw Error("Could not save history.")
  Storage.remove(active)
}
export function exportCook(c:Cook){
  if(!FileManager.isiCloudEnabled)throw Error("iCloud Drive unavailable")
  const name="CookHub-"+c.started+".json"
  FileManager.writeAsStringSync(FileManager.iCloudDocumentsDirectory+"/"+name,JSON.stringify(c))
  return name
}
