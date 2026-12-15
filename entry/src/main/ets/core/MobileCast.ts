// Persistent role and atlas numbers are shared with Windows. Never renumber a saved preference.
export const mobileRoles:number[]=[2,9,3,0,1]
export const mobileMask:number=(1<<0)|(1<<1)|(1<<2)|(1<<3)|(1<<9)
export function mobileReader(index:number):boolean{
  return index===0||index===1||index===7
}
export function nextMobileReader(index:number):number{
  return index===0?7:index===7?1:0
}
