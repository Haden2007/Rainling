// Preserve the full response for the transcript. Only the small floating bubble is paginated.
export function splitBubbles(text:string):string[]{
  const pages:string[]=[]
  for(const part of text.split(/(?<=[。！？!?])|(?<=\.)\s+|\n+/)){
    let rest=part.trim()
    while(rest.length>0){
      let units=0,end=0,space=0
      for(const ch of rest){
        units+=ch.charCodeAt(0)>255?2:1
        if(units>60)break
        end+=ch.length
        if(/\s/.test(ch))space=end
      }
      if(end<rest.length&&space>end/2)end=space
      pages.push(rest.slice(0,end).trim())
      rest=rest.slice(end).trim()
    }
  }
  return pages
}
