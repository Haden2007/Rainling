import { common } from '@kit.AbilityKit'
import { fileIo as fs, picker, fileUri } from '@kit.CoreFileKit'
import { image } from '@kit.ImageKit'
import { preferences } from '@kit.ArkData'
import { sheetRows } from './Motion'
import { enterVoice } from './Chat'
import { loadChoices, replaceLeader } from './Choices'
import { mobileReader } from './MobileCast'

let prefs: preferences.Preferences | undefined
let directory: string = ''

function slot(whale: boolean): string {
  return whale ? 'whale' : 'dragon'
}

export function loadSkin(ctx: common.UIAbilityContext): void {
  directory = ctx.filesDir
  try {
    prefs = preferences.getPreferencesSync(ctx, { name: 'costumes' })
    AppStorage.setOrCreate('uniform', prefs.getSync('uniform', 0) as number)
    AppStorage.setOrCreate('petPercent', prefs.getSync('petPercent', 100) as number)
    const oldGap = prefs.getSync('walkGap',60) as number
    AppStorage.setOrCreate('stillSeconds',prefs.getSync('stillSeconds',String(oldGap)) as string)
    AppStorage.setOrCreate('aiWalk', prefs.getSync('aiWalk', false) as boolean)
    AppStorage.setOrCreate('english',prefs.getSync('english',false) as boolean)
    const reader = prefs.getSync('reader', -1) as number
    if (mobileReader(reader)) switchReader(reader)
    else switchPet(reader < 0 && (prefs.getSync('whaleActive', false) as boolean))
    loadChoices(prefs)
  } catch (_) { switchPet(false) }
}

export function wearUniform(index: number): void {
  if (index < 0 || index > 2) return
  AppStorage.setOrCreate('uniform', index)
  try {
    prefs?.putSync('uniform', index)
    prefs?.flushSync()
  } catch (_) {}
}

export function saveSize(percent: number): void {
  try {
    prefs?.putSync('petPercent', percent)
    prefs?.flushSync()
  } catch (_) {}
}

export function setPace(gap: string, ai: boolean): void {
  if(!/^[1-9][0-9]*$/.test(gap))return
  AppStorage.setOrCreate('stillSeconds', gap)
  AppStorage.setOrCreate('aiWalk', ai)
  try {
    prefs?.putSync('stillSeconds', gap)
    prefs?.putSync('aiWalk', ai)
    prefs?.flushSync()
  } catch (_) {}
}

function display(whale: boolean): void {
  let file = ''
  try {
    file = prefs?.getSync(slot(whale), '') as string
    if (file && !fs.accessSync(directory + '/' + file)) file = ''
  } catch (_) { file = '' }
  AppStorage.setOrCreate('hasSkin',!!file)
  const valid = !!file && prefs?.getSync(slot(whale)+'Hidden',false)!==true
  AppStorage.setOrCreate('skin', valid ? fileUri.getUriFromPath(directory + '/' + file) : '')
  AppStorage.setOrCreate('rows', valid ? (file.startsWith('11-') ? 11 : 9) : 3)
}

export function switchPet(whale: boolean): void {
  replaceLeader(whale?1:0)
  AppStorage.setOrCreate('reader', -1)
  AppStorage.setOrCreate('whale', whale)
  try {
    prefs?.putSync('reader', -1)
    prefs?.putSync('whaleActive', whale)
    prefs?.flushSync()
  } catch (_) { console.warn('Unable to persist selection') }
  display(whale)
  enterVoice(whale ? -1 : -2)
}

export function switchReader(index: number): void {
  if (!mobileReader(index)) return
  replaceLeader(index+2)
  AppStorage.setOrCreate('reader', index)
  try {
    prefs?.putSync('reader', index)
    prefs?.flushSync()
  } catch (_) {}
  enterVoice(index)
}

function replace(whale: boolean, file: string): void {
  try {
    if (!prefs) throw new Error('settings')
    const old = prefs.getSync(slot(whale), '') as string
    prefs.putSync(slot(whale)+'Hidden',false)
    prefs.putSync(slot(whale), file)
    prefs.flushSync()
    if (AppStorage.get<boolean>('whale') === whale) display(whale)
    if (old && old !== file && fs.accessSync(directory + '/' + old)) fs.unlinkSync(directory + '/' + old)
  } catch (_) { throw new Error('storage') }
}

export function wearDefault(hide:boolean):void{
  const whale=AppStorage.get<boolean>('whale')===true
  if(!prefs)throw new Error('storage')
  prefs.putSync(slot(whale)+'Hidden',hide)
  prefs.flushSync()
  display(whale)
}

export function resetSkin(): void {
  replace(AppStorage.get<boolean>('whale') === true, '')
}

export async function importSkin(ctx: common.UIAbilityContext): Promise<boolean> {
  const whale = AppStorage.get<boolean>('whale') === true
  const files = await new picker.DocumentViewPicker(ctx).select({
    maxSelectNumber: 1, fileSuffixFilters: ['图集|.webp,.png']
  })
  if (files.length === 0) return false
  let source: fs.File | undefined = undefined
  try {
    source = fs.openSync(files[0], fs.OpenMode.READ_ONLY)
    try {
      const size = fs.statSync(source.fd).size
      if (size <= 0 || size > 16 * 1024 * 1024) throw new Error('size')
      const decoder = image.createImageSource(source.fd)
      try {
        const info = await decoder.getImageInfo()
        const rows = sheetRows(info.size.width, info.size.height)
        if (!rows) throw new Error('layout')
        const bitmap = await decoder.createPixelMap()
        await bitmap.release()
        const file = rows + '-' + slot(whale) + '-' + Date.now() +
          (info.mimeType === 'image/png' ? '.png' : '.webp')
        await fs.copyFile(source.fd, directory + '/' + file)
        replace(whale, file)
        return true
      } finally { await decoder.release() }
    } finally { if (source) fs.closeSync(source) }
  } catch (_) { throw new Error('Invalid sprite sheet or storage error') }
}
