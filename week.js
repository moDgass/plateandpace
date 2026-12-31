'use strict'
// One editable day at a time. Prices, package counts and orders always use the full basket.
// Single-store and split checklists share the same on-device tools.
// The exported text includes only product labels, store names and prices.
function checklistTools(box,rows){
 if(!rows.length)return
 const inputs=[...box.querySelectorAll('input[data-grocery],input[data-pick-store]')]
 const anchor=box.querySelector('.wk-check-head,.sp-progress')
 if(!anchor||rows.length!==inputs.length)return
 anchor.insertAdjacentHTML('afterend',`<section class="basket-tools" aria-label="Shopping progress">
  <div class="track"><i></i></div>
  <div class="basket-totals" role="status"></div>
  <div class="basket-actions"><button class="btn" type="button" aria-pressed="false" data-remaining>Hide picked</button>
   <button class="btn" type="button" data-copy>Copy list</button>
   <button class="btn" type="button" data-basket-csv>Save CSV</button></div>
  <details class="basket-stores"><summary>Cost by store</summary><div></div></details>
  <p class="basket-result" role="status"></p>
 </section>`)
 const tools=anchor.nextElementSibling,filter=tools.querySelector('[data-remaining]'),copy=tools.querySelector('[data-copy]')
 const message=tools.querySelector('.basket-result')
 const download=tools.querySelector('[data-basket-csv]')
 const storeTotals=tools.querySelector('.basket-stores div')
 const selection=()=>BasketExport.lines(rows,inputs.map(i=>i.checked),remaining)
 download.addEventListener('click',()=>{
  const file=new Blob([BasketExport.csv(selection())],{type:'text/csv;charset=utf-8'})
  const a=document.createElement('a')
  a.href=URL.createObjectURL(file)
  a.download=remaining?'groceries-remaining.csv':'groceries.csv'
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),1000)
 })
 let remaining=false
 const label=list=>money(list.reduce((sum,row)=>sum+(row.cost??0),0))+(list.some(row=>row.cost==null)?' + unpriced':'')
 const keep=()=>rows.filter((_,i)=>!inputs[i].checked)
 function refresh(){
  const left=keep(),picked=rows.filter((_,i)=>inputs[i].checked)
  tools.querySelector('.track i').style.width=100*picked.length/rows.length+'%'
  tools.querySelector('.basket-totals').textContent='Est. in cart '+label(picked)+' · '+(left.length?label(left)+' left to pick up':'All items picked up')
  inputs.forEach(el=>{el.closest('label,.sp-item').hidden=remaining&&el.checked})
  for(const stop of box.querySelectorAll('.sp-stop')){
   const list=[...stop.querySelectorAll('[data-pick-store]')]
   stop.hidden=remaining&&list.length>0&&list.every(el=>el.checked)
  }
  filter.setAttribute('aria-pressed',String(remaining))
  filter.textContent=remaining?'Show all':'Hide picked'
  copy.textContent=remaining?'Copy remaining':'Copy list'
  copy.disabled=download.disabled=remaining&&!left.length
  download.textContent=remaining?'Save remaining CSV':'Save CSV'
  storeTotals.replaceChildren()
  const groups=BasketExport.stores(selection())
  for(const group of groups){
   const p=document.createElement('p'),heading=document.createElement('b')
   heading.textContent=group.store+' · '+group.rows+(group.rows===1?' item':' items')
   p.append(heading,document.createElement('br'),
    (remaining?'':money(group.picked)+' in cart · ')+money(group.left)+' left'+
    (group.missing?' · plus '+group.missing+' unpriced':''))
   storeTotals.append(p)
  }
  if(!groups.length)storeTotals.textContent='All items picked up.'
  message.replaceChildren()
 }
 filter.addEventListener('click',()=>{remaining=!remaining;refresh()})
 box.addEventListener('change',e=>{
  if(!inputs.includes(e.target))return
  const i=inputs.indexOf(e.target)
  refresh()
  if(remaining&&e.target.checked)(inputs.slice(i+1).find(el=>!el.checked)||inputs.find(el=>!el.checked)||filter).focus({preventScroll:true})
 })
 copy.addEventListener('click',async()=>{
  const output=['Plate & Pace · '+(remaining?'Still to buy':'Grocery list')]
  let heading=null
  for(const [i,r] of rows.entries()){
   if(remaining&&inputs[i].checked)continue
   if(r.store!==heading){heading=r.store;output.push('',heading)}
   output.push((inputs[i].checked?'[x] ':'[ ] ')+r.qty+' × '+r.name+(r.pack?' · '+r.pack:'')+' · '+(r.cost==null?'Unpriced':money(r.cost)))
  }
  output.push('','Estimated groceries · '+label(remaining?keep():rows),'Prices may change at checkout.')
  const value=output.join('\n')
  try{
   await navigator.clipboard.writeText(value)
   message.textContent='Copied. Paste into a note or message.'
  }catch{
   const area=document.createElement('textarea')
   area.readOnly=true;area.rows=6;area.value=value;area.setAttribute('aria-label','Grocery list to copy')
   message.replaceChildren('Select and copy your list below.',area);area.focus();area.select()
  }
 })
 refresh()
}

