'use strict'
// The model can describe intent only. Prices, portions, equipment and actual
// changes are resolved against the current browser state here.
const PaceAI=(()=>{
 const api='https://plateandpace.pages.dev/api/pace'
 const available=()=>['https://plateandpace.pages.dev','https://modgass.github.io'].includes(location.origin)||['localhost','127.0.0.1'].includes(location.hostname)
 const gear={dumbbells:4,bench:11,bar:19,bands:20}
 const styles={home:'Cook at home',mix:'One meal out',out:'Two meals out'}
 const goals={maintain:'Maintain weight',muscle:'Build muscle',gain:'Gain weight & muscle',lose:'Lose weight'}
 const txt=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;")
 const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
 const snapshot=()=>({food:p,rows:plan,train:training,week:PaceWeek.snapshot()})
 const stamp=()=>JSON.stringify([p,plan,training,PaceWeek.record(),PP.extras,spot?.label])
 const unpriced=(day,x)=>x.basis==='cart'?day.unpriced||day.missing:day.portionMissing
 const dietLabel=x=>PP.diets[PP.dietOf(x)]
 const foodLabel=keys=>keys.map(k=>foodTags[k]).join(', ')||'None'
 const equipment=t=>t.kind==='Calisthenics'?'Bodyweight':t.place==='Gym'?'Gym equipment':t.homeGear.map(n=>machines[n]).join(', ')||'Bodyweight'
 const setName=(m,t)=>m.k?m.sets+' × '+repRange(m,t).join('–'):m.time+' min'
 const fail=reason=>{throw new Error(reason)}
 let chat
 function context(s){
  const {food:x,rows,train:t}=s,day=totals(rows,x)
  const item=(r,i)=>slots(x)[i]+' '+(r.m.custom?'custom meal':r.m.n.slice(0,55))+' ('+Math.round(r.facts[0])+' kcal, '+Math.round(r.facts[1])+'g protein)'
  return [chat.draft?'Draft for review':'Current plan',chat.only?'Focus on training':'Meals and training',
   s.week?'Seven days, '+money(PaceWeek.budget(x))+' weekly budget, '+PaceWeek.frequency(s.week)+' workouts, selected day '+(s.week.index+1):'',
   'Daily '+money(x.budget)+' for '+(x.basis==='cart'?'full checkout':'portions eaten')+', '+styles[x.style]+', '+x.people+' at home, '+dietLabel(x),
   goals[x.goal]+', '+(x.custom&&!x.sampleGoals?'targets ':'sample targets ')+x.cal+' kcal and '+x.protein+'g protein',
   'Planned '+day.facts[0]+' kcal, '+day.facts[1]+'g protein, '+(s.week?'see weekly checkout':unpriced(day,x)?'incomplete prices':money(day.used)+' estimated'),
   ...day.rows.map(item),[t.place,t.level,t.kind,t.split,routineName(t),trainingTime(t),equipment(t)].join(' · '),
   routine(t).filter(m=>m.k).map(m=>m.name+' '+setName(m,t)).join(', ')].filter(Boolean).join('\n').slice(0,1400)
 }
 function explicit(n,message){
  return (message.replace(/(\d),(?=\d{3}\b)/g,'$1').match(/\d+(?:\.\d+)?/g)||[]).some(s=>Number(s)===n)
 }
 function filterMeal(m,e){
  return (!e.mealDiet||PP.dietOK(m,{diet:e.mealDiet})&&!m.unchecked)&&
   (!e.withFood||e.withFood.every(k=>PP.hasFood(m,k)))&&
   (!e.withoutFood||!m.unchecked&&!e.withoutFood.some(k=>PP.hasFood(m,k)))
 }
 function improves(before,after,x,mode){
  if(mode==='protein')return after.facts[1]>before.facts[1]
  if(mode==='lighter')return after.facts[0]<before.facts[0]
  if(mode==='cheaper')return !unpriced(before,x)&&!unpriced(after,x)&&after.used<before.used
  return true
 }
 // Score a specific slot using the whole day's budget, including shared
 // grocery packages. Keep the other slots fixed for targeted swaps.
 function swap(rows,x,e,old){
  const j=slots(x).findIndex(n=>n.toLowerCase()===e.meal)
  if(j<0)fail('This plan has no '+e.meal+'. Try changing the meal count first.')
  const original=old.rows[slots(old.food).indexOf(slots(x)[j])]||rows[j]
  const baseRows=rows.map((r,i)=>i===j?original:r),base=totals(baseRows,x)
  const reprice=PaceStores.calculator(x,old.week?.trip)
  const priceWeek=d=>reprice(totals(old.week.days.flatMap((r,n)=>n===old.week.index?d:r),x,PP.extras))
  const prior=old.week?priceWeek(baseRows):base
  const limit=old.week?PaceWeek.budget(x):x.budget
  let best=null,score=Infinity
  for(const i of choices(slots(x)[j],x)){
   const m=meals[i]
   if(i===original[0]||rows.some(([n],k)=>j!==k&&n===i)||!filterMeal(m,e))continue
   const sizes=m.brand?[1]:e.meal==='snack'?PP.sizes.filter(q=>q<=1):PP.sizes
   for(const q of sizes){
    const list=rows.map((r,k)=>j===k?[i,q]:r),day=totals(list,x)
    const overall=old.week?priceWeek(list):day
    if(e.prefer==='cheaper'&&old.week){
     if(overall.storeFallback||prior.storeFallback||overall.unpriced||overall.missing||prior.unpriced||prior.missing||overall.checkout>=prior.checkout)continue
    }else if(!improves(base,day,x,e.prefer))continue
    const cost=old.week?overall.checkout:day.used
    const [cal,pr]=day.facts
    const rank=(unpriced(day,x)?18:0)+(cost>limit?10+3*(cost-limit)/limit:0)+
     1.65*Math.abs(cal-x.cal)/x.cal+Math.abs(pr-x.protein)*(pr<x.protein?2:.19)/x.protein+
     (e.prefer==='cheaper'?cost/limit*.25:0)+(e.prefer==='protein'?-Math.min(pr/x.protein,1.4)*.14:0)
    if(rank<score){score=rank;best=list}
   }
  }
  if(!best)fail('I couldn’t find a different '+e.meal+' that fits those requests and your filters. Try another food or slot.')
  return best
 }
 function foodChange(old,e,message){
  const a=old.food,x={...a}
  if(e.daily||e.weekly){
   x.weekBudget=Math.round((e.daily||e.weekly)*100)*(e.weekly?1:7)
   x.budget=Math.floor(Math.round((e.daily||e.weekly)*100)/(e.weekly?7:1))
   if(!x.budget)fail('Try a budget of at least one cent a day.')
  }
  for(const k of ['basis','count','style','goal','people'])if(e[k]!=null)x[k]=e[k]
  if(e.diet&&e.diet!==PP.dietOf(a)){
   if(PP.dietOf(a)!=='any')fail('To change an existing diet, check it in Preferences first. I kept your current filters.')
   x.diet=e.diet;x.veg=x.diet==='vegetarian'
  }
  if(e.calories||e.protein){
   if(e.calories&&!explicit(e.calories,message)||e.protein&&!explicit(e.protein,message))fail('Please type the exact daily target you want in digits. I won’t guess your nutrition targets.')
   x.sampleGoals=false
   if(e.calories)x.cal=e.calories
   if(e.protein)x.protein=e.protein
  }
  if(e.exclude)x.avoid=[...new Set([...a.avoid,...e.exclude])]
  if(e.likes||e.skip){
   x.skips=[...new Set([...(a.skips||[]),...(e.skip||[])])]
   if(e.likes?.some(k=>x.skips.includes(k)))fail('That food is on your skip list. Check Preferences before adding it back.')
   x.likes=[...new Set([...a.likes,...(e.likes||[])])].filter(k=>!x.skips.includes(k))
  }
  const changed=!eq(a,x),target=e.meal||e.prefer||e.withFood||e.withoutFood||e.mealDiet
  if(!changed&&!target)return old
  if((old.week?.days.flat()||old.rows).some(([i])=>meals[i].custom))fail('This plan includes a custom dish. Edit meals in the planner to keep your custom items.')
  if(e.diet||e.skip||e.exclude){
   if(a.packageChoices&&Object.keys(a.packageChoices).length||a.ingredientChoices&&Object.keys(a.ingredientChoices).length)
    fail('Please edit these restrictions in Preferences to check your custom ingredients and packages.')
  }
  if((e.withFood||e.withoutFood||e.mealDiet)&&!e.meal)fail('Which meal should I change? Include the food and meal together, like “try tofu for lunch.”')
  const single=e.meal&&e.meal!=='day'
  const replan=changed||target&&!single
  const list=replan?plans(x):[old.rows]
  let rows=list[0]
  if(!rows)fail('There’s no full day that fits your current filters. Try fewer meals or a different cooking preference.')
  if(single)rows=swap(rows,x,e,old)
  else if(target){
   const before=totals(old.rows,a)
   rows=list.find(r=>!eq(r,old.rows)&&improves(before,totals(r,x),x,e.prefer)
     &&(!e.mealDiet||r.every(([i])=>PP.dietOK(meals[i],{diet:e.mealDiet})&&!meals[i].unchecked))
     &&(!e.withFood||e.withFood.every(k=>r.some(([i])=>PP.hasFood(meals[i],k))))
     &&(!e.withoutFood||r.every(([i])=>!meals[i].unchecked&&e.withoutFood.every(k=>!PP.hasFood(meals[i],k)))))
   if(!rows)fail('I couldn’t find a better match among the suggested plans. Try changing one meal at a time.')
  }
  if(rows.some(([i],j)=>!choices(slots(x)[j],x).includes(i)))fail('One meal didn’t pass your food preferences. Check them in the planner.')
  if(changed)x.custom=true
  return {...old,food:x,rows}
 }
 function trainChange(old,e){
  const a=old.train,t={...a,sets:{...a.sets},swaps:{...a.swaps}}
  const normalize=s=>s.toLowerCase().replace(/[^a-z0-9]/g,'')
  for(const k of ['place','kind','level','split'])if(e[k])t[k]=e[k]
  if(e.minutes!=null)t.mins=e.minutes
  if(e.gear){
   t.homeGear=e.gear.filter(k=>k!=='none').map(k=>gear[k]).sort((i,j)=>i-j)
   if(!e.place)t.place='Home'
  }
  if(e.session)t.phase=e.session==='next'?1-a.phase:Number(e.session==='second')
  else if(t.split!==a.split)t.phase=0
  if(['place','kind','level','homeGear'].some(k=>!eq(a[k],t[k])))t.swaps={}
  if(t.level!==a.level){t.sets={};t.effort=t.level==='Beginner'?'easy':'hard'}
  if(e.movement){
   const m=routine(t).find(m=>m.k&&normalize(m.name)===normalize(e.movement))
   if(!m)fail('Choose an exercise in the proposed session. Try using the exercise name on your workout card.')
   if(!e.sets||e.replacement){
    const options=eligible(m.k,t),next=options.findIndex(([name])=>name!==m.name&&(!e.replacement||normalize(name)===normalize(e.replacement)))
    if(next===-1)fail('I can’t make that swap with this equipment. '+(options.length>1?'Other options include '+options.filter(o=>o[0]!==m.name).map(o=>o[0]).join(', ')+'.':'Try another movement.'))
    t.swaps[m.k]=next
   }
   if(e.sets)t.sets[m.k]=e.sets
  }
  if(eq(t,a))return old
  const list=routine(t),sets={}
  for(const m of list.filter(m=>m.k))if((sets[m.group]=(sets[m.group]||0)+m.sets)>4)fail('That would put this muscle group over four sets. Choose fewer sets.')
  if(t.kind!=='Aerobic'&&!list.some(m=>m.k))fail('I couldn’t build that session with the available equipment. Try full body or update your equipment.')
  t.done=a.done.filter(i=>eq(list[i],routine(a)[i]))
  return {...old,train:t}
 }
 function propose(base,edits,message){
  const e=PaceRules.reconcile(edits,message)
  if(!e)fail('I couldn’t verify those settings. Try one change at a time.')
  if(!Object.keys(e).length)return null
  const next={...trainChange(PaceWeek.withPrices(base.food,()=>foodChange(base,e,message)),e)}
  if(base.week||e.period==='week'||e.weekly||e.sessions!=null||!eq(base.food,next.food)){
   const first=!base.week,regenerate=first||!eq(base.food,next.food)||e.period==='week'
   const x=next.food={...next.food,prices:{...next.food.prices}},t=next.train={...next.train}
   const n=e.sessions??(base.week?PaceWeek.frequency(base.week):3)
   const i=base.week?.index||0
   if(regenerate&&(base.week?.days.flat()||base.rows).some(([k])=>meals[k].custom))fail('Finish editing custom dishes in the planner before replacing the week.')
   const week=regenerate?PaceWeek.create(x,t,n,base.week?.start||PaceWeek.localDate(),i):JSON.parse(JSON.stringify(base.week))
   if(!week)fail('No complete week fits these filters. Try fewer meals per day.')
   if(!first){
    week.picked=base.week.picked;week.trip=base.week.trip
    if(e.sessions!=null||base.train.split!==t.split)week.phases=PaceWeek.schedule(n,0,t.split)
    else week.phases=base.week.phases.slice()
    if(e.session&&week.phases[i]!=null)week.phases[i]=t.phase
    week.checks=eq(base.train,t)&&e.sessions==null?{...base.week.checks}:{}
   }
   if(!regenerate||e.meal||e.withFood||e.withoutFood||e.prefer||e.mealDiet)week.days[i]=next.rows
   if(week.phases[i]!=null)t.phase=week.phases[i]
   t.done=week.checks[i]?.slice()||[]
   if(!PaceWeek.checkTraining(week,t))fail('That equipment doesn’t support both sessions. Try a different split.')
   next.rows=week.days[i];next.week=week
  }
  if(eq(next,base))fail('Those settings are already selected.')
  return next
 }
 // The model interprets language and answers questions. When an edit resolves,
 // describe the actual result so the chat and preview always use the same figures.
 function describe(base,next){
  const {food:x,rows,train:t}=next,lines=[]
  if(next.week){
   const w=next.week,cap=PaceWeek.budget(x)
   const z=PaceWeek.withPrices(x,()=>{
    const raw=totals(w.days.flat(),x,PP.extras)
    return PaceStores.display(raw,PaceStores.forWeek(raw,x,w.trip||null))
   })
   const cost=z.unpriced||z.missing?'a partial checkout of '+money(z.checkout):'an estimated checkout of '+money(z.checkout)
   const changes=rows.flatMap((r,j)=>!eq(base.rows[j],r)?[j]:[])
   const change=base.week&&changes.length===1&&eq(base.food,x)?'For '+slots(x)[changes[0]].toLowerCase()+' on day '+(w.index+1)+', I picked '+meals[rows[changes[0]][0]].n+'. ':''
   return change+'I planned '+w.days.flat().length+' meals and '+PaceWeek.frequency(w)+' workouts for seven days. With '+money(cap)+' for the week, that’s '+cost+'. '+(z.checkout>cap?'That’s '+money(z.checkout-cap)+' over budget. ':'')+'Review each day and the combined grocery list below.'
  }
  const foodChanged=!eq(base.food,x)||!eq(base.rows,rows)
  if(foodChanged){
   const before=totals(base.rows,base.food),after=totals(rows,x)
   const changes=rows.flatMap((r,i)=>!eq(base.rows[i],r)?[i]:[])
   if(rows.length===base.rows.length&&changes.length===1){
    const j=changes[0],name=after.rows[j].m.n
    const grams=after.facts[1]-before.facts[1]
    lines.push('How about '+name+' for '+slots(x)[j].toLowerCase()+'?')
    if(grams)lines.push('That gives you '+Math.abs(grams)+' g '+(grams>0?'more':'less')+' protein for the day.')
   }else{
    const type=x.basis==='cart'?'full checkout':'the food you eat'
    lines.push('Here’s a '+rows.length+'-meal day with a '+money(x.budget)+' budget for '+type+'.')
   }
   if(unpriced(after,x))lines.push('I’m missing some prices, so I can’t confirm the total.')
   else if(after.used>x.budget)lines.push('It’s still '+money(after.used-x.budget)+' over budget. Want to try a cheaper meal?')
   else if(base.food.basis===x.basis&&!unpriced(before,base.food)&&after.used<before.used)
    lines.push('That saves an estimated '+money(before.used-after.used)+'.')
   else lines.push('The estimate comes to '+money(after.used)+'.')
  }
  if(!eq(base.train,t)){
   const old=routine(base.train),list=routine(t)
   const changedMoves=list.filter((m,i)=>m.k&&!eq(old[i],m))
   if(changedMoves.length===1&&old.length===list.length&&t.mins===base.train.mins){
    const m=changedMoves[0]
    lines.push('For '+m.pattern.toLowerCase()+', try '+m.name+' ('+setName(m,t)+').')
   }else{
    const n=list.filter(m=>m.k).length
    lines.push('I’ve drafted '+routineName(t)+' '+(t.place==='Home'?'at home':'at the gym')+
     (n?' with '+n+' exercise'+(n===1?'':'s'):'')+(t.mins?' in a '+t.mins+'-minute session.':' with no time limit.'))
   }
   if(!foodChanged)lines.push('Your meals stay the same.')
  }
  return lines.join(' ')
 }
 // Render only local planner output as the authoritative preview.
 const button=(k,s,c='textbtn')=>'<button type="button" class="'+c+'" data-pace="'+k+'">'+s+'</button>'
 const changed=(s)=>({meals:!eq(s.food,p)||!eq(s.rows,plan)||!eq(s.week,PaceWeek.snapshot()),workout:!eq(s.train,training)})
 function preview(s){
  const delta=changed(s),x=s.food,t=s.train
  const pair=(k,v)=>'<div><dt>'+txt(k)+'</dt><dd>'+txt(v)+'</dd></div>'
  const diff=(k,b,a)=>b===a?'':pair(k,b+' → '+a)
  const warn=v=>'<p class="pace-warn">'+txt(v)+'</p>'
  const block=(name,body)=>'<h4>'+name+'</h4><dl>'+body+'</dl>'
  const basis=b=>b==='cart'?'Full checkout':'Portions eaten'
  let card=''
  if(s.week){
   card+=block('Seven-day plan',pair('Weekly budget',money(PaceWeek.budget(x))+' · '+money(Math.round(PaceWeek.budget(x)/7))+'/day average')+
    pair('Targets',x.cal+' kcal · '+x.protein+' g protein each day')+pair('Training',t.place+' · '+t.level+' · '+trainingTime(t)))
   card+=PaceWeek.overview(s.week,x,t)
   if(x.avoid.length||PP.extras.length||x.skips.length||PP.dietOf(x)!=='any')card+=warn('Check ingredients, labels, extras and cross-contact separately. These filters can’t verify allergy safety.')
   card+='<small>Prices can change. Changes to budget or preferences rebuild the week. Meal swaps affect the selected day. '+(saved&&!spot?.gps&&!PP.extras.length?'Meal saving is on.':'Meal changes stay in this tab.')+'</small>'
  }else if(delta.meals){
   const day=totals(s.rows,x),was=totals(plan,p)
   const cost=(d,z)=>money(d.used)+(unpriced(d,z)?' + unknown':'')
   const dish=(r,i)=>pair(slots(x)[i],r.m.n+(r.q===1?'':' × '+r.q)+' · '+Math.round(r.facts[1])+' g protein')
   card+=block('Meal plan',
    diff('Budget',money(p.budget)+'/day',money(x.budget)+'/day')+diff('Costs',basis(p.basis),basis(x.basis))+
    diff('Meals',p.count,x.count)+diff('Cooking',styles[p.style],styles[x.style])+diff('People',p.people,x.people)+
    diff('Diet',dietLabel(p),dietLabel(x))+diff('Goal',goals[p.goal],goals[x.goal])+
    diff('Calorie target',p.cal,x.cal)+diff('Protein target',p.protein+' g',x.protein+' g')+
    diff('Favor',foodLabel(p.likes),foodLabel(x.likes))+diff('Skip',foodLabel(p.skips||[]),foodLabel(x.skips||[]))+
    diff('Exclude',p.avoid.map(k=>excludes[k]).join(', ')||'None',x.avoid.map(k=>excludes[k]).join(', ')||'None')+
    day.rows.map(dish).join('')+pair(basis(x.basis),cost({...was,used:x.basis==='cart'?was.checkout:was.portion},x)+' → '+cost(day,x))+
    pair('Daily total',day.facts[0]+' kcal · '+day.facts[1]+' g protein'))
   if(day.used>x.budget)card+=warn(money(day.used-x.budget)+' over your budget. You can ask for a different option.')
   if(x.basis==='portion'&&x.checkoutCap&&day.checkout>x.checkoutCap)card+=warn('Your checkout exceeds the separate limit.')
   if(unpriced(day,x))card+=warn('Some prices are missing. The total is incomplete.')
   if(x.skipRecipes)card+=warn('Recipe items are currently excluded from checkout.')
   if(x.likes.some(k=>!day.rows.some(r=>PP.hasFood(r.m,k))))card+=warn('Some preferred foods aren’t in this combination.')
   if(x.avoid.length||PP.extras.length||x.skips.length||PP.dietOf(x)!=='any')card+=warn('Check ingredients, labels, extras and cross-contact separately. These filters can’t verify allergy safety.')
   card+='<small>Estimated prices and nutrition. '+(saved&&!spot?.gps&&!PP.extras.length?'Meal saving is on.':'Meal changes stay in this tab.')+'</small>'
  }
  if(delta.workout&&!s.week){
   card+=block('Workout',diff('Where',training.place,t.place)+diff('Level',training.level,t.level)+diff('Type',training.kind,t.kind)+
    diff('Time',trainingTime(training),trainingTime(t))+diff('Equipment',equipment(training),equipment(t))+
    diff('Split',splits[training.split],splits[t.split])+pair('Session',routineName(t))+
    routine(t).map(m=>pair(m.name,setName(m,t))).join(''))
   if(t.done.length<training.done.length)card+=warn('Checkmarks for changed blocks will reset. Logged sets stay in your history.')
   if(Object.keys(training.swaps).length>Object.keys(t.swaps).length||Object.keys(training.sets).length>Object.keys(t.sets).length)card+=warn('Some exercise variations or set counts return to defaults.')
   card+='<small>'+(Journal.active()?'Workout saving is on.':'Workout changes stay in this tab.')+'</small>'
  }
  return '<section class="pace-review" aria-label="Proposed changes"><span class="eyebrow">Preview · Scroll to apply ↓</span>'+card+
   '<div class="pace-buttons">'+button('apply','Apply changes','btn dark')+button('dismiss','Discard','btn')+'</div><small>Ask for another adjustment below, or apply this version.</small></section>'
 }
 function stop(){
  chat?.controller?.abort()
  if(chat)chat=null
 }
 async function query({message,current,recent=[],signal,setup=false}){
  const res=await fetch(location.hostname==='modgass.github.io'?api:'/api/pace',{
   method:'POST',headers:{'Content-Type':'application/json'},credentials:'omit',redirect:'error',cache:'no-store',referrerPolicy:'no-referrer',
   body:JSON.stringify({message,current,recent,...(setup?{setup:true}:{})}),signal
  })
  const body=await res.json().catch(()=>({}))
  return {res,body}
 }
 function open(only=false){
  if(!available()){PaceCoach.open(only);return}
  stop()
  chat={only,draft:null,undo:null,stamp:stamp(),recent:[],examples:only?[
   'I only have 25 minutes and a pair of dumbbells. Can I train at home?',
   'Give me a beginner upper body session.',
   'What’s the difference between these workout splits?'
  ]:[
   'Swap lunch for something with more protein.',
   'Plan my week with $100 per week, home meals and 3 workouts.',
   PaceWeek.active()?'How much could I save by splitting my groceries across stores?':'Make dinner cheaper and give me a 30-minute home workout.'
  ]}
  modal('Pace AI',`<div id="pace-chat">
   <div class="pace-top"><span>${ic('spark',17)} Meals &amp; workouts</span>${button('guide','Use guided chat')}</div>
   <div id="pace-thread" tabindex="0" aria-label="Conversation" role="log" aria-live="polite">
    <div id="pace-intro">
     <div class="guide-mark" aria-hidden="true">${ic(only?'Workouts':'Meals',27)}</div>
     <h3>${only?'How do you want to train?':'What would you like to change?'}</h3>
     <p>Ask about your plan or try a change. You’ll see a preview before anything is applied.</p>
     ${only?'':button('setup',ic('spark',16)+' Build my plan step by step','btn coach-cta setup-reopen')}
     <div class="pace-examples">${chat.examples.map((s,i)=>button('hint:'+i,txt(s),'coach-option')).join('')}</div>
    </div>
    <div id="pace-messages"></div>
    <div id="pace-result"></div>
   </div>
   <form id="pace-send">
    <p id="pace-state" role="status"></p>
    <details id="pace-sharing"><summary>What goes to Cloudflare Workers AI?</summary>
     <p>Sending shares your message, up to two recent exchanges and the summary below. Leave out personal and medical details. Closing clears this chat. AI can make mistakes. Check any changes.</p>
     <pre></pre></details>
    <div class="compose"><textarea id="pace-input" maxlength="600" rows="2" autocomplete="off" aria-label="Message Pace AI" placeholder="Ask Pace about your plan…" required></textarea><button type="submit">Send to AI ${ic('next',16)}</button></div>
    <small id="pace-disclose">Send shares your message, recent chat and plan summary with Cloudflare. Free daily limits apply.</small>
   </form>
  </div>`)
  refresh()
 }
 function bubble(role,body){
  const log=$('#pace-messages'),el=document.createElement('div')
  el.className='pace-message '+role
  const name=document.createElement('b')
  name.textContent=role==='mine'?'You':role==='bot'?'Pace AI':'Planner'
  el.append(name,document.createTextNode(body))
  log.append(el)
  while(log.children.length>24)log.firstElementChild.remove()
 }
 function refresh(){
  const s=chat.draft||snapshot()
  $('#pace-sharing pre').textContent=context(s)
  const u=chat.undo
  $('#pace-result').innerHTML=chat.draft?preview(s):u?'<div class="pace-buttons">'+
   (u.meals?button('meals','View meals','btn dark'):'')+(u.workout?button('workout','View workout','btn dark'):'')+
   button('undo','Undo last change','btn')+'</div>':''
 }
 function scrollToTurn(){
  const box=$('#pace-thread')
  if(!box)return
  const last=$('#pace-messages .mine:last-of-type')||Array.from(box.querySelectorAll('.mine')).at(-1)
  box.scrollTop=last?last.getBoundingClientRect().top-box.getBoundingClientRect().top+box.scrollTop-12:box.scrollHeight
 }
 function status(line){$('#pace-state').textContent=line}
 function checkState(){
  if(chat.stamp===stamp())return true
  chat.draft=chat.undo=null;chat.recent=[];chat.stamp=stamp()
  status('Your plan changed outside this chat. Ask again to get an up-to-date preview.')
  refresh()
  return false
 }
 async function send(){
  const c=chat,input=$('#pace-input'),message=input.value.trim()
  if(!c||c.controller||input.disabled||!message||!checkState())return
  if(/\b(allerg\w*|anaphyla\w*|intoleran\w*|celiac|coeliac)\b/i.test(message)){
   status('For allergies, use Ingredients to skip in Preferences. Verify labels and cross-contact with the provider. This message stayed here.')
   return
  }
  if(/[\w.+-]+@[\w.-]+\.[a-z]{2,}|\b\d{1,5}\s+[a-z ]{2,35}\s(street|avenue|boulevard|drive|road|lane)\b/i.test(message)){
   status('Remove contact details or street addresses before sending. Use Nearby for location.')
   return
  }
  if(PaceStores.asks(message)){
   if(PaceDrive.asks(message)&&!c.draft){
    status('Checking area fuel and route information…')
    input.disabled=true
    try{await PaceDrive.chatRoute()}finally{input.disabled=false}
    if(chat!==c||!input.isConnected||!checkState())return
   }
   const answer=PaceStores.answer(c.draft||snapshot(),message)
   $('#pace-intro')?.remove()
   bubble('mine',message);bubble('bot',answer.reply);input.value=''
   if(answer.action)$('#pace-messages').lastElementChild.insertAdjacentHTML('beforeend','<div class="sp-chat">'+answer.action+'</div>')
   status('Prices and driving estimates compared on this device.')
   scrollToTurn()
   return
  }
  if(PaceRules.costQuestion(message)){
   const {food,rows,week}=c.draft||snapshot(),day=PaceWeek.withPrices(food,()=>{
    if(!week)return totals(rows,food)
    const raw=totals(week.days.flat(),food,PP.extras)
    return PaceStores.display(raw,PaceStores.forWeek(raw,food,week.trip||null))
   })
   const portion=day.portionMissing?'partially priced':money(day.portion)
   const checkout=day.missing||day.unpriced?'partially priced':money(day.checkout)
   const reply='Food eaten counts the portion you use. A quarter of a $4 bag counts as $1. Full checkout counts the whole $4 when you buy it. Both include orders, fees and extras.\n\n'+
    (c.draft?'Preview':'Current plan')+(week?' estimates for seven days':' estimates for today')+'\nFood eaten · '+portion+'\nFull checkout · '+checkout+'\n'+
    (week?'Weekly budget · '+money(PaceWeek.budget(food))+' · shared packages counted once.':'Your '+money(food.budget)+' daily budget covers '+(food.basis==='cart'?'checkout.':'food eaten.'))+(food.skipRecipes?' Recipe groceries are excluded from checkout.':'')
   $('#pace-intro')?.remove()
   bubble('mine',message);bubble('local',reply);input.value=''
   status('Answered on this device.')
   c.recent=[...c.recent,[message.slice(0,300),reply.slice(0,300)]].slice(-2)
   scrollToTurn()
   return
  }
  const ctrl=c.controller=new AbortController(),submit=$('#pace-send [type=submit]')
  const timer=setTimeout(()=>ctrl.abort(),26000)
  const state=c.draft||snapshot()
  $('#pace-intro')?.remove()
  $('#pace-sharing').open=false
  input.value='';input.readOnly=true;submit.disabled=true
  bubble('mine',message)
  $('#pace-result').replaceChildren()
  scrollToTurn();status('Pace is checking your plan…')
  try{
   const {res,body}=await query({message,current:context(state),recent:c.recent,signal:ctrl.signal})
   if(c!==chat||!dialog.open||!input.isConnected)return
   if(!res.ok||typeof body.reply!=='string'||!body.reply.trim()||body.reply.length>560||!body.edits){
    const reason=res.status===429?'Pace has reached a free usage or request limit.':res.status===502?'I couldn’t read the AI’s response.':'Pace AI is temporarily unavailable.'
    throw new Error(reason)
   }
   if(!checkState())return
   status('')
   let answer=body.reply
   try{
    const next=propose(state,body.edits,message)
    if(next){
     const delta=changed(next)
     c.draft=delta.meals||delta.workout?next:null
     answer=c.draft?describe(state,next):'That brings you back to your original plan. There’s nothing left to apply.'
    }
    bubble('bot',answer)
   }catch(err){
    answer=err.name==='Error'?err.message:'I couldn’t validate this change. Please try another request.'
    bubble('local',answer+(c.draft?' Your earlier preview is still here.':' No changes were made.'))
   }
   c.recent=[...c.recent,[message.slice(0,300),answer.slice(0,300)]].slice(-2)
  }catch(err){
   if(c!==chat||!dialog.open||!input.isConnected)return
   const label=err.name==='Error'?err.message:'I couldn’t reach Pace AI.'
   bubble('local',label+' Try again or use guided chat on this device.'+(c.draft?' Your earlier preview is unchanged.':''))
   input.value=message
   status('Your plan hasn’t changed.')
  }finally{
   clearTimeout(timer)
   if(c===chat&&dialog.open&&input.isConnected){
    c.controller=null
    input.readOnly=submit.disabled=false
    refresh();scrollToTurn()
    if(!matchMedia('(pointer: coarse)').matches)input.focus({preventScroll:true})
   }
  }
 }
 function commit(s,flags){
  if(flags.workout)training=s.train
  if(flags.meals){
   const pricesChanged=p.groceryStore!==s.food.groceryStore||p.groceryMode!==s.food.groceryMode||!!p.weekAuto!==!!s.food.weekAuto
   p=s.food;plan=s.rows;PaceWeek.install(s.week)
   if(pricesChanged){setShoppingSource();syncPurchases()}
   persist()
  }
  if(flags.workout||flags.meals&&s.week)Journal.persist()
  render()
  chat.stamp=stamp()
  chat.draft=null
 }
 document.addEventListener('click',event=>{
  const b=event.target.closest('[data-pace]')
  if(!b)return
  const [action,idx]=b.dataset.pace.split(':')
  if(action==='open'||action==='open-workout'){open(action==='open-workout');return}
  if(!chat||!$('#pace-chat'))return
  if(action==='setup'){stop();PaceSetup.open();return}
  if(action==='guide'){const only=chat.only;stop();PaceCoach.open(only);return}
  if(action==='meals'||action==='workout'){go(action==='meals'?'Meals':'Workouts');return}
  if(chat.controller)return
  if(action==='hint'){
   const input=$('#pace-input');input.value=chat.examples[Number(idx)];input.focus();return
  }
  if(!checkState())return
  status('')
  if(action==='apply'&&chat.draft){
   const flags=changed(chat.draft)
   chat.undo={...flags,before:snapshot()}
   commit(chat.draft,flags)
   bubble('local',flags.meals&&flags.workout?'Meals and workout updated.':flags.meals?'Meal plan updated.':'Workout updated.')
  }else if(action==='undo'&&chat.undo){
   commit(chat.undo.before,chat.undo)
   chat.undo=null;chat.recent=[]
   bubble('local','Restored your previous plan.')
  }else if(action==='dismiss'){
   chat.draft=null;chat.recent=[]
   bubble('local','Preview discarded. Your plan is unchanged.')
  }else return
  refresh()
  $('#pace-thread').scrollTop=$('#pace-thread').scrollHeight
  $('#pace-input').focus({preventScroll:true})
 })
 document.addEventListener('submit',e=>{if(e.target.id==='pace-send'){e.preventDefault();send()}})
 document.addEventListener('keydown',e=>{
  if(e.target.id==='pace-input'&&e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();send()}
 })
 document.addEventListener('DOMContentLoaded',()=>{
  dialog.addEventListener('close',()=>{if(!dialog.open)stop()})
  new MutationObserver(()=>{if(chat&&!$('#pace-chat'))stop()}).observe(dialog,{childList:true})
 })
 return {available,open,query}
})()
