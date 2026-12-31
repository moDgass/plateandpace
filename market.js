// All published prices are dated catalog records. Never infer a store price from proximity alone.
const [catalog,priceSites]=typeof MENU_DATA==='undefined'?[{},[]]:MENU_DATA
const trimBrand=s=>normalize(s).replace(/(restaurant|marketplace)$/,'')
const officialDomains={
 sonic:'sonicdrivein.com',dennys:'dennys.com',applebees:'applebees.com',firehousesubs:'firehousesubs.com',timhortons:'timhortons.com',dairyqueen:'dairyqueen.com',whataburger:'whataburger.com',thecheesecakefactory:'thecheesecakefactory.com',redlobster:'redlobster.com',shakeshack:'shakeshack.com',krispykreme:'krispykreme.com',zaxbys:'zaxbys.com',whitecastle:'whitecastle.com',jackinthebox:'jackinthebox.com',quiznos:'quiznos.com',sbarro:'sbarro.com',goldencorral:'goldencorral.com',outbacksteakhouse:'outback.com',redrobin:'redrobin.com',rubytuesday:'rubytuesday.com',baskinrobbins:'baskinrobbins.com',jambajuice:'jamba.com',tgifridays:'tgifridays.com',churchschicken:'churchs.com',californiapizzakitchen:'cpk.com',jasonsdeli:'jasonsdeli.com',longhornsteakhouse:'longhornsteakhouse.com',carlsjr:'carlsjr.com',bojangles:'bojangles.com',checkers:'checkers.com',moessouthwestgrill:'moes.com',bonefishgrill:'bonefishgrill.com',jerseymikessubs:'jerseymikes.com',innoutburger:'in-n-out.com',
 crackerbarrel:'crackerbarrel.com',fazolis:'fazolis.com',potbelly:'potbelly.com',chipotle:'chipotle.com',sweetgreen:'sweetgreen.com',tacobell:'tacobell.com',chickfila:'chick-fil-a.com',starbucks:'starbucks.com',subway:'subway.com',fiveguys:'fiveguys.com',tropicalsmoothiecafe:'tropicalsmoothiecafe.com',noodlescompany:'noodles.com',wendys:'wendys.com',burgerking:'bk.com',kfc:'kfc.com',mcdonalds:'mcdonalds.com',panerabread:'panerabread.com',pandaexpress:'pandaexpress.com',cava:'cava.com',einsteinbrosbagels:'einsteinbros.com',culvers:'culvers.com',arbys:'arbys.com',bobevans:'bobevans.com',dunkin:'dunkindonuts.com',auntieannes:'auntieannes.com',hardees:'hardees.com',dominos:'dominos.com',steaknshake:'steaknshake.com',qdoba:'qdoba.com',chilis:'chilis.com',ihop:'ihop.com',mcalistersdeli:'mcalistersdeli.com',raisingcanes:'raisingcanes.com',smoothieking:'smoothieking.com',wingstop:'wingstop.com',freddys:'freddys.com',longjohnsilvers:'ljsilvers.com',pizzahut:'pizzahut.com',jimmyjohns:'jimmyjohns.com',buffalowildwings:'buffalowildwings.com',papajohns:'papajohns.com',popeyes:'popeyes.com',littlecaesars:'littlecaesars.com',bloomingfoods:'bloomingfoods.coop',freshthyme:'freshthyme.com',freshthymemarket:'freshthyme.com',
 target:'target.com',kroger:'kroger.com',aldi:'aldi.us',costco:'costco.com',meijer:'meijer.com',wholefoodsmarket:'wholefoodsmarket.com',traderjoes:'traderjoes.com',sprouts:'sprouts.com',safeway:'safeway.com',foodlion:'foodlion.com',groceryoutlet:'groceryoutlet.com',gianteagle:'gianteagle.com',stopshop:'stopandshop.com',albertsons:'albertsons.com',pigglywiggly:'pigglywiggly.com',bjswholesale:'bjs.com',winndixie:'winndixie.com',walmart:'walmart.com',walmartsupercenter:'walmart.com',smiths:'smithsfoodanddrug.com',ralphs:'ralphs.com',fredmeyer:'fredmeyer.com',harristeeter:'harristeeter.com',kingsoopers:'kingsoopers.com',vons:'vons.com',circlek:'circlek.com',cvs:'cvs.com',walgreens:'walgreens.com',speedway:'speedway.com',villagepantry:'gpminvestments.com',shell:'shell.us',
 planetfitness:'planetfitness.com',anytimefitness:'anytimefitness.com',lafitness:'lafitness.com',crunchfitness:'crunch.com',orangetheory:'orangetheory.com',snapfitness:'snapfitness.com','24hourfitness':'24hourfitness.com',eosfitness:'eosfitness.com',lifetime:'lifetime.life',fitness19:'fitness19.com',vasafitness:'vasafitness.com'}
