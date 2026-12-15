'use strict'
// One renderer per WebView. Share topology and skin weights with HarmonyOS.
const portrait=(()=>{
  let renderer,atlas
  const surfaces=[]
  function create(){
    const view=document.createElement('canvas')
    view.width=view.height=418
    const gl=view.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:false,depth:false,stencil:false})
    if(!gl)return null
    const program=gl.createProgram()
    function add(type,source){
      const shader=gl.createShader(type)
      gl.shaderSource(shader,source);gl.compileShader(shader)
      gl.attachShader(program,shader);gl.deleteShader(shader)
    }
    add(gl.VERTEX_SHADER,'attribute vec2 point,uv; varying vec2 tex; void main(){tex=uv; gl_Position=vec4(point*vec2(1.,-1.)/209.+vec2(-1.,1.),0.,1.);}')
    add(gl.FRAGMENT_SHADER,'precision mediump float; varying vec2 tex; uniform sampler2D picture; void main(){gl_FragColor=texture2D(picture,tex);}')
    gl.linkProgram(program)
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))return null
    gl.useProgram(program)
    const uv=[],indices=[],w=meshColumns,h=meshRows
    for(let y=0;y<=h;y++)for(let x=0;x<=w;x++){
      uv.push(x/w,y/h)
      if(x<w&&y<h){
        const i=y*(w+1)+x,j=i+w+1
        indices.push(i,i+1,j,j,i+1,j+1)
      }
    }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer())
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices),gl.STATIC_DRAW)
    for(const name of ['uv','point']){
      const attr=gl.getAttribLocation(program,name)
      gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
      gl.enableVertexAttribArray(attr)
      gl.vertexAttribPointer(attr,2,gl.FLOAT,false,0,0)
      if(name==='uv')gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(uv),gl.STATIC_DRAW)
    }
    const vertices=new Float32Array(uv.length)
    gl.bufferData(gl.ARRAY_BUFFER,vertices.byteLength,gl.DYNAMIC_DRAW)
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true)
    const textures=Array.from({length:4},()=>gl.createTexture()),bound=[]
    view.addEventListener('webglcontextlost',e=>e.preventDefault())
    view.addEventListener('webglcontextrestored',()=>{renderer=undefined})
    return (ctx,surface,blink,points)=>{
      if(gl.isContextLost())return false
      gl.bindTexture(gl.TEXTURE_2D,textures[blink])
      if(bound[blink]!==surface){
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
        for(const axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,axis,gl.CLAMP_TO_EDGE)
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,surface)
        bound[blink]=surface
      }
      vertices.set(points)
      gl.bufferSubData(gl.ARRAY_BUFFER,0,vertices)
      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0)
      if(gl.isContextLost()||gl.getError()!==gl.NO_ERROR)return false
      ctx.drawImage(view,0,0)
      return true
    }
  }
  return (ctx,sheet,nodes)=>{
    const find=i=>nodes.find(n=>n[0]===i)
    const head=find(1)||find(2)
    if(!head)return false
    const key=nodes.length===7&&[31,32].includes(nodes[0][0])
    const torso=key?nodes[0]:find(0),tips=find(23),left=find(25),right=find(26)
    if(!torso||!tips||!left||!right)return false
    if(sheet!==atlas){atlas=sheet;surfaces.length=0}
    const blink=key?torso[0]-29:head[0]-1
    if(!surfaces[blink]){
      const s=document.createElement('canvas'),d=sheet.naturalWidth/5
      s.width=s.height=418
      const ink=s.getContext('2d')
      for(const [i] of key?[torso]:nodes)if(i!==21&&i!==22)ink.drawImage(sheet,i%5*d,Math.floor(i/5)*d,d,d,0,0,418,418)
      surfaces[blink]=s
    }
    try{
      if(renderer===undefined)renderer=create()
      if(renderer&&renderer(ctx,surfaces[blink],blink,portraitVertices(torso,head,tips,left,right,key?nodes.slice(5):[])))return true
    }catch{renderer=null}
    // Some Android WebViews block WebGL. Sample the transition in output-space
    // rows, using integer clip boundaries so no gaps appear between adjacent rows.
    // Map both transforms around the neck, so the face and soles stay registered.
    const [,x,y,a,sx,sy,u,v]=head
    const body=affine(torso),bx=mappedX(body,u,v),by=mappedY(body,u,v)
    const top=Math.round(y+8),bottom=Math.round(top+(torso[7]-v)*.47*torso[5])
    if(!ctx.clip)return false
    const ink=surfaces[blink]
    const band=(start,end,t)=>{
      ctx.save()
      ctx.beginPath();ctx.rect(0,start,418,end-start);ctx.clip()
      ctx.translate(x+(bx-x)*t,y+(by-y)*t)
      ctx.rotate(a+(torso[3]-a)*t)
      ctx.scale(sx+(torso[4]-sx)*t,sy+(torso[5]-sy)*t)
      ctx.drawImage(ink,-u,-v)
      ctx.restore()
    }
    band(0,top,0)
    for(let j=top;j<bottom;j+=2)band(j,Math.min(j+2,bottom),ramp((j+1-top)/(bottom-top)))
    band(bottom,418,1)
    return true
  }
})()
