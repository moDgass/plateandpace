'use strict'
// One private document per verified Google UID. Guest storage is never used as a
// staging area. No SDK request or sign-in iframe before the user opens Account.
globalThis.PaceAccount=(()=>{
 const originURL='https://plateandpace.pages.dev',enabled=location.origin===originURL
 const db='https://firestore.googleapis.com/v1/projects/plate-and-pace/databases/(default)/documents/plans/'
 const sessionKey='plate-pace-account-session-v1'
 const pick=(o,keys)=>Object.fromEntries(keys.split(' ').filter(k=>Object.hasOwn(o,k)).map(k=>[k,o[k]]))
 const preferred='area budget basis people skips likes goal cal protein style favorite veg diet avoid count prices pantry custom fee activity sampleGoals cookLimit rotation weekBudget checkoutCap weekAuto groceryStore groceryMode shop ingredientChoices packageChoices moreGroceries checkedPrices buy productPrices skipRecipes drive'
 const words=v=>String(v??'').replace(/[<>"\u0000-\u001f]/g,'').slice(0,320)
 const validFacts=f=>Array.isArray(f)&&f.length===4&&f.every(n=>Number.isFinite(n)&&n>=0&&n<=1e8)
 const check=value=>{if(!value)throw Error('invalid')}
 const statusDate=s=>new Date(s).toLocaleString(undefined,{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})
 let sdk,user,record,remote,link=false,busy=false,dirty=false,paused=false,issue='',choice=false,clash=false
 let latest='',changedAt=0,saveTimer=0,lastRead=0,write=null,exit=false,retry=0,wasOpen=false
 let near,point
 function town(){
  if(!spot)return null
  if(!spot.gps)return {label:words(spot.label),xy:spot.xy}
  if(point===spot)return near
  let closest,limit=Infinity
  for(const r of national.places){
   const d=dist(spot.xy,[r[2]/1e4,r[3]/1e4])
   if(d<limit){closest=r;limit=d}
  }
  point=spot
  near=closest?{label:clean(closest[0])+', '+closest[1],xy:[closest[2]/1e4,closest[3]/1e4]}:null
  return near
 }
 function extra(row){
  check(validFacts(row.facts)&&(row.cost==null||Number.isFinite(row.cost))&&Number.isInteger(row.weekDay??0)&&(row.weekDay??0)>=0&&(row.weekDay??0)<7)
  return {n:words(row.n),where:words(row.where),facts:row.facts,note:words(row.note),cost:row.cost??null,weekDay:row.weekDay??0}
 }
 // Restaurant catalog offsets can differ after a menu refresh or a GPS-to-city conversion.
 // Carry a portable copy of each selected order without URLs or precise location.
 function snapshot(){
  PaceWeek.sync()
  check(plan.length)
  const menu={}
  for(const [i] of PaceWeek.all()){
   const m=meals[i]
   if(m.brand)menu[i]={n:words(m.n),brand:words(m.brand),facts:m.facts,cost:info([i,1],p).cost,manual:!!m.custom}
  }
  const file={version:5,p:pick(p,preferred),plan,spot:town(),week:PaceWeek.record(),mealChecks:MealProgress.record(true),
    extras:PP.extras.map(extra),snackFlags:MealProgress.snackFlags(),menu}
  const data=JSON.stringify({v:1,file,training:Journal.record(true)})
  if(data.length>400000)throw Error('size')
  return data
 }
 function unpack(data){
  check(typeof data==='string'&&data.length<=400000)
  const pack=JSON.parse(data,(k,v)=>{
   check(!['__proto__','prototype','constructor'].includes(k)&&!/[<>"\u0000-\u001f]/.test(k))
   if(typeof v==='string')check(v.length<5000&&!/[<>\u0000-\u001f]/.test(v))
   if(typeof v==='number')check(Number.isFinite(v)&&Math.abs(v)<9e15)
   return v
  })
  const {file:f,training:t}=pack
  check(pack.v===1&&f.version===5&&f.p.area===-1&&f.plan.length===f.p.count&&t.history.length<=300)
  check(Array.isArray(f.extras)&&Array.isArray(f.snackFlags)&&Array.isArray(f.mealChecks))
  const x=f.p=pick(f.p,preferred)
  check([2,3,4].includes(x.count)&&[x.fee,x.budget,x.cal,x.protein].every(n=>Number.isFinite(n)&&n>=0&&n<1e8))
  check([x.pantry,x.avoid,x.likes,x.skips].every(a=>Array.isArray(a)&&a.length<=300&&a.every(k=>typeof k==='string')))
  check(!x.groceryMode||['local','web'].includes(x.groceryMode))
  check(!x.groceryStore||typeof x.groceryStore==='string')
  check(!f.spot||(typeof f.spot.label==='string'&&f.spot.xy.length===2&&f.spot.xy.every(Number.isFinite)))
  check(!f.week||(f.week.days.length===7&&f.week.days.every(d=>d.length===x.count)))
  return pack
 }
 function restoreMenu(f){
  const map=new Map()
  for(const row of [...f.plan,...(f.week?.days.flat()||[])]){
   const id=row[0],m=f.menu[id]
   check(Array.isArray(row)&&row.length===2&&Number.isInteger(id)&&id>=0)
   if(!m){check(id<coreCount&&!meals[id].brand);continue}
   if(!map.has(id)){
    check(validFacts(m.facts)&&Number.isFinite(m.cost)&&m.cost>=0&&m.cost<=1e8&&words(m.brand)&&words(m.n))
    const same=(r,i)=>!r.custom&&words(r.n)===m.n&&words(r.brand)===m.brand&&addr(i)&&PP.valid(i,p)
    let i=m.manual?-1:meals.findIndex(same)
    if(i<0)i=meals.push({custom:true,unchecked:true,n:words(m.n),brand:words(m.brand),facts:m.facts,avoid:[],
     code:'entry'+meals.length,how:'Saved order. Recheck the menu, price and ingredients before ordering.',
     branch:{price:m.cost,addr:'Saved order',key:'saved'+meals.length,link:'',estimate:'Saved price'}})-1
    map.set(id,i)
   }
   row[0]=map.get(id)
  }
  f.mealChecks=f.mealChecks.map(k=>{
   const a=JSON.parse(k)
   if(map.has(a[2]))a[2]=map.get(a[2])
   return JSON.stringify(a)
  })
  PP.extras.splice(0,PP.extras.length,...f.extras.map(extra))
 }
 function memo(){
  // Session-only retry buffer, scoped to the authenticated UID. No ID tokens here.
  sessionStorage.setItem(sessionKey,JSON.stringify({uid:user.uid,stamp:record.stamp,dirty,data:latest}))
 }
 function clearMemo(){try{sessionStorage.removeItem(sessionKey)}catch{}}
 async function request(method='GET',stamp,body){
  const account=user,token=await account.getIdToken()
  if(!token||account!==user||exit)throw Error('session')
  const read=method==='GET',name='projects/plate-and-pace/databases/(default)/documents/plans/'+account.uid
  const url=read?db+encodeURIComponent(account.uid):'https://firestore.googleapis.com/v1/projects/plate-and-pace/databases/(default)/documents:commit'
  const currentDocument=stamp?{updateTime:stamp}:{exists:false}
  const fields={schema:{integerValue:'1'},payload:{stringValue:body}}
  const operation=method==='DELETE'?{delete:name}:{update:{name,fields}}
  const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),16000)
  try{
   const response=await fetch(url,{
    method:read?'GET':'POST',signal:ctl.signal,cache:'no-store',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',
    headers:{Authorization:'Bearer '+token,...(!read?{'Content-Type':'application/json'}:{})},
    body:read?undefined:JSON.stringify({writes:[{...operation,currentDocument}]})
   })
   const json=await response.json()
   if(read&&response.status===404&&json.error?.status==='NOT_FOUND')return null
   if(!response.ok){
    if(!read&&([409,412,404].includes(response.status)||['FAILED_PRECONDITION','ALREADY_EXISTS'].includes(json.error?.status)))throw Error('conflict')
    throw Error([429,503].includes(response.status)?'limit':response.status===403||response.status===401?'session':'network')
   }
   if(method==='DELETE')return
   if(!read){
    const stamp=json.writeResults?.[0]?.updateTime
    check(typeof stamp==='string'&&Number.isFinite(Date.parse(stamp)))
    return {stamp,data:body}
   }
   check(json.updateTime&&Number(json.fields?.schema?.integerValue)===1)
   const data=json.fields.payload.stringValue
   unpack(data)
   return {stamp:json.updateTime,data}
  }finally{clearTimeout(timer)}
 }
 function failure(e){
  const reason=e?.code||e?.message
  issue=({
   invalid:'This plan could not be opened safely. Your saved copy is unchanged.',
   size:'This plan is too large to sync. Reduce the number of extra products and try again.',
   session:'Your sign-in could not be verified. Sign in again to continue.',
   limit:'Free sync is temporarily at capacity. Keep this tab open and try again later.',
   'auth/popup-blocked':'Allow pop-ups for Plate & Pace and try again in Safari or Chrome.',
   'auth/popup-closed-by-user':'Sign-in canceled. You can try again whenever you’re ready.',
   'auth/cancelled-popup-request':'The sign-in window was closed. Please try again.',
   'auth/user-mismatch':'Choose the same Google account to continue.',
   'auth/requires-recent-login':'Sign in again before deleting your account.',
   'auth/web-storage-unsupported':'Allow session storage in your browser to sign in.',
   'auth/unauthorized-domain':'Open plateandpace.pages.dev in your browser to sign in.',
   storage:'Allow storage for this tab and try again. Guest mode still works.',
   offline:'You’re offline. Keep this tab open to sync when you reconnect.'
  })[reason]||(!navigator.onLine?'You’re offline. Keep this tab open to try again.':'Couldn’t connect to the account service. Check your connection and try again.')
 }
 const ui=()=>document.getElementById('account-body')
 const label=()=>!user?'Sign in':clash?'Review':issue?'Retry':!link?'Account':dirty||write?'Saving…':'Synced'
 const warning=()=>clash?(dirty?'Two devices changed this plan. Choose which copy to keep.':'Your saved plan changed on another device. Review it to continue syncing.'):issue
 function badge(){
  const b=$('#pp-account')
  if(!b)return
  const title=label(),note=$('.account-note')
  b.querySelector('span').textContent=title
  b.title=b.ariaLabel=user?'Account · '+title:'Sign in to sync across devices'
  b.dataset.sync=!user?'off':warning()?'warn':link&&!dirty&&!write?'on':'wait'
  const say=warning()
  note.hidden=!((user||paused)&&say)
  if(!note.hidden){
   note.replaceChildren()
   const span=document.createElement('span'),button=document.createElement('button')
   span.textContent=say;button.dataset.do='account';button.className='textbtn';button.textContent='Review account'
   note.append(span,button)
  }
 }
 function refresh(){badge();if(ui())show()}
 async function checkServer(){
  const found=await request()
  if(exit)return
  lastRead=Date.now()
  if(link&&found?.stamp!==record.stamp){
   if(found&&latest===found.data){
    record=found;dirty=false;memo()
   }else{clash=true;choice=false;remote=found}
  }else if(!link){remote=found;choice=true}
  issue=''
 }
 async function push(){
  if(write||!link||clash||paused||busy||exit||!dirty)return
  clearTimeout(saveTimer)
  const sending=latest,base=record.stamp
  write=(async()=>{
   try{
    const result=await request('PATCH',base,sending)
    if(exit)return
    record=result;lastRead=Date.now();retry=0
    if(latest===sending)dirty=false
    issue='';memo()
   }catch(e){
    if(exit)return
    if(e.message==='conflict'){
     try{await checkServer()}catch(checkError){failure(checkError)}
    }else failure(e)
   }
  })()
  badge()
  await write
  write=null
  if(exit)return
  refresh()
  if(dirty&&!clash&&(!issue||retry<3)){
   const wait=issue?[8000,30000,120000][retry++]:1000
   saveTimer=setTimeout(push,wait)
  }
 }
 function changed(){
  if(!link||paused||exit)return
  try{
   const next=snapshot()
   if(next===latest)return
   unpack(next)
   latest=next;dirty=true;changedAt++;retry=0
   memo()
   clearTimeout(saveTimer)
   if(!write&&!clash)saveTimer=setTimeout(push,1200)
  }catch(e){dirty=true;paused=true;failure(e)}
  badge()
 }
 function restore(saved){
  const {file,training:work}=unpack(saved.data)
  check(resume(file)&&Journal.resume(work))
  PaceWeek.align()
  link=true;dirty=!!saved.dirty;record={stamp:saved.stamp}
  latest=snapshot()
  memo()
 }
 function guestURL(){return location.pathname+location.search}
 function reload(){exit=true;window.history.replaceState(null,'',guestURL());location.reload()}
 function adopt(){
  if(!remote)return
  if(link&&dirty&&!confirm('Discard the unsynced edits in this tab and open the account copy?'))return
  record=remote;latest=remote.data;dirty=false
  memo();reload()
 }
 async function useHere(){
  if(remote&&!confirm('Replace the plan, grocery list, progress and workout log on your account with this device’s copy? This cannot be undone.'))return
  const data=snapshot()
  unpack(data)
  const before=changedAt
  try{
   const written=await request('PATCH',remote?.stamp,data)
   record=written;link=true;choice=clash=paused=false;remote=undefined;issue=''
   saved=false
   latest=data;dirty=false;lastRead=Date.now()
   memo()
   if(before!==changedAt||snapshot()!==data)changed()
   render()
  }catch(e){
   if(e.message!=='conflict')throw e
   await checkServer()
   if(!link)issue='This account changed while you were choosing. Check its latest copy first.'
  }
 }
 async function load(){
  if(!enabled)return
  try{sessionStorage.setItem('pp-storage-probe','1');sessionStorage.removeItem('pp-storage-probe')}catch{throw Error('storage')}
  sdk=await import('./account-client.js')
  user=await sdk.ready()
 }
 async function start(){
  if(!enabled)return false
  let memoText
  try{memoText=sessionStorage.getItem(sessionKey)}catch{return false}
  if(!memoText)return false
  try{
   await load()
   const saved=JSON.parse(memoText)
   if(!user||user.uid!==saved.uid){clearMemo();return false}
   restore(saved)
   return true
  }catch(e){
   // Fail closed. Do not fall through into a guest with a partly installed account.
   if(!sdk){failure(e);paused=true;return false}
   link=false;paused=true;issue='The account copy couldn’t be opened here. Reopen Account to retry or sign out.'
   clearMemo()
   document.querySelector('main').innerHTML='<p class="panel">Your guest and account saves remain separate. Open Account to retry.</p>'
   show()
   throw Error('account')
  }
 }
 function mounted(){
  if(!enabled)return
  badge()
  if(link){if(dirty)push();else sync(true)}
 }
 async function sync(force=false){
  if(!link||exit||busy||write||clash||paused||!force&&Date.now()-lastRead<30000)return
  if(dirty)return push()
  busy=true
  try{await checkServer()}catch(e){failure(e)}
  finally{busy=false;refresh();if(dirty&&!clash&&!paused)push()}
 }
 window.addEventListener('focus',()=>sync())
 window.addEventListener('online',()=>sync(true))
 document.addEventListener('visibilitychange',()=>{if(document.hidden)push();else sync()})
 window.addEventListener('pagehide',()=>{if(dirty)push()})
 window.addEventListener('beforeunload',e=>{if(link&&!exit&&(dirty||write)){e.preventDefault();e.returnValue=true}})
 function entry(){
  if(link)return ''
  if(user)return btn('account','Save across devices','account-entry')
  return '<button type="button" class="account-entry" data-do="account">'+ic('swap',16)+' <span>Have a saved plan?</span><b>Sign in</b>'+ic('arrow',15)+'</button>'
 }
 const policy='Sign in with Google to save your active plan in Google Firebase in the US. Google shares your name, email and profile picture for sign-in. Your plan syncs only after you choose a copy. It includes food preferences and exclusions, budget, targets, city or ZIP, store and grocery choices, prices, meal and workout progress, equipment and up to 300 workout entries. GPS becomes the nearest city. Exact GPS, gym name, chat, pasted receipts and body measurements stay out of sync. Check prices and menus after changing locations.'
 const policy2='Sign-in and pending changes use this tab’s session storage. Sign out on shared devices. The cloud copy stays until you replace it or delete your account. Deleting your account removes its plan and Plate & Pace sign-in. Guest saves are managed separately on each device.'
 function privacy(){
  return '<section class="account-privacy"><h3>Account & sync</h3><p>'+policy+'</p><p>'+policy2+'</p>'+btn('account',user?'Manage account':'Sign in or learn more','btn subtle wide')+'</section>'
 }
 const action=(key,title,cls='btn dark wide')=>'<button type="button" data-account="'+key+'" class="'+cls+'" '+(busy||write?'disabled':'')+'>'+title+'</button>'
 function card(heading,pack,when=''){
  if(!pack)return ''
  const w=pack.file.week
  const n=w?.days.flat().length||pack.file.plan.length
  const count=(n,name)=>n+' '+name+(n===1?'':'s')
  const picked=w?.trip?.picked?.length||w?.picked?.length||0
  const logs=pack.training.history.length,consumed=pack.file.mealChecks.length+pack.file.snackFlags.filter(Boolean).length
  return `<section class="account-card"><div class="between"><strong>${heading}</strong><small>${when}</small></div>
   <div>${ic('Meals',17)} ${w?'Week of '+words(w.start):'Daily plan'} · ${n} meals</div>
   <div>${ic('wallet',17)} ${w&&pack.file.p.weekBudget?money(pack.file.p.weekBudget)+' / week':money(pack.file.p.budget)+' / day'}${pack.file.spot?' · '+words(pack.file.spot.label):''}</div>
   <div>${ic('bag',17)} ${count(picked,'item')} picked · ${consumed} logged</div>
   <div>${ic('Workouts',17)} ${logs} workout ${logs===1?'entry':'entries'}</div>
   </section>`
 }
 function show(){
  const returning=!!ui(),focus=returning?document.activeElement?.dataset.account:null
  const account=user?'<p class="account-user">'+ic('check',15)+words(user.email)+'</p>':''
  const banner=`<div class="account-hero"><div class="account-symbol">${ic('swap',24)}</div>
   <div><h3>${!user?'One plan, every device.':clash?'Choose a copy':link?'Your plan travels with you':remote?'Welcome back':'Save your plan'}</h3>
   <p>${!user?'Pick up your grocery list at the store and your workout at the gym.':link&&!clash?'Changes save automatically in this tab.':'Nothing is uploaded until you choose.'}</p></div></div>`
  let body=''
  if(!enabled)body='<p>Accounts are available on the main Plate &amp; Pace site. This preview keeps your data on this device.</p><a class="btn dark wide" href="'+originURL+'/#account" target="_blank" rel="noopener noreferrer">Open Plate &amp; Pace '+ic('external')+'</a>'
  else if(!user){
   body='<ul class="account-perks">'+[['Meals','Meals, targets and checkmarks'],['bag','Groceries, prices and picked items'],['Workouts','Routines, weights and workout history']].map(([k,v])=>'<li>'+ic(k,19)+v+'</li>').join('')+'</ul>'+
    (sdk?action('google','<img alt="" width="20" height="20" src="assets/google-g.svg">Sign in with Google','account-google'):action('load',busy?'Preparing sign-in…':'Retry sign-in'))+
    '<p class="fine">Free and optional. You’ll choose what to open after signing in.</p>'
  }else{
   let pack
   try{pack=unpack(snapshot())}catch{}
   if(clash||!link&&choice){
    if(remote)body+=card('Account copy',unpack(remote.data),statusDate(remote.stamp))+
     action('open',clash?'Use account copy':'Open saved plan')
    body+=card('This tab',pack)
    if(pack)body+='<p class="fine">Saving includes food exclusions, budget, targets, city or ZIP, groceries and workout logs in Google Firebase. Exact GPS and chats stay out.</p>'+action('here',remote?'Replace account with this copy':'Save this plan & sync',remote?'btn wide':'btn dark wide')
    body+='<p class="fine">'+(clash?'These copies don’t merge. Review the account copy and this tab before choosing.':'Opening a plan replaces the current tab, including unsaved changes. Any guest copy already saved on this device stays separate.')+'</p>'
   }else if(link){
    body+=card('Current plan',pack,dirty?'Pending':record?'Saved '+statusDate(record.stamp):'')
    body+=action('sync',write||dirty&&!issue?'Saving…':issue?'Retry sync':'Sync now','btn subtle wide')
    body+='<p class="fine">Use the same Google account on another device and choose Open saved plan. Reopen this tab or use Sync now to check for changes.</p>'
   }else if(!busy)body+=action('read','Check saved plan')
   if(!link&&!clash&&choice&&!remote)body+=action('setup','Create a week first','textbtn')
  }
  const message=warning()
  const remove=user?'<div class="account-controls">'+action('logout','Sign out','textbtn')+action('remove','Delete account','textbtn account-danger')+'</div>':''
  const foot='<details class="account-facts"><summary>What gets saved?</summary><p>'+policy+'</p><p>'+policy2+'</p></details>'
  const skip=!user?action('guest','Continue as guest','textbtn'):(link&&!clash?action('done','Back to my plan','btn dark wide'):'')
  const content=`<div id="account-body">${account}${banner}${message?'<p class="account-alert" role="alert">'+words(message)+'</p>':''}
   ${busy?'<p class="account-busy" role="status">Connecting…</p>':''}${body}${foot}${skip}${remove}</div>`
  if(!returning)modal('Account',content)
  else{
   const expanded=ui().querySelector('details')?.open
   ui().outerHTML=content
   ui().querySelector('details').open=!!expanded
   if(focus)ui().querySelector('[data-account="'+focus+'"]')?.focus({preventScroll:true})
  }
 }
 async function task(fn){
  if(busy||write||exit)return
  busy=true;issue='';refresh()
  try{await fn()}catch(e){failure(e)}
  finally{
   busy=false
   if(!exit){refresh();if(link&&dirty&&!clash&&!paused&&!issue)push()}
  }
 }
 async function init(){
  await load()
  if(user&&!link)await checkServer()
 }
 function open(){
  if(location.hash==='#account')window.history.replaceState(null,'',guestURL())
  wasOpen=!!$('#pace-welcome')
  show()
  if(enabled&&!user)task(init)
  else if(link&&!clash&&!issue)sync()
  else if(user&&!choice&&!link)task(checkServer)
 }
 async function leave(){
  if(link&&dirty&&!confirm('Sign out and discard changes that haven’t synced?'))return
  clearTimeout(saveTimer)
  await sdk.logout()
  clearMemo()
  if(link||paused)reload()
  else{user=null;remote=undefined;choice=false;dialog.close();toast('Signed out')}
 }
 async function erase(){
  if(!confirm('Permanently delete your Plate & Pace account, cloud plan, groceries, progress and workout history on all devices? This cannot be undone. Guest saves and your Google account are unaffected.'))return
  await sdk.recheck(user)
  const found=await request()
  if(found?.stamp!==(clash||!link?remote:record)?.stamp){
   remote=found;if(link)clash=true;else choice=true
   issue='Your account changed. Review the latest copy before deleting.'
   return
  }
  if(found)await request('DELETE',found.stamp)
  clearMemo();paused=true;dirty=false;clash=false;remote=null;record=null;link=false;choice=false
  try{await sdk.remove(user);reload()}catch{
   issue='Your cloud plan was removed. Retry Delete account to remove the sign-in too.'
  }
 }
 document.addEventListener('click',event=>{
  const a=event.target.closest('[data-account]')?.dataset.account
  if(!a||busy||write||exit||!enabled&&a!=='guest')return
  if(a==='done'||a==='guest'){if(a==='guest'&&wasOpen)PaceSetup.open(saved||Journal.active());else dialog.close();return}
  if(a==='setup'){PaceSetup.open();return}
  if(a==='load')return task(init)
  if(a==='google')return task(async()=>{user=await sdk.login();paused=false;await checkServer()})
  if(!user)return
  if(a==='logout')return task(leave)
  if(a==='remove')return task(erase)
  if(a==='open')return task(adopt)
  if(a==='here')return task(useHere)
  if(a==='read')return task(checkServer)
  if(a==='sync'){
   if(paused){paused=false;latest='';changed()}
   retry=0;sync(true)
  }
 })
 return {entry,active:()=>link||paused&&!!user,start,mounted,restoreMenu,open,changed,privacy}
})()
