'use strict'
// Separate opt-in storage. Never include conversation text, coordinates, club or body measurements.
const Journal=(()=>{
 const key='plate-pace-training-v1'
 let history=[],saved=false,timer=0,end=0,current=null
 const names=()=>new Set(Object.values(patterns).flatMap(v=>v[2].map(row=>row[0])))
 const units=['lb','kg']
 const unitCode=()=>training.unit
 const weights=(sets,unit)=>sets.map(([load,reps])=>(load?load+' '+unit:'Bodyweight')+' × '+reps).join(' · ')
 const since=time=>new Date(time).toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'})
 const previous=name=>history.find(r=>r.name===name)
 const cue=m=>m.eq.includes(40)?'Record the assistance provided. More assistance makes this easier.':/dip|pull-up|decline sit-up/i.test(m.name)?'Enter only the weight you add. Use zero for bodyweight. Use a weight belt only after you can control the movement.':m.eq.includes(21)?'Record the combined weight of the bar and plates.':m.eq.includes(4)||/dumbbell|hammer curl/i.test(m.name)?(/goblet|overhead|supported|calf/i.test(m.name)?'Log the single dumbbell’s weight.':'Log the weight in one hand, not the pair.'):m.eq.includes(20)?'Use the band’s marked resistance when known. Otherwise use zero for unspecified resistance. Tension varies by setup.':m.eq.length&&m.eq[0]!==19?'Log the displayed machine load. Compare only the same machine and setup.':'Enter added resistance only. For bodyweight use zero. Reps are per side where applicable.'
 function recommend(m,last=previous(m.name)){
  if(m.eq.includes(40))return 'Log assistance. Increase support if you cannot control a rep.'
  if(!last)return 'First time here? Practice the movement unloaded or with a light weight. Log your own starting load once the reps feel controlled.'
  const [low,high]=repRange(m)
  const comparable=last.sets.every(s=>s[0]===last.sets[0][0])
  const value=last.sets[0][0],display=value?value+' '+last.unit:'bodyweight'
  if(last.effort==='hard'||last.sets.some(s=>s[1]<low))return 'Last session was challenging. Try less resistance or an easier variation. Stop if form breaks.'
  if(!comparable)return 'You used different loads last time. Start with the lightest comfortable setup and reassess after your first set.'
  if(last.effort==='easy'&&last.sets.length>=m.sets&&last.sets.every(s=>s[1]>=high))return 'You reached the top of the range comfortably at '+display+'. Repeat it or try the smallest available increase if your form stays steady.'
  return 'Try '+display+' again on the same setup if comfortable. Aim for '+low+'–'+high+' controlled reps.'
 }
 const cloudOn=()=>!!globalThis.PaceAccount?.active()
 function record(cloud=false){
  const {split,phase,level,kind,mins,place,homeGear,figure,unit,effort,swaps,sets,done}=training
  const prefs={variation:training.variation,offset:training.offset||0,visit:training.visit||0,split,phase,level,kind,mins,place,homeGear,figure,unit,effort,swaps:cloud||place==='Home'?swaps:{},sets,done:cloud||place==='Home'?done:[]}
  if(cloud&&place==='Gym')prefs.equipment=training.gear[training.gym]??gyms[training.gym]?.[6]??[]
  return {history,prefs,week:PaceWeek.progress(cloud)}
 }
 function persist(){
  if(cloudOn()){PaceAccount.changed();return}
  if(!saved)return
  try{localStorage.setItem(key,JSON.stringify(record()))}
  catch{saved=false;toast('This browser could not save the workout. Your entries are still here.')}
 }
 function resume(fromCloud){
  try{
   const data=fromCloud||JSON.parse(localStorage.getItem(key));if(!data)return
   const t=data.prefs,allowed=names(),choice=(k,list)=>list.includes(t[k])
   if(!Array.isArray(data.history)||!choice('split',Object.keys(splits))||!choice('phase',[0,1])||!choice('level',levels)||!choice('kind',['Strength','Calisthenics','Mixed','Aerobic'])||!choice('effort',['easy','hard','limit'])||!choice('place',['Home','Gym'])||!choice('figure',guides)||!choice('unit',units)||!Number.isInteger(t.mins)||t.mins!==0&&(t.mins<15||t.mins>180))return
   if(!Array.isArray(t.homeGear)||!t.homeGear.every(v=>[4,11,19,20].includes(v))||!Array.isArray(t.done))return
   const map=(data,max)=>Object.fromEntries(Object.entries(data).filter(([k,v])=>Object.hasOwn(patterns,k.replace(/_[012]$/,''))&&Number.isInteger(v)&&v>=0&&v<max))
   Object.assign(training,{variation:rotations.some(([v])=>v===t.variation)?t.variation:'same',offset:[0,1,2].includes(t.offset)?t.offset:0,visit:Number.isInteger(t.visit)&&t.visit>=0&&t.visit<7?t.visit:0,level:t.level,kind:t.kind,figure:t.figure,unit:t.unit,effort:t.effort,mins:t.mins,split:t.split,phase:t.phase,homeGear:t.homeGear,place:t.place,sets:map(t.sets,3),swaps:map(t.swaps,20)})
   for(const k in training.sets)if(!training.sets[k])delete training.sets[k]
   if(fromCloud&&t.place==='Gym'){
    // Equipment travels with the routine. Do not associate it with a different local club.
    const equipment=[...new Set(t.equipment.filter(i=>Number.isInteger(i)&&i>=0&&i<machines.length))]
    const row=['My gym','Saved equipment','Choose a nearby club to update',...origin(),'',equipment,'Equipment saved with your routine. Check availability before training.']
    training.gym=gyms.push(row)-1;training.gear={[training.gym]:equipment}
   }
   training.done=[...new Set(t.done.filter(i=>Number.isInteger(i)&&i>=0&&i<routine().length))]
   PaceWeek.restoreChecks(data.week,!!fromCloud)
   history=data.history.filter(r=>r&&allowed.has(r.name)&&Number.isFinite(r.time)&&r.time>0&&r.time<9e15&&units.includes(r.unit)&&['easy','ok','hard'].includes(r.effort)&&Array.isArray(r.sets)&&r.sets.length>=1&&r.sets.length<=2&&r.sets.every(a=>Array.isArray(a)&&a.length===2&&Number.isFinite(a[0])&&a[0]>=0&&a[0]<=2500&&Number.isInteger(a[1])&&a[1]>0&&a[1]<=500)).slice(0,300)
   saved=!fromCloud
   return true
  }catch{}
 }
 function clear(){localStorage.removeItem(key);history=[];saved=false;training.done=[];PaceWeek.clearChecks()}
 function bar(){
  return `<div class="training-bar"><div>${btn('history',ic('run')+'Workout history · '+history.length,'textbtn')}<small>${cloudOn()?'Account sync on':saved?'Saved in this browser':'Session only · saving is optional'}</small></div>
   <div class="timer"><span id="rest" role="timer">Rest</span><button data-rest="60">60s</button><button data-rest="90">90s</button><button data-rest="120">2m</button><button data-rest="0" aria-label="Stop timer">×</button></div></div>`
 }
 function row(m){
  const last=previous(m.name)
  return (last?'<small class="last-load">Last · '+weights(last.sets,last.unit)+'</small>':'')+'<div class="lift-actions">'+btn('log:'+m.k,'Log sets','btn subtle')+btn('lift:'+m.k,m.available>1?'Guide & variations':'Guide & sets','textbtn')+'</div>'
 }
 const action=(s,label,cls='textbtn')=>'<button type="button" class="'+cls+'" data-book="'+s+'">'+label+'</button>'
 function table(m,num,sets,unit){
  return Array.from({length:num},(_,i)=>`<div class="log-set"><b>Set ${i+1}</b>${field('load'+i,(/dip|pull-up|decline sit-up/i.test(m.name)?m.eq.includes(40)?'Assistance (':'Added load (':'Weight (')+unit+')',sets[i]?.[0]??sets[0]?.[0]??(m.eq.length?'':0),0,2500,.01)}${field('reps'+i,'Reps',sets[i]?.[1]??'',1,500)}</div>`).join('')
 }
 function log(k,id=-1,resumeAt=null){
  const record=history[id],m=routine().find(o=>o.k&&o.k===k)||record&&Object.values(patterns).flatMap(([, ,vars])=>vars).map(([name,pose,eq,note])=>({name,pose,eq,note,sets:record.sets.length})).find(x=>x.name===record.name)
  if(!m)return
  const last=record||previous(m.name),unit=record?.unit||unitCode()
  const sets=last?.sets.map(([n,r])=>[last.unit===unit?n:Math.round(n*(unit==='kg'?.45359237:2.20462262)*100)/100,record?r:''])||[]
  current={m,id,resumeAt}
  modal(m.name,`<div class="preview-lift">${exerciseArt(m.pose,m.name)}<div><b>${record?'Edit · '+since(record.time):dose(m)}</b><p>${m.note}</p></div></div>
   ${last&&!record?'<div class="last-load">Last · '+since(last.time)+'<br>'+weights(last.sets,last.unit)+'</div>':''}
   ${record?'':'<p class="hint">'+recommend(m,last)+'</p>'}
   <form id="worklog"><div class="split">${select('mass','Weight unit',units.map(k=>[k,k]),unit)}${select('howMany','Completed sets',[[1,'1 set'],[2,'2 sets']],record?record.sets.length:m.sets)}</div>
    <div id="rows">${table(m,record?record.sets.length:m.sets,sets,unit)}</div>
    <p class="fine">${cue(m)} Stop for pain or dizziness.</p>
    ${select('effortLog','How did these sets feel?',[['ok','Controlled'],['easy','Easy · reps left'],['hard','Too hard · reduce next time']],record?.effort||'ok')}
    ${cloudOn()||saved?'':check('remember','yes','Keep workouts and history in this browser',false)}
    <small>${cloudOn()?'Exercise logs sync with your account.':saved?'Saved in this browser. Manage this in Workout history.':'Without saving, entries are cleared on reload. Anyone using this browser can see saved workouts.'}</small>
    ${submit(record?'Update entry':'Log workout sets')}${resumeAt!=null?'<button type="button" class="textbtn" data-focus="at:'+resumeAt+'">Back to this block</button>':''}</form>`)
  $('#rows').dataset.unit=unit
 }
 function list(){
  modal('Workout history',`${cloudOn()?'<p class="fine">Your account keeps your most recent 300 exercise logs, equipment and routine. Your gym name stays on this device.</p>'+btn('account','Manage account','btn subtle wide'):`<p class="fine">${saved?'Saving is on.':'Session only.'} Save up to 300 exercise logs and your routine on this browser. Your exact location, gym, machine checklist and chat messages stay out of history. Anyone sharing this browser can see saved entries.</p>
   ${action('save',saved?'Stop saving and remove saved copy':'Save workouts on this device','btn subtle wide')}`}
   ${history.map((r,i)=>`<article class="entry"><small>${since(r.time)} · ${r.effort==='ok'?'Controlled':r.effort==='hard'?'Challenging':'Easy'}</small><h3>${r.name}</h3><p>${weights(r.sets,r.unit)}</p><div class="between">${action('edit:'+i,'Edit sets')}${action('delete:'+i,'Delete')}</div></article>`).join('')||'<p class="hint">Use Log sets next to any lift. You’ll see your last weight and reps here and on that exercise.</p>'}
   ${history.length?action('clear','Delete all workout entries','btn wide'):''}`)
 }
 // A guided session uses the same ordered blocks and completion marks
 // as the routine list. Timers never advance a workout on their own.
 let ticker=0
 function blockTimer(seconds){
  clearInterval(ticker)
  const readout=$('#block-time'),start=$('[data-clock="toggle"]')
  let left=seconds*1000,until=0
  function refresh(){
   if(!readout.isConnected||!dialog.open){clearInterval(ticker);return}
   if(until)left=Math.max(0,until-Date.now())
   const sec=Math.ceil(left/1000)
   readout.textContent=Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0')
   if(!sec){until=0;clearInterval(ticker);$('#block-end').textContent='Timer finished'}
   start.textContent=until?'Pause':left===0?'Restart':left<seconds*1000?'Resume':'Start timer'
  }
  start.onclick=()=>{
   clearInterval(ticker)
   if(until){left=Math.max(0,until-Date.now());until=0}
   else{
    if(!left)left=seconds*1000
    $('#block-end').textContent=''
    until=Date.now()+left;ticker=setInterval(refresh,250)
   }
   refresh()
  }
  $('[data-clock="reset"]').onclick=()=>{
   clearInterval(ticker);until=0;left=seconds*1000;$('#block-end').textContent='';refresh()
  }
  refresh()
 }
 function nextBlock(i){
  const items=routine(),next=items.findIndex((_,k)=>k>i&&!training.done.includes(k))
  focusBlock(next<0?undefined:next)
 }
 function focusBlock(index){
  if(PaceWeek.rest())return
  clearInterval(ticker)
  const items=routine(),n=items.length,done=training.done
  const i=index??items.findIndex((_,i)=>!done.includes(i)),m=items[i]
  const action=(key,label,cls='textbtn')=>'<button type="button" class="'+cls+'" data-focus="'+key+'">'+label+'</button>'
  if(!m){
   modal('Session complete',`<div class="focus-finish"><div class="guide-mark">${ic('check',34)}</div>
    <h3>${routineName()}</h3><p>${n} of ${n} blocks finished. ${cloudOn()?'Your progress syncs with your account.':saved?'Your workout history is saved on this device.':'Your progress is in this tab.'}</p>
    ${btn('close','Back to workouts','btn dark wide')}${action('at:0','Review session','btn subtle wide')}${btn('history','Workout history','textbtn')}</div>`)
   return
  }
  const isDone=done.includes(i),last=m.k?previous(m.name):null
  modal(routineName(),`<section class="focus-move">
   <div class="between"><span class="eyebrow">Block ${i+1} of ${n}</span><b>${done.length} complete</b></div>
   <div class="focus-dots">${items.map((x,k)=>`<button type="button" data-focus="at:${k}" class="${done.includes(k)?'checked':''}" ${i===k?'aria-current="step"':''} aria-label="${k+1}. ${x.name}${done.includes(k)?', complete':''}"></button>`).join('')}</div>
   <div class="focus-figure">${exerciseArt(m.pose,m.name,true)}${m.k?motionButtons():''}</div>
   <h3>${m.name}</h3>
   <strong>${m.k?dose(m)+' · '+m.group:m.time+' min'}</strong>
   ${m.k?liftGuide(m.name,true):''}
   <p>${m.note}${m.isolated&&training.effort==='limit'?' Last set only · stop when form would change.':''}</p>
   ${last?'<div class="last-load">Last · '+weights(last.sets,last.unit)+'</div>':''}
   ${m.k?`<div class="timer focus-rest"><span data-focus-rest role="timer">Rest</span>
     <button data-rest="60">60s</button><button data-rest="90">90s</button><button data-rest="120">2m</button><button data-rest="0" aria-label="Stop rest timer">×</button></div>`:
    `<div class="block-clock"><b id="block-time" role="timer"></b><button type="button" data-clock="toggle" class="btn subtle">Start timer</button><button type="button" data-clock="reset" class="textbtn">Reset</button></div><small id="block-end" role="status"></small>`}
   <div class="focus-buttons">
    ${m.k&&!isDone?action('log:'+i,'Log sets & continue','btn dark'):''}
    ${action((isDone?'next:':'done:')+i,(isDone?'Next unfinished':m.k?'Done without logging':'Mark done & continue')+ic('arrow',17),m.k&&!isDone?'btn subtle':'btn dark')}
   </div>
   <div class="between focus-step">
    ${i?action('at:'+(i-1),'Previous'):'<span></span>'}
    ${isDone?action('undo:'+i,'Uncheck block'):''}
    ${i<n-1?action('at:'+(i+1),'Next block'):action('exit','Back to list')}
   </div>
  </section>`)
  if(m.k&&end)tick()
  if(!m.k)blockTimer(m.time*60)
 }
 document.addEventListener('click',e=>{
  const button=e.target.closest('button[data-focus]')
  if(!button)return
  const [kind,v]=button.dataset.focus.split(':'),i=Number(v)
  clearInterval(ticker)
  if(kind==='start')return focusBlock()
  if(kind==='exit'){dialog.close();return}
  if(kind==='at')return focusBlock(i)
  if(kind==='log')return log(routine()[i].k,-1,i)
  if(kind==='next')return nextBlock(i)
  if(kind==='done'||kind==='undo'){
   const completed=new Set(training.done)
   if(kind==='done')completed.add(i);else completed.delete(i)
   training.done=[...completed].sort((a,b)=>a-b)
   persist();render()
   if(kind==='done')nextBlock(i);else focusBlock(i)
  }
 })
 document.addEventListener('DOMContentLoaded',()=>dialog.addEventListener('close',()=>{if(!dialog.open)clearInterval(ticker)}))
 function tick(){
  const n=Math.max(0,Math.ceil((end-Date.now())/1000))
  for(const target of document.querySelectorAll('#rest,[data-focus-rest]'))target.textContent=n?Math.floor(n/60)+':'+String(n%60).padStart(2,'0'):'Rest'
  if(!n){clearInterval(timer);if(end&&view==='Workouts')toast('Rest timer finished. Take more time if needed.');end=0}
 }
 document.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return
  if(b.hasAttribute('data-rest')){clearInterval(timer);end=+b.dataset.rest?Date.now()+Number(b.dataset.rest)*1000:0;timer=setInterval(tick,350);tick();return}
  if(!b.dataset.book)return
  const [command,idx]=b.dataset.book.split(':')
  if(command==='edit')return log(null,+idx)
  if(command==='save'){
   if(cloudOn())return
   if(saved){try{localStorage.removeItem(key)}catch{toast('Remove saved data through browser settings.');return}}
   saved=!saved
  }else if(command==='delete'&&confirm('Remove this entry from workout history?'))history.splice(+idx,1)
  else if(command==='clear'&&confirm(cloudOn()?'Remove the workout log from your account on all devices?':'Delete the whole workout log here and in this browser?'))history=[]
  persist();render();list()
 })
 document.addEventListener('change',e=>{
  const f=e.target.form;if(!current||f?.id!=='worklog'||!['mass','howMany'].includes(e.target.name))return
  const unit=f.elements.mass.value,old=$('#rows').dataset.unit
  const sets=Array.from(f.querySelectorAll('.log-set'),(row,i)=>{
   const a=f.elements['load'+i].value
   return [unit===old||a===''?a:Math.round(+a*(unit==='kg'?.45359237:2.20462262)*100)/100,f.elements['reps'+i].value]
  })
  $('#rows').innerHTML=table(current.m,+f.elements.howMany.value,sets,unit);$('#rows').dataset.unit=unit
 })
 document.addEventListener('submit',e=>{
  if(e.target.id!=='worklog'||!current)return
  e.preventDefault();const fd=new FormData(e.target),{id,m,resumeAt}=current
  const record={time:history[id]?.time||Date.now(),name:m.name,unit:fd.get('mass'),effort:fd.get('effortLog'),sets:Array.from({length:+fd.get('howMany')},(_,i)=>[+fd.get('load'+i),+fd.get('reps'+i)])}
  if(fd.get('remember'))saved=true
  if(id<0){
   history.unshift(record);history=history.slice(0,300)
   const i=routine().findIndex(o=>o.name===m.name)
   if(i>=0&&!training.done.includes(i))training.done.push(i)
  }else history[id]=record
  current=null;persist();render()
  if(id>=0)list()
  else if(resumeAt!=null)nextBlock(resumeAt)
  else{dialog.close();toast(cloudOn()?'Sets logged · check Account for sync status':saved?'Sets saved on this device':'Sets logged for this tab');$('[data-do="log:'+m.k+'"]')?.focus({preventScroll:true})}
 })
 return {bar,row,log,history:list,persist,resume,record,clear,enable:()=>{saved=true},active:()=>saved&&!cloudOn()}
})()
