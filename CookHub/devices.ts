import { fetch } from "scripting"

export type Source="MEATER"|"FireBoard"|"Pit Boss"
export const sources:Source[]=["MEATER","FireBoard","Pit Boss"]
export type Access={token:string, url?:string}
export type Reading={id:string,name:string,c:number,at:number,ambient?:number,target?:number,
  state?:string,remaining?:number,elapsed?:number,peak?:number}
const meater="https://public-api.cloud.meater.com/v1"
const fire="https://fireboard.io/api"
export class Problem extends Error {}
export function message(e:unknown){return e instanceof Problem?e.message:"Connection failed. Check the network and try again."}
function numeric(x:any):number|undefined{
  if(typeof x==="number"&&Number.isFinite(x))return x
  if(typeof x==="string"&&x.trim()&&Number.isFinite(Number(x)))return Number(x)
  return undefined
}
function asC(value:any,unit:string){
  const n=numeric(value)
  return n===undefined?undefined:unit==="F"?(n-32)*5/9:unit==="C"?n:undefined
}
function time(value:any){
  const n=numeric(value)
  const at=n===undefined?Date.parse(String(value)):n<1e12?n*1000:n
  return Number.isFinite(at)&&at>0?at:0
}
export function isFresh(r:Reading,now:number){return r.at>0&&now-r.at<120000&&r.at<=now+30000}
export function degrees(c:number|undefined,f:boolean){
  if(c===undefined)return "—"
  return (Math.round((f?c*1.8+32:c)*10)/10)+(f?"°F":"°C")
}
export function bridgeURL(input:string){
  const base=input.trim().replace(/\/+$/,"")
  if(!/^https:\/\/[a-zA-Z0-9.-]+(:[0-9]{1,5})?$/.test(base))throw new Problem("Use the bridge HTTPS origin without a path, credentials or query.")
  return base+"/v1/readings"
}
async function request(url:string,auth?:string,body?:object){
  const headers:Record<string,string>={"User-Agent":"CookHub/2.0 (Scripting iOS)",Accept:"application/json","Cache-Control":"no-cache"}
  if(auth)headers.Authorization=auth
  if(body)headers["Content-Type"]="application/json"
  const res=await fetch(url,{method:body?"POST":"GET",headers,body:body?JSON.stringify(body):undefined,
    timeout:15,handleRedirect:async()=>null})
  if(res.status===429)throw new Problem("Rate limited. Paused for five minutes.")
  if(res.status===401||res.status===403)throw new Problem(body?"Sign-in failed. Check your account details.":"Access denied. Reconnect this source.")
  if(res.status===503)throw new Problem("Service unavailable. Check device connectivity and try again.")
  if(res.status<200||res.status>=300)throw new Problem("Service returned HTTP "+res.status+".")
  try{return await res.json()}catch{throw new Problem("The service did not return JSON.")}
}
export async function login(source:Exclude<Source,"Pit Boss">,account:string,password:string):Promise<Access>{
  const m=source==="MEATER"
  const response=await request(m?meater+"/login":fire+"/rest-auth/login/",undefined,
    m?{email:account.trim(),password}:{username:account.trim(),password})
  const token=m?response?.data?.token:response?.key
  if(typeof token!=="string"||!token.trim())throw new Problem("No access token returned. Verify sign-in with the vendor.")
  return {token}
}
export function parse(source:Source,body:any):Reading[]{
  const out:Reading[]=[]
  const list=source==="MEATER"?body?.data?.devices:source==="FireBoard"?(body?.results??body):body?.readings
  if(!Array.isArray(list))throw new Problem("Unexpected device response. Check the connection.")
  let invalid=false
  for(const d of list){
    if(!d)continue
    if(source==="MEATER"){
      const c=numeric(d.temperature?.internal), cook=d.cook
      if(c===undefined||d.id==null){invalid=true;continue}
      const suffix=String(d.id).slice(-4)
      out.push({id:"meater/"+d.id,name:(cook?.name||"Probe")+" · "+suffix,c,at:time(d.updated_at),
        ambient:numeric(d.temperature.ambient),state:cook?.state,target:numeric(cook?.temperature?.target),
        remaining:numeric(cook?.time?.remaining),elapsed:numeric(cook?.time?.elapsed),peak:numeric(cook?.temperature?.peak)})
    }else if(source==="FireBoard"){
      for(const r of d.latest_temps??[]){
        const n=r.channel, label=d.channels?.find((ch:any)=>String(ch.channel)===String(n))?.channel_label
        const unit=Number(r.degreetype)===2?"F":Number(r.degreetype)===1?"C":""
        const c=asC(r.temp,unit)
        if(c===undefined||n==null){invalid=true;continue}
        out.push({id:"fire/"+(d.uuid??d.id)+"/"+n,name:(d.title||"FireBoard")+" · "+(label||"Channel "+n),c,at:time(r.created??r.date)})
      }
    }else{
      const c=asC(d.value,d.unit)
      if(!d.id||c===undefined){invalid=true;continue}
      out.push({id:"pit/"+d.id,name:String(d.name||d.id),c,at:time(d.at),target:asC(d.target,d.unit)})
    }
  }
  if(invalid&&!out.length)throw new Problem("No usable readings. Check temperature units and sensor data.")
  return out
}
export async function read(source:Source,access:Access){
  const url=source==="MEATER"?meater+"/devices":source==="FireBoard"?fire+"/v1/devices.json":bridgeURL(access.url||"")
  return parse(source,await request(url,(source==="FireBoard"?"Token ":"Bearer ")+access.token))
}
