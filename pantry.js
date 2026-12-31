// Product search is kept in this tab. A local, compressed USDA extract loads on first use.
let products=[],byCode=new Map(),catalogReady,venue=null,shelf=[],found=[],selection
const searchName=s=>String(s).toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()
const tidy=s=>s.replace(/\b\w{3,}\b/g,w=>w[0]+w.slice(1).toLowerCase()).replace(/'S\b/g,"'s").replace(/\b(OF|IN|ON|TO|BY)\b/g,w=>w.toLowerCase()).split(', ').filter((v,i,a)=>!i||!a[0].includes(v)).join(', ')
function labelRow([id,b,n,code,amount,unit,size,date,...facts]){
 const name=tidy(b)+' · '+tidy(n)
 return {n:name,key:searchName(name)+' '+code,code:code.replace(/^0+/,''),size:size||amount+' '+unit+' serving',serving:amount+' '+unit,facts,link:fdcLink(id),note:'USDA branded label · '+date.slice(0,4)}
}
async function readLabels(){
 if(typeof BRAND_LABELS==='undefined')await new Promise((resolve,reject)=>{
  const el=document.createElement('script');el.src='assets/products.js';el.onload=resolve;el.onerror=reject;document.head.append(el)
 })
 const stream=new Blob([Uint8Array.from(atob(BRAND_LABELS),c=>c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('gzip'))
 const rows=JSON.parse(await new Response(stream).text())
 const index=[]
 for(let i=0;i<rows.length;i++){
  if(i%4000===0)await new Promise(done=>setTimeout(done,0))
  const item=labelRow(rows[i]);index.push(item);byCode.set(item.code,item)
 }
 products=index
}
function packageIcon(item){
 const tea=item.type==='tea',bag=item.type==='bag',color=tea?'#92cebe':bag?'#c43925':'#e7eee1'
 if(!tea&&!bag)return '<span class="badge">'+ic('bag',23)+'</span>'
 return '<svg viewBox="0 0 50 60" width="46" height="56" aria-hidden="true">'+(tea?
 '<rect x="12" y="4" width="26" height="52" rx="6" fill="'+color+'"/><path stroke="#405d52" stroke-width="3" d="M15 4h20M15 56h20"/><path fill="#164636" d="M12 18h26v21H12z"/><path d="M12 45q13-10 26 0" stroke="#ae3940" stroke-width="3" fill="none"/><text x="25" y="31" text-anchor="middle" font-size="9" font-weight="700" fill="#fff">TEA</text>':
 '<path d="M5 4h40l-2 14v23l2 15H5l2-13V19z" fill="'+color+'"/><path d="M6 9h38M6 51h38" stroke="#7b3018" stroke-width="2"/><path fill="#36241f" d="M7 17l36-3-7 29-23-3z"/><path d="M25 20l-10 16 19-2Z" fill="#f6bf49"/>')+'</svg>'
}
function specials(){
 const tea='https://drinkarizona.com/collections/teas/products/sweet-tea-20oz-tallboy'
 const dor='https://www.target.com/p/-/A-14930889'
 const snacks=[1,2.75,9.25].map((oz,i)=>({n:'Doritos · Nacho Cheese',type:'bag',size:oz+' oz bag',serving:'1 oz',count:oz,facts:[150,2,17,8],price:[129,269,549][i],link:dor,note:'Nacho Cheese label per ounce · bag totals scaled',estimate:'Estimated price',key:'doritos nacho cheese chips tortilla '+oz+' oz'}))
 if(venue?.shop)Object.assign(snacks[2],{price:549,estimate:null,source:freshLink(venue.shop,'doritos-nacho-cheese-flavored-tortilla-chips-id-00028400516464'),stamp:'Store listing · Dec 28, 2026'})
 return [...snacks,{n:'AriZona · Sweet Tea',type:'tea',size:'20 fl oz bottle',serving:'20 fl oz',facts:[220,0,54,0],price:149,link:tea,note:'AriZona · per bottle',estimate:'Estimated price',key:'arizona southern style sweet tea iced drink 20 fl oz'},
 {n:'AriZona · Southern Style Sweet Tea',type:'tea',size:'23 fl oz can',serving:'12 fl oz',facts:[131.35,0,33.02,0],count:680/355,price:129,link:fdcLink(1994373),note:'USDA label · 355 ml serving, scaled to a 680 ml can',estimate:'Estimated price',key:'arizona southern style sweet iced tea drink 23 fl oz'}]
}
function buildShelf(){
 shelf=specials()
 if(venue&&branchType(venue)){
  for(const [k,g] of Object.entries(standardGoods)){
   const local=priceSource(venue,k),web=local.cost==null,q=web?priceSource(venue,k,'web'):local
   if(!q.cost)continue
   const label=q.name.split(' · '),item=web?null:RETAIL.items[branchType(venue)]?.[k]
   const n=clean(item?.[1]||label[0])
   const serving=k==='rice'&&q.name.startsWith('Ready-to-heat')?'~135 g cooked':k==='broccoli'?'85 g':g[4]+' '+g[5]
   shelf.push({n,size:label.at(-1),price:q.cost,source:q.url,web,key:searchName(n+' '+q.name+' '+g[0]),stamp:(web?'Web price · location unconfirmed':q.label)+' · '+q.day,count:q.yieldN,facts:g.slice(6,10),note:'Estimated nutrition · similar food',serving,link:refs.food})
  }
 }
 if(venue?.shop){
  const [gs,more]=FRESH[venue.shop]
  for(const [k,[n,price,count,slug,facts]] of Object.entries(gs)){
   const g=standardGoods[k]
   shelf.push({n,price,count,source:freshLink(venue.shop,slug),key:searchName(n+' '+g[0]),stamp:'Store listing · Dec 28, 2026',facts:facts?facts.slice(1):g.slice(6,10),note:facts?'USDA label, scaled to recipe serving':'Nutrition estimate · similar ingredient',serving:k==='broccoli'?'85 g':g[4]+' '+g[5],link:facts?fdcLink(facts[0]):refs.food})
  }
  for(const [code,n,price,slug] of more){
   const base=byCode.get(code)
   if(base)shelf.push({...base,n,key:base.key+' '+searchName(n),source:freshLink(venue.shop,slug),stamp:'Store listing · Dec 28, 2026',price,packageUnknown:true})
  }
 }
 for(const item of shelf){
  const update=quoteDates.get(listingId(item.source))
  if(update){item.price=update[0];item.stamp='Store listing · '+update[1]}
 }
 if(venue?.store)for(const [id,code,price,deal,date] of venue.store[5]){
  const base=byCode.get(code)
  if(base)shelf.push({...base,price,source:'https://prices.openfoodfacts.org/prices/'+id,stamp:'Observed '+date+(deal?' · sale':''),packageUnknown:true})
 }
}
function market(r){
 venue=r||null
 buildShelf()
 modal(venue?venue.name:'Find food & drinks','<p>'+(venue?venue.addr+(officialLink(venue)?' · '+officialLink(venue):''):'Search US labels by product, brand or UPC. Choose a store in Nearby for local quotes.')+'</p>'+
 btn('shopNear',ic('search',16)+'Compare a specific product','btn subtle wide')+
 (venue?btn('compare:'+venue.id,ic('bag',16)+'Compare my shopping list','btn dark wide'):'')+
 (venue?.shop?btn('useShop:'+venue.shop,nearShop===venue?'View shopping list':'Use this store for recipes','btn subtle wide'):'')+
 '<label>Search products<input type="search" autocomplete="off" id="product" placeholder="Doritos, AriZona sweet tea, yogurt…"></label><div class="chips">'+['Doritos','AriZona','Protein bar'].map((v,j)=>btn('quick:'+j,v,'btn')).join('')+'</div><p class="fine" id="productStatus" role="status"></p><div id="foodResults"></div>'+btn('other','Add my own item','textbtn'))
 showProducts()
 if(!products.length){
  catalogReady??=readLabels()
  catalogReady.then(()=>{if($('#product')){buildShelf();showProducts()}}).catch(()=>{catalogReady=null;if($('#productStatus'))$('#productStatus').textContent='More labels could not load. Try again online or enter your own item.'})
 }
}
function showProducts(){
 const query=searchName($('#product').value),tokens=query.split(' ').filter(Boolean)
 const matches=m=>tokens.every(t=>m.key.includes(t))
 const local=shelf.filter(m=>m.source&&!m.web&&matches(m)),web=shelf.filter(m=>m.web&&matches(m)),ideas=shelf.filter(m=>!m.source&&matches(m))
 found=[]
 const rows=(list,n)=>list.slice(0,n).map(m=>{
  const id=found.push(m)-1
  return '<button type="button" class="pickfood" data-do="food:'+id+'">'+packageIcon(m)+'<span><b>'+m.n+'</b><small>'+m.size+' · '+Math.round(m.facts[0])+' kcal / '+m.serving+'</small><small>'+(m.price?money(m.price)+' · '+(m.stamp||m.estimate):'Label only · price unknown')+'</small></span>'+ic('next',16)+'</button>'
 }).join('')
 let html=local.length?'<h3>Prices at this location</h3>'+rows(local,20):''
 if(web.length)html+='<h3>Retailer listings · local price unconfirmed</h3>'+rows(web,20)
 const more=[]
 if(tokens.length){
  const unique=new Set()
  for(const m of products){
   if(!matches(m))continue
   const id=m.n+m.size
   if(unique.has(id))continue
   unique.add(id);more.push(m)
   if(more.length>=32)break
  }
 }
 if(ideas.length||more.length)html+='<h3>'+(venue?'Other labels · stock unconfirmed':'Product matches')+'</h3>'+rows(ideas,6)+rows(more,32)
 $('#productStatus').textContent=(products.length?products.length.toLocaleString('en-US')+' USDA label records. ':'Loading more labels… ')+(venue?.shop||venue?.store||venue&&marketCount(venue)?'Listings can change. Check availability.':'No local price feed selected. Confirm sizes and allergens on the package.')
 $('#foodResults').innerHTML=html||'<p>No matches yet. Try fewer words, a UPC or enter your own item.</p>'
}
function chooseFood(index,back=false){
 if(!back)selection=found[index]
 const m=selection
 const known=Number((m.count||1).toFixed(4))
 const share=known>1
 modal('Choose a serving','<div class="mealhead">'+packageIcon(m)+'<div><h3>'+m.n+'</h3><p>'+m.size+'</p></div></div>'+
 '<p class="fine">'+ext(m.link,m.note)+(m.source?'<br>'+ext(m.source,m.stamp):'')+'</p><form id="addfood"><div class="split">'+
 select('quantity','Amount eaten',[[1,'One serving · '+m.serving],...(share?[[known,'Whole package'],[known/2,'Half package']]:[]),['custom','Custom servings']],m.type==='tea'?known:1)+
 '<label>Servings<input type="number" name="servings" required min="0.01" max="100" step="any" value="'+(m.type==='tea'?known:1)+'"></label></div><div id="servingFacts"></div>'+
 '<label>'+(m.stamp?'Listed package price':m.estimate?'Estimated package price':'Package price, if known')+' ($)<input type="number" name="amount" min="0" max="2000" step=".01" placeholder="Unknown" value="'+(m.price==null?'':(m.price/100).toFixed(2))+'"></label>'+
 (m.packageUnknown||!m.price?field('packs','Packages purchased',1,1,100):'')+
 (listingId(m.source)?refreshButton('refreshItem','Check store price'):'')+
 '<p class="fine">The budget counts the packages you buy. Nutrition counts the amount you eat. Unknown prices are flagged and excluded from spending.</p>'+
 (p.avoid.length||PP.dietOf(p)!=='any'?check('confirmed','yes','I checked this package against my food preferences and allergens',false):'')+
 '<p class="error" role="alert"></p>'+submit('Add to today')+'</form>'+btn('backMarket','Back to search','textbtn'))
 servingFacts()
}
function servingFacts(){
 const f=$('#addfood'),m=selection,q=Number(f.elements.servings.value)
 const packs=Number(f.elements.packs?.value||Math.max(1,Math.ceil(q/(m.count||1)-1e-4)))
 const cost=f.elements.amount.value===''?null:Math.round(Number(f.elements.amount.value)*100)*packs
 const facts=m.facts.map(v=>v*q)
 $('#servingFacts').innerHTML=nutrients(facts)+'<p>'+packs+' package'+(packs===1?'':'s')+' · '+(cost===null?'Price unknown':money(cost))+'</p>'
 return {n:m.n,where:venue?.name||m.size,cost,facts,note:num(q)+' × '+m.serving+' · '+(cost==null?'Price unknown':Math.round(+f.elements.amount.value*100)!==m.price?'Your price':m.stamp||'Estimated price')+' · '+m.note,source:m.source,link:m.link}
}
function customSnack(){
 modal('Your own item','<form id="personal"><label>Food or drink<input name="title" maxlength="64" required></label><div class="split">'+['Calories','Protein (g)','Carbs (g)','Fat (g)'].map((l,j)=>field('f'+j,l,'',0,9999,.1)).join('')+'</div>'+field('price','Amount paid ($)','',0,2000,.01)+'<p class="fine">Enter totals for the portion you ate. Check all ingredients before adding.</p>'+submit('Add to today')+'</form>')
}
function appendFood(item){
 item.weekDay=PaceWeek.index();PP.extras.push(item);variants=[];if(globalThis.PaceAccount?.active())persist();go('Meals');toast('Added to your selected day')
}
function extraList(){
 return '<div class="between section-title"><h2>Snacks & drinks</h2>'+btn('market','＋ Find an item','textbtn')+'</div>'+
 (PaceWeek.extras().length?PP.extras.map((r,j)=>(r.weekDay??0)!==PaceWeek.index()?'':'<div class="panel extra"><div class="between"><b>'+r.n+'</b><b>'+(r.cost===null?'Unpriced':money(r.cost))+'</b></div><p class="fine">'+r.where+' · '+Math.round(r.facts[0])+' kcal · '+Math.round(r.facts[1])+' g protein<br>'+r.note+'</p><div class="links">'+(r.source?ext(r.source,'Price'):'')+(r.link?ext(r.link,'Nutrition'):'')+MealProgress.control(r,j,true)+btn('remove:'+j,'Remove','textbtn')+'</div></div>').join(''):'<button class="findbar" data-do="market">'+ic('bag',20)+'Search brands, snacks or a UPC'+ic('next',16)+'</button>')
}

