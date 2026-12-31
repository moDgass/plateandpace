'use strict'
const {areas,locs,shops,gyms,machines,goods,meals,refs,maps,branch,dist,energy,defaults,valid,price,info,totals,slots,choices,plans}=PP
const $=s=>document.querySelector(s)
const paths={
 spark:'M10 2l2.6 7.4L20 12l-7.4 2.6L10 22l-2.6-7.4L1 12l6.4-2.6Z M19 1v6m-3-3h6',
 barcode:'M3 4v16M6 5v14M10 4v16M12 5v14M16 4v16M20 4v16M22 5v14',
 search:'M16 16l5 5M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0Z',
 Meals:'M4 3v6q0 4 4 4t4-4V3M8 3v18M19 21V3Q14 8 15 14h4',
 Workouts:'M7 7h-4v10h4zM17 7h4v10h-4zM7 12h10M1 10v4m22-4v4',
 Nearby:'M12 22c2-2 8-8 8-13a8 8 0 0 0-16 0c0 5 6 11 8 13Z M15 9a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 pin:'M12 22c2-2 8-8 8-13a8 8 0 0 0-16 0c0 5 6 11 8 13Z M15 9a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 down:'m6 9 6 6 6-6',arrow:'M5 12h14m-6-6 6 6-6 6',next:'m9 5 7 7-7 7',x:'M5 5l14 14M19 5 5 19',
 tune:'M3 7h4m4 0h10M3 17h10m4 0h4M11 7a2 2 0 1 1-4 0 2 2 0 0 1 4 0M17 17a2 2 0 1 1-4 0 2 2 0 0 1 4 0',
 swap:'M3 8h17l-4-4M21 16H4l4 4',clock:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l3 2',
 home:'m3 11 9-8 9 8M5 10v10h5v-6h4v6h5V10',
 bag:'M4 8h16l1 13H3zM8 10V6a4 4 0 1 1 8 0v4',
 refresh:'M20 10a8 8 0 0 0-14-4L3 9m0-5v5h5m-4 5a8 8 0 0 0 14 4l3-3m0 5v-5h-5',
 wallet:'M19 9V5L5 5a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h15V9H4m16 3h-4a2 2 0 1 0 0 4h4',
 flame:'M12 22a8 8 0 0 0 8-8c0-4-3-6-4-7 0 3-2 4-2 4s1-6-5-9c1 7-5 7-5 12a8 8 0 0 0 8 8Zm0 0c-4-1-3-5 0-8 3 3 4 7 0 8Z',
 bolt:'M14 2 4 14h7l-1 8 10-12h-7Z',
 leaf:'M4 17C-1 4 14 7 21 3c0 14-5 20-15 16m-3 3q3-8 12-12',
 check:'m4 12 5 5L20 6',external:'M13 4h7v7m0-7-10 10m0-9H4v15h15v-6',info:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M12 11v5m0-9v.3',
 run:'M16 4a1.6 1.6 0 1 1-3.2 0A1.6 1.6 0 1 1 16 4M4 10l4-3 5 1 3 4h5M12 8l-3 6 5 2 1 5m-6-7-3 5H2'
}
const ic=(k,w=18)=>`<svg width="${w}" height="${w}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[k]}"/></svg>`
const money=c=>'$'+(c/100).toFixed(2)
const num=n=>Number(n.toFixed(2))
const ext=(url,name)=>`<a href="${url}" target="_blank" rel="noreferrer noopener">${name} ${ic('external',14)}</a>`
const btn=(doit,name,cls='btn')=>`<button type="button" class="${cls}" data-do="${doit}">${name}</button>`
const options=(list,sel)=>list.map(([v,l])=>`<option value="${v}" ${String(v)===String(sel)?'selected':''}>${l}</option>`).join('')
const select=(name,label,list,sel)=>`<label>${label}<select name="${name}">${options(list,sel)}</select></label>`
const field=(name,label,value,min,max,step=1)=>`<label>${label}<input type="number" required name="${name}" step="${step}" min="${min}" max="${max}" value="${value}" inputmode="${step===1?'numeric':'decimal'}"></label>`
const check=(name,value,label,on)=>`<label class="check"><input type="checkbox" name="${name}" value="${value}" ${on?'checked':''}>${label}</label>`
const submit=text=>`<button class="btn dark wide" type="submit">${text} ${ic('arrow')}</button>`
function photo(i){
 const m=meals[i],n=m?.n||''
 if(m?.base!=null)i=m.base
 if(i>=20&&i<coreCount&&m.items){
  const tile=[0,1,2,3,0,4,5,3,6,7,8,9,10,3,11,12,13,14,15,12,4,1,5,0,6,1,0,4][i-20]
  if(tile!=null)return `<span class="photo suppers" aria-hidden="true" style="background-position:${tile%4*100/3}% ${Math.floor(tile/4)*100/3}%"></span>`
 }
 const image=i>=13&&i<20?i-13:/burger|whopper/i.test(n)?7:/burrito|wrap/i.test(n)&&i>=20?8:-1
 if(image>=0)return `<span class="photo kitchen" aria-hidden="true" style="background-position:${image%3*50}% ${Math.floor(image/3)*50}%"></span>`
 if(i>=20){
  if(/chicken sandwich/i.test(n))i=9
  else if(/rice bowl|chicken bowl|steak bowl/i.test(n))i=3
  else if(/pasta|spaghetti|rotini|cavatappi/i.test(n))i=8
  else if(/salad/i.test(n))i=4
  else return '<span class="photo custom">'+ic('Meals',27)+'</span>'
 }
 return i>=9?`<span aria-hidden="true" class="photo morephoto" style="background-position:${(i-9)%2*100}% ${i>10?100:0}%"></span>`:`<span aria-hidden="true" class="photo" style="background-position:${i%3*50}% ${Math.floor(i/3)*50}%"></span>`
}
const addr=i=>branch(i,p.area)
const portion=q=>q===1?'1 serving':q+' servings'
const main=$('main'),dialog=$('dialog')
const cloudPlan=()=>!!globalThis.PaceAccount?.active()
let view='Meals',p=defaults(),plan=[],saved=false,filter='All',variants=[]
let training={place:'Home',kind:'Strength',mins:40,gym:0,gear:{},homeGear:[],done:[],split:'full',phase:0,variation:'ab',visit:0,offset:0,effort:'easy',level:'Beginner',figure:'Male',unit:'lb',swaps:{},sets:{}}
const key='plate-pace-pilot-v1'
dialog.addEventListener('close',()=>{if(!dialog.open){dialog.replaceChildren();PaceDrive.schedule()}})
// Checkmarks belong to one serving on a calendar date. Changing the
// portion, ingredients or dish must never credit its replacement.
const MealProgress=(()=>{
 let logged=new Set(),snacks=new WeakSet(),remember=false,undo=null
 function id(row,j,i=PaceWeek.index()){
  return JSON.stringify([PaceWeek.dayKey(i),slots(p)[j],row.i,row.q,row.facts,row.items])
 }
 function read(values){
  remember=Array.isArray(values)
  logged=new Set(remember?values.slice(0,28).filter(k=>typeof k==='string'&&k.length<1500):[])
 }
 function record(force=false){
  if(!force&&!remember)return
  return PaceWeek.all().map((r,k)=>id(info(r,p),k%p.count,Math.floor(k/p.count))).filter(k=>logged.has(k))
 }
 function stats(i=PaceWeek.index()){
  const rows=(PaceWeek.rowsAt(i)||[]).map(r=>info(r,p)),extras=PaceWeek.extras(i)
  const taken=rows.filter((r,j)=>logged.has(id(r,j,i))).concat(extras.filter(a=>snacks.has(a)))
  const facts=[0,1,2,3].map(k=>Math.round(taken.reduce((n,r)=>n+r.facts[k],0)))
  return {facts,count:taken.length,total:rows.length+extras.length}
 }
 function control(row,j,extra=false){
  const done=extra?snacks.has(row):logged.has(id(row,j))
  const title=extra?'snack':slots(p)[j].toLowerCase()
  return `<button type="button" class="eaten" data-do="${extra?'ateSnack':'ate'}:${j}" aria-pressed="${done}" aria-label="${done?'Eaten · uncheck':'Log meal ·'} ${title}">${ic('check',16)}${done?'Eaten':'Log meal'}</button>`
 }
 function toggle(j,extra=false){
  const key=extra?PP.extras[j]:id(info(plan[j],p),j),set=extra?snacks:logged
  if(set.has(key))set.delete(key);else set.add(key)
  persist();render()
  $('main [data-do="'+(extra?'ateSnack':'ate')+':'+j+'"]')?.focus({preventScroll:true})
  const s=stats()
  toast(s.count+' of '+s.total+' logged · '+s.facts[0]+' kcal · '+s.facts[1]+' g protein')
 }
 const stamp=()=>JSON.stringify([PaceWeek.dayKey(),p,plan])
 function choose(j,meal,q){
  const prior=plan[j]
  plan[j]=[meal,q];undo={prior,j,stamp:stamp()}
  rebuild()
  $('main [data-do="swap:'+j+'"]')?.focus({preventScroll:true})
 }
 function revert(){
  if(!undo||stamp()!==undo.stamp)return
  const j=undo.j;plan[j]=undo.prior;undo=null;rebuild()
  $('main [data-do="swap:'+j+'"]')?.focus({preventScroll:true})
 }
 function line(){
  const {count,total,facts}=stats(),[cal,protein]=facts
  const label=count===0?'Log each meal as you eat it':cal+' kcal · '+protein+' g protein logged'
  return `<div class="meal-tally"><div><b>${count}/${total} eaten</b><span>${label}</span></div>
   ${btn('intake','Progress '+ic('next',14),'textbtn')}</div>`+
   (undo&&stamp()===undo.stamp?'<div class="change-back">'+slots(p)[undo.j]+' swapped'+btn('revertMeal','Undo swap','textbtn')+'</div>':'')
 }
 function show(){
  const {count,total,facts}=stats()
  const planned=totals(plan,p).facts
  const labels=['Calories','Protein','Carbs','Fat']
  modal('Meal progress',`<div class="intake"><span class="eyebrow">${PaceWeek.active()?PaceWeek.title():'Today'} · ${count} of ${total} eaten</span>
   <h3>What you’ve logged</h3>
   <p>Check a meal or snack as you eat it. This counts your selected portion and keeps your grocery list unchanged.</p>
   ${labels.map((l,i)=>{
    const unit=i?' g':' kcal',target=[p.cal,p.protein][i],max=target||planned[i]||1,remaining=target-facts[i]
    return `<div class="intake-row"><div class="between"><b>${l}</b><span>${facts[i]}${unit} logged</span></div>
     <div class="track"><i style="width:${Math.min(100,100*facts[i]/max)}%"></i></div>
     <small>${planned[i]}${unit} planned${target?' · '+(remaining?Math.abs(remaining)+unit+(remaining>0?' to target':' above target'):'At target'):''}</small></div>`
   }).join('')}
   ${plan.map((r,j)=>'<div class="between food-check"><span>'+slots(p)[j]+' · '+meals[r[0]].n+'</span>'+control(info(r,p),j)+'</div>').join('')}
   ${PaceWeek.extras().map(r=>'<div class="between food-check"><span>'+r.n+'</span>'+control(r,PP.extras.indexOf(r),true)+'</div>').join('')}
   <p class="fine">${cloudPlan()?'Meal and snack checkmarks sync with this account.':saved&&!spot?.gps&&!PP.extras.length&&!PaceWeek.all().some(([i])=>meals[i].custom)?
    'You can save these meal checkmarks with your plan on this device. Anyone using this browser profile can see them.':'Checkmarks stay in this tab. To keep them, enable saving for a plan with standard meals and no GPS or extra items.'}</p>
   ${cloudPlan()?btn('account','Manage sync','textbtn'):saved&&!spot?.gps&&!PP.extras.length&&!PaceWeek.all().some(([i])=>meals[i].custom)?btn('rememberMeals',remember?'Stop saving checkmarks & clear saved marks':'Remember meal checkmarks on this device','btn subtle wide'):btn('privacy','Manage saving','textbtn')}
   ${btn('close','Done','btn dark wide')}</div>`)
 }
 return {control,toggle,stats,line,show,choose,revert,read,record,
  snackFlags:()=>PP.extras.map(a=>snacks.has(a)),
  applyFlags:flags=>{snacks=new WeakSet(PP.extras.filter((a,i)=>flags?.[i]===true))},
  forget:()=>{remember=false},save:()=>{remember=!remember;persist();show()}}
})()