const sourceNY='https://data.cityofnewyork.us/d/qgc5-ecnb'
const fdcLink=id=>'https://fdc.nal.usda.gov/food-details/'+id+'/nutrients'
const freshLink=(id,slug='')=>'https://ww2.freshthyme.com/sm/planning/rsid/'+id+'/'+(slug?'product/'+slug:'')
const priceLink=slug=>'https://drivethruindex.com/restaurants/us/in/bloomington/'+slug
const coreCount=PP.meals.length,standardGoods=structuredClone(PP.goods)
let baseMenuCount=coreCount,nearShop=null
function homepage(r){
 if(r.shop)return freshLink(r.shop)
 if(r.first)return r.first
 if(!r.osm&&r.link&&!r.link.includes('google.com/maps')&&!r.link.includes('openstreetmap.org'))return r.link
 if(trimBrand(r.name)==='shakeshack')return 'https://shakeshack.com/'
 const domain=Object.hasOwn(officialDomains,trimBrand(r.name))?officialDomains[trimBrand(r.name)]:null
 if(domain)return 'https://www.'+domain+'/'
 return ''
}
function officialLink(r,label='Details'){
 const url=homepage(r)
 return url?ext(url,label):''
}
function mergePlaces(rows,ref){
 const streetNumber=s=>s.match(/^\s*\d+/)?.[0]
 function findOrAdd(type,name,a,town,xy,key,exact=false){
  const d=miles(xy)
  if(d>50)return
  if(type===1&&/^walmart/i.test(name)){
   const wm=rows.find(r=>r.retailer==='w'&&dist(r.xy,xy)<.65&&(!streetNumber(a)||streetNumber(a)===streetNumber(r.addr)))
   if(wm)return wm
  }
  const nearby=rows.find(r=>r.type===names[type]&&trimBrand(r.name)===trimBrand(name)&&dist(r.xy,xy)<(exact?.23:.10)&&(!exact||!streetNumber(r.addr)||!streetNumber(a)||streetNumber(r.addr)===streetNumber(a)))
  if(nearby)return nearby
  const r={type:names[type],name:clean(name),addr:clean(a)||town,town:clean(town),state:town==='Bloomington'?'IN':'',key,d,xy,link:'',osm:true}
  rows.push(r);return r
 }
 for(const [y,x,street,town,state,code] of RETAIL.wm){
  if(Math.abs(y/1e4-ref[0])>1||Math.abs(x/1e4-ref[1])>3)continue
  const xy=[y/1e4,x/1e4],d=miles(xy)
  if(d>50)continue
  const link=code?'https://www.walmart.com/store/'+code+'-'+town.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')+'-'+state.toLowerCase():'https://www.walmart.com/'
  rows.push({name:'Walmart',wm:code,retailer:'w',addr:[street,town,state].map(clean).join(', '),street:clean(street),town:clean(town),state,type:'Groceries',key:y+'x'+x,d,xy,link})
 }
 if(dist(ref,[39.1653,-86.5264])<60){
  for(const record of priceSites){
   const [slug,b,street,y,x]=record
   const r=findOrAdd(2,catalog[b][0],street+', Bloomington, IN','Bloomington',[y,x],slug,true)
   if(r){
    r.quote=record;r.chain=b
    for(const [n,cost] of PICKUP[slug]||[])if(!Object.hasOwn(record[6],menuCode(n)))record[6][menuCode(n)]=cost
   }
  }
  for(const [t,n,a,y,x,id,url] of typeof BLOOMINGTON==='undefined'?[]:BLOOMINGTON){
   if(t===1&&/^(Kroger|ALDI)$/i.test(n)&&(!a||a.startsWith('3709 ')))continue
   const r=findOrAdd(t,n,[a,'Bloomington area, IN'].filter(Boolean).join(', '),'Bloomington',[y,x],id,true)
   if(!r)continue
   if(['node/1209468893','way/480041779'].includes(id)){
    r.inkwell=true;r.first=inkSite
    const campus=id.startsWith('node')
    r.name='The Inkwell Bakery & Cafe · '+(campus?'Campus':'Downtown')
    r.addr=(campus?'401 S Woodlawn Avenue':'105 N College Avenue')+', Bloomington, IN'
   }
   if(n==='Planet Fitness'){
    r.first='https://www.planetfitness.com/gyms/bloomington/'
    r.addr='3477 W 3rd St, Bloomington, IN'
    r.town='Bloomington'
   }
   if(url&&!r.link)r.first=url
   if(typeof FRESH!=='undefined'&&n==='Fresh Thyme'&&/^(2812|3600) /.test(a)){r.shop=a.startsWith('2812')?215:209;r.name='Fresh Thyme';r.addr=a+', Bloomington, IN'}
  }
 }
 if(typeof STORE_QUOTES==='undefined')return
 for(const [id,store] of STORE_QUOTES.entries()){
  const [name,addr,town,y,x]=store
  if(Math.abs(y-ref[0])>1||Math.abs(x-ref[1])>3)continue
  const r=findOrAdd(1,name,addr,town,[y,x],'price'+id,true)
  if(r)r.store=store
 }
}
function setShoppingSource(){
 const custom=p.groceryStore?places.find(x=>x.type==='Groceries'&&storeId(x)===p.groceryStore):null
 nearShop=custom?(custom.shop?custom:null):places.find(r=>r.shop&&r.shop===p.shop)||places.find(r=>r.shop&&r.d<=15)
 for(const [k,g] of Object.entries(standardGoods)){
  const a=goods[k]=g.slice()
  if(custom&&!custom.shop){setCatalogPack(a,custom,k);continue}
  const prod=nearShop?FRESH[nearShop.shop]?.[0][k]:null
  if(!prod)continue
  const [name,cost,packs,slug,facts]=prod
  a[1]=name.split(' - ').at(-1);a[2]=cost;a[3]=packs;a[11]=1
  a.shop=nearShop;a.slug=slug;a.product=name
  if(facts){a[11]=0;a.fdc=facts[0];a.splice(6,4,...facts.slice(1))}
  if(k==='eggs'){a[0]='Large eggs';a[1]='Carton · check count';a[6]=72;a[7]=6.3;a[8]=.4;a[9]=4.8}
  if(k==='broccoli'){a[4]=85;a[5]='g'}
 }
}
const recipesAt=r=>{const k=r.chain||trimBrand(r.name);return Object.hasOwn(catalog,k)?catalog[k][1]:[]}
const personTags={chicken:'chicken',grilled:'chicken',burrito:'wraps',wrap:'wraps',taco:'wraps',noodles:'pasta',spaghetti:'pasta',rotini:'pasta',macaroni:'pasta',bowl:'bowls',salad:'greens',egg:'eggs',smoothie:'yogurt'}
const tagFood=n=>Object.entries(personTags).find(([k])=>normalize(n).includes(k))?.[1]||'sandwich'
const priceBounds=(n)=>/cookie|egg|bagel|donut|taco$|pretzel|drumstick/i.test(n)?329:/burger|chicken|bowl|noodle|sandwich|pasta/i.test(n)?849:595
const knownID={'chipotle':{chickenbowl:3},chickfila:{grilledchickensandwich:9},tacobell:{beanburrito:10}}
function fromMenu(r,line){
 const brand=r.chain||trimBrand(r.name)
 const [code,n,cal,protein,carbs,fat,ref,typical]=line
 const quoted=r.quote?.[6][code],id=knownID[brand]?.[code]
 const old=id!==undefined?menuFor(r,id):null
 const origin=String(ref).startsWith('https:')?ref:''
 const hand=ref==='estimate',bowl=brand==='chipotle'&&/^(chickenbowl|steakbowl|chickenburrito)$/.test(code)
 const price=quoted||old?.price||typical||priceBounds(n)
 const factNote=origin?(bowl?'Calculated from Chipotle portions':'Chain nutrition guide'):hand?'Nutrition estimate · standard portion':'Nutrition estimate · '+ref+' MenuStat reference'
 const b={link:homepage(r),addr:r.addr,town:r.town,key:r.key,nut:origin||(hand?'':sourceNY),price,source:quoted?priceLink(r.quote[0]):old?.source,
  stamp:quoted?(r.dates?.[code]||r.quote[5]):'',estimate:quoted?'':old?.estimate||(typical?'Bloomington reference':'Price estimate'),factNote}
 const published=id==null&&!bowl?currentFact(r,n):null
 if(published)Object.assign(b,publishedFacts(published))
 const nutrition=published?published.slice(2,6):id!==undefined?meals[id].facts:[cal,protein,carbs,fat]
 if(id===10){b.nut=meals[id].nut;b.factNote='Estimated nutrition · Taco Bell reference'}
 const cfg=bowl?'Brown rice, black beans, fajita vegetables and fresh tomato salsa, with '+(code==='steakbowl'?'steak.':'chicken.'):'One standard order. Verify portion size, ingredients and availability with the branch.'
 return {brand:r.name,tag:tagFood(n),n:id===undefined?n:meals[id].n,base:id,code:brand+'-'+code,facts:nutrition,meat:id!==undefined?!!meals[id].meat:/chicken|beef|pork|bacon|steak|turkey|sausage|salmon|fish|shrimp|hamand|pepperoni/.test(code),unknownDiet:id===undefined,fish:/fish|salmon|shrimp/.test(code),branch:b,how:cfg,avoid:id===undefined?[]:meals[id].avoid,unchecked:id===undefined,am:/breakfast|egg|bagel|muffin|hashbrown|biscuit|croissant/.test(code)}
}
function menuItems(r){
 if(r.inkwell)return inkwellMenu(r)
 const lines=recipesAt(r).map(line=>fromMenu(r,line))
 for(const id of (Object.hasOwn(offers,r.name)?offers[r.name]:[])){
  if(lines.some(m=>m.base===id))continue
  const b=menuFor(r,id)
  lines.push({...meals[id],base:id,branch:{...b,link:homepage(r),factNote:id===3?'Portion-based nutrition':'Chain nutrition guide'}})
 }
 return lines.sort((a,b)=>Number(!!b.branch.stamp)-Number(!!a.branch.stamp)||Number(!!b.branch.nut?.includes('.com'))-Number(!!a.branch.nut?.includes('.com'))||b.facts[1]-a.facts[1])
}
function populateMenus(){
 meals.length=coreCount
 const seen=new Set()
 for(const r of places){
  if(r.d>15||r.extra||r.type!=='Restaurants'||seen.has(r.name))continue
  seen.add(r.name)
  const options=menuItems(r)
  for(const m of options)if(m.base!=null)PP.nearbyMenu.set(m.base,m.branch)
  const eligible=options.filter(m=>!m.manualOnly&&m.base==null&&foodSection(m.n)!=='Drinks'&&foodSection(m.n)!=='Desserts'&&m.facts[0]>=220&&m.facts[0]<=1150)
  for(const m of eligible.slice(0,3))meals.push(m)
 }
 baseMenuCount=meals.length
 setShoppingSource()
}
function quoteText(b){
 if(b.stamp)return 'Pickup · '+b.stamp
 if(['Your price','Entered menu price'].includes(b.estimate))return b.estimate
 return b.estimate?'Estimate · '+b.estimate.replace('Price estimate','typical order'):'Menu reference · Dec 2026'
}
function mapsFor(r){
 const q=r?r.xy.join(','):(clean(needle)||(filter==='All'?'Food':filter))+' near '+origin().map(n=>n.toFixed(3)).join(',')
 const apple='https://maps.apple.com/?'+(r?'ll='+q+'&q='+encodeURIComponent(r.name):'q='+encodeURIComponent(q))
 modal('Open a map','<p>'+(r?r.name+' · '+r.addr:'Search around your selected area')+'</p><div class="stack">'+ext(apple,'Apple Maps')+ext(maps(q),'Google Maps')+'</div><p class="fine">The map provider receives the destination you choose.</p>')
}
function priceMeta(m){
 const b=m.branch
 return '<span class="fine">'+quoteText(b)+(b.source?' · '+ext(b.source,'Price source'):'')+'<br>'+(b.nut?ext(b.nut,b.factNote||'Nutrition source'):b.factNote||'Entered by you')+(b.provider?' · '+ext(b.provider,'Restaurant'):'')+'</span>'
}
let menuVenue,menuList=[],menuLimit=24,menuReturn={}
function fullMenu(r){
 const dishes=r.nationalOnly?[]:menuItems(r)
 for(const m of dishes)m.section??=foodSection(m.n)
 const local=dishes.concat(extraPickup(r),r.savedDishes||[])
 for(const m of local)if(m.section==='Sides & more')m.section='Sides'
 const full=withGuide(r,local)
 if(!full.length||r.inkwell||r.savedDishes?.length)full.push(...similarMenu(r))
 return full
}
function restaurant(r,settings={}){
 if(!r)return
 menuVenue=r;menuLimit=settings.limit||24;menuList=fullMenu(r)
 const sections=[...new Set(menuList.map(m=>m.section))].sort((a,b)=>menuSections.indexOf(a)-menuSections.indexOf(b))
 const guided=guideRows(r).length
 const sources=[['guide','Chain guides'],['listing','Nutritionix listings'],['reference','Other references'],['archive','Historical only'],['estimate','Estimates'],['missing','Price only']].filter(([k])=>menuList.some(m=>itemOrigin(m)===k))
 const fresh=sources.some(([s])=>s==='guide'||s==='listing')
 if(fresh)sources.unshift(['recent','Recent menus'])
 const initialSource=settings.source??(fresh&&!r.quote&&!r.savedDishes?.length?'recent':'')
 const desc=r.inkwell?'Food from Inkwell’s published menu. Drinks and some prices use an older downtown listing. All nutrition and remaining prices are estimates. '+ext(inkHistory,'Older menu'):
  guided?(r.quote?'Dated pickup prices where available. ':'')+'US servings and prices may vary by location. '+(sources.some(([s])=>s==='archive')?'Older guides and MenuStat entries are under Historical only. ':'')+'Check size and add-ons.':
  r.quote?'Pickup prices from Drive Thru Index. Unpriced local options use separately marked references. Check availability, tax and substitutions.':
  (recipesAt(r).length||offers[r.name])?'Chain references. Availability and prices may differ.':'No verified menu. Similar dishes are estimates. You can paste a menu or enter a dish.'
 const details=officialLink(r,r.inkwell?'Food menu':'Details')
 modal(r.name,`<div class="menu-details">${btn('allChains','‹ All US menus','textbtn')}<span>${r.addr}${details?' · '+details:''}${r.menuLink?' · '+ext(r.menuLink,'Menu listed on the map'):''}</span></div><p class="fine">${desc}</p>
 ${r.quote?refreshButton('refreshMeal','Check pickup prices'):''}
 ${r.nationalOnly?'':'<div class="links menu-other">'+btn('custom:'+r.id,'Enter a different dish','textbtn')+btn('pasteMenu:'+r.id,'Paste menu','textbtn')+btn('market:'+r.id,'Packaged foods','textbtn')+'</div>'}
 <label>Filter dishes<input type="search" id="dish" maxlength="95" placeholder="Chicken, latte, fries…"></label>
 <div class="guide-filters">${select('section','Category',[['','All categories'],...sections.map(n=>[n,n])],settings.section||'')}
 ${select('dishSource','Nutrition source',[['','All sources'],...sources],initialSource)}</div>
 <div id="dishList"></div>`)
 $('#dish').value=settings.query||''
 redrawMenu(false)
 if(settings.scroll)dialog.scrollTop=settings.scroll
}
function currentMenuState(){
 return {query:$('#dish').value,section:$('#dialog [name=section]').value,source:$('#dialog [name=dishSource]').value,limit:menuLimit,scroll:dialog.scrollTop}
}
function dishList(q){
 const group=$('#dialog [name=section]')?.value||'',source=$('#dialog [name=dishSource]')?.value||''
 const words=menuWords(q)
 const hits=[]
 for(const [i,m] of menuList.entries()){
  if(group&&group!==m.section)continue
  if(source==='recent'?!['guide','listing'].includes(itemOrigin(m)):source&&source!==itemOrigin(m))continue
  const n=normalize(mealName(m))
  if(!words.every(t=>n.includes(t)))continue
  const rank=({guide:0,listing:2,reference:3,estimate:4,archive:6,missing:5})[itemOrigin(m)]-(m.branch.stamp&&m.facts?1:0)
  const relevance=words.length?(n===words.join('')?-3:n.includes(words.join(''))?-2:n.startsWith(words[0])?-1:0):0
  hits.push({m,i,rank,relevance})
 }
 if(!hits.length)return '<p>No matching items. Try a shorter search or another source.</p>'+btn('clearDishes','Show all items','btn subtle wide')
 hits.sort((a,b)=>a.rank-b.rank||a.relevance-b.relevance||(a.m.section==='Mains'?0:1)-(b.m.section==='Mains'?0:1))
 return '<p class="fine" role="status">'+menuNumber(hits.length)+' matching items · '+Math.min(menuLimit,hits.length)+' shown</p>'+hits.slice(0,menuLimit).map(({m,i})=>'<div class="dish"><div class="dish-type"><span class="eyebrow">'+m.section+'</span><span class="guide-type '+(itemOrigin(m)==='guide'?'':'historical')+'">'+sourceHint(m)+'</span></div><div class="between">'+(m.base!=null?photo(m.base):'')+'<b>'+mealName(m)+'</b><b>'+money(m.branch.price)+'</b></div>'+priceMeta(m)+(m.facts?nutrients(m.facts):'')+btn('order:'+i,m.facts?'Choose this item':'Find nutrition & choose','btn subtle wide')+'</div>').join('')+(hits.length>menuLimit?btn('moreDishes','Show more items','btn dark wide'):'')
}
function redrawMenu(reset=true){
 if(reset)menuLimit=24
 $('#dishList').innerHTML=dishList($('#dish').value)
}
function orderLookup(m){
 const rows=menuDirectory.length>0
 return (rows?`<label>Find a listed serving<input id="findServing" type="search" placeholder="Search by food, size or chain" maxlength="90"></label><div id="servingMatches"></div>`:'')+
 select('reference','Estimate from a similar item',[['','Choose a comparison or enter your own'],...similarFood.map((a,j)=>[j,a[0]])],'')+
 '<p class="fine" id="matchStatus" role="status">This price has no exact nutrition match. A similar food gives a rough estimate.</p>'
}
function showServings(){
 const words=menuWords($('#findServing').value),matches=[]
 for(const [j,m] of menuList.entries()){
  if(!m.sourceType||m.sourceType==='archive')continue
  const n=normalize(mealName(m))
  if(!words.every(t=>n.includes(t)))continue
  matches.push(btn('serving:'+j,'<b>'+mealName(m)+'</b><small>'+m.facts[0]+' kcal · '+m.branch.factNote+'</small>','match-serving'))
  if(matches.length>=6)break
 }
 // If this menu has no match, offer named comparisons without silently
 // treating another restaurant's nutrition as the local dish.
 comparisons=[]
 if(!matches.length&&words.length){
  const selections=[]
  for(const chain of menuDirectory){
   if(!chain.guide||chain.key===guideKey(menuVenue))continue
   const terms=words.filter(t=>!chain.key.includes(t))
   for(let i=0;i<chain.guide;i++){
    const row=chain.rows[i],key=normalize(row[0]+' '+row[7])
    if(terms.every(t=>key.includes(t)))selections.push({chain,row,i,rank:key.length+(key.startsWith(terms[0])?0:25)})
   }
  }
  for(const {chain,row,i} of selections.sort((a,b)=>a.rank-b.rank).slice(0,6)){
   const item=guideRecord({name:chain.brand,chain:chain.key,osm:true},row,i)
   comparisons.push(item)
   matches.push(btn('similarServing:'+(comparisons.length-1),'<b>'+chain.brand+' · '+mealName(item)+'</b><small>'+item.facts[0]+' kcal · Estimate for your order</small>','match-serving'))
  }
  if(matches.length)matches.unshift('<p class="fine">No match here. Compare with these servings at other chains.</p>')
 }
 $('#servingMatches').innerHTML=matches.length?matches.join(''):'<p class="fine">No matching serving. Try a shorter search or choose a comparison.</p>'
}
let comparisons=[]
function selectServing(i,compare=false){
 const f=$('#order'),m=compare?comparisons[i]:menuList[i]
 if(!m?.sourceType)return
 f.selectedServing=m;f.compared=compare;f.elements.reference.value=''
 m.facts.forEach((v,j)=>f.elements['fact'+j].value=v)
 $('#matchStatus').innerHTML=(compare?'Estimating from '+m.brand+' · ':'Using ')+mealName(m)+' · '+ext(m.branch.nut,m.branch.factNote)+'. Confirm this is the serving you ordered.'
 $('#macroPreview').innerHTML=nutrients(m.facts)
 $('#servingMatches').replaceChildren()
 f.querySelector('.error').textContent=''
}
function pasteMenu(r){
 menuVenue=r
 modal('Paste a menu',`<p>${r.name} · ${r.addr}</p><p>Copy item names and prices from a menu you have. Put each price at the end of its line. Pasted text stays in this tab.${globalThis.PaceAccount?.active()?' Orders you add to your plan sync to your account.':''}</p>
 <form id="pasteFood"><label>Menu lines<textarea rows="7" name="lines" required maxlength="30000" placeholder="Chicken sandwich  $8.50&#10;Iced coffee  $3.00"></textarea></label>
 <p class="fine">Up to 250 items. Review imported prices. Exact chain matches include nutrition.</p><p role="alert" class="error"></p>${submit('Read menu')}${btn('restaurant:'+r.id,'Back to menu','textbtn')}</form>`)
 if($('#findServing')){$('#findServing').value=m.n;showServings()}
}
function readMenu(f){
 const r=menuVenue,rows=new Map()
 for(const line of f.elements.lines.value.split(/\r?\n/)){
  const parts=line.trim().match(/^(.+?)\s*(?:\$\s*(\d{1,4}(?:\.\d{1,2})?)|\s+(\d{1,4}\.\d{2}))$/)
  if(!parts)continue
  const n=clean(parts[1]).replace(/[\s.•\-–]+$/,'').trim(),price=Math.round(100*Number(parts[2]||parts[3]))
  if(!n||!normalize(n)||price<1||price>200000)continue
  rows.set(n+' '+price,{brand:r.name,n,section:'Pasted menu',manualOnly:true,unknownDiet:true,unchecked:true,avoid:[],
   how:'Entered menu item. Check the price, ingredients and nutrition with the restaurant.',
   branch:{addr:r.addr,key:r.key,link:homepage(r),price,estimate:'Entered menu price',factNote:'Nutrition unavailable'}})
  if(rows.size>=250)break
 }
 if(!rows.size){f.querySelector('.error').textContent='No prices found. Try one item per line ending with a price like $8.50.';return}
 r.savedDishes=Array.from(rows.values())
 restaurant(r);$('#dialog [name=section]').value='Pasted menu';redrawMenu()
}
function chooseOrder(i){
 menuReturn=currentMenuState()
 const m=menuList[i]
 if(!plan.length){prefs();return}
 const conflicts=namedConflicts(m)
 if(conflicts.length){
  modal('Ingredient or diet conflict','<p>'+m.n+' conflicts with '+conflicts.join(', ')+'. Pick another dish or review your preferences.</p>'+btn('backMenu','Back to menu','btn subtle wide')+btn('prefs','Review preferences','textbtn'));return
 }
 const side=['Drinks','Desserts','Sides','Add-ons','Sides & more'].includes(m.section)||m.facts?.[0]<180
 modal('Add to your day',`<h3>${mealName(m)}</h3><p>${m.how}</p>${priceMeta(m)}
 <form id="order" data-index="${i}">${select('slot','Replace a meal or add a side',[...slots(p).map((l,j)=>[j,l]),['extra','Extra item']],side?'extra':m.am?0:slots(p).indexOf('Lunch'))}
 ${field('cost','One order ($)',m.branch.price/100,0,2000,.01)}
 ${m.facts?'':orderLookup(m)}
 <div id="macroPreview" aria-live="polite">${m.facts?nutrients(m.facts):''}</div>
 <details class="ing macro-edit" ${m.facts?'':'open'}><summary>${m.facts?'Edit nutrition (optional)':'Nutrition per serving'}</summary><div class="split">${factInputs(m.facts)}</div></details>
 <p class="fine">${p.style==='home'?'This is a one-time restaurant choice. Automatic plans will still use home meals. ':''}Ingredient information may be incomplete. Check with the restaurant before ordering.</p>
 ${confirmFood()}<p role="alert" class="error"></p>${submit('Add to my plan')}${btn('backMenu','Back to menu','textbtn')}</form>`)
 if($('#findServing')){$('#findServing').value=m.n;showServings()}
}
function placeOrder(i,d){
 const orig=menuList[i],cost=Math.round(100*Number(d.get('cost'))),slot=d.get('slot'),m={...orig,custom:true,branch:{...orig.branch,price:cost}}
 const error=msg=>{$('#order .error').textContent=msg}
 if(confirmFood()&&!d.get('confirmed'))return error('Check the dish against your exclusions and diet with the restaurant first.')
 const ref=d.get('reference'),match=$('#order').selectedServing,compared=$('#order').compared
 if(match&&namedConflicts(match).length)return error('The selected serving conflicts with your preferences. Choose another serving.')
 if(ref!=null&&ref!==''&&namedConflicts(similarMenu(menuVenue)[+ref]).length)return error('This comparison conflicts with your diet or exclusions. Choose a different reference.')
 if(namedConflicts(m).length)return error('This dish conflicts with your current preferences.')
 m.facts=[0,1,2,3].map(j=>Number(d.get('fact'+j)))
 const comparison=ref!=null&&ref!==''?similarFood[+ref]:null
 if(match&&m.facts.every((v,j)=>v===match.facts[j])){
  m.branch.factNote=(compared?'Estimate from '+match.brand+' · ':'Serving selected by you · ')+match.branch.factNote
  m.branch.nut=match.branch.nut;m.branch.provider=match.branch.provider;m.serving=compared?'similar to '+match.brand+' '+mealName(match):mealName(match)
 }else if(!orig.facts||m.facts.some((v,j)=>v!==orig.facts[j])){
  m.branch.factNote=comparison&&m.facts.every((v,j)=>v===comparison[j+1])?'Estimated from '+comparison[0]:'Nutrition entered by you'
  m.branch.nut='';m.branch.provider=''
 }
 m.n=mealName(m);m.serving=''
 if(d.get('confirmed'))m.how+=' Ingredients checked by you for this order.'
 if(cost!==orig.branch.price){m.branch.stamp='';m.branch.source='';m.branch.estimate='Your price'}
 if(slot==='extra')PP.extras.push({weekDay:PaceWeek.index(),n:m.n,link:m.branch.nut,source:m.branch.source,where:m.brand,cost,facts:m.facts,note:quoteText(m.branch)+' · '+m.branch.factNote})
 else{m.code='entry'+meals.length;plan[+slot]=[meals.push(m)-1,1]}
 variants=[];if(globalThis.PaceAccount?.active())persist();go('Meals');toast('Added '+m.n+(globalThis.PaceAccount?.active()?'':' for this session'))
}
