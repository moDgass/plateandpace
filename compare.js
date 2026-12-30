'use strict'
// Prices are integer cents and yields are in the same recipe units as PP.goods.
// Each offer belongs either to a particular branch or to a separate web catalog.
const branches=new Map(),cartEdits=new Map(),picks={},marketNotes=new Map()
let listRefresh=null
let compareSort='cost',localOnly=false,focusBranch=null,marketGeneration=0
const branchType=r=>r?.retailer||RETAIL.stores[r?.key]?.[0]
function storeId(r){return r?.shop?'fresh'+r.shop:r?.wm?'wm'+r.wm:r?.key}
function exactShop(r){return branches.get(storeId(r))||RETAIL.local[r.key]||{}}
function marketCount(r){return Object.values(exactShop(r)).filter(v=>v>0||v?.price>0).length}
function clearComparison(){
 delete p.packageChoices
 marketGeneration++;listRefresh=null;resetItems();marketNotes.clear();cartEdits.clear();branches.clear();focusBranch=null;localOnly=false
 delete p.weekAuto;delete p.groceryStore;delete p.groceryMode;delete p.checkedPrices
}
function webListing(b,z,sku){
 return 'https://www.'+(b==='a'?'aldi.us':'instacart.com')+'/landing?postal_code='+z+'&product_id='+sku+'&retailer_id='+(b==='a'?12:b==='w'?1487:b==='f'?377:58)
}
function selectedMarket(){
 return p.groceryStore?places.find(r=>r.type==='Groceries'&&storeId(r)===p.groceryStore):nearShop
}
function selectionLabel(){
 const r=selectedMarket()
 if(!r)return 'Estimated packages'
 return (p.groceryMode==='web'?r.name+' · retailer listings only':r.name+' · '+r.addr)
}
function observedPrice(r,k){
 if(!r.store)return
 let result
 for(const [id,code,cost,sale,day] of r.store[5]){
  const item=OBSERVED_PACKS[code]
  if(!item||item[0]!==k||sale||!cost||day<'2026-01-01'||day<=result?.day)continue
  const name=(k==='eggs'?'Large eggs':k==='bread'?'Honey wheat bread':standardGoods[k][0])+' · '+clean(item[1])
  result={name,yieldN:item[2],cost,url:'https://prices.openfoodfacts.org/prices/'+id,label:'Open Prices observation',day,observed:true}
 }
 return result
}
function priceSource(r,k,mode='local'){
 if(exactKey(k))return stockOffer(r,k,mode)
 const b=branchType(r),base=standardGoods[k],spec=RETAIL.ref[b]?.[k]
 const day=RETAIL.day
 if(mode==='web'&&spec){
  const [name,yieldN,cost,url]=spec
  return {name,yieldN,cost,url,day,label:'Retailer listing',weight:k==='banana'&&b!=='k'}
 }
 if(r.shop){
  const a=FRESH[r.shop]?.[0][k]
  if(a){
   const [name,cost,yieldN,slug]=a,url=freshLink(r.shop,slug)
   return {name:k==='eggs'?name.split(' - ')[0]+' · assumed dozen':name,yieldN,cost,url,day:quoteDates.get(listingId(url))?.[1]||day,label:'Fresh Thyme online',weight:['banana','chicken'].includes(k)}
  }
 }
 const observed=observedPrice(r,k)
 if(observed)return observed
 const item=RETAIL.items[b]?.[k],meta=RETAIL.stores[r.key]
 if(item&&meta){
  const [sku,,,name,yieldN]=item
  const snapshot=exactShop(r)[k],cost=snapshot?.price??snapshot
  return {name,yieldN,cost:cost>0?cost:null,unavailable:cost===0,url:webListing(b,meta[1],sku),day:snapshot?.date||day,label:b==='a'?'ALDI online':'Instacart',weight:k==='banana'}
 }
 return {name:spec?.[0]||base[0]+' · '+base[1],yieldN:spec?.[1]||base[3],cost:null,url:spec?.[3],label:spec?'Check retailer':'No listing'}
}
function cartPack(r,k,mode,includeSwap=false){
 if(includeSwap&&p.packageChoices?.[k]&&storeId(r)===storeId(selectedMarket()||{})&&(mode||"local")===(p.groceryMode||"local"))return packageOffer(k)
 const g=priceSource(r,k,mode)
 const edit=cartEdits.get(storeId(r))?.[k]
 if(mode==='local'&&!exactKey(k)&&Number.isInteger(edit))return {...g,cost:edit,manual:true,unavailable:false}
 return g
}
function setCatalogPack(a,r,k){
 const g=cartPack(r,k,p.groceryMode)
 a[11]=1;a[10]=0
 if(g.cost==null){if(!p.weekAuto)a.unpriced=true;return}
 a[1]=g.name;a[2]=g.manual?(priceSource(r,k).cost??standardGoods[k][2]):g.cost;a[3]=g.yieldN;a.retail=g
 if(k==='rice'&&branchType(r)==='a'&&p.groceryMode!=='web'){a[4]=135;a[5]='g cooked'}
 if(k==='eggs'){a[0]='Large eggs';a[6]=72;a[7]=6.3;a[8]=.4;a[9]=4.8}
}
function storeRows(){
 return places.filter(r=>r.type==='Groceries'&&r.d<=limit&&!/fuel center|gas station/i.test(r.name))
}
function groceryNeeds(){
 return Object.entries(PaceWeek.basket().basket).filter(([k,n])=>n>0&&!p.pantry.includes(k)).concat(shoppingEntries().map(([k,x])=>[k,x.qty]))
}
function groceryQuote(r,mode,needs=groceryNeeds()){
 const lines=needs.map(([k,n])=>{
  const pack=cartPack(r,k,mode,true)
  const qty=Math.ceil(n/pack.yieldN)
  return {...pack,k,n,qty,subtotal:pack.cost==null?null:qty*pack.cost}
 })
 const quoted=lines.filter(a=>a.subtotal!=null)
 const complete=!!lines.length&&quoted.length===lines.length
 return {r,mode,lines,complete,matched:quoted.length,total:quoted.reduce((sum,a)=>sum+a.subtotal,0)}
}
function groceryEdits(){
 const r=selectedMarket()
 if(!r||p.groceryMode==='web')return
 const edits={}
 for(const k of Object.keys(goods))if(Number.isInteger(p.prices[k]))edits[k]=p.prices[k]
 cartEdits.set(storeId(r),edits)
}
function saveListDraft(){
 if(!$('#cart'))return true
 if(!$('#cart').reportValidity())return false
 p=quote();groceryEdits();setShoppingSource();variants=[];persist();render()
 return true
}
function chooseMarket(id,mode){
 const r=places.find(r=>r.id===id)
 if(!r||!groceryQuote(r,mode).complete)return
 const old=selectedMarket()
 if((!old||p.groceryMode==='web')&&Object.keys(goods).some(k=>p.prices[k]!=null)&&!confirm('Replace your edited package prices with this comparison?'))return
 groceryEdits()
 if(old!==r||(p.groceryMode||"local")!==mode)delete p.packageChoices
 PaceWeek.setTrip(null);delete p.weekAuto;p.groceryStore=storeId(r);p.shop=r.shop||0;p.groceryMode=mode
 for(const k of Object.keys(goods))delete p.prices[k]
 if(mode==='local')Object.assign(p.prices,cartEdits.get(storeId(r))||{})
 setShoppingSource();syncPurchases();variants=[];rememberChecked();persist();go('Meals');cart()
}
function rememberChecked(){
 const r=selectedMarket()
 p.checkedPrices=r&&p.groceryMode==='local'?branches.get(storeId(r)):undefined
}
function restoreMarket(){
 const r=selectedMarket()
 if(r&&RETAIL.stores[r.key]&&p.checkedPrices){
  const checked={...RETAIL.local[r.key]}
  for(const k of Object.keys(standardGoods)){
   const v=p.checkedPrices[k]
   if(Number.isInteger(v?.price)&&v.price>=0&&v.price<=200000&&/^\d{4}-\d\d-\d\d$/.test(v.date)&&v.date>=RETAIL.day)checked[k]={price:v.price,date:v.date}
  }
  branches.set(storeId(r),checked)
 }
 groceryEdits();setShoppingSource();syncPurchases()
}
function basketEdit(){
 const extras=p.moreGroceries||{}
 modal('Add groceries',`<p>Choose extra staples here or search for specific products. Quantities are for the household. These affect checkout only. Enter 0 to remove an extra.</p>
 ${btn('shop',ic('search',16)+'Find a product','btn subtle wide')}<form id="bulkGoods">${Object.entries(standardGoods).map(([k,g])=>`<label class="addStaple"><span>${k==='eggs'?'Eggs':k==='granola'?'Granola':standardGoods[k][0]}<small>${comparisonAmount(k,1)} per unit</small></span><input name="${k}" type="number" min="0" max="120" step="1" value="${extras[k]||0}" inputmode="numeric"></label>`).join('')}
 ${submit('Update groceries')}</form>`)
}
function editBranch(id){
 const r=places.find(r=>r.id===id)
 if(!r)return
 modal('Enter store prices',`<p><b>${r.name}</b><br>${r.addr}</p><p class="fine">Enter dollars per package. Leave a field blank to use the published price if available. Edits stay with this store in this area. Applying a store also updates your shopping list.</p>
 <form id="shelfEdit" data-index="${r.id}">${groceryNeeds().map(([k])=>{
  if(r===selectedMarket()&&p.groceryMode!=='web'&&p.packageChoices?.[k])return `<p>${purchaseName(k)} · ${money(price(k,p))} <small>Change this size or price in Compare package sizes.</small></p>`
  const g=priceSource(r,k),edit=exactKey(k)?(g.manual?g.cost:null):cartEdits.get(storeId(r))?.[k]
  return `<label class="addStaple"><span>${g.name}<small>${g.cost==null?'No store price':g.label+' · '+money(g.cost)}</small></span><input name="${k}" type="number" step=".01" min="0" max="2000" inputmode="decimal" placeholder="USD" value="${edit==null?'':(edit/100).toFixed(2)}"></label>`
 }).join('')}${submit('Save store prices')}</form>`)
}
function groceryForm(f,d){
 if(f.id==='bulkGoods'){
  const more={}
  for(const [k,v] of d)if(Object.hasOwn(standardGoods,k)&&+v>0){
   more[k]=+v
   if((p.moreGroceries?.[k]||0)<+v)p.pantry=p.pantry.filter(x=>x!==k)
  }
  p.moreGroceries=more;variants=[];update();if(view!=='Compare')cart()
  return
 }
 const r=places.find(v=>v.id===+f.dataset.index)
 if(!r)return
 const next={...cartEdits.get(storeId(r))}
 for(const [k,v] of d)if(exactKey(k)&&p.buy?.[k])applyShelfPrice(r,k,v===""?null:Math.round(100*Number(v)))
 else if(Object.hasOwn(goods,k)){
  if(v==='')delete next[k];else next[k]=Math.round(100*Number(v))
 }
 cartEdits.set(storeId(r),next)
 if(r===selectedMarket()&&p.groceryMode!=='web'){
  for(const k of Object.keys(goods))delete p.prices[k]
  Object.assign(p.prices,next);setShoppingSource();variants=[]
 }
 focusBranch=r.id;update()
}
function compareOpen(id){
 if(!saveListDraft())return
 focusBranch=Number.isInteger(id)?id:null
 go('Compare')
}
const showMiles=r=>r.d<.1?'&lt;0.1 mi':r.d.toFixed(1)+' mi'
function comparisonAmount(k,n){
 if(exactKey(k))return unitCount(n)
 if(k==='rice')return num(n*45)+' g dry'
 if(k==='broccoli')return num(n*85)+' g'
 return amount(k,n)
}
function storeLine(g){
 const label=g.manual?(g.label==='Your Walmart import'?g.label:'Your price'):(g.cost==null?(g.unavailable?'Listed unavailable':'No local price'):g.label)
 return `<div class="dealLine"><div><b>${g.name}</b><small>Need ${g.name.startsWith('Ready-to-heat')?'~'+num(g.n*135)+' g cooked (3× dry weight)':comparisonAmount(g.k,g.n)} · ${g.qty} × ${g.cost==null?'—':money(g.cost)}${g.weight?' · variable weight':''}</small>
 <small>${g.manual?label+(g.day?' · '+g.day:''):g.url?ext(g.url,label)+(g.cost!=null||g.unavailable?' · '+g.day:''):label}</small></div>
 <b>${g.subtotal==null?'—':money(g.subtotal)}</b></div>`
}
const cmpPrices=(a,b)=>Number(b.complete)-Number(a.complete)||(compareSort==='distance'?a.r.d-b.r.d:0)||b.matched-a.matched||a.total-b.total||a.r.d-b.r.d
function marketCard(q,best,group){
 const {r,mode,complete,total,matched,lines}=q,web=mode==='web',b=branchType(r)
 const detail=focusBranch===r.id&&!web,manual=lines.filter(a=>a.manual).length
 const active=selectedMarket()===r&&(p.groceryMode||'local')===mode
 const stamp=manual===lines.length?'Your prices':(lines.some(a=>a.observed)?'Open Prices · past observations':r.shop?(lines.some(a=>a.label==='Instacart')?'Online listings':'Fresh Thyme online'):b==='a'?'ALDI online':b==='w'&&lines.some(x=>x.label?.startsWith('Walmart #'))?(lines.some(x=>x.label==='Instacart'&&x.cost)?'Online listings':'Walmart online'):b==='k'||b==='w'?'Instacart':'Store prices')+(manual?' + yours':'')
 const delta=complete&&best!=null?total-best:null
 const note=marketNotes.get(storeId(r))
 const expandable=!web&&publicPrices&&lines.some(g=>canCheckLine(r,g.k))
 const head=web?'Retailer listing':matched?stamp:'Local prices missing'
 const checks=expandable?btn('checkStore:'+r.id,ic('refresh',14)+(note?.busy?'Checking…':'Check prices'),'textbtn'):''
 return `<article class="deal${detail?' chosen':''}" id="deal-${mode}-${r.id}">
 <div class="dealTop"><div><span class="marketTag">${head}</span><h3>${displayBranch(r)}${active?' · selected':''}</h3>
 <div class="fine">${showMiles(r)} · ${r.addr}</div></div>
 <div class="dealTotal"><b>${matched?money(total):'—'}</b><small>${complete?'Full list':matched?'Subtotal':'Unpriced'}</small></div></div>
 ${web&&group.length>1?`<select aria-label="Nearby ${r.name} branches, shared web price" data-retailer="${b}">${options(group.map(x=>[x.id,showMiles(x)+' · '+x.addr]),r.id)}</select>`:''}
 <div class="dealFlags"><span class="${complete?'passFlag':'missFlag'}">${matched}/${lines.length} priced</span>${delta===null?'':delta===0?'<span class="passFlag">Lowest full list</span>':'<span>'+money(delta)+' more</span>'}
 ${lines.some(x=>x.weight&&x.cost!=null)?'<span>Weight varies</span>':''}</div>
 <details ${detail?'open':''}><summary>See ${lines.length} item${lines.length===1?'':'s'} &amp; sources</summary>
 ${lines.map(storeLine).join('')}
 <div class="dealLinks">${officialLink(r,'Store website')}${btn('maps:'+r.id,'Map '+ic('pin',14),'textbtn')}</div>
 </details>
 <div class="dealLinks">${!web?btn('shelf:'+r.id,'Enter prices','textbtn'):btn('shelf:'+r.id,'Enter local prices','textbtn')}
 ${checks}</div>
 ${!web&&note?`<div class="fine" role="status">${note.text}</div>`:''}
 ${complete?btn('useBasket:'+r.id+':'+mode,web?'Use retailer prices':'Use this store',delta===0?'btn dark wide':'btn subtle wide'):''}</article>`
}