function persist(){
 PaceWeek.sync()
 if(cloudPlan()){PaceAccount.changed();return}
 if(!saved||spot?.gps||PP.extras.length||!plan.length||PaceWeek.all().some(([i])=>!!meals[i].custom))return
 try{localStorage.setItem(key,JSON.stringify({version:5,recipeBase:coreCount,p,plan,spot,week:PaceWeek.record(),mealChecks:MealProgress.record()}))}
 catch{saved=false;toast('Saving is blocked. This plan stays in this tab.')}
}
let toastId
function toast(s){$('#toast').textContent=s;clearTimeout(toastId);toastId=setTimeout(()=>$('#toast').textContent='',3700)}
function modal(title,html){
 dialog.innerHTML=`<div class="bar"><h2 id="title">${title}</h2><button type="button" class="close" data-do="close" aria-label="Close">${ic('x',20)}</button></div><div class="inside">${html}</div>`
 if(!dialog.open)dialog.showModal()
 dialog.scrollTop=0;dialog.querySelector('.close').focus({preventScroll:true})
}
function go(page){view=page;dialog.close();render();window.scrollTo(0,0);main.focus({preventScroll:true})}
function update(message){dialog.close();persist();render();if(message)toast(message)}
function render(){
 PaceWeek.sync()
 $('nav').innerHTML=['Meals','Shop','Workouts','Nearby'].map(name=>`<button data-go="${name}" ${(view===name||view==='Compare'&&name==='Shop')?'aria-current="page"':''}>${ic(name==='Shop'?'bag':name,18)}${name==='Meals'?'Meal plan':name==='Shop'?'Groceries':name}</button>`).join('')
 $('#location').innerHTML=ic('pin',17)+(spot?city():'Choose location')+ic('down',14)
 main.innerHTML=view==='Meals'?menu():view==='Compare'?compareView():view==='Shop'?searchView():view==='Nearby'?nearby():workouts()
 if(view==='Shop')listProducts()
 PaceDrive.schedule()
}
function heading(title,sub,buttons=''){
 return `<div class="heading"><div><h1>${title}</h1><p>${sub}</p></div><div class="actions">${buttons}</div></div>`
}
// Explanations belong to the active tab. Never serialize the calculator inputs.
let lastEstimate
const activityLabels=['Inactive','Low active','Active','Very active']
function rationale(kind,value,e=lastEstimate){
 const protein=kind==='protein',known=e&&e[kind]===value
 if(protein){
  const math=known?`<b>${+e.lb.toFixed(2)} lb × 0.7 ≈ ${value} g/day</b><p>That’s about 1.54 g/kg. For ${e.kg.toFixed(1)} kg, the common training range of 1.4–2.0 g/kg is about ${Math.round(e.kg*1.4)}–${Math.round(e.kg*2)} g/day.</p>`:'<b>'+value+' g/day · current target</b><p>The optional lifting estimate uses 0.7 g per pound of body weight, about 1.54 g/kg. Set a target in Preferences to fit your needs.</p>'
  return math+'<p>Protein supports repair after training. In a review of resistance training studies, extra protein above about 1.6 g/kg per day added little lean mass on average. One gram per pound is about 2.2 g/kg. You don’t have to match your weight in pounds.</p><p>Needs vary with training, energy intake and health. Treat this as a starting point.</p>'+ext('https://pubmed.ncbi.nlm.nih.gov/28698222/','Training review')+' · '+ext('https://pubmed.ncbi.nlm.nih.gov/28642676/','Sports nutrition guidance')
 }
 let math='<b>'+value.toLocaleString('en-US')+' kcal/day · current target</b><p>To see the calculation for your body, use Estimate in Preferences. Measurements stay in this tab and aren’t saved with your plan.</p>'
 if(known){
  const {sex,level,age,cm,kg,base,shift}=e
  const [a,b,c,d]=PP.energyFactors(sex,level)
  math=`<b>${base.toLocaleString('en-US')} kcal for estimated maintenance</b>
   <p>${age} years · ${cm.toFixed(1)} cm · ${kg.toFixed(1)} kg · ${sex==='M'?'male':'female'} DRI equation. ${shift?'Your goal adjustment adds '+(shift>0?'+':'')+shift+' kcal, giving '+value+' kcal/day.':e.goal==='recomp'?'For body recomposition, we start near maintenance to support resistance training while keeping scale weight fairly steady. Track progress over weeks. Fat loss and muscle gain are not guaranteed.':'The plan uses maintenance calories. Building muscle while maintaining weight adds no automatic surplus.'}</p>
   ${activityBreakdown(e.activity)}${e.activity?'<p>Daily life alone · before adding training</p>':''}
   <div class="pp-math">${activityLabels.map((label,i)=>'<span class="'+(i===level?'chosen':'')+'">'+label+'<b>'+energy(sex,i,age,cm,kg)+' kcal</b></span>').join('')}</div>
   <p>${e.activity?'Daily life baseline · ':''}${activityLabels[level]} · ${a} − ${b} × ${age} + ${c} × ${cm.toFixed(2)} + ${d} × ${kg.toFixed(2)}. Rounded to the nearest 10 kcal.</p>`
 }
 return math+'<p>Maintenance covers basic body functions, digestion, daily movement and training. Pick activity for your whole week. Very active means sustained activity most days, including physical work or long training sessions. Gym frequency alone can overstate it. Don’t add workout calories twice.</p><p>This is an adult estimate. Compare your trend over several weeks at a consistent intake and revisit activity if your weight drifts. A dietitian can help personalize it.</p>'+ext(refs.energy,'DRI equations and activity examples')
}
function whyTargets(cal,protein,e){
 return '<div class="pp-why">'+[['cal',cal,'kcal'],['protein',protein,'g protein']].map(([kind,n,u])=>'<details><summary>'+n+' '+u+' · Why?</summary><div>'+rationale(kind,n,e)+'</div></details>').join('')+'</div>'
}
function ring(value,goal,type,title,unit){
 const ratio=Math.min(100,100*value/goal)
 return `<button type="button" data-why="${type}" title="${type==='bolt'?'Lifting estimate · 0.7 g/lb when calculated. Select for the evidence.':'Select to see how weight, height, age and activity affect maintenance.'}" aria-haspopup="dialog" class="ring-block ${type}"><span class="ring"><svg viewBox="0 0 76 76" aria-hidden="true"><circle cx="38" cy="38" r="33"/><circle cx="38" cy="38" r="33" pathLength="100" stroke-dasharray="${ratio} 100"/></svg>${ic(type,26)}</span><span class="pp-stats"><span>${title}</span><strong>${value.toLocaleString('en-US')}${unit}</strong><small>of ${goal.toLocaleString('en-US')}${unit} · Why?</small></span></button>`
}
document.addEventListener('click',event=>{
 const b=event.target.closest('[data-why]')
 if(!b)return
 const key=b.dataset.why==='bolt'?'protein':'cal'
 modal(key==='protein'?'Your protein target':'Your calorie target','<div class="pp-reason">'+rationale(key,p[key])+'</div>'+btn('prefs','Adjust targets','btn dark wide'))
})
// Package comparisons keep the recipe amount fixed. Only use the selected
// branch and the same named product with convertible package units.
const optionCache=new Map()
function branchSizes(k){
 const r=selectedMarket(),g=goods[k]
 if(!r?.shop||!g?.shop||!g.product||p.groceryMode==='web'||p.avoid.length)return []
 return matchingSizes(k,r)
}
function matchingSizes(k,r){
 const source=FRESH[r?.shop]?.[0]?.[k]
 if(!source||p.avoid.length)return []
 const [product,,units]=source
 const root=product.split(' - ')[0]
 const key=r.shop+'/'+k+'/'+product
 if(!optionCache.has(key)){
  const convert=name=>{
   const m=name.split(' - ').at(-1).match(/^([\d.]+) (Pound|Ounce|Fluid ounce)$/i)
   if(!m)return
   const unit=m[2].toLowerCase()
   return {type:unit==='fluid ounce'?'volume':'weight',size:+m[1]*(unit==='pound'?16:1)}
  }
  const base=convert(product),rows=[]
  if(base?.size)for(const [code,name,,slug] of FRESH[r.shop][1]){
   if(name===product||name.split(' - ')[0]!==root)continue
   const alt=convert(name)
   if(!alt?.size||alt.type!==base.type)continue
   rows.push([code,slug,name,units*alt.size/base.size])
  }
  optionCache.set(key,rows)
 }
 return optionCache.get(key).map(([code,slug,name,yieldN])=>{
  const url=freshLink(r.shop,slug)
  return {name,code,url,yieldN,cost:quoteDates.get(listingId(url))?.[0]??FRESH[r.shop][1].find(x=>x[0]===code)[2],label:'Fresh Thyme online',day:quoteDates.get(listingId(url))?.[1]||'2026-12-28'}
 }).filter(x=>Number.isInteger(x.cost)&&x.cost>0)
}
function packageOffer(k,choice=p.packageChoices?.[k]){
 if(!choice)return
 if(choice.code)return branchSizes(k).find(x=>x.code===choice.code)
 return {name:goods[k][0]+' · '+amount(k,choice.yieldN),cost:choice.cost,yieldN:choice.yieldN,manual:true,label:'Your shelf price',day:choice.day}
}
function checkedChoices(){
 const chosen=p.packageChoices,swaps=p.ingredientChoices
 p.packageChoices={};p.ingredientChoices={}
 if(chosen&&typeof chosen==='object')for(const [k,v] of Object.entries(chosen)){
  if(!Object.hasOwn(goods,k)||!v||p.avoid.length)continue
  if(v.code){
   const a=packageOffer(k,v)
   if(a)p.packageChoices[k]={cost:a.cost,yieldN:a.yieldN,code:a.code}
  }else if(typeof v.day==='string'&&/^\d{4}-\d\d-\d\d$/.test(v.day)&&Number.isInteger(v.cost)&&v.cost>0&&v.cost<=200000&&Number.isFinite(v.yieldN)&&v.yieldN>=.001&&v.yieldN<=100000)
    p.packageChoices[k]={cost:v.cost,yieldN:v.yieldN,day:v.day}
 }
 if(swaps&&typeof swaps==='object')for(const [idx,items] of Object.entries(swaps)){
  if(!/^\d{1,3}$/.test(idx)||!meals[idx]?.items||!items)continue
  for(const k of Object.keys(meals[idx].items))if(items[k]===true&&PP.alternative(+idx,k,p))
   (p.ingredientChoices[idx]??={})[k]=true
 }
 if(!Number.isInteger(p.checkoutCap)||p.checkoutCap<1||p.checkoutCap>1000000)delete p.checkoutCap
}
function capMessage(t){
 if(PaceWeek.active()&&p.skipRecipes)return 'Excludes recipe items'
 const cap=PaceWeek.active()?PaceWeek.budget(p):p.basis==='cart'?p.budget:p.checkoutCap
 if(t.unpriced||t.missing)return 'Subtotal · '+(t.unpriced+t.missing)+' unpriced'
 if(!cap)return 'Whole packages & orders'
 return money(Math.abs(cap-t.checkout))+(t.checkout<=cap?' left':' over')+' at checkout'
}
function moneyColumns(t){
 const budget=PaceWeek.active()?PaceWeek.budget(p):p.budget
 const side=(kind,title,value,incomplete,limit)=>{
  const active=p.basis===kind
  const label=incomplete?'Known subtotal':limit?money(Math.abs(limit-value))+(limit>=value?' left of ':' over ')+money(limit):'Whole packages & orders'
  return `<div class="plan-cost${active?' chosen':''}"><span>${title}</span><strong>${money(value)}${incomplete?'+':''}</strong><small>${label}</small></div>`
 }
 return side('portion','Portions eaten',t.portion,t.portionMissing,p.basis==='portion'?budget:null)+side('cart','Est. checkout',t.checkout,t.unpriced||t.missing,p.basis==='cart'?budget:p.checkoutCap)
}
function usedIngredient(i,k){return PP.substitute(i,k,p)}
function prepNote(k){
 return ({chicken:'Measure raw. Thaw in the refrigerator. Use a separate cutting board.',beef:'Measure raw. Break into small, even pieces as it cooks.',turkey:'Keep raw ground poultry separate from ready-to-eat ingredients.',rice:'Weigh dry before cooking. Use the water ratio for brown rice.',whiteRice:'Weigh dry. Measure water according to the rice label.',wraps:'Separate and warm just before folding.',salmon:'Use cooked pouch salmon. Flake with a fork just before adding.',tuna:'Open the ready-to-eat pouch just before serving.',beans:'Drain and rinse before measuring.',corn:'Drain well to keep the filling from turning watery.',vegMix:'Drain before heating.',pasta:'Weigh dry. Follow the chickpea pasta label and test early for tenderness.',macaroni:'Measure dry and reserve some cooking water before draining.',yogurt:'Use plain Greek yogurt. Keep chilled until serving.',eggs:'For a partial egg, beat a whole egg and measure the share. Wash hands after handling.',tofu:'Drain, press gently and pat dry before cutting.',broccoli:'Cook from frozen according to the package.',berries:'Follow package cooking directions before serving.',tomatoes:'Wash under running water before slicing.',spinach:'Wash if the package does not say ready to eat.',avocado:'Wash the skin before cutting. Cut just before serving.',pb:'Stir separated nut butter before measuring.',oats:'Measure dry. Check the packet for cooking time and water ratio.',cheddar:'Grate just before melting for an even layer.',bread:'Toast just before assembly for a crisp base.',banana:'Choose ripe fruit for sweeter flavor.',oil:'Measure before heating the pan.',sauce:'Stir before measuring.'})[k]||''
}
function recipeDirections(row){
 let text=row.m.how
 for(const k of Object.keys(row.m.items)){
  const to=usedIngredient(row.i,k)
  if(to===k)continue
  if(to==='rice'||to==='whiteRice')text=text.replace(/(?:brown|white) rice/gi,goods[to][0].toLowerCase())
  else if(to==='corn')text=text.replace(/(?:black )?beans/g,'corn')
  else text=text.replace(/\bcorn\b/g,'black beans')
 }
 return text
}
function ingredientChanges(row){
 if(!row.m.items)return ''
 return Object.keys(row.m.items).map(k=>{
  const to=usedIngredient(row.i,k)
  if(to===k)return ''
  return `<div class="change-note">Instead of ${goods[k][0].toLowerCase()}, use ${amount(to,row.items[to])} of ${goods[to][0].toLowerCase()}. ${to==='rice'||to==='whiteRice'?'Follow the new rice package for cooking time and water.':'Drain, rinse and heat through where the original ingredient is used.'} ${btn('ingredient:'+row.i+':'+k,'Undo','textbtn')}</div>`
 }).join('')
}
function purchaseName(k){
 const g=goods[k]
 return packageOffer(k)?.name||g.product||g.retail?.name||g[0]+' · '+g[1]
}
function purchaseSource(k){
 const alt=packageOffer(k)
 if(!alt)return ingredientSource(goods[k])+(p.prices[k]!=null?' · your price':'')
 return selectionLabel()+' · '+(alt.url?ext(alt.url,alt.label):alt.label)+' · '+alt.day
}
function packSetting(k,choice){
 const sel={...p.packageChoices}
 if(choice)sel[k]=choice
 else delete sel[k]
 return {...p,packageChoices:sel}
}
function comparable(t){
 return !(t.unpriced||t.missing||t.portionMissing||p.skipRecipes)&&
  Object.keys(t.basket).every(k=>p.pantry.includes(k)||p.packageChoices?.[k]||p.prices[k]!=null||goods[k].shop||goods[k].retail?.cost!=null)&&
  t.rows.every(r=>!r.m.brand||!addr(r.i)?.estimate||p.prices[PP.priceKey(r.i,p)]!=null)
}
function compareResult(t,next){
 const diff=t.checkout-next.checkout,per=next.portion-t.portion
 const days=PaceWeek.active()?7:1,cal=p.cal*days,protein=p.protein*days
 const allow=comparable(t)&&comparable(next)&&p.groceryMode!=='web'
 const verdict=!allow?'Estimate only · check all prices':diff===0?'Same checkout cost':money(Math.abs(diff))+(diff>0?' less at checkout':' more at checkout')
 return `<div class="pack-effect"><b>${verdict}</b>
  <div>Checkout <strong>${money(next.checkout)}${next.unpriced||next.missing?' + unpriced':''}</strong> · ${capMessage(next)}</div>
  <div>Portions <strong>${money(next.portion)}${next.portionMissing?' + unpriced':''}</strong>${!allow?'':per===0?' · unchanged':' · '+money(Math.abs(per))+(per>0?' more':' less')}</div>
  <div>${days===7?'Week':'Day'} · ${next.facts[0].toLocaleString('en-US')} / ${cal.toLocaleString('en-US')} kcal · ${next.facts[1]} / ${protein} g protein</div>
  ${next.facts[1]<protein?'<div class="shortfall">'+(protein-next.facts[1])+' g below your protein goal</div>':''}
  </div>`
}
function sizeHint(k,n,yieldN,cost){
 const count=Math.ceil(n/yieldN),left=Math.max(0,count*yieldN-n)
 const g=goods[k],perLb=g[5]==='oz raw'
 const unit=perLb?'lb':g[5]==='g'||g[5]==='g dry'?'100 g':g[5]
 const scale=perLb?16:unit==='100 g'?100:1
 const rate=cost==null?'':' · '+money(Math.round(cost*scale/(g[4]*yieldN)))+' / '+unit
 return count+' × '+(cost==null?'unpriced':money(cost))+rate+' · '+amount(k,left)+' left over'
}
function bestSize(k,t){
 const n=t.basket[k]
 if(!n||p.pantry.includes(k)||p.packageChoices?.[k]||PP.noPrice(k,p))return
 const current=Math.ceil(n/goods[k][3])*price(k,p)
 return branchSizes(k).map(a=>({...a,delta:current-Math.ceil(n/a.yieldN)*a.cost})).sort((a,b)=>b.delta-a.delta).find(a=>a.delta>0)
}
function sizeKeys(t){return Object.keys(t.basket).filter(k=>!p.pantry.includes(k)).sort((a,b)=>(bestSize(b,t)?.delta||0)-(bestSize(a,t)?.delta||0))}
function packShortcut(t){
 const keys=sizeKeys(t)
 if(!keys.length||p.avoid.length)return ''
 const best=bestSize(keys[0],t)
 const copy=best&&comparable(t)?'Compare '+goods[keys[0]][0].toLowerCase()+' · '+money(best.delta)+' less':'Compare package sizes'
 return btn('packs',ic('swap',16)+copy,'btn subtle wide')
}
function packPicker(k){
 const t=PaceWeek.basket(p),keys=sizeKeys(t)
 if(!keys.includes(k))k=keys[0]
 if(!k){cart();return}
 const n=t.basket[k],g=goods[k],active=p.packageChoices?.[k]
 const base=packSetting(k,null),baseCost=PP.noPrice(k,base)?null:price(k,base)
 const alternative=branchSizes(k)
 const line=(candidate,label,index)=>{
  const picked=candidate?candidate.code===active?.code:!active
  const cost=candidate?candidate.cost:baseCost
  const size=candidate?.yieldN||g[3]
  const next=candidate?packSetting(k,candidate):base
  return `<div class="size-option ${picked?'active-size':''}"><div class="between"><b>${label}</b><strong>${cost==null?'Unknown':money(cost)}</strong></div>
  <p>${sizeHint(k,n,size,cost)}</p><small>${candidate?(candidate.url?ext(candidate.url,candidate.label):candidate.label)+' · '+candidate.day:ingredientSource(g)+(p.prices[k]!=null?' · your price':'')}</small>
  ${picked?'<span class="selected-size">Selected</span>':compareResult(t,PaceWeek.basket(next))+btn('applyPack:'+k+':'+index,candidate?'Choose this pack':'Restore original pack','btn subtle wide')}</div>`
 }
 const inputAmount=k==='chicken'||k==='beef'?16:Math.max(g[4],Math.ceil(n)*g[4])
 modal('Compare package sizes',`<div class="pack-compare">
 ${select('packItem','Shopping list item',keys.map(x=>[x,goods[x][0]+(bestSize(x,t)&&comparable(t)?' · lower pack total':'')]),k)}
 <p class="fine">${selectionLabel()} · Need ${amount(k,n)}. Change the amount you buy and keep the same serving.</p>
 <div class="pack-totals">${moneyColumns(t)}</div>
 ${line(null,g.product||g.retail?.name||g[0]+' · '+g[1],-1)}
 ${active&&!active.code?line(packageOffer(k),purchaseName(k),-2):''}
 ${alternative.map((a,j)=>line(a,a.name,j)).join('')}
 ${p.avoid.length?'<p class="notice">Package swaps are unavailable while exclusions are active. Alternate labels lack verified allergen details.</p>':
 `<form id="shelf-size" data-key="${k}"><h3>Compare a package you found</h3>
 <p class="fine">Use the same food and recipe units. Enter the whole pack price, not a price per pound. Check the ingredient and nutrition labels first.</p>
 <div class="split">${field('quantity','Amount per pack ('+g[5]+')',active&&!active.code?num(active.yieldN*g[4]):inputAmount,.01,10000,.01)}
 ${field('shelf','Price per pack ($)',active&&!active.code?active.cost/100:'',.01,2000,.01)}</div>
 <div id="size-preview" aria-live="polite"></div>
 <button class="btn dark wide" type="submit">Use this size &amp; price</button></form>`}
 ${btn('cart','Back to shopping list','textbtn')}</div>`)
 if($('#shelf-size'))sizePreview()
}
function manualSize(){
 const f=$('#shelf-size'),k=f.dataset.key
 const n=f.elements.quantity.valueAsNumber,cost=Math.round(100*f.elements.shelf.valueAsNumber),yieldN=n/goods[k][4]
 if(p.avoid.length||!f.checkValidity()||!Number.isFinite(yieldN)||yieldN<.001||yieldN>100000||!Number.isInteger(cost)||cost<1||cost>200000)return
 return {yieldN,cost,day:new Date().toISOString().slice(0,10)}
}
function sizePreview(){
 const f=$('#shelf-size'),k=f.dataset.key,choice=manualSize(),t=PaceWeek.basket(p)
 f.querySelector('button').disabled=!choice
 const rest=packSetting(k,{yieldN:goods[k][3],cost:0})
 const subtotal=PaceWeek.basket(rest).checkout
 if(!choice){$('#size-preview').innerHTML=`<div class="pack-effect">Known checkout subtotal <b>${money(subtotal)}</b> + unpriced items. Enter both values to compare.</div>`;return}
 const next=packSetting(k,choice)
 $('#size-preview').innerHTML='<p class="fine">'+sizeHint(k,t.basket[k],choice.yieldN,choice.cost)+'</p>'+compareResult(t,PaceWeek.basket(next))
}
function applySize(k,index){
 if(!Object.hasOwn(goods,k)||!PaceWeek.basket(p).basket[k]||p.pantry.includes(k))return
 let choice=null
 if(index!==-1){
  if(p.avoid.length)return
  const candidate=index==null?manualSize():branchSizes(k)[index]
  if(!candidate)return
  const {code,yieldN,cost,day}=candidate
  choice={code,yieldN,cost,day}
 }
 p=packSetting(k,choice);variants=[];persist();render();packPicker(k)
}
function ingredientOptions(i,k,apply=false){
 const to=PP.alternative(i,k,p)
 if(!to||!plan.some(([id])=>id===i))return
 const original=usedIngredient(i,k)!==k
 const swapped={...p.ingredientChoices?.[i],[k]:!original}
 const next={...p,ingredientChoices:{...p.ingredientChoices,[i]:swapped}}
 const from=original?to:k,dest=original?k:to
 if(apply){
  p=next;variants=[];persist();render();meal(plan.findIndex(([id])=>id===i));return
 }
 const before=PaceWeek.basket(p),after=PaceWeek.basket(next)
 const row=after.rows.find(x=>x.i===i)
 modal('Swap an ingredient',`<div class="pack-compare"><h3>${meals[i].n}</h3>
 <p>${goods[from][0]} → <b>${goods[dest][0]}</b> · ${amount(dest,row.items[dest])}</p>
 <p class="fine">${purchaseName(dest)} · ${PP.noPrice(dest,p)?'Unpriced':money(price(dest,p))+' per package'}<br>${purchaseSource(dest)}</p>
 <div class="pack-totals">${moneyColumns(before)}</div>
 <p class="fine">${PaceWeek.active()?'Current week':'Current day'} · ${before.facts[0]} kcal · ${before.facts[1]} g protein</p>
 ${compareResult(before,after)}
 <p class="fine">All uses of this recipe change. Check the product label and follow its cooking instructions. Nutrition values may be estimated.</p>
 ${btn('acceptIngredient:'+i+':'+k,original?'Restore original ingredient':'Use '+goods[dest][0].toLowerCase(),'btn dark wide')}
 ${btn('meal:'+plan.findIndex(([id])=>id===i),'Keep current ingredient','textbtn')}</div>`)
}