const PaceWeek=(()=>{
 let current=null
 const clone=v=>v==null?v:JSON.parse(JSON.stringify(v))
 const active=()=>!!current
 const safeLabel=value=>String(value).replace(/[<>"&]/g,'')
 const budget=x=>Number.isSafeInteger(x.weekBudget)&&Math.floor(x.weekBudget/7)===x.budget?x.weekBudget:x.budget*7
 const list=w=>w.days.flat()
 const all=()=>current?list(current):plan
 const basket=(x=p)=>totals(all(),x,PP.extras)
 const extras=(i=current?.index||0)=>PP.extras.filter(o=>(o.weekDay??0)===i)
 const localDate=()=>{const now=new Date();return new Date(now.getTime()-now.getTimezoneOffset()*60000).toISOString().slice(0,10)}
 const date=(w,i,opts={weekday:'short',month:'short',day:'numeric'})=>{
  const d=new Date(w.start+'T12:00:00')
  d.setDate(d.getDate()+i)
  return d.toLocaleDateString('en-US',opts)
 }
 const rowsAt=i=>current?current.days[i]:plan
 function dayKey(i=current?.index||0,w=current){
  if(!w)return localDate()
  const d=new Date(w.start+'T12:00:00Z')
  d.setUTCDate(d.getUTCDate()+i)
  return d.toISOString().slice(0,10)
 }
 const todayIndex=()=>current?.days.findIndex((_,i)=>dayKey(i)===localDate())??-1
 const daysFor=[[],[0],[0,3],[0,2,4],[0,2,4,6],[0,1,3,4,6],[0,1,2,4,5,6],[0,1,2,3,4,5,6]]
 function schedule(n,phase=0,split='full'){
  const days=n===4&&split!=='full'?[0,1,3,4]:daysFor[n]
  return Array.from({length:7},(_,i)=>days.includes(i)?(days.indexOf(i)+phase)%2:null)
 }
 const frequency=w=>w.phases.filter(v=>v!=null).length
 const session=(w,t,i)=>w.phases[i]==null?null:{...t,phase:w.phases[i],visit:w.phases.slice(0,i).filter(v=>t.split==='full'?v!=null:v===w.phases[i]).length}
 const sessionVisit=t=>current?session(current,t,current.index)?.visit??0:0
 const label=(w,t,i)=>session(w,t,i)?routineName(session(w,t,i)):frequency(w)?'Rest day':'Meals only'
 const title=()=>date(current,current.index)
 const rest=()=>current&&current.phases[current.index]==null
 const trainingCount=()=>current?frequency(current):3
 const start=()=>current?.start||localDate()
 const datesValid=v=>typeof v==='string'&&/^\d{4}-\d\d-\d\d$/.test(v)&&Number.isFinite(Date.parse(v+'T12:00:00'))
 const checkTraining=(w,t)=>w.phases.every((s,i)=>s==null||t.kind==='Aerobic'||routine(session(w,t,i)).some(m=>m.k))
 // Prefer branches with prices for more ingredients. Only compare totals at
 // equal coverage, filling unlisted items with the same labeled reference cost.
 function selectBranch(x,need){
  if(!spot||x.groceryStore&&!x.weekAuto||x.shop&&!x.weekAuto||Object.keys(x.packageChoices||{}).length||
    Object.keys(x.prices).some(k=>Object.hasOwn(goods,k))||Object.keys(x.buy||{}).length)return
  const rows=Object.entries(need).filter(([k,v])=>v>0&&!x.pantry.includes(k))
  if(!rows.length)return
  let best=null
  for(const r of storeRows()){
   if(!storeId(r)||!(r.shop||r.store||branches.has(storeId(r))||RETAIL.local[r.key]))continue
   let matched=0,total=0
   for(const [k,v] of rows){
    const g=cartPack(r,k,'local')
    if(g.cost!=null){matched++;total+=g.cost*Math.ceil(v/g.yieldN)}
    else total+=standardGoods[k][2]*Math.ceil(v/standardGoods[k][3])
   }
   if(matched&&(!best||matched>best.matched||matched===best.matched&&total<best.total))best={r,matched,total}
  }
  if(best){
   const r=best.r
   x.groceryStore=storeId(r);x.groceryMode='local';x.weekAuto=true;x.shop=r.shop||0
   delete x.checkedPrices
   Object.assign(x.prices,cartEdits.get(storeId(r))||{})
  }
 }
 // A preview borrows the app's unit conversions, label data and meal index
 // synchronously. Restore all active prices before returning to the UI.
 function withPrices(x,fn){
  const prev=p,near=nearShop,copy={...goods}
  try{
   p=x
   if(x.groceryStore!==prev.groceryStore||x.groceryMode!==prev.groceryMode||!!x.weekAuto!==!!prev.weekAuto)setShoppingSource()
   return fn()
  }finally{p=prev;nearShop=near;Object.assign(goods,copy)}
 }
 function candidates(x){
  const prefs={...x,basis:'portion',fee:0,buyCost:0,buyMissing:0,moreGroceries:{},weeklyPool:true}
  const pool=plans(prefs)
  if(!pool.length)return []
  const expected=x.style==='home'?0:x.style==='mix'?1:2
  const options=pool.map(rows=>{
   const z=totals(rows,prefs,[]),ids=rows.map(([i])=>i),out=z.rows.filter(o=>o.m.brand)
   const dc=Math.abs(z.facts[0]-x.cal)/x.cal,dp=(x.protein-z.facts[1])/x.protein
   const misses=x.likes.length?z.rows.filter(o=>!x.likes.some(k=>PP.hasFood(o.m,k))).length:0
   const deviation=dc+Math.max(0,dp)
   const score=dc*3+Math.max(0,dp)*4+Math.max(0,-dp)*.24+
    Math.max(0,dc-.05)*6+Math.max(0,dp-.05)*8+
    Math.abs(out.length-expected)*.16+(expected&&x.favorite!=='Any'&&!out.some(o=>o.m.brand===x.favorite)? .12:0)+misses*.072+
    z.rows.reduce((n,o)=>n+Math.max(0,o.q-2)*.024+(o.m.unchecked? .02:0),0)
   return {rows,ids,score,deviation,id:ids.slice().sort().join(','),items:Object.entries(z.basket).filter(([k])=>!x.pantry.includes(k)),orders:z.orders,portion:z.portion}
  })
  // Do not trade a large nutrition shortfall for a smaller grocery bill.
  // If filters make a close fit impossible, keep the closest available options.
  const limit=Math.max(.12,Math.min(...options.map(o=>o.deviation))+.06)
  return options.filter(o=>o.deviation<=limit)
 }
 // Search complete weeks. Each replacement is priced against the other six
 // days, so using leftover food costs nothing until another pack is needed.
 // Favor a shop-ready list when otherwise comparable meals fit equally well.
 // A missing local quote is never a reason to break a user's diet or a budget.
 function quoteGaps(x){
  if(!spot||x.groceryMode==='web'||x.skipRecipes)return new Set()
  const stores=storeRows().filter(r=>storeId(r)&&(r.shop||r.store||branches.has(storeId(r))||cartEdits.has(storeId(r))||RETAIL.local[r.key]))
  if(!stores.length)return new Set()
  const keys=Object.keys(standardGoods)
  const gaps=keys.filter(k=>!stores.some(r=>cartPack(r,k,'local',true).cost!=null))
  return new Set(gaps.length===keys.length?[]:gaps.filter(k=>!x.pantry.includes(k)&&x.prices[k]==null))
 }
 function optimize(x,pool){
  const missingLocally=quoteGaps(x)
  const variety=x.rotation==='repeat'?.14:x.rotation==='variety'?2.15:1
  const base=totals([],x,PP.extras),cap=budget(x),packs={},fee=base.additions+x.fee+(x.buyCost||0)
  for(const k of Object.keys(goods)){
   const size=PP.packYield(k,x),cost=price(k,x)
   packs[k]=n=>PP.noPrice(k,x)?(n>0?cap+10000:0):cost*Math.ceil(n/size)
  }
  function score(days){
   const need={...base.basket},seen={},combos={}
   let spend=fee,portion=base.portion,fit=0,prev=null
   for(const a of days){
    spend+=a.orders;portion+=a.portion;fit+=a.score
    for(const [k,n] of a.items)need[k]=(need[k]||0)+n
    for(const i of a.ids){
     fit+=variety*((seen[i]||0)*.042+(prev?.ids.includes(i)? .15:0))
     seen[i]=(seen[i]||0)+1
    }
    fit+=variety*(combos[a.id]||0)*.11
    combos[a.id]=(combos[a.id]||0)+1;prev=a
   }
   for(const [k,n] of Object.entries(need))if(!x.pantry.includes(k)){
    spend+=packs[k](n)
    if(n>0&&missingLocally.has(k))fit+=.48
   }
   const over=Math.max(0,spend-Math.min(cap,x.checkoutCap||cap),x.basis==='portion'?portion-cap:0)
   return fit+(over?20+over/Math.max(1000,cap)*40:0)+spend/Math.max(1000,cap)*(x.rotation==='repeat'?1.3:.22)+(x.rotation==='repeat'?Object.keys(seen).length*.075:0)
  }
  const bestFit=pool.reduce((a,b)=>a.score<b.score?a:b)
  const rank=pool.map(a=>({a,c:score(Array(7).fill(a))})).sort((a,b)=>a.c-b.c)
  let best=Array(7).fill(rank[0].a),lowest=score(best)
  for(const seed of new Set([rank[0].a,bestFit])){
   const days=Array(7).fill(seed)
   for(let pass=0;pass<2;pass++){
    let changed=false
    for(const i of [0,2,4,6,1,3,5]){
     let pick=days[i],value=score(days)
     const before=pick
     for(const a of pool){
      days[i]=a
      const v=score(days)
      if(v<value){value=v;pick=a}
     }
     days[i]=pick
     if(before!==pick)changed=true
    }
    const v=score(days)
    if(v<lowest){best=days.slice();lowest=v}
    if(!changed)break
   }
  }
  return best.map(o=>o.rows.map(r=>r.slice()))
 }
 function create(x,t,n=trainingCount(),from=start(),index=0){
  x.weekBudget=budget(x)
  // Price a representative basket first. If the menu changes the closest
  // match, run the final search with the chosen branch's own pack yields.
  const pool=withPrices(x,()=>candidates(x))
  if(!pool.length)return null
  const need=withPrices(x,()=>totals(pool.slice(0,7).flatMap(a=>a.rows),x,[]).basket)
  const before=x.groceryStore
  selectBranch(x,need)
  let days=withPrices(x,()=>optimize(x,before!==x.groceryStore?candidates(x):pool))
  const chosen=x.groceryStore
  selectBranch(x,withPrices(x,()=>totals(days.flat(),x,[]).basket))
  if(x.groceryStore!==chosen)days=withPrices(x,()=>optimize(x,candidates(x)))
  return {days,start:datesValid(from)?from:localDate(),index,phases:schedule(n,t.phase,t.split),checks:{}}
 }
 function sync(){
  if(!current)return
  const i=current.index
  current.days[i]=plan
  if(!rest()){
   current.phases[i]=training.phase
   current.checks[i]=training.done.slice()
  }
 }
 function snapshot(){
  sync()
  return clone(current)
 }
 function record(){
  if(!current)return
  const {start,days,index,phases}=current
  return {start,days,index,phases,picked:current.picked,trip:PaceStores.saveTrip(current.trip)}
 }
 function progress(cloud=false){
  sync()
  if(current&&(cloud||training.place==='Home'))return {start:current.start,checks:current.checks}
 }
 function restore(w,cloud=false){
  if(!w||!datesValid(w.start)||!Number.isInteger(w.index)||w.index<0||w.index>6||
    !Array.isArray(w.phases)||w.phases.length!==7||!w.phases.every(q=>[0,1,null].includes(q))||
    !Array.isArray(w.days)||w.days.length!==7||
    !w.days.every(day=>Array.isArray(day)&&day.length===p.count&&day.every((row,j)=>Array.isArray(row)&&row.length===2&&
     (choices(slots(p)[j],p).includes(row[0])||cloud&&meals[row[0]]?.custom)&&PP.sizes.includes(row[1])&&(!meals[row[0]].brand||row[1]===1))))return
  current={start:w.start,index:w.index,days:w.days,phases:w.phases,checks:{},trip:PaceStores.restoreTrip(w.trip),picked:Array.isArray(w.picked)?w.picked.filter(v=>typeof v==='string'&&v.length<=400).slice(0,300):[]}
  plan=current.days[current.index]
 }
 function restoreChecks(data,cloud=false){
  if(!current)return
  if(data?.start===current.start&&(cloud||training.place==='Home')){
   for(let i=0;i<7;i++){
    const a=data.checks?.[i],t=session(current,training,i)
    if(t&&Array.isArray(a))current.checks[i]=[...new Set(a.filter(v=>Number.isInteger(v)&&v>=0&&v<routine(t).length))]
   }
  }
 }
 function align(){
  if(!current)return
  const i=current.index
  plan=current.days[i]
  if(!rest())Object.assign(training,session(current,training,i))
  training.done=current.checks[i]?.slice()||[]
 }
 function install(w){
  current=clone(w);variants=[]
  if(current)align()
 }
 function jump(i){
  if(!current||!Number.isInteger(i)||i<0||i>6)return
  sync()
  current.index=i;variants=[];align()
  persist();Journal.persist();render()
  main.querySelector('[data-week-day][aria-pressed="true"]')?.focus({preventScroll:true})
 }
 function clearChecks(){
  if(current)current.checks={}
 }
 function replaceArea(){
  const prior=current
  current=null
  if(!prior)return
  const x={...p,prices:{...p.prices}},w=create(x,training,frequency(prior),prior.start,prior.index)
  if(!w)return
  w.phases=prior.phases
  p=x;setShoppingSource();syncPurchases();install(w)
 }
 function calculate(w,x,offer){
  const raw=totals(list(w),x,PP.extras),cap=budget(x)
  const route=offer||PaceStores.forWeek(raw,x,w.trip||null),total=PaceStores.display(raw,route)
  const keys=Object.keys(total.basket).filter(k=>!x.pantry.includes(k))
  const manual=k=>x.prices[k]!=null||x.packageChoices?.[k]&&!x.packageChoices[k].code
  const local=keys.filter(k=>!manual(k)&&x.groceryMode!=='web'&&(goods[k].shop||goods[k].retail?.cost!=null)).length
  const known=keys.filter(k=>manual(k)).length
  const unpriced=total.unpriced+total.missing
  const extra=Object.keys(x.buy||{}).length
  const market=selectedMarket(),diff=cap-total.checkout
  const coverage=route.use?'Shopping at '+PaceStores.branchNames(route):[local&&market?market.name+' · '+market.addr+' · '+local+' of '+keys.length+' ingredient prices':keys.length?'No local ingredient prices':'',
   known?known+' entered by you':'',keys.length-local-known>0?(keys.length-local-known)+' estimated or unpriced':'',extra?extra+' added products':''].filter(Boolean).join(' · ')
  const note=unpriced?unpriced+' unpriced item'+(unpriced>1?'s':'')+' · incomplete subtotal':x.skipRecipes?'Recipe groceries excluded':money(Math.abs(diff))+(diff<0?' over budget':' left')
  const costLabel=unpriced?'Known subtotal':route.use?'Store plan · weekly estimate':route.complete&&route.total!==total.packages?'Original packages · weekly estimate':'Est. weekly checkout'
  return {total,keys,unpriced,note,coverage,diff,market,local,cap,route,costLabel}
 }
 function detail(w,x,t,i){
  const daily=totals(w.days[i],x,extras(i)),work=session(w,t,i)
  return `<details class="wk-day"><summary><b>${date(w,i)}</b><span>${label(w,t,i)}</span><small>${daily.facts[0]} kcal · ${daily.facts[1]} g protein</small></summary>
   ${daily.rows.map((r,j)=>`<div class="wk-row"><span>${slots(x)[j]}</span><b>${clean(r.m.n)}${r.q===1?'':' × '+r.q}</b></div>`).join('')}
   ${extras(i).map(a=>`<div class="wk-row"><span>Extra</span><b>${clean(a.n)}</b></div>`).join('')}
   ${work?'<div class="wk-session">'+ic('Workouts',18)+' '+label(w,t,i)+' · '+trainingTime(work)+'</div>'+routine(work).map(a=>'<div class="wk-row"><span>'+clean(a.name)+'</span><b>'+(a.k?a.sets+' × '+repRange(a,work).join('–'):a.time+' min')+'</b></div>').join(''):''}</details>`
 }
 function overview(w,x,t,showList=true){
  return withPrices(x,()=>{
   const {total:z,keys,coverage,unpriced,note,cap,diff,route,costLabel}=calculate(w,x),count=frequency(w)
   const actual=w.days.map((day,i)=>totals(day,x,extras(i)).facts)
   const short=actual.filter(([c,pr])=>pr<x.protein||Math.abs(c-x.cal)>x.cal*.05).length
   const row=(k,v)=>'<div class="wk-row"><span>'+k+'</span><b>'+v+'</b></div>'
   return `<div class="wk-review"><div class="wk-price">
    <span>${costLabel}</span>
    <strong>${money(z.checkout)}${unpriced?'+':''} <small>of ${money(cap)}</small></strong>
    <p class="${unpriced||diff<0||x.skipRecipes?'wk-alert':''}">${note}</p>
    <div>${money(z.packages)} groceries · ${money(z.orders)} orders${x.fee||z.additions?' · '+money(x.fee+z.additions)+' fees & extras':''}</div></div>
    ${diff<0?'<p class="wk-alert">This combination exceeds your weekly budget. Try more home meals, mark pantry items or compare store prices.</p>':''}
    ${coverage?'<p class="wk-source">'+safeLabel(coverage)+'</p>':''}
    ${x.basis==='portion'?row('Food eaten this week',money(z.portion)+(z.portionMissing?'+':z.portion>cap?' · over budget':'')):''}
    ${x.checkoutCap&&z.checkout>x.checkoutCap?'<p class="wk-alert">Above the separate checkout limit of '+money(x.checkoutCap)+'.</p>':''}
    ${showList&&!route.use?`<details class="wk-day wk-list"><summary><b>Groceries for the week</b><span>${money(z.packages)}${z.unpriced?'+':''}</span><small>${keys.length} ingredients · whole packages · pantry excluded</small></summary>
     ${keys.map(k=>{
      const n=Math.ceil(z.basket[k]/PP.packYield(k,x)),g=goods[k]
      const origin=x.prices[k]!=null?'Your price':x.packageChoices?.[k]?'Selected pack':PP.noPrice(k,x)?'Missing':g.shop||g.retail&&x.groceryMode!=='web'?'Store listing':'Estimate'
      return row(n+' × '+clean(g[0])+'<small>'+clean(x.packageChoices?.[k]?purchaseName(k):g[1])+' · '+origin+'</small>',PP.noPrice(k,x)?'Unpriced':money(n*price(k,x)))
     }).join('')}
     ${Object.keys(x.buy||{}).length?row('Added products',money(x.buyCost||0)+(x.buyMissing?'+':'')):''}</details>`:''}
    ${showList?PaceStores.preview(route):''}
    <p class="wk-avg"><b>${z.rows.length} meals · ${count} workout${count===1?'':'s'}</b><br>Daily average · ${Math.round(z.facts[0]/7)} kcal · ${Math.round(z.facts[1]/7)} g protein</p>
    ${short?'<p class="wk-source">'+short+' day'+(short>1?'s':'')+' below the protein target or outside 5% of the calorie target. Check portions below.</p>':''}
    ${w.days.map((_,i)=>detail(w,x,t,i)).join('')}</div>`
  })
 }
 function bar(workout=false,offer){
  if(!current)return ''
  const w=current,{total:z,coverage,unpriced,note,diff,cap,route,costLabel}=calculate(w,p,offer)
  const count=frequency(w)
  return `<section class="wk-board" aria-label="Week planner">
   <div class="wk-head"><div><span class="wk-kicker">${date(w,0,{month:'short',day:'numeric'})} – ${date(w,6,{month:'short',day:'numeric'})}<span class="wk-meal-number"> · ${w.days.flat().length} meals</span> · ${count} workout${count===1?'':'s'}</span>
    <h2>${workout?label(w,training,w.index):money(z.checkout)+(unpriced?'+':'')+' <small>of '+money(cap)+'</small>'}</h2>
    <span class="wk-caption ${!workout&&(unpriced||diff<0)?'wk-alert':''}">${workout?title()+' · '+(rest()?'No session scheduled':trainingTime(training)):'<span class="wk-basis">'+costLabel+'</span><span class="wk-concise">'+(unpriced?'Subtotal':route.use?'Est. with stores':'Est. checkout')+'</span> · '+note}</span></div>
    <div class="wk-actions">${btn('weekView','Full week','btn')}${workout?btn('weekSchedule','Edit days','btn'):btn(route.use?'splitWalk':'cart',ic('bag',17)+(route.use?'Shop by store':'Grocery list'),'btn')}</div></div>
    <div class="wk-tabs">${w.days.map((_,i)=>`<button data-week-day="${i}" ${todayIndex()===i?'aria-current="date"':''} aria-pressed="${i===w.index}"><span>${todayIndex()===i?'<span class="sr">'+date(w,i,{weekday:'short'})+' </span>Today':date(w,i,{weekday:'short'})}</span> <b><span class="sr">${date(w,i,{month:'long'})} </span>${date(w,i,{day:'numeric'})}</b> <small>${w.phases[i]!=null?ic('Workouts',15):'–'} <span>${label(w,training,i)}</span></small></button>`).join('')}</div>
    ${workout?'':'<div class="budget-fill '+(diff<0?'over':'')+'" aria-hidden="true"><i style="width:'+Math.min(100,100*z.checkout/Math.max(1,cap))+'%"></i></div>'}
    ${workout?'<div class="wk-bottom"><span>'+count+' sessions · '+(7-count)+' unscheduled days</span>'+btn('weekView','View all exercises','textbtn')+'</div>':''}
    ${workout?'':PaceStores.panel(route)}
   </section>`
 }
 function storeInfo(offer){
  const {coverage}=calculate(current,p,offer)
  return '<p class="fine">'+(coverage?safeLabel(coverage):'No grocery items to buy')+'</p>'
 }
 function daySummary(t){
  const [cal,protein]=t.facts
  return `<section class="summary" aria-label="Day totals"><div class="budget"><div class="key">${ic('Meals',18)}${title()} · ${label(current,training,current.index)}</div>
  <div class="wk-daily">${money(t.portion-p.fee)}${t.portionMissing?'+':''} <small>cost of today’s portions</small></div>
  <span class="wk-guide">${money(budget(p))} ÷ 7 = ${money(Math.round(budget(p)/7))}/day average allowance · fees counted once</span></div>
  ${ring(cal,p.cal,'flame','Calories',' kcal')}${ring(protein,p.protein,'bolt','Protein',' g')}</section>`
 }
 function workoutName(){return current?label(current,training,current.index):routineName()}
 function refit(different){
  if(!current)return
  const w=current,i=w.index,days=w.days.slice(),prior=days[i]
  const id=arr=>arr.map(([k])=>k).sort().join(',')
  const reprice=PaceStores.calculator(p,current.trip)
  const before=reprice(basket()).checkout
  const available=candidates(p).filter(a=>!different||id(a.rows)!==id(prior))
  const ranked=available.map(a=>{
   days[i]=a.rows
   const z=reprice(totals(days.flat(),p,PP.extras)),over=Math.max(0,z.checkout-budget(p))
   const repeats=days.filter((d,j)=>j!==i&&id(d)===id(a.rows)).length
   return {rows:a.rows,z,score:a.score+.2*repeats+.002*over+(z.unpriced||z.storeFallback?100:0)}
  }).filter(a=>!different||a.z.checkout<=Math.max(before,budget(p)))
  ranked.sort((a,b)=>a.score-b.score)
  if(!ranked.length){toast('No other mix fits your week. Try a swap or edit preferences.');return}
  plan=ranked[0].rows;update('Updated '+title()+' and your weekly grocery list')
 }
 function shopLink(){
  const raw=basket(),route=PaceStores.forWeek(raw),z=PaceStores.display(raw,route)
  return `<div class="panel wk-shop-link"><div><b>Weekly grocery list · ${money(z.packages)}${z.unpriced?'+':''}</b><p>${route.use?PaceStores.branchNames(route):selectionLabel()} · pantry excluded</p></div>
   ${btn('cart','Edit prices & pantry','btn subtle')}${btn('weekShop',ic('bag',17)+'Checklist','btn dark')}</div>${PaceStores.panel(route,'shop')}`
 }
 // Store progress separately from pantry exclusions. A package change or
 // store change makes an old checkmark inapplicable to that line.
 function shoppingRows(){
  const market=selectedMarket(),t=basket()
  const entries=Object.entries(t.basket).filter(([k])=>!p.pantry.includes(k)).map(([k,n])=>{
   const qty=Math.ceil(n/PP.packYield(k,p)),g=goods[k]
   const source=p.prices[k]!=null?'Your price':p.packageChoices?.[k]?'Selected package':PP.noPrice(k,p)?'Price needed':g.shop||g.retail&&p.groceryMode!=='web'?'Store listing':'Estimate'
   return {k,name:g[0],pack:p.packageChoices?.[k]?purchaseName(k):g[1],qty,source,cost:PP.noPrice(k,p)?null:qty*price(k,p)}
  })
  for(const [k,v] of shoppingEntries()){
   const g=market?stockOffer(market,k,p.groceryMode):null
   entries.push({k,name:v.name,pack:v.pack,qty:v.qty,source:g?.label||'Added product',cost:g?.cost==null?null:g.cost*v.qty})
  }
  return entries.map(o=>({...o,key:JSON.stringify([storeId(market),o.k,o.qty,o.pack])})).sort((a,b)=>a.name.localeCompare(b.name))
 }
 function shopping(){
  if(!current)return
  if(current.trip&&PaceStores.forWeek(basket()).use){PaceStores.open(current.trip.max,true);return}
  const rows=shoppingRows(),z=basket(),picked=current.picked||[]
  const amount=o=>o.cost==null?'Unpriced':money(o.cost)
  const done=rows.filter(o=>picked.includes(o.key)).length
  modal('Weekly checklist',`<div class="wk-shopping">
   <div class="wk-price"><span>Groceries · ${date(current,0)} – ${date(current,6)}</span>
    <strong>${money(z.packages)}${z.unpriced?'+':''}</strong>
    <p>${selectionLabel()}</p>
    <div>${z.unpriced?'Some prices are missing. ':''}${money(z.checkout)}${z.missing||z.unpriced?'+':''} including orders and fees · ${money(budget(p))} budget</div></div>
   ${PaceStores.link(PaceStores.forWeek(z))}
   <p>Check off what you pick up. Prices stay in your budget. Edit the pantry to remove items you already own.</p>
   <div class="wk-check-head"><b id="wk-progress" role="status">${done} of ${rows.length} picked up</b>${btn('cart','Edit list','textbtn')}</div>
   ${rows.map((o,i)=>`<label><input type="checkbox" data-grocery="${i}" ${picked.includes(o.key)?'checked':''}>
    <span><b>${o.qty} × ${clean(o.name)}</b><small>${clean(o.pack)} · ${clean(o.source)}</small></span><strong>${amount(o)}</strong></label>`).join('')||'<p>No groceries to buy.</p>'}
   <div class="wk-actions">${btn('compare','Compare stores','btn dark')}${btn('cart','Prices & pantry','btn')}</div>
  </div>`)
  const box=$('.wk-shopping')
  checklistTools(box,rows.map(r=>({...r,store:selectedMarket()?.name||'Groceries'})))
  box.addEventListener('change',()=>{
   const checked=[...box.querySelectorAll('input:checked')]
   current.picked=checked.map(b=>rows[+b.dataset.grocery].key)
   $('#wk-progress').textContent=checked.length+' of '+rows.length+' picked up'
   persist()
  })
 }
 function editDays(){
  const w=current
  modal('Training days',`<form id="week-schedule"><p>Pick days to train. Sessions alternate across your chosen days. Other days stay open for recovery.</p>
   ${w.days.map((_,i)=>check('day',i,date(w,i),w.phases[i]!=null)).join('')}
   <p class="fine">Changing a session clears its checkmarks. Your workout log stays intact.</p>${submit('Update training days')}</form>`)
 }
 function show(){
  if(!current)return
  modal('Your full week',overview(current,p,training)+btn('cart','Open grocery list','btn dark wide')+btn('weekSchedule','Edit training days','btn wide')+btn('weekPlan','Plan another week','textbtn'))
 }
 function advance(){
  const i=current.phases.findIndex((phase,i)=>phase!=null&&i>current.index)
  if(i===-1){show();return}
  jump(i)
 }
 function restView(){
  const next=current.phases.findIndex((q,i)=>q!=null&&i>current.index)
  return `<section class="panel wk-rest"><span class="eyebrow">${title()}</span><h2>${frequency(current)?'Rest day':'No workout scheduled'}</h2>
  <p>${next<0?'Choose any training day above or edit the schedule.':'Up next · '+date(current,next)+' · '+label(current,training,next)}</p>
  ${next<0?btn('weekSchedule','Choose training days','btn dark'):btn('phase','Go to next workout','btn dark')}</section>`
 }
 document.addEventListener('click',e=>{
  const b=e.target.closest('[data-week-day]')
  if(b)jump(Number(b.dataset.weekDay))
 })
 document.addEventListener('submit',e=>{
  if(e.target.id!=='week-schedule'||!current)return
  e.preventDefault()
  const chosen=new FormData(e.target).getAll('day').map(Number)
  let phase=current.phases.find(n=>n!=null)??0
  const w=snapshot()
  w.phases=w.phases.map((old,i)=>{
   const v=chosen.includes(i)?phase:null
   if(v!=null)phase=1-phase
   if(old!==v||w.phases.slice(0,i).filter(v=>v!=null).length!==chosen.filter(day=>day<i).length)delete w.checks[i]
   return v
  })
  if(!checkTraining(w,training)){toast('Choose equipment for both sessions in Workouts first.');return}
  install(w);Journal.persist();update('Training days updated')
 })
 return {sessionVisit,active,budget,all,basket,quoteGaps,calculate,rowsAt,dayKey,date,label,todayIndex,jump,trip:()=>current?.trip,setTrip:value=>{if(current)current.trip=value},extras,localDate,start,frequency,trainingCount,schedule,session,checkTraining,create,withPrices,
  restore,restoreChecks,progress,clearChecks,align,install,sync,snapshot,record,replaceArea,overview,bar,storeInfo,daySummary,workoutName,
  title,rest,restView,advance,show,editDays,refit,shopLink,shopping,index:()=>current?.index||0}
})()
