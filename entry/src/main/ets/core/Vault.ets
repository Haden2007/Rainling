import { WATER, WATER_MODEL, validModelName, waterToken } from './Water'
import { fileIo as fs } from '@kit.CoreFileKit'
import { asset } from '@kit.AssetStoreKit'
import { preferences } from '@kit.ArkData'
import { common } from '@kit.AbilityKit'
import { configure } from './Chat'
import { DEEP, LUNA, LOCAL, defaultModel } from './Protocol'

let options: preferences.Preferences | undefined

function bytes(text: string): Uint8Array {
  const data = new Uint8Array(text.length)
  for (let i = 0; i < text.length; i++) data[i] = text.charCodeAt(i)
  return data
}

function identity(provider:string=DEEP): asset.AssetMap {
  const fields: asset.AssetMap = new Map()
  fields.set(asset.Tag.ALIAS, bytes(provider===WATER?'rainling.water555.v1':'rainling.deepseek.v1'))
  return fields
}

function load(provider:string=DEEP): string {
  const query = identity(provider)
  query.set(asset.Tag.RETURN_TYPE, asset.ReturnType.ALL)
  const data = asset.querySync(query)[0].get(asset.Tag.SECRET) as Uint8Array
  let key = ''
  for (let i = 0; i < data.length; i++) key += String.fromCharCode(data[i])
  data.fill(0)
  return key
}

function save(key: string,provider:string=DEEP): void {
  if(provider===WATER)key=waterToken(key)
  else if (!/^sk-[a-zA-Z0-9_-]{12,256}$/.test(key)) throw new Error('invalid')
  const data = bytes(key)
  const fields = identity(provider)
  fields.set(asset.Tag.SECRET, data)
  fields.set(asset.Tag.ACCESSIBILITY, asset.Accessibility.DEVICE_UNLOCKED)
  fields.set(asset.Tag.SYNC_TYPE, asset.SyncType.NEVER)
  fields.set(asset.Tag.CONFLICT_RESOLUTION, asset.ConflictResolution.OVERWRITE)
  try { asset.addSync(fields) } finally { data.fill(0) }
  AppStorage.setOrCreate(provider===WATER?'savedWater':'savedDeep', true)
}

export function selectedModel(provider:string):string{
  if(provider===WATER)return options?.getSync('waterName',WATER_MODEL) as string||WATER_MODEL
  if(provider===DEEP)return options?.getSync('deepName',defaultModel(DEEP)) as string||defaultModel(DEEP)
  return defaultModel(provider)
}

export function applyService(provider:string,name:string,input:string):void{
  let key=input.trim()
  const selected=name.trim()
  if(provider!==LOCAL&&provider!==LUNA&&!validModelName(selected))throw new Error('invalid model')
  if(provider===DEEP||provider===WATER){
    if(key)save(key,provider)
    key=load(provider)
    if(!key)throw new Error('missing')
    options?.putSync(provider===WATER?'waterName':'deepName',selected)
  }
  options?.putSync('mode',provider)
  options?.flushSync()
  configure(provider,selected,key)
}

export function forgetService(provider:string):void{
  if(provider!==WATER&&provider!==DEEP)return
  asset.removeSync(identity(provider))
  AppStorage.setOrCreate(provider===WATER?'savedWater':'savedDeep',false)
  if(AppStorage.get<string>('provider')===provider)applyService(LOCAL,'','')
}

// A private HDC deployment can seed an empty vault once. Never change the active service or replace a user's token.
function restoreWater(ctx:common.UIAbilityContext):string{
  let key=''
  try{key=load(WATER)}catch(_){}
  const path=ctx.cacheDir+'/rainling-water.once'
  try{
    if(fs.accessSync(path)){
      try{
        if(!key&&fs.statSync(path).size<=512)save(fs.readTextSync(path),WATER)
      }finally{fs.unlinkSync(path)}
      key=load(WATER)
    }
  }catch(_){}
  AppStorage.setOrCreate('savedWater',key.length>0)
  return key
}

export function restoreService(ctx: common.UIAbilityContext, online: boolean): void {
  try {
    options = preferences.getPreferencesSync(ctx, { name: 'providerOptions' })
    let key = ''
    try { key = load() } catch (_) {}
    if (!options.getSync('personalImported', false)) {
      try {
        const data = ctx.resourceManager.getRawFileContentSync('rainling_default.bin')
        try {
          if (data.length >= 23 && data.length <= 131) {
            if (!key) {
              let seed = ''
              for (let i = 0; i < data.length; i++) seed += String.fromCharCode(data[i])
              save(seed)
              key = seed
              if (!options.hasSync('mode')) options.putSync('mode', DEEP)
            }
            options.putSync('personalImported', true)
            options.flushSync()
          }
        } finally { data.fill(0) }
      } catch (_) { /* Public packages do not have a bootstrap credential. */ }
    }
    const waterKey=restoreWater(ctx)
    const provider = options.getSync('mode', online ? LUNA : LOCAL) as string
    AppStorage.setOrCreate('savedDeep', key.length > 0)
    if (provider === DEEP && key) {
      configure(DEEP,selectedModel(DEEP),key)
    } else if(provider===WATER&&waterKey){
      configure(WATER,selectedModel(WATER),waterKey)
    } else if (provider === LUNA && online) {
      configure(LUNA, defaultModel(LUNA), '')
    } else { configure(LOCAL, '', '') }
  } catch (_) { configure(LOCAL, '', '') }
}
