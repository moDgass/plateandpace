'use strict'
// Purchases are distinct from logged servings. Keys are fixed product IDs or normalized UPCs.
const stockBook=new Map(),itemPrices=new Map(),checkedItems=new Map(),inflight=new Map()
let shopQuery='',shopMatches=[],pageSize=20,shopPick='',ticket=0,shopTimer,shopListOnly=false,selectedOutlet=null
const exactKey=k=>/^(?:i\d{1,10}|u\d{3,15}|c\d{1,15})$/.test(k)
const textClean=x=>String(x??'').replace(/[\x00-\x1f<>"&]/g,' ').replace(/\s+/g,' ').trim().slice(0,135)
const unitCount=(n,label='pack')=>n+' '+label+(n===1?'':'s')
const typedItem=k=>stockBook.get(k)||p.buy?.[k]
const shoppingEntries=()=>Object.entries(p.buy||{})
const outletKey=r=>r?.shop?'fresh'+r.shop:r?.key
const outletInfo=r=>RETAIL.stores[r?.key]||SHOP_DATA.extra[outletKey(r)]
const displayBranch=r=>r.name+(r.wm?' #'+r.wm:'')
const localPackages=new Map()
const directKeys=new Set(SHOP_DATA.wm||[])
const isDirect=(r,k)=>r?.wm&&SHOP_DATA.directStores?.includes(r.key)&&directKeys.has(k)
let pricedOnly=false,labelsIndexed=false,priceBranch=''
function freshPackage(r,k){
 return r?.shop?localPackages.get(String(r.shop))?.get(k):null
}
function registerCatalog(){
 const units={ounce:'oz','fluid ounce':'fl oz',pound:'lb',gram:'g',litre:'L',millilitre:'ml',gallon:'gal',each:'ct'}
 for(const [branch,[,rows]] of Object.entries(FRESH)){
  const packages=new Map()
  localPackages.set(branch,packages)
  for(const row of rows){
   const [code,title]=row,k=barKeys[code]||'u'+code
   const parts=/^(.+) - (\d+(?:\.\d+)?) (.+)$/.exec(title)
   if(!parts||!exactKey(k)||!units[parts[3].toLowerCase()])continue
   packages.set(k,row)
   if(stockBook.has(k)||k.startsWith('i'))continue
   const name=textClean(parts[1].replaceAll('&','and'))
   const pack=parts[2]+' '+units[parts[3].toLowerCase()]
   stockBook.set(k,{k,name,pack,code:code.padStart(12,'0'),key:searchName(name+' '+pack+' '+parts[3])})
  }
 }
 for(const [k,[title,size,count,category,brand]] of Object.entries(SHOP_DATA.products)){
  const name=textClean(title),pack=(count>1?count+' × ':'')+textClean(size)
  stockBook.set(k,{name,pack,key:searchName([name,pack,category,brand].join(' ')),k})
 }
}
function indexLabels(){
 labelsIndexed=true
 for(const x of products){
  const k='u'+x.code
  if(!exactKey(k)||barKeys[x.code])continue
  if(stockBook.has(k)){
   const row=stockBook.get(k)
   row.link=x.link
   if(!row.key.includes(x.key))row.key+=' '+x.key
   continue
  }
  const name=textClean(x.n),pack=textClean(x.size)
  stockBook.set(k,{k,name,pack,key:x.key+' '+searchName(pack),link:x.link,code:x.code})
 }
}
function loadStock(){
 if(products.length){if(!labelsIndexed)indexLabels();return}
 catalogReady??=readLabels()
 catalogReady.then(()=>{
  if(!labelsIndexed)indexLabels()
  if(view==='Shop'&&$('#stockQuery'))listProducts()
 }).catch(()=>{catalogReady=null;if($('#shopStatus'))$('#shopStatus').textContent='Showing the built-in price catalog. More labels could not load.'})
}
function restoreBuys(){
 p.buy??={}
 if(typeof p.buy!=='object'||Array.isArray(p.buy))throw Error()
 for(const [k,it] of shoppingEntries()){
  if(!exactKey(k)||!it||!Number.isInteger(it.qty)||it.qty<1||it.qty>99||k.startsWith('i')&&!stockBook.has(k))throw Error()
  const g=stockBook.get(k)
  p.buy[k]={name:g?.name||textClean(it.name),pack:g?.pack||textClean(it.pack),qty:it.qty}
  if(!g)stockBook.set(k,{...p.buy[k],k,key:searchName(it.name+' '+it.pack+' '+k.slice(1))})
 }
 p.skipRecipes=!!p.skipRecipes
 for(const [key,v] of Object.entries(p.productPrices||{})){
  if(!/^[-\w/]+:[iuc]\d+$/.test(key)||!Number.isInteger(v?.price)||v.price<0||v.price>200000||!/^\d{4}-\d\d-\d\d$/.test(v.date))continue
  const k=key.split(':')[1],source=['walmart','fresh','cart'].includes(v.source)?v.source:''
  if(v.user||SHOP_DATA.products[k]||source==='fresh'||source==='walmart'&&directKeys.has(k))itemPrices.set(key,{price:v.price,date:v.date,user:!!v.user,source})
 }
}
function itemTag(r,k){return storeId(r)+':'+k}
function itemCheckable(r,k){
 const b=outletInfo(r)?.[0],spec=SHOP_DATA.products[k]
 if(freshPackage(r,k)||isDirect(r,k))return true
 if(!b||!spec)return false
 const brand=spec[4].toLowerCase()
 if(brand==='great value'||brand==='marketside')return b==='w'
 if(brand==='kroger'||brand==='private selection')return b==='k'
 return true
}
function observedItem(r,k){
 const code=linkedCode[k]?.replace(/^0+/,'')||k.slice(1)
 if(r.shop){
  const hit=freshPackage(r,k)
  if(hit){
   const url=freshLink(r.shop,hit[3]),price=quoteDates.get(listingId(url))
   return {cost:price?.[0]??hit[2],day:price?.[1]||RETAIL.day,label:'Fresh Thyme online',url}
  }
 }
 let latest
 if(r.store)for(const [id,upc,cost,sale,day] of r.store[5]){
  if(upc===code&&cost>0&&!sale&&(!latest||day>latest.day))latest={cost,day,observed:true,label:'Open Prices observation',url:'https://prices.openfoodfacts.org/prices/'+id}
 }
 return latest
}
function lineName(k){
 const it=typedItem(k)
 return it.name+' · '+it.pack
}
function stockOffer(r,k,mode='local'){
 const base={name:lineName(k),yieldN:1,cost:null,label:'No verified price'}
 if(mode==='web')return base
 const tag=itemTag(r,k),v=itemPrices.get(tag)
 if(v?.user)return {...base,cost:v.price,manual:true,day:v.date,label:v.source==='cart'?'Your Walmart import':'Your price'}
 if(v?.source==='walmart'&&r.wm)return {...base,cost:v.price||null,unavailable:!v.price,day:v.date,label:'Walmart #'+r.wm+' online',url:r.link}
 const fresh=freshPackage(r,k)
 if(fresh){
  const url=freshLink(r.shop,fresh[3]),newer=quoteDates.get(listingId(url))
  return {...base,cost:newer?.[0]??(v?.source==='fresh'?v.price:fresh[2]),day:newer?.[1]||(v?.source==='fresh'?v.date:RETAIL.day),label:'Fresh Thyme online',url}
 }
 if(k.startsWith('u'))return {...base,...observedItem(r,k)}
 const meta=outletInfo(r)
 if(!meta||!itemCheckable(r,k))return linkedCode[k]?{...base,...observedItem(r,k)}:base
 const price=v?.price??SHOP_DATA.offers[outletKey(r)]?.[k]
 if(price==null)return linkedCode[k]?{...base,...observedItem(r,k)}:base
 return {...base,cost:price||null,day:v?.date||RETAIL.day,label:meta[0]==='a'?'ALDI online':'Instacart',unavailable:price===0,url:webListing(meta[0],meta[1],k.slice(1))}
}
function syncPurchases(){
 let cost=0,missing=0
 const r=selectedMarket()
 for(const [k,x] of shoppingEntries()){
  const price=r?stockOffer(r,k,p.groceryMode).cost:null
  if(price!=null)cost+=price*x.qty
  else missing++
 }
 p.buyCost=cost;p.buyMissing=missing
 p.productPrices=Object.fromEntries([...itemPrices].filter(([tag,v])=>v.user||!!p.buy?.[tag.split(':')[1]]))
}
function changePurchase(k,qty){
 const it=typedItem(k)
 if(!it||!exactKey(k)||!Number.isInteger(qty)||qty<0||qty>99)return
 p.buy??={}
 if(!qty)delete p.buy[k]
 else p.buy[k]={name:it.name,pack:it.pack,qty}
 syncPurchases();variants=[];persist()
}
function applyShelfPrice(r,k,cost){
 const key=itemTag(r,k)
 if(cost==null)itemPrices.delete(key)
 else itemPrices.set(key,{price:cost,date:new Date().toISOString().slice(0,10),user:true})
 syncPurchases();variants=[];persist()
}
function resetItems(){
 itemPrices.clear();checkedItems.clear();inflight.clear();selectedOutlet=null;shopPick='';pricedOnly=false;priceBranch='';ticket++
 p.productPrices={};p.buyCost=0;p.buyMissing=shoppingEntries().length
}
async function refreshExact(r,k){
 if(!itemCheckable(r,k)||!publicPrices)return false
 const tag=itemTag(r,k),gen=marketGeneration
 if(inflight.has(tag))return inflight.get(tag)
 const job=(async()=>{
  try{
   const fresh=freshPackage(r,k)
   const route=fresh?listingId(freshLink(r.shop,fresh[3])):'store-'+outletKey(r)+'-'+k
   if(!route)throw Error()
   const res=await fetch('/quote/'+route,{credentials:'omit',signal:AbortSignal.timeout(12500)})
   if(!res.ok)throw Error()
   const v=await res.json()
   if(!Number.isInteger(v.price)||v.price<0||v.price>200000||!v.price&&!v.unavailable||!/^\d{4}-\d\d-\d\d$/.test(v.date)||v.date<RETAIL.day)throw Error()
   if(gen!==marketGeneration)return false
   const direct=v.source==='walmart'
   if(direct&&(!r.wm||String(v.store)!==String(r.wm)||!isDirect(r,k)))throw Error()
   if(r.wm&&k.startsWith('u')&&!direct)throw Error()
   if(fresh){
    if(!v.price)throw Error()
    quoteDates.set(route,[v.price,v.date]);fresh[2]=v.price
   }
   if(!itemPrices.get(tag)?.user)itemPrices.set(tag,{price:v.price,date:v.date,source:direct?'walmart':fresh?'fresh':''})
   checkedItems.set(tag,'Checked')
   return true
  }catch{
   if(gen===marketGeneration)checkedItems.set(tag,r.wm?'No matching online price for #'+r.wm+'. You can import prices from your Walmart cart.':'No new price')
   return false
  }finally{if(gen===marketGeneration)inflight.delete(tag)}
 })()
 inflight.set(tag,job)
 return job
}
function shoppingSearch(q='',r=null){
 if(!saveListDraft())return
 selectedOutlet=r;shopQuery=q;shopListOnly=false;pricedOnly=false;priceBranch='';pageSize=20;go('Shop');loadStock()
}
function searchView(){
 const n=PaceWeek.active()?groceryNeeds().length:shoppingEntries().length
 return heading('Find a product','Compare the same package near '+city()+'.',btn('area',ic('pin',16)+'Change location','btn subtle')+btn('compare',ic('bag',16)+'Compare list'+(n?' · '+n:''),'btn dark'))+`
 ${PaceWeek.active()?PaceWeek.shopLink():''}
 <section class="finder"><label for="stockQuery">Name, brand, size or barcode</label>
 <div class="searchBar"><input id="stockQuery" type="search" autocomplete="off" maxlength="90" placeholder="Try Doritos, milk or a UPC" value="${textClean(shopQuery)}">
 ${btn('stockClear','Clear','btn')}</div>
 <div class="scanTools">${btn('scanPhoto',ic('barcode',18)+'Scan a barcode photo','textbtn')}<input type="file" accept="image/*" hidden id="scanFile"><small id="barcodeHelp" role="status">Photo stays on this device</small></div>
 <div class="findTags">${['Doritos','Milk','Chicken','Protein','AriZona','Yogurt','Cereal'].map((x,j)=>btn('stockTag:'+j,x,'btn')).join('')}</div></section>
 <div class="stockTools">${check('nearPrice','yes','Priced nearby',pricedOnly)}${check('onlyPurchases','yes','On my list',shopListOnly)}${btn('customPack','+ Create a product','textbtn')}</div>
 <label id="priceArea" hidden>Show prices from<select id="pricedBranch"></select></label>
 <div id="nearWalmart">${walmartInvite()}</div>
 <p role="status" class="fine" id="shopStatus"></p><div id="shopHits"></div>
 <p class="fine compareFoot">Online prices may include markups. New price checks use the product and store IDs. A nutrition label alone cannot confirm local stock or price.</p>`
}
function listProducts(){
 const box=$('#shopHits')
 if(!box)return
 const input=shopQuery.trim(),tokens=searchName(input).split(' ').filter(Boolean),upc=/^[0-9 -]{6,}$/.test(input)?input.replace(/\D/g,'').replace(/^0+/,''):''
 const hits=[],query=searchName(input),byStore=new Map(),multi=new Map()
 const stores=storeRows().filter(r=>outletInfo(r)||r.store||r.shop||[...itemPrices.keys()].some(key=>key.startsWith(storeId(r)+':')))
 for(const r of stores){
  const known=new Set()
  for(const [k,c] of Object.entries(SHOP_DATA.offers[outletKey(r)]||{}))if(c&&itemCheckable(r,k))known.add(k)
  for(const [,code,cost,sale] of r.store?.[5]||[])if(cost>0&&!sale)known.add(barKeys[code]||'u'+code)
  if(r.shop)for(const k of localPackages.get(String(r.shop)).keys())known.add(k)
  for(const [tag,v] of itemPrices){
   const [id,k]=tag.split(':')
   if(id===storeId(r))v.price?known.add(k):known.delete(k)
  }
  byStore.set(r.id,known)
  for(const k of known)if(stockBook.has(k)){
   const b=outletInfo(r)?.[0]||r.name
   if(!multi.has(k))multi.set(k,b)
   else if(multi.get(k)!==b)multi.set(k,'multiple')
  }
 }
 const all=new Set(multi.keys()),across=new Set([...multi].filter(([,b])=>b==='multiple').map(([k])=>k))
 if(!pricedOnly||priceBranch&&priceBranch!=='multiple'&&!byStore.has(+priceBranch))priceBranch=''
 const branch=stores.find(r=>priceBranch===String(r.id))
 const outlets=branch?[branch]:stores
 const indexed=branch?byStore.get(branch.id):priceBranch==='multiple'?across:all
 $('#priceArea').hidden=!pricedOnly
 if(pricedOnly){
  const listing=[['','All nearby stores · '+all.size.toLocaleString('en-US')],['multiple','Two or more retailers · '+across.size.toLocaleString('en-US')]]
  for(const r of stores){
   const count=[...byStore.get(r.id)].filter(k=>stockBook.has(k)).length
   if(count||r.wm)listing.push([String(r.id),displayBranch(r)+' · '+count.toLocaleString('en-US')+' prices · '+r.addr])
  }
  $('#pricedBranch').innerHTML=options(listing,priceBranch)
 }
 if($('#nearWalmart'))$('#nearWalmart').innerHTML=walmartInvite()
 for(const [k,it] of stockBook){
  if(shopListOnly&&!p.buy?.[k]||pricedOnly&&!indexed.has(k))continue
  if(upc?k!==(barKeys[upc]||'u'+upc):!tokens.every(t=>it.key.includes(t)))continue
  const rank=(p.buy?.[k]?300:0)+(across.has(k)?38:0)+(indexed.has(k)?150:0)+(k.startsWith('i')?65:0)+(it.key.startsWith(query)?20:0)+((k==='i23587497'&&query==='doritos')?9:0)
  if(!tokens.length&&rank<50&&!shopListOnly)continue
  hits.push({k,it,rank})
 }
 hits.sort((a,b)=>b.rank-a.rank||a.it.name.localeCompare(b.it.name))
 shopMatches=hits.slice(0,pageSize)
 $('#shopStatus').textContent=(tokens.length||shopListOnly||pricedOnly?hits.length.toLocaleString('en-US')+' matches':'Featured products')+' · '+(products.length?stockBook.size.toLocaleString('en-US')+' searchable products':'Loading more labels…')+'. Prices depend on the branch.'
 box.innerHTML='<div class="stockGrid">'+shopMatches.map(({k,it},j)=>{
  const rows=indexed.has(k)?outlets.map(r=>stockOffer(r,k)).filter(x=>x.cost!=null):[]
  const tag=rows.length?(branch?money(rows[0].cost)+' · '+rows[0].label:'From '+money(Math.min(...rows.map(x=>x.cost)))+(rows.some(x=>x.observed)?' · dated prices':' · '+unitCount(rows.length,'store'))):k.startsWith('i')||directKeys.has(k)?'Check local prices':k.startsWith('u')?'Label · price unconfirmed':'Your product'
  const qty=p.buy?.[k]?.qty
  return `<button type="button" class="stockResult" data-do="inspect:${j}"><span class="stockTile">${ic(qty?'check':'bag',21)}</span><span>
  <b>${it.name}</b><small>${it.pack}${it.code||linkedCode[k]?' · UPC '+(linkedCode[k]||it.code):''}</small><strong>${tag}${qty?' · '+qty+' in list':''}</strong></span>${ic('next',17)}</button>`
 }).join('')+'</div>'+(hits.length>pageSize?btn('moreStock','Show more results','btn subtle wide'):hits.length?'':pricedOnly&&branch?.wm?'<p class="notice">No matching prices on file for '+displayBranch(branch)+'. This does not tell us whether it’s in stock. Import a cart price or turn off Priced nearby to check for new listings.</p>':pricedOnly?'<p class="notice">No matching prices near you yet. Turn off Priced nearby to check other packages or enter a price.</p>':'<p class="notice">No matching package. Try a shorter name or add the product and size yourself.</p>')
}
function setProductQuery(value){
 shopQuery=value;pageSize=20;$('#stockQuery').value=value;listProducts();$('#stockQuery').focus()
}
function customPack(){
 modal('Create a product',`<form id="customPack"><label>Brand and product<input name="name" value="${textClean(shopQuery)}" required maxlength="75"></label><label>Package size<input name="pack" placeholder="e.g. 12 × 12 fl oz" required maxlength="42"></label>
 <p class="fine">Add your own store prices on the next screen.</p>${submit('Compare this product')}</form>`)
}

function unitRate(it,cost){
 const m=/^(?:(\d+) × )?(\d+(?:\.\d+)?) (fl oz|oz|lb|g|ct|gal|ml)$/i.exec(it.pack)
 if(!m||!cost)return ''
 const n=Number(m[1]||1)*Number(m[2])
 if(!n)return ''
 const cents=cost/n
 return ' · '+(cents<100?Number(cents.toFixed(1))+'¢':money(Math.round(cents)))+'/'+m[3]
}
function branchPrices(k){
 const stores=storeRows(),it=typedItem(k),selected=selectedOutlet
 const rated=stores.map(r=>({r,offer:stockOffer(r,k)}))
 const nearby=new Set()
 const cards=rated.filter(({r,offer})=>{
  const tag=itemTag(r,k)
  const b=outletInfo(r)?.[0]
  const first=b&&!nearby.has(b)
  if(b)nearby.add(b)
  return r===selected||first||offer.cost!=null||checkedItems.has(tag)||inflight.has(tag)
 }).sort((a,b)=>Number(b.r===selected)-Number(a.r===selected)||(a.offer.cost??Infinity)-(b.offer.cost??Infinity)||a.r.d-b.r.d)
 const body=cards.map(({r,offer:g})=>{
  const tag=itemTag(r,k),active=inflight.has(tag)
  const name=displayBranch(r),a=checkedItems.get(tag)
  const price=g.cost==null?(g.unavailable?'Unavailable':'Unconfirmed'):money(g.cost)
  const source=g.cost==null?'':(g.url?ext(g.url,g.label):g.label)+' · '+g.day+unitRate(it,g.cost)
  const lookup=r.wm?ext('https://www.walmart.com/search?q='+encodeURIComponent(it.name+' '+it.pack),'Find at Walmart'):officialLink(r,'Store website')
  return `<article class="itemBranch"><div class="branchHead"><b>${name}</b><b class="${g.cost==null?'mutedCost':'nowCost'}">${price}</b></div>
  <small>${showMiles(r)} · ${r.addr}</small>${source?'<small>'+source+'</small>':''}
  ${a||active?'<small>'+(active?'Checking…':a)+'</small>':''}
  <div class="itemActions">${itemCheckable(r,k)&&publicPrices?btn('oneQuote:'+r.id,ic('refresh',14)+'Check','textbtn'):''}
  ${btn('receipt:'+r.id,g.manual?'Edit price':'Enter price','textbtn')}${lookup}${r.wm?btn('wmImport:'+r.id,'Import prices','textbtn'):''}</div></article>`
 }).join('')
 return (stores.length?body||'<p>No price on file. Choose a store below to enter a price.</p>':'<p>No nearby stores. Change your location or widen the radius in Compare stores.</p>')+
 (stores.length?`<label>Choose another store<select id="otherOutlet">${options([['','Select a location…'],...stores.map(r=>[r.id,displayBranch(r)+' · '+r.addr+' · '+showMiles(r)])],selected?.id??'')}</select></label>`:'')
}
function nutritionLink(k,it){
 if(it.link)return ext(it.link,'USDA label')
 const code=linkedCode[k]?.replace(/^0+/,'')
 const prod=code?byCode.get(code):null
 if(!prod)return ''
 return ext(prod.link,'USDA label')
}
function inspectPack(k){
 const it=typedItem(k)
 if(!it)return
 shopPick=k;ticket++
 const qty=p.buy?.[k]?.qty
 const checkable=publicPrices&&storeRows().some(r=>itemCheckable(r,k))
 modal('Compare product',`<div class="pickedProduct"><h3>${it.name}</h3><p>${it.pack}${nutritionLink(k,it)?' · '+nutritionLink(k,it):''}</p></div>
 <form id="itemQuantity">${field('count','Packages',qty||1,1,99)}${submit(qty?'Update list':'Add to list')}</form>
 <div class="stockTools">${btn('compare',ic('bag',16)+'Compare my list','textbtn')}${qty?btn('discardBuy','Remove product','textbtn'):''}${btn('close','Keep shopping','textbtn')}</div>
 <div class="stockTools"><h3>Nearby prices</h3>${checkable?btn('nearQuotes',ic('refresh',15)+'Check nearby','btn subtle'):''}</div>
 <div id="quickOutlets">${offerSummary(k)}</div>
 <p class="fine">${checkable?'Check up to eight nearby stores. ':''}Online prices can differ in store. Confirm your Walmart branch before using a receipt or cart price.</p>
 <p id="stockCheck" role="status" class="fine"></p>
 <div id="itemBranches">${branchPrices(k)}</div>`)
}
async function batchCheck(id){
 const k=shopPick,run=++ticket,viewEl=$('#itemBranches')
 if(!viewEl)return
 const all=storeRows().filter(r=>itemCheckable(r,k))
 const list=[]
 if(Number.isInteger(id)){
  const r=all.find(r=>r.id===id)
  if(r)list.push(r)
 }else{
  const seen=new Set()
  if(all.includes(selectedOutlet))list.push(selectedOutlet)
  for(const r of all){
   const b=outletInfo(r)[0]
   if(!seen.has(b)&&!list.includes(r))list.push(r)
   seen.add(b)
  }
  for(const r of all)if(list.length<8&&!list.includes(r))list.push(r)
 }
 const queue=list.slice()
 let count=0,finished=0
 const same=()=>run===ticket&&viewEl.isConnected
 function show(){
  if(!same())return
  $('#stockCheck').textContent=queue.length||finished<list.length?'Checking '+finished+' of '+list.length+' stores…':count+' of '+list.length+' stores returned a matching listing. Older prices keep their dates.'
  viewEl.innerHTML=branchPrices(k);$('#quickOutlets').innerHTML=offerSummary(k)
 }
 async function one(){
  while(same()&&queue.length){
   const r=queue.shift()
   if(await refreshExact(r,k))count++
   finished++;show()
  }
 }
 const checks=[one(),one(),one()]
 show()
 await Promise.all(checks)
 syncPurchases();persist()
 if(view==='Shop')listProducts()
 else render()
}
function exactCart(){
 const rows=shoppingEntries(),current=selectedMarket()
 if(!rows.length)return ''
 return `<section class="myPacks"><div class="between"><h3>My products · ${rows.length}</h3>${btn('shop','Find more','textbtn')}</div>
 ${rows.map(([k,x])=>{
  const g=current?stockOffer(current,k,p.groceryMode):null
  return `<div class="buyRow"><button type="button" data-do="buyView:${k}"><b>${x.name}</b><small>${x.pack} · ${g?.cost==null?'Choose a priced store':money(g.cost*x.qty)+' for '+unitCount(x.qty)}</small></button>
  <div class="buyActions"><button type="button" data-do="minusBuy:${k}" aria-label="${x.qty===1?'Remove':'Decrease'} ${x.name}">${x.qty===1?ic('x',15):'−'}</button><b>${x.qty}</b><button type="button" data-do="plusBuy:${k}" aria-label="Increase ${x.name}" ${x.qty>=99?'disabled':''}>+</button></div></div>`
 }).join('')}</section>`
}
function searchInvite(){
 return `<button data-do="shop" class="findInvite"><span>${ic('search',22)}<span><b>Find a product</b><small>Search brand, size or barcode</small></span></span>${ic('next',18)}</button>`
}
function receiptInput(id){
 const r=places.find(x=>x.id===id),k=shopPick,it=typedItem(k),v=itemPrices.get(itemTag(r,k))
 if(!r||!it)return
 modal('Your store price',`<h3>${displayBranch(r)}</h3><p>${r.addr}</p>
 <div class="pickedProduct"><b>${it.name}</b><p>${it.pack}</p></div>
 <form id="receiptCost" data-index="${id}">
 <label>Package price ($)<input name="dollars" type="number" min="0" max="2000" step=".01" inputmode="decimal" placeholder="0.00" required value="${v?.user?(v.price/100).toFixed(2):''}"></label>
 ${field('receiptCount','Packages included in this price',1,1,99)}
 <details><summary>Paste a receipt or cart line</summary>
 <p class="fine">Paste the item line only. Choose the correct amount before saving. This text stays on your device.</p>
 <label>Product and price<input type="text" maxlength="360" id="receiptLine" autocomplete="off" placeholder="Item name  3.49"></label><div id="amountOptions" class="findTags"></div></details>
 <p class="fine" id="costPreview" role="status"></p>${submit('Save for this store')}</form>
 <div class="stockTools">${btn('backProduct','Back to product','textbtn')}${v?.user?btn('resetShelf:'+id,'Remove my price','textbtn'):''}</div>`)
}
function editCost(el){
 if(el.id==='receiptLine'){
  const found=[...new Set((el.value.match(/(?:^|[^\d])\d{1,4}\.\d\d(?!\d)/g)||[]).map(x=>Math.round(parseFloat(x.replace(/^[^\d]/,''))*100)).filter(x=>x>0&&x<=200000))]
  $('#amountOptions').innerHTML=found.map(n=>btn('fillCost:'+n,money(n),'btn subtle')).join('')||'No dollar amounts found yet.'
 }
 const f=$('#receiptCost')
 if(f){
  const v=f.elements.dollars.value,n=f.elements.receiptCount.value
  $('#costPreview').textContent=v&&+n>0?money(Math.round(v*100/n))+' per package · recorded today.':''
 }
}
function finishStockForm(f){
 const d=new FormData(f)
 if(f.id==='customPack'){
  const k='c'+Date.now(),name=textClean(d.get('name')),pack=textClean(d.get('pack'))
  if(!name||!pack)return
  stockBook.set(k,{k,name,pack,key:searchName(name+' '+pack)})
  inspectPack(k);return
 }
 if(f.id==='receiptCost'){
  const r=places.find(x=>x.id===Number(f.dataset.index))
  if(r)applyShelfPrice(r,shopPick,Math.round(Number(d.get('dollars'))*100/Number(d.get('receiptCount'))))
  render();inspectPack(shopPick);return
 }
 changePurchase(shopPick,Number(d.get('count')))
 update('Shopping list updated')
 if(view==='Shop'){listProducts();$('#stockQuery').focus()}
 else if(view!=='Compare')cart()
}
function changeCount(k,delta){
 if(!saveListDraft()||!p.buy?.[k])return
 const pos=window.scrollY
 changePurchase(k,p.buy[k].qty+delta)
 render()
 if($('#cart'))cart()
 else window.scrollTo(0,pos)
}
// UPC/EAN photos are decoded on this device. Never send a file to the price service.
const barKeys=SHOP_DATA.barcodes
const linkedCode=Object.fromEntries(Object.entries(barKeys).map(([c,k])=>[k,c.padStart(12,'0')]))
registerCatalog()
let scanLibrary
function decodeLibrary(){
 if(typeof ZXing!=='undefined')return Promise.resolve(ZXing)
 if(!scanLibrary)scanLibrary=new Promise((resolve,reject)=>{
  const tag=document.createElement('script')
  tag.src='assets/zxing.min.js'
  tag.onload=()=>resolve(ZXing)
  tag.onerror=()=>{scanLibrary=null;reject(new Error('Reader unavailable'))}
  document.head.append(tag)
 })
 return scanLibrary
}
async function photoCode(file){
 if(file.size>18*1024*1024)throw Error('Large image')
 const bitmap=await createImageBitmap(file)
 try{
  if(!bitmap.width||bitmap.width*bitmap.height>50000000)throw Error('Large image')
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{willReadFrequently:true})
  const scale=Math.min(1,1600/Math.max(bitmap.width,bitmap.height))
  const width=canvas.width=Math.round(bitmap.width*scale),height=canvas.height=Math.round(bitmap.height*scale)
  ctx.drawImage(bitmap,0,0,width,height)
  const zx=await decodeLibrary()
  const modes=[zx.BarcodeFormat.UPC_A,zx.BarcodeFormat.EAN_13,zx.BarcodeFormat.EAN_8]
  const hints=new Map([[zx.DecodeHintType.POSSIBLE_FORMATS,modes],[zx.DecodeHintType.TRY_HARDER,true]])
  const rgba=ctx.getImageData(0,0,width,height).data
  for(const turn of [false,true]){
   const pixels=new Uint8ClampedArray(width*height)
   for(let j=0;j<pixels.length;j++){
    const pos=turn?(j%width)*height+height-1-Math.floor(j/width):j
    pixels[pos]=(rgba[4*j]+2*rgba[4*j+1]+rgba[4*j+2])>>2
   }
   try{
    const light=new zx.RGBLuminanceSource(pixels,turn?height:width,turn?width:height)
    const data=new zx.BinaryBitmap(new zx.HybridBinarizer(light))
    const code=new zx.MultiFormatReader().decode(data,hints).getText()
    if(/^(?:\d{8}|\d{12,13})$/.test(code))return code
   }catch{}
  }
  throw Error('No barcode detected')
 }finally{bitmap.close()}
}
async function readPhoto(el){
 const file=el.files[0],msg=$('#barcodeHelp')
 if(!file||!msg)return
 msg.textContent='Reading barcode on this device…'
 try{
  const code=await photoCode(file)
  if(!msg.isConnected)return
  if(!products.length&&catalogReady)await catalogReady.catch(()=>{})
  if(!msg.isConnected)return
  shopListOnly=false;pricedOnly=false;$('[name=nearPrice]').checked=false;$('[name=onlyPurchases]').checked=false
  setProductQuery(code)
  msg.textContent='Read '+code+'. '+(shopMatches.length?'Confirm the product and size.':'No matching label. Add the product by name.')
 }catch{
  msg.textContent=file.size>18*1024*1024?'Choose a photo under 18 MB.':'Could not read the barcode. Try a close, well-lit photo or enter the digits.'
 }finally{el.value=''}
}
function offerSummary(k){
 const choices=new Map()
 for(const r of storeRows()){
  const offer=stockOffer(r,k)
  if(offer.cost==null&&!itemCheckable(r,k)&&!r.wm)continue
  const last=choices.get(r.name)
  if(!last||(last.offer.cost??Infinity)>(offer.cost??Infinity))choices.set(r.name,{r,offer})
 }
 if(!choices.size)return ''
 return '<div class="quickShops">'+[...choices.values()].sort((a,b)=>(a.offer.cost??Infinity)-(b.offer.cost??Infinity)).slice(0,6).map(({r,offer:g})=>
  btn('openOutlet:'+r.id,'<span>'+r.name+'</span><strong>'+(g.cost!=null?money(g.cost):g.unavailable?'Unavailable':itemCheckable(r,k)&&publicPrices?'Check':'Enter')+'</strong>','quickShop')
 ).join('')+'</div>'
}
function pickOutlet(id){
 const r=selectedOutlet=places.find(x=>x.id===id)
 if(!r)return
 $('#itemBranches').innerHTML=branchPrices(shopPick)
 $('#itemBranches').scrollIntoView({block:'start'})
 if(stockOffer(r,shopPick).cost==null&&itemCheckable(r,shopPick)&&publicPrices)batchCheck(id)
}

