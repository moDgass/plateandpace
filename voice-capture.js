'use strict'
// Worklet emits mono PCM blocks. Its output stays silent, including while the
// user has speakers enabled. The main thread owns the time and sample limits.
class PaceVoiceCapture extends AudioWorkletProcessor{
 constructor(){
  super()
  this.block=new Float32Array(2048)
  this.offset=0
  this.port.onmessage=({data})=>{
   if(data==='stop'){
    this.flush()
    this.port.postMessage('end')
    this.ended=true
   }
  }
 }
 flush(){
  if(!this.offset)return
  const block=this.block.slice(0,this.offset)
  this.port.postMessage(block,[block.buffer])
  this.offset=0
 }
 process(inputs){
  if(this.ended)return false
  const channel=inputs[0]?.[0]
  if(!channel)return true
  for(const sample of channel){
   this.block[this.offset++]=sample
   if(this.offset===this.block.length)this.flush()
  }
  return true
 }
}
registerProcessor('pace-voice',PaceVoiceCapture)
