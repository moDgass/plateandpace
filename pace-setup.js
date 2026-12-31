'use strict'
// A setup conversation has its own draft. Only the last confirmation writes to
// the live plan. Typed free-form answers are optional. Location is handled here.
const PaceSetup=(()=>{
 const steps=['Goal','Location','Budget','Meals','Targets','Training','Review']
 const goals={muscle:['Build muscle','Workouts','Maintain weight'],maintain:['Maintain weight','leaf','Stay consistent'],lose:['Lose weight','run','Gradual weight loss'],gain:['Gain weight','bolt','Build strength'],recomp:['Lose fat & build muscle','Workouts','Keep weight roughly steady']}
 const note=(s,cls='setup-note')=>'<p class="'+cls+'">'+s+'</p>'
 const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;")
 const action=(key,name,cls='textbtn')=>'<button type="button" data-start="'+key+'" class="'+cls+'">'+name+'</button>'
 const next=(label='Continue')=>'<button type="submit" form="pace-onboard" class="btn dark">'+label+ic('arrow',17)+'</button>'
 const opt=(k,title,values,value)=>select(k,title,values.map(v=>Array.isArray(v)?v:[v,v]),value)
 const notice=(s)=>note(s,'setup-notice')
 const selected=(key,items,values)=>items.map(([k,v])=>check(key,k,esc(v),values.includes(k))).join('')
 const targetNode=()=>$('#pace-onboard')
 const announce=s=>{const e=$('#setup-live');if(e){e.textContent=s;if(s)e.scrollIntoView({block:'nearest'})}}
 const intro=(icon,title,body)=>'<div class="setup-intro"><div class="setup-glyph">'+ic(icon,23)+'</div><div><h3>'+title+'</h3>'+note(body)+'</div></div>'
 const defaultMinutes=[20,30,40,45,60,75,90]
 const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
 let d
 function stop(){d?.request?.abort();d=null}
 function open(returning=false){
  stop()
  d={...PaceCoach.seed(),step:returning?-1:0,local:!PaceAI.available(),backToReview:false,locationData:null,
    useDefaults:!p.custom||!!p.sampleGoals,autoKind:!Journal.active()&&!p.custom,old:p,oldTraining:training,oldPoint:spot,
    firstDay:PaceWeek.localDate(),sessions:PaceWeek.trainingCount()||3,period:PaceWeek.budget(p)<=1000000?'week':'day',amount:(PaceWeek.budget(p)<=1000000?PaceWeek.budget(p):p.budget)/100,answer:'',trainingChosen:false}
  if(!p.custom)d.p.basis='cart'
  if(PaceWeek.active()&&!PaceWeek.trainingCount())d.workout=false
  d.t.gear={...training.gear}
  d.baseT={...training,gear:{...training.gear}}
  d.p.activity=p.activity??null
  paint()
 }
 function changeGoal(goal){
  if(!Object.hasOwn(goals,goal))return
  d.p.goal=goal
  const e=d.estimate
  if(e&&e.goal!==goal&&e.cal===d.p.cal){
   const shift=goalShift(goal,e.kg,e.cm,e.base)
   d.p.cal=e.base+shift
   d.estimate={...e,goal,cal:d.p.cal,shift}
  }
  d.seen.add('goal')
  if(d.autoKind&&!d.seen.has('kind'))d.t.kind=['gain','muscle','recomp'].includes(goal)?'Strength':'Mixed'
 }
 function setPoint(point){
  if(point&&spot&&point.gps===spot.gps&&same(point.xy,spot.xy))point=spot
  if(d.point!==point){
   d.locationData=null
   d.t.gym=point===spot?d.baseT.gym:0
   d.t.gear=point===spot?{...d.baseT.gear}:{}
   d.p.favorite=point===spot?p.favorite:'Any'
  }
  d.point=point;d.found=[]
 }
 function stagedPrefs(){
  const x={...d.p,prices:{...d.p.prices},weekBudget:Math.round(d.amount*100)*(d.period==='week'?1:7),veg:d.p.diet==='vegetarian',custom:true,sampleGoals:d.useDefaults}
  if(x.basis==='cart')delete x.checkoutCap
  if(d.point!==spot){
   Object.assign(x,{area:-1,shop:0,prices:{},fee:0,productPrices:{},buyCost:0,buyMissing:0})
   for(const k of ['weekAuto','packageChoices','groceryStore','groceryMode','checkedPrices','ingredientChoices'])delete x[k]
  }
  if(!same(x.avoid,p.avoid)||!same(x.skips,p.skips)||PP.dietOf(x)!==PP.dietOf(p)){
   delete x.packageChoices;delete x.ingredientChoices
  }
  return x
 }
 // The existing menu index is keyed to a single area. Install a temporary
 // index for a synchronous calculation and restore every live reference before
 // handing control back to the browser. No reset, storage or network here.
 function inArea(x,compute){
  if(d.point===spot)return compute()
  const prior={spot,p,places,nearShop,baseMenuCount,goods:{...goods},gyms:gyms.slice(),meals:meals.slice(),menus:[...PP.nearbyMenu],extras:PP.extras.slice()}
  try{
   p={...x};spot=d.point;PP.extras.length=0
   listLocation()
   x.buyMissing=shoppingEntries().length
   return compute()
  }finally{
   spot=prior.spot;p=prior.p;places=prior.places;nearShop=prior.nearShop;baseMenuCount=prior.baseMenuCount
   Object.assign(goods,prior.goods)
   gyms.splice(0,gyms.length,...prior.gyms)
   meals.splice(0,meals.length,...prior.meals)
   PP.nearbyMenu.clear();for(const [i,m] of prior.menus)PP.nearbyMenu.set(i,m)
   PP.extras.splice(0,PP.extras.length,...prior.extras)
  }
 }
 function area(){
  if(d.locationData)return d.locationData
  const loc=d.locationData=inArea(stagedPrefs(),()=>{
   const within=places.filter(r=>r.d<=15)
   const grocers=within.filter(r=>r.type==='Groceries')
   const clubs=within.filter(r=>r.type==='Gyms').map(r=>({i:r.gym,name:r.name,addr:r.addr,dist:r.d,gear:gyms[r.gym][6],profile:r.profile}))
   if(!clubs.some(c=>c.i===d.t.gym)&&d.point===spot&&gyms[d.t.gym]&&d.t.place==='Gym'){
    const r=places.find(v=>v.gym===d.t.gym)
    if(r)clubs.unshift({i:r.gym,name:r.name,addr:r.addr,dist:r.d,gear:gyms[r.gym][6],profile:r.profile})
   }
   if(clubs.length){
    const index=gyms.findIndex(v=>v[0]==='My gym')
    clubs.push({i:index===-1?gyms.length:index,name:'My gym',manual:true,dist:0,addr:'Use your own equipment list',gear:[]})
   }
   return {clubs,grocers,brands:favorites(),restaurants:within.filter(r=>r.type==='Restaurants').length}
  })
  const candidates=d.gymName?loc.clubs.filter(c=>normalize(c.name)===d.gymName):[]
  const userGym=candidates.find(c=>c.profile===d.preferredClub)||candidates[0]
  if(userGym)d.t.gym=userGym.i
  const suggested=loc.brands.find(k=>normalize(k)===normalize(d.brands||d.p.favorite))
  d.p.favorite=suggested||'Any'
  if(!loc.clubs.some(c=>c.i===d.t.gym)&&!d.t.gear[d.t.gym])d.t.gym=loc.clubs[0]?.i??0
  return loc
 }
 function placeBand(){
  if(!d.point)return note('Planning without a location. You can add an area later in Nearby.')
  const z=area()
  return '<div class="setup-area">'+ic('pin',17)+'<div><b>'+esc(d.point.label)+'</b><small>Within 15 mi · '+z.grocers.length+' grocery stores · '+z.restaurants+' restaurants · '+z.clubs.filter(c=>!c.manual&&c.dist<=15).length+' gyms</small></div>'+(d.step===1?'':action('edit:1','Edit'))+'</div>'
 }
 function headline(){
  const h=d.step
  const progress=steps.map((name,i)=>'<i class="'+(i<h?'complete':i===h?'current':'')+'"></i>').join('')
  return h<0?'':'<div class="setup-progress"><div class="between"><span>'+esc(steps[h])+'</span><span>'+(h+1)+' of '+steps.length+'</span></div><div aria-hidden="true">'+progress+'</div></div>'
 }
 function composer(placeholder,primary=false){
  const local=d.local
  const content=`<div class="setup-say" data-voice-local="${local}"><div class="compose"><textarea id="setup-say" rows="2" aria-label="Tell Pace about your plan" autocomplete="off" placeholder="${esc(placeholder)}"></textarea>${globalThis.PaceVoice?.mic()||''}${action('tell',local?'Use reply':'Send to AI','setup-send')}</div>
   <div class="setup-share">${note(local?'Uses a phrase guide on this device.':'Send to AI shares your reply and setup step with Cloudflare. Leave out private details.') }${PaceAI.available()?action('mode',local?'Use AI':'Stay on device'):''}</div></div>`
  return primary?content:'<details class="setup-chat"><summary>'+ic('spark',16)+' Tell Pace in your own words</summary>'+content+'</details>'
 }
 const examples=[
  ['High protein','I want to build muscle. I have $100 per week, meals at home and 3 workouts at the gym.'],
  ['Busy week','I want to maintain weight. I have $80 per week and 20 minutes for workouts at home.'],
  ['Vegetarian','I want to maintain weight, eat vegetarian meals at home and spend $90 per week.']
 ]
 function startScreen(){
  return `<div class="pace-poster">
    <div class="pace-brand">Plate <span>&amp;</span> Pace</div>
    <div class="poster-copy"><b>Let’s plan <em>your week.</em></b>
    <p>Meals, groceries and workouts built around your schedule and budget.</p></div>
    <div class="poster-food" aria-hidden="true">${photo(4)}${photo(1)}<i>${ic('Workouts',29)}</i><i>${ic('spark',28)}</i></div>
   </div>
   <div class="first-question"><h3>Tell me a little about yourself.</h3><p>What’s your goal and how much do you spend on food each week or month? Speak, type or pick a goal.</p></div>
   <div class="goal-grid">${Object.entries(goals).map(([k,[title,icon,desc]])=>action('goal:'+k,'<i>'+ic(icon,21)+'</i><span>'+title+'<small>'+desc+'</small></span>','setup-goal'+(d.p.goal===k&&(d.seen.has('goal')||p.custom)?' selected':''))).join('')}</div>
   <div class="first-examples"><span>Try</span>${examples.map(([name],i)=>action('example:'+i,name,'starter-prompt')).join('')}</div>
   ${composer('I budget $120 a week and lift at a gym…',true)}`
 }
 function returning(){
  const t=totals(plan,p),today=PaceWeek.todayIndex()
  return intro('spark','Welcome back.','You can keep going, ask me for a change, or walk through setup again.')+
   (saved?'<div class="setup-saved">'+ic('Meals',23)+'<div><b>'+(PaceWeek.active()?PaceWeek.all().length+' meals · '+money(PaceWeek.budget(p))+'/week':plan.length+' meals · '+money(p.budget)+'/day')+'</b><small>'+esc(spot?.label||'Area not set')+' · '+t.facts[0]+' kcal · '+t.facts[1]+' g protein</small></div></div>':'')+
   (Journal.active()?'<div class="setup-saved">'+ic('Workouts',23)+'<div><b>'+esc(PaceWeek.workoutName())+'</b><small>'+training.level+' · '+trainingTime(training)+'</small></div></div>':'')+
   (saved&&today>=0&&today!==PaceWeek.index()?action('today','Open today’s plan','btn dark wide'):'')+
   action('resume',saved?(PaceWeek.active()?'Continue · '+PaceWeek.title():'Open my meal plan'):'Open my workout',saved&&today>=0&&today!==PaceWeek.index()?'btn wide':'btn dark wide')+
   (saved&&Journal.active()?action('workout','Open my workout','btn wide'):'')+
   action('chat',ic('spark',17)+' Ask Pace about my plan','btn coach-cta wide')+action('restart','Review my setup','textbtn')
 }
 function locationStep(){
  return intro('pin','Where should I look?','A US city and state or ZIP helps me find local meal options, stores and gyms. No street address needed.')+
   (d.point?placeBand()+action('noarea','Continue without this area'):'')+
   '<label for="setup-town">'+(d.point?'Change area':'City and state or ZIP code')+'<input id="setup-town" type="search" placeholder="Enter a city or ZIP" autocomplete="off" maxlength="60"></label>'+
   '<div id="setup-places" aria-live="polite">'+d.found.map((r,i)=>action('found:'+i,esc(r.label)+ic('next',16),'area')).join('')+'</div>'+
   action('gps',ic('pin',17)+' Use my location once','btn wide')+
   note(cloudPlan()?'Exact GPS stays here. Your nearest city or selected area syncs with your plan.':'Location lookup stays on this device. GPS is optional and only used in this tab.')+
   (!ready?notice('The US directory could not load. Continue without a location or reload and try again.'):'')
 }
 function budgetStep(){
  const x=d.p
  return intro('wallet','What’s your weekly budget?','Include everyone you cook for. I’ll combine groceries across seven days and count each package once.')+
   placeBand()+
   (d.monthly?note('Based on '+money(Math.round(d.monthly*100))+' per month × 12 ÷ 52. Adjust the weekly amount below.'):'')+
   '<div class="split">'+field('budget','Food budget ($)',d.amount,.01,10000,.01)+opt('period','Budget period',[['day','Daily'],['week','Weekly']],d.period)+'</div>'+
   '<div class="setup-chips">'+[[70,'week'],[100,'week'],[140,'week']].map(([v,k])=>action('budget:'+v+':'+k,'$'+v+'/'+k,'coach-option')).join('')+'</div>'+
   '<div id="daily-budget" role="status"></div><label>Week starts<input type="date" name="firstDay" required value="'+d.firstDay+'"></label><fieldset class="setup-basis"><legend>How should I count spending?</legend>'+
   [['portion','Food eaten','Use ¼ of a $4 bag and count $1.'],['cart','Full checkout','Count the full $4 when buying the bag.']].map(([v,n,h])=>'<label><input type="radio" name="basis" value="'+v+'" '+(x.basis===v?'checked':'')+'><span>'+n+'<small>'+h+'</small></span></label>').join('')+'</fieldset>'+
   (d.point?PaceRoads.consent(x.autoRoads===true):'')+
   note('I check the full weekly checkout, including restaurant orders. Choose Food eaten to also limit the value of portions used.')+composer('I can spend $100 per week. Count whole grocery packages.')
 }
 function mealStep(){
  const x=d.p,z=area()
  return intro('Meals','What do you enjoy eating?','I’ll vary meals through the week, use your preferences to rank meals and keep exclusions in place.')+
   '<div class="split">'+opt('count','Meals per day',[[2,'Lunch + dinner'],[3,'Three meals'],[4,'Three + snack']],x.count)+field('people','Cooking for',x.people,1,20)+'</div>'+
   '<div class="split">'+opt('style','Eating out',[['home','Cook at home'],['mix','One meal out'],['out','Two meals out']],x.style)+select('diet','Diet',Object.entries(PP.diets),x.diet)+'</div>'+
   cookingControls(x)+(z.brands.length?'<div id="setup-brand">'+select('favorite','Nearby favorite · within 15 mi',[['Any','No preference'],...z.brands.map(v=>[esc(v),esc(v)])],x.favorite)+'</div>':note('There are no supported restaurant meals nearby for this area. I’ll focus on home recipes.'))+
   (d.brands&&!z.brands.includes(d.brands)?notice('That restaurant has no supported meal nearby. Choose another favorite or leave it open.'):'')+
   '<details class="setup-options"><summary>Foods I like or skip</summary><fieldset><legend>Foods to favor</legend><div class="checks">'+selected('likes',Object.entries(foodTags),x.likes)+'</div></fieldset>'+
   '<fieldset><legend>Foods to leave out</legend><div class="checks">'+selected('skips',Object.entries(foodTags),x.skips)+'</div></fieldset></details>'+
   '<details class="setup-options" '+(x.avoid.length?'open':'')+'><summary>Ingredient exclusions'+(x.avoid.length?' · '+x.avoid.length:'')+'</summary><div class="checks">'+selected('avoid',Object.entries(excludes),x.avoid)+'</div></details>'+
   note('Verify labels and cross-contact separately for allergies. These filters don’t cover extra items.')+composer('Two meals a day. I like salmon, chicken and rice. Skip beef.')
 }
 function targetStep(){
  const x=d.p
  return intro('flame','Do you know your daily targets?','Use your own numbers or open the optional estimator. These targets are per person.')+
   (x.goal==='recomp'?note('Body recomposition starts near maintenance and emphasizes strength training. Track strength, how clothes fit and weight trends over time. The scale may change slowly.'):'')+
   '<input type="hidden" name="goal" value="'+x.goal+'">'+
   '<div class="split">'+field('cal','Calories (kcal)',x.cal,1,20000)+field('protein','Protein (g)',x.protein,1,1000)+'</div>'+
   '<div id="setup-rationale">'+whyTargets(x.cal,x.protein,d.estimate||null)+'</div>'+
   '<p class="setup-note" id="target-kind">'+(d.useDefaults?'I’ve filled in sample values for any targets you haven’t provided. You can change them later.':'Check your targets before continuing.')+'</p>'+
   estimatorFields()+note('I’ll use your goal to estimate targets if you choose to calculate them. Your measurements stay on this device.')
 }
 function gymTitle(idx){
  const club=area().clubs.find(c=>c.i===idx)
  return (club?.name||'My gym')+(club?.profile?' · '+PaceClubs.get(club.profile).short:'')
 }
 function gymEquipment(index){
  const t=d.t,club=area().clubs.find(v=>v.i===index)
  const record=PaceClubs.get(club?.profile)
  const gear=t.gear[index]||record?.listed||club?.gear||[]
  if(record)return '<p class="club-location">'+ic('pin',15)+esc(club.addr)+'</p>'+PaceClubs.picker(club.profile,'gymGear',gear)
  return (club?note(esc(club.addr)+' · '+(club.gear.length?'Some equipment is listed. Confirm before training.':'No verified equipment list. Select what you know is available.')):note('No gym chosen nearby. Pick the equipment you can use.'))+
   '<div class="pp-verify"><b>Which machines can you use here?</b><p>Choose a preset to start, then uncheck machines your gym doesn’t have. I’ll only use the equipment you confirm for strength training.</p></div>'+kitPicker('gymGear',gear)
 }
 function trainingStep(){
  const t=d.t,z=area()
  if(d.kit)return intro('Workouts','Where do you train?',d.point?'Choose a branch. I’ll fill in equipment for gyms marked Auto.':'No location selected. You can go back to Location or choose your own equipment.')+
   (z.clubs.length?opt('gym','Nearby gyms',z.clubs.map(c=>[c.i,c.manual?'My gym · enter equipment':esc(c.name)+(c.profile?' · '+esc(PaceClubs.get(c.profile).short):'')+' · '+c.dist.toFixed(1)+' mi'+(c.profile?' · Auto':'')]),t.gym):'')+
   (z.clubs.some(c=>c.profile)?'<div class="club-options" role="group" aria-label="Gyms with equipment lists">'+z.clubs.filter(c=>c.profile).map(c=>'<button type="button" data-club-select="'+c.i+'" aria-pressed="'+(c.i===t.gym)+'"><b>'+esc(c.name)+'</b><span>'+esc(PaceClubs.get(c.profile).short)+' · '+c.dist.toFixed(1)+' mi</span></button>').join('')+'</div>':'')+
   '<div id="setup-machines">'+gymEquipment(t.gym)+'</div>'
  return intro('Workouts','How do you want to train?','Choose a routine. If you train at a gym, we’ll choose a club and equipment next.')+
   '<div class="split">'+opt('place','Training location',[['Home','At home'],['Gym','At a gym'],['none','Meals only']],d.workout?t.place:'none')+
   opt('levelTrain','Experience',levels,t.level)+'</div>'+
   '<div id="setup-training">'+

   opt('sessions','Workouts per week',[1,2,3,4,5,6,7].map(n=>[n,n+' workout'+(n===1?'':'s')+' · '+(7-n)+' rest days']),d.sessions)+'<div class="split">'+opt('kind','Training style',['Strength','Calisthenics','Aerobic','Mixed'],t.kind)+
   opt('mins','Time available',[...new Set([...defaultMinutes,t.mins,0])].sort((a,b)=>(a||999)-(b||999)).map(v=>[v,v?v+' minutes':'No time limit']),t.mins)+'</div>'+
   '<div class="split">'+opt('split','Routine',[['full','Full body · FBEOD'],['upper','Upper / lower'],['push','Push / pull']],t.split)+opt('figure','Exercise guide',guides,t.figure)+'</div>'+
   rotationSelect(t)+
   '<fieldset id="setup-home"><legend>Home equipment</legend><div class="checks">'+selected('home',[4,11,19,20].map(i=>[i,machines[i]]),t.homeGear)+'</div></fieldset>'+
   note('Choose the same lifts for consistency, or rotate through two or three versions of each session. Home sessions can use bodyweight. Gym strength sessions need confirmed equipment.')+'</div>'+
   composer('I’m an intermediate lifter with 45 minutes. I prefer upper and lower days.')
 }
 function makeTraining(){
  const t=d.t
  if(!d.workout)return training
  if(['place','gym','kind','level','split','phase','homeGear','mins','gear','variation','offset'].some(k=>!same(t[k],training[k]))||d.point!==spot){
   t.done=[];t.sets={};t.swaps={}
  }else Object.assign(t,{done:training.done,sets:training.sets,swaps:training.swaps})
  t.effort=t.level===training.level?training.effort:t.level==='Beginner'?'easy':'hard'
  return t
 }
 function review(){
  const z=area(),x=stagedPrefs(),t=makeTraining()
  const section=(n,label,detail)=>'<div class="setup-line"><div><small>'+label+'</small><b>'+esc(detail)+'</b></div>'+action('edit:'+n,'Edit '+steps[n])+'</div>'
  const changed=d.point!==spot
  return inArea(x,()=>{
   const calendar=PaceWeek.create(x,t,d.workout?d.sessions:0,d.firstDay)
   const week=' · '+money(x.weekBudget)+'/week'
   const labels=[...x.avoid.map(k=>excludes[k]),...x.skips.map(k=>foodTags[k])]
   const foodInfo=[PP.diets[x.diet],x.cookLimit?'Up to '+x.cookLimit+' min per recipe':'',x.rotation==='repeat'?'Repeat favorites':x.rotation==='variety'?'More variety':'',x.people===1?'One person':'Cooking for '+x.people,
    x.likes.length?'Favor '+x.likes.map(k=>foodTags[k]).join(', '):'',
    labels.length?'Skip '+[...new Set(labels)].join(', '):'',x.style!=='home'&&x.favorite!=='Any'?'Prefer '+x.favorite:''].filter(Boolean).join(' · ')
   const locationLabel=d.point?.label||'No area selected'
   const costName=x.basis==='cart'?'Checkout':'Food eaten'
   const summary=section(0,'Goal',goals[x.goal][0])+section(1,'Location',locationLabel)+
    section(2,'Budget',money(Math.round(x.weekBudget/7))+'/day'+week+' · '+costName)+section(3,'Food preferences',foodInfo)+
    section(4,d.useDefaults?'Sample targets':'Your targets',x.cal+' kcal · '+x.protein+' g protein')+
    section(5,'Training',d.workout?[d.sessions+' per week',t.place,t.level,t.kind,trainingTime(t),t.kind!=='Aerobic'?rotations.find(o=>o[0]===t.variation)?.[1]:'',t.place==='Gym'?gymTitle(t.gym)+' · '+(t.gear[t.gym]?.length||0)+' items':''].filter(Boolean).join(' · '):'Meals only')
   const hasTraining=!calendar||PaceWeek.checkTraining(calendar,t)
   d.preview=calendar&&hasTraining?{x,t,calendar}:null
   const changes=changed&&(d.oldPoint||Object.keys(p.prices).length||p.buy||PP.extras.length||p.groceryStore||p.packageChoices||p.fee||training.done.length||Object.keys(training.gear).length)
   const resets=changes?'Changing areas clears local prices, store and gym selections, fees, custom dishes and extra items. ':''
   const sample=d.useDefaults?'Targets you didn’t enter are examples. Adjust them in Targets. ':''
   const alerts=(resets?notice(resets):'')+
    (d.point?.gps&&saved?notice('This GPS plan stays in the current tab. Your previously saved plan will not be overwritten.'):'')+
    (saved&&!d.point?.gps?notice('Creating this plan updates your saved meals on this device.'):'')+
    (!cloudPlan()&&Journal.active()&&d.workout?notice('This updates your saved workout settings and keeps your logged sets.'):'')+
    (PaceWeek.all().some(([i])=>meals[i]?.custom)&&!changed?notice('Building a new week replaces the current custom dishes.'):'')
   const stores=calendar&&d.point&&PaceWeek.withPrices(x,()=>PaceStores.priceList(totals(calendar.days.flat(),x,PP.extras),x,-1))
   return intro('check','Here’s your week.','Expand a day to see your meals and exercises. Review the grocery list before you create the plan.')+
    (calendar?PaceWeek.overview(calendar,x,t)+
     (stores?.complete?check('useStores','yes',(stores.drive?'Use Best trip · '+PaceStores.branchNames(stores)+' · '+money(stores.week)+(stores.extraMissing?'+':'')+' food + '+money(stores.drive.best.gas)+' gas':'Use the store plan for my total and checklist'),false):'')+
     note(sample+'Nutrition is per person. Home groceries cover everyone you cook for. Restaurant orders are for one. Prices are estimates unless sourced and can change.')+
     (x.style!=='home'&&!calendar.days.flat().some(([i])=>meals[i].brand)?note('I used home recipes because nearby orders weren’t a close fit.'):''):
     notice('I couldn’t fill every meal with these filters. Edit Meals or try fewer meals. Your exclusions are still in place.'))+
    (!hasTraining?notice('I couldn’t build every session with this equipment. Try another routine or equipment list.'):'')+
    '<div class="setup-summary">'+summary+'</div>'+alerts+
    (!cloudPlan()&&!saved&&!d.point?.gps&&(!PP.extras.length||changed)?check('saveWeek','yes','Save meals, grocery list and training days in this browser',false):'')+
    (!cloudPlan()&&d.workout&&!Journal.active()?check('saveRoutine','yes','Save workout settings and history in this browser',false):'')+
    note(cloudPlan()?'Creating this week updates your account across devices. Your other guest saves stay separate.':'Saving is optional. Anyone using this browser can see saved plans. Exact GPS and gym information stay out of storage. Manage saving in Privacy and Workout history.')+
    (labels.length||d.caution?notice('Check labels and cross-contact with the provider. These preferences cannot verify allergy safety.'):'')+
    (d.caution?'<label class="check"><input type="checkbox" name="safety" required>I checked my exclusions and will confirm ingredients separately.</label>':'')
  })
 }
 function finish(){
  if(!d.preview)return
  if(d.old!==p||d.oldTraining!==training||d.oldPoint!==spot){announce('The active plan changed. Please reopen setup to review it.');return}
  const {x,t,calendar}=d.preview
  const opts=new FormData(targetNode())
  if(d.point!==spot)setArea(-1,d.point,true,true)
  if(opts.has('useStores'))calendar.trip={max:-1,picked:[]}
  if(d.workout){
   training=t
   if(training.place==='Gym'&&!gyms[t.gym])gyms[t.gym]=['My gym','Manual equipment','Personal equipment selection',...origin(),'',[],'Confirm the equipment you have available.']
  }
  lastEstimate=d.estimate
  if(!spot?.gps&&opts.has('saveWeek'))saved=true
  if(d.workout&&opts.has('saveRoutine'))Journal.enable()
  p=x;setShoppingSource();syncPurchases();PaceWeek.install(calendar);rememberChecked();persist();Journal.persist()
  const workout=d.workout
  stop()
  view='Meals';render();window.scrollTo(0,0)
  modal('Pace AI',`<div class="setup-done">${intro('check','Your week is ready.',workout?'Explore all seven days or start your first workout. You can ask me for changes any time.':'Open your meal plan or ask me to adjust it.')}
   ${action('meals','View my week '+ic('arrow',17),'btn dark wide')}${calendar.trip?btn('splitWalk','Shop by store','btn wide'):btn('cart','Weekly grocery list','btn wide')}${workout?action('workout','View workout','btn wide'):''}${action('chat',ic('spark',17)+' Ask Pace AI','btn coach-cta wide')}
   ${!cloudPlan()&&globalThis.PaceAccount?btn('account','Save across devices '+ic('arrow',16),'btn subtle wide'):''}
   ${note(cloudPlan()?'Your week syncs with your account.':(saved?'Meal saving is on.':'Meals stay in this tab unless you enable saving.')+(workout?(Journal.active()?' Workout saving is on.':' Workout saving is separate.') :''))}</div>`)
 }
 function paint(){
  const h=d.step,reviewing=h===6,opening=h===0,back=d.backToReview
  const content=h<0?returning():[startScreen,locationStep,budgetStep,mealStep,targetStep,trainingStep,review][h]()
  const previous=h<=0?'':action('back','Back')
  const link=action('chat','Ask Pace')+' '+action('exit','Skip setup')
  const forward=opening?(back?action('return','Back to review'):link):
   reviewing?(d.preview?next('Create my week'):action('edit:3','Edit meal preferences','btn dark')):
   h===1&&!d.point?action('noarea','Continue without location'):
   next(h===5&&!d.kit&&d.workout&&d.t.place==='Gym'?'Choose gym & equipment':back?'Update preview':h===5?'Preview my week':h===1?'Use this area':h===4&&d.useDefaults?'Use sample targets':'Continue')
  const msg=d.answer?'<div class="setup-reply" role="status">'+ic('spark',16)+'<span>'+esc(d.answer)+'</span></div>':''
  d.answer=''
  modal('Pace AI',`<div id="pace-welcome" data-step="${h}">
   ${h<=0&&globalThis.PaceAccount?PaceAccount.entry():''}
   ${headline()}
   <form id="pace-onboard" autocomplete="off" novalidate>
    ${msg}${content}<p role="alert" id="setup-live"></p>
   </form>
   ${h<0?'':'<div class="setup-foot">'+previous+forward+'</div>'}
  </div>`)
  const f=targetNode()
  if(h===1)matches=[]
  if(h===2)budgetText(f)
  if(h===3)showBrand(f)
  if(h===4){
   if(d.p.activity!=null)f.elements.level.value=d.p.activity
   if(d.activityChoices){f.elements.level.value=d.activityChoices.level??'';activityForm(f,d.activityChoices)}else activityForm(f)
   if(d.body){
    const body=d.body
    if(body.age)f.elements.age.value=body.age
    if(body.sex)f.elements.sex.value=body.sex
    if(body.lb)f.elements.weight.value=+body.lb.toFixed(1)
    if(body.inches)f.elements.height.value=+body.inches.toFixed(1)
    if(body.metric){
     f.elements.units.value='1'
     f.elements.height.parentNode.firstChild.textContent='Height (cm)'
     f.elements.weight.parentNode.firstChild.textContent='Weight (kg)'
     if(body.lb)f.elements.weight.value=+(body.lb*.45359237).toFixed(1)
     if(body.inches)f.elements.height.value=+(body.inches*2.54).toFixed(1)
    }
    if(d.estimate){f.ppEstimate=d.estimate;f.dataset.estimate='applied'}
    else if(d.wantsEstimate&&d.useDefaults&&!d.activityChoices?.actMode&&body.age>=19&&body.inches&&body.lb&&body.sex&&f.elements.level.value!==''&&!d.seen.has('cal')&&!d.seen.has('protein')){
     estimate(f)
     if(f.dataset.estimate==='applied'){
      $('#setup-rationale').hidden=true
      $('#target-kind').textContent='Estimate based on your confirmed details. Adjust any inputs below.'
      $('.setup-foot [type=submit]').innerHTML='Review & continue'+ic('arrow',17)
     }
    }
   }
   for(const el of $('#calc').querySelectorAll('input'))el.required=false
   if(d.wantsEstimate||d.body?.lb||d.body?.inches)$('#calc').open=true
  }
  if(h===5)trainingVisibility(f)
  const heading=$('#pace-welcome h3')
  if(heading){heading.tabIndex=-1;heading.focus({preventScroll:true})}
  dialog.scrollTop=0
 }
 function budgetText(f){
  const value=+f.elements.budget.value,weekly=f.elements.period.value==='week'
  const n=Math.floor(Math.round(value*100)/(weekly?7:1))
  $('#daily-budget').textContent=n>0&&value<=10000?money(weekly?Math.round(value*100/7):n)+' per day'+(weekly?' · daily average':' · '+money(n*7)+' per week'):'Enter a valid daily amount.'
 }
 function showBrand(f){
  const box=$('#setup-brand')
  if(box)box.hidden=f.elements.style.value==='home'
 }
 function trainingVisibility(f){
  if(d.kit)return
  const place=f.elements.place.value,kind=f.elements.kind.value
  const b=$('.setup-foot [type=submit]')
  if(b)b.innerHTML=(place==='Gym'?'Choose gym & equipment':d.backToReview?'Update preview':'Preview my week')+ic('arrow',17)
  $('#setup-training').hidden=place==='none'
  f.elements.levelTrain.parentElement.hidden=place==='none'
  f.querySelector('.pp-cycle').hidden=kind==='Aerobic'
  $('#setup-home').hidden=place!=='Home'||['Calisthenics','Aerobic'].includes(kind)
  f.elements.split.parentElement.hidden=kind==='Aerobic'
 }
 function readStep(validate=true){
  const f=targetNode(),h=d.step,x=d.p,t=d.t
  if(!f)return false
  const fd=new FormData(f),v=k=>fd.get(k),all=k=>fd.getAll(k)
  if(h===4&&f.dataset.estimate==='changed'&&validate){
   estimate(f)
   if(f.dataset.estimate!=='applied'){$('#calc').open=true;announce('Check the estimator inputs or edit the targets manually.');return false}
   for(const key of ['cal','protein'])fd.set(key,f.elements[key].value)
  }
  const required=({2:['budget','firstDay'],3:['people'],4:['cal','protein']})[h]||[]
  for(const k of required)if(!f.elements[k].validity.valid){
   if(validate){f.elements[k].reportValidity();return false}
   return true
  }
  if(h===2){
   const amount=Number(v('budget')),period=v('period'),n=Math.floor(Math.round(amount*100)/(period==='week'?7:1))
   if(!n){if(validate)announce('Please enter at least one cent per day.');return !validate}
   if(amount!==d.amount||period!==d.period)d.monthly=null
   d.firstDay=v('firstDay')||d.firstDay;d.amount=amount;d.period=period;x.budget=n;x.basis=v('basis');x.autoRoads=!!v('autoRoads');x.allowTrafficBackup=x.autoRoads
  }
  if(h===3){
   x.count=+v('count');x.cookLimit=+v('cookLimit');x.rotation=v('rotation');x.people=+v('people');x.style=v('style');x.diet=v('diet')
   x.likes=all('likes');x.skips=all('skips');x.avoid=all('avoid')
   x.favorite=x.style!=='home'&&area().brands.includes(v('favorite'))?v('favorite'):'Any'
  }
  if(h===4){
   if(f.dataset.manual||f.dataset.estimate==='applied')d.useDefaults=false
   x.cal=+v('cal');x.protein=+v('protein')
   d.activityChoices={...activityState(f),level:v('level')}
   x.activity=v('level')!==''&&v('actMode')!=='1'?+v('level'):null
   if(f.dataset.estimate==='applied'||f.dataset.manual)d.estimate=f.dataset.manual?null:f.ppEstimate
   const metric=+v('units')
   d.body={age:+v('age'),sex:v('sex'),inches:+v('height')/(metric?2.54:1),lb:+v('weight')/(metric ? .45359237 : 1),metric}
   d.wantsEstimate=false
  }
  if(h===5){
   if(d.kit){
    t.gym=+v('gym')||0
    const values=all('gymGear').map(Number)
    t.gear[t.gym]=values
    if(gymStrength(t)&&validate){
     const phases=d.sessions>1?[0,1]:[t.phase]
     if(phases.some(phase=>!routine({...t,phase}).some(o=>o.k))){
      announce('I need strength equipment for each training day. Check the machines you have, or go back and choose a different routine.');return false
     }
    }
    return true
   }
   d.workout=v('place')!=='none'
   if(d.workout){
    d.sessions=+v('sessions');const split=v('split')
    if(t.split!==split){t.phase=0;t.visit=0}
    Object.assign(t,{place:v('place'),kind:v('kind'),level:v('levelTrain'),split,mins:+v('mins'),figure:v('figure'),homeGear:all('home').map(Number)})
    t.variation=v('variation');t.offset=+v('offset')
    if(t.place==='Gym'&&d.kitHints?.length&&!t.gear[t.gym])t.gear[t.gym]=[...new Set([...(area().clubs.find(c=>c.i===t.gym)?.gear||[]),...d.kitHints])]
   }
  }
  if(h===6&&d.caution&&!v('safety')){f.elements.safety.reportValidity();return false}
  return true
 }
 function goto(h,edit=false){
  if(h!==5)d.kit=false
  d.step=h;d.backToReview=edit
  if(h===6){d.preview=null;d.backToReview=false}
  paint()
 }
 function forward(){
  if(!d||d.request)return
  const h=d.step
  if(h===0)return
  if(h===1&&$('#setup-town').value.trim()){
   if(matches.length===1){choosePlace(matches[0]);return}
   announce('Choose a matching area or enter a US ZIP. To keep the current area, clear the search.');return
  }
  if(!readStep())return
  if(h===6){finish();return}
  if(h===5&&d.workout&&d.t.place==='Gym'&&!d.kit){d.kit=true;paint();return}
  if(h===1&&d.point)area()
  goto(d.backToReview?6:h+1)
 }
 function choosePlace(point){
  setPoint(point)
  const nearby=area()
  if(!nearby.brands.length&&point!==spot&&!d.seen.has('style'))d.p.style='home'
  goto(d.backToReview?6:2)
 }
 function locate(){
  if(!ready||!navigator.geolocation){announce('GPS is unavailable. Enter a US city and state or ZIP.');return}
  const view=$('#setup-town'),button=$('[data-start="gps"]')
  button.disabled=true;announce('Waiting for your location permission…')
  const active=()=>view?.isConnected&&dialog.open&&!!d
  const unavailable=()=>{if(active()){button.disabled=false;announce('I couldn’t access your location. Enter a US city and state or ZIP instead.')}}
  navigator.geolocation.getCurrentPosition(({coords})=>{
   if(!active())return
   button.disabled=false
   const xy=[coords.latitude,coords.longitude]
   if(!national.places.some(r=>dist([r[2]/1e4,r[3]/1e4],xy)<140)){announce('My directory covers the US. Try a US city or ZIP, or continue without a location.');return}
   choosePlace({label:'Current location',xy,gps:true})
  },unavailable,{enableHighAccuracy:false,timeout:12000,maximumAge:60000})
 }
 function merge(e,message){
  const x=d.p,t=d.t
  const put=(obj,k,key=k,mark=key)=>{
   if(e[k]!=null&&!d.seen.has(mark)){obj[key]=e[k];d.seen.add(mark)}
  }
  const sessions=PaceRules.frequency(message)??e.sessions
  if(sessions!=null){d.workout=sessions>0;d.sessions=sessions||3;d.seen.add('sessions')}
  if(e.goal&&!d.seen.has('goal'))changeGoal(e.goal)
  for(const k of ['style','basis','diet','people','count'])put(x,k)
  if((e.daily||e.weekly)&&!d.seen.has('budget')){
   d.period=e.weekly?'week':'day';d.amount=e.weekly||e.daily
   x.budget=Math.floor(Math.round(d.amount*100)/(e.weekly?7:1));d.seen.add('budget')
  }
  const nums=(message.replace(/(\d),(?=\d{3}\b)/g,'$1').match(/\d+/g)||[]).map(Number)
  if(e.calories&&nums.includes(e.calories))put(x,'calories','cal')
  if(e.protein&&nums.includes(e.protein))put(x,'protein')
  const add=(k,values)=>{if(values?.length){x[k]=[...new Set([...x[k],...values])];d.seen.add('food')}}
  add('avoid',e.exclude);add('skips',e.skip);add('likes',e.likes)
  x.likes=x.likes.filter(k=>!x.skips.includes(k))
  if(d.workout){
   for(const k of ['level','kind','split'])put(t,k)
   put(t,'minutes','mins')
   put(t,'place','place','exercise')
   if(e.gear&&!d.seen.has('gear')){
    const keys={dumbbells:4,bench:11,bar:19,bands:20}
    t.homeGear=e.gear.filter(k=>Object.hasOwn(keys,k)).map(k=>keys[k])
    d.seen.add('gear')
   }
  }
 }
 function acknowledgement(prefix){
  const v=d.p,t=d.t,keys=d.seen,parts=[]
  if(keys.has('goal'))parts.push(goals[v.goal][0])
  if(keys.has('sessions'))parts.push(d.workout?d.sessions+' workouts per week':'Meals only')
  if(keys.has('budget'))parts.push(d.period==='week'?money(Math.round(d.amount*100))+'/week':money(v.budget)+'/day')
  if(keys.has('count'))parts.push(v.count+' meals')
  if(keys.has('diet'))parts.push(PP.diets[v.diet])
  if(keys.has('food')||keys.has('avoid'))parts.push('food preferences noted')
  if(keys.has('targets')||keys.has('cal')||keys.has('protein'))parts.push('check your targets in step 5')
  if(keys.has('exercise')||keys.has('gear')||keys.has('level')||keys.has('mins'))parts.push(d.workout?[t.level,t.place,trainingTime(t)].join(' · '):'Meals only')
  if(keys.has('area')&&d.point)parts.push(d.point.label)
  return (prefix?prefix+' ':'')+(parts.length?parts.join(' · '):'I’ll show your choices at each step.')
 }
 function localOnly(value,draft){
  return draft.seen.has('area')||draft.found.length||draft.caution||
   /\b(?:live in|based in|my address|zip code|located in|my location|allerg\w*|anaphyla\w*|intoleran\w*|celiac|coeliac|lbs?|pounds?|kilograms?|kg|years? old|medication|pregnan\w*)\b|\b\d{5}\b|@|https?:|(?:\d[\s.()-]*){9,}|\b\d{1,5}\s+[a-z ]{2,35}\s(?:street|st|ave|avenue|boulevard|drive|road|lane)\b/i.test(value)
 }
 // Structured quantities are read locally even if the person also uses cloud chat.
 function readDetails(copy,message){
  const s=message.toLowerCase().replace(/[’′]/g,"'").replace(/[″”]/g,'"').replace(/(\d),(?=\d{3}\b)/g,'$1')
  const b={...copy.body},fields=[]
  const age=s.match(/\b(\d{2,3})[ -]?(?:years?[- ]old|yrs? old|y\/o|yo\b)|\bage(?:d| is)?[ :]+(\d{2,3})\b|\bi(?:'m| am) (\d{2})\s*(?=,|\.|and i|years|male|female|$)/)
  const weight=s.match(/\b(\d{2,3}(?:\.\d+)?)\s*(?:-|\s)?(pounds?|lbs?|kilograms?|kg)\b/)||s.match(/\b(?:i weigh|weight is|weight of)\s+(\d{2,3}(?:\.\d+)?)\b/)
  const feet=s.match(/\b([3-8])\s*(?:feet|foot|ft\b|'|-foot)\s*(?:(?:and\s+)?(\d{1,2}(?:\.\d+)?)\s*(?:inches|inch|in\b|")?)?/)
  const height=s.match(/\b(\d{2,3}(?:\.\d+)?)\s*(cm|centimeters?|inches|inch)\b/)
  const sex=s.match(/\b(?:i am (?:a )?|i'm (?:a )?|use (?:the )?|equation )?(male|female|man|woman)\b/)
  if(age){b.age=+(age[1]||age[2]||age[3]);fields.push('Age · '+b.age)}
  if(weight){
   const metric=/^k/.test(weight[2]||'')
   b.lb=+weight[1]/(metric ? .45359237 : 1);b.metric=metric
   fields.push('Weight · '+weight[1]+(metric?' kg':' lb'))
  }
  if(feet&&+(feet[2]||0)<12){
   b.inches=+feet[1]*12+ +(feet[2]||0);b.metric=false
   fields.push('Height · '+feet[1]+' ft '+(feet[2]||0)+' in')
  }else if(height&&!feet){
   const metric=height[2][0]==='c'
   b.inches=+height[1]/(metric?2.54:1);b.metric=metric
   fields.push('Height · '+height[1]+(metric?' cm':' in'))
  }
  if(sex){
   b.sex=/female|woman/.test(sex[1])?'F':'M'
   fields.push('Estimate equation · '+(b.sex==='F'?'female':'male'))
  }
  if(fields.length){copy.body=b;copy.estimate=null;copy.seen.add('body');copy.wantsEstimate=true}
  const noCardio=/\b(?:no|zero|skip|without|don'?t do|do not do|never do|hardly any) (?:any |much |any real )?(?:cardio|aerobic exercise)\b|\b(?:only lift|lift only|just lift)\b/.test(s)
  const desk=/\b(?:desk job|mostly (?:sit|seated)|sit (?:at|all day)|sedentary job)\b/.test(s)
  const lift=/\b(?:lift(?:ing)?(?: weights)?|weight training|strength train(?:ing)?)\b/.test(s)
  if(noCardio||desk){
   const days=lift?(PaceRules.frequency(s)??(s.match(/\b(?:lift|lifting|weight training|strength train)(?: weights)? ([1-7]) (?:days|times)/)?.[1]||null)):null
   const schedule={...copy.activityChoices,actMode:1}
   if(desk){schedule.level=0;fields.push('Daily life · mostly seated')}
   if(noCardio){schedule.cardioDays=0;fields.push('Cardio · none');if(copy.t.kind==='Aerobic'||lift){copy.t.kind='Strength';copy.seen.add('kind')}}
   if(lift&&days!=null){
    const minutes=s.match(/\b(15|20|25|30|40|45|50|60|75|90|105|120|150|180)\s*(?:minutes?|mins?)\b/)
    if(minutes){schedule.liftMinutes=+minutes[1];fields.push('Lifting · '+minutes[1]+' minutes')}
    schedule.liftDays=days
    fields.push('Lifting · '+days+' days per week')
   }
   copy.activityChoices=schedule;copy.wantsEstimate=true;copy.seen.add('trainingWeek')
   copy.estimate=null
  }
  if(copy.seen.has('budget')){
   copy.monthly=null
   if(/\b(?:monthly (?:food |grocery )?budget|(?:per |each |a |\/\s*)month\b|dollars? monthly|\d+ monthly)\b/.test(s)){
    copy.monthly=copy.amount
    copy.period='week';copy.amount=Math.round(copy.monthly*1200/52)/100
    copy.p.budget=Math.floor(Math.round(copy.amount*100)/7)
   }
  }
  const times=s.match(/\b([1-7]|one|two|three|four|five|six|seven)\s+(?:days?|times?)\s+(?:each |a |per )?week/)
  if(times&&/\b(?:gym|workouts?|lift|train|work out)\b/.test(s)&&copy.workout&&PaceRules.frequency(s)==null){
   copy.sessions=+times[1]||'zero one two three four five six seven'.split(' ').indexOf(times[1]);copy.seen.add('sessions')
  }
  if(/alternat(?:e|ing)|rotat(?:e|ing)|more variety|same lifts|a[ /,]+b(?:[ /,]+c)?\b/.test(s)){
   copy.t.variation=/same lifts/.test(s)?'same':/three (?:versions|variations)|a[ /,]+b[ /,]+c/.test(s)?'abc':'ab'
   copy.seen.add('variation')
  }
  if(copy.t.place==='Gym'){
   const gear=[]
   for(const part of s.split(/[,.;]|\band\b/)){
    if(/\b(no|without|lack|doesn't|don't|missing|skip)\b/.test(part))continue
    for(const [i,pattern] of [[4,/dumbbell/],[21,/barbell/],[11,/\bbench/],[14,/cable/],[10,/smith/],[19,/pull.up bar/],[34,/weight belt/],[33,/dip (bar|station)/],[30,/chest.supported machine row/],[15,/t.bar row/],[23,/chest fly/],[25,/single.leg extension/],[35,/close.grip/]]){
     if(pattern.test(part))gear.push(i)
    }
    for(const [i,n] of machines.entries())if(part.includes(n.toLowerCase()))gear.push(i)
   }
   if(gear.length){copy.kitHints=[...new Set([...(copy.kitHints||[]),...gear])];copy.seen.add('kitHints')}
  }
  return fields
 }
 function verify(values){
  return new Promise(resolve=>{
   const pop=document.createElement('dialog')
   pop.className='pp-popup';pop.setAttribute('aria-labelledby','verify-title')
   pop.innerHTML='<span class="eyebrow">Pace AI · Check your details</span><h2 id="verify-title">Did I get that right?</h2><ul>'+values.map(v=>'<li>'+esc(v)+'</li>').join('')+'</ul><p>Check the numbers and anything I missed. You can edit your message or give another answer.</p><div class="pp-actions"><button type="button" class="btn" data-confirm="no">No, edit reply</button><button type="button" class="btn dark" data-confirm="yes">Yes, continue</button></div>'
   document.body.append(pop)
   pop.onclick=e=>{const b=e.target.closest('[data-confirm]');if(b)pop.close(b.dataset.confirm)}
   pop.onclose=()=>{pop.remove();resolve(pop.returnValue==='yes')}
   pop.showModal()
  })
 }
 function extracted(fields){
  const x=d.p,t=d.t,has=k=>d.seen.has(k)
  return [
   has('budget')&&((d.monthly?money(Math.round(d.monthly*100))+' per month × 12 ÷ 52 ≈ ':'')+money(Math.round(d.amount*100))+' per '+d.period+' for food'),
   ...fields,has('goal')&&goals[x.goal][0],has('activity')&&('Activity · '+activityLabels[x.activity]),
   has('area')&&(d.point?.label||'No location'),has('choose')&&'Choose between matching locations next',
   has('basis')&&(x.basis==='cart'?'Full checkout':'Food eaten'),
   has('count')&&x.count+' meals per day',has('people')&&'Cooking for '+x.people,has('diet')&&PP.diets[PP.dietOf(x)],
   has('style')&&({home:'Home cooking',out:'Two meals out',mix:'One meal out'})[x.style],
   has('favorite')&&d.brands,has('food')&&x.likes.length>0&&'Enjoy · '+x.likes.map(k=>foodTags[k]).join(', '),
   (has('avoid')||has('food'))&&(x.skips.length+x.avoid.length)>0&&'Skip · '+[...new Set([...x.skips.map(k=>foodTags[k]),...x.avoid])].join(', '),
   has('cal')&&x.cal+' kcal per day',has('protein')&&x.protein+' g of protein per day',
   !d.workout&&'Meals only',d.workout&&has('sessions')&&d.sessions+' workouts per week',
   d.workout&&[has('exercise')&&t.place,has('level')&&t.level,has('kind')&&t.kind,has('split')&&splits[t.split],has('mins')&&trainingTime(t)].filter(Boolean).join(' · '),
   has('variation')&&rotations.find(o=>o[0]===t.variation)?.[1],has('exercise')&&d.gymName&&('Gym preference · '+(d.gymName==='planetfitness'?'Planet Fitness':d.gymName==='anytimefitness'?'Anytime Fitness':d.gymName)+(d.preferredClub?' · '+PaceClubs.get(d.preferredClub).short:'')),
   has('kitHints')&&'Check at gym · '+d.kitHints.map(n=>machines[n]).join(', '),
   has('gear')&&t.place==='Home'&&(t.homeGear.map(n=>machines[n]).join(', ')||'Bodyweight')
  ].filter(Boolean)
 }
 async function tell(pickedGoal,onDevice=false){
  const input=$('#setup-say'),message=input?.value.trim()
  if(!message||d.request){if(!message)announce('Type a reply or use the choices above.');return}
  readStep(false)
  const current=d,h=d.step,was=d.point
  // Parse a copy. The conversation may be closed or navigated away from
  // while inference is running. No typed setup history is sent.
  const copy={...d,p:{...d.p},t:{...d.t,gear:{...d.t.gear}},seen:new Set(),found:[],notes:[]}
  PaceCoach.parse(message,['goal','area','budget','food','targets','exercise'][h],copy)
  const fields=readDetails(copy,message)
  let reply='',edits={},prefix='',local=fields.length>0||!!copy.monthly||onDevice||d.local||localOnly(message,copy)
  const question=/^(what|how|why|when|is it|do you|could you explain|can you explain|what's|should i)\b/i.test(message)
  if(!local){
   const ctrl=d.request=new AbortController(),timeout=setTimeout(()=>ctrl.abort(),22000)
   announce('Pace is reading your reply…')
   targetNode().setAttribute('aria-busy','true')
   for(const el of $('#pace-welcome').querySelectorAll('button,input,select,textarea'))el.disabled=true
   try{
    const {body,res}=await PaceAI.query({message,current:'Creating a plan. Setup step: '+steps[h],setup:true,signal:ctrl.signal})
    if(res.status===413){announce('This request exceeds the AI service capacity. Your message is still here. Send it in parts.');return}
    if(!res.ok||typeof body.reply!=='string'||!body.edits)throw Error()
    edits=PaceRules.reconcile(body.edits,message)
    if(!edits)throw Error()
    reply=body.reply
   }catch{prefix='AI is unavailable. I used the on-device guide.'}
   finally{
    clearTimeout(timeout)
    if(d===current&&input.isConnected){
     d.request=null
     targetNode().removeAttribute('aria-busy')
     for(const el of $('#pace-welcome').querySelectorAll('button,input,select,textarea'))el.disabled=false
    }
   }
   if(d!==current||!input.isConnected||!dialog.open)return
  }else prefix='Read on this device.'
  if(question&&!Object.keys(edits||{}).length){announce(reply||'Use the choices above, or type the details you want me to use.');return}
  const before={...d,p:{...d.p},t:{...d.t,gear:{...d.t.gear}},seen:new Set(d.seen)}
  d.body=copy.body;d.activityChoices=copy.activityChoices;d.kitHints=copy.kitHints;d.monthly=copy.monthly;d.estimate=copy.estimate;d.sessions=copy.sessions
  const prior=d.seen
  const gym=message.match(/\b(planet fitness|anytime fitness|orangetheory|la fitness|crunch fitness|life time|ymca)\b/i)
  if(gym){
   d.preferredClub=/\b(ellettsville|cypress|4264)\b/i.test(message)?'af5471':/\b(east (?:third|3rd)|e 3rd|2894)\b/i.test(message)?'af2822':null
   d.gymName=normalize(gym[1]);copy.workout=true;copy.t.place='Gym';copy.seen.add('exercise')}
  d.p=copy.p;d.t=copy.t;d.workout=copy.workout;d.seen=copy.seen
  d.amount=copy.amount;d.period=copy.period;d.brands=copy.brands;d.caution=copy.caution;d.wantsEstimate=copy.wantsEstimate
  const captured=copy.found
  if(copy.point!==was)setPoint(copy.point)
  if(gym)d.locationData=null
  if(captured.length)d.found=captured
  merge(edits||{},message)
  if(copy.seen.has('body'))d.wantsEstimate=true
  if(!d.seen.size&&!pickedGoal){
   d.seen=prior;announce(reply||prefix+' Try a goal, food preference, amount or workout length.');return
  }
  if(d.seen.has('kind'))d.autoKind=false
  if(d.seen.has('goal'))changeGoal(d.p.goal)
  if((d.seen.has('cal')||prior.has('cal'))&&(d.seen.has('protein')||prior.has('protein')))d.useDefaults=false
  if(pickedGoal)changeGoal(pickedGoal)
  const hasGoal=d.seen.has('goal')||prior.has('goal')
  const review=extracted(fields)
  const accepted=await verify(review.length?review:[acknowledgement('')])
  if(d!==current||!dialog.open||!input.isConnected)return
  if(!accepted){
   d=before;input.focus();input.select()
   announce('Edit this reply or clear it and speak again. I haven’t used those changes.')
   return
  }
  d.answer=acknowledgement(prefix)+(h===0&&!hasGoal?' Choose a goal below to continue.':'')
  d.seen=new Set([...prior,...d.seen])
  if(h===5&&d.t.place==='Gym'&&d.kitHints?.length)d.t.gear[d.t.gym]=[...new Set([...(d.t.gear[d.t.gym]||area().clubs.find(c=>c.i===d.t.gym)?.gear||[]),...d.kitHints])]
  if(h===0&&hasGoal){goto(d.backToReview?6:1);return}
  paint()
 }
 document.addEventListener('click',e=>{
  const branch=e.target.closest('[data-club-select]')
  if(branch&&d?.kit&&!d.request){
   const el=targetNode().elements.gym
   if(el.value!==branch.dataset.clubSelect){
    el.value=branch.dataset.clubSelect
    el.dispatchEvent(new Event('change',{bubbles:true}))
   }
   return
  }
  const b=e.target.closest('[data-start]')
  if(!b)return
  const [key,arg,extra]=b.dataset.start.split(':')
  if(key==='today'&&PaceWeek.todayIndex()>=0){stop();PaceWeek.jump(PaceWeek.todayIndex());go('Meals');return}
  if(key==='meals'||key==='workout'||key==='resume'){
   const page=key==='workout'||key==='resume'&&!saved?'Workouts':'Meals'
   stop();go(page);return
  }
  if(key==='chat'){stop();PaceAI.open();return}
  if(!d||d.request)return
  if(key==='example'&&examples[arg]&&d.step===0){
   const input=$('#setup-say')
   if(input.value.trim()&&!examples.some(([,s])=>input.value===s)&&!confirm('Replace your draft with this example?'))return
   input.value=examples[arg][1];input.focus()
   input.setSelectionRange(input.value.length,input.value.length)
   return
  }
  if(key==='exit'){stop();dialog.close();return}
  if(key==='restart'){goto(0);return}
  if(key==='tell'){tell();return}
  if(key==='mode'){
   d.local=!d.local
   $('.setup-say').dataset.voiceLocal=String(d.local)
   b.textContent=d.local?'Use AI':'Stay on device'
   $('.setup-send').textContent=d.local?'Use reply':'Send to AI'
   $('.setup-share p').textContent=d.local?'Uses a phrase guide on this device.':'Send to AI shares your reply and setup step with Cloudflare. Leave out private details.'
   return
  }
  if(key==='goal'){
   changeGoal(arg)
   if($('#setup-say')?.value.trim()){tell(arg,true);return}
   goto(d.backToReview?6:1);return
  }
  if(key==='edit'){if(d.step===2)readStep(false);goto(+arg,d.step===6||d.backToReview);return}
  if(key==='back'||key==='return'){
   if(d.kit){readStep(false);d.kit=false;paint();return}
   if(d.step>0&&d.step<6)readStep(false)
   goto(d.backToReview||key==='return'?6:d.step-1);return
  }
  if(key==='gps'){locate();return}
  if(key==='found'){if(d.found[+arg])choosePlace(d.found[+arg]);return}
  if(key==='city'){if(matches[+arg])choosePlace(matches[+arg]);return}
  if(key==='noarea'){choosePlace(null);return}
  if(key==='budget'){
   const f=targetNode()
   f.elements.budget.value=arg;f.elements.period.value=extra;budgetText(f)
  }
 })
 document.addEventListener('input',e=>{
  if(!d||!e.target.closest('#pace-onboard'))return
  const el=e.target,f=targetNode()
  if(el.id==='setup-town')searchLocation(el.value,$('#setup-places'),true)
  if(d.step===2)budgetText(f)
  if(d.step===3&&['likes','skips'].includes(el.name)&&el.checked){
   f.querySelector('input[name="'+(el.name==='likes'?'skips':'likes')+'"][value="'+el.value+'"]').checked=false
  }
  if(d.step===4){
   if(['cal','protein'].includes(el.name)){
    f.dataset.manual='true';delete f.dataset.estimate;$('#result').textContent=''
    const cal=Number(f.elements.cal.value),pro=Number(f.elements.protein.value)
    $('#setup-rationale').hidden=false;$('#setup-rationale').innerHTML=cal&&pro?whyTargets(cal,pro,null):''
    $('#target-kind').textContent='I’ll use your edited numbers.'
    $('.setup-foot [type=submit]').innerHTML=(d.backToReview?'Update preview':'Continue')+ic('arrow',17)
   }else if(el.closest('#calc')&&f.dataset.estimate)f.dataset.estimate='changed'
  }
 })
 document.addEventListener('change',e=>{
  if(!d||!e.target.closest('#pace-onboard'))return
  const f=targetNode(),el=e.target
  if(d.step===2)budgetText(f)
  if(d.step===3)showBrand(f)
  if(d.step===5){
   if(el.name==='kind')d.autoKind=false
   if(el.name==='gym'){
    d.t.gear[d.t.gym]=new FormData(f).getAll('gymGear').map(Number)
    d.t.gym=+el.value
    d.gymName=null;d.preferredClub=null
    for(const b of f.querySelectorAll('[data-club-select]'))b.setAttribute('aria-pressed',String(b.dataset.clubSelect===el.value))
    $('#setup-machines').innerHTML=gymEquipment(d.t.gym)
   }
   trainingVisibility(f)
  }
 })
 document.addEventListener('keydown',e=>{
  if(e.target.id==='setup-say'&&e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();tell()}
 })
 document.addEventListener('submit',e=>{
  if(e.target.id!=='pace-onboard')return
  e.preventDefault()
  if($('#setup-say')?.value.trim()){tell(null,true);return}
  forward()
 })
 document.addEventListener('DOMContentLoaded',()=>{
  dialog.addEventListener('close',()=>{if(!dialog.open)stop()})
  new MutationObserver(()=>{if(d&&!$('#pace-welcome'))stop()}).observe(dialog,{childList:true})
 })
 document.addEventListener('DOMContentLoaded',()=>document.addEventListener('click',e=>{
  if(d?.step===4&&e.target.closest('[data-do="estimate"]')&&targetNode()?.dataset.estimate==='applied'){
   delete targetNode().dataset.manual
   $('#setup-rationale').hidden=true
   $('#target-kind').textContent='Your estimate is filled in. Edit either number as needed.'
   $('.setup-foot [type=submit]').innerHTML=(d.backToReview?'Update preview':'Continue')+ic('arrow',17)
  }
 }))
 function fromMessage(text){
  open()
  const composer=$('#setup-say')
  composer.value=text
  composer.dispatchEvent(new Event('input',{bubbles:true}))
  tell(null,true)
 }
 return {open,fromMessage}
})()
