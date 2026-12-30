'use strict'
// Travel estimates are separate from the food budget. Distances are in miles,
// durations in seconds, and totals in integer cents. No automatic map requests.
const PaceDrive=(()=>{
 const defaults={fuel:3.5,mpg:28,hour:15,stop:10}
 const ranges={fuel:[0,30,.01],mpg:[1,300,.1],hour:[0,500,.01],stop:[0,180,1]}
 const settings=v=>Object.fromEntries(Object.entries(ranges).map(([k,[min,max,step]])=>{
  const n=v?.[k]
  return [k,Number.isFinite(n)&&n>=min&&n<=max?Number((Math.round(n/step)*step).toFixed(2)):defaults[k]]
 }))
 const point=xy=>Array.isArray(xy)&&xy.length===2&&xy.every(Number.isFinite)&&Math.abs(xy[0])<=90&&Math.abs(xy[1])<=180
 const distance=([a,b],[c,d])=>69.093*Math.hypot(a-c,(b-d)*Math.cos((a+c)*Math.PI/360))
 const key=xy=>xy.map(n=>n.toFixed(6)).join(',')
 const make=(m,t)=>({mi:m/1609.344,sec:t})
 const air=(a,b)=>{const mi=1.3*distance(a,b);return {mi,sec:mi*144}}
 const cap=10
 const routeCache=new Map(),snapCache=new Map(),fareCache=new Map(),costCache=new Map()
 function put(map,k,v,limit){
  if(map.size>=limit)map.delete(map.keys().next().value)
  map.set(k,v);return v
 }
 // Snap to an accessible local road, never a freeway. Pay for the short
 // connector at both ends. Refuse the graph near its edge or far from a road.
 function snap(xy){
  const [a,b]=xy
  if(typeof PACE_ROADS==='undefined'||a<39.077||a>39.261||b< -86.681||b> -86.383)return null
  const id=key(xy)
  if(snapCache.has(id))return snapCache.get(id)
  const rows=PACE_ROADS.rows,x=(a-39)*1e5,y=(b+87)*1e5
  let min=Infinity,index=-1
  for(let i=0;i<rows.length;i++){
   const row=rows[i]
   if(!row[2])continue
   const d=(row[0]-x)**2+.601*(row[1]-y)**2
   if(d<min){min=d;index=i}
  }
  const m=Math.sqrt(min)*1.112
  return put(snapCache,id,m>450?null:{index,m},80)
 }
 // Directed Dijkstra. Edges include length along curved streets, effective
 // speed by road class and one-way restrictions. Cache only this tab's matrix.
 function roads(snaps){
  const rows=PACE_ROADS.rows
  const n=rows.length,sec=new Float64Array(n),meters=new Float64Array(n)
  return snaps.map(src=>{
   sec.fill(Infinity);sec[src.index]=0;meters[src.index]=0
   const heap=[],pending=new Set(snaps.map(v=>v.index))
   function push(k,c){
    let j=heap.length
    while(j>0){
     const p=(j-1)>>1
     if(heap[p][1]<=c)break
     heap[j]=heap[p];j=p
    }
    heap[j]=[k,c]
   }
   push(src.index,0)
   while(heap.length&&pending.size){
    const [u,t]=heap[0],last=heap.pop()
    if(heap.length){
     let i=0
     while(2*i+1<heap.length){
      let j=2*i+1
      if(j+1<heap.length&&heap[j+1][1]<heap[j][1])j++
      if(heap[j][1]>=last[1])break
      heap[i]=heap[j];i=j
     }
     heap[i]=last
    }
    if(t!==sec[u])continue
    pending.delete(u)
    const row=rows[u]
    for(let j=3;j<row.length;j+=3){
     const v=row[j],next=t+row[j+2]
     if(next>=sec[v])continue
     meters[v]=meters[u]+row[j+1];sec[v]=next;push(v,next)
    }
   }
   return snaps.map(dst=>{
    if(src===dst)return make(0,0)
    const link=src.m+dst.m
    return make(meters[dst.index]+link,sec[dst.index]+link/4)
   })
  })
 }
 // A single explicit lookup may replace estimates with a directed OSRM
 // matrix. No food, price, identity, or exact GPS fields are transmitted.
 let online=null,nextCheck=0
 function checkMatrix(json,points){
  const ok=arr=>Array.isArray(arr)&&arr.length===points.length
  if(json?.code!=='Ok'||!ok(json.distances)||!ok(json.durations))return null
  const out=[]
  for(let i=0;i<points.length;i++){
   if(!ok(json.distances[i])||!ok(json.durations[i]))return null
   const row=[]
   for(let j=0;j<points.length;j++){
    const m=json.distances[i][j],t=json.durations[i][j]
    if(!Number.isFinite(m)||!Number.isFinite(t)||m<0||t<0||m>1500000||t>86400||
      (i!==j&&distance(points[i],points[j])>.35&&(m<1||t<=0)))return null
    row.push(make(m,t))
   }
   out.push(row)
  }
  return out
 }
 function network(points){
  const id=points.map(key).join('|')
  if(online&&online.id===id)return online
  if(routeCache.has(id))return routeCache.get(id)
  const snaps=points.map(snap)
  let matrix=snaps.every(Boolean)&&points.length<=16?roads(snaps):null
  if(matrix?.some(row=>row.some(e=>!Number.isFinite(e.sec))))matrix=null
  return put(routeCache,id,{id,points,source:matrix?'local':'rough',matrix:matrix||points.map(a=>points.map(b=>air(a,b)))},6)
 }
 async function lookup(net){
  if(net.points.length>13||net.points.length<2||Date.now()<nextCheck)throw Error('wait')
  nextCheck=Date.now()+12000
  const points=net.points.map(([a,b],i)=>[+a.toFixed(i?5:3),+b.toFixed(i?5:3)])
  const coords=points.map(([a,b])=>b+','+a).join(';')
  const res=await fetch('https://routing.openstreetmap.de/routed-car/table/v1/driving/'+coords+'?annotations=distance,duration',{
   credentials:'omit',referrerPolicy:'origin',redirect:'error',cache:'no-store',signal:AbortSignal.timeout(16000)
  })
  if(!res.ok)throw Error('service')
  const matrix=checkMatrix(await res.json(),points)
  if(!matrix)throw Error('coverage')
  return {id:net.id,points:net.points,source:'osrm',matrix}
 }
 function clear(){
  routeCache.clear();snapCache.clear();fareCache.clear();online=null
 }
 const value=(mi,sec,s)=>mi*s.fuel/s.mpg+sec*s.hour/3600
 function quote(mi,sec,count,s){
  const extra=Math.max(0,count-1)*s.stop,gas=Math.round(mi*s.fuel*100/s.mpg)
  const time=Math.round((sec/60+extra)*s.hour*100/60)
  return {mi,sec,extra,gas,time,cost:gas+time}
 }
 // One start point, each stop once and a return to the same point. Compare
 // every ordering for every subset using Held–Karp, including asymmetric roads.
 function loops(matrix,ids,s){
  const n=ids.length,N=1<<n,back=new Int16Array(N*n).fill(-1)
  const mi=new Float64Array(N*n),sec=new Float64Array(N*n),routes=Array(N)
  for(let mask=1;mask<N;mask++){
   let low=Infinity,end=-1,bestTime=Infinity,bestMiles=Infinity
   for(let j=0;j<n;j++){
    if(!(mask&(1<<j)))continue
    const i=mask*n+j,prev=mask^(1<<j),to=ids[j]
    let cost=Infinity
    if(!prev){mi[i]=matrix[0][to].mi;sec[i]=matrix[0][to].sec}
    for(let k=0;k<n&&prev;k++){
     if(!(prev&(1<<k)))continue
     const edge=matrix[ids[k]][to],p=prev*n+k,m=mi[p]+edge.mi,t=sec[p]+edge.sec
     const v=value(m,t,s)
     if(v<cost||v===cost&&(t<sec[i]||t===sec[i]&&m<mi[i])){
      cost=v;mi[i]=m;sec[i]=t;back[i]=k
     }
    }
    const home=matrix[to][0],m=mi[i]+home.mi,t=sec[i]+home.sec,v=value(m,t,s)
    if(v<low||v===low&&(t<bestTime||t===bestTime&&m<bestMiles)){
     low=v;end=j;bestTime=t;bestMiles=m
    }
   }
   const order=[]
   for(let rest=mask;rest;){
    order.push(ids[end])
    const prior=back[rest*n+end];rest^=1<<end;end=prior
   }
   order.reverse()
   routes[mask]={mask,order,...quote(bestMiles,bestTime,order.length,s)}
  }
  return routes
 }
 function itinerary(matrix,ids,s){
  if(ids.length<=cap)return loops(matrix,ids,s).at(-1)
  // Rare large lists use a nearest-next route, shown as a limited search.
  const todo=new Set(ids),order=[]
  let last=0,mi=0,sec=0
  while(todo.size){
   const val=i=>value(matrix[last][i].mi,matrix[last][i].sec,s)
   const i=[...todo].sort((a,b)=>val(a)-val(b)||matrix[last][a].sec-matrix[last][b].sec)[0]
   const leg=matrix[last][i]
   todo.delete(i);order.push(i);last=i;mi+=leg.mi;sec+=leg.sec
  }
  return {order,...quote(mi+matrix[last][0].mi,sec+matrix[last][0].sec,order.length,s)}
 }
 // Reuse the same whole-package solver as the grocery comparison. Collapse
 // identical prices per ingredient only. Different branches remain distinct
 // routing choices even when all of their shelf prices happen to match.
 function prices(shops,k,n,cover){
  const offers=shops.map(s=>s.byKey.get(k)||[])
  const sig=n+'|'+offers.map(a=>a.map(g=>g.cost+':'+g.yieldN).join(',')).join('|')
  if(costCache.has(sig))return costCache.get(sig)
  const ids=new Map(),types=[]
  const bits=offers.map(lines=>{
   if(!lines.length)return 0
   const id=lines.map(g=>g.cost+':'+g.yieldN).join(',')
   if(!ids.has(id)){ids.set(id,1<<types.length);types.push(lines)}
   return ids.get(id)
  })
  const totals=new Float64Array(1<<shops.length),codes=new Uint16Array(totals.length)
  const known=[Infinity]
  for(let mask=1;mask<totals.length;mask++){
   const bit=mask&-mask
   const code=codes[mask]=codes[mask^bit]|bits[31-Math.clz32(bit)]
   if(known[code]===undefined){
    const input=[]
    for(let j=0;j<types.length;j++)if(code&(1<<j))input.push(...types[j])
    known[code]=cover(n,input).reduce((v,g)=>v+g.subtotal,0)
   }
   totals[mask]=known[code]
  }
  return put(costCache,sig,totals,450)
 }
 const rank=(a,b)=>a.effective-b.effective||a.order.length-b.order.length||a.sec-b.sec||a.mi-b.mi||a.cash-b.cash
 const priced=(route,total)=>({...route,total,cash:total+route.gas,effective:total+route.cost})
 function optimize(needs,shops,cover,allocate,base,prefs,start,fixture){
  if(!base.complete||!point(start)||!shops.length||shops.some(s=>!point(s.r.xy)))return null
  const s=settings(prefs),ids=shops.map((_,i)=>i+1)
  const byId=new Map(shops.map((v,i)=>[v.r.id,i+1]))
  const net=fixture||network([start,...shops.map(v=>v.r.xy)])
  const {matrix}=net
  const planIds=base.groups.map(g=>byId.get(g.r.id))
  const limited=ids.length>cap
  const pick=limited?[...new Set([...planIds,...(base.single?[byId.get(base.single.r.id)]:[]),...ids])].slice(0,cap):ids
  const pool=pick.map(i=>shops[i-1])
  const routeKey=JSON.stringify([net.source,net.id,pick,s])
  const routes=!fixture&&fareCache.has(routeKey)?fareCache.get(routeKey):loops(matrix,pick,s)
  if(!fixture)put(fareCache,routeKey,routes,5)
  const totals=new Float64Array(routes.length)
  for(const [k,n] of needs){
   const costs=prices(pool,k,n,cover)
   for(let i=1;i<totals.length;i++)totals[i]+=costs[i]
  }
  const rows=[]
  let current
  const same=route=>route.order.length===planIds.length&&route.order.every(i=>planIds.includes(i))
  for(let i=1;i<routes.length;i++){
   if(!Number.isFinite(totals[i]))continue
   const r=priced(routes[i],totals[i])
   if(same(r))current=priced(r,base.total)
   // Ignore a stop that covers nothing cheaper, even if two prices tie.
   let redundant=false
   for(let bits=i;bits&&(i&(i-1));bits&=bits-1){
    if(totals[i^(bits&-bits)]===totals[i]){redundant=true;break}
   }
   if(!redundant)rows.push(r)
  }
  if(!current){current=priced(itinerary(matrix,planIds,s),base.total);rows.push(current)}
  // Compare every one-stop option, even beyond the multi-stop search limit.
  for(const i of ids)if(!pick.includes(i)){
   const candidate=allocate(needs,[shops[i-1]])
   if(!candidate.missing.length)rows.push(priced(itinerary(matrix,[i],s),candidate.total))
  }
  const arrange=(r,g)=>{
   const groups=r.order.map(i=>g.find(v=>v.r===shops[i-1].r))
   if(groups.some(v=>!v)||g.length!==groups.length)return null
   const stops=[0,...r.order,0],legs=stops.slice(1).map((end,i)=>matrix[stops[i]][end])
   return {...r,groups,legs,minutes:r.sec/60+r.extra}
  }
  const selected=arrange(current,base.groups),byCount=[]
  // A subset can contain an unused store. Never bill that trip, or present
  // an unneeded stop as a more expensive alternative.
  rows.sort(rank)
  for(const r of rows){
   const m=r.order.length
   if(byCount[m])continue
   const cand=allocate(needs,r.order.slice().sort((a,b)=>a-b).map(i=>shops[i-1]))
   if(cand.missing.length||cand.groups.length!==m||r.total!==cand.total)continue
   const planned=arrange(r,cand.groups)
   if(planned)byCount[m]=planned
  }
  if(!selected)return null
  if(!byCount[selected.order.length]||rank(selected,byCount[selected.order.length])<0)byCount[selected.order.length]=selected
  const ranked=byCount.filter(Boolean).sort(rank)
  const best=ranked[0],one=byCount[1]||null
  const multi=ranked.find(v=>v.order.length>1)
  const fewer=ranked.find(v=>v.order.length<best.order.length)
  return {net,s,limited,selected,best,one,multi,fewer,ranked}
 }
 const fmt=n=>'$'+(n/100).toFixed(2)
 const milesText=n=>(n>0&&n<.05?'<0.1':n.toFixed(1))+' mi'
 const mins=n=>n>0&&n<.5?'under 1 min':Math.round(n)+' min'
 const stops=r=>r.groups.length===1?'1 store':r.groups.length+' stores'
 const shopName=g=>textClean(displayBranch(g.r))
 const names=r=>r.groups.map(shopName).join(' → ')
 const method=d=>d.net.source==='local'?'Bloomington roads':d.net.source==='osrm'?'OSRM roads':'Rough distance estimate'
 const samePlan=(a,b)=>a.total===b.total&&a.order.join(',')===b.order.join(',')
 const change=(c,neutral='no change')=>c?fmt(Math.abs(c))+(c>0?' saved':' more'):neutral
 function verdict(d){
  const {one,best,multi}=d
  if(!one)return 'No complete one-store price'
  if(best.groups.length===1)return !multi?'One store covers the list':'Skip the extra stops'
  return 'Save '+fmt(one.effective-best.effective)+' after gas & time'
 }
 function insight(d){
  const {best,one,fewer,multi}=d
  if(!one)return 'Best priced route found. There’s no single-store quote for the full list, so savings are unknown.'
  if(best.order.length===1){
   if(!multi)return 'No lower-cost split was found for the entire list.'
   const delta=multi.effective-best.effective
   return 'The best split '+(delta?'costs '+fmt(delta)+' more':'breaks even')+' after gas and time.'
  }
  const diff=best.minutes-one.minutes
  let msg=change(one.cash-best.cash,'Same cash cost')+' after gas vs. one stop at '+names(one)+' · '+(Math.abs(diff)<.5?'similar time':mins(Math.abs(diff))+(diff>0?' extra':' less'))+'.'
  const more=d.ranked.find(v=>v.groups.length>best.groups.length)
  if(fewer&&fewer!==one)msg+=' Choosing '+stops(best)+' over '+stops(fewer)+' saves another '+fmt(fewer.effective-best.effective)+' after gas and time.'
  else if(more)msg+=' Going to '+stops(more)+' would '+(more.effective===best.effective?'break even':'cost '+fmt(more.effective-best.effective)+' more')+'.'
  return msg
 }
 function advice(d){
  if(!d)return ''
  const b=d.best
  return verdict(d)+'. '+names(b)+' → back. '+milesText(b.mi)+', '+mins(b.sec/60)+' driving'+(b.extra?' + '+b.extra+' min for extra stops':'')+'. '+fmt(b.total)+' groceries + '+fmt(b.gas)+' gas = '+fmt(b.cash)+' cash. '+insight(d)+' '+method(d)+' from your selected location. Assumes $'+d.s.fuel.toFixed(2)+'/gal, '+d.s.mpg+' mpg, $'+d.s.hour+'/hr and '+d.s.stop+' min per extra stop. No live traffic.'
 }
 function hint(d){
  if(!d)return ''
  const b=d.best
  return `<div class="dr-hint">${ic('clock',16)}<div><b>${verdict(d)}</b>
    <span>Best trip · ${stops(b)} · ${mins(b.sec/60)} driving · ${fmt(b.gas)} gas${d.net.source==='rough'?' · rough estimate':''}</span></div></div>`
 }
 function details(d,r){
  const {one,best,s}=d
  const alt=one&&(!samePlan(one,r)?one:best!==one?best:d.multi)
  const row=(label,f)=>'<tr><th scope="row">'+label+'</th><td>'+f(r)+'</td>'+(alt?'<td>'+f(alt)+'</td>':'')+'</tr>'
  const link=d.net.source==='osrm'?ext('https://routing.openstreetmap.de/about.html','OSRM · FOSSGIS')+' · ':''
  const credit=link+'© '+ext('https://www.openstreetmap.org/copyright','OpenStreetMap contributors')+' · '+ext('https://www.openstreetmap.org/fixthemap','Fix the map')
  return `<details class="dr-detail"><summary>Compare costs and time</summary>
   <table><thead><tr><th scope="col">Round trip</th><th scope="col">This trip</th>${alt?'<th scope="col">'+(alt===one?'Best single':stops(alt))+'</th>':''}</tr></thead>
   <tbody>${row('Groceries',v=>fmt(v.total))}${row('Distance',v=>milesText(v.mi))}${row('Gas',v=>fmt(v.gas))}${row('Cash total',v=>fmt(v.cash))}
   ${row('Driving',v=>mins(v.sec/60))}${row('Extra stops',v=>mins(v.extra))}${row('Value of time',v=>fmt(v.time))}${row('Including time',v=>fmt(v.effective))}</tbody></table>
   ${alt?'<p><b>Other route</b> · '+names(alt)+' · '+alt.groups.map(g=>textClean(g.r.addr)).join(' / ')+'</p>':''}
   ${one&&r.minutes>one.minutes+.5&&one.cash>r.cash?'<p>The time you add pays off below <b>'+fmt(Math.round((one.cash-r.cash)*60/(r.minutes-one.minutes)))+'/hour</b>.</p>':''}
   <p>Including time adds ${fmt(Math.round(s.hour*100))}/hour for the drive and ${s.stop} minutes of parking and checkout per extra store. Shared shopping time cancels out. Your weekly food budget excludes travel.</p>
   <p>Best trip compares groceries, fuel and time across ${d.net.points.length-1} priced locations. ${d.limited?'The search includes all single stores, a shortlist of ten for splits and the grocery plan. Larger routes use a nearest-stop estimate.':'Every store combination and stop order is considered.'} Traffic, closures, tolls and other trip costs can change the result.</p>
   <p>${d.net.source==='rough'?'Rough estimate using 1.3 × straight-line distance at 25 mph. It can miss barriers and actual road turns.':d.net.source==='local'?'Bloomington street snapshot · '+PACE_ROADS.day+'. Typical speeds are estimated by road type. Short links to roads are estimated. Turn restrictions may be missing.':'OSRM estimates use typical driving times for each direction. No live traffic.'}</p>
   ${d.net.source==='rough'?'':'<p>'+credit+'</p>'}</details>`
 }
 const dollars=n=>'$'+n.toFixed(2)
 function form(d,max){
  const s=d.s
  const edit=(k,label)=>field(k,label,s[k],...ranges[k])
  return `<details class="dr-detail dr-edit"><summary>Gas & time settings <small>${dollars(s.fuel)}/gal · ${s.mpg} mpg · $${s.hour}/hr · ${s.stop} min/stop</small></summary>
   <form id="drive-form" data-mode="${max}">
    <div class="dr-fields">${edit('fuel','Gas ($/US gal)')}${edit('mpg','Fuel economy (mpg)')}${edit('hour','Your time ($/hour)')}${edit('stop','Min per extra stop')}</div>
    <p>These are editable assumptions. Set your time to $0 to compare cash only. One stop is included in every trip.</p>
    ${submit('Recalculate best trip')}${btn('driveReset','Use example values','textbtn')}</form></details>`
 }
 function onlineOffer(d,max){
  if(d.net.source==='osrm')return '<p class="dr-small">Road check active in this tab. '+ext('https://routing.openstreetmap.de/about.html','OSRM · FOSSGIS')+' · '+ext('https://www.openstreetmap.org/fixthemap','Fix the map')+'</p>'
  if(d.net.points.length>13)return '<p class="dr-small">Reduce the radius to 12 priced stores or fewer to check road routes.</p>'
  return `<details class="dr-detail"><summary>Check roads online</summary><p>One optional request shares the start rounded to three decimals, store coordinates and your network address with ${ext('https://routing.openstreetmap.de/about.html','FOSSGIS (OSRM)')}. They log route requests. Your grocery list and budget stay here. Results apply only in this tab for these locations.</p>
   ${btn('driveLookup:'+max,'Share rounded start & check roads','btn subtle wide')}<p role="status"></p></details>`
 }
 function navigate(r,d,mode){
  const loc=d.net.points[0].map(n=>+n.toFixed(3)).join(',')
  const steps=[loc,...r.groups.map(g=>g.r.xy.join(',')),loc]
  const directions=[]
  for(let i=0;i<steps.length-1;i+=4){
   const v=steps.slice(i,i+5),to=v.at(-1)
   const url='https://www.google.com/maps/dir/?api=1&amp;travelmode=driving&amp;origin='+encodeURIComponent(v[0])+'&amp;destination='+encodeURIComponent(to)+(v.length>2?'&amp;waypoints='+encodeURIComponent(v.slice(1,-1).join('|')):'')
   directions.push(ext(url,'Google Maps'+(steps.length>5?' · part '+(i/4+1):'')))
  }
  const start=spot.gps?'Current location':textClean(spot.label)+' · area center'
  return `<details class="dr-detail dr-legs" ${mode?'open':''}><summary>Round trip · ${milesText(r.mi)} · ${mins(r.sec/60)} driving</summary>
    <ol><li><b>${start}</b><small>Start</small></li>
    ${r.legs.map((e,i)=>`<li><div><b>${r.groups[i]?shopName(r.groups[i]):'Back to start'}</b>${r.groups[i]?'<small>'+textClean(r.groups[i].r.addr)+'</small>':''}</div><small>${milesText(e.mi)}<br>${mins(e.sec/60)}</small></li>`).join('')}</ol>
    <div class="sp-maps">${directions.join(' ')}</div><p>Opens directions with the rounded start and stops. Verify the route and current traffic in Maps.</p></details>`
 }
 function card(a,mode,action=''){
  const d=a.drive
  if(!d)return ''
  const preferred=a.max===-1,r=preferred?d.best:d.selected,{one,best}=d
  const diff=one?one.effective-r.effective:null,match=samePlan(best,r)
  const headline=match?verdict(d):!one?'Compare travel costs':samePlan(r,one)?'Best single store':diff===0?'Breaks even after travel':diff>0?'Save '+fmt(diff)+' after gas & time':fmt(-diff)+' more after gas & time'
  const switcher=!match?btn('splitStores:-1','See best trip'+(r.effective>best.effective?' · '+fmt(r.effective-best.effective)+' less':''),'btn subtle wide'):''
  const extra=r.extra?' · '+r.extra+' min at extra stops':''
  return `<section class="dr-card" aria-label="Trip comparison">
   <div class="dr-top">
    <div class="sp-eyebrow">${ic('clock',16)}${match?'Best trip':'This trip'} · ${method(d)}</div>
    <h3>${headline}</h3>
    <p>${match?insight(d):'Best trip · '+names(best)+'. '+(best.groups.length>1?verdict(d)+'.':insight(d))}</p>
    <div class="dr-metrics"><span><b>${fmt(r.cash)}</b>with gas</span><span><b>${milesText(r.mi)}</b>round trip</span><span><b>${mins(r.sec/60)}</b>driving</span></div>
    <p class="dr-cash">${fmt(r.total)} groceries + ${fmt(r.gas)} gas${extra}.</p>
    <p class="dr-path">${ic('pin',16)}<b>${names(r)} → back</b></p>
    ${a.max!==0?'<div class="sp-total"><b>'+fmt(a.week)+(a.extraMissing?'+':'')+' weekly food</b><span>'+(a.extraMissing?'Unpriced extras':a.skipped?'Recipe groceries excluded':fmt(Math.abs(a.cap-a.week))+(a.week>a.cap?' over':' left'))+'</span></div>':''}
   </div>
   ${action?'<div class="dr-apply">'+action+'</div>':''}${switcher}${navigate(r,d,mode)}${details(d,r)}${form(d,a.max)}${onlineOffer(d,a.max)}
   ${d.net.source!=='rough'?'<div class="dr-credit">© '+ext('https://www.openstreetmap.org/copyright','OpenStreetMap contributors')+' · '+(d.net.source==='local'?'ODbL · '+PACE_ROADS.day:'OSRM · FOSSGIS')+'</div>':''}
  </section>`
 }
 function update(v){
  if(!PaceWeek.active())return
  p.drive=settings(v);persist();render();PaceStores.open(-1)
 }
 async function check(button,max){
  const status=button.nextElementSibling
  const a=PaceStores.priceList(PaceWeek.basket(),p,max)
  if(!a.drive||a.drive.net.source==='osrm'){PaceStores.open(max);return}
  if(Date.now()<nextCheck){status.textContent='Please wait a few seconds before checking again.';return}
  button.disabled=true;status.textContent='Checking driving distances for this round trip…'
  try{
   const net=await lookup(a.drive.net)
   if(!button.isConnected||!dialog.open)return
   if(net.id!==PaceStores.priceList(PaceWeek.basket(),p,max).drive?.net.id)throw Error('changed')
   online=net;render();PaceStores.open(-1)
  }catch{
   if(button.isConnected)status.textContent='Road check unavailable. Your previous estimate is still shown. Check the route in Maps.'
  }finally{button.disabled=false}
 }
 function asks(text){
  return /\b(?:gas(?:oline)?|fuel|mpg|miles per gallon|drive|driving|round[ -]?trip|road trip|route|detour|extra stops?|worth (?:it|the (?:trip|drive|time|stops?))|parking|travel (?:time|costs?)|time (?:is )?worth|best trip|cost of time|stops? worth|time value)\b/i.test(text)&&
   !/\b(?:gas station|workouts?|meal plan|calories|protein|swap|reps|exercise|skipping meals)\b/i.test(text)
 }
 function trial(text,prior){
  const s=settings(prior),msg=text.toLowerCase()
  const tests={
   mpg:[/(\d+(?:\.\d+)?)\s*(?:mpg|miles per gallon)\b/,/\bmpg(?: is| of)?\s*[:=]?\s*(\d+(?:\.\d+)?)/],
   fuel:[/\b(?:gas(?:oline)?|fuel)(?: price| costs?| at| is| of| per gallon| today| to| set to| for| and|[:=]){0,4}\s*\$?\s*(\d+(?:\.\d+)?)(?!\d|\.\d|\s*mpg)/,/\$?\s*(\d+(?:\.\d+)?)\s*(?:\/|a |per )\s*gal(?:lon)?\b/],
   hour:[/\$?\s*(\d+(?:\.\d+)?)\s*(?:\/|an |per )\s*(?:hr|hour)\b/,/\b(?:my )?time (?:at |is |worth |to |\s)*\$\s*(\d+(?:\.\d+)?)/],
   stop:[/\b(\d+)\s*(?:min|minute)s?\s*(?:at |per |each |for |an |every )+(?:extra |additional )?(?:stop|store)/]
  }
  for(const [k,patterns] of Object.entries(tests)){
   const m=patterns.map(re=>msg.match(re)).find(Boolean)
   if(m&&+m[1]>=ranges[k][0]&&+m[1]<=ranges[k][1])s[k]=+m[1]
  }
  if(/\b(?:cash only|ignore (?:my )?time)\b/.test(msg))s.hour=0
  return settings(s)
 }
 function trialButton(v,original){
  if(JSON.stringify(v)===JSON.stringify(settings(original)))return btn('splitStores:-1','See best trip','btn dark')
  return btn('driveTrial:'+Object.values(v).join(','),'Use these settings & see route','btn dark')
 }
 function submitSettings(f){
  const v=new FormData(f)
  update(Object.fromEntries(Object.keys(defaults).map(k=>[k,Number(v.get(k))])))
 }
 function applyTrial(x){
  const a=x.split(',').map(Number)
  update(Object.fromEntries(Object.keys(defaults).map((k,i)=>[k,a[i]])))
 }
 return {optimize,settings,card,hint,advice,verdict,asks,trial,trialButton,submitSettings,applyTrial,update,check,clear,loops,checkMatrix,network,rank}
})()
