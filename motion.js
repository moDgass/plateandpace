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
 // Poses use screen-space landmarks for shoulder, hip, knee, ankle, elbow and grip.
 const end={
  hack:[43,37,39,49,26,70,54,70,68,93,60,69,74,92,49,58,47,43],
  horizontal:[26,18,26,31,27,60,54,60,80,60,55,64,81,65,24,48,34,63],
  standingcurl:[57,12,52,25,43,54,44,75,21,69,50,75,50,96,66,39,78,33],
  lyingcurl:[86,60,72,61,44,53,24,61,18,39,23,63,3,72,83,75,94,70],
  seatedcalf:[28,16,28,29,30,59,56,54,55,78,61,56,61,80,32,45,44,50],
  sledcalf:[21,44,26,57,39,81,61,62,83,44,57,65,79,47,31,70,49,71],
  bench:[15,64,29,64,58,64,79,70,81,95,72,72,69,94,29,46,29,28],
  pec:[50,15,50,28,50,58,35,74,32,94,65,74,68,94,66,33,53,39],
  machineRow:[55,18,52,31,45,61,67,68,81,92,61,71,67,94,37,45,54,47],
  highRow:[55,18,52,31,45,61,67,68,81,92,61,71,67,94,44,49,59,40],
  preacher:[37,16,40,29,34,59,60,68,64,95,53,71,48,95,57,43,57,24],
  tricepsMachine:[37,16,40,29,34,59,60,68,64,95,53,71,48,95,57,43,72,55],
  dip:[52,12,48,24,40,53,44,73,33,92,51,76,43,94,48,42,46,58],
  pressUp:[50,28,50,40,50,69,34,78,30,98,66,78,70,98,64,23,66,6],
  crunch:[68,58,55,53,36,72,47,93,23,94,54,92,31,93,67,68,66,48],
  standingAbs:[65,37,53,35,38,58,48,78,45,97,56,76,54,96,68,49,63,30],
  machineAbs:[56,29,43,32,34,60,59,63,65,95,53,68,50,94,52,51,53,34],
  decline:[54,15,48,28,43,57,64,35,84,55,67,39,85,62,60,42,51,34],
  twist:[59,19,58,32,49,61,34,73,32,94,66,73,67,94,68,49,56,46],
  bend:[68,19,61,30,48,57,38,76,37,96,60,76,61,96,67,49,68,66],
  incline:[23,43,32,54,53,76,76,74,80,96,70,77,68,97,38,36,41,18],
  pullup:[50,8,50,21,50,50,42,71,40,93,57,71,59,93,78,27,76,7],
  lat:[50,29,50,42,50,70,34,80,33,99,66,80,68,99,78,54,75,35],
  chest:[30,16,30,29,32,61,59,62,62,95,51,68,53,95,50,30,68,30],
  row:[64,30,52,39,31,61,41,76,39,96,51,76,46,96,35,36,47,51]
 }
 Object.assign(start,{
  hack:[62,12,57,24,46,50,58,71,68,93,64,70,74,92,68,34,66,19],
  horizontal:{6:45,7:40,8:54,9:65,10:50,11:42,12:56,13:68},
  standingcurl:{8:40,9:96},lyingcurl:{8:2,9:72},seatedcalf:{7:60,9:84,11:62,13:86},
  sledcalf:{8:80,9:41,12:76,13:44},
  bench:{14:23,15:69,16:23,17:51},
  pec:{14:80,15:30,16:95,17:35},
  machineRow:{14:74,15:36,16:91,17:37},highRow:{14:69,15:21,16:86,17:12},
  preacher:{16:72,17:55},tricepsMachine:{16:57,17:24},
  dip:[56,33,48,43,39,71,46,86,28,94,53,87,37,98,30,49,46,58],
  pressUp:{14:81,15:42,16:79,17:24},
  crunch:{0:52,1:34,2:44,3:45,14:58,15:56,16:51,17:37},
  standingAbs:{0:45,1:14,2:43,3:27,14:59,15:37,16:52,17:19},
  machineAbs:{0:31,1:16,2:33,3:29,14:48,15:46,16:44,17:26},
  decline:{0:2,1:70,2:15,3:66,14:34,15:70,16:24,17:60},
  twist:{0:41,2:42,14:56,16:42},bend:{0:49,1:14,2:49,3:27,14:59,15:43,16:62,17:60},
  incline:{14:31,15:65,16:31,17:46},pullup:{1:31,3:44,5:72,7:89,8:43,9:101,11:89,12:58,13:101,14:68,15:26},
  lat:{14:69,15:24,16:75,17:6},chest:{14:24,15:47,16:42,17:34}
 })
 function points(pose,t){
  const last=end[pose]||poses[pose]||poses.walk,first=start[pose]||{}
  const out=last.slice(0,18).map((v,i)=>(first[i]??v)*(1-t)+v*t)
  // Move distal joints on an arc for curls, extensions, raises and hip hinges.
  function pivot(i,j){
   const dir=v=>Math.atan2(v[j+1]-v[i+1],v[j]-v[i])
   const init=last.slice(0,18).map((v,k)=>first[k]??v),a=dir(init),delta=dir(last)-a
   const angle=a+t*Math.atan2(Math.sin(delta),Math.cos(delta))
   const len=v=>Math.hypot(v[j]-v[i],v[j+1]-v[i+1]),r=len(init)*(1-t)+len(last)*t
   out[j]=out[i]+Math.cos(angle)*r;out[j+1]=out[i+1]+Math.sin(angle)*r
  }
  if(['curl','preacher','tricepsMachine','down','over'].includes(pose))pivot(14,16)
  if(['extend','curlleg','standingcurl','lyingcurl'].includes(pose)){pivot(6,8);if(['extend','curlleg'].includes(pose))pivot(10,12)}
  if(pose==='raise'){pivot(2,14);pivot(14,16)}
  if(pose==='decline'||pose==='hinge'){
   const [x,y]=out.slice(2,4);pivot(4,2)
   for(const i of [0,14,16]){out[i]+=out[2]-x;out[i+1]+=out[3]-y}
  }
  return out.map(n=>+n.toFixed(2))
 }
 const path=(d,fill,stroke='none',w=0)=>`<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`
 const line=(d,w,c)=>path(d,'none',c,w)
 const disk=(x,y,r,c)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`
 const pair=(x,y)=>x+' '+y
 function draw(pose,name,step=1,large=false){
  const f=training.figure==='Female',ink='#173434',metal='#668783',pad='#244748',bolt='#d4fd83',deep='#819996',skin='#d8e4df',hi='#f7fff9'
  let [hx,hy,x,y,b,z,k,u,a,o,j,v,g,h,E,W,I,L]=points(pose,['presslegs','over'].includes(pose)?1-step:step)
  let [e,w,i,l]=/goblet/i.test(name)?[x+6,y+16,x+10,y+5]:/Dumbbell (?:split )?squat/.test(name)?[x+5,y+17,x+5,y+34]:/squat/i.test(name)&&/Barbell|Smith/.test(name)?[x-4,y+16,x+5,y]:[E,W,I,L]
  if(pose==='lat'&&/Close-grip/.test(name)){i=60;e=65}
  if(pose==='abduct'||pose==='adduct'){e=68;w=46;i=69;l=62}
  if(name==='Dumbbell calf raise'){e=x+7;w=y+18;i=x+7;l=y+34}
  if(name==='Supported dumbbell row'){i+=7;e+=8}
  if(name==='Bent-over dumbbell row'){i+=5;e+=6}
  if(pose==='incline'&&/Smith|barbell/.test(name)){i=39;e=35+step*4}
  if(pose==='dip'){o-=7;h-=7;a-=6;g-=6}
  if(name==='Kneeling cable pulldown'){k=38;j=62;u=v=94;o=h=99;a=36;g=65}
  if(name==='Cable chest fly'){k=41;u=77;a=37;o=96;j=60;v=77;g=66;h=96}
  if(name==='Single-arm cable pressdown')i+=1.5
  const front=['abduct','adduct','raise','fly','lat','pullup','pec','pressUp','twist','bend'].includes(pose)
  const {key,main,assist}=anatomy(name)
  const tone=(group,far=false)=>!large?far?'#51776e':'#12806b':group===main?'#ee6339':assist.includes(group)?'#e9b54a':far?'#91a9a7':skin
  const beam=(d,r=3)=>line(d,r+1,ink)+line(d,r,metal)
  const cushion=(d,r=5)=>line(d,r+1,ink)+line(d,r,pad)+line(d,1,'#63948b')
  const peg=(x,y,s=2)=>disk(x,y,s+.7,ink)+disk(x,y,s,metal)+disk(x,y,s*.38,bolt)
  const plate=(x,y,r)=>disk(x,y,r,ink)+disk(x,y,r*.83,'#355a56')+disk(x,y,r*.64,ink)+peg(x,y,r*.28)
  const cable=(x1,y1,x2,y2)=>line('M'+pair(x1,y1)+' L'+pair(x2,y2),1.3,ink)
  const tower=(sx,sy=9)=>beam(`M${sx-5} 99V${sy}h10V99M${sx-10} 99h20`,1.8)+Array.from({length:7},(_,n)=>cushion('M'+pair(sx-5,94-n*4)+'h10',2.4)).join('')+peg(sx,sy,3.2)
  let back=`<ellipse cx="51" cy="101" rx="46" ry="4.4" fill="#adcac3" opacity=".38"/>`,fore=''
  const grip=pair(i,l),ankle=pair(a,o)
  if(/machine|seated|lat pulldown|extension|leg curl|pec|assisted/i.test(name)&&['curlleg','extend','seatedcalf','machineAbs','machineRow','highRow','preacher','tricepsMachine','twist','abduct','adduct','chest','pressUp','pec','lat'].includes(pose)||['lat','preacher'].includes(pose)&&!/band|kneeling/i.test(name)){
   const cx=front?50:b
   back+=beam(`M${cx-13} 99h30M${cx} 98V${z+7}`,4)+cushion('M'+pair(cx-10,z+6)+'h25')
   if(!['lat','preacher','tricepsMachine','machineRow','highRow'].includes(pose))back+=cushion(`M${cx-(front?0:9)} ${z+3}v-38`,7)
  }
  if(pose==='incline'||pose==='bench'||pose==='decline'){
   back+=beam(pose==='incline'?'M13 98H71M21 97V52M55 97V82':pose==='decline'?'M13 98H71M21 97V71M55 97V59':'M13 98H71M21 97V68M55 97V71',3)+cushion(pose==='incline'?'M18 48L49 82H71':pose==='decline'?'M3 78L55 59L70 38':'M8 70H66',5)
   if(pose==='decline')back+=beam('M69 98V39L86 60')+peg(84,57,4)
   else if(!/dumbbell|incline machine/i.test(name)){
    const sx=pose==='incline'?11:8
    back+=beam('M'+sx+' 98V9h5M62 98V10h5')+peg(sx,17)
    if(/Smith/.test(name))back+=beam('M16 98V9H61V98M'+(i-18)+' 10V92M'+(i+19)+' 10V92',1.4)
   }
  }
  if(name==='Belt squat'){
   back+=beam('M5 100H95M77 96V29H93')+peg(77,97)
   fore+=cushion(`M${b-7} ${z-2}h14`,4)+cable(b,z,b,100)+beam(`M14 100L${b} ${z+16}`,2)+plate(b,z+16,6)
  }
  if(name==='Lateral raise machine'){
   back+=beam(`M20 98H80M50 98V24M50 29L${e} ${w}M50 29L${100-e} ${w}`,2)+cushion(`M${e} ${w}v5M${100-e} ${w}v5`)
  }
  if(name==='Incline machine press')back+=tower(90)+beam('M90 88L'+grip)+peg(90,88)
  if(['preacher','tricepsMachine'].includes(pose)&&!name.includes('Dumbbell'))fore+=beam(`M${e} ${w}L${grip}`,1.6)+peg(e,w,2)+cushion('M'+grip+'v3',2)
  if(name==='Kneeling cable pulldown')back+=cushion('M20 101H81',2)
  if(pose==='row'&&!name.includes('dumbbell'))back+=beam('M10 98H85M43 97L55 54')+cushion('M36 66L60 44')+beam('M18 95L'+grip)+plate(i,l+4,7)
  if(pose==='row'&&name.includes('dumbbell'))back+=cushion('M61 74H96')+beam('M65 98V76M89 98V76')
  if(['machineRow','highRow'].includes(pose))back+=tower(94)+cushion('M62 35L58 53')+beam('M92 77L'+grip,2)+peg(92,77)
  if(pose==='chest')back+=tower(12)+beam('M13 10H47L'+grip,2.3)+peg(47,10)
  if(pose==='pec'&&!/Cable/.test(name))back+=beam(`M51 92V4H82L${grip}M50 4H18L${100-i} ${l}`,1.8)+peg(82,4)+peg(18,4)
  if(pose==='pressUp'&&!/Smith/.test(name))back+=beam(`M50 92V29L${grip}M50 29L${100-i} ${l}`)+peg(50,29)
  if(pose==='presslegs'||pose==='sledcalf'){
   back+=beam('M9 96H99V25M22 94L96 22')+cushion('M18 44L39 87H58')
   fore+=cushion(`M${a-6} ${o-13}l18 25`,3)+plate(a+6,o,8)
  }
  if(pose==='horizontal')back+=beam('M10 98H98M40 76H95M28 97V64')+cushion('M17 22V66H45')+cushion(`M${a+5} 40V78`)+plate(a+10,61,8)
  if(pose==='hack')back+=beam('M8 95L61 2M5 99H86L62 4')+cushion(`M${x-4} ${y-5}l-14 28`)+cushion('M56 99L85 92')+plate(x-11,y,10)
  if(['extend','curlleg','seatedcalf'].includes(pose)){
   back+=tower(91)
   fore+=beam(`M${k} ${u}L${ankle}`,2)+peg(k,u,3)+peg(a,o-2,4.7)
   if(pose==='seatedcalf')back+=cushion('M48 89H77')+plate(k,u-7,8)
  }
  if(pose==='standingcurl'||pose==='lyingcurl'){
   back+=pose==='standingcurl'?tower(84)+cushion('M63 35L62 54'):cushion('M19 68L44 60L80 69')+beam('M26 98V65M74 98V67M11 98H85')
   fore+=beam(`M${k} ${u}L${ankle}`,2)+peg(k,u)+peg(a,o-1,4)
  }
  if(pose==='calf'&&/machine/i.test(name))back+=beam('M27 98V7H73V98M17 98H84')+cushion('M34 '+(y-4)+'h26')+plate(33,y-4,6)
  if(['abduct','adduct'].includes(pose))fore+=beam(`M50 94L${k} ${u}M50 94L${j} ${v}`,2)+peg(50,94)+peg(k,u,4)+peg(j,v,4)
  if(pose==='pullup'||pose==='dip'){
   back+=beam(pose==='dip'?'M9 99H92M16 99V58H68M73 99V54H28':'M9 99H19V7H81V99H91M16 7H84')
   if(/Weighted/.test(name))fore+=cushion(`M${b-7} ${z-3}h14`,3)+cable(b,z,b-4,z+14)+plate(b-4,z+15,7)
   if(/Assisted/.test(name))back+=cushion('M29 '+(u+5)+'h34')+beam('M32 97V'+(u+5))
  }
  if(pose==='preacher'||pose==='tricepsMachine')back+=beam('M52 97V42M30 96H81')+cushion('M39 35L61 52')
  if(pose==='machineAbs')back+=tower(84)+beam('M84 63L'+grip)+cushion('M'+grip+'l12 6')
  if(pose==='twist')back+=tower(85)+beam('M50 90L'+grip)+cushion('M'+grip+'h24')
  if(pose==='seatedrow'&&!/band/.test(name))back+=tower(96)+cushion('M18 72H53')+cable(96,47,i,l)+beam('M33 72V96H92')
  if(pose==='lat'&&!/band/.test(name))back+=tower(91,2)+beam('M88 2H50')+peg(50,2)+cable(50,2,50,l)
  if(/cable|rope/i.test(name)&&pose!=='lat'){
   const low=['curl','raise','fly'].includes(pose),sx=pose==='over'||pose==='raise'?7:95
   back+=tower(sx)+cable(sx,low?92:9,i,l)
   if(pose==='pec'||pose==='fly')back+=tower(5)+cable(5,low?92:9,100-i,l)
  }
  if(/band/i.test(name))back+=cable(pose==='seatedrow'?82:pose==='down'||pose==='lat'?74:a,pose==='down'||pose==='lat'?5:90,i,l)
  if(name==='Chair squat')back+=cushion('M11 73H46')+beam('M15 73V98M43 73V98')
  if(pose==='wall')back+=beam('M90 6V98')
  if(pose==='cycle')back+=beam('M16 98H86M33 95V65M72 44L62 89H29')+plate(62,78,13)+cushion('M24 65H40')
  if(pose==='squat'&&/Smith|Barbell/.test(name))back+=beam('M7 98H88M21 98V5M73 98V5')
  if(/Smith/.test(name)&&['pressUp','squat','hinge'].includes(pose))back+=beam('M18 98V3H81V98',2)
  // Each limb has separate flexor and extensor surfaces and a tapered joint.
  function segment(px,py,qx,qy,r,s,upper,lower,far){
   const len=Math.hypot(qx-px,qy-py),a=Math.atan2(qy-py,qx-px)*180/Math.PI
   const tint=tone(upper,far),base=tone(lower,far)
   return `<g transform="translate(${px} ${py}) rotate(${a})">`+
    path(`M0 ${-r} C${len*.35} ${-r*1.32} ${len*.72} ${-s} ${len} ${-s} Q${len+s*1.45} 0 ${len} ${s} Q${len*.45} ${r*1.45} 0 ${r} Q${-r} 0 0 ${-r}`,base,ink,.55)+
    path(`M0 ${-r*.88} Q${len*.64} ${-r*1.12} ${len} ${-s*.55} Q${len*.45} ${r*.24} 0 ${r*.22} Q${-r*.52} 0 0 ${-r*.88}`,tint)+
    (large?line(`M1 ${-r*.65} Q${len*.4} ${-r*.87} ${len*.77} ${-s*.65}`,.65,'#ffffffac')+line(`M1 ${r*.47} Q${len*.5} ${r*.7} ${len*.95} ${s*.38}`,.65,'#16343345'):'')+'</g>'
  }
  const size=f?.88:1
  function leg(K,U,A,O,far){
   const side=front?(far?-1:1):1
   if(pose==='extend'&&/single/i.test(name)&&far){A=58;O=90}
   const startX=b+(front?side*4:0)
   const footRot=pose==='presslegs'?-45:pose==='sledcalf'?-47+step*20:pose==='lyingcurl'?80:pose==='standingcurl'&&!far?70*step:pose==='calf'?step*22:pose==='seatedcalf'?step*27:pose==='extend'?(-82*step):pose==='curlleg'?-82*(1-step):0
   return segment(startX,z,K,U,6.1,3.4,'Quads','Hamstrings',far)+line(`M${startX} ${z}L${startX+(K-startX)*.24} ${z+(U-z)*.24}`,11.4,far?'#142d31':'#225055')+
    (key==='hips'?line(`M${startX} ${z+1}L${startX+(K-startX)*.58} ${z+(U-z)*.58}`,6,tone(main,far)):'')+
    segment(K,U,A,O,3.7,1.92,'Leg','Calves',far)+disk(K,U,3.05,far?deep:skin)+
    `<g transform="translate(${A} ${O}) rotate(${footRot}) scale(${side} 1)">`+path('M-2 -2L2 -2L5 0L9 1Q10 3 8 4H-3Z',ink)+line('M-2 3H8',.96,bolt)+'</g>'
  }
  const theta=Math.atan2(z-y,b-x)*180/Math.PI-90,len=Math.hypot(z-y,b-x),wide=f?8.4:10.6
  const chest=tone('Chest'),core=tone('Core'),lats=tone('Back')
  const torso=`<g transform="translate(${x} ${y}) rotate(${theta}) scale(${wide/10} ${len/30})">`+
   path('M-4 -3Q-14 -2 -11 9C-10 14 -5 18 -7 25L-7 30H7L7 25C5 18 10 14 11 9Q14 -2 4 -3Z',large?skin:'#158671',ink,.7)+
   path('M-10 3Q-4 10 -5 19L-10 11ZM10 3Q4 10 5 19L10 11Z',lats)+
   path('M0 1Q-5 -3 -10 2L-8 8Q-3 10 0 7Q3 10 8 8L10 2Q5 -3 0 1',main==='Back'?lats:chest,large?deep:'#0e6054',.46)+
   (large?line('M0 1V8',.38,ink)+line('M-8 2L-2 5M8 2L2 5',.56,'#ffffffad'):'')+
   [10,14.5,19].map((q,j)=>`<g transform="translate(0 ${q}) scale(${1-j*.12} 1)">`+path('M-5 0Q-2 -1 -.4 0V3.5Q-5 4 -5 0M5 0Q2 -1 .4 0V3.5Q5 4 5 0',core,large?'#567873':core,.35)+'</g>').join('')+
   path('M-7.2 24Q0 26 7.2 24L8 31Q0 37 -8 31Z',ink)+line('M-6 25Q0 27 6 25',1,bolt)+'</g>'
  const head=line(`M${x} ${y}L${hx} ${hy}`,6,large?deep:'#126c5d')+`<g transform="translate(${hx} ${hy}) rotate(${theta})">`+
    path('M-6 1C-9 -10 7 -11 6.2 -.6L4.7 5.1Q2 8 -1 6.5C-5 5 -6 3 -6 1',large?skin:'#246459',ink,.55)+path('M-6 -2Q-4 2 -1 3L3 6Q-1 9 -5 4Z',large?deep:'#173f3b')+
    (large?line('M-3 -5Q1 -7 4 -4',1,hi):'')+'</g>'
  function arm(far){
   let X=x+(front?(far?-1:1)*wide*.96:far?-3:2),Y=y+(far?-1:1),U=far?(front?2*x-e:e-5):e,V=w+(far?-1:0),H=far?(front?2*x-i:i-6):i,J=l
   if(far&&(pose==='incline'||pose==='bench')){X+=6;U+=18;H+=18;J-=5;V-=4}
   if(far&&name==='Supported dumbbell row'){U=64;V=56;H=73;J=72}
   if(far&&(pose==='bird'||/single.arm|side bend|standing leg curl/i.test(name))){U=x-3;V=y+17;H=pose==='bird'?x+1:b-5;J=pose==='bird'?94:z}
   const bell=/dumbbell|hammer curl|goblet|weighted decline|Close-grip floor press/i.test(name)
   return segment(X,Y,U,V,4.3*size,2.8,'Biceps','Triceps',far)+segment(U,V,H,J,3.38*size,1.93,'Forearms','Forearms',far)+
    disk(X,Y,5*size,tone('Shoulders',far))+line(`M${X-2.9} ${Y-1}q2 -4 5 -2`,.8,large?hi:'#6bc6a5')+
    disk(H,J,2.66,large?skin:'#166759')+(bell&&(!far||front||!(/goblet|overhead|preacher|supported|decline/i.test(name)))?(/kettlebell/i.test(name)?disk(H,J+2.5,4.7,ink)+disk(H,J+2.5,3,metal)+disk(H,J+8,5.4,ink)+disk(H,J+8,4.6,'#355a56'):plate(H,J,5.1)):'')
  }
  if(/Barbell|Smith|Incline barbell/i.test(name)){
   const plateX=front?50:i
   fore+=beam(`M${plateX-29} ${l-3}l58 6`,1.7)+plate(plateX-20,l-2,8.3)+plate(plateX+20,l+2,8.8)
  }
  if(pose==='lat')fore+=beam(/Close-grip/.test(name)?`M37 ${l}l13 -2 13 2`:`M18 ${l+2}l7 -2h50l7 2`,2)
  if(pose==='chest'||pose==='pec'||pose==='down')fore+=line('M'+grip+'v-4v8',2.3,ink)
  if(pose==='pullup')fore+=line('M17 7H83',2,ink)
  const accents=large&&assist.includes('Glutes')?disk(b-2,z,4,'#e9b54a'):''
  const art=back+arm(true)+leg(j,v,g,h,true)+leg(k,u,a,o,false)+torso+accents+head+arm(false)+fore
  return `<svg class="demo" viewBox="-10 -9 125 119" role="img" aria-label="${training.figure} form guide · ${name}" data-pose="${pose}" data-move="${name}">${art}</svg>`
 }
 return draw
})()
function anatomy(name){
 for(const [key,entry] of Object.entries(patterns)){
  const opt=entry[2].find(o=>o[0]===name)
  if(!opt)continue
  const main=muscleGroup(key,name)
  const secondary={chest:/fly/i.test(name)?['Shoulders']:['Triceps','Shoulders'],incline:['Shoulders','Triceps'],vertical:['Biceps','Shoulders'],row:['Biceps','Shoulders'],hinge:['Glutes','Back'],quad:['Glutes'],shoulder:/press/i.test(name)?['Triceps']:[],overhead:/dip/i.test(name)?['Chest','Shoulders']:[],core:/sit-up/i.test(name)?['Hip flexors']:[],biceps:['Forearms']}
  const target=({vertical:'Lats',row:'Upper back',incline:'Upper chest',shoulder:/press/i.test(name)?'Front delts':'Side delts',core:/bend|oblique/i.test(name)?'Obliques':/crunch|sit-up/i.test(name)?'Abdominals':'Core stabilizers'})[key]||main
  return {key,main,target,assist:secondary[key]||[],opt}
 }
 return {assist:[],main:'Cardio'}
}
function exerciseArt(pose,name,large){return GuideArt(pose,name,large?0:1,large)}
function motionButtons(){
 return '<div class="motion-controls"><button type="button" data-motion="start">Start</button><button type="button" data-motion="loop">Play rep</button><button type="button" data-motion="end">Finish</button></div>'
}
function showForm(frame,t){
 const svg=frame.querySelector('.demo')
 if(!svg)return
 const {pose,move}=svg.dataset
 svg.outerHTML=GuideArt(pose,move,t,true)
}
let activeRep=0
function animateLift(group,mode){
 const id=++activeRep,frame=group.parentNode
 const play=group.querySelector('[data-motion=loop]')
 play.textContent=mode==='loop'?'Pause':'Play rep'
 for(const b of group.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.motion===mode))
 if(mode==='pause')return
 if(mode!=='loop'){showForm(frame,mode==='end'?1:0);return}
 const start=performance.now()
 let last=0
 function run(time){
  if(activeRep!==id||!group.isConnected||!dialog.open)return
  if(!document.hidden&&time-last>=40){
   const t=(time-start)/3600
   showForm(frame,(1-Math.cos(t*2*Math.PI))/2);last=time
  }
  requestAnimationFrame(run)
 }
 requestAnimationFrame(run)
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-motion]')
 if(b)animateLift(b.parentNode,b.dataset.motion==='loop'&&b.getAttribute('aria-pressed')==='true'?'pause':b.dataset.motion)
})
document.addEventListener('DOMContentLoaded',()=>{
 const watch=new MutationObserver(records=>{
  for(const r of records)for(const n of r.addedNodes){
   if(n.nodeType!==1||n.tagName==='svg'||!n.isConnected)continue
   const b=n.querySelector('.motion-controls')
   if(b)animateLift(b,matchMedia('(prefers-reduced-motion: reduce)').matches?'start':'loop')
  }
 })
 watch.observe(dialog,{childList:true,subtree:true})
})