function summary(t){
 const [cal,protein]=t.facts
 return `<section class="summary" aria-label="Plan totals"><div class="budget">
 <div class="key">${ic('wallet',19)}Daily food budget · ${money(p.budget)} for ${p.basis==='cart'?'checkout':'portions'}</div>
 <div class="plan-costs">${moneyColumns(t)}</div></div>
 ${ring(cal,p.cal,'flame','Calories',' kcal')}${ring(protein,p.protein,'bolt','Protein',' g')}</section>`
}
function sourceOf(r){return r.m.brand?r.m.brand+' · '+(addr(r.i)?.stamp?'Pickup quote':addr(r.i)?.estimate?'Est. price':nearbyName(r.i)):'At home · '+r.m.mins+' min'+(p.people>1?' · '+p.people+' people':'')}
function mealRow(r,j){
 const label=slots(p)[j],f=r.facts.map(Math.round)
 return `<article class="meal"><button class="mealinfo" data-do="meal:${j}" title="View meal details">
 ${photo(r.i)}<span class="minfo"><span class="eyebrow">${label}${r.q!==1?' · ×'+r.q:''}</span><strong>${r.m.n}${r.m.items&&Object.keys(r.m.items).some(k=>usedIngredient(r.i,k)!==k)?" · customized":""}</strong><span class="subrow">${ic(r.m.brand?'pin':'home',15)}${sourceOf(r)}</span><span class="meta">${f[0]} kcal <i></i> ${f[1]} g protein</span></span><b>${money(r.cost)}${r.incomplete?"+":""}</b></button>
 <div class="meal-tools">${MealProgress.control(r,j)}<button class="swap" data-do="swap:${j}" aria-label="Swap ${label.toLowerCase()}" title="Swap ${label}">${ic('swap',18)}<span>Swap</span></button></div></article>`
}
function menu(){
 if(!plan.length)return heading('No matching meals','This area has no match for all of your eating occasions.',btn('coach','Ask Pace AI','btn coach-cta')+btn('prefs','Change preferences','btn dark'))+'<p>Try a longer cooking time, fewer meals or another location. Your ingredient filters are still active.</p>'+menuShortcut()
 const weekly=PaceWeek.active(),base=PaceWeek.basket(),offer=weekly?PaceStores.forWeek(base):null,t=PaceStores.display(base,offer),day=weekly?totals(plan,p):t,[cal,protein,carbs,fat]=day.facts, n=Object.keys(t.basket).filter(k=>!p.pantry.includes(k)).length+shoppingEntries().length
 const checks=[]
 if(day.rows.some(r=>r.m.preference&&Object.keys(r.items).some(k=>!goods[k].shop&&!goods[k].retail&&p.prices[k]==null)))checks.push('New protein recipes use estimated package prices unless you enter a price. Check each ingredient for its label.')
 if(t.portionMissing&&!t.missing)checks.push('Portion costs exclude missing prices. Enter a package price to complete the estimate.')
 if(t.unpriced)checks.push(t.unpriced+' product'+(t.unpriced===1?' needs':'s need')+' a store price. Checkout is a subtotal.')
 if(p.skipRecipes)checks.push('Meal ingredients are excluded from grocery checkout. You can include them in Compare stores.')
 if(weekly&&p.basis==='portion'&&t.portion>PaceWeek.budget(p))checks.push('The portions used this week exceed the food budget by '+money(t.portion-PaceWeek.budget(p))+'.')
 if(weekly&&p.checkoutCap&&t.checkout>p.checkoutCap)checks.push('Above the separate checkout limit of '+money(p.checkoutCap)+'.')
 if(t.missing)checks.push(t.missing+' extra item(s) have no price. Spending and checkout are incomplete.')
 if(p.people>1)checks.push('Home meals feed '+p.people+'. Nutrition and restaurant orders are for one person.')
 if(day.rows.some(r=>r.m.brand&&/estimate/i.test(addr(r.i).factNote||'')))checks.push('Some nutrition values are estimates. Open the meal for its source.')
 if(t.rows.some(r=>r.m.brand&&addr(r.i).estimate&&p.prices[PP.priceKey(r.i,p)]==null))checks.push('Some prices are estimates. Tap a meal for its source.')
 if(!weekly&&t.used>p.budget)checks.push('This plan is '+money(t.used-p.budget)+' over budget. Check swaps or adjust your preferences.')
 if(Math.abs(cal-p.cal)>p.cal*.04)checks.push('This plan is '+Math.abs(p.cal-cal)+' kcal '+(cal>p.cal?'above':'below')+' your target. Review portions.')
 if(day.rows.some(r=>r.q>2))checks.push('These are large portions. Split them across the day or try more eating occasions.')
 if(PP.extras.length&&(PP.dietOf(p)!=='any'||p.avoid.length))checks.push('Review added items separately against your current diet and exclusions.')
 if(protein<p.protein)checks.push((p.protein-protein)+' g short of your protein goal.')
 if(spot&&day.rows.filter(r=>r.m.brand).length<(p.style==='mix'?1:p.style==='out'?2:0))checks.push('Fewer restaurant meals fit your choices.')
 if(p.favorite!=='Any'&&p.style!=='home'&&!day.rows.some(r=>r.m.brand===p.favorite))checks.push(p.favorite+' is missing from this plan.')
 return heading(weekly?'Your weekly plan':'Your daily plan',(spot?'<span class="place-context">Planning for </span>'+city():'Choose a location for nearby prices')+' · '+(p.custom&&!p.sampleGoals?'Your targets':'Sample targets'),(weekly?'':btn('weekPlan','Plan my week','btn subtle'))+btn('coach',ic('spark',17)+'Ask Pace AI','btn coach-cta')+btn('prefs',ic('tune')+'<span>'+(p.custom?'Preferences':'Personalize')+'</span>','btn dark'))+
 (weekly?PaceWeek.bar(false,offer)+PaceWeek.daySummary(day):summary(t))+(checks.length?`<div class="notice">${ic('info')}<div>${checks.join(' ')}</div></div>`:'')+
 `<div class="layout"><section class="mealset"><div class="between section-title"><h2>${weekly?PaceWeek.title()+' meals':'Today’s meals'}</h2>${btn('shuffle',ic('refresh',16)+'New mix','textbtn')}</div>
 ${MealProgress.line()}<div class="stack">${day.rows.map(mealRow).join('')}</div>
 <div class="shortcuts">${menuShortcut()}${btn('local',ic('pin',16)+'Nearby menus','textbtn')}${btn('compare',ic('bag',16)+'Compare stores','textbtn')}</div>
 <div class="fitline"><span>${cal===p.cal?'Calories on target':Math.abs(cal-p.cal)+' kcal '+(cal>p.cal?'above':'below')} · ${protein===p.protein?'Protein on target':Math.abs(protein-p.protein)+' g protein '+(protein>p.protein?'above':'below')}</span>${btn('balance','Refit meals','textbtn')}</div>
 <div class="endrow"><span>Daily totals · ${carbs} g carbs · ${fat} g fat</span>${btn('nutrition','Breakdown '+ic('next',14),'textbtn')}</div>${extraList()}</section>
 <aside><section class="panel shop"><div class="between"><h2>${weekly?'Weekly grocery list':'Shopping list'}</h2><span class="badge">${ic('bag',20)}</span></div>
 ${weekly?PaceWeek.storeInfo(offer):''}<p>${n===0?'No new grocery items':n+' grocery item'+(n===1?'':'s')+' to buy'} · ${t.rows.filter(r=>r.m.brand).length} to order</p>
 <div class="bill"><div><span>${offer?.use?'Store plan':offer?.complete&&offer.total!==t.packages?'Original packages':'Grocery packages'}</span><b>${money(t.packages)}${t.unpriced?'+':''}</b></div><div><span>Restaurant orders</span><b>${money(t.orders)}</b></div>${PP.extras.length?'<div><span>Added items</span><b>'+money(t.additions)+(t.missing?'+':'')+'</b></div>':''}${p.fee?'<div><span>Extras</span><b>'+money(p.fee)+'</b></div>':''}
 <div><strong>${t.missing||t.unpriced?"Known subtotal":"Est. checkout"}</strong><strong>${money(t.checkout)}${t.missing||t.unpriced?'+':''}</strong></div></div>
 ${offer?.use?'<p class="fine">Shopping at '+PaceStores.branchNames(offer)+'. Recipe costs use your original store for reference.</p>'+btn('splitWalk','Shop by store '+ic('arrow'),'btn dark wide'):`<p class="fine">${!weekly&&selectedMarket()?selectionLabel()+' · ':''}Portions cost ${money(t.portion)}${t.portionMissing?' + unpriced items':''}. Checkout includes full packages, excluding pantry items.</p>${packShortcut(t)}`}${btn('cart',(offer?.use?'Prices & pantry':'View shopping list')+' '+ic('arrow'),'btn subtle wide')}${btn('compare',ic('swap',16)+'Compare grocery prices','btn dark wide')}${btn('shop',ic('search',16)+'Find a product','btn subtle wide')}</section>
 <section class="pacer"><div class="badge">${ic('Workouts',23)}</div><div><span class="eyebrow">${weekly?PaceWeek.title():'Today’s workout'}</span><h3>${PaceWeek.workoutName()}</h3><p>${PaceWeek.rest()?'Recovery':training.mins?training.mins+' min':'No time limit'} · ${placeName()}</p></div><button class="round" data-go="Workouts" aria-label="Open workout">${ic('arrow',19)}</button></section>
 <button class="textbtn save" data-do="privacy">${ic(saved||cloudPlan()?'check':'info',16)}${cloudPlan()?'Account sync · Manage saving':saved&&!PP.extras.length&&!PaceWeek.all().some(([i])=>meals[i].custom)?'Saved on this device':'Session only · Manage saving'}</button></aside></div>
 <p class="caution">Prices in USD. Dated listings can change. Unconfirmed prices and nutrition are estimates. Add taxes, tips or delivery in the shopping list. Food images are illustrations.</p>`
}

const excludes={peanut:'Peanuts',nuts:'Tree nuts',egg:'Eggs',dairy:'Dairy',soy:'Soy',sesame:'Sesame',wheat:'Wheat',fish:'Fish',shellfish:'Shellfish'}
const currentPlanPrefs=()=>p
const foodTags=PP.foods
const favorites=()=>[...new Set(meals.flatMap((m,i)=>m.brand&&!m.manualOnly&&!m.custom&&branch(i,p.area)?[m.brand]:[]))].sort()
function budgetCaption(f){
 const amount=Number(f.elements.budget.value),week=f.elements.period.value==='week',cart=f.elements.basis.value==='cart'
 const value=Math.floor(Math.round(amount*100)/(week?7:1))
 const title=amount>0&&amount<=10000?money(week?Math.round(amount*100/7):value)+' per day'+(week?' · weekly budget divided by 7':''):'Enter a food budget'
 if(week||PaceWeek.active()){
  f.querySelector('#basis-explainer').innerHTML='<b>'+title+'</b><p>Seven days share one checkout budget. I count full packages once, plus orders, fees and extras.'+(cart?'':' I also check the value of the portions you use.')+'</p>'
  return
 }
 f.querySelector('#basis-explainer').innerHTML='<b>'+title+'</b><p>'+(cart?'Budget for the whole shop. Buying a $4 bag today counts all $4, even if you save three quarters for later. Mark ingredients you already own in your shopping list.':'Budget for what you eat. If you use a quarter of a $4 bag today, only $1 counts. You still pay $4 at the store. Use the separate checkout limit to track that total.')+'</p>'
}
function cookingControls(x,weekly=true){
 const times=[[0,'Any length'],[20,'Up to 20 min'],[30,'Up to 30 min'],[40,'Up to 40 min']]
 const rhythm=[['balanced','Balanced'],['repeat','Repeat favorites'],['variety','More variety']]
 return '<div class="split">'+select('cookLimit','Time per recipe',times,x.cookLimit||0)+
  (weekly?select('rotation','Weekly menu',rhythm,x.rotation||'balanced'):'')+'</div>'+
  '<p class="fine">Time limits apply to home recipes.'+(weekly?' Choose Repeat favorites to reuse recipes and ingredients.':'')+'</p>'
}
function prefs(seed,near){
 const state=seed||currentPlanPrefs(),brands=near||favorites(),p=state
 modal('Personalize your plan',`<form id="prefs">
 <div class="hint">${PaceWeek.active()?'Changes rebuild all seven days.':'Choose Weekly for a seven-day plan.'} Grocery quantities cover everyone you cook for. Your targets are per person.</div>
 <h3>How much do you want to spend?</h3>
 <div class="split">${field('budget','Food budget ($)',(p.weekBudget&&PaceWeek.budget(p)<=1000000?PaceWeek.budget(p):p.budget)/100,.01,10000,.01)}${select('period','Budget period',[['day','Daily'],['week','Weekly']],p.weekBudget&&PaceWeek.budget(p)<=1000000?'week':'day')}</div>
 ${select('basis','What should this budget cover?',[['portion','Food eaten · partial packages'],['cart','Checkout · whole packages']],p.basis)}
 <div id="basis-explainer" aria-live="polite"></div>
 <label id="cap-field" ${p.basis==='cart'?'hidden':''}>Checkout limit ($, optional)<input name="checkoutCap" type="number" step=".01" min=".01" max="10000" inputmode="decimal" value="${p.checkoutCap?p.checkoutCap/100:''}"></label>
 <p class="fine">Both include restaurant orders. Only your main budget guides meal selection. The extra checkout limit shows whether your basket fits.</p>
 ${p.skipRecipes?check('includeRecipes','yes','Include meal ingredients in checkout again',true):''}
 <h3>How do you usually eat?</h3>
 <div class="split">${select('style','Cooking preference',[['home','Cook at home'],['mix','One meal out'],['out','Two meals out']],p.style)}
 ${select('count','Eating occasions',[[2,'Lunch + dinner'],[3,'Three meals'],[4,'Three + snack']],p.count)}
 ${brands.length?select('favorite','Nearby restaurant · within 15 mi',[['Any','No preference'],...brands.map(n=>[n,n])],p.favorite):'<input type="hidden" name="favorite" value="Any"><p class="fine">Choose a location with supported nearby restaurants to set a favorite.</p>'}
 ${select('diet','Diet',Object.entries(PP.diets),PP.dietOf(p))}</div>
 ${cookingControls(p,PaceWeek.active())}
 <p class="fine">Pescatarian includes fish, eggs and dairy. Vegetarian includes eggs and dairy. Vegan uses plant ingredients. Carnivore uses meat, fish, eggs and dairy only. Check the package for other ingredients.</p>
 ${field('people','People eating home meals',p.people||1,1,20)}
 <fieldset><legend>What do you enjoy?</legend><div class="checks">${Object.entries(foodTags).map(([k,n])=>check('likes',k,n,p.likes.includes(k))).join('')}</div></fieldset>
 <p class="fine">Preferences help rank available recipes and local dishes. Selections depend on nearby menu coverage.</p>
 <details class="omit" ${p.skips?.length?'open':''}><summary>Foods I don’t like · exclude from suggestions</summary><div class="checks">${Object.entries(foodTags).map(([k,n])=>check('skips',k,n,p.skips?.includes(k))).join('')}</div></details>
 <fieldset><legend>Ingredients to skip</legend><div class="checks">${Object.entries(excludes).map(([k,v])=>check('avoid',k,v,p.avoid.includes(k))).join('')}</div></fieldset>
 <p class="fine">Ingredient preferences only. Packaged extras are separate. Always check labels and cross-contact with the vendor for allergies.</p>
 <h3>What are your daily targets?</h3>
 ${select('goal','Your goal',[['maintain','Maintain weight'],['muscle','Build muscle, maintain weight'],['gain','Gain weight & muscle'],['lose','Lose weight'],['recomp','Lose fat & build muscle']],p.goal)}
 <p class="fine">Enter your own goals or calculate an estimate below to fill both fields automatically.</p>
 <div class="split">${field('cal','Calories (kcal)',p.cal,1,20000)}${field('protein','Protein (g)',p.protein,1,1000)}</div>
 <div id="prefs-why">${whyTargets(p.cal,p.protein)}</div>
 ${estimatorFields()}
 <p class="fine">Targets are planning inputs. A registered dietitian can help you set individual goals. We look for meals within budget that fit your calorie and protein goals. Your preferred number of meals out may vary.</p>
 <p role="alert" class="error"></p>${submit('Build my day')}</form>`)
 $('#calc').querySelectorAll('input').forEach(e=>{e.required=false;e.autocomplete='off'})
 $('#prefs').noValidate=true
 if(p.activity!=null)$('#prefs').elements.level.value=p.activity
 activityForm($('#prefs'))
 budgetCaption($('#prefs'))
}
const dailyLevels=[
 ['Desk or classes','Mostly seated, routine chores and short walks.'],
 ['Some movement','Daily tasks plus about an hour of brisk walking or similar effort most days.'],
 ['On the move','Substantial time walking or doing moderate physical work throughout the day.'],
 ['Heavy sustained activity','Hours of demanding work, endurance training or comparable activity on most days.']
]
const activityInputs=['actMode','liftDays','liftMinutes','liftEffort','cardioDays','cardioMinutes','cardioEffort']
function activityControls(){
 const visits=[...Array(8)].map((_,i)=>[i,i?i+' day'+(i>1?'s':''):'None'])
 const duration=(name,minutes)=>select(name,'Minutes per day',[10,15,20,25,30,40,45,50,60,75,90,105,120,150,180].map(n=>[n,n+' min']),minutes)
 return '<section class="week-activity">'+select('actMode','How should I count activity?',[[0,'Whole week · one overall level'],[1,'Separate lifting & cardio']],0)+
  '<p id="activity-help">Count your whole day. Lifting several days a week does not automatically mean very active. Use the separate option for lifting with little or no cardio.</p>'+
  select('level','Overall activity',[['','Select a level'],...dailyLevels.map(([title],i)=>[i,activityLabels[i]+' · '+title])],'')+
  '<p data-level-hint></p><details class="activity-levels"><summary>Compare the four levels</summary>'+dailyLevels.map(([title,why],i)=>'<p><b>'+activityLabels[i]+'</b> · '+why+'</p>').join('')+'</details>'+
  '<div data-activity-parts hidden><div class="act-group"><b>'+ic('Workouts',17)+' Strength training</b><div class="split">'+select('liftDays','Lifting days per week',visits,0)+duration('liftMinutes',45)+'</div>'+
   select('liftEffort','Typical lifting effort',[[3.5,'Regular sets with rest'],[6,'Vigorous, sustained lifting']],3.5)+'</div>'+
  '<div class="act-group"><b>'+ic('run',17)+' Cardio</b><div class="split">'+select('cardioDays','Cardio days per week',visits,0)+duration('cardioMinutes',30)+'</div>'+
   select('cardioEffort','Typical cardio effort',[[3.8,'Moderate walk'],[4.8,'Brisk walk'],[7.5,'Jog or similar effort']],4.8)+'</div>'+
  '<p>Enter a typical week, excluding long breaks. Count each minute once. Leave cardio at None if you only lift.</p><p data-training-summary aria-live="polite"></p></div></section>'
}
function activityForm(f,values){
 if(!f?.elements?.actMode)return
 const el=f.elements
 if(values)for(const k of activityInputs)if(values[k]!=null)el[k].value=String(values[k])
 const separate=el.actMode.value==='1'
 f.querySelector('[data-activity-parts]').hidden=!separate
 f.querySelector('#activity-help').textContent=separate?'First choose a typical day outside of workouts. Exclude the lifting and cardio you’ll enter below.':'Include all movement and workouts. Gym frequency alone can overstate activity. Try separate estimates if you lift but do little cardio.'
 el.level.parentNode.firstChild.textContent=separate?'Daily life outside training':'Overall activity'
 f.querySelector('[data-level-hint]').textContent=el.level.value===''?'':dailyLevels[+el.level.value]?.[1]||''
 for(const key of ['lift','cardio']){
  const skip=!Number(el[key+'Days'].value)
  for(const part of ['Effort','Minutes'])el[key+part].parentNode.hidden=skip
 }
 f.querySelector('[data-training-summary]').textContent='Weekly totals · '+(+el.liftDays.value*+el.liftMinutes.value)+' min lifting · '+(+el.cardioDays.value*+el.cardioMinutes.value)+' min cardio'
}
document.addEventListener('input',e=>{
 const el=e.target
 if(!el.closest('#calc')||![...activityInputs,'level'].includes(el.name))return
 if(el.name==='actMode')el.form.elements.level.value=''
 activityForm(el.form)
})
const activityState=f=>Object.fromEntries(activityInputs.map(n=>[n,Number(f.elements[n].value)]))
function trainingEnergy(f,kg,v){
 const a=activityState(f)
 if(!a.actMode)return null
 // Approximate net energy above quiet time. This is a planning heuristic
 // shown separately from the published whole-day DRI calculation.
 const delta=k=>Math.round(kg*(a[k+'Effort']-1.3)*a[k+'Days']*a[k+'Minutes']/420)
 return {...a,baseline:v,lifting:delta('lift'),aerobic:delta('cardio')}
}
function activityBreakdown(t){
 if(!t)return ''
 const line=(label,n,days,minutes)=>'<span>'+label+' · '+(days?days+' × '+minutes+' min':'none')+'<b>+'+n+' kcal/day</b></span>'
 return '<div class="act-estimate"><strong>Daily average across the week</strong><span>Everyday life<b>'+t.baseline+' kcal/day</b></span>'+
  line('Lifting',t.lifting,t.liftDays,t.liftMinutes)+line('Cardio',t.aerobic,t.cardioDays,t.cardioMinutes)+'</div>'+
  '<p class="fine">Approximation using typical effort from the '+ext('https://pacompendium.com/conditioning-exercise/','2024 Adult Compendium')+'. METs describe effort relative to rest. We subtract quiet time (1.3 METs) from each activity, multiply by weight in kg and hours per week, then divide by 7. '+(t.liftDays?'Lifting uses '+t.liftEffort+' METs. ':'')+(t.cardioDays?'Cardio uses '+t.cardioEffort+' METs. ':'')+'Actual effort, rest and daily movement vary. Most applicable to adults 19–59. The baseline and exercise adjustment are an approximation. Don’t add these workouts again.</p>'
}
function estimatorFields(){return ` <details id="calc"><summary>Estimate my calories & protein</summary>
 <p>Optional for adults 19+ who lift regularly. Skip this during pregnancy or breastfeeding, or if you need clinical guidance. Measurements stay in this tab and aren’t saved with the plan.</p>
 <div class="split">${select('sex','DRI equation',[['','Select'],['F','Female'],['M','Male']],'')}${field('age','Age (years)','',19,120)}
 ${select('units','Measurement system',[[0,'US · inches / lb'],[1,'Metric · cm / kg']],0)}
 ${field('height','Height (inches)','',1,300,.1)}${field('weight','Weight (lb)','',1,1500,.1)}</div>
 ${activityControls()}
 ${btn('estimate','Calculate estimate','btn subtle wide')}<div id="result" role="status"></div>
 <p class="fine">${ext(refs.energy,'Health Canada equations')} · ${ext('https://pubmed.ncbi.nlm.nih.gov/28698222/','Protein research')} · 0.7 g/lb is an editable lifting target. Individual needs vary. Check your goals with a dietitian.</p></details>`}
