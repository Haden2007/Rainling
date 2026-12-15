import { Message } from './Protocol'

export const WATER='Water555'
export const WATER_MODEL='gpt-6-luna'
export const WATER_URL='https://ai.water555.com/v1/responses'

export function waterToken(value:string):string{
  const token=value.trim().replace(/^Bearer\s+/i,'').trim()
  if(!/^[!-~]{12,512}$/.test(token))throw new Error('invalid token')
  return token
}

export function validModelName(name:string):boolean{
  return /^[a-zA-Z0-9][a-zA-Z0-9._:/+@-]{0,119}$/.test(name)&&!/(sk-|cgk_)[a-z0-9_-]{10,}/i.test(name)
}

interface Source {model:string;messages:Message[]}
interface RequestBody {model:string;instructions:string;input:Message[];store:boolean;stream:boolean}
export function waterBody(body:string):string{
  const source=JSON.parse(body) as Source
  if(!validModelName(source.model))throw new Error('invalid model')
  const instructions:string[]=[]
  const input:Message[]=[]
  for(const msg of source.messages){
    if(msg.role==='system'||msg.role==='developer')instructions.push(msg.content)
    if(msg.role==='user'||msg.role==='assistant')input.push(new Message(msg.role,msg.content))
  }
  if(!input.length)throw new Error('empty input')
  const request:RequestBody={model:source.model,instructions:instructions.join('\n\n'),input:input,store:false,stream:true}
  return JSON.stringify(request)
}

interface Part {type:string;text?:string;refusal?:string}
interface Item {type:string;content?:Part[]}
interface InputDetails {cached_tokens?:number}
interface Usage {input_tokens?:number;output_tokens?:number;input_tokens_details?:InputDetails}
interface WaterResult {status?:string;error?:Object;output_text?:string;output?:Item[];usage?:Usage}
interface WaterEvent {type:string;delta?:string;text?:string;response?:WaterResult}
interface AnswerChoice {message:Message}
interface ChatUsage {prompt_tokens?:number;completion_tokens?:number;prompt_tokens_details?:InputDetails}
interface ChatResult {choices:AnswerChoice[];usage?:ChatUsage}

// The gateway returns either Responses JSON or buffered SSE. Never render reasoning or execute model tools.
export function waterAnswer(raw:string):string{
  let response:WaterResult={}
  let deltas='',done=''
  if(raw.trim().startsWith('{'))response=JSON.parse(raw) as WaterResult
  else{
    let finished=false
    for(const line of raw.split('\n')){
      if(!line.startsWith('data:'))continue
      const data=line.slice(5).trim()
      if(!data)continue
      if(data==='[DONE]'){finished=true;break}
      const ev=JSON.parse(data) as WaterEvent
      switch(ev.type){
        case 'response.output_text.delta':deltas+=ev.delta||'';break
        case 'response.output_text.done':done+=ev.text||'';break
        case 'response.completed':
          if(ev.response)response=ev.response
          finished=true
          break
        case 'response.failed':case 'response.incomplete':case 'error':throw new Error('gateway error')
      }
    }
    if(!finished)throw new Error('incomplete stream')
  }
  if(response.error||(response.status&&response.status!=='completed'))throw new Error('failed response')
  let answer=response.output_text||''
  if(!answer&&response.output){
    for(const item of response.output){
      if(item.type!=='message'||!item.content)continue
      for(const part of item.content){
        if(part.type==='output_text')answer+=part.text||''
        if(part.type==='refusal')answer+=part.refusal||''
      }
    }
  }
  answer=answer||done||deltas
  if(!answer.trim())throw new Error('empty response')
  const result:ChatResult={choices:[{message:new Message('assistant',answer)}]}
  const u=response.usage
  if(u)result.usage={prompt_tokens:u.input_tokens,completion_tokens:u.output_tokens,prompt_tokens_details:u.input_tokens_details}
  return JSON.stringify(result)
}
