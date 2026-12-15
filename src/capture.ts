// Capture only WebGL output. The debug text lives outside the canvas.
export function capture(canvas:HTMLCanvasElement, notify:(msg:string)=>void) {
  let recorder:MediaRecorder | undefined
  let stream:MediaStream | undefined
  function release(){
    stream?.getTracks().forEach(track=>track.stop())
    stream=undefined
    recorder=undefined
  }
  function start(){
    if(recorder)return
    try{
      const formats=["video/webm;codecs=vp9","video/webm;codecs=vp8","video/mp4","video/webm"]
      const mimeType=formats.find(type=>MediaRecorder.isTypeSupported(type))
      if(!mimeType)throw Error("No supported format")
      stream=canvas.captureStream(60)
      const rec=new MediaRecorder(stream,{mimeType,videoBitsPerSecond:20000000})
      const chunks:Blob[]=[]
      rec.ondataavailable=event=>{if(event.data.size)chunks.push(event.data)}
      rec.onstop=()=>{
        release()
        if(!chunks.length){notify("Recording empty");return}
        const url=URL.createObjectURL(new Blob(chunks,{type:mimeType}))
        const link=document.createElement("a")
        link.href=url
        link.download="DALER-"+Date.now()+(mimeType.includes("mp4")?".mp4":".webm")
        link.click()
        setTimeout(()=>URL.revokeObjectURL(url),60000)
        notify("Exported  ·  "+(chunks.reduce((n,b)=>n+b.size,0)/1e6).toFixed(1)+" MB")
      }
      rec.onerror=()=>notify("Recording failed")
      rec.start(1000)
      recorder=rec
      notify("Recording  ·  C to save")
    }catch{
      release()
      notify("Canvas recording unavailable in this browser")
    }
  }
  return {
    get active(){return !!recorder},
    toggle(){
      if(!recorder)start()
      else if(recorder.state!=="inactive")recorder.stop()
    }
  }
}