function goalShift(goal,kg,cm,base){
 return goal==='gain'?300:goal==='lose'&&kg/(cm/100)**2>=25&&base>=2250?-250:0
}
function estimate(f=$('#prefs')){
 const d=new FormData(f),a=+d.get('age'),h=+d.get('height'),w=+d.get('weight'),metric=+d.get('units')
 const cm=metric?h:h*2.54,kg=metric?w:w*.45359237
 const good=d.get('sex')&&d.get('level')&&a>=19&&a<=120&&Number.isInteger(a)&&cm>=90&&cm<=260&&kg>=25&&kg<=400
 if(!good){f.dataset.estimate='changed';$('#result').textContent='Check equation, adult age, activity level and measurements in the selected units.';return}
 const baseline=energy(d.get('sex'),d.get('level'),a,cm,kg),activity=trainingEnergy(f,kg,baseline)
 const v=activity?Math.round((baseline+activity.lifting+activity.aerobic)/10)*10:baseline
 const goal=d.get('goal'),protein=Math.round((metric?kg/.45359237:w)*.7)
 const shift=goalShift(goal,kg,cm,v)
 const info=goal==='recomp'?'Body recomposition starts at estimated maintenance. Keep lifting progressively and review strength, fit and weight trends over several weeks.':goal==='lose'&&!shift?'No automatic reduction for these inputs. Discuss a suitable goal with a clinician.':shift?'This illustration uses '+(shift>0?'+':'')+shift+' kcal for your goal. Adjust it to your needs.':'Uses estimated maintenance calories.'
 f.elements.cal.value=v+shift
 f.elements.protein.value=protein
 f.dataset.estimate='applied'
 if(f.querySelector('#prefs-why'))$('#prefs-why').hidden=true
 f.ppEstimate={cal:v+shift,protein,kg,lb:kg/.45359237,cm,age:a,sex:d.get('sex'),level:+d.get('level'),base:v,shift,activity,goal}
 $('#result').innerHTML=`<strong>Applied ${v+shift} kcal · ${protein} g protein / day</strong>${activityBreakdown(activity)}${whyTargets(v+shift,protein,f.ppEstimate)}${info} Review your numbers before continuing. ${btn('targets','Review targets','textbtn')}`
}
function nutrients(f){return '<div class="macros">'+['kcal','protein','carbs','fat'].map((l,j)=>'<span><strong>'+Number(f[j].toFixed(1))+(j?' g':'')+'</strong>'+l+'</span>').join('')+'</div>'}
function amount(k,n){
 const g=goods[k],a=num(g[4]*n)
 return a+' '+g[5]+(a>1&&['egg','slice','cup','tortilla'].includes(g[5])?'s':'')
}
// Ingredient checks and the step cursor are temporary. Batch quantities
// are derived from the selected calendar, never added to the basket again.
function cook(j){
 const row=info(plan[j],p),{m,i,q}=row
 if(!m.items||m.brand)return
 const w=PaceWeek.snapshot(),times=[]
 if(w)w.days.forEach((day,k)=>day.forEach(([meal,size])=>{
  if(meal===i)times.push({when:PaceWeek.date(w,k),size})
 }))
 const sum=times.reduce((n,o)=>n+o.size,0)
 // Keep fractional quantities, abbreviations and punctuation together.
 const directions=recipeDirections(row).replace(/([.!?])\s+(?=[A-Z])/g,'$1\n').split('\n').filter(Boolean)
 let where=0,all=false
 modal('Cooking mode',`<div class="cook">
  <div class="current-dish">${photo(i)}<div><small>${slots(p)[j]} · about ${m.mins} min</small>
   <b>${m.n}</b><small>${portion(q)} per person · ${p.people} at home</small></div></div>
  ${times.length>1?`<label class="check"><input type="checkbox" id="cook-batch">Show quantities for all ${times.length} meals this week</label>
   <small>${times.map(o=>o.when+' × '+o.size).join(' · ')}</small>`:''}
  <div id="cook-list"></div>
  <div id="cook-step" aria-live="polite"></div>
  <div class="between cook-controls"><button type="button" class="btn subtle" data-cook="back">Back</button>
   <button type="button" class="btn dark" data-cook="next"></button></div>
  <p class="fine">${ext('https://www.foodsafety.gov/food-safety-charts/safe-minimum-internal-temperatures','Safe cooking temperatures')}${m.inspiration?' · '+ext(m.inspiration,'Recipe inspiration'):''}</p>
  ${btn('meal:'+j,'Back to recipe','textbtn')}
 </div>`)
 const back=$('[data-cook=back]'),next=$('[data-cook=next]')
 function ingredients(){
  const r=info([i,all?sum:q],p),ingredients=Object.entries(r.items)
  $('#cook-list').innerHTML=`<div class="between"><h3>Ingredients</h3><span id="cook-ready" role="status"></span></div>
   <p class="fine">${portion(r.q*p.people)} in total. ${all?'Times are for one meal. Plan extra time for a larger batch. ':''}${r.items.eggs%1?'Beat a whole egg to measure a partial egg.':''}</p>
   ${ingredientChanges(r)}
   ${ingredients.map(([key,n])=>`<label><input type="checkbox"><span>${goods[key][0]}<small class="prep-mini">${prepNote(key)}</small></span><b>${amount(key,n)}</b></label>`).join('')}`
  const count=()=>$('#cook-ready').textContent=document.querySelectorAll('#cook-list input:checked').length+' of '+ingredients.length+' ready'
  $('#cook-list').onchange=count;count()
 }
 function step(){
  const done=where===directions.length
  $('#cook-step').innerHTML=`<span class="eyebrow">${done?'Recipe complete':'Step '+(where+1)+' of '+directions.length}</span>
   <p>${done?'Divide into the planned portions. Refrigerate perishable leftovers in shallow containers within 2 hours, or 1 hour above 90°F. Freeze portions for later in the week. Reheat leftovers to 165°F.':directions[where]}</p>
   ${!done&&where===directions.length-1&&m.tip?'<small>'+m.tip+'</small>':''}`
  back.disabled=where===0
  next.textContent=done?'Back to meals':where===directions.length-1?'Finish recipe':'Next step'
 }
 if($('#cook-batch'))$('#cook-batch').onchange=e=>{all=e.target.checked;ingredients()}
 back.onclick=()=>{where=Math.max(0,where-1);step()}
 next.onclick=()=>{if(where===directions.length){dialog.close();return}where++;step()}
 ingredients();step()
}
function meal(j){
 const t=totals(plan,p),r=t.rows[j],{i,q,m}=r,b=m.brand?addr(i):null
 const g=m.brand?null:Object.entries(r.items).map(([k,v])=>[k,v,goods[k]])
 modal(slots(p)[j],`<div class="mealhead">${photo(i)}<div><h2>${m.n}</h2><p>${sourceOf(r)}</p><strong>${money(r.cost)}${r.incomplete?" + unpriced":""} · ${portion(q)}</strong></div></div>
 ${nutrients(r.facts)}${m.items&&!m.brand?btn('cook:'+j,ic('Meals',18)+'Start cooking mode','btn dark wide'):''}${m.brand?'<p>'+m.how+'</p>':`<section class="hint"><h3>Cooking method · about ${m.mins} min</h3><p class="fine">Quantities below already include ${portion(q)} × ${p.people} ${p.people===1?'person':'people'}. ${q*p.people>1?'Use a wide pan or cook in batches. ':''}${r.items.eggs%1?'For fractional eggs, beat a whole egg and measure the share.':''}</p>${ingredientChanges(r)}<ol>${recipeDirections(r).split(/\. (?=[A-Z])/).map(s=>'<li>'+s.replace(/\.$/,'')+'.</li>').join('')}</ol>${m.tip?'<p class="fine">'+m.tip+'</p>':''}<p class="fine">Nutrition per person · ${ext('https://www.foodsafety.gov/food-safety-charts/safe-minimum-internal-temperatures','Safe cooking temperatures')}${m.inspiration?' · '+ext(m.inspiration,'Recipe inspiration'):''}</p></section>`}
 ${m.brand?`<div class="panel"><b>${m.brand} · ${b.addr}</b><p>${b.link&&!b.link.includes('google.com/maps')&&!b.link.includes('openstreetmap.org')?ext(b.link,'Official site')+'<br>':''}${m.custom&&!b.factNote?'Entered by you':priceMeta({...m,branch:{...b,factNote:b.factNote||(i===3?'Chipotle portion calculation':'Nutrition source')}})}${p.prices[PP.priceKey(i,p)]!=null?'<br>Your price override is active.':''}</p>
 <form id="price" data-index="${i}">${field('cost','Your price for one order ($)',r.cost/100,0,2000,.01)}<button class="btn subtle">Update price</button></form></div>`:
 `<div class="between"><h3>Ingredients</h3>${btn('cart','Edit prices','textbtn')}</div>${g.map(([k,v,x])=>`<details class="ing"><summary>${x[0]} · ${amount(k,v)} · ${PP.noPrice(k,p)?'Unpriced':money(Math.round(price(k,p)*v/PP.packYield(k,p)))}</summary>
  <p class="fine">${prepNote(k)}</p>
 <p class="packdetail"><b>${purchaseName(k)}</b><br>${PP.noPrice(k,p)?'Price missing':money(price(k,p))+' per package'} · ${Math.ceil(v/PP.packYield(k,p))} needed for this recipe</p>
 ${nutrients(x.slice(6,10).map(n=>n*v/p.people))}<p>${x[11]?'Approximate nutrition':'Label-based nutrition'} · ${purchaseSource(k)}${x[12]?' · '+ext(x[12],'Nutrition label'):''}</p>
  ${!p.avoid.length&&!p.pantry.includes(k)&&t.basket[k]?btn('packs:'+k,'Compare sizes','btn subtle'):''}
  ${Object.keys(m.items).map(orig=>usedIngredient(i,orig)===k&&orig===k&&PP.alternative(i,orig,p)?btn('ingredient:'+i+':'+orig,'Swap for '+goods[PP.alternative(i,orig,p)][0].toLowerCase(),'btn subtle'):'').join('')}</details>`).join('')}
 ${p.avoid.length?'<p class="fine">Ingredient substitutions are off while exclusions are active. Verify labels with the store.</p>':''}
  <form id="portion"  data-index="${j}">${select('q','Portion size',PP.sizes.map(x=>[x,portion(x)]),q)}<button class="btn subtle">Set size</button></form>`}
 <p class="fine">Nutrition may vary by serving. Confirm ingredients with the vendor. ${m.brand?'Standard order before tax or extras.':'Prices are prorated by label servings. Photos illustrate the dish. Follow the ingredient amounts above.'}</p>
 ${btn('swap:'+j,ic('swap')+'Swap this meal','btn dark wide')}`)
}
function swap(j){
 const weekly=PaceWeek.active(),cap=weekly?PaceWeek.budget(p):p.budget,label=slots(p)[j]
 const original=info(plan[j],p),prior=totals(plan,p),reprice=PaceStores.calculator(p,PaceWeek.trip())
 const priceOf=raw=>{
  const a=weekly?reprice(raw):raw
  const cost=weekly?a.checkout:a.used
  const unknown=!!(a.storeFallback||(weekly||p.basis==='cart'?a.unpriced||a.missing:a.portionMissing))
  return {cost,unknown,fallback:a.storeFallback}
 }
 const start=priceOf(weekly?PaceWeek.basket():prior),gapsAtStores=PaceWeek.quoteGaps(p)
 // Rank each serving using the complete basket. A new recipe may share
 // ingredients with other days or need another whole package.
 const all=PaceWeek.all().slice(),target=PaceWeek.index()*p.count+j
 const near=(a,b,min)=>Math.abs(a-b)/Math.max(Math.abs(b),min)
 const dishes=choices(label,p).filter(i=>!plan.some(([used])=>used===i)).map(i=>{
  const choices=meals[i].brand?[1]:label==='Snack'?PP.sizes.filter(q=>q<=1):PP.sizes
  const options=choices.map(q=>{
   const day=totals(plan.map((r,k)=>k===j?[i,q]:r),p)
   all[target]=[i,q]
   const quote=priceOf(weekly?totals(all,p,PP.extras):day)
   const [cal,protein]=day.facts,over=Math.max(0,quote.cost-cap)
   const row=day.rows[j],unpriced=quote.unknown||row.incomplete
   const gaps=row.facts.map((v,k)=>near(v,original.facts[k],[250,20,24,10][k]))
   const priceGap=near(row.cost,original.cost,250)
   const localGap=Object.keys(row.items||{}).some(k=>gapsAtStores.has(k))
   const similar=!over&&!unpriced&&!original.incomplete&&priceGap<=.2&&gaps.every((g,k)=>g<=[.15,.2,.25,.25][k])
   const overBy=over
   const basketChange=quote.cost-start.cost
   const mismatch=.95*gaps[0]+.85*gaps[1]+.22*gaps[2]+.22*gaps[3]+.45*priceGap
   const fit=1.85*near(cal,p.cal,300)+(protein<p.protein?2.2:.35)*near(protein,p.protein,20)
   const penalty=(localGap? .55:0)+(unpriced?100:0)+(overBy?10+overBy/Math.max(cap,100)*10:0)+Math.max(0,basketChange)/Math.max(300,cap*.1)*.55
   const score=penalty+fit+mismatch*.54
   return {i,q,day,row,...quote,score,localGap,similar,nearScore:penalty+mismatch+fit*.25}
  })
   const best=options.slice().sort((a,b)=>a.score-b.score)[0]
   const nearest=options.sort((a,b)=>Number(b.similar)-Number(a.similar)||a.nearScore-b.nearScore)[0]
   return {best,nearest}
 })
 const card=({i,q,day,row,cost,unknown,fallback,similar,localGap})=>{
  const delta=cost-start.cost,change=day.facts[1]-prior.facts[1]
  const value=fallback||start.fallback?'original store estimate':unknown||start.unknown?'incomplete price':delta<0?'save '+money(-delta):delta===0?'same cost':'add '+money(delta)
  return `<button data-do="pick:${j}:${i}:${q}" class="alternative">${photo(i)}<span>${similar?'<small class="pp-near">Similar nutrition &amp; price</small>':''}<b>${row.m.n}</b>
   <small>${sourceOf(row)} · ${portion(q)} · ${row.incomplete?'partial ':''}${money(row.cost)}${localGap?' · includes an estimated ingredient price':''}</small>
   <small>${Math.round(row.facts[0])} kcal · ${Math.round(row.facts[1])} g protein · ${Math.round(row.facts[2])} g carbs · ${Math.round(row.facts[3])} g fat</small>
   <small>Day · ${day.facts[0]} kcal · ${day.facts[1]} g protein${change?' ('+(change>0?'+':'')+change+' g)':''}</small>
   <small class="${cost>cap?'red':'green'}">${weekly?'Week':'Day'} ${money(cost)} · ${value}${cost>cap?' · over budget':''}</small></span>${ic('next')}</button>`
 }
 modal('Swap '+label.toLowerCase(),`<div class="swap-picker">
  <div class="current-dish">${photo(original.i)}<div><small>Current ${label.toLowerCase()}</small><b>${original.m.n}</b>
   <small>${Math.round(original.facts[0])} kcal · ${Math.round(original.facts[1])} g protein · ${Math.round(original.facts[2])} g carbs · ${Math.round(original.facts[3])} g fat · ${original.incomplete?'partial ':''}${money(original.cost)}</small></div></div>
   <p>Your other meals stay put. Best fit balances daily targets, similar portions and your ${weekly?'weekly checkout':p.basis==='cart'?'daily checkout':'portion budget'} of ${money(cap)}.</p>
   <div class="pp-switch"><button type="button" data-sort="fit" aria-pressed="true">Best fit</button><button type="button" data-sort="near" aria-pressed="false">Similar price &amp; macros</button></div>
   <details id="swap-guide" hidden><summary>How close is a match?</summary><small>Close matches fit your budget and stay within 15% for calories, 20% for protein and portion price, and 25% for carbs and fat. For small amounts, the minimum tolerances are 38 kcal, 4 g protein, 50¢, 6 g carbs and 2.5 g fat. Next closest options follow.</small></details>
  <div class="swap-filters"><label>Find a dish<input type="search" id="swap-search" placeholder="Food or ingredient" autocomplete="off"></label>
  ${select('swapOrder','Sort by',[['fit','Best fit'],['near','Similar price & macros'],['cost','Lowest cost'],['protein','Most protein'],['time','Quickest prep']],'fit')}</div>
  ${check('swapCap','yes','Only fully priced options within budget',false)}
  <div id="swap-count" role="status"></div><div id="swap-choices"></div>
  ${btn('prefs','Change preferences','textbtn')}</div>`)
 const box=$('.swap-picker')
 function filter(){
  const words=$('#swap-search').value.toLowerCase().trim().split(/\s+/)
  const sort=$('[name=swapOrder]').value,limit=$('[name=swapCap]').checked
  const rank=a=>sort==='near'?(a.similar?0:1000)+a.nearScore:sort==='protein'?-a.row.facts[1]:sort==='time'?a.row.m.mins??Infinity:sort==='cost'?a.unknown?Infinity:a.cost:a.score
   box.querySelectorAll('[data-sort]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.sort===sort)))
   $('#swap-guide').hidden=sort!=='near'
   const list=dishes.map(o=>sort==='near'?o.nearest:o.best).filter(a=>{
   if(limit&&(a.unknown||a.localGap||a.cost>cap))return false
   const text=[a.row.m.n,a.row.m.brand,...Object.keys(a.row.items).map(k=>goods[k][0])].join(' ').toLowerCase()
   return words.every(w=>text.includes(w))
  }).sort((a,b)=>rank(a)-rank(b)||a.score-b.score)
  $('#swap-count').textContent=list.length?(sort==='near'?(list.some(a=>a.similar)?list.filter(a=>a.similar).length+' close · ':'Closest available · '):'')+list.length+(list.length===1?' match':' matches')+' · tap to swap':'No matches. Try a different search or adjust the budget filter.'
  $('#swap-choices').innerHTML=list.map(card).join('')
 }
 box.addEventListener('click',e=>{const b=e.target.closest('[data-sort]');if(b){box.querySelector('[name=swapOrder]').value=b.dataset.sort;filter()}})
 box.addEventListener('input',filter);filter()
}
function ingredientSource(g){
 const outlet=g.shop||selectedMarket()
 const store=outlet?'<b>'+outlet.name+'</b> · '+outlet.addr+(p.groceryMode==='web'?' · retailer listing only':'')+'<br>':''
 if(g.retail){
  const q=g.retail
  return store+(q.manual?'Your shelf price':(q.url?ext(q.url,q.label):q.label)+' · '+q.day+(q.weight?' · variable weight':''))
 }
 if(g.unpriced)return store+'No listed store price'
 if(g.shop)return store+ext(freshLink(g.shop.shop,g.slug),g.product)+' · '+(quoteDates.get(listingId(freshLink(g.shop.shop,g.slug)))?.[1]||'2026-12-28')+(g.fdc?' · '+ext(fdcLink(g.fdc),'USDA label'):'')
 return g[10]?ext('https://www.target.com/p/-/A-'+g[10],'Target reference · estimated local price'):'Estimated price'
}
function cart(){
 const t=PaceWeek.basket(),offer=PaceWeek.active()?PaceStores.forWeek(t):null
 modal(PaceWeek.active()?'Weekly grocery list':'Shopping list',`${PaceWeek.active()?'<p class="wk-cart-note">Seven days combined · '+money(PaceWeek.budget(p))+' budget. Shared ingredients are added up before rounding to whole packages. Reference estimates can differ from shelf prices.</p>'+PaceStores.panel(offer,'cart')+(offer.use?'<p class="sp-note">Prices below are for the original store. Pantry changes update the store plan when you save.</p>':btn('weekShop','Shop with a checklist','btn dark wide')):''}<div class="cartActions">${btn('compare',ic('swap',17)+'Compare stores','btn dark')}${btn('staples','+ Add groceries','btn subtle')}</div>
 ${packShortcut(t)}${searchInvite()}${exactCart()}<p>${selectionLabel()} · ${p.people} at home. ${p.skipRecipes?'Recipe ingredients excluded.':'Check off items you have.'}${p.groceryMode==='web'?' Confirm these web prices at your branch.':''}</p>
 <form id="cart">
 ${Object.entries(t.basket).map(([k,v])=>{
  const g=goods[k],active=p.packageChoices?.[k],packs=Math.ceil(v/PP.packYield(k,p))
  return `<div class="pack"><div>${check('pantry',k,g[0],p.pantry.includes(k))}<small>Need ${amount(k,v)} · ${packs} × ${active?purchaseName(k):g[1]}${p.moreGroceries?.[k]?' · includes extras':''}${PaceWeek.active()&&!p.pantry.includes(k)&&!PP.noPrice(k,p)?' · '+money(packs*price(k,p))+' total':''}</small><small>${purchaseSource(k)}</small>
  ${g.shop&&!active?refreshButton('refreshGood:'+k,'Check price'):''}
  ${p.pantry.includes(k)||p.avoid.length?'':btn('packs:'+k,'Compare sizes','textbtn')}</div>
  <label><span class="sr">${g[0]} package price </span>$ <input name="cost_${k}" type="number" step=".01" min="0" max="2000" ${active?'readonly':''} ${g.unpriced?'':'required'} value="${PP.noPrice(k,p)?'':(price(k,p)/100).toFixed(2)}"></label></div>`
 }).join('')}
 <div class="fine">Checked items are in your pantry. Package counts use approximate yields. Price by weight and availability can vary.</div>
 <h3>Orders &amp; extras</h3>
 ${t.rows.filter(r=>r.m.brand).map(r=>`<div class="between"><span>${r.m.brand} · ${r.m.n}</span><b>${money(r.cost)}</b></div>`).join('')}
 ${PP.extras.map(x=>'<div class="between"><span>'+x.n+'</span><b>'+(x.cost==null?'Unpriced':money(x.cost))+'</b></div>').join('')}
 ${field('extras','Total tax, fees & tips ($)',p.fee/100,0,2000,.01)}
 <div class="macros" id="quote" aria-live="polite"></div>${submit('Update list')}</form>
 ${btn('stores','Find nearby groceries '+ic('next',14),'textbtn')}`)
 quote()
}
function quote(){
 const d=new FormData($('#cart')),prices={...p.prices},pantry=new Set(p.pantry)
 for(const [name,val] of d)if(name.startsWith('cost_')){
  const k=name.slice(5);pantry.delete(k)
  if(p.packageChoices?.[k])continue
  if(val===''){delete prices[k];continue}
  if(goods[k].unpriced||goods[k].retail?.manual||Math.round(+val*100)!==goods[k][2])prices[k]=Math.round(+val*100);else delete prices[k]
 }
 d.getAll('pantry').forEach(k=>pantry.add(k))
 const next={...p,prices,pantry:[...pantry],fee:Math.round(+d.get('extras')*100)}
 const t=PaceWeek.basket(next)
 $('#quote').innerHTML=(PaceWeek.active()?'<span>'+(PaceWeek.trip()?'Original list':'Weekly budget')+'<strong>'+capMessage(t)+'</strong></span>':'')+'<span>Portions<strong>'+money(t.portion)+(t.portionMissing?' + unpriced':'')+'</strong></span><span>Checkout<strong>'+money(t.checkout)+(t.missing||t.unpriced?'+ unpriced items':'')+'</strong></span>'
 return next
}

const clean=v=>String(v??'').replace(/[<>"&]/g,'').slice(0,95)
let extraCount=0,fetching=false,version=0,lastFetch=0
async function localSearch(){
 if(!spot||fetching||extraCount)return
 const msg=s=>{const el=$('#local-status');if(el)el.textContent=s}
 if(Date.now()-lastFetch<25000){msg('Please wait a moment between public map requests.');return}
 const [y,x]=origin().map(n=>Number(n).toFixed(3)),rev=version
 const query=`[out:json][timeout:18];(nwr["amenity"~"^(restaurant|fast_food|cafe)$"]["name"](around:2500,${y},${x});nwr["shop"~"^(supermarket|greengrocer|convenience|deli|bakery)$"]["name"](around:2500,${y},${x});nwr["leisure"="fitness_centre"]["name"](around:4000,${y},${x}););out center 750;`
 const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),26000)
 fetching=true;lastFetch=Date.now();msg('Checking the neighborhood…')
 try{
  const response=await fetch('https://overpass-api.de/api/interpreter',{method:'POST',credentials:'omit',body:new URLSearchParams({data:query}),signal:ctrl.signal})
  if(!response.ok)throw Error()
  const data=await response.json();if(rev!==version)return
  if(!Array.isArray(data.elements))throw Error()
  const start=places.length
  for(const obj of data.elements.slice(0,750)){
   const t=obj.tags||{},name=clean(t.name),{lat,lon}=obj.center||obj
   if(!name||!Number.isFinite(lat)||!Number.isFinite(lon)||!['node','way','relation'].includes(obj.type)||!Number.isSafeInteger(obj.id))continue
   const xy=[lat,lon],d=miles(xy),type=names[t.leisure==='fitness_centre'?0:t.shop?1:2]
   if(d>3||places.some(r=>r.type===type&&dist(r.xy,xy)<.11&&normalize(r.name).slice(0,7)===normalize(name).slice(0,7)))continue
   const address=[t['addr:housenumber'],t['addr:street'],t['addr:city']].filter(Boolean).map(clean).join(' ')||'See map pin'
   const link='https://www.openstreetmap.org/'+obj.type+'/'+obj.id
   const item={name,addr:address,town:clean(t['addr:city']),state:clean(t['addr:state']),type,d,xy,link,map:maps(xy.join(',')),key:'osm'+obj.id,osm:true,extra:true}
   if(type==='Restaurants'&&typeof t['website:menu']==='string'){
    try{const url=new URL(t['website:menu']);if(url.protocol==='https:'&&!url.username&&!url.password&&url.href.length<400)item.menuLink=url.href.replaceAll('&','&amp;').replaceAll('"','%22')}catch{}
   }
   if(type==='Gyms')item.gym=gyms.push([name,item.town||address,address,lat,lon,homepage(item),[],'OpenStreetMap listing. Confirm the equipment at this branch.'])-1
   item.id=places.length;places.push(item)
  }
  extraCount=places.length-start
  places.sort((a,b)=>a.d-b.d)
  if(view==='Nearby')render()
  if(!extraCount)msg('No additional listings found at this point.')
 }catch{if(rev===version)msg('Map service unavailable. The US directory still works offline.')}
 finally{fetching=false;clearTimeout(timer)}
}
const names=['Gyms','Groceries','Restaurants']
const seeds=gyms.slice()
let quotedOnly=false,national,ready=false,places=[],limit=15,needle='',placeLimit=18,spot=null
const normalize=v=>v.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]/g,'')
const stateNames='Alabama AL,Alaska AK,Arizona AZ,Arkansas AR,California CA,Colorado CO,Connecticut CT,Delaware DE,Florida FL,Georgia GA,Hawaii HI,Idaho ID,Illinois IL,Indiana IN,Iowa IA,Kansas KS,Kentucky KY,Louisiana LA,Maine ME,Maryland MD,Massachusetts MA,Michigan MI,Minnesota MN,Mississippi MS,Missouri MO,Montana MT,Nebraska NE,Nevada NV,New Hampshire NH,New Jersey NJ,New Mexico NM,New York NY,North Carolina NC,North Dakota ND,Ohio OH,Oklahoma OK,Oregon OR,Pennsylvania PA,Rhode Island RI,South Carolina SC,South Dakota SD,Tennessee TN,Texas TX,Utah UT,Vermont VT,Virginia VA,Washington WA,West Virginia WV,Wisconsin WI,Wyoming WY,District of Columbia DC,Puerto Rico PR'.split(',').map(s=>[normalize(s.slice(0,-3)),s.slice(-2).toLowerCase()]).sort((a,b)=>b[0].length-a[0].length)
const miles=coords=>dist(origin(),coords)
function origin(){return spot?.xy||[0,0]}
const city=()=>spot?.label||'your location'
function nearbyName(i){return meals[i].custom?'Your item':p.area>=0&&i<=5?areas[p.area][0]:addr(i)?.town||'Near you'}
function listLocation(){
 const rows=[],ref=origin(),close=([y,x])=>Math.abs(y/1e4-ref[0])<.8&&Math.abs(x/1e4-ref[1])<3
 function add(type,name,row,osm=false){
  const [lat,lon,street,town,state,url]=row,xy=[lat/1e4,lon/1e4],d=miles(xy)
  if(d>51)return
  const label=[street,town,state].filter(Boolean).map(clean).join(', ')
  const link=osm?'https://www.openstreetmap.org/'+url:url&&/^https:\/\/[a-z0-9.-]+\/[a-z0-9%._/-]*$/i.test(url)?url:''
  rows.push({state:clean(state),type:names[type],name:clean(name),addr:label||'Map location',town:clean(town),street:clean(street),xy,d,link,osm,key:lat+'x'+lon})
 }
 if(ready){
  for(const [cat,name,entries] of national.brands)for(const r of entries)if(close(r))add(cat,name,r)
  for(const r of OSM_CLUBS)if(close(r))add(0,'Planet Fitness',r,true)
 }
 mergePlaces(rows,ref)
 const known=[]
 for(const [id,slug] of [[1993,'seattle-washington-1993']]){
  const r=rows.find(v=>v.name==='Anytime Fitness'&&v.link.includes('/gyms/'+id+'/'))
  if(r){r.gear=[0,1,2,3,4,5];r.link='https://www.anytimefitness.com/locations/'+slug}
 }
 for(const r of rows)PaceClubs.identify(r)
 for(const [i,[name,sub,address,lat,lng,url]] of seeds.entries()){
  const d=miles([lat,lng]);if(d>51)continue
  known.push({name,addr:address+', MA',type:'Gyms',town:sub,link:url,xy:[lat,lng],d,seed:i,key:'verified'+i})
 }
 places=[...known,...rows.filter(r=>!known.some(k=>k.name===r.name&&dist(r.xy,k.xy)<.35))].sort((a,b)=>a.d-b.d)
 gyms.length=0
 for(const [id,r] of places.entries()){
  r.id=id
  r.map=maps(r.xy.join(','))
  if(r.type==='Gyms'){
   const g=r.seed!==undefined?seeds[r.seed]:[r.name,r.town||r.addr,r.addr,...r.xy,homepage(r),r.gear||[],r.gear?'The branch lists these options. Confirm access on arrival.':'No machine list on file for this branch. Confirm equipment at the club or tick what you have seen.',r.profile]
   r.gym=gyms.push(g)-1
  }
 }
 if(!gyms.length)gyms.push(['My gym','Manual equipment',spot?'No listed club within 50 miles':'Choose a location to find clubs',...ref,spot?maps('gym near '+ref.join(',')):'',[],'Choose the equipment available to you.'])
 PP.nearbyMenu.clear()
 for(const id of [3,4,5,9,10,11,12]){
  const r=places.find(r=>r.name===meals[id].brand&&r.d<=15)
  if(r)PP.nearbyMenu.set(id,menuFor(r,id))
 }
 populateMenus()
}
const offers={'Chipotle':[3],'Sweetgreen':[4,5],'Chick-fil-A':[9],'Taco Bell':[10],'Starbucks':[11,12]}
function menuFor(r,i){
 const tbl=({3:1,9:0,10:2})[i]
 if(i>=11)return {link:r.link||r.map,addr:r.addr,town:r.town,key:r.key,price:i===11?595:545,estimate:'Example price',nut:meals[i].nut}
 if(tbl!==undefined&&(i!==3||!areas.some(a=>r.town==='Boston'&&r.street===a[6]))){
  const local=pricesByState[tbl][r.state],national=[679,980,239]
  const source='https://drivethruindex.com/items/'+['chick-fil-a/grilled-chicken-sandwich','chipotle/chicken-bowl','taco-bell/bean-burrito'][tbl]
  return {link:r.link||r.map,addr:r.addr,town:r.town,key:r.key,price:local||national[tbl],estimate:(local?r.state:'US')+' typical price',nut:meals[i].nut||refs.chip,source}
 }
 const local=areas.findIndex(a=>r.town==='Boston'&&r.street===a[i===3?6:5])
 if(local>=0)return {...branch(i,local),key:r.key,town:r.town}
 const sample=branch(i,0)
 return {addr:r.addr,town:r.town,key:r.key,price:sample.price,link:r.link||r.map,source:sample.source,nut:sample.nut,estimate:'Boston reference'}
}
function areaPicker(){
 matches=[]
 modal('Where are you planning?',`<p>Find nearby gyms, groceries and restaurants across the United States. Search stays on this device.</p>
 <form id="loc"><label>City &amp; state or ZIP code<input id="town" autocomplete="off" maxlength="60" placeholder="Enter a city and state or ZIP"></label></form>
 <div id="matches" aria-live="polite"></div>
 ${btn('gps',ic('pin')+'Use my location once','btn subtle wide')}
 <p id="gpsmsg" role="status" class="fine">Your browser may use location services. Coordinates are used in this tab. Optional local map searches send a rounded point to Overpass. ZIP and city results use Census reference points.</p>
 <p class="fine">Changing areas rebuilds your plan. Custom menu items, personal prices, snacks and gym selections stay with the current area only.</p>`)
 if(!matchMedia('(pointer: coarse)').matches)$('#town').focus()
}
let matches=[]
// The Census can list multiple places with the same name in one state.
const sameName=new Set(),zipHints=new Map()
function nearbyZip(row){
 const id=row[2]+'x'+row[3]
 if(!zipHints.has(id)){
  let best=Infinity,zip=''
  const scale=Math.cos(row[2]/1e4*Math.PI/180)
  for(const [code,[y,x]] of Object.entries(national.zips)){
   const d=(row[2]-y)**2+((row[3]-x)*scale)**2
   if(d<best){best=d;zip=code}
  }
  zipHints.set(id,zip)
 }
 return zipHints.get(id)
}
function searchLocation(value=$('#town').value,out=$('#matches'),choose=false){
 let q=normalize(value)
 matches=[];out.innerHTML=''
 const state=stateNames.find(([s])=>q.length>s.length&&q.endsWith(s))
 if(state)q=q.slice(0,-state[0].length)+state[1]
 if(!ready){out.textContent='Loading the U.S. index…';return}
 if(!q)return
 if(/^\d+$/.test(q)){
  if(national.zips[q])matches=[{label:'ZIP '+q,xy:national.zips[q].map(n=>n/1e4)}]
  else {out.textContent=q.length<5?'Enter all five digits.':'ZIP not in the Census list. Try a city name.';return}
 }else{
  if(q.length<2)return
  const hits=national.places.filter(row=>row[4].startsWith(q))
  const rank=r=>r[4]===q?0:normalize(r[0])===q?(['bostonma','newyorkny','bloomingtonin','portlandor','miamifl','atlantaga','chicagoil','dallastx','seattlewa','washingtondc','anchorageak'].includes(r[4])?1:2):3
  hits.sort((a,b)=>rank(a)-rank(b)||a[0].length-b[0].length||a[1].localeCompare(b[1]))
  matches=hits.slice(0,9).map(r=>({label:clean(r[0])+', '+r[1]+(sameName.has(r[4])?' · near '+nearbyZip(r):''),xy:[r[2]/1e4,r[3]/1e4]}))
 }
 out.innerHTML=matches.map((v,i)=>choose?'<button type="button" class="area" data-start="city:'+i+'">'+v.label+ic('next',16)+'</button>':btn('city:'+i,v.label+ic('next',16),'area')).join('')||'No match. Try a ZIP code or a city with its two-letter state.'
}
function gps(after){
 const out=$('#gpsmsg'),tell=s=>out.textContent=s
 if(!navigator.geolocation||!ready){tell('Location unavailable. Try a city or ZIP code.');return}
 tell('Waiting for location permission…')
 navigator.geolocation.getCurrentPosition(({coords})=>{
  if(!dialog.open||!out.isConnected)return
  const xy=[coords.latitude,coords.longitude]
  if(!national.places.some(r=>dist([r[2]/1e4,r[3]/1e4],xy)<140)){tell('Our current directory covers the US. Choose a US city or ZIP code.');return}
  setArea(-1,{label:'Current location',xy,gps:true})
  if(typeof after==='function')after()
 },e=>tell(e.code===1?'Location access is off. Enter your city or ZIP above, or allow location in your browser settings and try again.':'Location unavailable. Try typing a city or ZIP instead.'),{enableHighAccuracy:false,timeout:15000,maximumAge:60000})
}
function setArea(i,point=null,silent=false,stage=false){
 version++;extraCount=0
 if(point?.gps&&saved){saved=false;toast('Location is session-only. Your saved plan stays on this device.')}
 PaceDrive.clear();clearComparison();spot=point;p.area=i;variants=[];meals.length=coreCount;p.shop=0;PP.extras.length=0;p.prices={};p.fee=0
 filter='All';quotedOnly=false;training.gear={};training.swaps={};training.gym=0;training.done=[];limit=15;needle='';placeLimit=18
 listLocation();syncPurchases()
 if(!favorites().includes(p.favorite))p.favorite='Any'
 const hadWeek=PaceWeek.active()
 if(stage)PaceWeek.install(null)
 else if(hadWeek)PaceWeek.replaceArea()
 if(!PaceWeek.active())plan=plans(p)[0]||[]
 if(stage){render();return}
 update(silent?'':'Plan and places updated for '+city())
}
const credit=`Locations from ${ext('https://www.alltheplaces.xyz/','All The Places')} and © ${ext('https://www.openstreetmap.org/copyright','OpenStreetMap contributors')} (ODbL). Partial coverage. Check hours and availability.`
function nearby(){
 if(!spot)return heading('Nearby places','Choose a city, ZIP code or your current location to find stores, restaurants and gyms.',btn('area',ic('pin')+'Choose location','btn dark'))+menuShortcut()
 return heading('Nearby places','Straight-line estimates from '+city()+'.',btn('area',ic('pin')+'Change location','btn dark')+PaceRoute.link())+
 `<div class="filters">${['All',...names].map(f=>btn('filter:'+f,f,f===filter?'btn dark':'btn')).join('')}<input id="needle" type="search" maxlength="55" value="${clean(needle)}" placeholder="Search by name" aria-label="Search places by name"><select id="radius" aria-label="Search radius">${options([1,3,5,10,15,25,50].map(x=>[x,x+' miles']),limit)}</select></div>
 ${filter==='Gyms'?'':`<label class="check pricecheck"><input type="checkbox" id="priced" ${quotedOnly?'checked':''}>Show only places with local prices</label>`}
 ${filter==='Restaurants'||filter==='All'?menuShortcut():''}
 <div class="online"><div><b>Look beyond the chains</b><p id="local-status" class="fine" role="status">${extraCount?extraCount+' more listings added from OpenStreetMap.':fetching?'Checking the neighborhood…':'Optional. Sends a rounded location to Overpass to find food within 1.6 miles and gyms within 2.5 miles.'}</p></div>${extraCount?'':btn('expand','Search local map','btn subtle')}</div>
 <div class="fine">${credit}</div><div id="near-results">${placeCards()}</div>`
}
function placeCards(){
 const hits=places.filter(r=>(!quotedOnly||filter==='Gyms'||r.shop||r.store||r.quote||marketCount(r))&&r.d<=limit&&(filter==='All'||filter===r.type)&&normalize(r.name+' '+r.addr).includes(normalize(needle)))
 return `<div class="between results"><b aria-live="polite">${hits.length} ${hits.length===1?'location':'locations'}</b>${btn('maps','More on Maps '+ic('external',14),'textbtn')}</div><div class="places">`+
 hits.slice(0,placeLimit).map(r=>{
  const eat=r.type==='Restaurants',gym=r.type==='Gyms',items=eat?menuItems(r):[],b=items[0]?.branch
  const title=gym?(r.profile?'Use club equipment':'Equipment & routine'):eat?guideRows(r).length||items.length||r.quote||r.savedDishes?'View menu':'Find a similar dish':'Browse products'
  const action=(gym?'gear:':eat?'restaurant:':'market:')+(gym?r.gym:r.id)
  const quoted=r.quote?menuCount(r):r.shop?FRESH[r.shop][1].length:(r.store?.[5].length||0)+marketCount(r)
  return `<article class="panel place"><div class="between"><span class="badge">${ic(gym?'Workouts':eat?'Meals':'bag',23)}</span><b>${r.d<.1?'&lt;0.1':'~'+r.d.toFixed(1)} mi</b></div><h3><button data-do="${action}">${r.name}</button></h3><p>${r.addr}</p>
  ${quoted?'<span class="tagprice">'+quoted+' local price'+(quoted===1?'':'s')+'</span>':''}
  <div class="fine">${gym?gearSummary(r.gym):eat&&guideRows(r).length?menuNumber(guideRows(r).length)+' US nutrition entries · '+(archiveRow(guideRows(r)[0])?'Historical only':rowSource(guideRows(r)[0])==='listing'?'Nutritionix listing':'Chain guide available'):b?items[0].n+' · '+money(b.price)+' · '+quoteText(b):eat?r.quote?'Browse dated pickup prices for this branch.':r.inkwell?'Food menu and drink references.':'No verified menu. Use comparable foods or your own dish.':quoted?'Dated store listings. Stock may vary.':'Search product labels. Store prices unconfirmed.'}</div>
  <div class="links">${officialLink(r)}${btn('maps:'+r.id,'Map '+ic('pin',14),'textbtn')}</div>
  ${btn(action,title,'btn subtle wide')}</article>`
 }).join('')+'</div>'+(hits.length>placeLimit?btn('more','Show more','btn more'):'')+(!hits.length?'<div class="panel">No places match. Try a wider radius, clear filters or check Maps for other listings.</div>':'')
}
function custom(r,i){
 if(!plan.length){prefs();return}
 const item=meals[i],f=item?.facts||['','','','']
 if(meals.length>=baseMenuCount+60){modal('Menu full','<p>There is room for 60 personal entries this session. Reset your area to clear them.</p>');return}
 modal('Add from '+r.name,`<p>${r.addr} · ${officialLink(r,'Official site')}</p><form id="custom" data-place="${r.id}">
 <label>Item name<input name="name" required autocomplete="off" maxlength="65" value="${item?.n||''}"></label>
 <div class="split">${select('slot','Replace',slots(p).map((s,k)=>[k,s]).filter(([,s])=>s==='Lunch'||s==='Dinner'),slots(p).indexOf('Lunch'))}
 ${field('cost','Local price ($)','',0,2000,.01)}${['Calories (kcal)','Protein (g)','Carbs (g)','Fat (g)'].map((l,j)=>field('m'+j,l,f[j],0,9999,.1)).join('')}</div>
 ${confirmFood()}
 <p class="fine">One order. Confirm any prefilled values with this branch. ${cloudPlan()?'Selected orders sync with your account.':'Your entry applies to this session.'} Automatic plans keep your cooking preference.</p>
 <p role="alert" class="error"></p>${submit('Add to my plan')}</form>`)
}
async function loadPlaces(){
 const [directory]=await Promise.all([openCompressed(NATIONAL_DATA),loadMenus().catch(()=>{toast('The US menu library could not load. Reload to retry.')})])
 national=directory
 const placeNames=new Set()
 for(const row of national.places){
  row[0]=row[0].replace(/^Urban Honolulu$/,'Honolulu').replace(/(?:\/.*)? (?:metropolitan government|metro government|urban county|unified government|consolidated government).*$/,'').replace(/^Nashville-Davidson.*$/,'Nashville')
  if(row[0]==='Anchorage'&&row[1]==='AK')row.splice(2,2,...national.zips['99501'])
  row.push(normalize(row[0]+row[1]))
  if(placeNames.has(row[4]))sameName.add(row[4]);else placeNames.add(row[4])
 }
 ready=true
}

