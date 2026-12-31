'use strict'
function isRecomp(message){
 const s=String(message).toLowerCase()
 return /\b(?:recomp(?:osition)?|body recomposition)\b/.test(s)||(/\b(?:(?:los(?:e|ing)|burn(?:ing)?|drop(?:ping)?|reduc(?:e|ing)|cut(?:ting)?) (?:some |body )*(?:weight|fat)|fat loss)\b/.test(s)&&/\b(?:build(?:ing)?|gain(?:ing)?|add(?:ing)?|grow(?:ing)?) (?:some |more |lean )*muscle\b/.test(s))
}
// A local, editable intake. Only reviewed fields enter the planner.
const PaceCoach=(()=>{
 const goals={maintain:'Maintain weight',muscle:'Build muscle',gain:'Gain weight & muscle',recomp:'Lose fat & build muscle',lose:'Lose weight'}
 const active=['Inactive','Low active','Active','Very active']
 const styles={home:'Cook at home',mix:'One meal out',out:'Two meals out'}
 const basis={portion:'Food eaten today',cart:'Whole grocery packages + orders'}
 const questions={
  goal:['What would you like to work toward?',Object.values(goals)],
  activity:['How active are you most days?',active],
  exercise:['Do you work out? Where do you train?', ['At home','At a gym','Not yet','No workouts']],
  area:['What US city and state or ZIP should I use?',['Skip location']],
  budget:['What’s your food budget? A day or week is fine.',['$15 a day','$25 a day','$100 a week']],
  basis:['Which cost should stay within that budget?',['Food eaten today','Full checkout']],
  style:['How often do you eat out in a day?',Object.values(styles)],
  diet:['Do you follow a particular diet?',[]],
  food:['What foods do you enjoy? Mention any you skip, too.',['Chicken and rice','Eggs and avocado','Black beans and oats','No preference']],
  avoid:['Anything to leave out? Double-check the exclusions in your review.',['No peanuts','No dairy','No eggs','None']],
  targets:['Any daily calorie or protein targets? You can also estimate them during review.',['Use sample targets','Estimate in review']],
  level:['What’s your training experience?',['Beginner','Intermediate','Advanced']],
  kind:['What kind of workout sounds good?',['Strength','Calisthenics','Aerobic','Mixed']],
  gear:['What equipment can you use at home?',['Bodyweight only','Dumbbells','Resistance bands','Dumbbells and bench']],
  split:['How would you like to split your workouts?',['Full body','Upper / lower','Push / pull']],
  mins:['How much time do you have?',['20 minutes','40 minutes','60 minutes','No time limit']],
  figure:['Which exercise demonstrator would you like?',['Male figure','Female figure']],
 }
 const dietNames=['No restriction','Vegetarian','Vegan','Pescatarian','Carnivore']
 questions.diet[1]=dietNames
 let d=null
 const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;")
 const toggle=(arr,k,on)=>on?[...new Set([...arr,k])]:arr.filter(x=>x!==k)
 const choice=(k,label,data,value)=>select(k,label,Object.entries(data),value)
 const chatBtn=(action,text,cls='coach-option')=>'<button type="button" class="'+cls+'" data-chat="'+action+'">'+esc(text)+'</button>'
 const room=()=>!!d.workout
 function steps(){
  return [...(d.only?[]:['goal','activity','exercise','area','budget','basis','style','diet','food','avoid','targets']),
  ...(room()?[...(d.only?['exercise']:[]),'level','kind',...(d.t.place==='Home'&&!['Aerobic','Calisthenics'].includes(d.t.kind)?['gear']:[]),...(d.t.kind==='Aerobic'?[]:['split']),'mins','figure']:[])]
 }
 function seed(only=false){
  return {only,workout:true,p:{...p,likes:[...p.likes],skips:[...(p.skips||[])],avoid:[...p.avoid],diet:PP.dietOf(p)},t:{...training,homeGear:[...training.homeGear]},point:spot,found:[],seen:new Set(),lines:[],notes:[],order:[],brands:'',step:'',period:'day'}
 }
 function open(only=false){
  d=seed(only)
  if(spot)d.seen.add('area')
  if(!only&&p.custom)for(const k of ['goal','style','budget','basis','diet','food','avoid'])d.seen.add(k)
  paint()
 }
 function findLocation(s,ask){
  if(!ready)return []
  const zip=s.match(/\b(\d{5})(?:-\d{4})?\b(?!\s*(?:kcal|calories|dollars))/)?.[1]
  if(zip&&national.zips[zip])return [{label:'ZIP '+zip,xy:national.zips[zip].map(n=>n/1e4)}]
  // A leading place can end in IN. Do not strip the state as an "in" preposition.
  const lead=s.match(/\b(?:(?:i|we)(?:'m| am|'re| are)?\s+(?:(?:live|living|located|based)\s+)?(?:in|near|from|at)|(?:based|located|living|live|currently) in|my city is|my location is|city|location|near|from|^in)\s*[:,]?\s+([a-z].*)$/i)
  const text=(lead?.[1]||s).trim()
  const query=normalize(text)
  if(query.length<2)return []
  let best=0,hits=[]
  for(const r of national.places){
   const cityKey=normalize(r[0])
   if(!query.startsWith(cityKey))continue
   const tail=query.slice(cityKey.length)
   const full=stateNames.find(v=>v[1]===r[1].toLowerCase()&&tail.startsWith(v[0]))
   const state=tail.startsWith(r[1].toLowerCase())&&text.split(/[^a-z]+/).includes(r[1].toLowerCase())
   if(!ask&&!lead&&!full&&!state)continue
   if(tail&&!state&&!full&&!/^(and|with|i|my|budget|for|we|have|want|on)/.test(tail))continue
   const size=cityKey.length+(full?full[0].length:state?2:0)
   if(size>best){best=size;hits=[]}
   if(size===best)hits.push(r)
  }
  return hits.slice(0,18).map(r=>({label:clean(r[0])+', '+r[1]+(sameName.has(r[4])?' · near '+nearbyZip(r):''),xy:[r[2]/1e4,r[3]/1e4]}))
 }
 function parse(raw,step,draft=d){
  const d=draft
  const sessions=PaceRules.frequency(raw)
  if(sessions!==undefined)d.sessions=sessions
  const s=raw.toLowerCase().replace(/\b(\d+)\s*(?:hours?|hrs?)\b/g,(_,n)=>Number(n)*60+' minutes').replace(/\bhalf an hour\b/g,'30 minutes').replace(/\b(?:an hour|one hour)\b/g,'60 minutes').replace(/[’]/g,"'").replace(/(\d),(\d{3})\b/g,'$1$2')
  const a=d.p,t=d.t,hit=new Set(),notes=[]
  const mark=(k,v)=>{hit.add(k);if(v)notes.push(v)}
  const set=(k,value,show)=>{a[k]=value;mark(k,show)}
  const train=(k,value,label)=>{t[k]=value;d.workout=true;mark(k,label)}
  const endWorkout=/no workouts?|meals? only|skip (?:the )?workout|no exercise|(?:do not|don't|never) (?:work ?out|exercise|train)/.test(s)||step==='exercise'&&s==='no'
  if(isRecomp(s))set('goal','recomp',goals.recomp)
  else if(/gain (?:weight|mass)|bulk(?:ing)?\b|gain muscle and (?:gain )?weight/.test(s))set('goal','gain',goals.gain)
  else if(/\blos(e|ing) (?:some )?(weight|fat)|fat loss|weight loss|cutting\b/.test(s))set('goal','lose',goals.lose)
  else if(/\b(muscle|recomp|stronger|build strength|tone up)/.test(s))set('goal','muscle',goals.muscle)
  else if(/maintain|maintenance|stay (?:my|the same) weight/.test(s))set('goal','maintain',goals.maintain)
  const ac=/inactive|not (?:very )?active|sedentary|no activity/.test(s)?0:/low active|lightly active|little activity/.test(s)?1:/very active|highly active/.test(s)?3:/\bactive\b/.test(s)?2:-1
  if(ac>=0)set('activity',ac,active[ac])
  if(!d.only){
   if(/skip location|no location/.test(s)){d.point=null;mark('area','No location')}
   else if(ready&&(step==='area'||/\b(?:in|near|from|zip|live|location|based)\b|\b\d{5}\b|^[a-z][a-z .'-]*,?\s+[a-z]{2,}\b/.test(s))){
    const hits=findLocation(s,step==='area')
    if(hits.length===1){d.point=hits[0];d.found=[];mark('area',d.point.label)}
    else if(hits.length){d.found=hits;mark('choose')}
    else if(step==='area'||/\b(live in|based in|zip code)\b/.test(s))notes.push('City not matched. Try a five-digit US ZIP.')
   }
   const price=s.match(/\$\s*(\d+(?:\.\d+)?)|(?:budget(?: is| of)?|spend|under|up to|afford)\s*\$?(\d+(?:\.\d+)?)|(\d+(?:\.\d+)?)\s*(?:dollars?|bucks?|\s*\/\s*(?:day|week|month)|(?:a |per )(?:day|week|month)|daily|weekly|monthly)\b/)||(step==='budget'&&s.match(/^(\d+(?:\.\d+)?)$/))
   if(price){
    const sum=Number(price[1]||price[2]||price[3]),after=s.slice(price.index+price[0].length),before=s.slice(Math.max(0,price.index-28),price.index)
    const explicitDay=/^\s*(?:dollars?\s*)?(?:(?:a|per|each|\/)\s*)?(?:day|daily)\b/.test(after)||/\bdaily (?:food |grocery )?budget/.test(before)||/\b(?:day|daily)\b/.test(price[0])
    const weekly=!explicitDay&&(d.period==='week'||/\b(?:week|weekly|wk)\b/.test(s))
    const daily=Math.floor(Math.round(sum*100)/(weekly?7:1))
    if(sum<=10000&&daily>0){set('budget',daily,money(daily)+'/day');d.period=weekly?'week':'day';d.amount=sum}
    else notes.push('Check the budget amount.')
   }
   if(/checkout|whole pack|cash at|grocer(y|ies) total/.test(s))set('basis','cart',basis.cart)
   else if(/portions?|food eaten|actually eat|what i eat/.test(s))set('basis','portion',basis.portion)
   if(/(?:2|two) meals? out|mostly eat out|always eat out/.test(s))set('style','out',styles.out)
   else if(/never eat out|(?:cook|eat|cooking|meals?) (?:only |all |mostly )?(?:at )?home|home[ -]?cook|no restaurants|all (?:my )?meals at home/.test(s))set('style','home',styles.home)
   else if(/meal out|eat out|mix of|restaurants?/.test(s))set('style','mix',styles.mix)
   const people=s.match(/(?:cook(?:ing)? for|feed(?:ing)?|family of)\s*(\d+|one|two|three|four|five|six)\b/)
   if(people){const n=+people[1]||['','one','two','three','four','five','six'].indexOf(people[1]);if(n>0&&n<=20)set('people',n,'Cooking for '+n)}
   const n=/lunch (?:and|&|\+) dinner|(?:two|2) meals?(?! out)|skip breakfast|no breakfast/.test(s)?2:/\bsnack|(?:four|4) meals?/.test(s)?4:/(?:three|3) meals?/.test(s)?3:0
   if(n)set('count',n,n+' meals')
   const cal=s.match(/\b(\d{3,5})\s*(?:kcal|cal(?:orie)?s?)\b/),prot=s.match(/\b(\d{1,3})\s*(?:grams?|g)\s*(?:of )?protein\b/)
   if(cal&&+cal[1]<=20000&&+cal[1]>0)set('cal',+cal[1],cal[1]+' kcal')
   if(prot&&+prot[1]>0)set('protein',+prot[1],prot[1]+' g protein')
   if(cal||prot||s==='use sample targets'||s==='estimate in review'){mark('targets');d.wantsEstimate=s==='estimate in review'}
   const diet=s.match(/\b(vegan|vegetarian|pesc[ae]tarian|carnivore|plant.based|omnivore|no restriction|eat everything|no diet)\b/)
   if(diet){let k=diet[1].replace('pescet','pescat');if(k.startsWith('plant'))k='vegan';if(!Object.hasOwn(PP.diets,k))k='any';set('diet',k,PP.diets[k])}
   if(/no preference/.test(s)&&step==='food'){a.likes=[];mark('food','Flexible')}
   if(step==='avoid'&&/^(none|no|nothing|no allergies|no exclusions)$/.test(s)){a.avoid=[];a.skips=[];mark('avoid','No exclusions')}
   let negative=step==='avoid'
   const all={peanut:/\bpeanuts?\b/,nuts:/\b(?:nuts?|almonds?|cashews?|walnuts?)\b/,dairy:/\b(dairy|milk|yogurt|cheese)\b/,egg:/\beggs?\b/,wheat:/\b(wheat|gluten)\b/,fish:/\b(fish|salmon|tuna|seafood)\b/,shellfish:/\b(shellfish|shrimp|seafood)\b/,sesame:/\bsesame\b/,soy:/\b(soy|tofu)\b/}
   for(const piece of s.replace(/\b(?:do not|don't|dont|can't|cannot)\s+(?:like|eat|have|want|tolerate)\s+/g,'avoid ').replace(/(?:no time limit|no workouts?|no gym|no restriction)/g,' ').split(/(?=\b(?:i like|i love|i eat|i prefer|but|no |avoid|skip |allergic|without|don't|do not|can't|hate |except |i enjoy|i want|i have|i usually|dislike|love |like |exclude )\b)|[.;\n]/g)){
    const neg=/\b(no|avoid|skip|without|allerg\w*|except|hate|dislike|exclude|intolerant|can't|do not|don't)\b|[- ]free\b/.test(piece)
    if(neg)negative=true
    else if(/\blike|love|enjoy|prefer|i eat|i want|but\b/.test(piece))negative=false
    if(negative){
     if(/peanut|nuts|dairy|gluten|egg|sesame|soy|fish|allerg|shellfish|wheat/.test(piece))mark('avoid')
     for(const [k,re] of Object.entries(all))if(re.test(piece)){a.avoid=toggle(a.avoid,k,true);mark('avoid','Skip '+excludes[k])}
     if(/\b(gluten|allerg\w*|celiac)\b/.test(piece))d.caution=true
    }
    for(const [k,re] of Object.entries(PP.foodNames)){
     if(!re.test(piece)||k==='fish'&&/salmon|tuna/.test(piece))continue
     if(negative){a.skips=toggle(a.skips,k,true);a.likes=toggle(a.likes,k,false);mark('avoid','Skip '+foodTags[k])}
     else if(!a.skips.includes(k)){a.likes=toggle(a.likes,k,true);mark('food',foodTags[k])}
    }
   }
   if(ready&&!/no restaurant/.test(s))for(const [type,brand] of national.brands){
    if(+type!==2||!brand||normalize(brand).length<4||!normalize(s).includes(normalize(brand)))continue
    d.brands=brand;mark('favorite',brand+' if nearby');if(!hit.has('style'))a.style='mix'
    break
   }
  }
  if(/not yet|new to (?:fitness|exercise)|don't (?:work out|exercise)|never worked out/.test(s)){
   train('level','Beginner','Beginner');train('place','Home','Start at home');mark('exercise');a.activity??=0
  }else if(/\b(?:gym|planet fitness|anytime fitness|fitness center|fitness centre)\b/.test(s)&&!/(?:no|without a) gym/.test(s)){
   train('place','Gym','Gym');mark('exercise')
  }else if(/^at home|^home$|home (?:gym|workouts?|training)|(?:train|lift|exercise|work out|workout) (?:at )?home|no gym/.test(s)){train('place','Home','Home');mark('exercise')}
  const level=s.match(/\b(beginner|novice|intermediate|advanced|experienced|just starting)\b/)
  if(level)train('level',/advanced|experienced/.test(level[1])?'Advanced':level[1]==='intermediate'?'Intermediate':'Beginner',level[1])
  const style=s.match(/\b(strength|calisthenics|cardio|aerobic|mixed|lifting)\b/)
  if(style){const k={strength:'Strength',calisthenics:'Calisthenics',cardio:'Aerobic',aerobic:'Aerobic',mixed:'Mixed',lifting:'Strength'}[style[1]];train('kind',k,k)}
  const split=/upper.{0,9}lower|lower.{0,9}upper/.test(s)?'upper':/push.{0,9}pull/.test(s)?'push':/full.?body|fbeod/.test(s)?'full':''
  if(split)train('split',split,splits[split])
  const gear=[[4,/dumbbells?|\bdbs?\b/],[11,/\bbench\b/],[19,/pull.?up bar/],[20,/bands?/]].filter(([,re])=>re.test(s)).map(x=>x[0])
  if(/no (?:equipment|weights)|bodyweight only/.test(s)){t.homeGear=[];mark('gear','Bodyweight')}
  else if(gear.length){t.homeGear=gear;mark('gear',gear.map(i=>machines[i]).join(' + '))}
  const time=s.match(/(\d+)\s*[- ]?(?:minutes?|mins?)\b/)
  if(/unlimited|no (?:time )?limit|no rush|as much time|all the time/.test(s))train('mins',0,'No time limit')
  else if(time&&+time[1]>=15&&+time[1]<=180){const n=Number(time[1]);train('mins',n,n+' min')}
  const fig=s.match(/\b(male|female|woman|man)\b/)
  if(fig){const name=/female|woman/.test(fig[1])?'Female':'Male';train('figure',name,name+' guide')}
  if(endWorkout&&!d.only){d.workout=false;mark('exercise','Meals only')}
  if(step==='exercise'&&/^(yes|i work out)$/.test(s)){d.workout=true;notes.push('At home or at a gym?')}
  for(const k of hit)d.seen.add(k)
  if(d.caution)notes.push('Confirm exclusions below. This guide cannot check allergy safety or cross-contact.')
  return [...new Set(notes)].join(' · ')||'I didn’t catch that. Try a short phrase or pick an option below.'
 }
 function paint(){
  const stepsNow=steps(),step=d.step=d.found.length?'choose':stepsNow.find(k=>!d.seen.has(k))
  if(!step){review();return}
  const [q,opts]=step==='choose'?['Which location did you mean?',d.found.map(f=>f.label)]:questions[step]
  const last=d.lines.at(-1)
  const copy=d.only?'Tell me your level, equipment and how long you have.':'Tell me about your goals, food budget and workouts in one message, or pick answers as we go.'
  const example=d.only?'I’m a beginner at home with bands, 30 minutes.':'Bloomington, IN · $20/day, chicken, no dairy, home workouts'
  const progress=stepsNow.filter(k=>d.seen.has(k)).length
  const template=`<div class="coach" id="coach">
   <div class="guide-welcome"><div class="guide-mark" aria-hidden="true">${ic(d.only?'Workouts':'Meals',24)}</div><div><span class="eyebrow">Pace · ${d.only?'Workout guide':'Plan together'}</span>
   <h3>${d.only?'Let’s build your session.':'Make this plan yours.'}</h3></div>
   <div class="guide-track"><i style="width:${Math.round(progress*100/stepsNow.length)}%"></i></div></div>
   ${!last&&PaceAI.available()?`<button type="button" class="pace-switch" data-pace="open${d.only?'-workout':''}">${ic('spark',20)}<span><b>Chat with Pace AI</b><small>Ask questions or change your plan in your own words</small></span>${ic('next',18)}</button>`:''}
   <div class="dialogue" aria-live="polite">${last?'<div class="saying">'+esc(last[0])+'</div><p class="reply">'+esc(last[1])+'</p>':'<p>'+copy+'</p>'}
   <h3>${q}</h3></div>
   ${step==='basis'?'<p class="fine">Use a quarter of a $4 bag? That’s $1 of food eaten. At checkout you still pay $4 for the bag.</p>':''}
   <div class="choices">${opts.map((x,i)=>d.only&&x==='No workouts'?'':chatBtn('reply:'+i,x)).join('')}${step==='area'?chatBtn('gps','Use location once'):''}</div>
   <form id="coach-send"><label for="say" class="fine">Type or dictate your reply</label>
   <div class="compose"><textarea id="say" rows="2" autocomplete="off" placeholder="${example}"></textarea>${globalThis.PaceVoice?.mic()||''}<button type="submit" aria-label="Send message">${ic('next',22)}</button></div></form>
   <p class="fine" id="chatstatus" role="status"></p>
   <div class="between guide-actions">${chatBtn('skip','Skip question','textbtn')}${step==='choose'?'':chatBtn('review','Review choices','btn dark')}</div>
   <p class="fine">Guided setup runs on this device. Messages aren’t saved. Use a city or ZIP, never a street address. ${d.caution?'Verify allergies with the food provider.':''}</p>
   <div class="guide-exits">${chatBtn('direct',d.only?'Open workout settings':'Use the form instead','textbtn')}${chatBtn('exit','Explore on my own','textbtn')}</div>
  </div>`
  modal(d.only?'Workout chat':'Plan with Pace',template)
  if(last&&!matchMedia('(pointer: coarse)').matches)$('#say').focus({preventScroll:true})
 }
 function send(raw){
  const value=raw.trim();if(!value){$('#chatstatus').textContent='Type a few words or choose an answer.';return}
  d.lines=[[value,parse(value,d.step)]]
  paint()
 }
 function localBrands(){
  if(!d.point)return []
  if(d.point===spot)return favorites()
  const [lat,lon]=d.point.xy
  return [...new Set(national.brands.flatMap(([cat,name,entries])=>{
   if(+cat!==2||!entries.some(([y,x])=>Math.abs(y/1e4-lat)<.3&&Math.abs(x/1e4-lon)<1.2&&dist(d.point.xy,[y/1e4,x/1e4])<=15))return []
   const label=clean(name)
   return recipesAt({name:label}).length||Object.hasOwn(offers,label)?[label]:[]
  }))].sort()
 }
 function review(){
  const x=d.p,t=d.t
  if(!d.only){
   const local=localBrands(),fav=local.find(b=>normalize(b)===normalize(d.brands||x.favorite))
   x.favorite=fav||'Any'
   prefs(x,local)
   const f=$('#prefs')
   f.dataset.coach='yes'
   if(d.amount){f.elements.period.value=d.period;f.elements.budget.value=d.amount}
   f.dataset.sessions=String(d.workout?d.sessions||PaceWeek.trainingCount()||3:0)
   if(x.activity!=null)f.elements.level.value=x.activity
   const changing=spot&&d.point!==spot
   f.insertAdjacentHTML('afterbegin',`<div class="coach-summary"><h3>${esc(d.point?.label||'No location selected')}</h3>
   <p>${changing?'Changing areas rebuilds your list and clears local prices, extras and gym selections. ':''}${d.brands&&!fav?'Your preferred restaurant has no supported nearby meal. ':''}${!d.seen.has('cal')&&!p.custom?'Calories and protein are examples. Set your targets or use the estimator below.':''}</p>
   ${chatBtn('area','Change location','textbtn')} · ${chatBtn('edit','Continue chatting','textbtn')}</div>`)
   $('#title').textContent='Review your plan'
   if(d.workout)f.querySelector('p.error').insertAdjacentHTML('beforebegin','<h3>Workout preferences</h3>'+trainingFields(t,true))
   const detail=document.createElement('details')
   detail.className='coach-edit'
   detail.innerHTML='<summary>Edit choices or estimate targets</summary><div class="coach-fields"></div>'
   const settings=detail.lastElementChild
   for(const child of Array.from(f.children)){
    if(child.matches('.coach-summary,.error,[type=submit]'))continue
    settings.append(child)
   }
   const summary=document.createElement('div')
   summary.className='review-list'
   const draw=()=>{
    const data=new FormData(f),v=k=>data.get(k)
    const pair=(key,value)=>'<div><dt>'+key+'</dt><dd>'+esc(value)+'</dd></div>'
    const daily=Math.floor(Math.round(+v('budget')*100)/(v('period')==='week'?7:1))
    const filtered=data.getAll('skips').map(k=>foodTags[k]).concat(data.getAll('avoid').map(k=>excludes[k]))
    const likes=data.getAll('likes').map(k=>foodTags[k])
    summary.innerHTML='<dl>'+pair('Budget',money(daily)+'/day · '+money(Math.round(+v('budget')*100)*(v('period')==='week'?1:7))+'/week · '+basis[v('basis')])+pair('Meals',styles[v('style')]+' · '+v('count')+' meals · '+(v('people')==='1'?'just me':'cook for '+v('people'))+(v('favorite')!=='Any'?' · '+v('favorite'):''))+
     pair('Food',PP.diets[v('diet')]+(likes.length?' · '+likes.join(', '):''))+pair('Skip',[...new Set(filtered)].join(', ')||'Nothing selected')+
     pair('Goal',goals[v('goal')]+(v('level')!==''?' · '+active[v('level')]:''))+
     pair('Targets',v('cal')+' kcal · '+v('protein')+' g protein')+
     (v('place')?pair('Workout',[v('levelTrain'),v('place'),v('kind'),+v('mins')?v('mins')+' min':'No time limit',v('figure')+' guide'].join(' · ')):'')+'</dl>'
   }
   f.querySelector('p.error').before(summary,detail)
   f.addEventListener('input',draw)
   detail.addEventListener('toggle',draw)
   draw()
   if(d.wantsEstimate){detail.open=true;$('#calc').open=true;requestAnimationFrame(()=>$('#calc')?.scrollIntoView({block:'center'}))}
   if(d.caution)f.querySelector('p.error').insertAdjacentHTML('beforebegin','<label class="check"><input type="checkbox" name="safety">I checked the exclusions. I’ll verify ingredients and cross-contact separately.</label>')
   f.querySelector('[type=submit]')?.replaceChildren(document.createTextNode('Apply my plan'))
  }else{
   setupRoutine(t)
   $('#title').textContent='Review your routine'
   $('#routinePrefs').insertAdjacentHTML('afterbegin',chatBtn('edit','Continue chatting','textbtn'))
  }
 }
 function reviewLocation(){
  if(d&&d.point!==spot){setArea(-1,d.point,true,true);d.point=spot}
 }
 function capture(){
  const f=$('#prefs')||$('#routinePrefs')
  if(!f)return
  const fd=new FormData(f)
  if(f.id==='prefs'){
   for(const k of ['style','diet','basis','favorite','goal'])d.p[k]=fd.get(k)
   for(const k of ['cal','protein','people','count'])if(+fd.get(k))d.p[k]=+fd.get(k)
   for(const k of ['likes','avoid','skips'])d.p[k]=fd.getAll(k)
   d.period=fd.get('period');d.amount=+fd.get('budget');if(d.amount)d.p.budget=Math.floor(Math.round(d.amount*100)/(d.period==='week'?7:1))
   if(fd.get('checkoutCap'))d.p.checkoutCap=Math.round(+fd.get('checkoutCap')*100)
  }
  if(fd.has('place'))d.t={...d.t,...readRoutine(fd)}
 }
 document.addEventListener('click',e=>{
  const b=e.target.closest('[data-chat]');if(!b||!d)return
  const [act,arg]=b.dataset.chat.split(':')
  if(act==='reply'){
   if(d.step==='choose'){d.point=d.found[+arg];d.found=[];d.seen.add('area');d.lines=[[d.point.label,'I’ll look for nearby places.']];paint()}
   else send(questions[d.step][1][+arg])
  }
  if(act==='skip'){if(d.step==='choose'){d.found=[];d.seen.delete('area')}else d.seen.add(d.step);paint()}
  if(act==='gps'){
   const out=$('#chatstatus');out.textContent='Waiting for permission. Your exact location will stay in this tab.'
   if(!navigator.geolocation||!ready){out.textContent='Try a city or ZIP instead.';return}
   navigator.geolocation.getCurrentPosition(({coords})=>{
    if(!out.isConnected||!dialog.open)return
    const xy=[coords.latitude,coords.longitude]
    if(!national.places.some(r=>dist([r[2]/1e4,r[3]/1e4],xy)<140)){out.textContent='Choose a US location.';return}
    d.point={label:'Current location',xy,gps:true};d.seen.add('area');d.lines=[['Current location','GPS is used for this tab only.']];paint()
   },()=>out.textContent='Location unavailable. Enter a city and state or ZIP.',{timeout:12000})
  }
  if(act==='edit'||act==='area'){
   capture();d.found=[];d.seen.delete(act==='area'?'area':d.only?'exercise':'goal')
   d.lines=[];paint()
  }
  if(act==='review'){if($('#say')?.value.trim())send($('#say').value);if(!d.found.length&&$('#coach'))review()}
  if(act==='direct'){const isWorkout=d.only;d=null;if(isWorkout)setupRoutine();else prefs()}
  if(act==='exit')dialog.close()
 })
 document.addEventListener('submit',e=>{if(e.target.id==='coach-send'){e.preventDefault();send($('#say').value)}})
 document.addEventListener('keydown',e=>{if(e.target.id==='say'&&e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();send(e.target.value)}})
 document.addEventListener('DOMContentLoaded',()=>dialog.addEventListener('close',()=>{if(!dialog.open)d=null}))
 return {open,reviewLocation,seed,parse,findLocation}
})()
