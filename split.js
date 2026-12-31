'use strict'
// Compare the identical household basket using branch quotes, never the retailer
// reference catalog. All prices are integer cents. Yields use recipe units.
const PaceStores=(()=>{
 const validCap=n=>[-1,0,1,2].includes(n)
 const nearest=(a,b)=>a.r.d-b.r.d||a.r.id-b.r.id
 const qty=(n,y)=>Math.max(1,Math.ceil(n/y-1e-10))
 const asLine=(o,count)=>({...o,qty:count,subtotal:count*o.cost})
 const rate=(a,b)=>a.cost*b.yieldN-b.cost*a.yieldN||b.yieldN-a.yieldN||nearest(a,b)
 // An entire line may fit best in, for example, one large pack and one
 // smaller one. Enumerate whole packs, filling the residual at the best unit
 // rate. The fractional cost is only a lower bound for pruning, never a quote.
 function cover(n,offers){
  if(!offers.length)return []
  let best=offers.reduce((a,b)=>a.subtotal<=b.subtotal?a:b)
  if(!best.subtotal||offers.length===1)return [best]
  let price=best.subtotal,chosen=[best]
  const sizes=offers.filter(a=>a.cost<price).sort(rate)
  if(sizes.length<2)return chosen
  const unit=sizes[0]
  if(unit.subtotal<=n*unit.cost/unit.yieldN||unit.cost===0)return chosen
  const rest=[]
  // Drop a pack only when another provides at least as much for no more money.
  for(const a of sizes.slice(1)){
   if(a.yieldN===unit.yieldN||sizes.some(b=>b!==a&&b.yieldN>a.yieldN&&b.cost<=a.cost))continue
   if(!rest.some(b=>b.yieldN===a.yieldN))rest.push(a)
  }
  if(!rest.length)return chosen
  const path=[]
  function search(left,paid,i){
   const residual=qty(left,unit.yieldN)
   const cost=paid+residual*unit.cost
   if(cost<price){price=cost;chosen=[...path,asLine(unit,residual)]}
   if(i===rest.length||paid+left*unit.cost/unit.yieldN>price-1+1e-8)return
   const a=rest[i]
   const end=Math.min(qty(left,a.yieldN),Math.floor((price-1-paid)/a.cost))
   for(let q=0;q<=end;q++){
    const need=left-q*a.yieldN,spent=paid+q*a.cost
    if(need<=1e-10){
     if(spent<price){price=spent;chosen=[...path,asLine(a,q)]}
     break
    }
    if(spent+need*unit.cost/unit.yieldN>price-1+1e-8)break
    if(q)path.push(asLine(a,q))
    search(need,spent,i+1)
    if(q)path.pop()
   }
  }
  search(n,0,0)
  return chosen
 }
 function allocate(needs,shops){
  const groups=new Map(),missing=[]
  let total=0,travel=0
  for(const [k,n] of needs){
   const offers=shops.flatMap(s=>s.byKey.get(k)||[])
   const lines=cover(n,offers)
   if(!lines.length){missing.push([k,n]);continue}
   for(const g of lines){
    if(!groups.has(g.r.id)){
     groups.set(g.r.id,{r:g.r,lines:[],total:0})
     travel+=g.r.d
    }
    const group=groups.get(g.r.id)
    group.lines.push(g);group.total+=g.subtotal;total+=g.subtotal
   }
  }
  return {groups:[...groups.values()].sort(nearest),missing,matched:needs.length-missing.length,total,travel}
 }
 const compare=(a,b)=>b.matched-a.matched||a.total-b.total||a.groups.length-b.groups.length||a.travel-b.travel
 function solve(needs,quotes,max=0,drivePrefs=null,start=null,net=null){
  const items=new Map(needs),shops=[],seen=new Set()
  for(const q of quotes){
   if(q.mode!=='local'||!q.r)continue
   const byKey=new Map()
   for(const line of q.lines){
    const n=items.get(line.k)
    if(!(n>0)||!Number.isFinite(line.yieldN)||line.yieldN<=0||!Number.isSafeInteger(line.cost)||line.cost<0||
     (!line.cost&&!line.manual)||line.unavailable||!Number.isSafeInteger(qty(n,line.yieldN)*line.cost))continue
    if(!byKey.has(line.k))byKey.set(line.k,[])
    byKey.get(line.k).push(asLine({...line,n,r:q.r},qty(n,line.yieldN)))
   }
   if(byKey.size)shops.push({r:q.r,byKey})
  }
  // Identical offers at different branches need only one stop. Keep the nearer one.
  const unique=shops.sort(nearest).filter(s=>{
   const id=JSON.stringify(needs.map(([k])=>{const g=s.byKey.get(k);return g?.map(v=>[v.cost,v.yieldN])}))
   if(seen.has(id))return false
   seen.add(id);return true
  })
  let best=allocate(needs,[])
  for(const s of unique){
   const trip=allocate(needs,[s])
   if(compare(trip,best)<0)best=trip
  }
  const single=best.matched&&best.missing.length===0?best.groups[0]:null
  if(max===2){
   for(let i=0;i<unique.length;i++)for(let j=i+1;j<unique.length;j++){
    const trip=allocate(needs,[unique[i],unique[j]])
    if(compare(trip,best)<0)best=trip
   }
  }else if(max!==1){
   const all=allocate(needs,unique)
   if(compare(all,best)<0){
    best=all
    // Keep the minimum cost while removing redundant trips on price ties.
    let kept=unique.slice()
    for(let i=unique.length-1;i>=0;i--){
     const shop=unique[i]
     if(!best.groups.some(g=>g.r===shop.r))continue
     const rest=kept.filter(s=>s!==shop),trial=allocate(needs,rest)
     if(trial.matched===best.matched&&trial.total===best.total&&compare(trial,best)<=0){
      kept=rest;best=trial
     }
    }
   }
  }
  const result={...best,single,max,count:needs.length,stores:shops.length,
   complete:!!needs.length&&!best.missing.length,saving:single?single.total-best.total:null}
  if(!result.complete||!drivePrefs)return result
  const drive=PaceDrive.optimize(needs,shops,cover,allocate,result,drivePrefs,start,net)
  if(!drive)return result
  const trip=max===-1?drive.best:max>0?drive.ranked.find(r=>r.order.length<=max)||drive.selected:drive.selected
  drive.selected=trip
  return {...result,drive,groups:trip.groups,total:trip.total,saving:single?single.total-trip.total:null}
 }
 function needsFor(z,x){
  return Object.entries(z.basket).filter(([k,n])=>n>0&&!x.pantry.includes(k))
   .concat(Object.entries(x.buy||{}).map(([k,v])=>[k,v.qty]))
 }
 function book(needs,x,quotes){
  const stores=needs.length&&spot?storeRows():[]
  const prices=quotes||stores.filter(r=>r.shop||r.store||RETAIL.local[r.key]||branches.has(storeId(r))||cartEdits.has(storeId(r))||Object.keys(x.buy||{}).length).map(r=>groceryQuote(r,'local',needs))
  // Include the same product in alternative comparable sizes on BOTH sides.
  // Do not substitute a specific barcode, an edited package, or an allergy-filtered product.
  return prices.map(q=>{
   if(!q.r.shop||x.avoid.length)return q
   const extra=q.lines.flatMap(g=>{
    if(g.manual||g.unavailable||g.cost==null||exactKey(g.k)||q.r===selectedMarket()&&x.packageChoices?.[g.k])return []
    return matchingSizes(g.k,q.r).map(pack=>({...pack,k:g.k,n:g.n}))
   })
   return extra.length?{...q,lines:q.lines.concat(extra)}:q
  })
 }
 function priceList(z=PaceWeek.basket(),x=p,max=0,quotes=null){
  const needs=needsFor(z,x)
  const a=solve(needs,book(needs,x,quotes),validCap(max)?max:0,x.drive||{},spot?.xy)
  const other=z.orders+x.fee+z.additions
  return {...a,other,week:a.total+other,cap:PaceWeek.budget(x),extraMissing:z.missing,skipped:!!x.skipRecipes,range:limit}
 }
 // Meal swaps can have hundreds of candidate portions. Read the branch offers
 // once per comparison and memoize the cost for each distinct basket.
 function calculator(x,trip){
  if(!validCap(trip?.max)||!spot)return z=>z
  const keys=[...Object.keys(standardGoods),...Object.keys(x.buy||{})]
  const options=book(keys.map(k=>[k,1]),x)
  const memo=new Map()
  return z=>{
   const needs=needsFor(z,x),key=JSON.stringify(needs)
   if(!needs.length)return z
   if(!memo.has(key)){
    const a=solve(needs,options,trip.max,trip.max!==0?x.drive||{}:null,spot?.xy)
    memo.set(key,a.complete?a.total:null)
   }
   const value=memo.get(key)
   if(value==null)return {...z,storeFallback:true}
   return {...z,packages:value,checkout:z.checkout-z.packages+value,unpriced:0}
  }
 }
 const name=r=>textClean(displayBranch(r))
 const grocery=k=>textClean(exactKey(k)?lineName(k):k==='eggs'?'Eggs':standardGoods[k][0])
 const stops=a=>a.groups.length+' store'+(a.groups.length===1?'':'s')
 const branchNames=a=>a.groups.map(g=>name(g.r)).join(' + ')
 const balance=a=>a.extraMissing?'Unpriced extras':a.skipped?'Recipe groceries excluded':money(Math.abs(a.cap-a.week))+(a.week>a.cap?' over budget':' left')
 const oneName=a=>name(a.single.r)+' · '+textClean(a.single.r.addr)
 const savingText=a=>a.max!==0&&a.drive?(a.max===-1?'Best trip · ':'Travel included · ')+stops(a):a.max===1&&a.single?'Best one-store price':a.saving>0?'Save '+money(a.saving):a.single?'One store is enough':a.complete?'Full list across '+stops(a):a.matched+' of '+a.count+' items priced'
 const reference=a=>a.single?'Cheapest single store · '+money(a.single.total)+' at '+oneName(a):'No single store priced every item. Savings unavailable'
 const weekly=a=>money(a.week)+(a.extraMissing?'+':'')+' for the week'
 const pickedKey=g=>JSON.stringify([storeId(g.r),g.k,g.qty,g.yieldN,g.name])
 const decision=(a,pref)=>({...a,selected:validCap(pref?.max),use:validCap(pref?.max)&&a.complete})
 function forWeek(z,x=p,pref=PaceWeek.trip(),quotes=null){
  return decision(priceList(z,x,pref?.max,quotes),pref)
 }
 function display(z,a){
  return a?.use?{...z,packages:a.total,checkout:a.week,unpriced:0}:z
 }
 function summary(a){
  if(!spot)return 'Choose a location to compare grocery prices for the same list.'
  if(!a.count)return 'No groceries to buy after pantry items.'
  if(!a.matched)return 'No matching local prices within '+a.range+' mi. Check prices or add shelf prices in Compare stores.'
  if(!a.complete)return money(a.total)+' for '+a.matched+' of '+a.count+' items. '+(a.max>0?'Try more stops or check missing prices.':'No full-list savings until every item has a price.')
  if(a.max===-1&&a.drive)return PaceDrive.advice(a.drive)
  if(a.max>0&&a.drive)return money(a.total)+' groceries + '+money(a.drive.selected.gas)+' gas at '+stops(a)+'. '+branchNames(a)+'.'
  const text=money(a.total)+' for groceries at '+stops(a)+(a.other||a.extraMissing?' · '+weekly(a):' this week')+'.'
  if(a.saving>0)return text+' Save '+money(a.saving)+' compared with '+money(a.single.total)+' for groceries at '+name(a.single.r)+'.'
  if(!a.single)return text+' '+reference(a)+'.'
  return text+' '+name(a.single.r)+' has the lowest complete price.'+(a.max===1?'':a.max===2?' A second stop won’t lower this total.':' Extra stops won’t lower this total.')
 }
 function link(a){
  if(!a.count)return ''
  if(!spot)return btn('area',ic('pin',16)+'Choose a location to compare stores','btn subtle wide')
  if(!a.matched)return btn('compare','Check nearby prices','btn subtle wide')
  return btn('splitStores',ic('bag',16)+(a.use?'Shop by store':'See store plan'),'btn dark wide')
 }
 function panel(a,place='board'){
  if(!a.count)return ''
  const wide=place==='compare',chosen=a.use
  if(!spot)return wide?'':`<div class="sp-empty">${link(a)}</div>`
  if(!a.matched)return `<div class="sp-empty">${summary(a)}${wide?'':btn('compare','Compare stores','textbtn')}</div>`
  const cost=a.complete?(a.other||a.extraMissing?money(a.total)+' groceries · '+weekly(a):weekly(a)+' · '+branchNames(a)):money(a.total)+' subtotal · missing prices excluded'
  const subtitle=a.max!==0&&a.drive?(a.saving>0?money(a.saving)+' off the cheapest one-store grocery list. ':'')+'Travel is separate from your food budget.':a.single?(a.saving>0?'Compared with '+money(a.single.total)+' at '+name(a.single.r)+' for all groceries.':name(a.single.r)+' covers the entire list.'):(a.complete?reference(a):'A complete comparison needs more prices.')
  if(place==='board')return `<section class="sp-strip sp-quick" aria-label="Grocery savings">
   <div><h3>${ic('spark',17)}${a.saving>0?'Save '+money(a.saving)+' on groceries at '+stops(a):savingText(a)}</h3>
    ${a.selected&&!chosen?'<p>Incomplete prices. Using your original store.</p>':''}
    ${PaceDrive.hint(a.drive)}</div>
    ${btn('splitStores',(chosen?'Your stores':'Store plan')+ic('next',15),'textbtn')}
   </section>`
  return `<section class="sp-strip ${wide?'sp-wide':''}" aria-label="Grocery savings">
   <div><span class="sp-eyebrow">${ic('spark',15)}Pace AI · ${chosen?'Your store plan':'Shopping options'}</span>
    <h3>${savingText(a)}${a.saving>0&&a.max===0?' on groceries at '+stops(a):''}</h3>
    <p><b>${cost}</b></p><p>${subtitle}</p>${PaceDrive.hint(a.drive)}
    ${a.selected&&!a.use?'<p>Your previous store plan has incomplete prices. The weekly estimate uses your selected store.</p>':''}
   </div><div class="sp-cta">${btn('splitStores',(chosen?'View store plan':'See store plan')+ic('next',16),'btn dark')}</div>
  </section>`
 }
 function product(g){
  const detail=textClean(g.name),item=grocery(g.k)
  const origin=g.manual?(g.label==='Your Walmart import'?g.label:'Your price'):textClean(g.label||'Store listing')
  const source=(g.url&&!g.manual&&/^https:\/\//.test(g.url)?ext(g.url,origin):origin)+(g.day?' · '+textClean(g.day):'')
  return `<span class="sp-description"><b>${g.qty} × ${item}</b>
   ${detail&&detail!==item?'<small>'+detail+'</small>':''}
   <small>${money(g.cost)} each${g.weight?' · variable weight':''} · ${source}</small></span>`
 }
 function groups(a,check=false){
  const picked=check?PaceWeek.trip()?.picked||[]:[]
  let i=0
  return a.groups.map(({r,total,lines},j)=>{
   const dest=r.xy?.join(',')
   const urls=dest?ext('https://maps.apple.com/?ll='+dest+'&q='+encodeURIComponent(r.name),'Apple Maps')+ext(maps(dest),'Google Maps'):''
   return `<section class="sp-stop" aria-label="${name(r)} groceries">
    <div class="sp-stop-title"><span class="sp-number">${j+1}</span><div><b>${name(r)}</b><small>${showMiles(r)} · ${textClean(r.addr)}</small></div><strong>${money(total)}</strong></div>
    ${check&&urls?'<div class="sp-maps">'+urls+'</div>':''}
    ${lines.map(g=>{
     const idx=i++
     const tick=check?`<input type="checkbox" data-pick-store="${idx}" aria-label="Pick up ${g.qty} × ${grocery(g.k)} at ${name(r)}" ${picked.includes(pickedKey(g))?'checked':''}>`:''
     const diff=a.single?.lines.filter(b=>b.k===g.k).reduce((sum,b)=>sum+b.subtotal,0)
     const split=a.groups.reduce((n,o)=>n+o.lines.filter(b=>b.k===g.k).length,0)>1
     const hint=split?'Mixed packs':diff>g.subtotal?'Save '+money(diff-g.subtotal):''
     return `<div class="sp-item">${tick}${product(g)}<span class="sp-cost">${money(g.subtotal)}${hint?'<small>'+hint+'</small>':''}</span></div>`
    }).join('')}
   </section>`
  }).join('')
 }
 function missing(a){
  return a.missing.length?`<div class="sp-warning"><b>Still needed · ${a.missing.length}</b>
   <p>${a.missing.map(([k,v])=>grocery(k)+' ('+comparisonAmount(k,v)+')').join(' · ')}</p>
   <p>These items aren’t priced for this trip. They’re left out of the subtotal.${a.max>0?' Try allowing more stops.':''}</p></div>`:''
 }
 function explanation(a){
  return `<p class="sp-note">${a.stores} store${a.stores===1?'':'s'} with matching prices within ${a.range} mi. Pace compares whole packages, including matching sizes, using local listings, observations and entered prices. Equivalent ingredients can vary by brand. Check labels before buying. Shelf prices and availability can change. Grocery prices exclude travel and unentered taxes and fees.${a.skipped?' Recipe groceries are excluded.':''}</p>`
 }
 function preview(a){
  if(!a.count||!a.matched)return ''
  const comparison=a.max!==0&&a.drive?money(a.total)+' groceries':a.saving>0?money(a.single.total)+' at one store → '+money(a.total)+' at '+stops(a):stops(a)
  return `<details class="wk-list sp-preview"><summary><span class="sp-eyebrow">${ic('spark',15)}Pace AI · ${a.use?'Your store plan':'Shop by store'}</span>
    <b>${savingText(a)}${a.max!==0&&a.drive?'':a.saving>0?' on groceries':' · '+money(a.total)+(a.complete?' groceries':' subtotal')}</b>
    <small>${comparison}${a.complete&&(a.other||a.extraMissing)?' · '+weekly(a):''} · See items</small>${a.drive?'<small class="dr-preview">'+PaceDrive.verdict(a.drive)+' · '+Math.round(a.drive.best.sec/60)+' min driving</small>':''}</summary>
    <p>${reference(a)}</p>${groups(a)}${missing(a)}${explanation(a)}</details>`
 }
 function breakdown(a){
  const title=a.complete?'Grocery total':'Known grocery subtotal'
  const diff=a.saving>0?Math.round(100*a.saving/a.single.total):0
  return `<div class="sp-hero">
   <div class="sp-eyebrow">${ic('spark',16)}Pace AI · ${stops(a)}</div>
   <div class="sp-price"><div><span>${title}</span><strong>${money(a.total)}${a.complete?'':'+'}</strong></div>
   ${a.single?`<div class="sp-save"><span>${a.max===1?'One store':'Est. savings'}${diff>0?' · '+diff+'%':''}</span>
    <b>${a.max===1?'Best quote':money(a.saving)}</b></div>`:''}</div>
   <p>${reference(a)}.${a.single?' Includes matching pack sizes.':''}</p>
   ${a.single&&!a.saving&&a.max!==1?'<p>'+(a.max===2?'A second stop':'Extra stops')+' won’t lower this total.</p>':''}
   ${a.complete?`<div class="sp-total"><b>${weekly(a)}</b><span>${balance(a)}</span></div>
   <small>${money(a.cap)} budget${a.other?' · includes '+money(a.other)+' in orders, fees and extras':''}</small>`:
   `<div class="sp-total"><b>${a.matched} of ${a.count} items priced</b></div>`}
  </div>`
 }
 function open(max,shop=false){
  if(!PaceWeek.active()){PaceSetup.open();return}
  if(!spot){areaPicker();return}
  const pref=PaceWeek.trip()
  if(!validCap(max))max=validCap(pref?.max)?pref.max:-1
  const a=priceList(PaceWeek.basket(),p,max)
  const active=max===pref?.max&&a.complete
  const mode=shop&&active
  const lines=a.groups.flatMap(g=>g.lines)
  const action=active?btn('splitWalk','Open store checklist','btn dark wide'):btn('splitApply:'+max,'Use this plan & shop','btn dark wide')
  const done=()=>lines.filter(g=>PaceWeek.trip()?.picked?.includes(pickedKey(g))).length+' of '+lines.length+' picked up'
  modal(mode?'Shop by store':'Your store plan',`<div class="sp-dialog">
   ${mode?'':`<div class="sp-modes dr-modes" role="group" aria-label="Shopping strategy">
    ${[[-1,'Best trip'],[0,'Low prices'],[2,'Up to 2'],[1,'One store']].map(([v,s])=>`<button type="button" data-do="splitStores:${v}" aria-pressed="${v===max}">${s}</button>`).join('')}</div>`}
   ${a.matched?(a.drive&&max!==0?'':breakdown(a))+PaceDrive.card(a,mode,mode?'':action):'<p class="sp-warning">'+summary(a)+'</p>'}
   ${mode?`<div class="sp-progress"><b id="sp-progress" role="status">${done()}</b>${btn('splitStores','Change plan','textbtn')}</div>`:
    (a.complete&&!a.drive?action:'')+'<div class="sp-tools">'+btn('compare','Check prices & radius','textbtn')+(validCap(pref?.max)?btn('splitReset','Use original list','textbtn'):'')+'</div>'}
   ${!a.drive&&!mode?PaceRoute.link():''}${groups(a,mode)}${missing(a)}
   ${a.matched?explanation(a):''}
   ${a.complete&&!mode?action:''}
   ${btn('cart','Edit groceries & pantry','btn wide')}
  </div>`)
  if(!mode)PaceDrive.schedule()
  if(mode)checklistTools($('.sp-dialog'),a.groups.flatMap(({r,lines})=>lines.map(g=>({
   store:r.name,name:grocery(g.k),pack:g.name&&g.name!==grocery(g.k)?g.name:'',qty:g.qty,cost:g.subtotal
  }))))
  if(mode)$('.sp-dialog').addEventListener('change',e=>{
   const el=e.target
   if(el.dataset.pickStore==null)return
   const picked=new Set(PaceWeek.trip().picked||[]),key=pickedKey(lines[+el.dataset.pickStore])
   if(el.checked)picked.add(key);else picked.delete(key)
   PaceWeek.trip().picked=lines.map(pickedKey).filter(k=>picked.has(k))
   $('#sp-progress').textContent=done();persist()
  })
 }
 function apply(max){
  if(!PaceWeek.active())return
  const valid=validCap(max)
  if(valid&&!priceList(PaceWeek.basket(),p,max).complete){open(max);return}
  PaceWeek.setTrip(valid?{max,picked:PaceWeek.trip()?.picked||[]}:null)
  persist();render()
  if(valid)open(max,true)
  else{dialog.close();toast('Using your original grocery list')}
 }
 function asks(s){
  if(PaceDrive.asks(s))return true
  const text=s.toLowerCase()
  if(/\$\s*\d|\b(?:kcal|calories|protein|workouts?|meal plan|swap|replace|diet|create my week)\b/.test(text))return false
  return /\b(?:shop|shopping|shops|groceries|grocery|stores?|supermarkets?|aldi|kroger|walmart|fresh thyme|my list|my basket|my cart)\b/.test(text)&&
   /\b(?:split|cheapest|lowest|saves?|saving|savings|less|compare|comparison|cheaper|best|which|where|multiple|different|optimi[sz]e|one store|two stores|2 stores|by store|each store|per store)\b/.test(text)||
   /\bwhere (?:can|should|do|would) i buy\b|\b(?:split my list|shop by store|store plan)\b/.test(text)
 }
 function answer(s,message){
  if(PaceDrive.asks(message)&&(!s.week||!spot))return PaceRoute.reply()
  if(!s.week)return {reply:'Build a week first. I’ll compare the same grocery list across nearby stores.',action:btn('weekPlan','Plan my week','btn dark')}
  if(!spot)return {reply:'Choose a city or ZIP so I can compare prices at nearby stores.',action:btn('area','Choose location','btn dark')}
  const drive=PaceDrive.asks(message),settings=PaceDrive.trial(message,s.food.drive)
  const max=drive?-1:/\b(?:up to |only |at most |limit [^.!?]*?)?(?:2|two) stores\b/i.test(message)?2:
   /\b(?:only (?:shop at )?(?:one|1) store|cheapest single store|one stop only)\b/i.test(message)?1:0
  const prefs=drive?{...s.food,drive:settings}:s.food
  const a=PaceWeek.withPrices(prefs,()=>priceList(totals(s.week.days.flat(),prefs,PP.extras),prefs,max))
  if(drive&&!a.drive)return PaceRoute.reply()
  const body=a.groups.map(g=>name(g.r)+' · '+money(g.total)+'\n'+g.lines.map(l=>l.qty+' × '+grocery(l.k)).join(', ')).join('\n\n')
  const draft=!!$('#pace-result .pace-review')
  return {reply:(draft?'For your preview, ':'')+summary(a)+(!drive&&a.drive?'\n\nBest trip · '+PaceDrive.advice(a.drive):'')+(body?'\n\n'+body:'')+(a.matched?'\n\nBased on available local prices. Unentered fees are excluded.':''),
   action:draft?'':drive&&a.drive?PaceDrive.trialButton(settings,s.food.drive):a.matched?btn('splitStores:'+max,'See items & addresses','btn dark'):btn('compare','Compare stores','btn dark')}
 }
 function saveTrip(trip){
  if(!validCap(trip?.max))return
  const needs=new Set(groceryNeeds().map(([k])=>k))
  const prices=[]
  for(const [id,data] of cartEdits)for(const [k,c] of Object.entries(data))
   if(needs.has(k)&&Number.isInteger(c))prices.push([id,k,c])
  // Keep checked local listings for this basket only, alongside shelf edits.
  // Without them a resumed plan could silently switch stores or revive a sold-out item.
  const checked=[],fresh=[]
  for(const [id,data] of branches)for(const k of needs){
   const v=data[k]
   if(v?.date&&Number.isInteger(v.price))checked.push([id,k,v.price,v.date])
  }
  if(quoteDates.size)for(const r of storeRows().filter(r=>r.shop))for(const k of needs){
   if(!FRESH[r.shop]?.[0][k])continue
   for(const g of [priceSource(r,k),...matchingSizes(k,r)]){
    const id=listingId(g.url),v=quoteDates.get(id)
    if(id&&v)fresh.push([id,...v])
   }
  }
  return {max:trip.max,picked:trip.picked,range:limit,prices,checked,fresh}
 }
 function restoreTrip(data){
  if(!validCap(data?.max))return
  if([1,3,5,10,15,25,50].includes(data.range))limit=data.range
  const ids=new Map(places.filter(r=>r.type==='Groceries').map(r=>[storeId(r),r]))
  const rows=v=>Array.isArray(v)?v.slice(0,500).filter(Array.isArray):[]
  const current=(c,d)=>Number.isInteger(c)&&c>=0&&c<=200000&&typeof d==='string'&&/^\d{4}-\d\d-\d\d$/.test(d)&&d>=RETAIL.day
  for(const [id,k,price,date] of rows(data.checked)){
   const r=ids.get(id)
   if(!r||!RETAIL.stores[r.key]||typeof k!=='string'||!Object.hasOwn(standardGoods,k)||!current(price,date))continue
   const was=exactShop(r)
   if(!was[k]?.date||was[k].date<date)branches.set(id,{...was,[k]:{price,date}})
  }
  const fresh=new Map(rows(data.fresh).filter(([id,c,d])=>c>0&&current(c,d)&&typeof id==='string').map(([id,c,d])=>[id,[c,d]]))
  if(fresh.size)for(const r of ids.values()){
   if(!r.shop||!FRESH[r.shop])continue
   const [base,more]=FRESH[r.shop]
   const update=(v,i)=>{
    const id=listingId(freshLink(r.shop,v[3])),today=fresh.get(id)
    if(today&&(!quoteDates.has(id)||quoteDates.get(id)[1]<=today[1])){
     quoteDates.set(id,today);v[i]=today[0]
    }
   }
   Object.values(base).forEach(v=>update(v,1));more.forEach(v=>update(v,2))
  }
  if(fresh.size||data.checked?.length)setShoppingSource()
  if(Array.isArray(data.prices))for(const a of data.prices.slice(0,500)){
   if(!Array.isArray(a))continue
   const [id,k,c]=a
   if(ids.has(id)&&typeof k==='string'&&Object.hasOwn(standardGoods,k)&&Number.isInteger(c)&&c>=0&&c<=200000)
    cartEdits.set(id,{...cartEdits.get(id),[k]:c})
  }
  const picked=Array.isArray(data.picked)?data.picked.filter(v=>typeof v==='string'&&v.length<512).slice(0,500):[]
  return {max:data.max,picked}
 }
 return {solve,calculator,priceList,forWeek,display,link,panel,preview,open,apply,asks,answer,saveTrip,restoreTrip,branchNames,summary}
})()