const gearFor=i=>training.gear[i]??gyms[i][6]
function gearSummary(i){
 const g=gearFor(i)
 const c=PaceClubs.get(gyms[i]?.[8])
 if(c)return PaceClubs.summary(c,g)+' · '+g.slice(0,4).map(n=>machines[n]).join(', ')+(g.length>4?' + '+(g.length-4)+' more':'')
 return g.length?(training.gear[i]?'Your list · ':'Club lists · ')+g.map(n=>machines[n]).join(', '):'Equipment unconfirmed · check at the club'
}
function gear(i){
 const [name,sub,address,,,url,known,note]=gyms[i]
 const club=gyms[i][8]
 modal(name+(club?' · '+PaceClubs.get(club).short:' · '+sub),`<p>${address} ${!club&&url&&!url.includes('google.com/maps')&&!url.includes('openstreetmap.org')?ext(url,'Official site'):''}</p>
 ${club?'':`<p>${note}</p><p class="fine">${known.length?'Listed by this club: '+known.map(k=>machines[k]).join(', ')+'.':'An empty list means unknown availability.'} Choose only equipment you can use today.</p>`}
 <form id="gear" data-index="${i}">${PaceClubs.picker(club,"machine",gearFor(i))}
 <p class="fine">${cloudPlan()?'Your equipment choices sync with your routine. Your club name stays here.':'Your checkmarks only affect this session and never change public listings.'} Unchecked machines stay out of the routine.</p>${submit('Use this gym')}</form>`)
}
const placeName=()=>training.place==='Home'?'At home':gyms[training.gym]?.[0]||'Gym'
function sources(){
 modal('Sources & assumptions',`<h3>Finding nearby places</h3><p>${credit} The national snapshot is from December 2026. It includes selected chains across all 50 states. Missing listings do not mean a place is closed or unavailable. Distances use ${ext('https://www.census.gov/geographies/reference-files/time-series/geo/gazetteer-files.2025.html','2025 Census reference points')} or a one-time device position. These measure direct distance. Store plans estimate round trips separately.</p>
 <p>Planet Fitness coordinates are adapted from OpenStreetMap. The separate club dataset is available as <a download="clubs.js" href="assets/clubs.js">clubs.js</a> under ${ext('https://opendatacommons.org/licenses/odbl/1-0/','ODbL 1.0')}. Additional Bloomington details use OpenStreetMap. Nationwide chain records use ${ext('https://www.alltheplaces.xyz/builds.html','All The Places')} (CC0). Check equipment at each club. Prefilled equipment is limited to BU FitRec and specific Anytime Fitness clubs in Melrose, Bloomington and Seattle.</p>
 <h3>Gas prices</h3><p>Regular gasoline uses the weekly ${ext('https://www.eia.gov/dnav/pet/pet_pri_gnd_a_epmr_pte_dpgal_w.htm','US Energy Information Administration survey')} in ten city areas and nine states and ${ext('https://usgasgauge.com/gas-price-data','US Gas Gauge')} estimates elsewhere. State data is adapted under ${ext('https://creativecommons.org/licenses/by/4.0/','CC BY 4.0')}. Within 15 miles of a covered city center in the same state, we use the city series. Elsewhere we use state, regional or national data in order of availability. Readings over two weeks old are excluded. Prices vary by station. Area boundaries come from the US Census Bureau.</p>
 <h3>Driving estimates</h3><p>Best trip compares the grocery checkout, round-trip gas and the value you set for driving and extra stops. Travel costs exclude tolls and shopping time common to every trip. Pace ranks trips on this device, then compares up to four complete routes for departure now. TomTom provides traffic. When its free routing allowance runs low or the service is unavailable, ArcGIS can check trips using live speeds where available and historical speeds otherwise. Powered by Esri. The one-time all-pairs option checks every pair of locations with the same departure time. Identical route results are reused for five minutes in this tab. Other estimates use standard speeds. Refresh before leaving. The Bloomington street graph uses © ${ext('https://www.openstreetmap.org/copyright','OpenStreetMap contributors')}, ${PACE_ROADS.day}. Download the <a download="btown-roads.js" href="assets/btown-roads.js">derived street data</a> under ${ext('https://opendatacommons.org/licenses/odbl/1-0/','ODbL 1.0')}. Outside coverage, rough estimates use 1.3 times the direct distance at 25 mph. Optional road checks use ${ext('https://routing.openstreetmap.de/about.html','OSRM from FOSSGIS')}. ${ext('https://www.openstreetmap.org/fixthemap','Fix the map')}. Confirm directions in a navigation app.</p>
 <h3>Grocery comparisons</h3><p>The grocery finder includes exact-package checks at participating branches. Walmart prices through Instacart depend on the store. We label imported cart prices separately and never substitute another location’s price. If a store has no verified offer, check the pickup location on Walmart.com before importing. A missing listing does not confirm a stockout. Product IDs, package sizes and counts are checked before comparing prices. The camera photo reader uses ZXing for JS under the Apache 2.0 license. Walmart locations use the ${ext('https://www.fns.usda.gov/snap/retailer-locator','USDA SNAP Retailer Locator')}. Local offers match a store and package on ALDI’s online shop, Instacart for Kroger, or Fresh Thyme. Historical store prices from Open Prices are matched by barcode and pack, excluding sales. The separate Walmart, Kroger and ALDI web totals use retailer pages. Each item links to its source. The initial price snapshot was collected December 28, 2026. Online prices can include markups. Store selection, membership offers, substitutions, produce weights, availability and checkout fees can change the final cost. Manual prices take priority. Missing items are excluded from subtotals.</p>
 <h3>Food &amp; price sources</h3><p>Selected Bloomington pickup prices from ${ext('https://drivethruindex.com/prices/indiana/bloomington','Drive Thru Index')} and ${ext(freshLink(215),'Fresh Thyme East')} / ${ext(freshLink(209),'West')} listings, checked Dec 28, 2026. Prices are before taxes and extras. Manual checks can use a cached result for six hours. Confirm prices and availability before traveling. Other cities may show restaurant estimates based on state, national or Bloomington prices. Target links are reference products, not local inventory.</p>
 <p>${ext(inkSite,'Inkwell’s menu')} lists food. The ${ext(inkHistory,'older downtown listing')} is a reference for drinks and selected prices. Inkwell nutrients and other prices are estimates. Many pickup rows have prices only. Add nutrition from the restaurant or choose a similar item and review the serving before counting it. Menus pasted here stay in memory in this tab.</p>
 <p>Restaurant sources include ${ext(refs.chip,'Chipotle')}, chain nutrition pages and historical ${ext(sourceNY,'NYC MenuStat')} estimates. The US menu library is a snapshot. Chain guides include restaurant pages and menus linked by the restaurant. Standalone Nutritionix listings are third-party references. Recent menus use 2025 or newer sources. A guide date does not guarantee the item is still offered. Labels show the guide year or retrieval year and link to the source. MenuStat entries from 2017–18 are historical. National records do not confirm local availability or pricing. A menu match uses a single standard serving. Size, customizations and recipes can change. Food labels come from the Oct 2026 ${ext('https://fdc.nal.usda.gov/download-datasets/','USDA FoodData Central')} branded extract, with nutrients scaled to serving weight. Product sizes and ingredients change. Review the package for allergies.</p>
 <p>Additional US prices from ${ext('https://prices.openfoodfacts.org/','Open Prices')} by Open Food Facts contributors, linked by barcode. Some locations have no reports. Selected Bloomington records © ${ext('https://www.openstreetmap.org/copyright','OpenStreetMap contributors')}. Adapted extracts under ${ext('https://opendatacommons.org/licenses/odbl/1-0/','ODbL 1.0')}: <a href="assets/openprices.js" download>price records</a> and <a href="assets/bloomington.js" download>places</a>.</p>
 <h3>How recommendations work</h3><p>We compare combinations of available meals. We prioritize staying within budget, then consider cooking preferences, favorite restaurant, calories, protein and portions. The generator offers full restaurant orders and variable home servings. You can override its picks. Targets are examples until you change them. ${ext(refs.energy,'Adult energy equations')}.</p>`)
}
function privacy(){
 modal('Privacy & reset',`${globalThis.PaceAccount?.privacy()||''}<p>Your plan runs on this device. GitHub Pages receives web requests, including your IP address, when you load this site. The built-in place directory works offline. Barcode photos are decoded in your browser with ZXing. Product searches and Walmart cart imports run on this device. Pasted cart text is never sent to the price service. Confirmed product names, quantities and prices are included in the plan you choose to save. Search local map sends your location rounded to three decimals and your network address to Overpass only when selected. That map request excludes nutrition and budget inputs. External links open other providers. A Walmart search link includes the selected product name and package. Pasted receipt text stays in this tab. Only a confirmed amount and its date are used as a price. Map searches share the displayed area or destination with Apple Maps or Google Maps. Fuel matching happens on your device using a national download. Online driving checks are optional. ${PaceRoads.disclosure()} You can request one check or enable automatic checks on your weekly plan. Turn them off in the route planner. Route results stay in this tab. A round-trip Google Maps link shares a similarly rounded start and your selected stops when opened. Packaged-food search downloads a static list of labels on first use. Your queries stay in the browser. The GitHub Pages copy uses a menu and price snapshot. Live price checks and Google sign-in are available on the Cloudflare app. Guest plans stay on the site where you saved them.</p>
 <p>${cloudPlan()?'Your guest copy is separate.':saved?'Guest saving is on.':'Guest saving is off.'} Optional guest saving remembers your seven-day calendar, shopping checkmarks, store plan, gas and time settings, automatic route preference, radius and entered store prices for the list, scheduled training days, shopping list, chosen products, store prices, budget, targets, filters, standard meals, grocery prices, pantry and selected city or ZIP in this browser. Anyone with this browser profile may see them. Precise GPS, body measurements, custom dishes, additional items and workout progress are excluded. Pace AI setup keeps location lookups, the optional calculator and quick choices on your device. Voice is optional. Recording starts when you tap the microphone and allow access. Transcribe sends just that clip to Cloudflare Workers AI for English speech recognition. Plate &amp; Pace does not store recordings or add transcripts to your account. Review the text before sending. In device-only and guided modes the mic requires installed offline speech recognition. Send to AI shares your setup reply and the step name with Cloudflare Workers AI. On-device setup and guided chat work without the model. Optional AI chat sends your message, up to two recent exchanges and a short summary of your meal and workout plan to Cloudflare Workers AI when you send. You can inspect the summary before sending. Keep private details out of messages. We keep chat in memory until you close it. The app does not save a chat log. A temporary request limit uses your network address. In guest mode, choose whether to keep checkmarks in Meal progress and workout logs in Workout history.</p>
 ${cloudPlan()?'':spot?.gps||PP.extras.length||PaceWeek.all().some(([i])=>!!meals[i].custom)?'<p class="notice">GPS sessions, custom meals and extra items stay in this tab. A previously saved plan stays unchanged. Choose a city and built-in dishes to enable saving.</p>':btn('save',saved?'Stop saving and clear saved copy':'Save on this device','btn dark wide')}
 ${cloudPlan()?'':btn('reset','Reset plan and delete stored data','btn wide')}`)
}

