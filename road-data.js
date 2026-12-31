'use strict'
// Download the same national table for everyone. Resolve the area in this tab.
// All prices are regular gasoline in thousandths of a dollar per US gallon.
const PaceRoads=(()=>{
 const api='https://plateandpace.pages.dev/api/'
 const cities=[
  ['YBOS','Boston','MA',42.36,-71.06],['YORD','Chicago','IL',41.88,-87.63],
  ['YCLE','Cleveland','OH',41.5,-81.69],['YDEN','Denver','CO',39.74,-104.99],
  ['Y44HO','Houston','TX',29.76,-95.37],['Y05LA','Los Angeles','CA',34.05,-118.24],
  ['YMIA','Miami','FL',25.76,-80.19],['Y35NY','New York City','NY',40.71,-74.01],
  ['Y05SF','San Francisco','CA',37.77,-122.42],['Y48SE','Seattle','WA',47.61,-122.33]]
 const regions=[
  ['R1X','New England','CT MA ME NH RI VT'],['R1Y','Central Atlantic','DC DE MD NJ NY PA'],
  ['R1Z','Lower Atlantic','FL GA NC SC VA WV'],['R20','Midwest','IL IN IA KS KY MI MN MO NE ND OH OK SD TN WI'],
  ['R30','Gulf Coast','AL AR LA MS NM TX'],['R40','Rocky Mountain','CO ID MT UT WY'],
  ['R5XCA','West excluding CA','AK AZ HI NV OR WA'],['R50','West Coast','AK AZ CA HI NV OR WA']]
 let memo,ready=false,live=false,pending,expires=0
 const regular={...PACE_AREAS.regular}
 function inside(ring,x,y){
  let hit=false
  for(let j=ring.length-2,i=0;i<ring.length;j=i,i+=2){
   const a=ring[i+1],b=ring[j+1]
   if((a>y)!==(b>y)&&x<(ring[j]-ring[i])*(y-a)/(b-a)+ring[i])hit=!hit
  }
  return hit
 }
 function locate(xy){
  if(!xy)return ''
  const [lat,lon]=xy,id=lat+','+lon
  if(memo?.id===id)return memo.state
  const x=lon*10000,y=lat*10000
  // Some Census city centers fall in a bay or across a simplified border.
  // An exact directory match has stronger evidence than the polygon.
  const directory=typeof national!=='undefined'&&national?.places
  const city=directory&&directory.find(row=>row[2]/10000===lat&&row[3]/10000===lon)
  let state=city?.[1]||Object.keys(PACE_AREAS.states).find(k=>PACE_AREAS.states[k].some(r=>inside(r,x,y)))||''
  if(!state&&directory){
   const scale=Math.cos(lat*Math.PI/180)
   let best=3
   for(const row of directory){
    if(Math.abs(row[2]-y)>450)continue
    const d=Math.hypot(row[2]-y,(row[3]-x)*scale)*.00691
    if(d<best){best=d;state=row[1]}
   }
  }
  memo={id,state}
  return state
 }
 function price(v,xy){
  const manual=v?.autoFuel!==true&&Number.isFinite(v?.fuel)&&v.fuel>=0&&v.fuel<=30
  if(manual)return {auto:false,value:Math.round(v.fuel*1000)/1000,label:'Your gas price'}
  const st=locate(xy),list=[]
  if(st&&Object.hasOwn(PACE_AREAS.states,st)){
   for(const [key,name,s,a,b] of cities){
    if(st===s&&Math.hypot(xy[0]-a,(xy[1]-b)*Math.cos(a*Math.PI/180))*69<15)list.push([key,name+' area'])
   }
   list.push(['S'+st,st==='DC'?'DC':st+' statewide'])
   for(const [id,name,set] of regions)if(set.split(' ').includes(st))list.push([id,name])
  }
  if(st!=='PR')list.push(['NUS','US average'])
  for(const [id,area] of list){
   const row=regular[id]
   if(!row)continue
   const [n,day,basis]=row,stamp=Date.parse(day)
   if(!Number.isFinite(stamp)||stamp>Date.now()+86400000||Date.now()-stamp>15*86400000)continue
   const estimate=basis==='estimate'
   return {auto:true,value:n/1000,label:area+(estimate?' estimate':' survey'),day,estimate,id}
  }
  return {auto:true,value:3.5,label:'Example · area price unavailable'}
 }
 const dollars=n=>'$'+(n.toFixed(3).endsWith('0')?n.toFixed(2):n.toFixed(3))
 function summary(rate){
  return dollars(rate.value)+'/gal · '+rate.label+(rate.day?' · '+rate.day:'')
 }
 function line(rate){
  const source=rate.estimate?ext('https://usgasgauge.com/gas-price-data','US Gas Gauge'):ext('https://www.eia.gov/dnav/pet/pet_pri_gnd_a_epmr_pte_dpgal_w.htm','US EIA')
  return '<div class="rd-price"><b>'+dollars(rate.value)+'/gal</b><span>'+rate.label+(rate.day?' · '+source+'<small>Regular · week of '+rate.day+' · pump prices vary</small>':'')+'</span></div>'
 }
 async function refresh(){
  // The standalone file has bundled area prices and intentionally no
  // network access to the hosted traffic service.
  if(typeof location!=='undefined'&&location.protocol==='file:'){ready=true;live=false;return}
  if(Date.now()<expires)return
  if(pending)return pending
  pending=(async()=>{
   try{
    const r=await fetch(api+'road-data',{credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(10000)})
    if(!r.ok)throw Error()
    const data=await r.json()
    for(const [k,row] of Object.entries(data.regular||{})){
     if(!/^[A-Z][A-Z0-9]{1,5}$/.test(k)||!Array.isArray(row))continue
     const [n,day,basis]=row
     if(!Number.isInteger(n)||n<500||n>15000||typeof day!=='string'||!/^\d{4}-\d\d-\d\d$/.test(day)||!['survey','estimate'].includes(basis))continue
     if(!regular[k]||regular[k][1]<=day)regular[k]=row
    }
    live=data.traffic===true;ready=true;expires=Date.now()+3600000
   }catch{expires=Date.now()+60000}
  })()
  try{await pending}finally{pending=null}
 }
 const retry={routes:0,matrix:0}
 async function traffic(points){
  const kind=Array.isArray(points)?'matrix':'routes'
  if(retry[kind]>Date.now())return null
  await refresh()
  if(!live&&ready)return null
  const r=await fetch(api+'traffic',{method:'POST',credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store',redirect:'error',
   headers:{'Content-Type':'application/json'},body:JSON.stringify(points),signal:AbortSignal.timeout(15500)})
  if(!r.ok){
   if(r.status===429)retry[kind]=Date.now()+60000
   else if(r.status===503&&(await r.json().catch(()=>null))?.error==='limit')retry[kind]=Date.now()+300000
   return null
  }
  const data=await r.json()
  return (data.source==='tomtom'||data.source==='arcgis'&&points?.allowArcGIS===true)&&Number.isFinite(data.checked)&&Math.abs(data.checked-Date.now())<300000?data:null
 }
 const disclosure=()=> 'Online routing sends a start rounded to 3 decimals and store coordinates for the routes being checked to Cloudflare for traffic checks. TomTom is the primary service. If it runs low on free requests or is unavailable, Pace can automatically use Esri ArcGIS for the leading routes. Live speeds vary by coverage. Pace counts requests without keeping your locations. If traffic checks fail, Pace sends the rounded start and stores to '+ext('https://routing.openstreetmap.de/about.html','FOSSGIS (OSRM)')+' for standard road times. These services may log requests and IP addresses. Your grocery list and budget stay here.'
 const consent=(on,backup=true)=>'<div class="rd-consent">'+check('autoRoads','yes','Automatically check weekly routes online',on)+'<small>'+disclosure()+' When on, Pace checks up to four leading trips for your weekly plan and reuses results in this tab for five minutes. Turn off in Route planner.'+(on&&!backup?' You enabled this before ArcGIS was available. Switch off and back on to include ArcGIS in automatic checks.':'')+'</small></div>'
 return {price,dollars,summary,line,refresh,traffic,locate,disclosure,consent,available:()=>live,matrixAvailable:()=>live&&retry.matrix<=Date.now()}
})()
