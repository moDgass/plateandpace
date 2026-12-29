// Site-wide menu index. Keep branch prices separate from national nutrition records.
let nutritionSources={},usMenus={},menuDirectory=[],directoryQuery='',directoryFilter='',directoryCategory=''
const menuAliases={
 innout:'innoutburger',freddysfrozencustardsteakburgers:'freddys',
 dunkindonuts:'dunkin',jerseymikes:'jerseymikessubs',chipotlemexicangrill:'chipotle',sonicdrivein:'sonic',
 popeyeslouisianakitchen:'popeyes',panera:'panerabread',tropicalsmoothie:'tropicalsmoothiecafe',
 dominospizza:'dominos',dairyqueengrillchill:'dairyqueen',popeyeschicken:'popeyes',starbuckscoffee:'starbucks',
 applebeesgrillbar:'applebees',kfckentuckyfriedchicken:'kfc',kentuckyfriedchicken:'kfc',mcdonald:'mcdonalds',
 littlecaesarspizza:'littlecaesars',qdobamexicaneats:'qdoba',noodlesco:'noodlescompany',
 chilisgrillbar:'chilis',papajohnspizza:'papajohns',arbysroastbeef:'arbys',ihoprestaurant:'ihop',
 jamba:'jambajuice',potbellysandwichshop:'potbelly',fiveguysburgersandfries:'fiveguys',
 jackintheboxrestaurant:'jackinthebox',inandoutburger:'innoutburger',einsteinbros:'einsteinbrosbagels'
}
const menuSections=['Mains','Drinks','Sides','Breakfast','Desserts','Add-ons','Other']
const guideKey=r=>{
 const key=trimBrand(r.name)
 for(const v of [r.chain,menuAliases[key],key])if(v&&Object.hasOwn(usMenus,v))return v
 return ''
}
const guideRows=r=>usMenus[guideKey(r)]?.[1]||[]
const archiveRow=row=>row[10]===true||row[6].startsWith('ny')||Number(nutritionSources[row[6]][0].slice(0,4))<2025
const rowSource=row=>archiveRow(row)?'archive':nutritionSources[row[6]][2]==='reference'?'listing':'guide'
const libraryOptions=[['recent','Recent menus'],['guide','Chain guides'],['listing','Nutritionix listings'],['archive','Historical only'],['','All sources']]
const menuMatchKey=name=>normalize(name.replace(/(\d)\.(?=\d)/g,'$1point').replace(/(\d)\/(?=\d)/g,'$1over'))
const currentLookup=new Map()
function currentFact(r,n){
 const key=guideKey(r)
 if(!key)return
 if(!currentLookup.has(key)){
  const lookup=new Map()
  for(const row of usMenus[key][1]){
   if(rowSource(row)!=='guide'||row[6]==='sweet-12'||/^For /.test(row[7]))continue
   const k=menuMatchKey(row[0])
   lookup.set(k,lookup.has(k)?null:row)
  }
  currentLookup.set(key,lookup)
 }
 const row=currentLookup.get(key).get(menuMatchKey(n))
 if(!row)return
 if(row[7]&&['Drinks','Sides'].includes(row[1])&&!/\d|small|medium|large|regular|bottle|can\b|kid|tall|grande|venti|junior/i.test(n))return
 if(/slice|sandwich|\bwrap\b|regular|small|medium|large|\d+″|pizza/i.test(row[7])&&!/slice|small|medium|large|\d+″/i.test(n))return
 return row
}
function publishedFacts(row){
 const [year,url,kind,date,from]=nutritionSources[row[6]]
 const archived=archiveRow(row)
 const factNote=row[10]===true?'Prior menu · No longer listed in this guide':row[6].startsWith('ny')?'MenuStat archive · '+year:archived?'Older guide · '+year:
  kind==='reference'?'Nutritionix listing · '+date:kind==='hosted'?'Restaurant-linked menu · '+date:'Chain guide · '+(date||year)
 return {nut:(row[11]||url)+(row[8]?'#page='+row[8]:''),factNote:factNote+(row[9]?' · Checked '+row[9]:''),provider:kind==='hosted'?from:''}
}
const menuWords=q=>q.trim().split(/[\s-]+/).map(normalize).filter(v=>v&&v!=='and')
const mealName=m=>m.n+(m.serving?' · '+m.serving:'')
const menuNumber=n=>n.toLocaleString('en-US')
async function openCompressed(data){
 const bytes=typeof Uint8Array.fromBase64==='function'?Uint8Array.fromBase64(data):Uint8Array.from(atob(data),c=>c.charCodeAt(0))
 const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
 return JSON.parse(await new Response(stream).text())
}
// Check the whole payload before changing the directory. Names and servings
// are plain text. New sources must use the original HTTPS origin and tenant.
// A checksum pins the ordinal mapping to this particular restaurant catalog.
let menuCheck=''
const nutritionBuild='ffc512fcaf87'
const dayKey=v=>typeof v==='string'&&/^\d{4}-\d\d-\d\d$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v
async function weeklyData(){
 if(!/^https?:$/.test(location.protocol))return null
 try{
  const r=await fetch('assets/menu-update.json',{credentials:'omit',signal:AbortSignal.timeout(2000),referrerPolicy:'no-referrer'})
  if(!r.ok||!r.headers.get('content-type')?.includes('application/json'))return null
  const raw=await r.text()
  if(raw.length>950000)return null
  return JSON.parse(raw)
 }catch{return null}
}
function applyWeekly(sources,menus,payload){
 if(!payload||payload.build!==nutritionBuild||typeof payload.completed!=='string'||!dayKey(payload.completed.slice(0,10))||!Number.isFinite(Date.parse(payload.completed))||Date.parse(payload.completed)>Date.now()+86400000)return ''
 const {updates,total,held,menus:rotation={}}=payload
 if(!updates||typeof updates!=='object'||Array.isArray(updates)||!Number.isInteger(total)||total<=0||total>300||!Number.isInteger(held)||held<0||held>total)return ''
 const index=new Map(),catalog=new Map()
 for(const [,rows] of Object.values(menus)){
  for(const row of rows){
   const k=row[6]
   if(!Object.hasOwn(updates,k)||k.startsWith('ny')||k.startsWith('sb')||k==='in-n-out')continue
   if(!index.has(k))index.set(k,[])
   index.get(k).push(row);catalog.set(k,rows)
  }
 }
 const changes=[],stamps=[],commit=[]
 if(!rotation||typeof rotation!=='object'||Array.isArray(rotation))return ''
 const text=(s,n)=>typeof s==='string'&&s.length<=n&&/^[\p{L}\p{N} .,%+()&#:?!'′″·$/-]*$/u.test(s)&&!/(?:https?:|www\.|javascript:)/i.test(s)
 for(const [k,details] of Object.entries(rotation)){
  const rows=index.get(k),meta=sources[k]
  if(!rows||!meta||!details||typeof details!=='object')return ''
  const {url,unlisted,added,moved}=details
  if(typeof url!=='string'||![unlisted,added,moved].every(Array.isArray)||unlisted.length>rows.length*.4||
    added.length>Math.max(18,rows.length*.45)||moved.length>rows.length)return ''
  if(url){
   if(url.length>440||/[<>"'\\\s?#]|%(?!20|26|28|29|2c)/i.test(url))return ''
   let before,after
   try{before=new URL(meta[1]);after=new URL(url)}catch{return ''}
   const mirror=k==='tropical'&&before.hostname==='prod1.tropicalsmoothiecafe.com'&&after.origin==='https://www.tropicalsmoothiecafe.com'&&after.pathname.startsWith('/nutrition/')
   if(after.protocol!=='https:'||(!mirror&&after.origin!==before.origin)||after.username||after.password||after.href!==url||
     (before.hostname==='assets.ctfassets.net'&&before.pathname.split('/')[1]!==after.pathname.split('/')[1]))return ''
   if(!/\.pdf$/i.test(after.pathname)&&!(k==='dom'&&/^\/cms\/assets\/[a-z0-9-]+$/i.test(after.pathname))&&
      !(k==='tcf'&&/^\/media\/\d+\/download$/.test(after.pathname))&&
      !(k==='freddy'&&/^\/(?:menu\/)?nutrition(?:-and-allergens|-info|info)?\/?$/.test(after.pathname)))return ''
  }
  const used=new Set()
  for(const i of unlisted){
   if(!Number.isInteger(i)||!rows[i]||used.has(i))return ''
   used.add(i)
  }
  for(const item of moved){
   if(!Array.isArray(item)||item.length!==2)return ''
   const [i,page]=item
   if(!Number.isInteger(i)||!rows[i]||used.has(i)||!Number.isInteger(page)||page<1||page>185)return ''
   used.add(i)
  }
  const fresh=[],seen=new Set(rows.map(r=>r[0].toLowerCase()+'|'+r[7].toLowerCase()))
  for(const row of added){
   if(!Array.isArray(row)||row.length!==8)return ''
   const [n,section,c,p,b,f,portion,page]=row
   if(!text(n,126)||!/[a-z]{2}/i.test(n)||!menuSections.includes(section)||!text(portion,75)||
     !Number.isInteger(page)||page<0||page>185||![c,p,b,f].every(v=>Number.isFinite(v)&&v>=0&&v<=4500)||
     Math.max(p*4,b*4,f*9)>4500||Math.abs(c-(p+b)*4-f*9)>Math.max(22,c*.19)||(c===0&&p+b+f>1))return ''
   const id=n.toLowerCase()+'|'+portion.toLowerCase()
   if(!seen.has(id))fresh.push([n,section,c,p,b,f,k,portion,page,updates[k][2]])
   seen.add(id)
  }
  commit.push(()=>{
   for(const i of unlisted){rows[i][10]=true;rows[i][11]=meta[1]}
   if(url){
    meta[1]=url
    for(const row of rows)if(!row[10])row[9]=updates[k][2]
   }
   for(const [id,page] of moved)rows[id][8]=page
   catalog.get(k).push(...fresh)
  })
 }
 for(const [k,entry] of Object.entries(updates)){
  const rows=index.get(k),meta=sources[k]
  if(!rows||!Array.isArray(entry))return ''
  const [list,date,checked]=entry
  if(!Array.isArray(list)||!dayKey(checked)||checked>payload.completed.slice(0,10)||list.length>rows.length)return ''
  if(date){
   if(!dayKey(date)||date>checked||date<meta[3]||!['hosted','reference'].includes(meta[2]))return ''
   stamps.push([meta,date])
  }
  const seen=new Set()
  for(const change of list){
   if(!Array.isArray(change))return ''
   const [id,facts]=change
   if(!Number.isInteger(id)||!rows[id]||seen.has(id)||!Array.isArray(facts)||facts.length!==4)return ''
   seen.add(id)
   if(!facts.every((v,i)=>Number.isFinite(v)&&v>=0&&v<=4500&&Math.abs(rows[id][2+i]-v)<=Math.max([60,6,10,6][i],.30*rows[id][2+i])))return ''
   const [c,p,b,f]=facts
   if(Math.max(p*4,b*4,f*9)>4500||Math.abs(c-(p+b)*4-f*9)>Math.max(22,c*.19)||(c===0&&(rows[id][2]||p+b+f>1)))return ''
   changes.push([rows[id],facts,checked])
  }
 }
 for(const apply of commit)apply()
 for(const [row,facts,checked] of changes){row.splice(2,4,...facts);row[9]=checked}
 for(const [meta,date] of stamps){meta[0]=date.slice(0,4);meta[3]=date}
 const date=new Date(payload.completed).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'})
 return 'Menu snapshot · '+date+(held?' · '+held+' source'+(held===1?'':'s')+' kept prior data':'')
}
async function loadMenus(){
 const [[sources,menus],payload]=await Promise.all([openCompressed(CHAIN_GUIDES),weeklyData()])
 try{menuCheck=applyWeekly(sources,menus,payload)}catch{menuCheck=''}
 currentLookup.clear()
 nutritionSources=sources;usMenus=menus
 menuDirectory=Object.entries(menus).map(([key,[brand,rows]])=>{
  const guide=rows.filter(r=>rowSource(r)==='guide').length
  const listing=rows.filter(r=>rowSource(r)==='listing').length
  return {key,brand,rows,guide,listing,terms:null}
 }).sort((a,b)=>a.brand.localeCompare(b.brand))
}
function menuShortcut(){
 return menuDirectory.length?btn('menus',ic('Meals',17)+'US restaurant menus','textbtn'):''
}
function openMenus(restore=false){
 if(!restore){directoryQuery=directoryCategory='';directoryFilter='guide'}
 if(!menuDirectory.length)return modal('Restaurant menus','<p>The national menu directory could not load. Refresh to try again.</p>')
 const guideCount=menuDirectory.reduce((n,row)=>n+row.guide,0)
 const listingCount=menuDirectory.reduce((n,row)=>n+row.listing,0)
 const guides=menuDirectory.filter(c=>c.guide).length
 modal('Restaurant menus',`<div class="menu-intro"><span class="eyebrow">US menu library</span>
 <strong>${menuNumber(guideCount)} servings from ${guides} chains</strong>
 <p>Chain guides use restaurants’ own tables and linked calculators. Choose Recent menus to include ${menuNumber(listingCount)} separate Nutritionix listings.</p></div>
 ${menuCheck?'<p class="fine">'+menuCheck+'</p>':''}
 <label>Restaurant or item<input id="menuSearch" type="search" maxlength="95" placeholder="Try Chick-fil-A, fries or iced latte"></label>
 <div class="guide-filters">${select('directoryCategory','Category',[['','All categories'],...menuSections.map(n=>[n,n])],directoryCategory)}
 ${select('directorySource','Nutrition source',libraryOptions,directoryFilter)}</div>
 <p class="fine">Recent menus show 2025 or newer sources. Choose Historical only to see older recipes. Prices and availability vary by location.</p>
 <div id="chains"></div>`)
 $('#menuSearch').value=directoryQuery
 searchMenus()
}
function searchMenus(){
 directoryQuery=$('#menuSearch').value
 directoryFilter=$('#dialog [name=directorySource]').value
 directoryCategory=$('#dialog [name=directoryCategory]').value
 const words=menuWords(directoryQuery)
 const near=new Map()
 for(const r of places){
  if(r.d>15)break
  if(r.type!=='Restaurants')continue
  const k=guideKey(r)
  if(k&&!near.has(k))near.set(k,r)
 }
 const results=[]
 for(const [i,chain] of menuDirectory.entries()){
  const {key,brand,rows}=chain
  const terms=words.filter(t=>!key.includes(t))
  if(terms.length)chain.terms??=rows.map(r=>normalize(r[0]+' '+r[7]))
  let count=0,guide=0,listing=0
  for(const [j,row] of rows.entries()){
   const source=rowSource(row)
   if(directoryCategory&&row[1]!==directoryCategory)continue
   if(directoryFilter==='recent'?source==='archive':directoryFilter&&source!==directoryFilter)continue
   if(terms.length&&!terms.every(t=>chain.terms[j].includes(t)))continue
   count++;if(source==='guide')guide++
   if(source==='listing')listing++
  }
  if(count)results.push({i,brand,count,guide,listing,branch:near.get(key),exact:!terms.length})
 }
 results.sort((a,b)=>b.exact-a.exact||!!b.guide-!!a.guide||!!b.listing-!!a.listing||!!b.branch-!!a.branch||a.brand.localeCompare(b.brand))
 const total=results.reduce((n,r)=>n+r.count,0)
 $('#chains').innerHTML='<p class="fine" role="status">'+(total?menuNumber(total)+(total===1?' result at ':' results at ')+results.length+(results.length===1?' chain':' chains') :'No matches. Try a shorter name or change the filters.')+'</p>'+
 (!total&&directoryFilter?btn('everySource','Search all sources, including the archive','btn subtle wide'):'')+
 results.map(({i,brand,count,guide,listing,branch})=>btn('chain:'+i,
  '<span><b>'+brand+'</b><small>'+menuNumber(count)+(count===1?' result':' results')+(guide&&guide<count?' · '+menuNumber(guide)+' from guides':'')+(branch?' · '+branch.d.toFixed(1)+' mi':'')+'</small></span>'+
  '<span class="guide-type '+(guide?'':'historical')+'">'+(guide?'Chain guide':listing?'Nutritionix':'Archive')+'</span>'+ic('arrow',15),'chain-row')).join('')
}
function openChain(i){
 const {brand,key}=menuDirectory[i]
 const near=places.find(r=>r.type==='Restaurants'&&r.d<=15&&guideKey(r)===key)
 const venue=near||{name:brand,chain:key,id:-1,key:'us-'+key,addr:'US menu',type:'Restaurants',osm:true,nationalOnly:true}
 restaurant(venue,{query:menuWords(directoryQuery).filter(t=>!key.includes(t)).join(' '),section:directoryCategory,source:directoryFilter})
}
function guideRecord(r,row,index){
 const [n,section,cal,protein,carbs,fat,src,serving]=row
 const old=archiveRow(row),sourceType=rowSource(row)
 const price=({Drinks:299,Sides:329,Desserts:349,'Add-ons':125,Breakfast:449})[section]||priceBounds(n)
 return {n,section,serving,brand:r.name,code:'us-'+guideKey(r)+'-'+index,sourceType,
  manualOnly:true,unknownDiet:true,unchecked:true,avoid:[],am:section==='Breakfast',facts:[cal,protein,carbs,fat],
  how:(old?'Historical recipe. Today’s serving or ingredients may differ. ':sourceType==='listing'?'Third-party listing. Check the item and size with the restaurant. ':'')+'Per listed serving. Customizations and additional items are separate.',
  branch:{key:r.key,addr:r.addr,town:r.town,link:homepage(r),price,estimate:'Price estimate',...publishedFacts(row)}}
}
// Match only unambiguous names, including sizes and counts. An unknown local
// size must not silently receive the macros for a particular cup or portion.
function withGuide(r,items){
 const rows=guideRows(r)
 if(!rows.length)return items
 const records=rows.map((row,i)=>guideRecord(r,row,i))
 const used=new Set(),byRow=new Map(rows.map((row,i)=>[row,records[i]]))
 const local=items.map(m=>{
  const found=byRow.get(currentFact(r,m.n))
  if(!found||m.branch.factNote?.includes('Chipotle portions'))return m
  if(m.section!=='Pasted menu')used.add(found)
  return {...m,section:m.section==='Pasted menu'?m.section:found.section,sourceType:found.sourceType,facts:found.facts,serving:found.serving,how:found.how,
   branch:{...m.branch,nut:found.branch.nut,factNote:found.branch.factNote,provider:found.branch.provider}}
 })
 return local.concat(records.filter(m=>!used.has(m)))
}
function itemOrigin(m){
 return m.sourceType||(!m.facts?'missing':/MenuStat/i.test(m.branch.factNote)?'archive':m.branch.nut&&!/estimate|calculated|portion/i.test(m.branch.factNote||'')?'reference':'estimate')
}
function sourceHint(m){
 return ({archive:'Historical',guide:'Chain guide',listing:'Nutritionix',reference:'Reference',missing:'Price only',estimate:'Estimate'})[itemOrigin(m)]
}
