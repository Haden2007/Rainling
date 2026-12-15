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

function identity(): asset.AssetMap {
  const fields: asset.AssetMap = new Map()
  fields.set(asset.Tag.ALIAS, bytes('rainling.deepseek.v1'))
  return fields
}

function load(): string {
  const query = identity()
  query.set(asset.Tag.RETURN_TYPE, asset.ReturnType.ALL)
  const data = asset.querySync(query)[0].get(asset.Tag.SECRET) as Uint8Array
  let key = ''
  for (let i = 0; i < data.length; i++) key += String.fromCharCode(data[i])
  data.fill(0)
  return key
}

function save(key: string): void {
  if (!/^sk-[a-zA-Z0-9_-]{12,256}$/.test(key)) throw new Error('invalid')
  const data = bytes(key)
  const fields = identity()
  fields.set(asset.Tag.SECRET, data)
  fields.set(asset.Tag.ACCESSIBILITY, asset.Accessibility.DEVICE_UNLOCKED)
  fields.set(asset.Tag.SYNC_TYPE, asset.SyncType.NEVER)
  fields.set(asset.Tag.CONFLICT_RESOLUTION, asset.ConflictResolution.OVERWRITE)
  try { asset.addSync(fields) } finally { data.fill(0) }
  AppStorage.setOrCreate('savedDeep', true)
}

export function applyService(provider: string, name: string, input: string): void {
  let key = input.trim()
  if (provider === DEEP) {
    if (key) save(key)
    key = load()
    if (!key) throw new Error('missing')
    options?.putSync('deepName', name.trim())
  }
  options?.putSync('mode', provider)
  options?.flushSync()
  configure(provider, name, key)
}

export function forgetDeep(): void {
  asset.removeSync(identity())
  AppStorage.setOrCreate('savedDeep', false)
  if (AppStorage.get<string>('provider') === DEEP) applyService(LOCAL, '', '')
}

export function restoreService(ctx: common.UIAbilityContext, online: boolean): void {
  try {
    options = preferences.getPreferencesSync(ctx, { name: 'providerOptions' })
    const provider = options.getSync('mode', online ? LUNA : LOCAL) as string
    let key = ''
    try { key = load() } catch (_) {}
    AppStorage.setOrCreate('savedDeep', key.length > 0)
    if (provider === DEEP && key) {
      configure(DEEP, options.getSync('deepName', defaultModel(DEEP)) as string, key)
    } else if (provider === LUNA && online) {
      configure(LUNA, defaultModel(LUNA), '')
    } else { configure(LOCAL, '', '') }
  } catch (_) { configure(LOCAL, '', '') }
}
