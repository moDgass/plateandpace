'use strict'
// Travel estimates are separate from the food budget. Distances are in miles,
// durations in seconds, and totals in integer cents. Map requests require opt-in.
const PaceDrive=(()=>{
 const defaults={fuel:3.5,mpg:28,hour:15,stop:10}
 const ranges={fuel:[0,30,.001],mpg:[1,300,.1],hour:[0,500,.01],stop:[0,180,1]}
 const settings=v=>Object.fromEntries(Object.entries(ranges).map(([k,[min,max,step]])=>{
  const n=v?.[k]
  return [k,Number.isFinite(n)&&n>=min&&n<=max?Number((Math.round(n/step)*step).toFixed(3)):defaults[k]]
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
 // Online matrices are opt-in, scoped to this tab and discarded on location changes.
 const web=new Map(),attempts=new Map()
 let nextCheck=0,nextFull=0,epoch=0,job=null
 function checkMatrix(json,points){
  const ok=arr=>Array.isArray(arr)&&arr.length===points.length
  if(json?.code!=='Ok'||!ok(json.distances)||!ok(json.durations))return null
  const out=[]
  for(let i=0;i<points.length;i++){
   if(!ok(json.distances[i])||!ok(json.durations[i]))return null
   const row=[]
   for(let j=0;j<points.length;j++){
    const m=json.distances[i][j],t=json.durations[i][j],delay=json.delays?.[i]?.[j]
    if(!Number.isFinite(m)||!Number.isFinite(t)||m<0||t<0||m>1500000||t>86400||
      (i!==j&&distance(points[i],points[j])>.35&&(m<1||t<=0)))return null
    row.push({...make(m,t),delay:Number.isFinite(delay)&&delay>=0&&delay<=t?delay:null})
   }
   out.push(row)
  }
  return out
 }
 function network(points){
  const id=points.map(key).join('|')
  const fresh=web.get(id)
  if(fresh?.expires>Date.now())return fresh
  if(routeCache.has(id))return routeCache.get(id)
  const snaps=points.map(snap)
  let matrix=snaps.every(Boolean)&&points.length<=16?roads(snaps):null
  if(matrix?.some(row=>row.some(e=>!Number.isFinite(e.sec))))matrix=null
  return put(routeCache,id,{id,points,source:matrix?'local':'rough',matrix:matrix||points.map(a=>points.map(b=>air(a,b)))},6)
 }
 // Shortlist complete trips using local costs. Keep drive times tied to a
 // specific sequence, including the return. A 2nd leg may depart later than
 // the same leg on another trip, so never splice live legs into a matrix.
 const tours=new Map()
 const rounded=(p,i)=>p.map(n=>+n.toFixed(i?5:3))
 const isRouteSource=name=>name==='tomtom'||name==='arcgis'
 const activeTraffic=net=>isRouteSource(net.source)||net.source==='mixed'
 const fresh=id=>tours.get(id)?.expires>Date.now()?tours.get(id):null
 const tripPoints=(net,r)=>[0,...r.order].map((j,i)=>rounded(net.points[j],i))
 const pathId=points=>points.map(p=>p.join(',')).join('|')
 function reversed(r){
  return r?.order.length>1?{...r,order:r.order.slice().reverse(),groups:r.groups.slice().reverse()}:null
 }
 function quick(net,options,s){
  const trips=new Map()
  for(const r of options){
   if(!r||trips.size===4)continue
   const ps=tripPoints(net,r),id=pathId(ps)
   if(!trips.has(id))trips.set(id,{ps,r})
  }
  const targets=[...trips].map(([id,{ps}])=>({id,ps}))
  const basis={...net,targets}
  if(!targets.length||!targets.every(v=>fresh(v.id)))return {net:basis}
  const stamp=Math.min(...targets.map(v=>tours.get(v.id).checked))
  const sources=new Set(targets.map(v=>tours.get(v.id).source))
  const source=sources.size>1?'mixed':[...sources][0]
  const scored=[...trips].map(([id,{r}])=>{
   const {legs,source:provider}=tours.get(id)
   const mi=legs.reduce((a,b)=>a+b.mi,0),sec=legs.reduce((a,b)=>a+b.sec,0)
   const trip={...r,...quote(mi,sec,r.order.length,s),legs,provider}
   trip.minutes=sec/60+trip.extra
   return Number.isFinite(r.total)?priced(trip,r.total):trip
  })
  return {net:{...basis,source,kind:'routes',checked:stamp,expires:stamp+300000,finalists:trips.size},scored}
 }
 function readLegs(path,rows){
  if(!Array.isArray(rows)||rows.length!==path.length)return null
  const legs=[]
  for(const [i,row] of rows.entries()){
   if(!Array.isArray(row)||row.length!==3)return null
   const [m,sec,delay]=row
   if(!Number.isFinite(m)||!Number.isFinite(sec)||m<0||m>1500000||sec<0||sec>86400||
    (distance(path[i],path[(i+1)%path.length])>.35&&(m<1||sec<=0)))return null
   legs.push({...make(m,sec),delay:Number.isFinite(delay)&&delay>=0&&delay<=sec?delay:null})
  }
  return legs
 }
 function saveTours(result,targets){
  if(result?.code!=='Ok'||!isRouteSource(result.source)||result.kind!=='routes'||!Number.isFinite(result.checked)||
     Date.now()-result.checked>=300000||result.checked>Date.now()+30000||
     !Array.isArray(result.tours)||result.tours.length!==targets.length)return false
  const parts=targets.map(({ps},i)=>readLegs(ps,result.tours[i]))
  if(parts.some(x=>!x))return false
  const checked=Math.min(result.checked,Date.now())
  for(const [i,{id}] of targets.entries())put(tours,id,{legs:parts[i],source:result.source,checked,expires:checked+300000},64)
  return true
 }
 async function lookup(net,generation,full,allowArcGIS){
  const points=net.points.map(rounded)
  const need=(net.targets||[]).filter(t=>!fresh(t.id))
  if(!full&&!need.length)return net
  const result=await PaceRoads.traffic(full?points:{tours:need.map(t=>t.ps),...(allowArcGIS?{allowArcGIS:true}:{})}).catch(()=>null)
  if(generation!==epoch)throw Error('changed')
  if(full){
   const traffic=result?.source==='tomtom'?checkMatrix(result,points):null
   if(traffic)return {id:net.id,points:net.points,source:'tomtom',kind:'matrix',matrix:traffic,checked:result.checked,expires:result.checked+300000}
   // A failed optional upgrade must not replace a fresh shortlist.
   if(net.kind==='routes'&&net.expires>Date.now())throw Error('unavailable')
   if(need.length)return lookup(net,generation,false,allowArcGIS)
  }else if(saveTours(result,need)){
   // Never cache the incomplete local matrix as a live one. Only the
   // individually priced, complete trips become eligible for a live label.
   if(web.get(net.id)?.source==='osrm')web.delete(net.id)
   return {id:net.id,kind:'routes'}
  }
  const coords=points.map(([a,b])=>b+','+a).join(';')
  const res=await fetch('https://routing.openstreetmap.de/routed-car/table/v1/driving/'+coords+'?annotations=distance,duration',{
   credentials:'omit',referrerPolicy:'origin',redirect:'error',cache:'no-store',signal:AbortSignal.timeout(16000)
  })
  if(!res.ok)throw Error('service')
  const matrix=checkMatrix(await res.json(),points)
  if(!matrix)throw Error('coverage')
  return {id:net.id,points:net.points,source:'osrm',matrix,checked:Date.now(),expires:Date.now()+(PaceRoads.available()?300000:3600000)}
 }
 async function request(net,full=false,allowArcGIS=true){
  if(net.expires>Date.now()&&(!full||net.kind==='matrix'))return net
  const jobId=full?'matrix:'+net.id:'routes:'+JSON.stringify(net.targets?.map(v=>v.id).sort())
  if(job?.id===jobId)return job.promise
  if(!full&&!net.targets?.length)throw Error('no trips')
  if(net.points.length>13||net.points.length<2||job||Date.now()<(full&&net.kind==='routes'?nextFull:nextCheck))throw Error('wait')
  nextCheck=Date.now()+12000
  if(full)nextFull=nextCheck
  put(attempts,net.id,Date.now()+60000,12)
  const generation=epoch
  const pending=lookup(net,generation,full,allowArcGIS).then(v=>{
   if(generation!==epoch)throw Error('changed')
   fareCache.clear()
   if(v.kind==='routes'){attempts.delete(net.id);return v}
   return put(web,v.id,v,5)
  }).finally(()=>{if(job?.promise===pending)job=null})
  job={id:jobId,promise:pending}
  return pending
 }
 function clear(){
  epoch++;routeCache.clear();snapCache.clear();fareCache.clear()
  attempts.clear();web.clear();tours.clear();job=null;PaceRoute.reset()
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
  const fuel=PaceRoads.price(prefs,start),s={...settings(prefs),fuel:fuel.value},ids=shops.map((_,i)=>i+1)
  const byId=new Map(shops.map((v,i)=>[v.r.id,i+1]))
  let net=fixture||network([start,...shops.map(v=>v.r.xy)])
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
  let selected=arrange(current,base.groups),byCount=[]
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
  let ranked=byCount.filter(Boolean).sort(rank)
  // Keep a comparable one-stop baseline plus the strongest split, an
  // alternative store count and a competitive order for the same stops.
  if(!fixture&&net.source!=='tomtom'&&net.points.length<=13){
   const split=ranked.find(r=>r.order.length>1)
   const wish=[ranked[0],byCount[1],split,byCount[2]]
   if(base.max===0||base.max===-1)wish.push(selected)
   else wish.push(ranked.find(r=>r.order.length<=base.max)||selected)
   // Prefer a competitive alternative branch over retracing the same
   // roads. Use a reversed trip if no different branch is close on cost.
   if(split){
    const alt=rows.find(r=>r.order.length===split.order.length&&r.effective<=split.effective+100&&r.order.some(id=>!split.order.includes(id)))
    if(alt){
     const cand=allocate(needs,alt.order.slice().sort((a,b)=>a-b).map(i=>shops[i-1]))
     if(!cand.missing.length&&cand.total===alt.total)wish.push(arrange(alt,cand.groups))
    }
   }
   wish.push(reversed(split),...ranked)
   // One-store-only baskets still deserve a second complete quote.
   if(!split){
    for(const r of rows.filter(r=>r.order.length===1).slice(1,4)){
     const cand=allocate(needs,[shops[r.order[0]-1]])
     if(!cand.missing.length)wish.push(arrange(r,cand.groups))
    }
   }
   const check=quick(net,wish,s)
   net=check.net
   if(check.scored){
    const pricedTrips=check.scored.sort(rank)
    const chosen=pricedTrips.find(r=>r.order.length===selected.order.length&&r.order.every(i=>selected.order.includes(i)))
    selected=chosen||pricedTrips[0]
    ranked=pricedTrips.filter((r,i,rows)=>rows.findIndex(x=>x.order.length===r.order.length)===i)
   }
  }
  const best=ranked[0],one=ranked.find(r=>r.order.length===1)||null
  const multi=ranked.find(v=>v.order.length>1)
  const fewer=ranked.find(v=>v.order.length<best.order.length)
  return {net,s,fuel,limited,selected,best,one,multi,fewer,ranked}
 }
 const fmt=n=>'$'+(n/100).toFixed(2)
 const milesText=n=>(n>0&&n<.05?'<0.1':n.toFixed(1))+' mi'
 const mins=n=>n>0&&n<.5?'under 1 min':Math.round(n)+' min'
 const stops=r=>r.groups.length===1?'1 store':r.groups.length+' stores'
 const shopName=g=>textClean(displayBranch(g.r))
 const names=r=>r.groups.map(shopName).join(' → ')
 const method=d=>d.net.source==='arcgis'?'ArcGIS roads':d.net.source==='mixed'?'TomTom & ArcGIS roads':d.net.source==='tomtom'?'TomTom roads':d.net.source==='local'?'Bloomington roads':d.net.source==='osrm'?'OSRM roads':'Rough distance estimate'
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
  return verdict(d)+'. '+names(b)+' → back. '+milesText(b.mi)+', '+mins(b.sec/60)+' driving'+(b.extra?' + '+b.extra+' min for extra stops':'')+'. '+fmt(b.total)+' groceries + '+fmt(b.gas)+' gas = '+fmt(b.cash)+' cash. '+insight(d)+' '+method(d)+' from your selected location. '+timing(d,b)+'. '+PaceRoads.summary(d.fuel)+', '+d.s.mpg+' mpg, $'+d.s.hour+'/hr and '+d.s.stop+' min per extra stop.'
 }
 function hint(d){
  if(!d)return ''
  const b=d.best
  if(activeTraffic(d.net))PaceRoute.watch(d)
  return `<div class="dr-hint">${ic('clock',16)}<div><b>${verdict(d)}</b>
    <span>Best trip · ${stops(b)} · ${mins(b.sec/60)} driving · ${fmt(b.gas)} gas · ${d.net.source==='tomtom'?'live traffic':activeTraffic(d.net)?'live traffic where available · Powered by Esri':d.net.source==='rough'?'rough estimate':'standard times'}</span></div></div>`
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
   <p>Best trip compares groceries, fuel and time across ${d.net.points.length-1} priced locations. ${d.limited?'The search includes all single stores, a shortlist of ten for splits and the grocery plan. Larger routes use a nearest-stop estimate.':'Every store combination and stop order is considered.'} ${d.net.kind==='routes'?'Pace ranks the initial options on this device and checks traffic for the leading routes. A different route may be faster. ':''}Traffic, closures and tolls can change the result.</p>
   <p>${d.net.source==='rough'?'Rough estimate using 1.3 × straight-line distance at 25 mph. It can miss barriers and actual road turns.':d.net.source==='local'?'Bloomington street snapshot · '+PACE_ROADS.day+'. Typical speeds are estimated by road type. Short links to roads are estimated. Turn restrictions may be missing.':d.net.source==='tomtom'?'TomTom travel times already include traffic. Conditions can change between stops.':activeTraffic(d.net)?'ArcGIS is the backup for TomTom. It uses live speeds where available and typical speeds elsewhere. A separate delay figure is unavailable.':'OSRM estimates use typical driving times for each direction. No live traffic.'}</p>
   ${(d.net.source==='rough'||activeTraffic(d.net))?'':'<p>'+credit+'</p>'}</details>`
 }
 function timing(d,r){
  if(activeTraffic(d.net)){
   if(d.net.expires<=Date.now())return 'Traffic check expired · refresh to update'
   const delay=r.legs.every(e=>e.delay!==null)?r.legs.reduce((a,b)=>a+b.delay,0):null
   const clock=new Date(d.net.checked).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'})
   if(r.provider==='arcgis')return 'ArcGIS at '+clock+' · '+d.net.finalists+(d.net.finalists===1?' route checked':' routes checked')+' · live traffic where available · Powered by Esri'
   return 'Live traffic at '+clock+(d.net.kind==='routes'?' · '+d.net.finalists+(d.net.finalists===1?' route checked':' routes checked'):' · all pairs')+(delay==null?' · delays included':delay?' · includes '+mins(delay/60)+' of delay':' · no delay reported')
  }
  return (d.net.source==='rough'?'Rough estimate':'Standard road times')+' · '+(PaceRoads.available()?'live traffic unavailable for this estimate':'no live traffic')
 }
 const credits=d=>{
  if(!activeTraffic(d.net))return d.net.source==='rough'?'':'<div class="dr-credit">© '+ext('https://www.openstreetmap.org/copyright','OpenStreetMap contributors')+' · '+(d.net.source==='local'?'ODbL · '+PACE_ROADS.day:ext('https://routing.openstreetmap.de/about.html','OSRM · FOSSGIS')+' · '+ext('https://www.openstreetmap.org/fixthemap','Fix the map'))+'</div>'
  const credit=[]
  if(d.net.source!=='arcgis')credit.push('© '+ext('https://www.tomtom.com/','TomTom'))
  if(d.net.source!=='tomtom')credit.push(ext('https://www.esri.com/','Powered by Esri'))
  return '<div class="dr-credit">'+credit.join(' · ')+' · departure now</div>'
 }
 function form(d,max){
  const s=d.s
  const edit=(k,label)=>field(k,label,s[k],...ranges[k])
  return `<details class="dr-detail dr-edit"><summary>Gas & time settings <small>${PaceRoads.dollars(s.fuel)}/gal · ${s.mpg} mpg · $${s.hour}/hr · ${s.stop} min/stop</small></summary>
   <form id="drive-form" data-mode="${max}">
    ${check('autoFuel','yes','Use the weekly price for my area',d.fuel.auto)}
    <div class="dr-fields">${edit('fuel','Gas ($/US gal)')}${edit('mpg','Fuel economy (mpg)')}${edit('hour','Your time ($/hour)')}${edit('stop','Min per extra stop')}</div>
    <p>Type your pump price to override the automatic price. Set time to $0 to compare cash only. One stop is included in every trip.</p>
    ${submit(max==='pick'?'Recalculate trip':'Recalculate best trip')}${btn('driveReset','Restore automatic gas & defaults','textbtn')}</form></details>`
 }
 function onlineOffer(d,max){
  if(d.net.points.length>13)return '<p class="dr-small">Reduce the radius to 12 priced stores or fewer to check road routes.</p>'
  const active=!!d.net.checked,all=d.net.kind==='matrix',n=d.net.points.length
  const caption=active?'Road check details':'Check roads online'
  const intro=active?(all?'Live traffic covers every store pair for five minutes.':activeTraffic(d.net)?'Pace checks up to four leading trips after ranking routes on your device. Identical trips reuse live times for five minutes in this tab.':'Standard road times are shown while live traffic is unavailable.'):'Pace ranks trips locally, then checks live traffic for up to four leading routes. This keeps comparisons within the free allowance.'
  return `<details class="dr-detail"><summary>${caption}</summary><p>${intro}</p><p>${PaceRoads.disclosure()}</p>
   ${btn('driveLookup:'+max,active?'Check latest available times':'Share rounded start & check roads','btn subtle wide')}<p role="status"></p>
   ${!all&&PaceRoads.matrixAvailable()?'<details class="rd-all"><summary>Check every store pair</summary><p>Get live times between all '+(n-1)+' priced stores and your start. Uses '+(n*Math.min(n,5))+' transactions from a separate free monthly allowance, only when you ask. When that allowance runs low, Pace keeps the leading trips.</p>'+btn('driveMatrix:'+max,'Check all pairs once','btn subtle wide')+'<p role="status"></p></details>':''}
   ${PaceRoads.consent(p.autoRoads===true,p.allowTrafficBackup===true)}</details>`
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
  PaceRoute.watch(d)
  return `<section class="dr-card" aria-label="Trip comparison">
   <div class="dr-top">
    <div class="sp-eyebrow">${ic('clock',16)}${match?'Best trip':'This trip'} · ${method(d)}</div>
    <h3>${headline}</h3>
    <p>${match?insight(d):'Best trip · '+names(best)+'. '+(best.groups.length>1?verdict(d)+'.':insight(d))}</p>
    <div class="dr-metrics"><span><b>${fmt(r.cash)}</b>with gas</span><span><b>${milesText(r.mi)}</b>round trip</span><span><b>${mins(r.sec/60)}</b>driving</span></div>
    <p class="dr-cash">${fmt(r.total)} groceries + ${fmt(r.gas)} gas${extra}.</p>
    <p class="rd-time">${timing(d,r)}</p>${PaceRoads.line(d.fuel)}
    <p class="dr-path">${ic('pin',16)}<b>${names(r)} → back</b></p>
    ${a.max!==0?'<div class="sp-total"><b>'+fmt(a.week)+(a.extraMissing?'+':'')+' weekly food</b><span>'+(a.extraMissing?'Unpriced extras':a.skipped?'Recipe groceries excluded':fmt(Math.abs(a.cap-a.week))+(a.week>a.cap?' over':' left'))+'</span></div>':''}
   </div>
   ${action?'<div class="dr-apply">'+action+'</div>':''}${switcher}${navigate(r,d,mode)}${details(d,r)}${form(d,a.max)}${onlineOffer(d,a.max)}
   ${btn('roadPick','Choose stores myself','textbtn')}${credits(d)}
  </section>`
 }
 function update(v,pick=false){
  if(!pick&&!PaceWeek.active())return
  p.drive={...settings(v),autoFuel:!v||v.autoFuel===true}
  persist();render()
  if(pick)PaceRoute.show()
  else PaceStores.open(-1)
 }
 async function checkRoads(button,max,full=false){
  const status=button.nextElementSibling
  const a=PaceStores.priceList(PaceWeek.basket(),p,max)
  if(!a.drive){PaceStores.open(max);return}
  button.disabled=true;status.textContent=full?'Checking travel times for every store pair…':'Checking traffic for the leading routes…'
  try{
   const net=await request(a.drive.net,full)
   if(!button.isConnected||!dialog.open)return
   if(net.id!==PaceStores.priceList(PaceWeek.basket(),p,max).drive?.net.id)throw Error('changed')
   render();PaceStores.open(-1)
  }catch(e){
   if(button.isConnected)status.textContent=e.message==='wait'?'Please wait a few seconds before checking again.':full?'All-pairs traffic is unavailable. Your previous comparison is still shown.':'Road check unavailable. Your previous estimate is still shown. Check the route in Maps.'
  }finally{button.disabled=false}
 }
 // One lookup per fresh comparison, only on a visible weekly plan. Never poll,
 // initiate a request for a draft, or change a checklist while someone shops.
 let queued=false
 function schedule(){
  if(queued||!spot||!PaceWeek.active()||p.autoRoads!==true||document.hidden)return
  queued=true
  queueMicrotask(async()=>{
   queued=false
   if(!spot||!PaceWeek.active()||p.autoRoads!==true||job||Date.now()<nextCheck||document.hidden)return
   if(dialog.open&&!dialog.querySelector('.sp-dialog .dr-modes'))return
   if(!dialog.open&&!document.querySelector('.dr-hint,.dr-preview'))return
   const a=PaceStores.priceList(PaceWeek.basket(),p,-1),net=a.drive?.net
   if(!net||net.checked||net.points.length>13||attempts.get(net.id)>Date.now())return
   const wrap=dialog.querySelector('.sp-dialog'),oldSpot=spot
   try{
    await request(net,false,p.allowTrafficBackup===true)
    if(p.autoRoads!==true||!PaceWeek.active()||oldSpot!==spot)return
    render()
    if(wrap?.isConnected&&dialog.open&&!wrap.querySelector('details[open]')&&dialog.scrollTop<20){
     PaceStores.open(Number(wrap.querySelector('#drive-form')?.dataset.mode))
    }else if(dialog.open&&dialog.querySelector('.sp-dialog .dr-modes')){
     toast('Road times updated. Reopen Best trip to see the latest route.')
    }
   }catch{
    if(wrap?.isConnected)toast('Road check unavailable. Using the previous estimate.')
   }
  })
 }
 async function chatRoute(){
  await PaceRoads.refresh()
  if(!PaceWeek.active()||!spot||p.autoRoads!==true||document.hidden)return
  const net=PaceStores.priceList(PaceWeek.basket(),p,-1).drive?.net
  if(!net||net.checked||net.points.length>13||(!job&&attempts.get(net.id)>Date.now()))return
  try{await request(net,false,p.allowTrafficBackup===true)}catch{}
 }
 function asks(text){
  return /\b(?:traffic|congestion|gas(?:oline)?|fuel|mpg|miles per gallon|drive|driving|round[ -]?trip|road trip|route|detour|extra stops?|worth (?:it|the (?:trip|drive|time|stops?))|parking|travel (?:time|costs?)|time (?:is )?worth|best trip|cost of time|stops? worth|time value)\b/i.test(text)&&
   !/\b(?:gas station|workouts?|meal plan|calories|protein|swap|reps|exercise|skipping meals)\b/i.test(text)
 }
 function trial(text,prior){
  const s=settings(prior),msg=text.toLowerCase()
  let autoFuel=prior?.autoFuel===true||!Number.isFinite(prior?.fuel)
  const tests={
   mpg:[/(\d+(?:\.\d+)?)\s*(?:mpg|miles per gallon)\b/,/\bmpg(?: is| of)?\s*[:=]?\s*(\d+(?:\.\d+)?)/],
   fuel:[/\b(?:gas(?:oline)?|fuel)(?: price| costs?| at| is| of| per gallon| today| to| set to| for| and|[:=]){0,4}\s*\$?\s*(\d+(?:\.\d+)?)(?!\d|\.\d|\s*mpg)/,/\$?\s*(\d+(?:\.\d+)?)\s*(?:\/|a |per )\s*gal(?:lon)?\b/],
   hour:[/\$?\s*(\d+(?:\.\d+)?)\s*(?:\/|an |per )\s*(?:hr|hour)\b/,/\b(?:my )?time (?:at |is |worth |to |\s)*\$\s*(\d+(?:\.\d+)?)/],
   stop:[/\b(\d+)\s*(?:min|minute)s?\s*(?:at |per |each |for |an |every )+(?:extra |additional )?(?:stop|store)/]
  }
  for(const [k,patterns] of Object.entries(tests)){
   const m=patterns.map(re=>msg.match(re)).find(Boolean)
   if(m&&+m[1]>=ranges[k][0]&&+m[1]<=ranges[k][1]){s[k]=+m[1];if(k==='fuel')autoFuel=false}
  }
  if(/\b(?:cash only|ignore (?:my )?time)\b/.test(msg))s.hour=0
  if(/\b(?:auto(?:matic)?|local|area|weekly) (?:gas|fuel)\b/.test(msg))autoFuel=true
  return {...settings(s),autoFuel}
 }
 function trialButton(v,original){
  if(JSON.stringify(v)===JSON.stringify(trial('',original)))return btn('splitStores:-1','See best trip','btn dark')
  return btn('driveTrial:'+[...Object.keys(defaults).map(k=>v[k]),Number(v.autoFuel)].join(','),'Use these settings & see route','btn dark')
 }
 function submitSettings(f){
  const v=new FormData(f)
  update({...Object.fromEntries(Object.keys(defaults).map(k=>[k,Number(v.get(k))])),autoFuel:v.has('autoFuel')},f.dataset.mode==='pick')
 }
 function applyTrial(x){
  const a=x.split(',').map(Number)
  update({...Object.fromEntries(Object.keys(defaults).map((k,i)=>[k,a[i]])),autoFuel:!!a[4]})
 }
 return {request,quick,activeTraffic,quote,schedule,chatRoute,form,timing,method,navigate,credits,milesText,mins,fmt,shopName,optimize,settings,card,hint,advice,verdict,asks,trial,trialButton,submitSettings,applyTrial,update,check:checkRoads,clear,loops,checkMatrix,network,rank}
})()

// Any nearby grocery outlet can be a stop. Complete local prices are needed
// for the basket optimizer, but never for comparing two driving orders.
const PaceRoute=(()=>{
 let chosen=[],radius=15,term='',seq=0
 const D=PaceDrive
 function reset(){chosen=[];term='';radius=15;seq++}
 const unique=()=>{
  const seen=new Set()
  return places.filter(r=>{
   if(r.type!=='Groceries'||/fuel center|gas station/i.test(r.name)||r.d>50)return false
   const xy=r.xy.map(n=>n.toFixed(4)).join(',')
   if(seen.has(xy))return false
   seen.add(xy);return true
  })
 }
 function start(){
  modal('Route planner',`<section id="rd-start"><div class="rd-welcome">${ic('pin',23)}<h3>Where are you starting?</h3><p>Pick a US city or ZIP to see local fuel costs and plan a round trip to your grocery stores.</p></div>
   <label for="rd-town">City and state or ZIP code</label><input type="search" id="rd-town" maxlength="65" placeholder="City, state or ZIP" autocomplete="off">
   <div id="rd-matches" aria-live="polite"></div><p class="fine">${spot?'Changing your location updates your meal plan and clears local prices. ':''}A city or ZIP uses the area center. For a closer starting point, use your current location.</p>
   ${btn('rdGPS',ic('pin',16)+'Use current location','btn subtle wide')}<p role="status" id="gpsmsg"></p></section>`)
  $('#rd-town').oninput=e=>{
   const out=$('#rd-matches')
   searchLocation(e.target.value,out)
   for(const b of out.querySelectorAll('button'))b.dataset.do=b.dataset.do.replace('city:','rdCity:')
  }
 }
 function pickCity(i){if(matches[i]){setArea(-1,matches[i]);show()}}
 function renderList(){
  const q=normalize(term),rows=unique().filter(r=>r.d<=radius&&(!q||normalize(r.name+' '+r.addr).includes(q)))
  $('#rd-list').innerHTML=rows.slice(0,100).map(r=>`<label><input type="checkbox" value="${r.id}" ${chosen.includes(r)?'checked':''}>
    <span><b>${textClean(r.name)}</b><small>${textClean(r.addr)}</small></span><small>${D.milesText(r.d)}</small></label>`).join('')||
   '<p class="fine">No matching stores. Widen your search or choose another area.</p>'
  $('#rd-count').textContent=rows.length>100?'Closest 100 matches · narrow your search':rows.length+' nearby · straight-line miles'
  updateChoices()
 }
 function updateChoices(){
  $('#rd-picked').innerHTML=chosen.map((r,i)=>btn('rdRemove:'+i,textClean(displayBranch(r))+' ×','rd-chip')).join('')
  $('#rd-plan').disabled=!chosen.length
  $('#rd-plan').textContent=chosen.length?'Check roads for '+chosen.length+(chosen.length===1?' store':' stores'):'Choose up to 10 stores'
  for(const v of $('#rd-list').querySelectorAll('input')){
   v.checked=chosen.includes(places[+v.value])
   v.disabled=!v.checked&&chosen.length>=10
  }
 }
 function remove(i){
  chosen.splice(i,1);seq++;$('#rd-result').innerHTML='';$('#rd-status').textContent='';updateChoices()
 }
 function data(){
  const fuel=PaceRoads.price(p.drive,spot.xy)
  const s={...D.settings(p.drive),fuel:fuel.value}
  let net=D.network([spot.xy,...chosen.map(r=>r.xy)])
  if(!chosen.length)return {s,net,fuel}
  const ids=chosen.map((_,i)=>i+1),t=D.loops(net.matrix,ids,s).at(-1)
  const arrange=order=>{
   const all=[0,...order,0]
   const legs=all.slice(1).map((j,i)=>net.matrix[all[i]][j])
   const groups=order.map(i=>({r:chosen[i-1]}))
   return {order,groups,legs,...D.quote(legs.reduce((a,b)=>a+b.mi,0),legs.reduce((a,b)=>a+b.sec,0),order.length,s)}
  }
  let r=arrange(t.order),before=arrange(ids)
  if(net.source!=='tomtom'){
   const alt=t.order.slice()
   if(alt.length>2)[alt[0],alt[1]]=[alt[1],alt[0]]
   const check=D.quick(net,[before,r,arrange(t.order.slice().reverse()),arrange(alt),arrange(alt.slice().reverse())],s)
   net=check.net
   if(check.scored){
    before=check.scored[0]
    r=check.scored.sort((a,b)=>a.cost-b.cost||a.sec-b.sec||a.mi-b.mi)[0]
   }
  }
  return {s,net,fuel,r,saved:Math.max(0,before.cost-r.cost)}
 }
 function result(d){
  const {r,s}=d
  if(!r)return ''
  return `<section class="dr-card" aria-label="Route result"><div class="dr-top">
   <div class="sp-eyebrow">${ic('clock',16)} ${D.method(d)}</div>
   <h3>${d.saved>0?D.fmt(d.saved)+' saved vs. selection order':'Your round trip'}</h3>
   <p class="dr-path">${ic('pin',16)}<b>${r.groups.map(D.shopName).join(' → ')} → back</b></p>
   <div class="dr-metrics"><span><b>${D.fmt(r.gas)}</b>gas</span><span><b>${D.milesText(r.mi)}</b>round trip</span><span><b>${D.mins(r.sec/60)}</b>driving</span></div>
   <p class="rd-time">${D.timing(d,r)}</p>
   <p>${D.fmt(r.cost)} including time at $${s.hour}/hr${r.extra?' and '+r.extra+' min for extra stops':''}. ${chosen.length>1?(d.net.kind==='routes'?'Pace checked travel times for up to four stop orders, including your original selection. ':'Stop orders ranked on this device. '):''}Groceries excluded.</p>
   </div>${D.navigate(r,d,true)}${D.credits(d)}</section>`
 }
 async function planTrip(){
  if(!chosen.length)return
  const ticket=++seq,status=$('#rd-status'),button=$('#rd-plan'),out=$('#rd-result')
  status.textContent='Checking current road times…';button.disabled=true
  const {net}=data()
  let note=''
  try{
   if(!net.checked)await D.request(net)
  }catch(e){note=e.message==='wait'?'Wait a few seconds to check again. ':'Online roads unavailable. Check directions in Maps. '}
  if(ticket!==seq||!status.isConnected)return
  const d=data()
  status.textContent=note
  out.innerHTML=result(d);watch(d)
  $('#rd-fuel').innerHTML=PaceRoads.line(d.fuel)
  button.disabled=false;out.focus({preventScroll:true});out.scrollIntoView({block:'start'})
  render()
 }
 let expiration=0,timer
 function expire(){
  if(!expiration||Date.now()<expiration)return
  expiration=0
  for(const el of dialog.querySelectorAll('.rd-time'))el.textContent='Traffic check expired · refresh for current driving times.'
  for(const hint of document.querySelectorAll('.dr-hint span'))hint.textContent=hint.textContent.replace('live traffic','traffic expired · reopen Best trip')
 }
 function watch(d){
  clearTimeout(timer)
  expiration=D.activeTraffic(d.net)?d.net.expires:0
  if(expiration)timer=setTimeout(expire,Math.max(0,expiration-Date.now())+100)
 }
 function show(){
  if(!spot){start();return}
  chosen=chosen.filter(r=>places[r.id]===r)
  const d=data(),ticket=++seq
  const valid=d.net.checked||d.net.source==='local'
  modal('Route planner',`<div id="rd-pick"><div class="rd-head"><div><small>Round trip from</small><b>${spot.gps?'Current location':textClean(spot.label)}</b></div>${btn('rdStart','Change','textbtn')}</div>
   <div id="rd-fuel">${PaceRoads.line(d.fuel)}</div>${D.form(d,'pick')}
   <h3>Choose your stops</h3>
   <div class="rd-filter"><label>Find a store<input id="rd-search" type="search" maxlength="60" value="${clean(term)}" placeholder="Name or street"></label>${select('rdRadius','Within',[3,5,10,15,25,50].map(n=>[n,n+' mi']),radius)}</div>
   <div id="rd-count" class="fine"></div><div id="rd-list" role="group" aria-label="Nearby grocery stores"></div><div id="rd-picked"></div>
   <p class="fine rd-info">${PaceRoads.disclosure()}</p><button type="button" id="rd-plan" class="btn dark wide" disabled>Check roads</button>
   <p id="rd-status" role="status"></p><div id="rd-result" tabindex="-1">${valid?result(d):''}</div>
   ${PaceRoads.consent(p.autoRoads===true,p.allowTrafficBackup===true)}<p class="fine">${credit}</p>${btn('compare','Compare grocery prices','btn subtle wide')}</div>`)
  renderList();watch(d)
  $('#rd-search').oninput=e=>{term=e.target.value;renderList()}
  $('#rd-pick [name=rdRadius]').onchange=e=>{radius=Number(e.target.value);renderList()}
  $('#rd-list').onchange=e=>{
   const r=places[+e.target.value]
   if(e.target.checked&&r&&chosen.length<10)chosen.push(r)
   else chosen=chosen.filter(s=>s!==r)
   seq++;updateChoices();$('#rd-result').innerHTML='';$('#rd-status').textContent=''
  }
  $('#rd-plan').onclick=planTrip
  PaceRoads.refresh().then(()=>{
   if(!$('#rd-fuel')||seq!==ticket||$('#drive-form')?.dataset.dirty)return
   const latest=data()
   $('#rd-fuel').innerHTML=PaceRoads.line(latest.fuel)
   if(latest.s.fuel!==d.s.fuel){
    $('#rd-pick .dr-edit').outerHTML=D.form(latest,'pick')
    if(valid)$('#rd-result').innerHTML=result(latest)
   }
  })
 }
 function handle(e){
  const el=e.target
  if(el.closest('#drive-form')){
   const form=el.form
   form.dataset.dirty='yes'
   if(el.name==='fuel')form.elements.autoFuel.checked=false
   if(el.name==='autoFuel'&&el.checked)form.elements.fuel.value=PaceRoads.price({},spot.xy).value
  }
  if(el.name==='autoRoads'&&el.closest('#rd-pick,.sp-dialog')){
   p.autoRoads=el.checked;p.allowTrafficBackup=el.checked;persist()
   if(!el.checked)toast('Automatic road checks off')
   else{toast('Automatic weekly road checks on');D.schedule()}
  }
 }
 const link=()=>btn('roadPick',ic('pin',16)+'Plan a grocery route','btn subtle')
 function reply(){
  const r=PaceRoads.price(p.drive,spot?.xy)
  return {reply:spot?'Gas near '+textClean(spot.label)+' · '+PaceRoads.summary(r)+'. '+(r.day?'This is an area price for regular gasoline. You can enter your pump price. ':'')+'Choose stores to check driving costs and stop order. '+(PaceRoads.available()?'I’ll check traffic when you request a route.':'Live traffic is unavailable. Online routes use standard road times.'):'Choose your US city or ZIP to see gas prices and check driving times.',action:link()}
 }
 return {show,start,reset,remove,handle,pickCity,link,reply,expire,watch}
})()
