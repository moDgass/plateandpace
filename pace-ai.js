'use strict'
// The model can describe intent only. Prices, portions, equipment and actual
// changes are resolved against the current browser state here.
const PaceAI=(()=>{
 const api='https://plateandpace.pages.dev/api/pace'
 const available=()=>['https://plateandpace.pages.dev','https://modgass.github.io'].includes(location.origin)||['localhost','127.0.0.1'].includes(location.hostname)
 const gear={dumbbells:4,bench:11,bar:19,bands:20}
 const styles={home:'Cook at home',mix:'One meal out',out:'Two meals out'}
 const goals={maintain:'Maintain weight',muscle:'Build muscle',gain:'Gain weight & muscle',recomp:'Lose fat & build muscle',lose:'Lose weight'}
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
 let chat,deviceOnly=false
 function context(s){
  const {food:x,rows,train:t}=s,day=totals(rows,x,PaceWeek.extras(s.week?.index??0))
  const item=(r,i)=>slots(x)[i]+' '+(r.m.custom?'custom meal':r.m.n.slice(0,55))+' ('+Math.round(r.facts[0])+' kcal, '+Math.round(r.facts[1])+'g protein)'
  return [chat.draft?'Draft for review':'Current plan',chat.only?'Focus on training':'Meals and training',
   s.week?'Seven days, '+money(PaceWeek.budget(x))+' weekly budget, '+PaceWeek.frequency(s.week)+' workouts, selected day '+(s.week.index+1):'',
   'Daily '+money(x.budget)+' for '+(x.basis==='cart'?'full checkout':'portions eaten')+', '+styles[x.style]+', '+x.people+' at home, '+dietLabel(x),
   goals[x.goal]+', '+(x.custom&&!x.sampleGoals?'targets ':'sample targets ')+x.cal+' kcal and '+x.protein+'g protein',
   x.cookLimit?'Home recipes limited to '+x.cookLimit+' minutes':'',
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
  const baseRows=rows.map((r,i)=>i===j?original:r),base=totals(baseRows,x,PaceWeek.extras(old.week?.index??0))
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
    const list=rows.map((r,k)=>j===k?[i,q]:r),day=totals(list,x,PaceWeek.extras(old.week?.index??0))
    const overall=old.week?priceWeek(list):day
    if(e.prefer==='cheaper'&&old.week){
     if(overall.storeFallback||prior.storeFallback||overall.unpriced||overall.missing||prior.unpriced||prior.missing||overall.checkout>=prior.checkout)continue
    }else if(!improves(base,day,x,e.prefer))continue
    const cost=old.week?overall.checkout:day.used
    const [cal,pr]=day.facts
    const [current,swap]=[base.rows[j],day.rows[j]]
    const distance=swap.facts.reduce((s,v,k)=>s+Math.abs(v-current.facts[k])/Math.max([250,20,24,10][k],current.facts[k])*[.48,.4,.12,.12][k],0)
    const compare=distance+.25*Math.abs(swap.cost-current.cost)/Math.max(250,current.cost)
    const rank=(e.prefer ? .065 : .52)*compare+(unpriced(day,x)?18:0)+(cost>limit?10+3*(cost-limit)/limit:0)+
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
    t.swaps[swapKey(m.k,t)]=next
   }
   if(e.sets)t.sets[m.k]=e.sets
  }
  if(eq(t,a))return old
  const list=routine(t),sets={}
  for(const m of list.filter(m=>m.k))if((sets[m.group]=(sets[m.group]||0)+m.sets)>4)fail('That would put this muscle group over four sets. Choose fewer sets.')
  if(t.kind!=='Aerobic'&&!list.some(m=>m.k))fail(gymStrength(t)?'Select your gym and confirm its machines in Workouts → Find a gym, then try this split again.':'I couldn’t build that session with the available equipment. Try full body or update your equipment.')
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
   if(week.phases[i]!=null)Object.assign(t,PaceWeek.session(week,t,i))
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
   const previous=PaceWeek.snapshot()
   if(previous&&previous.start===s.week.start){
    const changes=[]
    s.week.days.forEach((day,i)=>{
     const when=PaceWeek.date(s.week,i)
     if(s.week.phases[i]!==previous.phases[i])changes.push(pair(when,PaceWeek.label(previous,training,i)+' → '+PaceWeek.label(s.week,t,i)))
     day.forEach(([k,q],j)=>{
      const old=previous.days[i][j]
      if(old&&!eq(old,[k,q]))changes.push(pair(when+' · '+slots(x)[j],meals[old[0]].n+' × '+old[1]+' → '+meals[k].n+' × '+q))
     })
    })
    if(changes.length&&changes.length<=4&&p.count===x.count)card+=block('What changes',changes.join(''))
   }
   const compact=card&&eq(x,p)
   if(compact){
    const after=PaceWeek.withPrices(x,()=>PaceWeek.calculate(s.week,x))
    const prior=PaceWeek.calculate(previous,p)
    const cost=a=>money(a.total.checkout)+(a.unpriced?'+':'')
    card+='<div class="pace-delta"><b>Weekly checkout</b><strong>'+cost(prior)+' → '+cost(after)+'</strong></div>'+
     (after.unpriced||prior.unpriced?'':('<small>'+money(after.cap)+' budget · '+txt(after.note)+'</small>'))
    if(after.unpriced||prior.unpriced)card+=warn('A price is missing. These estimates are incomplete.')
    card+='<details class="pace-expand"><summary>Review the full week</summary>'+PaceWeek.overview(s.week,x,t)+'</details>'
   }else{
    card+=block('Seven-day plan',pair('Weekly budget',money(PaceWeek.budget(x))+' · '+money(Math.round(PaceWeek.budget(x)/7))+'/day average')+
     pair('Targets',x.cal+' kcal · '+x.protein+' g protein each day')+pair('Training',t.place+' · '+t.level+' · '+trainingTime(t)))
    card+=PaceWeek.overview(s.week,x,t)
   }
   if(x.avoid.length||PP.extras.length||x.skips.length||PP.dietOf(x)!=='any')card+=warn('Check ingredients, labels, extras and cross-contact separately. These filters can’t verify allergy safety.')
   card+='<small>Prices can change. Changes to budget or preferences rebuild the week. Meal swaps affect the selected day. '+(cloudPlan()?'Meal changes sync with your account.':saved&&!spot?.gps&&!PP.extras.length?'Meal saving is on.':'Meal changes stay in this tab.')+'</small>'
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
   card+='<small>Estimated prices and nutrition. '+(cloudPlan()?'Meal changes sync with your account.':saved&&!spot?.gps&&!PP.extras.length?'Meal saving is on.':'Meal changes stay in this tab.')+'</small>'
  }
  if(delta.workout&&!s.week){
   card+=block('Workout',diff('Where',training.place,t.place)+diff('Level',training.level,t.level)+diff('Type',training.kind,t.kind)+
    diff('Time',trainingTime(training),trainingTime(t))+diff('Equipment',equipment(training),equipment(t))+
    diff('Split',splits[training.split],splits[t.split])+pair('Session',routineName(t))+
    routine(t).map(m=>pair(m.name,setName(m,t))).join(''))
   if(t.done.length<training.done.length)card+=warn('Checkmarks for changed blocks will reset. Logged sets stay in your history.')
   if(Object.keys(training.swaps).length>Object.keys(t.swaps).length||Object.keys(training.sets).length>Object.keys(t.sets).length)card+=warn('Some exercise variations or set counts return to defaults.')
   card+='<small>'+(cloudPlan()?'Workout changes sync with your account.':Journal.active()?'Workout saving is on.':'Workout changes stay in this tab.')+'</small>'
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
 // Answer plan lookups and a small set of unambiguous edits without an
 // inference call. These turns never enter the model's conversation history.
 function quickOptions(only){
  const items=only?[
   ['Session','What is my workout?'],['Schedule','Show my training schedule'],['Next workout','When is my next workout?']
  ]:[
   ['My meals','Show my meals'],['Protein left','How much protein do I have left?'],
   ['Budget left','How much is left in my budget?'],['Workout','What is my workout?']
  ]
  if(PaceWeek.active())items.push(['Week totals','Show my weekly nutrition'])
  return items
 }
 function dateRefs(text,w){
  const found=text.match(/\b(?:mon(?:day)?|tue(?:s|sday)?|wed(?:nesday)?|thu(?:rs|rsday)?|fri(?:day)?|sat(?:urday)?|sun(?:day)?|today|tonight|tomorrow|yesterday|day [1-7])\b/g)||[]
  return found.map(word=>{
   if(!w)return ['today','tonight'].includes(word)?0:-1
   if(word.startsWith('day '))return +word.slice(-1)-1
   if(['today','tonight','tomorrow','yesterday'].includes(word)){
    const delta=word==='tomorrow'?1:word==='yesterday'?-1:0
    const ref=new Date(PaceWeek.localDate()+'T12:00:00Z')
    ref.setUTCDate(ref.getUTCDate()+delta)
    return w.days.findIndex((_,i)=>PaceWeek.dayKey(i,w)===ref.toISOString().slice(0,10))
   }
   return w.days.findIndex((_,i)=>PaceWeek.date(w,i,{weekday:'short'}).toLowerCase()===word.slice(0,3))
  })
 }
 const targetDiff=(n,goal,unit)=>n===goal?'at target':Math.abs(goal-n)+unit+(n>goal?' above target':' to target')
 // Only route explicit, fully understood requests locally. Leave the
 // entire message for the language model if even one clause is unclear.
 function directChanges(text){
  const parts=text.replace(/(\d),(?=\d{3}\b)/g,'$1').replace(/[.!]+$/,'').split(/(?:,\s*(?:and\s+)?|\s+and\s+)/)
  const edits={}
  for(let part of parts){
   part=part.trim().replace(/^please\s+/,'').replace(/^(?:set|change|update|make|switch|limit|shorten|give me|schedule)\s+/,'').replace(/^(?:my|the)\s+/,'')
   let m,key,value
   if((m=part.match(/^(weekly|daily) (?:food |grocery )?budget (?:to |of |is |at )?\$?(\d+(?:\.\d{1,2})?)(?: dollars)?$/))){
    key=m[1];value=Number(m[2])
   }else if((m=part.match(/^(?:(?:food |grocery )?budget (?:to |of |is |at )?|i can spend |i have |plan my week (?:for |with )?)?\$(\d+(?:\.\d{1,2})?)\s*(?:(?:a |per |each |\/\s*)?(day|week)|for (?:my |the )?week)$/))){
    key=m[2]==='day'?'daily':'weekly';value=Number(m[1])
   }else if((m=part.match(/^(?:daily )?(protein|calorie|calories) (?:goal |target )?(?:to |of |is |at )?(\d{1,5})(?:\s*(g|grams?|kcal|calories?))?$/))){
    key=m[1]==='protein'?'protein':'calories';value=Number(m[2])
    if(m[3]&&m[3].startsWith('g')!==(key==='protein'))return null
   }else if((m=part.match(/^(?:workouts?|sessions?|training)(?: time| length)? (?:to |of |for )?(\d{1,3})\s*(?:min|mins|minutes?)$/))||
           (m=part.match(/^(\d{1,3})[ -]?(?:min|mins|minutes?) (?:workouts?|sessions?)$/))){
    key='minutes';value=Number(m[1])
   }else if(/^(?:no (?:workout )?time limit|unlimited workout time)$/.test(part)){
    key='minutes';value=0
   }else if((m=part.match(/^(\d+) (?:workouts?|sessions?|training days?)(?: (?:per |a |each )?week)?$/))){
    key='sessions';value=Number(m[1])
   }else if((m=part.match(/^(\d+) meals? (?:per |a |each )?day$/))){
    key='count';value=Number(m[1])
   }else if((m=part.match(/^(beginner|intermediate|advanced) (?:workouts?|training)$/))){
    key='level';value=m[1][0].toUpperCase()+m[1].slice(1)
   }else if(['home meals','cook at home','meals at home','home meals only'].includes(part)){
    key='style';value='home'
   }else if(['meals only','no workouts'].includes(part)){
    key='sessions';value=0
   }else return null
   if(Object.hasOwn(edits,key)||key==='daily'&&edits.weekly!=null||key==='weekly'&&edits.daily!=null)
    fail('Give me just one value for each setting so I can preview the right change.')
   edits[key]=value
  }
  return edits
 }
 function localAnswer(message,s){
  const q=message.trim().toLowerCase().replaceAll('’',"'")
  const edits=directChanges(q)
  if(edits){
   const next=propose(s,edits,message)
   if(!next)return 'I couldn’t verify that change. Check the values and try again.'
   return {next,reply:describe(s,next)}
  }
  const {food:x,week:w,train:t}=s,days=dateRefs(q,w),index=days[0]??w?.index??0
  const title=i=>w?PaceWeek.date(w,i):'Today'
  const session=i=>w?PaceWeek.session(w,t,i):t
  const line=i=>title(i)+' · '+(session(i)?routineName(session(i)):'Rest day')
  const at=i=>totals(w?w.days[i]:s.rows,x,PaceWeek.extras(i))
  const label=chat.draft?'Preview · ':''
  const slot=q.match(/\b(breakfast|lunch|dinner|snack)\b/)?.[0]
  const change=/\b(?:change|switch|swap|make|replace|different|cheaper|lighter|higher[ -]protein|more protein)\b/.test(q)
  if(days.includes(-1))return 'That date is outside this plan. '+(w?'Choose a day between '+title(0)+' and '+title(6)+'.':'Create a week first to use other dates.')
  if(days.length===2&&!/\b(?:not|never|don't|instead|and|also|unless|if|or|cancel)\b/.test(q)&&/\b(?:move|shift|reschedule|switch)\b/.test(q)&&/\b(?:workout|training|session)\b/.test(q)){
   if(!w)return 'Create a weekly plan first to move workouts.'
   const [a,b]=days
   if(a===b||!session(a)||session(b))return 'Choose a workout day first and an open rest day second. For example, “Move my Monday workout to Tuesday.”'
   if(w.checks[a]?.length||w.checks[b]?.length)return 'That session already has progress. I left your schedule and checkmarks in place.'
   const week=structuredClone(w)
   week.phases[b]=week.phases[a];week.phases[a]=null
   const train={...t,phase:week.phases[week.index]??t.phase,done:week.checks[week.index]?.slice()||[]}
   return {next:{...s,week,train},reply:'Move '+routineName(session(a))+' from '+title(a)+' to '+title(b)+'? Your meals and the rest of the schedule stay in place.'}
  }
  if(days.length>1)return 'Please ask about one day at a time. I can also move a workout from one day to another.'
  if(/\b(?:explain|compare|difference|versus|instead of|what if|why|advice|recommend|healthy|safe|allergic|medical)\b/.test(q))return
  if(slot&&/\b(?:recipe|ingredients|how (?:can|do) i (?:make|cook|prepare)|cooking instructions)\b/.test(q)&&!/\b(?:swap|change|instead|replace|without|substitute|switch)\b/.test(q)){
   const j=slots(x).findIndex(n=>n.toLowerCase()===slot),row=at(index).rows[j]
   if(!row)return 'There’s no '+slot+' slot on '+title(index)+'.'
   if(!row.m.items||row.m.brand)return 'That’s a restaurant order. Open the meal for the available restaurant details and confirm ingredients with the restaurant.'
   const parts=Object.entries(row.items).map(([k,n])=>goods[k][0]+' · '+amount(k,n))
   return label+title(index)+' · '+row.m.n+' · about '+row.m.mins+' min\nFor '+x.people+' at home · '+portion(row.q)+' per person\n'+parts.join('\n')+'\n\n'+recipeDirections(row)+'\nOpen the dish for substitutions and the step-by-step cooking view.'
  }
  if(slot&&change){
   // Unknown ingredients, restrictions and compound requests go through
   // the regular validator. Never apply just part of a multi-part request.
   const rest=q.replace(/\b(?:please|could|can|you|my|the|a|an|i|want|give|me|for|on|to|at|with|of|something|option|one|it|instead|swap|replace|switch|change|make|different|cheaper|less expensive|lighter|more protein|higher[ -]protein|high[ -]protein|breakfast|lunch|dinner|snack|day [1-7]|monday|tuesday|wednesday|thursday|friday|saturday|sunday|tonight|today|tomorrow|yesterday)\b/g,'').replace(/['’]s\b|[.,?!\s]/g,'')
   const modes=[[/more protein|high(?:er)?[ -]protein/,'protein'],[/cheaper|less expensive/,'cheaper'],[/lighter/,'lighter']].filter(([rx])=>rx.test(q))
   if(rest||modes.length>1||q.match(/\b(?:breakfast|lunch|dinner|snack)\b/g).length!==1){
    if(days.length&&index!==w?.index)return 'Select '+title(index)+' in the calendar first for that combination of changes. I left your plan as it was.'
    return
   }
   const e={meal:slot,prefer:modes[0]?.[1]||'different'}
   const base=w?{...s,week:{...w,index},rows:w.days[index]}:s
   if(base.rows.some(([i])=>meals[i].custom))return 'Swap custom meals from the meal list to keep the rest of your choices intact.'
   const next=propose(base,e,message)
   if(!w)return {next,reply:describe(base,next)}
   const j=slots(x).findIndex(v=>v.toLowerCase()===slot)
   const before=at(index),after=totals(next.rows,next.food,PaceWeek.extras(index))
   return {next,reply:title(index)+' · '+slot+'\n'+before.rows[j].m.n+' → '+after.rows[j].m.n+'\nDay total · '+before.facts[0]+' → '+after.facts[0]+' kcal, '+before.facts[1]+' → '+after.facts[1]+' g protein. Review the costs below.'}
  }
  if(/\b(?:add|edit|make|move|shift|lower|raise|skip|increase|reduce|change|set|create|build|start|cancel|delete|remove|instead|replace|switch|swap|want|need a|only|should|could|would|without|avoid|recommend|new|better|why|best|different|how to|how do|how can)\b|[$]|\b\d+\s*(?:cal|kcal|g|grams?|minutes?|mins?|workouts?)/.test(q)){
   if(days.length&&index!==w?.index)return 'For that change, open '+title(index)+' in your plan and ask again. No changes were made.'
   return
  }
  if(/\b(?:budget|money|spend|spent|spending)\b/.test(q)&&/\b(?:left|remain\w*|over|under|much|balance|within)\b/.test(q)){
   const total=w?totals(w.days.flat(),x,PP.extras):at(0)
   const z=w?PaceStores.display(total,PaceStores.forWeek(total,x,w.trip||null)):total
   const cap=w?PaceWeek.budget(x):x.budget,cart=w||x.basis==='cart',value=cart?z.checkout:z.portion
   const unknown=cart?z.unpriced||z.missing||x.skipRecipes:z.portionMissing
   return label+(w?'Weekly checkout':cart?'Daily checkout':'Daily portions')+' · '+money(value)+(unknown?'+':'')+' of '+money(cap)+'. '+(unknown?'The estimate is incomplete, so I can’t confirm a balance.':money(Math.abs(cap-value))+(cap>=value?' left':' over budget')+' based on the plan. This is an estimate, not a record of purchases.')+(w&&x.basis==='portion'?'\nThe portions in your plan cost '+money(z.portion)+(z.portionMissing?'+':'')+'.':'')
  }
  if(/\b(?:training|workouts?|exercises?|train|lifting|rest day|routine|session|gym)\b/.test(q)&&/\b(?:next|when|which|show|what|my|do i|am i|list|schedule)\b/.test(q)){
   if(w&&/\bnext\b/.test(q)){
    const n=w.phases.findIndex((v,i)=>v!=null&&i>index)
    return label+(n<0?'There’s no later workout in this plan after '+title(index)+'.':'After '+title(index)+', your next session is '+line(n)+' · '+trainingTime(session(n))+'.')
   }
   if(w&&/\b(?:week|weekly|schedule|days|when)\b/.test(q))return label+'Training schedule\n'+w.days.map((_,i)=>line(i)).join('\n')
   const workout=session(index)
   return label+line(index)+(workout?'\n'+workout.place+' · '+trainingTime(workout)+'\n'+routine(workout).map(m=>m.name+' · '+setName(m,workout)).join('\n'):'\nThere’s no session scheduled for this day.')
  }
  if(!/\b(?:calories|kcal|protein|carbs|macros|fat|nutrition|eaten|ate|meals?|breakfast|lunch|dinner|snack|eating|food|menu|progress)\b/.test(q)||!/\b(?:show|list|what|which|how|am i|have i|my|today|tomorrow|left|progress|totals?|menu|protein|macros)\b/.test(q))return
  if(/\b(?:weekly|week|average)\b/.test(q)){
   if(!w)return 'Build a week to see your seven-day nutrition totals.'
   const facts=w.days.map((_,i)=>at(i).facts)
   const avg=j=>Math.round(facts.reduce((sum,f)=>sum+f[j],0)/7)
   const low=facts.flatMap((f,i)=>f[1]<x.protein?[title(i)]:[])
   return label+'Planned daily average · '+avg(0)+' kcal, '+avg(1)+' g protein, '+avg(2)+' g carbs and '+avg(3)+' g fat.\n'+(7-low.length)+' of 7 days meet your '+x.protein+' g protein target.'+(low.length?' Below target on '+low.join(', ')+'.':'')
  }
  if(/\b(?:ate|eaten|logged|left|remain\w*|so far|progress|still need|how much more)\b/.test(q)){
   if(chat.draft)return 'Apply or discard the preview first to check your logged meals against the current targets.'
   const {facts:[c,g],count,total}=MealProgress.stats(index)
   return title(index)+' · '+count+' of '+total+' logged\n'+g+' g protein · '+targetDiff(g,x.protein,' g')+'\n'+c+' kcal · '+targetDiff(c,x.cal,' kcal')+'\nOnly meals and snacks marked as eaten count here.'
  }
  const day=at(index),[c,g,carbs,fat]=day.facts
  const detail=day.rows.flatMap((row,i)=>{
   const name=slots(x)[i]
   return slot&&name.toLowerCase()!==slot?[]:[name+' · '+row.m.n+' · '+Math.round(row.facts[0])+' kcal, '+Math.round(row.facts[1])+' g protein']
  })
  if(slot&&!detail.length)return 'There’s no '+slot+' slot in your plan for '+title(index)+'.'
  return label+title(index)+' · Planned\n'+detail.join('\n')+(PaceWeek.extras(index).length?'\nDaily totals include snacks and drinks you added.':'')+'\nDay total · '+c+' kcal, '+g+' g protein, '+carbs+' g carbs, '+fat+' g fat.'
 }
 function quick(message,c){
  let answer
  try{
   const s=c.draft||snapshot()
   answer=PaceWeek.withPrices(s.food,()=>localAnswer(message,s))
   if(!answer)return false
   if(answer.next){
    const flags=changed(answer.next)
    c.recent=[]
    c.draft=flags.meals||flags.workout?answer.next:null
   }
  }catch(err){answer=err.name==='Error'?err.message:'I couldn’t check that change. Try adjusting one item at a time.'}
  $('#pace-intro')?.remove()
  bubble('mine',message);bubble(answer.next?'bot':'local',answer.reply||answer)
  status('Checked on this device.');refresh();scrollToTurn()
  return true
 }
 function chatPrivacy(){
  const mode=$('[data-pace="mode"]')
  mode.checked=deviceOnly
  $('#pace-sharing').hidden=deviceOnly
  $('#pace-disclose').textContent=deviceOnly?'This chat uses local rules. Your message stays on this device.':'AI requests share your message, recent chat and plan summary with Cloudflare. Free limits apply.'
  $('#pace-send [type=submit]').innerHTML=(deviceOnly?'Ask locally':'Send to AI')+' '+ic('next',16)
  $('#pace-input').placeholder=deviceOnly?'Try “Set my weekly budget to $120”':'Ask Pace about your plan…'
 }
 function open(only=false){
  if(!available()){PaceCoach.open(only);return}
  stop()
  chat={only,quick:quickOptions(only),draft:null,undo:null,stamp:stamp(),recent:[],examples:only?[
   'I only have 25 minutes and a pair of dumbbells. Can I train at home?',
   'Give me a beginner upper body session.',
   'What’s the difference between these workout splits?'
  ]:[
   PaceWeek.active()?'Make '+PaceWeek.date(PaceWeek.snapshot(),PaceWeek.index(),{weekday:'long'})+' dinner cheaper.':'Swap lunch for something with more protein.',
   'Plan my week with $100 per week, home meals and 3 workouts.',
   PaceWeek.active()?'How much could I save by splitting my groceries across stores?':'Make dinner cheaper and give me a 30-minute home workout.'
  ]}
  modal('Pace AI',`<div id="pace-chat">
   <div class="pace-top"><span id="pace-topic">${ic('spark',17)} ${PaceWeek.active()?PaceWeek.title()+' · ':''}${only?'Workouts':'Meals &amp; workouts'}</span>${button('guide','Use guided chat')}</div>
   <div id="pace-thread" tabindex="0" aria-label="Conversation" role="log" aria-live="polite">
    <div id="pace-intro">
     <div class="guide-mark" aria-hidden="true">${ic(only?'Workouts':'Meals',27)}</div>
     <h3>${only?'How do you want to train?':'What would you like to change?'}</h3>
     <p>${PaceWeek.active()?'Ask about any day or move a workout to a rest day. ':'Ask about your plan or try a change. '}You’ll see a preview before applying changes.</p>
     <div class="pace-fast"><span class="eyebrow">Quick answers · on this device</span><div>${chat.quick.map(([title],i)=>button('instant:'+i,title,'fast-reply')).join('')}</div></div>
     ${only?'':button('setup',ic('spark',16)+' Build my plan step by step','btn coach-cta setup-reopen')}
     <div class="pace-examples">${chat.examples.map((s,i)=>button('hint:'+i,txt(s),'coach-option')).join('')}</div>
    </div>
    <div id="pace-messages"></div>
    <div id="pace-result"></div>
   </div>
   <form id="pace-send">
    <p id="pace-state" role="status"></p>
    <details id="pace-sharing"><summary>What goes to Cloudflare Workers AI?</summary>
     <p>Transcribe sends voice audio to Cloudflare for speech recognition. You can review the words before sending. Sending shares your message, up to two brief recent excerpts and the summary below. Leave out personal and medical details. Closing clears this chat. AI can make mistakes. Check any changes.</p>
     <pre></pre></details>
    <div class="compose"><textarea id="pace-input" rows="2" autocomplete="off" aria-label="Message Pace AI" placeholder="Ask Pace about your plan…" required></textarea>${globalThis.PaceVoice?.mic()||''}<button type="submit">Send to AI ${ic('next',16)}</button></div>
    <div class="chat-mode"><small id="pace-disclose"></small><label class="check"><input type="checkbox" data-pace="mode">Device only</label></div>
   </form>
  </div>`)
  chatPrivacy();refresh()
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
  $('#pace-topic').innerHTML=ic('spark',17)+(s.week?PaceWeek.date(s.week,s.week.index)+' · ':'')+(chat.only?'Workouts':'Meals &amp; workouts')
  $('#pace-sharing pre').textContent=context(s)
  const u=chat.undo
  $('#pace-result').innerHTML=chat.draft?preview(s):u?'<div class="pace-buttons">'+
   (u.meals?button('meals','View meals','btn dark'):'')+(u.workout?button('workout','View workout','btn dark'):'')+
   button('undo','Undo last change','btn')+'</div>':''
  if(!$('#pace-intro')&&!chat.draft){
   $('#pace-result').insertAdjacentHTML('beforeend','<div class="pace-fast repeat-fast"><div>'+chat.quick.map(([title],i)=>button('instant:'+i,title,'fast-reply')).join('')+'</div></div>')
  }
 }
 function scrollToTurn(){
  const box=$('#pace-thread')
  if(!box)return
  const last=$('#pace-messages .mine:last-of-type')||Array.from(box.querySelectorAll('.mine')).at(-1)
  // Keep the reply visible even after a long typed or dictated message.
  const anchor=last&&last.offsetHeight>box.clientHeight*.5?last.nextElementSibling:last
  box.scrollTop=anchor?anchor.getBoundingClientRect().top-box.getBoundingClientRect().top+box.scrollTop-12:box.scrollHeight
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
  // Route personal setup details through the local parser and a confirmation first.
  const bio=/\b\d{2,3}(?:\.\d+)?\s*(?:lbs?|pounds?|kg|kilograms?|cm|inches|years? old)\b|\b[3-8]\s*(?:ft\b|foot|feet|'|′)\s*\d?/i.test(message)
  const intake=/\b(?:per month|monthly budget|a month|planet fitness|anytime fitness|gym|gyms)\b/i.test(message)&&/\b(?:i train|my (?:gym|weekly|monthly|budget)|my plan|workouts|lift|build|plan my|live in|i spend)\b/i.test(message)
  if((bio||isRecomp(message)||intake&&(!gearFor(training.gym)?.some(i=>!PaceClubs.cardio(i))||/month|planet fitness|anytime fitness/i.test(message)))&&!c.draft&&!/^(what|why|how|when|which|show|can i|do i)\b/i.test(message)){
   stop();PaceSetup.fromMessage(message);return
  }
  if(!PaceStores.asks(message)&&!PaceRules.costQuestion(message)&&quick(message,c)){input.value='';return}
  if(PaceStores.asks(message)){
   if(!deviceOnly&&PaceDrive.asks(message)&&!c.draft){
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
   scrollToTurn()
   return
  }
  if(deviceOnly){
   status('This stayed on your device. Try “Set my weekly budget to $120”, “30 minute workouts” or “Show my meals”.')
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
   if(!res.ok||typeof body.reply!=='string'||!body.reply.trim()||!body.edits){
    const reason=res.status===413?'The request exceeds the AI service capacity. Your message is still here. Send it in parts.':res.status===429?'Pace has reached a free usage or request limit.':res.status===502?'I couldn’t read the AI’s response.':'Pace AI is temporarily unavailable.'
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
  if(chat.controller){if(action==='mode')event.preventDefault();return}
  if(action==='mode'){
   deviceOnly=!deviceOnly;chat.recent=[];chatPrivacy()
   status(deviceOnly?'Only local chat commands are enabled.':'Cloud AI is available when you send a message.')
   return
  }
  if(action==='instant'&&chat.quick[idx]&&checkState()){
   if(!quick(chat.quick[idx][1],chat))status('Try a different question about your current plan.')
   return
  }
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
