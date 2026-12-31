import { type Reading, type Source, isFresh } from "./devices"
export type Sample=Reading & {source:Source|"Manual"}
export type Cook={title:string,started:number,ended?:number,samples:Sample[],notes:{at:number,text:string}[]}
const active="cookhub.active",history="cookhub.history"
export function current(){return Storage.get<Cook>(active)}
export function recent(){return Storage.get<Cook[]>(history)??[]}
function draft(c:Cook){return path("CookHub-active-"+c.started+".json")}
export function save(c:Cook){
  if(!Storage.set(active,c))throw Error("Could not store the cook.")
  try{FileManager.writeAsStringSync(draft(c),JSON.stringify(c));return true}
  catch{return false}
}
export function record(c:Cook,source:Source,rows:Reading[],now:number){
  const latest=new Map<string,number>()
  for(const s of c.samples)latest.set(s.id,s.at)
  const add=rows.filter(r=>isFresh(r,now)&&r.at>=c.started-120000&&r.at>(latest.get(r.id)??0)).map(r=>({...r,source}))
  return add.length?{...c,samples:c.samples.concat(add)}:c
}
export function archive(c:Cook){
  exportCook(c)
  if(!Storage.set(history,[c,...recent().filter(x=>x.started!==c.started)].slice(0,20)))throw Error("Could not save history.")
  Storage.remove(active)
  if(current())throw Error("Active journal unavailable")
  try{if(FileManager.existsSync(draft(c)))FileManager.removeSync(draft(c))}catch{}
}
export function exportCook(c:Cook){
  if(!FileManager.isiCloudEnabled)throw Error("iCloud Drive unavailable")
  const name="CookHub-"+c.started+".json"
  FileManager.writeAsStringSync(FileManager.iCloudDocumentsDirectory+"/"+name,JSON.stringify(c))
  return name
}

export type Device={id:string,name:string,kind:Source|"Manual"}
function path(file:string){
  if(!FileManager.isiCloudEnabled)throw Error("Enable iCloud Drive for Scripting.")
  return FileManager.iCloudDocumentsDirectory+"/"+file
}
const roster="CookHub-devices.json"
let version=""
function contents(){
  const file=path(roster)
  if(!FileManager.existsSync(file))return ""
  const raw=FileManager.readAsStringSync(file)
  if(!raw)throw Error("Download the device list in Files and reopen CookHub.")
  return raw
}
export function devices(){
  const raw=contents()
  const list:Device[]=raw?JSON.parse(raw):[]
  if(!Array.isArray(list)||list.some(d=>!d.id||!d.name||!["Pit Boss","Manual","MEATER","FireBoard"].includes(d.kind)))throw Error("Invalid device list")
  version=raw
  return list
}
export function update(list:Device[]){
  if(contents()!==version)throw Error("Device list changed. Reopen CookHub.")
  const data=JSON.stringify(list)
  FileManager.writeAsStringSync(path(roster),data)
  version=data
}
export function historyFiles(){
  return FileManager.readDirectorySync(path("")).filter(name=>/^CookHub-\d+\.json$/.test(name))
}
export async function fromCloud(name:string):Promise<Cook>{
  const file=path(name)
  let raw
  try{raw=FileManager.readAsStringSync(file)}catch{}
  if(!raw){await FileManager.downloadFileFromiCloud(file);raw=FileManager.readAsStringSync(file)}
  const c=JSON.parse(raw||"null")
  if(!c?.ended||name!=="CookHub-"+c.started+".json"||typeof c.title!=="string"||!Array.isArray(c.samples)||!Array.isArray(c.notes))throw Error("Invalid cook")
  return c
}