function priceOverview(near,web){
 const hideWeb=localOnly||!web.length
 const byName=new Map()
 for(const q of near.filter(q=>q.matched||branchType(q.r)).sort((a,b)=>b.matched-a.matched||a.total-b.total||a.r.d-b.r.d)){
  const name=q.r.name
  if(!byName.has(name))byName.set(name,{name,closest:q,count:0})
  byName.get(name).count++
 }
 for(const q of web)if(byName.has(q.r.name))byName.get(q.r.name).ref=q
 const rows=[...byName.values()].sort((a,b)=>cmpPrices(a.closest,b.closest))
 if(!rows.length)return ''
 const cell=q=>q?btn('jumpDeal:'+q.r.id+':'+q.mode,`<b>${q.matched?money(q.total):q.lines.some(g=>canCheckLine(q.r,g.k))?'Check':'Enter'}</b>${!q.complete&&q.matched?'<small>'+q.matched+'/'+q.lines.length+' priced</small>':q.lines.some(x=>x.observed)?'<small>Historical</small>':''}`,'jumpCost'+(q.complete?'':' partCost')):'—'
 return `<div class="fastPrices"><table><caption>Compare by retailer</caption><thead><tr><th scope="col">Grocer</th><th scope="col">Local</th>${hideWeb?'':'<th scope="col">Retailer web</th>'}</tr></thead><tbody>
 ${rows.map(({name,closest:q,count,ref})=>`<tr><th scope="row">${name}<small>${count} ${count===1?'store':'stores'}</small></th><td>${cell(q)}</td>${hideWeb?'':'<td>'+cell(ref)+'</td>'}</tr>`).join('')}
 </tbody></table><p class="fine">Local shows the lowest full list per grocer where available. ${PaceWeek.active()?'This table uses your selected or standard packs. Pace AI also checks alternative sizes.':''}${hideWeb?'':' Web prices are unconfirmed locally.'} Tap a price for details.</p></div>`
}
function jumpToDeal(id,mode){
 const el=$('#deal-'+mode+'-'+id)
 if(!el)return
 const parent=el.closest('.checkOthers')
 if(parent)parent.open=true
 if(!el.querySelector('[data-do^="checkStore"]')&&el.querySelector('.dealTotal b')?.textContent==='—'){editBranch(id);return}
 el.querySelector('details').open=el.querySelector('.dealTotal b')?.textContent!=='—'
 const focus=el.querySelector('details').open?el.querySelector('summary'):el.querySelector('[data-do^="checkStore"]')
 focus?.focus({preventScroll:true})
 el.scrollIntoView({block:'start'})
}
function compareView(){
 const needs=groceryNeeds(),n=needs.length,stores=storeRows()
 const groups={}
 for(const r of stores){
  const b=branchType(r)
  if(b)(groups[b]??=[]).push(r)
 }
 const top=heading('Compare stores',(PaceWeek.active()?'Weekly groceries near ':'Groceries near ')+city()+'. Straight-line distance, before taxes and fees.',btn('area',ic('pin',16)+'Change location','btn subtle')+btn('cart',ic('bag',16)+'Shopping list','btn dark')+PaceRoute.link())
 const extra=shoppingEntries().length
 const intro=searchInvite()+walmartInvite()+`<div class="compareIntro"><div><h2>${n?n+' item'+(n===1?'':'s')+' to buy':'No groceries to buy'}</h2>
 <p>${n?'Whole packages for '+p.people+' at home · pantry excluded.':'Add staples, choose a meal to cook, or uncheck pantry items in your list.'}</p></div>
 <div class="dealLinks">${btn('staples','+ Add groceries','btn')}${btn('backMeals','Meal plan','btn')}</div>
 ${n?'<details class="basketDetail"><summary>View quantities</summary><div class="basketBits">'+needs.map(([k,v])=>'<span>'+(exactKey(k)?lineName(k):k==='eggs'?'Eggs':k==='granola'?'Granola':standardGoods[k][0])+' · '+comparisonAmount(k,v)+'</span>').join('')+'</div></details>':''}</div>`
 if(!n)return top+intro+recipeChoice()
 const qLocal=stores.map(r=>groceryQuote(r,'local',needs))
 const local=qLocal.filter(q=>q.matched||branchType(q.r)||q.r.shop||q.r.id===focusBranch)
 const refs=Object.entries(groups).map(([b,rs])=>groceryQuote(rs.find(r=>r.id===(picks[b]??focusBranch))||rs[0],'web',needs))
 if(extra)refs.length=0
 const section=(qs,web=false)=>{
  const full=qs.filter(q=>q.complete),best=full.length>1?Math.min(...full.map(q=>q.total)):null
  const listed=qs.sort(cmpPrices)
  if(!web&&focusBranch!=null)listed.sort((a,b)=>Number(b.r.id===focusBranch)-Number(a.r.id===focusBranch))
  return '<div class="dealGrid">'+listed.map(q=>marketCard(q,best,groups[branchType(q.r)])).join('')+'</div>'
 }
 const priced=local.filter(q=>q.matched||q.r.id===focusBranch||marketNotes.has(storeId(q.r)))
 const rest=local.filter(q=>!priced.includes(q))
 const choose=stores.length?`<div class="marketPicker"><label>Compare any nearby grocery store<select id="chooseBranch">${options([['','Select a store…'],...stores.map(r=>[r.id,showMiles(r)+' · '+r.name+' · '+r.addr])],focusBranch??'')}</select></label>${btn('compareBranch','View store','btn subtle')}</div>`:''
 const more=rest.length?`<details class="checkOthers" ${!priced.length&&localOnly?'open':''}><summary>Check individual locations (${rest.length})</summary><p class="fine">Check for online prices at participating stores, or enter prices from a receipt. A missing price does not mean an item is out of stock.</p>${section(rest)}</details>`:''
 const storesPlan=PaceWeek.active()?PaceStores.panel(PaceStores.forWeek(PaceWeek.basket(),p,PaceWeek.trip(),qLocal),'compare'):''
 return top+storesPlan+intro+recipeChoice()+priceOverview(local,refs)+priceControls(stores,needs)+exactCart()+`<div class="compareFilters">${select('compareMiles','Within',[1,3,5,10,15,25,50].map(x=>[x,x+(x===1?' mile':' miles')]),limit)}
 ${select('compareSort','Sort by',[['cost','List cost'],['distance','Nearest']],compareSort)}${check('localPrices','yes','Store-specific only',localOnly)}</div>
 <section class="priceBlock"><h2>Store-specific prices</h2>
 <p>${!stores.length?'No grocery stores in this radius. Try a wider search.':!priced.length?'No local prices on file for this list. Check an individual store or enter shelf prices below.':'Online prices can differ from shelf prices. Only full lists qualify for the lowest total for these pack sizes. Partial lists show a subtotal.'}</p>
 ${section(priced)}${more}${choose}</section>
 ${!localOnly&&refs.length?`<section class="priceBlock refs"><h2>Retailer listings</h2>
 <p>Published web prices, unconfirmed at your store. Nearby branches share one reference total per chain. Check your location at the retailer before shopping.</p>${section(refs,true)}</section>`:''}
 <div class="fine compareFoot">Prices checked ${RETAIL.day} unless marked otherwise. Stores may carry different brands. Restaurant orders and logged snacks are separate. Package yields and weights are approximate. Ready-to-heat rice assumes 135 g cooked per 45 g dry. Check stock, package labels and allergens before buying. Price checks use the store’s area and product identifiers. ${btn('sources','Sources & assumptions','textbtn')} ${btn('stores','Browse nearby places','textbtn')}</div>`
}
function redrawPrices(id,selector=''){
 if(view!=='Compare')return
 const find=()=>id!=null?$('#deal-local-'+id):selector?$(selector):null
 const old=find()?.getBoundingClientRect().top
 render()
 const el=find()
 if(el&&old!=null)window.scrollBy(0,el.getBoundingClientRect().top-old)
 if(el&&selector&&!dialog.open)el.focus({preventScroll:true})
}
function displayStore(id){
 if(!Number.isInteger(id))return
 focusBranch=id;render()
 const card=$('#deal-local-'+id)
 if(card){card.scrollIntoView({block:'center'});card.querySelector('summary')?.focus({preventScroll:true})}
}
function recipeChoice(){
 return `<div class="recipeChoice">${check('recipesOn','yes','Include meal-plan ingredients',!p.skipRecipes)}<small>Extra products and staples are counted separately.</small></div>`
}
function canCheckLine(r,k){return exactKey(k)?itemCheckable(r,k):r.shop?!!FRESH[r.shop][0][k]:!!RETAIL.stores[r.key]}
function nearestOutlets(stores,needs){
 const picks=new Map()
 for(const r of stores){
  const b=outletInfo(r)?.[0]
  if(b&&!picks.has(b)&&needs.some(([k])=>canCheckLine(r,k)))picks.set(b,r)
 }
 return [...picks.values()]
}
function priceControls(stores,needs){
 const n=nearestOutlets(stores,needs).length
 if(!publicPrices||!n)return ''
 const state=listRefresh
 return `<div class="listRefresh"><button type="button" class="btn subtle" data-do="refreshList" ${state?.busy?'disabled':''}>${ic('refresh',16)}${state?.busy?'Checking prices…':'Refresh nearby prices'}</button>
 <p class="fine" role="status">${state&&state.key===listKey()?state.msg:'Checks the nearest store for each supported retailer ('+n+'). Only verified matches update your list.'}</p></div>`
}
function listKey(){return limit+'-'+JSON.stringify(groceryNeeds())}
async function checkList(){
 if(listRefresh?.busy)return
 const rows=nearestOutlets(storeRows(),groceryNeeds())
 const state=listRefresh={busy:true,key:listKey(),msg:''}
 let checked=0,count=0
 for(const r of rows){
  if(view!=='Compare'||listRefresh!==state||state.key!==listKey())break
  state.msg='Checking '+displayBranch(r)+' · '+(++count)+' of '+rows.length
  const result=await checkMarket(r.id,true)
  if(result)checked+=result
 }
 if(state!==listRefresh)return
 state.busy=false;state.msg=checked+' matched listings checked. Unconfirmed items keep any previous dated price.'
 redrawPrices(null,'[data-do=refreshList]')
}
async function checkMarket(id,multi=false){
 const r=places.find(r=>r.id===id),key=storeId(r),generation=marketGeneration
 if(!r||marketNotes.get(key)?.busy)return
 const list=groceryNeeds().map(([k])=>k).filter(k=>canCheckLine(r,k))
 if(!list.length)return
 const note={busy:true,text:'Checking '+list.length+' store listings…'}
 marketNotes.set(key,note);if(multi)redrawPrices(null,'[data-do=refreshList]');else redrawPrices(id)
 let checked=0,unavailable=0
 const queue=list.slice(),fresh=r.shop
 const next={...exactShop(r)}
 async function one(){
  while(queue.length&&generation===marketGeneration){
   const k=queue.shift()
   if(exactKey(k)){
    if(await refreshExact(r,k)){checked++;if(stockOffer(r,k).unavailable)unavailable++}
    continue
   }
   const g=priceSource(r,k),route=fresh?listingId(g.url):'store-'+r.key+'-'+k
   try{
    const response=await fetch('/quote/'+route,{credentials:'omit',signal:AbortSignal.timeout(12500)})
    if(!response.ok)continue
    const v=await response.json()
    if(generation!==marketGeneration||!Number.isInteger(v.price)||v.price<0||v.price>200000||!/^\d{4}-\d\d-\d\d$/.test(v.date)||v.date<RETAIL.day)continue
    if(fresh){
     if(!v.price)continue
     FRESH[fresh][0][k][1]=v.price;quoteDates.set(route,[v.price,v.date])
    }else{
     if(v.price===0&&!v.unavailable)continue
     next[k]={price:v.price,date:v.date}
     if(!v.price)unavailable++
    }
    checked++
   }catch{}
  }
 }
 await Promise.all([one(),one(),one()])
 if(generation!==marketGeneration)return
 if(!fresh)branches.set(key,next)
 note.busy=false;note.text=checked+' of '+list.length+' listings checked.'+(unavailable?' '+unavailable+' unavailable.':'')+(checked<list.length?' Unverified items keep any previous dated price.':'')+' Your edits take priority.'
 if(selectedMarket()===r&&p.groceryMode!=='web'){
  setShoppingSource();syncPurchases();rememberChecked();variants=[];persist()
  if(view!=='Compare'&&!dialog.open)render()
 }
 syncPurchases();persist();if(!multi)redrawPrices(id)
 return checked
}