function replan(){if(PaceWeek.active()){PaceWeek.refit(false);return}variants=[];const a=plans(p)[0];if(a)plan=a}
function rebuild(){variants=[];update('Updated your plan')}
function changePlan(){
 if(PaceWeek.active()){PaceWeek.refit(true);return}
 variants=plans(p).filter(x=>totals(x,p).used<=p.budget)
 const id=arr=>arr.map(x=>x[0]).sort().join()
 
 const fit=variants.filter(a=>Math.abs(totals(a,p).facts[0]-p.cal)<p.cal*.05&&totals(a,p).facts[1]>=p.protein*.97&&a.filter(([j])=>meals[j].brand).length===plan.filter(([j])=>meals[j].brand).length)
 const list=fit.length>1?fit:variants.filter(a=>Math.abs(totals(a,p).facts[0]-p.cal)<p.cal*.10&&totals(a,p).facts[1]>=p.protein*.9)
 if(!list.length||list.length===1&&id(list[0])===id(plan)){toast('No other mix fits your budget. Try a swap or edit preferences.');return}
 const at=list.findIndex(v=>id(v)===id(plan))
 plan=list[(at+1)%Math.min(list.length,12)];update('New combination ready')
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return
 if(b.dataset.go){if(b.dataset.go==='Shop'){shoppingSearch(shopQuery);return}go(b.dataset.go);return}
 if(!b.dataset.do)return
 const [act,x,y]=b.dataset.do.split(':'),i=Number(x),j=Number(y)
 switch(act){
 case 'roadPick':PaceRoute.show();break
 case 'rdStart':PaceRoute.start();break
 case 'rdCity':PaceRoute.pickCity(i);break
 case 'rdGPS':gps(PaceRoute.show);break
 case 'rdRemove':PaceRoute.remove(i);break
 case 'driveMatrix':PaceDrive.check(b,i,true);break
 case 'driveLookup':PaceDrive.check(b,i);break
 case 'driveReset':PaceDrive.update(null,!!b.closest('#rd-pick'));break
 case 'driveTrial':PaceDrive.applyTrial(x);break
 case 'splitStores':if(saveListDraft())PaceStores.open(i);break
 case 'splitWalk':if(saveListDraft())PaceStores.open(undefined,true);break
 case 'splitApply':PaceStores.apply(i);break
 case 'splitReset':PaceStores.apply(null);break
 case 'weekPlan':PaceSetup.open();break
 case 'weekShop':if(saveListDraft())PaceWeek.shopping();break
 case 'weekSchedule':PaceWeek.editDays();break
 case 'weekView':PaceWeek.show();break
 case 'reload':location.reload();break
 case 'close':dialog.close();break
 case 'expand':localSearch();break
 case 'coach':PaceAI.open(x==='training');break
 case 'log':Journal.log(x);break
 case 'history':Journal.history();break
 case 'prefs':prefs();break
 case 'estimate':estimate(b.closest('form'));break
 case 'targets':$('#calc').open=false;b.closest('form').elements.cal.focus();break
 case 'balance':
  if(plan.some(([i])=>meals[i].custom)&&!confirm('Refit replaces your hand-picked meals. Keep going?'))break
  if(PaceWeek.active()){PaceWeek.refit(false);break}replan();update('Refitted meals to your budget and targets');break
 case 'meal':meal(i);break
 case 'cook':cook(i);break
 case 'swap':swap(i);break
 case 'pick':MealProgress.choose(i,j,Number(b.dataset.do.split(':')[3]));break
 case 'revertMeal':MealProgress.revert();break
 case 'intake':MealProgress.show();break
 case 'rememberMeals':MealProgress.save();break
 case 'ate':case 'ateSnack':{
  const fromModal=!!b.closest('.intake')
  MealProgress.toggle(i,act==='ateSnack')
  if(fromModal){MealProgress.show();$('#dialog [data-do="'+b.dataset.do+'"]')?.focus({preventScroll:true})}
  break
 }
 case 'shuffle':changePlan();break
 case 'nutrition':{
  const t=totals(plan,p)
  modal('Nutrition breakdown',nutrients(t.facts)+t.rows.map(r=>'<h3>'+r.m.n+'</h3>'+nutrients(r.facts)).join('')+PaceWeek.extras().map(r=>'<h3>'+r.n+'</h3>'+nutrients(r.facts)).join('')+'<p class="fine">Rounded estimates. The daily sum uses unrounded portions.</p>'+btn('prefs','Edit daily targets','btn subtle wide'));break}
 case 'cart':cart();break
 case 'packs':if(saveListDraft())packPicker(x);break
 case 'applyPack':applySize(x,j);break
 case 'ingredient':ingredientOptions(i,y);break
 case 'acceptIngredient':ingredientOptions(i,y,true);break
 case 'shop':shoppingSearch();break
 case 'shopNear':shoppingSearch($('#product')?.value||'',venue);break
 case 'stockTag':setProductQuery(b.textContent.trim());break
 case 'stockClear':setProductQuery('');break
 case 'moreStock':pageSize+=24;listProducts();break
 case 'inspect':if(shopMatches[i])inspectPack(shopMatches[i].k);break
 case 'wmImport':openWalmart(i);break
 case 'scanPhoto':$('#scanFile').click();break
 case 'openOutlet':pickOutlet(i);break
 case 'buyView':if(saveListDraft())inspectPack(x);break
 case 'plusBuy':changeCount(x,1);break
 case 'minusBuy':changeCount(x,-1);break
 case 'discardBuy':changePurchase(shopPick,0);update('Removed from your list');break
 case 'customPack':customPack();break
 case 'nearQuotes':batchCheck();break
 case 'oneQuote':batchCheck(i);break
 case 'receipt':receiptInput(i);break
 case 'backProduct':inspectPack(shopPick);break
 case 'fillCost':{const inp=$('#receiptCost [name=dollars]');inp.value=(i/100).toFixed(2);editCost(inp);break}
 case 'resetShelf':applyShelfPrice(places.find(v=>v.id===i),shopPick,null);render();inspectPack(shopPick);break
 case 'compare':compareOpen(i);break
 case 'jumpDeal':jumpToDeal(i,y);break
 case 'compareBranch':if($('#chooseBranch').value!=='')displayStore(+$('#chooseBranch').value);else $('#chooseBranch').focus();break
 case 'backMeals':go('Meals');break
 case 'shelf':editBranch(i);break
 case 'staples':if(saveListDraft())basketEdit();break
 case 'useBasket':chooseMarket(i,y);break
 case 'checkStore':checkMarket(i);break
 case 'refreshList':checkList();break
 case 'sources':sources();break
 case 'account':PaceAccount.open();break
 case 'privacy':privacy();break
 case 'save':if(cloudPlan())break;if(saved){try{localStorage.removeItem(key)}catch{toast('Use browser settings to remove site data.');break}}saved=!saved;if(!saved)MealProgress.forget();update(saved?'Saving enabled':'Saved copy removed');break
 case 'reset':if(cloudPlan())break;if(confirm('Clear the plan, personal choices and locally saved copy?')){
  try{localStorage.removeItem(key);Journal.clear()}catch{toast('Use browser settings to remove site data.');break}
  location.reload()
 }break
 case 'area':areaPicker();break
 case 'gps':gps();break
 case 'city':if(matches[i])setArea(-1,matches[i]);break
 case 'stores':case 'gyms':quotedOnly=false;filter=act==='stores'?'Groceries':'Gyms';needle='';placeLimit=18;go('Nearby');break
 case 'filter':filter=x;placeLimit=18;render();break
 case 'more':placeLimit+=18;$('#near-results').innerHTML=placeCards();break
 case 'gear':gear(i);break
 case 'menus':openMenus();break
 case 'allChains':openMenus(true);break
 case 'everySource':$('#dialog [name=directorySource]').value='';searchMenus();break
 case 'chain':openChain(i);break
 case 'backMenu':restaurant(menuVenue,menuReturn);break
 case 'clearDishes':restaurant(menuVenue,{source:''});break
 case 'serving':selectServing(i);break
 case 'similarServing':selectServing(i,true);break
 case 'restaurant':restaurant(places.find(r=>r.id===i));break
 case 'pasteMenu':pasteMenu(places.find(r=>r.id===i));break
 case 'moreDishes':menuLimit+=36;redrawMenu(false);break
 case 'custom':custom(places.find(r=>r.id===i),j);break
 case 'refreshGood':refreshProduct(b,x);break
 case 'refreshMeal':refreshRestaurant(b);break
 case 'refreshItem':refreshProduct(b);break
 case 'order':chooseOrder(i);break
 case 'market':market(places.find(v=>v.id===i));break
 case 'quick':$('#product').value=['Doritos','AriZona','protein bar'][i];showProducts();break
 case 'backMarket':market(venue);break
 case 'food':chooseFood(i);break
 case 'other':customSnack();break
 case 'maps':mapsFor(places.find(v=>v.id===i));break
 case 'remove':PP.extras.splice(i,1);rebuild();break
 case 'useShop':{
  if(nearShop?.shop!==i&&Object.keys(goods).some(k=>p.prices[k]!=null)&&!confirm('Change stores and clear your edited grocery prices?'))break
  if(nearShop?.shop!==i){
   groceryEdits();PaceWeek.setTrip(null);delete p.packageChoices;delete p.weekAuto;delete p.groceryStore;delete p.groceryMode;delete p.checkedPrices;p.shop=i
   for(const k of Object.keys(goods))delete p.prices[k]
   nearShop=places.find(x=>x.shop===i);setShoppingSource();syncPurchases()
   variants=[];persist();render()
  }
  cart();break
 }
 case 'phase':if(PaceWeek.active()){PaceWeek.advance();break}if(training.split==='full'||training.phase)training.visit=((training.visit||0)+1)%cycleSize(training);training.phase=1-training.phase;training.done=[];Journal.persist();render();$('.session').scrollIntoView({block:'start'});break
 case 'lift':workoutAdjust(x);break
 case 'routinePrefs':setupRoutine();break
 case 'again':training.done=[];Journal.persist();render();break
 case 'local':quotedOnly=false;filter='Restaurants';needle='';placeLimit=18;go('Nearby');break
 }
})
document.addEventListener('input',e=>{
 PaceRoute.handle(e)
 const el=e.target
 if(el.closest('#shelf-size'))sizePreview()
 if(el.id==='town')searchLocation()
 if(el.id==='dish')redrawMenu()
 if(el.id==='menuSearch')searchMenus()
 if(el.id==='findServing')showServings()
 if(el.closest('#order')&&/^fact[0-3]$/.test(el.name)){
  const v=[0,1,2,3].map(i=>el.form.elements['fact'+i].valueAsNumber)
  $('#macroPreview').innerHTML=v.every(Number.isFinite)?nutrients(v):''
  if($('#matchStatus'))$('#matchStatus').textContent='Using your edited nutrition values.'
 }
 if(el.id==='product')showProducts()
 if(el.id==='stockQuery'){
  shopQuery=el.value;pageSize=20;clearTimeout(shopTimer);shopTimer=setTimeout(listProducts,120)
 }
 if(el.closest('#receiptCost'))editCost(el)
 if(el.closest('#addfood')){
  const f=el.form
  if(el.name==='quantity'&&el.value!=='custom')f.elements.servings.value=el.value
  if(el.name==='servings')f.elements.quantity.value='custom'
  servingFacts()
 }
 if(el.id==='needle'){needle=el.value;placeLimit=18;$('#near-results').innerHTML=placeCards()}
 if(el.closest('#cart'))quote()
 if(el.closest('#prefs')){
  const form=el.form
  if(['budget','period','basis'].includes(el.name))budgetCaption(form)
  if(el.name==='likes'||el.name==='skips'){
   const other=form.querySelector('input[name='+(el.name==='likes'?'skips':'likes')+'][value="'+el.value+'"]')
   if(el.checked&&other)other.checked=false
  }
  if(el.name==='basis'){$('#cap-field').hidden=el.value==='cart';form.elements.checkoutCap.disabled=el.value==='cart'}
  if(['cal','protein'].includes(el.name)){
   delete form.dataset.estimate;$('#result').textContent='Your manual targets will be used.'
   const cal=+form.elements.cal.value,protein=+form.elements.protein.value
   if($('#prefs-why')){$('#prefs-why').hidden=false;$('#prefs-why').innerHTML=cal&&protein?whyTargets(cal,protein,null):''}
  }else if(el.closest('#calc')||el.name==='goal'){
   if(form.dataset.estimate){form.dataset.estimate='changed';$('#result').textContent='Your inputs changed. Build my day will recalculate both targets.'}
   else $('#result').textContent=''
  }
 }
})
document.addEventListener('change',e=>{
 if(e.target.name==='packItem'){packPicker(e.target.value);return}
 const el=e.target
 if(el.name==='section'||el.name==='dishSource')redrawMenu()
 if(el.name==='directoryCategory'||el.name==='directorySource')searchMenus()
 if(el.name==='reference')chooseReference(el.value)
 if(el.name==='sex'&&el.value&&el.form?.elements.figure)el.form.elements.figure.value=el.value==='F'?'Female':'Male'
 if(el.name==='units'){
  const metric=el.value==='1'
  for(const n of ['height','weight']){
   const inp=$('#calc [name='+n+']')
   inp.value='';inp.parentNode.firstChild.textContent=n==='height'?(metric?'Height (cm)':'Height (inches)'):(metric?'Weight (kg)':'Weight (lb)')
  }
 }
 if(el.id==='scanFile')readPhoto(el)
 if(el.id==='otherOutlet'&&el.value!==''){
  selectedOutlet=places.find(r=>r.id===+el.value);$('#itemBranches').innerHTML=branchPrices(shopPick);$('#itemBranches').scrollIntoView({block:'start'})
 }
 if(el.id==='wmBranch')wmLocation()
 if(el.id==='pricedBranch'){priceBranch=el.value;pageSize=20;listProducts()}
 if(el.name==='nearPrice'){pricedOnly=el.checked;pageSize=20;listProducts()}
 if(el.name==='onlyPurchases'){shopListOnly=el.checked;listProducts()}
 if(el.name==='recipesOn'){p.skipRecipes=!el.checked;variants=[];persist();redrawPrices(null,'[name=recipesOn]')}
 if(el.name==='compareMiles'){limit=+el.value;focusBranch=null;redrawPrices(null,'[name=compareMiles]')}
 if(el.name==='compareSort'){compareSort=el.value;redrawPrices(null,'[name=compareSort]')}
 if(el.name==='localPrices'){localOnly=el.checked;redrawPrices(null,'[name=localPrices]')}
 if(el.dataset.retailer){picks[el.dataset.retailer]=+el.value;redrawPrices(null,'[data-retailer='+el.dataset.retailer+']')}
 if(el.id==='priced'){quotedOnly=el.checked;placeLimit=18;$('#near-results').innerHTML=placeCards()}
 if(el.id==='radius'){limit=+el.value;placeLimit=18;$('#near-results').innerHTML=placeCards()}
 if(el.name==='levelTrain'&&el.form.elements.effort)el.form.elements.effort.value=el.value==='Beginner'?'easy':'hard'
 if(el.closest('#routinePrefs,#prefs')&&el.name==='split')updatePhaseOptions(el.form)
 if(el.closest('#lift')&&el.name==='option'){
  const [name]=eligible(el.form.dataset.key)[+el.value]
  $('#dialog #title').textContent=name
  $('#liftcue').innerHTML=liftGuide(name)
 }
 if(el.closest('#train')){
  if(el.name==='variation')training.offset=0
  if(!['mins','figure','unit'].includes(el.name))training.swaps={}
  if(el.name==='level'){training.sets={};training.effort=el.value==='Beginner'?'easy':'hard'}
  if(el.name==='figure'||el.name==='unit'){training[el.name]=el.value;Journal.persist();render();$('#train [name='+el.name+']')?.focus();return}
  if(el.name==='split'){training.phase=0;training.visit=0}
  training[el.name]=['gym','mins','phase','offset'].includes(el.name)?+el.value:el.value
  if(el.name==='split'||el.name==='phase')training.visit=PaceWeek.sessionVisit(training)
  if(el.name!==`phase`)PaceWeek.clearChecks();training.done=[];Journal.persist();render();$('#train [name='+el.name+']')?.focus({preventScroll:true})
  if(['gym','place','kind'].includes(el.name)&&gymStrength(training)&&!gearFor(training.gym)?.some(n=>!PaceClubs.cardio(n)))gear(training.gym)
 }
 if(el.dataset.exercise!==undefined){
  const i=+el.dataset.exercise;training.done=el.checked?[...training.done,i]:training.done.filter(x=>x!==i)
  Journal.persist();render();$('[data-exercise="'+i+'"]').focus({preventScroll:true})
  if(training.done.length===routine().length)toast('Workout complete')
 }
})
document.addEventListener('submit',e=>{
 e.preventDefault()
 const f=e.target,d=new FormData(f),v=k=>d.get(k),i=+f.dataset.index
 if(f.id==='drive-form'){PaceDrive.submitSettings(f);return}
 if(f.id==='week-schedule'||f.id==='pace-onboard'||f.id==='pace-answer'||f.id==='pace-send'||f.id==='coach-send'||f.id==='worklog')return
 if(f.id==='shelf-size'){applySize(f.dataset.key,null);return}
 if(f.id==='importWM'){parseWalmart(f);return}
 if(f.id==='confirmWM'){commitWalmart(f);return}
 if(['customPack','receiptCost','itemQuantity'].includes(f.id)){finishStockForm(f);return}
 if(f.id==='shelfEdit'||f.id==='bulkGoods'){groceryForm(f,d);return}
 if(f.id==='addfood'){
  if((p.avoid.length||PP.dietOf(p)!=='any')&&!v('confirmed')){f.querySelector('.error').textContent='Check your preferences and the package before adding.';return}
  appendFood(servingFacts());return
 }
 if(f.id==='personal'){
  const n=clean(v('title')).trim()
  if(!n){f.elements.title.focus();return}
  appendFood({n,where:venue?.name||'Custom entry',facts:[0,1,2,3].map(j=>+v('f'+j)),cost:Math.round(100*v('price')),note:'Entered by you'});return
 }
 if(f.id==='order'){placeOrder(i,d);return}
 if(f.id==='routinePrefs'){
  applyRoutine(d)
  if(gymStrength(training)&&!gearFor(training.gym)?.some(n=>!PaceClubs.cardio(n))){gear(training.gym);return}
  go('Workouts');return
 }
 if(f.id==='lift'){
  training.sets[f.dataset.key]=+v('sets');training.swaps[swapKey(f.dataset.key,training)]=+v('option')
  training.done=training.done.filter(i=>routine()[i]?.k!==f.dataset.key);Journal.persist();update('Routine updated');return
 }
 if(f.id==='prefs'){
  if(f.querySelector('.coach-edit')&&[...f.querySelectorAll('.coach-edit input')].some(i=>!i.validity.valid))f.querySelector('.coach-edit').open=true
  if(f.elements.safety&&!v('safety')){f.querySelector('.error').textContent='Review the ingredient exclusions and check the confirmation.';f.elements.safety.focus();return}
  if(f.dataset.estimate==='changed'){
   estimate()
   if(f.dataset.estimate!=='applied'){f.querySelector('.error').textContent='Complete the estimator or edit your daily targets to use manual values.';$('#calc').open=true;return}
   for(const key of ['cal','protein'])d.set(key,f.elements[key].value)
  }
  for(const k of ['budget','cal','protein','people'])if(!f.elements[k].reportValidity())return
  if(!Math.floor(Math.round(+v('budget')*100)/(v('period')==='week'?7:1))){f.querySelector('.error').textContent='Enter at least one cent per day.';return}
  if(v('basis')==='portion'&&!f.elements.checkoutCap.reportValidity())return
  if(f.dataset.coach)PaceCoach.reviewLocation()
  const next={...p,cookLimit:+v('cookLimit')||0,rotation:f.elements.rotation?.value||p.rotation||'balanced',custom:true,sampleGoals:false,goal:v('goal'),skips:d.getAll('skips'),activity:v('actMode')!=='1'&&v('level')!==''?+v('level'):null,likes:d.getAll('likes'),people:+v('people'),budget:Math.round(v('budget')*100),cal:+v('cal'),protein:+v('protein'),style:v('style'),favorite:favorites().includes(v('favorite'))?v('favorite'):'Any',basis:v('basis'),count:+v('count'),diet:v('diet'),veg:v('diet')==='vegetarian',avoid:d.getAll('avoid')}
  if(v('basis')==='portion'&&!f.elements.checkoutCap.reportValidity())return
  if(v('checkoutCap')&&v('basis')==='portion')next.checkoutCap=Math.round(100*v('checkoutCap'))
  else delete next.checkoutCap
  if(next.avoid.length||next.diet!==PP.dietOf(p)){delete next.ingredientChoices;delete next.packageChoices}
  if(p.skipRecipes)next.skipRecipes=!v('includeRecipes')
  const weekly=PaceWeek.active()||!!f.dataset.coach||v('period')==='week'
  if(weekly)next.weekBudget=next.budget*(v('period')==='week'?1:7)
  if(v('period')==='week')next.budget=Math.floor(next.budget/7)
  if(!next.budget){f.querySelector('.error').textContent='Enter at least one cent per day.';return}
  const wk=weekly?PaceWeek.create(next,training,PaceWeek.trainingCount(),PaceWeek.start(),PaceWeek.index()):null
  const prev=PaceWeek.snapshot()
  if(wk&&prev){wk.phases=prev.phases;wk.checks=prev.checks;wk.picked=prev.picked;wk.trip=prev.trip}
  const a=weekly?wk?.days[wk.index]:plans(next)[0]
  if(!a){if(f.querySelector('.coach-edit'))f.querySelector('.coach-edit').open=true;f.querySelector('.error').textContent='No meal matches every slot. Try a longer recipe time, two meals or different food preferences.';return}
  if(f.dataset.coach&&v('place'))applyRoutine(d)
  if(wk&&f.dataset.coach){wk.phases=PaceWeek.schedule(+f.dataset.sessions,training.phase,training.split);wk.checks={}}
  else if(v('sex')&&f.dataset.estimate==='applied'){training.figure=v('sex')==='F'?'Female':'Male';Journal.persist()}
  if(f.dataset.estimate==='applied')lastEstimate=f.ppEstimate
  p=next;plan=a;if(wk){setShoppingSource();syncPurchases();PaceWeek.install(wk);Journal.persist()}rebuild();if(view!=='Meals')go('Meals');return
 }
 if(f.id==='loc'){if(matches.length===1)setArea(-1,matches[0]);return}
 if(f.id==='pasteFood'){readMenu(f);return}
 if(f.id==='custom'){
  const r=places.find(x=>x.id===+f.dataset.place),n=clean(v('name')).trim()
  const conflicts=namedConflicts({n,unknownDiet:true,avoid:[]})
  if(conflicts.length){f.querySelector('.error').textContent='Check the ingredients. The item name suggests a conflict with '+conflicts.join(', ')+'.';return}
  if(!n||confirmFood()&&!v('confirmed')){f.querySelector('.error').textContent='Enter a name and confirm your food preferences with the restaurant.';return}
  const a=meals.push({custom:true,n,brand:r.name,unchecked:true,facts:[0,1,2,3].map(j=>+v('m'+j)),avoid:[],how:'One order using the price and nutrients you entered.',branch:{key:r.key,addr:r.addr,link:homepage(r),price:Math.round(+v('cost')*100)}})-1
  plan[+v('slot')]=[a,1];variants=[];if(cloudPlan())persist();go('Meals');toast(cloudPlan()?'Added to your plan':'Added for this session');return
 }
 if(f.id==='gear'){
  if(!d.getAll('machine').length&&training.kind!=='Calisthenics'){toast('Choose equipment first, or choose Calisthenics for bodyweight training.');return}
  training.place='Gym';training.swaps={};training.gear[i]=d.getAll('machine').map(Number);training.gym=i;training.done=[]
  if(training.gear[i].length&&training.gear[i].every(PaceClubs.cardio))training.kind='Aerobic'
  else if(training.kind==='Aerobic'&&training.gear[i].every(n=>!PaceClubs.cardio(n)))training.kind='Strength'
  PaceWeek.clearChecks();Journal.persist();go('Workouts');return
 }
 if(f.id==='cart'){p=quote();groceryEdits();setShoppingSource()}
 if(f.id==='price')p.prices[PP.priceKey(i,p)]=Math.round(+v('cost')*100)
 if(f.id==='portion')plan[i]=[plan[i][0],+v('q')]
 rebuild()
})
function resume(fromCloud){
 try{
  lastEstimate=null
  const file=fromCloud||JSON.parse(localStorage.getItem(key))
  if(![2,3,4,5].includes(file?.version))return
  const pref=file.p
  if(![-1,0,1,2].includes(pref.area)||!['home','mix','out'].includes(pref.style)||!['portion','cart'].includes(pref.basis)||
    ![pref.cal,pref.budget,pref.protein,pref.count,pref.fee].every(Number.isFinite)||typeof pref.favorite!=='string'||
    ![2,3,4].includes(pref.count)||!Array.isArray(pref.avoid)||!Array.isArray(pref.pantry)||!Object.values(pref.prices).every(Number.isFinite))return
  if(pref.area===-1&&file.spot&&(!ready||!national.places.some(r=>r[2]/1e4===file.spot.xy[0]&&r[3]/1e4===file.spot.xy[1])&&!Object.values(national.zips).some(r=>r[0]/1e4===file.spot.xy[0]&&r[1]/1e4===file.spot.xy[1])))return
  p={...defaults(),...pref,area:-1,diet:PP.dietOf(pref)}
  if(![0,20,30,40].includes(p.cookLimit))p.cookLimit=0
  if(!['balanced','variety','repeat'].includes(p.rotation))p.rotation='balanced'
  if(pref.area>=0){delete p.groceryStore;delete p.groceryMode;p.shop=0}
  if(!Number.isInteger(p.people)||p.people<1||p.people>20||!Array.isArray(p.likes)||!p.likes.every(t=>Object.hasOwn(foodTags,t)))throw Error()
  spot=pref.area===-1&&file.spot?{label:clean(file.spot.label),xy:file.spot.xy}:null
  if(p.moreGroceries&&!Object.entries(p.moreGroceries).every(([k,v])=>Object.hasOwn(standardGoods,k)&&Number.isInteger(v)&&v>0&&v<=120))throw Error()
  if(!Array.isArray(p.skips)||!p.skips.every(k=>Object.hasOwn(foodTags,k)))throw Error()
  listLocation()
  if(!favorites().includes(p.favorite))p.favorite='Any'
  // Legacy guest plans stored restaurant IDs immediately after the built-in recipes.
  if(!fromCloud&&file.version===5&&!file.recipeBase){
   const oldBase=PP.previousMealCount+6,shift=coreCount-oldBase
   for(const rows of [file.plan,...(file.week?.days||[])])for(const row of rows)if(Number.isInteger(row[0])&&row[0]>=oldBase)row[0]+=shift
  }
  if(fromCloud)PaceAccount.restoreMenu(file)
  if(p.groceryStore&&!selectedMarket()){
   if(!fromCloud)throw Error()
   delete p.groceryStore;delete p.groceryMode;delete p.checkedPrices;p.shop=0
  }
  restoreBuys();restoreMarket();checkedChoices()
  plan=file.plan.length===p.count&&file.plan.every(([i,q],j)=>(file.version===5||i<(file.version>=3?PP.previousMealCount:20))&&(choices(slots(p)[j],p).includes(i)||fromCloud&&meals[i]?.custom)&&PP.sizes.includes(q)&&(!meals[i].brand||q===1))?file.plan:fromCloud?null:plans(p)[0]
  if(!plan)throw Error()
  PaceWeek.restore(file.week,!!fromCloud);MealProgress.read(file.mealChecks);saved=!fromCloud
  if(fromCloud){
   if(file.week&&!PaceWeek.active())throw Error()
   MealProgress.applyFlags(file.snackFlags)
  }
  return true
 }catch{PaceWeek.install(null);p=defaults();spot=null;saved=false;listLocation();syncPurchases();plan=plans(p)[0]||[]}
}
function openLocationLink(){
 if(cloudPlan()&&location.hash.includes('bloomington'))return
 if(location.hash==='#account'){PaceAccount.open();return}
 if(['#setup','#week'].includes(location.hash))PaceSetup.open()
 if(location.hash==='#route')PaceRoute.show()
 if(location.hash==='#pace')PaceAI.open()
 if(location.hash==='#coach')PaceCoach.open()
 if(location.hash==='#workout-chat')PaceCoach.open(true)
 if(location.hash==='#menus')openMenus()
 if(location.hash.startsWith('#menus-')){
  const idx=menuDirectory.findIndex(r=>r.key===normalize(location.hash.slice(7)))
  if(idx!==-1){
    directoryQuery=directoryCategory=''
    directoryFilter=menuDirectory[idx].guide?'guide':menuDirectory[idx].listing?'listing':'archive'
    openChain(idx)
   }
 }
 if(location.hash==='#products')shoppingSearch()
 if(location.hash==='#products-walmart'&&ready){
  if(!saved&&!cloudPlan()&&!spot&&national.zips['48176'])setArea(-1,{label:'ZIP 48176',xy:national.zips['48176'].map(x=>x/1e4)},true)
  shoppingSearch('Doritos')
 }
 if(location.hash==='#compare')compareOpen()
 if(['#compare-bloomington','#products-bloomington','#walmart-bloomington','#prices-bloomington'].includes(location.hash)&&ready){
  if(!saved&&!cloudPlan()&&!spot){
   const town=national.places.find(r=>r[4]==='bloomingtonin')
   if(town)setArea(-1,{label:'Bloomington, IN',xy:[town[2]/1e4,town[3]/1e4]},true)
  }
  if(location.hash==='#prices-bloomington'){
   shoppingSearch('');pricedOnly=true;$('[name=nearPrice]').checked=true;listProducts()
  }else if(location.hash==='#walmart-bloomington'){
   shoppingSearch('')
   const home=storeRows().find(r=>String(r.wm)==='1991')
   if(home)openWalmart(home.id);else toast('Choose Bloomington, IN to use store #1991.')
  }else if(location.hash==='#products-bloomington')shoppingSearch('Doritos');else compareOpen()
 }
 if(location.hash==='#locate'&&ready){go('Nearby');areaPicker()}
 if(location.hash==='#packages'){go('Meals');packPicker();return}
 if(['#bloomington','#plan-bloomington','#packs-bloomington','#inkwell'].includes(location.hash)&&ready){
  if(!saved&&!cloudPlan()&&!spot){
   const town=national.places.find(r=>r[4]==='bloomingtonin')
   if(town)setArea(-1,{label:'Bloomington, IN',xy:[town[2]/1e4,town[3]/1e4]},true)
  }
  go('Nearby')
  if(location.hash==='#packs-bloomington'){go('Meals');packPicker();return}
  if(location.hash==='#plan-bloomington'){go('Meals');prefs()}
  else if(location.hash==='#inkwell'&&places.some(r=>r.inkwell))restaurant(places.find(r=>r.inkwell))
  else if(city()!=='Bloomington, IN')areaPicker()
 }
 if(location.hash==='#workouts')go('Workouts')
 if(location.hash==='#food')market()
 if(location.hash==='#personalize')prefs()
}
async function start(){
 if(!location.hash||location.hash==='#setup')main.innerHTML='<section class="pace-loading" role="status">'+ic('spark',28)+'<strong>Pace AI</strong><span>Getting your planner ready…</span></section>'
 PaceClubs.load()
 const prices=PaceRoads.refresh()
 try{await loadPlaces()}catch{
  $('#location').disabled=true
  toast('Unable to open place data. Try a current version of Chrome, Edge, Safari or Firefox.')
 }
 listLocation();syncPurchases();plan=plans(p)[0]||[]
 const account=await globalThis.PaceAccount?.start()
 if(!account){resume();Journal.resume()}
 PaceWeek.align();render()
 globalThis.PaceAccount?.mounted()
 prices.then(()=>{if(spot&&PaceWeek.active()&&!dialog.open&&view==='Meals')render()})
 document.addEventListener('visibilitychange',()=>{
  if(!document.hidden)PaceRoads.refresh().then(()=>{if(spot&&PaceWeek.active()&&!dialog.open&&view==='Meals')render();PaceRoute.expire()})
 })
 window.addEventListener('hashchange',openLocationLink)
 if(!account||location.hash==='#account')openLocationLink()
 if(!account&&!location.hash&&!dialog.open)PaceSetup.open(saved||Journal.active())
}
start().catch(()=>{
 main.innerHTML='<section class="panel"><h1>Some planner files didn’t load</h1><p>Check your connection, then reload Plate &amp; Pace. Your saved plan stays on this device.</p><button class="btn dark" data-do="reload">Reload app</button></section>'
})
