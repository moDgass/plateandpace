'use strict'
// Voice drafts are ephemeral. A recording has a short lifetime and a separate
// approval step. Only the text in the normal composer can become a chat turn.
globalThis.PaceVoice=(()=>{
 const sampleRate=16000,seconds=45
 const icon=(p,size=20)=>`<svg width="${size}" height="${size}" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`
 const glyph=icon('<rect x="9" y="2.5" width="6" height="12" rx="3"/><path d="M5 10.5a7 7 0 0 0 14 0M12 18v3.5M9 21.5h6"/>')
 const mic=()=>'<button type="button" data-voice="new" class="voice-mic" title="Voice message" aria-label="Speak · Record voice message">'+glyph+'<span>Speak</span></button>'
 const btn=(name,label,cls='')=>`<button type="button" data-voice="${name}" class="voice-action ${cls}">${label}</button>`
 const clock=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')
 const localMode=input=>input.id==='say'||input.closest('.setup-say')?.dataset.voiceLocal==='true'||input.id==='pace-input'&&!!document.querySelector('[data-pace="mode"]')?.checked
 let active
 const composers='#pace-input,#setup-say,#say'
 const noticeEvents=new WeakMap()
 function resize(el){
  if(!el?.isConnected||!el.matches(composers))return
  el.style.height='auto'
  if(el.value)el.style.height=Math.ceil(el.scrollHeight+1)+'px'
 }
 document.addEventListener('input',e=>{if(e.target.matches(composers))resize(e.target)})
 document.addEventListener('submit',e=>{
  const input=e.target.querySelector(composers)
  if(input)requestAnimationFrame(()=>resize(input))
 })
 document.addEventListener('keydown',e=>{
  if(e.key==='Enter'&&e.target.matches(composers))requestAnimationFrame(()=>resize(e.target))
 })
 const current=c=>active===c&&c.input.isConnected&&dialog.open
 function stopPlay(c){
  if(c.player){c.player.onended=null;try{c.player.stop()}catch{}c.player.disconnect();c.player=null}
 }
 function release(c){
  clearInterval(c.timer);clearTimeout(c.timeout);clearTimeout(c.wait)
  for(const t of c.stream?.getTracks()||[]){t.onended=null;t.stop()}
  c.stream=null
  if(c.node){c.node.port.onmessage=null;c.node.port.close();c.node.disconnect();c.node=null}
  c.source?.disconnect();c.source=null
  if(c.rec){
   c.rec.onresult=c.rec.onerror=c.rec.onend=c.rec.onstart=null
   try{c.rec.abort()}catch{}
   c.rec=null
  }
 }
 function dispose(c){
  if(active!==c)return
  active=null;c.request?.abort();stopPlay(c);release(c)
  c.ctx?.close().catch(()=>{})
  c.buf=c.samples=c.audio=null
  c.box.classList.remove('voice-open');c.panel.remove()
 }
 function note(input,words,previous){
  if(!input.isConnected)return
  const box=input.closest('.compose')
  box.parentElement.querySelector('.voice-note')?.remove()
  const message=document.createElement('div')
  message.className='voice-note'
  const span=document.createElement('span')
  span.setAttribute('role','status');span.textContent=words
  message.append(span)
  if(previous!=null){
   const undo=document.createElement('button')
   undo.type='button';undo.className='textbtn';undo.textContent='Undo'
   undo.onclick=()=>{input.value=previous;input.dispatchEvent(new Event('input',{bubbles:true}));input.focus()}
   message.append(undo)
  }
  box.after(message)
  noticeEvents.get(input)?.abort()
  const ctrl=new AbortController(),signal=ctrl.signal
  noticeEvents.set(input,ctrl)
  const clear=()=>{message.remove();ctrl.abort()}
  input.addEventListener('input',clear,{signal})
  box.querySelector('[type=submit],[data-start=tell]')?.addEventListener('click',clear,{signal})
  input.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey)clear()},{signal})
 }
 function cancel(c,message){
  if(active!==c)return
  dispose(c)
  if(!c.input.isConnected||!dialog.open)return
  if(message)note(c.input,message)
  c.box.querySelector('.voice-mic')?.focus({preventScroll:true})
 }
 function insert(c,raw){
  if(!current(c))return
  const text=raw.trim()
  if(!text)return cancel(c,'I didn’t hear any words. Try again or type your message.')
  const input=c.input,before=input.value
  dispose(c)
  const next=before+(before&&!/\s$/.test(before)?' ':'')+text
  input.value=next
  input.dispatchEvent(new Event('input',{bubbles:true}))
  const label=input.closest('.compose').querySelector('[type=submit],[data-start=tell]')?.textContent.trim()||'Send'
  note(input,'Check your words and numbers, then tap '+label+'.',before)
  input.setSelectionRange(next.length,next.length)
  input.scrollTop=input.scrollHeight
  if(!matchMedia('(pointer: coarse)').matches)input.focus({preventScroll:true})
  else c.box.querySelector('.voice-mic')?.focus({preventScroll:true})
  c.box.scrollIntoView({block:'nearest'})
 }
 function stage(c,type,title,hint,buttons=''){
  if(!current(c))return
  c.stage=type
  const panel=c.panel
  panel.dataset.step=type
  panel.innerHTML=`<div class="voice-head"><span class="voice-badge">${glyph}</span><strong role="status"></strong><span class="voice-time"></span>
    <button class="voice-close" data-voice="cancel" type="button" aria-label="Cancel voice message">${ic('x',18)}</button></div>
   <div class="voice-wave" aria-hidden="true">${Array.from({length:38},()=>'<i></i>').join('')}</div>
   <p class="voice-hint"></p>${buttons?'<div class="voice-actions">'+buttons+'</div>':''}`
  panel.querySelector('strong').textContent=title
  panel.querySelector('.voice-hint').textContent=hint
  c.time=panel.querySelector('.voice-time')
  c.bars=[...panel.querySelectorAll('i')]
  if(c.duration)c.time.textContent=clock(c.duration)
  if(c.shape)plot(c,c.shape)
  ;(panel.querySelector('.voice-actions button')||panel.querySelector('.voice-close')).focus({preventScroll:true})
  if(type!=='upload')panel.scrollIntoView({block:'nearest'})
 }
 function plot(c,values){
  c.bars.forEach((el,i)=>{el.style.height=Math.round(3+Math.min(1,Math.sqrt(values[i]||0)*1.24)*25)+'px'})
 }
 function warn(c,reason){
  if(!current(c))return
  const kind=reason?.name||reason?.error||reason
  const text=({
   NotAllowedError:'Microphone access is off. Allow the microphone for this site in browser settings, or type instead.',
   SecurityError:'Open Plate & Pace in Safari or Chrome to allow the microphone.',
   NotFoundError:'No microphone was found. Connect one or use the keyboard.',
   NotReadableError:'The microphone is busy. Close other recording apps and try again.',
   'not-allowed':'Microphone access is off. Allow access or type your message.',
   'no-speech':'I didn’t hear any words. Try again closer to the microphone.',
   local:'On-device speech isn’t installed in this browser. Type or use offline keyboard dictation. No audio was sent.',
   unavailable:'Voice needs a microphone in a supported browser. Try Safari or Chrome, or use keyboard dictation.',
   quiet:'I couldn’t hear enough audio. Try speaking for a little longer or check your microphone.',
   interrupted:'Recording stopped. Try again when the microphone is available.'
  })[kind]
  cancel(c,text||'I couldn’t start the microphone. Try again in your browser or type your message.')
 }
 function startClock(c){
  clearTimeout(c.wait)
  const start=performance.now()
  const tip=c.local?'Using installed on-device speech. Stop to review your draft.':'Transcribe sends audio to Cloudflare. Stop to listen first. Leave out private details.'
  stage(c,'record','Listening',tip,btn('stop',icon('<rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor"/>',17)+(c.local?'Use text':'Stop'),'v-stop')+(c.local?'':btn('convert','Transcribe '+ic('arrow',16),'v-main')))
  let values=[]
  const tick=()=>{
   if(!current(c)||c.stage!=='record')return
   const elapsed=(performance.now()-start)/1000
   c.time.textContent=clock(Math.min(elapsed,seconds))+' / '+clock(seconds)
   values.push(c.peak||0)
   if(values.length>38)values.shift()
   plot(c,Array(38-values.length).fill(0).concat(values));c.peak=0
   if(elapsed>=seconds)stop(c,false)
  }
  tick();c.timer=setInterval(tick,85)
 }
 // A local-only choice is never silently changed to browser cloud recognition.
 async function local(c){
  const Speech=window.SpeechRecognition||window.webkitSpeechRecognition
  if(typeof Speech?.available!=='function'||!('processLocally' in Speech.prototype))return warn(c,'local')
  let state
  try{state=await Speech.available({langs:['en-US'],processLocally:true})}catch{}
  if(!current(c))return
  if(state!=='available')return warn(c,'local')
  const rec=c.rec=new Speech()
  rec.lang='en-US';rec.processLocally=true;rec.continuous=true;rec.interimResults=true
  if(rec.processLocally!==true)return warn(c,'local')
  rec.onstart=()=>{if(current(c)&&c.stage==='start')startClock(c)}
  rec.onresult=e=>{
   if(!current(c))return
   c.words=Array.from(e.results,r=>r[0].transcript.trim()).join(' ')
   c.peak=.18
   c.panel.querySelector('.voice-hint').textContent=c.words.slice(-150)
  }
  rec.onerror=e=>warn(c,e.error)
  rec.onend=()=>insert(c,c.words||'')
  rec.start()
 }
 async function record(c){
  const Audio=window.AudioContext||window.webkitAudioContext
  if(!window.isSecureContext||!Audio||!window.AudioWorkletNode||!navigator.mediaDevices?.getUserMedia)return warn(c,'unavailable')
  const ctx=c.ctx=new Audio()
  if(!ctx.audioWorklet)return warn(c,'unavailable')
  // Microphone requests can outlive the permission dialog. Dispose late streams.
  const input=navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:true,noiseSuppression:true},video:false}).then(stream=>{
   if(!current(c)){stream.getTracks().forEach(t=>t.stop());return}
   c.stream=stream
   for(const t of stream.getTracks())t.onended=()=>warn(c,'interrupted')
  })
  await Promise.all([input,ctx.resume(),ctx.audioWorklet.addModule('voice-capture.js')])
  if(!current(c))return
  c.source=ctx.createMediaStreamSource(c.stream)
  const node=c.node=new AudioWorkletNode(ctx,'pace-voice',{channelCount:1,channelCountMode:'explicit',numberOfInputs:1,numberOfOutputs:1,outputChannelCount:[1]})
  const buf=c.buf=new Float32Array(ctx.sampleRate*seconds)
  c.n=0;c.max=0
  node.onprocessorerror=()=>warn(c,'interrupted')
  node.port.onmessage=({data})=>{
   if(!current(c))return
   if(data==='end')return finish(c)
   const n=Math.min(buf.length-c.n,data.length)
   if(n<=0)return
   buf.set(data.subarray(0,n),c.n);c.n+=n
   let energy=0,peak=0
   for(let j=0;j<n;j+=4){energy+=data[j]*data[j];peak=Math.max(peak,Math.abs(data[j]))}
   c.peak=Math.max(c.peak||0,Math.sqrt(energy*4/n));c.max=Math.max(c.max,peak)
   if(c.n>=buf.length)stop(c,false)
  }
  c.source.connect(node);node.connect(ctx.destination)
  startClock(c)
 }
 function stop(c,convert){
  if(!current(c)||c.stage!=='record')return
  clearInterval(c.timer);c.stage='finishing'
  if(c.local){
   c.timeout=setTimeout(()=>insert(c,c.words||''),1800)
   try{c.rec.stop()}catch{insert(c,c.words||'')}
   return
  }
  c.convert=convert
  c.node.port.postMessage('stop')
  for(const t of c.stream.getTracks()){t.onended=null;t.stop()}
  c.timeout=setTimeout(()=>finish(c),350)
 }
 function finish(c){
  if(!current(c)||c.stage!=='finishing')return
  release(c)
  const ratio=c.ctx.sampleRate/sampleRate,length=Math.min(sampleRate*seconds,Math.floor(c.n/ratio))
  if(length<sampleRate/2||c.max<.004)return warn(c,'quiet')
  c.duration=length/sampleRate
  const samples=c.samples=new Int16Array(length)
  c.shape=Array(38).fill(0)
  for(let i=0;i<length;i++){
   const first=Math.floor(i*ratio),end=Math.max(first+1,Math.floor((i+1)*ratio))
   let sum=0
   for(let p=first;p<end;p++)sum+=c.buf[p]
   const v=Math.max(-1,Math.min(1,sum/(end-first)))
   samples[i]=Math.round(32767*v)
   const k=Math.floor(i*38/length)
   c.shape[k]=Math.max(c.shape[k],Math.abs(v))
  }
  c.buf=null
  if(c.convert)convert(c)
  else preview(c)
 }
 function wav(samples){
  const bytes=new ArrayBuffer(44+samples.length*2),v=new DataView(bytes)
  v.setUint32(0,0x52494646);v.setUint32(4,bytes.byteLength-8,true)
  v.setUint32(8,0x57415645);v.setUint32(12,0x666d7420);v.setUint32(16,16,true)
  v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,sampleRate,true)
  v.setUint32(28,sampleRate*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true)
  v.setUint32(36,0x64617461);v.setUint32(40,samples.byteLength,true)
  for(let i=0;i<samples.length;i++)v.setInt16(44+i*2,samples[i],true)
  return bytes
 }
 function preview(c,hint){
  stage(c,'review','Voice message',hint||'Transcribe sends this clip to Cloudflare. Review the text before sending it to Pace.',
   btn('play',icon('<path d="M7 5v14l11-7z" fill="currentColor"/>',17)+'Play')+btn('again','Redo')+btn('convert','Transcribe','v-main'))
  if(hint)c.panel.querySelector('.voice-hint').setAttribute('role','alert')
 }
 async function play(c,b){
  if(c.player){stopPlay(c);preview(c);return}
  try{
   await c.ctx.resume()
   if(!current(c)||c.stage!=='review'||c.player)return
   const buffer=c.ctx.createBuffer(1,c.samples.length,sampleRate)
   const channel=buffer.getChannelData(0)
   for(let i=0;i<c.samples.length;i++)channel[i]=c.samples[i]/32768
   const player=c.player=c.ctx.createBufferSource()
   player.buffer=buffer;player.connect(c.ctx.destination)
   b.textContent='Stop'
   player.onended=()=>{if(current(c)&&c.player===player){stopPlay(c);preview(c)}}
   player.start()
  }catch{if(current(c)){stopPlay(c);preview(c,'Playback isn’t available here. Transcribe sends this clip to Cloudflare.')}}
 }
 async function convert(c){
  if(!current(c)||!c.samples||c.request)return
  if(localMode(c.input))return cancel(c,'Local mode is on. Nothing was uploaded.')
  stopPlay(c)
  stage(c,'upload','Transcribing…','Cloudflare is turning the clip into text. You can edit it before sending.')
  const ctrl=c.request=new AbortController()
  const timer=setTimeout(()=>ctrl.abort(),25000)
  try{
   const res=await fetch(location.hostname==='modgass.github.io'?'https://plateandpace.pages.dev/api/pace':'/api/pace',{
    method:'POST',headers:{'Content-Type':'audio/wav'},body:wav(c.samples),signal:ctrl.signal,
    credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer'
   })
   const data=await res.json().catch(()=>({}))
   if(!current(c))return
   if(res.ok&&typeof data.transcript==='string'&&data.transcript.trim())insert(c,data.transcript)
   else preview(c,res.status===429?'The free voice limit has been reached. Retry later or type instead.':res.status===422?'No clear speech detected. Play it back or record again.':'Transcription is unavailable. Try again or type instead.')
  }catch{if(current(c))preview(c,'Couldn’t transcribe this clip. Check your connection and try again.')}
  finally{clearTimeout(timer);c.request=null}
 }
 let approved=''
 function ask(box){
  const input=box.querySelector('textarea')
  if(!input||input.disabled||input.readOnly)return
  const scope=localMode(input)?'offline':'cloud'
  if(scope===approved)return start(box)
  const pop=document.createElement('dialog')
  pop.className='pp-popup';pop.setAttribute('aria-labelledby','voice-grant')
  pop.innerHTML='<span class="voice-badge">'+glyph+'</span><h2 id="voice-grant">Use your microphone?</h2><p>Your browser may ask for access. Recording starts after you allow it. Speech recognition can mishear names and numbers. Check your transcript and correct any mistakes before sending.</p><p>'+(scope==='offline'?'Only installed on-device speech recognition will be used.':'Choose Transcribe to send an English recording of up to 45 seconds to Cloudflare for transcription. Keep sensitive information out of recordings. You can cancel or redo a clip.')+'</p><div class="pp-actions"><button type="button" class="btn" data-grant="no">Keep typing</button><button type="button" class="btn dark" data-grant="yes">Yes, use microphone</button></div>'
  document.body.append(pop)
  pop.onclose=()=>pop.remove()
  pop.onclick=e=>{
   const choice=e.target.closest('[data-grant]')?.dataset.grant
   if(!choice)return
   pop.close()
   if(choice==='yes'&&box.isConnected&&dialog.open){approved=scope;start(box)}
  }
  pop.showModal()
 }
 function start(box){
  const input=box.querySelector('textarea')
  if(input.disabled||input.readOnly)return
  if(active)dispose(active)
  box.parentElement.querySelector('.voice-note')?.remove()
  const panel=document.createElement('section')
  panel.className='voice-panel'
  panel.setAttribute('aria-label','Voice message')
  box.after(panel);box.classList.add('voice-open')
  const c=active={input,box,panel,local:localMode(input)}
  stage(c,'start',c.local?'Checking device speech…':'Starting microphone…',c.local?'Only installed offline speech will be used.':'Allow microphone access to record. The clip stays here until you choose Transcribe.')
  c.wait=setTimeout(()=>cancel(c,'Microphone access timed out. Allow access and try again.'),30000)
  const starting=c.local?local(c):record(c)
  starting.catch(e=>warn(c,e))
 }
 document.addEventListener('click',e=>{
  const b=e.target.closest('[data-voice]')
  if(!b||b.disabled)return
  e.preventDefault()
  const action=b.dataset.voice,c=active
  if(action==='new')return ask(b.closest('.compose'))
  if(!c||!current(c)||!c.panel.contains(b))return
  if(action==='cancel')cancel(c)
  if(action==='again')start(c.box)
  if(action==='stop')stop(c,false)
  if(action==='play')play(c,b)
  if(action==='convert'){
   if(c.stage==='record')stop(c,true)
   else if(c.stage==='review')convert(c)
  }
 })
 const end=()=>{if(active)dispose(active)}
 document.addEventListener('click',e=>{
  if(!active||active.panel.contains(e.target))return
  if(e.target.closest('button,[data-pace="mode"]'))end()
 },true)
 document.addEventListener('submit',e=>{
  if(active&&active.input.form===e.target){e.preventDefault();e.stopImmediatePropagation()}
 },true)
 document.addEventListener('DOMContentLoaded',()=>{
  dialog.addEventListener('cancel',e=>{if(active){e.preventDefault();cancel(active)}})
  dialog.addEventListener('close',end)
  new MutationObserver(()=>{
   const c=active
   if(c&&(!current(c)||!c.panel.isConnected||c.input.closest('details:not([open])')||c.input.disabled||c.input.readOnly))end()
  }).observe(dialog,{childList:true,subtree:true,attributes:true,attributeFilter:['open','disabled','readonly']})
 })
 document.addEventListener('visibilitychange',()=>{
  if(!document.hidden||!active)return
  const c=active
  if(c.stage==='review'){stopPlay(c);preview(c)}
  else if(c.stage!=='upload')cancel(c,'Recording discarded when you left the app.')
 })
 window.addEventListener('pagehide',end)
 return {mic}
})()
