'use strict'
// Start and finish landmarks share the same head, shoulder, hip, leg and arm order as the pose library.
const GuideArt=(()=>{
 const start={
  squat:[51,16,49,29,48,56,49,75,47,94,66,76,65,94,63,37,81,39],
  split:[54,15,51,28,48,56,64,71,73,94,25,72,10,94,54,43,57,60],
  hinge:[47,16,43,29,40,58,41,77,39,96,50,77,46,96,47,46,48,62],
  row:{14:53,15:58,16:53,17:76},dbrow:{14:55,15:58,16:55,17:76},
  presslegs:{10:57,11:60,12:76,13:41,6:60,7:62,8:82,9:43},
  extend:{8:57,9:88,12:58,13:90},curlleg:{8:83,9:56,12:87,13:62},
  bridge:[15,79,29,80,49,83,71,61,87,90,65,64,78,90,43,88,57,91],
  calf:[48,19,48,32,48,61,48,78,52,96,56,79,58,96,60,46,74,41],
  side:{6:71,7:80,8:90,9:81},inner:{6:71,7:82,8:90,9:83},
  abduct:{6:43,7:70,8:42,9:93,10:59,11:70,12:60,13:93},adduct:{6:23,7:68,8:24,9:93,10:79,11:68,12:80,13:93},
  chest:{14:28,15:47,16:44,17:33},floor:{14:15,15:83,16:16,17:64},
  pushup:[85,74,68,76,43,82,25,86,10,89,22,86,12,89,51,85,68,92],
  kneepush:[85,75,68,76,48,85,30,94,9,95,28,91,12,92,51,85,69,94],
  wall:{0:57,1:18,2:53,3:32,4:45,6:39,10:43,14:71,15:30,16:88,17:28},
  incline:{14:20,15:60,16:25,17:41},fly:{14:60,15:45,16:65,17:62},
  seatedrow:{14:50,15:44,16:67,17:49},lat:{14:50,15:23,16:56,17:7},
  pullup:{0:46,1:39,2:46,3:50,4:46,6:57,7:90,8:37,9:98,10:64,11:91,12:45,13:99,14:54,15:28,16:62,17:9},
  prone:{14:52,15:84,16:68,17:86},curl:{16:52,17:68},down:{16:68,17:43},
  over:{14:36,15:22,16:40,17:5},raise:{14:58,15:47,16:60,17:65},
  raisehome:{14:45,15:76,16:61,17:75},bug:{10:56,11:56,12:79,13:59},
  bird:{10:40,11:79,12:22,13:82},march:{10:58,11:76,12:58,13:94},
  walk:{6:64,7:76,8:78,9:93,10:37,11:75,12:23,13:94},cycle:{6:53,7:58,8:62,9:78,10:55,11:71,12:51,13:87}
 }
 function point(pose,f){
  const end=(poses[pose]||poses.stand).slice(0,18),a=start[pose]||{}
  return end.map((v,i)=>Number(((a[i]??v)*(1-f)+v*f).toFixed(2)))
 }
 const path=(d,fill,stroke='none',w=0)=>`<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`
 const line=(d,w,c)=>path(d,'none',c,w)
 const disk=(x,y,r,c)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`
 function piece(x,y,x2,y2,w,v,c,h){
  const angle=Math.atan2(y2-y,x2-x)*180/Math.PI,l=Math.hypot(y2-y,x2-x)
  return `<g transform="translate(${x} ${y}) rotate(${angle})">${path(`M0 ${-w} Q${l*.45} ${-w*1.24} ${l} ${-v} Q${l+v} 0 ${l} ${v} Q${l*.36} ${w*1.37} 0 ${w} Q${-w} 0 0 ${-w}`,c)}${h?line(`M1 ${-w*.58} Q${l*.5} ${-w*.85} ${l*.86} ${-v*.6}`,1.25,h):''}</g>`
 }
 function draw(pose,name,step=1,large=false){
  const f=training.figure==='Female',ink='#102f2f',top=f?'#704acc':'#097968',accent=f?'#c4afff':'#b9f16a',skin='#b7643e',deep='#80422f',light='#e49864'
  const joints=point(pose,step)
  if(name==='Goblet squat')joints.splice(14,4,joints[2]+6,joints[3]+17,joints[2]+11,joints[3]+3)
  if(name==='Dumbbell squat'||name==='Dumbbell split squat')joints.splice(14,4,joints[2]+4,joints[3]+17,joints[2]+4,joints[3]+32)
  const [hx,hy,x,y,b,z,k,u,a,o,j,v,g,h,e,w,i,l]=joints
  const r=(poses[pose]||poses.stand),dx=b-x,dy=z-y,ang=Math.atan2(dy,dx)*180/Math.PI-90,len=Math.hypot(dx,dy)
  const isfront=['abduct','adduct','raise','fly','lat','pullup'].includes(pose)
  const foot=(fx,fy,c)=>line(`M${fx-1} ${fy}l1 2 6 .5`,4,c)+line(`M${fx-1} ${fy+4}h8`,1.15,'#fff')
  const leg=(K,U,A,O,far)=>piece(b,z,K,U,6.6,3.9,far?'#223e46':ink,far?'':'#3d6865')+disk(K,U,3.8,far?deep:skin)+piece(K,U,A,O,3.65,2.45,far?deep:skin,far?'':light)+line(`M${A} ${O}l${(K-A)*.29} ${(U-O)*.29}`,5,far?'#a6b5ab':'#fcfff7')+foot(A,O,far?'#34574e':ink)
  const arm=(sx,sy,ex,ey,wx,wy,far)=>disk(sx,sy,f?4.5:5.5,far?deep:skin)+piece(sx,sy,ex,ey,f?3.9:4.6,2.85,far?deep:skin,far?'':light)+disk(ex,ey,2.8,far?deep:skin)+piece(ex,ey,wx,wy,3.05,1.85,far?deep:skin,far?'':light)+disk(wx,wy,2.7,far?deep:skin)
  const shoulder=isfront?6:0
  let art=`<rect x="-3" y="-3" width="110" height="111" rx="19" fill="${f?'#f0eafb':'#e3f1e6'}"/>`+disk(52,52,39,f?'#e5dbf9':'#d5e9d9')+line('M8 101H96',1.5,'#9bb5a4')
  if(r[19]&&!['seatedrow','lat','down'].includes(pose)&&!(pose==='row'&&/dumbbell/i.test(name)))art+=line(r[19],4.6,'#617e78')+line(r[19],1.3,'#afc7bf')
  if(pose==='lat')art+=line('M14 6H35V99M27 75H58',3,'#79928d')+line('M45 0V'+l+'M'+(x*2-i)+' '+l+'H'+i,2.2,ink)
  if(pose==='seatedrow')art+=line('M14 73H51M93 36V95',4,'#739189')+line('M93 50L'+i+' '+l,1.6,ink)
  if(pose==='down')art+=line('M86 1L'+i+' '+l,1.6,ink)
  if(name==='Chair squat')art+=line('M11 73H46M15 73V98M43 73V98',3,'#708e88')
  if(pose==='bird')art+=arm(x,y,x+12,step*58+(1-step)*74,x+23*step,step*56+(1-step)*94,true)
  else art+=arm(x-shoulder,y,isfront?2*x-e:e-4,w+1,isfront?2*x-i:i-5,l,true)
  art+=leg(j,v,g,h,true)+leg(k,u,a,o,false)
  art+=line('M'+hx+' '+hy+'L'+x+' '+y,7,deep)
  const wide=f?8.5:10.7
  art+=`<g transform="translate(${x} ${y}) rotate(${ang})">`+
    path(`M-4 -3Q-${wide+4} -2 -${wide} 8L-5 ${len*.68}L-7 ${len}H7L5 ${len*.65}L${wide} 9Q${wide+4} -2 4 -3Q0 0 -4 -3`,top)+
    line(`M-5 0Q-8 7 -4 ${len*.61}`,1.45,accent)+
    line(`M-6 ${len-4}H6`,3,ink)+disk(0,len,6.75,ink)+`</g>`
  art+=disk(hx,hy,7.6,skin)+disk(hx+6.5,hy+.4,1.45,skin)
  art+=`<g transform="translate(${hx} ${hy})">`+path('M-6 5Q-11-1 -6-7Q0-12 7-6L8-3Q4-1 -2-3L-3 2Z',ink)+disk(4,0,.77,ink)+disk(-3,1,1.4,light)+(f?disk(-6,-6,4.7,ink)+path('M-8-7Q-15-7-14 1Q-13 7-16 9Q-7 7-9-1L-6-6',ink)+line('M-8-3L-5-7',1.4,accent):'')+'</g>'
  art+=arm(x+shoulder,y,e,w,i,l,false)
  if(/dumbbell|hammer curl|goblet/i.test(name))art+=disk(i,l,5.5,ink)+disk(i,l,3.5,'#537071')+disk(i,l,1.6,'#dbf980')
  if(/band/i.test(name)&&pose!=='seatedrow')art+=line('M'+i+' '+l+'L'+(['lat','down'].includes(pose)?'76 4':pose==='side'?k+' '+u:a+' '+o),1.75,'#c65724')
  if(r[18]&&(!large||step===1))art+=line(r[18],2.1,'#c1571d')+r[18].split('M').slice(1).map(seg=>{
   const n=seg.match(/\d+/g).map(Number),op=seg.match(/[A-Z]/g).pop()
   const [px,py]=op==='V'?[n[0],n.at(-1)]:op==='H'?[n.at(-1),n[1]]:n.slice(-2)
   const [ox,oy]=op==='V'||op==='H'?n.slice(0,2):n.slice(-4,-2)
   return `<path d="M-6 -3.5L1 0L-6 3.5Z" fill="#c1571d" transform="translate(${px} ${py}) rotate(${Math.atan2(py-oy,px-ox)*180/Math.PI})"/>`
  }).join('')
  return `<svg class="demo" viewBox="-4 -5 112 114" role="img" aria-label="${training.figure} guide · ${name} movement diagram" data-pose="${pose}" data-move="${name}">${art}</svg>`
 }
 let timer
 document.addEventListener('click',e=>{
  const button=e.target.closest('[data-motion]')
  if(!button)return
  clearInterval(timer)
  let frame=button.dataset.motion==='end'?1:0
  const group=button.parentNode
  const show=()=>{
   const svg=$('#dialog .demo')
   if(!svg||!group.isConnected){clearInterval(timer);return}
   svg.outerHTML=draw(svg.dataset.pose,svg.dataset.move,frame,true)
   group.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b===button)))
  }
  if(button.dataset.motion==='loop'&&button.getAttribute('aria-pressed')==='true'){button.setAttribute('aria-pressed','false');return}
  if(button.dataset.motion==='loop')timer=setInterval(()=>{frame=1-frame;show()},1350)
  show()
 })
 return draw
})()
function exerciseArt(pose,name,large){return GuideArt(pose,name,1,large)}
function motionButtons(){return '<div class="motion-controls"><button type="button" data-motion="start" aria-pressed="false">Start</button><button type="button" data-motion="end" aria-pressed="true">Finish</button><button type="button" data-motion="loop" aria-pressed="false">Loop poses</button></div>'}
