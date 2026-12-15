const {contextBridge,ipcRenderer}=require('electron')
contextBridge.exposeInMainWorld('desk',{
  send:(key,data)=>ipcRenderer.send('event',key,data),
  call:(key,data)=>ipcRenderer.invoke('invoke',key,data),
  listen:fn=>ipcRenderer.on('update',(_,key,data)=>fn(key,data))
})
