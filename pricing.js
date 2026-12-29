// Static preview. Price requests run only on the Cloudflare host.
const publicPrices=false
const quoteDates=new Map()
function refreshButton(key,label){
 if(!publicPrices)return ''
 return '<div class="refreshprice">'+btn(key,ic('refresh',15)+label,'textbtn')+'<small role="status"></small></div>'
}
const listingId=url=>{const v=url?.match(/\/rsid\/(215|209)\/product\/.*-id-(\d+)$/);return v?v[1]+'-'+v[2]:null}
async function checkPrice(el,key){
 const status=el.parentNode.querySelector('small')
 if(!key||!status)return
 status.textContent='Checking the source…';el.disabled=true
 try{
  const res=await fetch('/quote/'+key,{credentials:'omit',signal:AbortSignal.timeout(14000)})
  if(!res.ok)throw Error()
  const v=await res.json()
  if(!/^\d{4}-\d\d-\d\d$/.test(v.date)||!el.isConnected)return
  status.textContent='Source date '+v.date
  return v
 }catch{status.textContent='Source unavailable. Showing the last listing.'}
 finally{el.disabled=false}
}
async function refreshRestaurant(el){
 const r=menuVenue
 const result=await checkPrice(el,r.quote[0])
 if(!result?.menu||result.date<r.quote[5]||menuVenue!==r||!el.isConnected||!$('#dish'))return
 const count=Object.entries(result.menu).filter(([name,cost])=>Object.hasOwn(r.quote[6],name)&&Number.isInteger(cost)&&cost>0)
 if(!count.length)return
 r.dates??={}
 for(const [key,value] of count){r.quote[6][key]=value;r.dates[key]=result.date}
 const search=$('#dish').value
 menuList=fullMenu(r)
 for(const m of menuList){
  if(m.base!=null&&PP.nearbyMenu.get(m.base)?.key===r.key)PP.nearbyMenu.set(m.base,m.branch)
  for(const row of meals)if(!row.custom&&row.code===m.code&&row.branch?.key===r.key)row.branch=m.branch
 }
 $('#dishList').innerHTML=dishList(search)
 el.parentNode.querySelector('small').textContent=count.length+' pickup prices checked · '+result.date
 render()
}
async function refreshProduct(el,k){
 const fromList=!!k
 const item=fromList?goods[k]:selection
 const src=fromList?freshLink(item.shop.shop,item.slug):item.source
 const id=listingId(src),result=await checkPrice(el,id)
 if(!result||!Number.isInteger(result.price)||result.price<=0)return
 const price=result.price,store=+id.slice(0,3)
 quoteDates.set(id,[price,result.date])
 const [g,more]=FRESH[store]
 for(const [key,x] of Object.entries(g)){
  if(x[3]!==src.split('/product/')[1])continue
  x[1]=price
  if(goods[key].shop?.shop===store)goods[key][2]=price
 }
 for(const x of more)if(x[3]===src.split('/product/')[1])x[2]=price
 if(fromList){
  $('#cart').elements['cost_'+k].value=(price/100).toFixed(2);quote()
 }else{
  item.price=price;item.stamp='Store listing · '+result.date
  $('#addfood').elements.amount.value=(price/100).toFixed(2);servingFacts()
 }
 render()
}

