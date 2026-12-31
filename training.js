// Each slot is a distinct movement pattern. Swaps stay within the pattern.
PP.machines.push('Adjustable bench','Leg extension','Leg curl','Cable station','Chest-supported T-bar row','Hip abduction','Hip adduction','Calf raise machine','Pull-up bar','Resistance bands')
const splits={full:'FBEOD · Full body every other day',upper:'Upper / lower',push:'Push / pull'}
const phases={full:['Full body A','Full body B'],upper:['Upper body','Lower body'],push:['Push + quads','Pull + hamstrings']}
const patterns={
 quad:['Quads','Knee dominant',[
  ['Leg press','presslegs',[6],'Keep your pelvis against the pad and track knees over toes.'],
  ['Goblet squat','squat',[4],'Hold one dumbbell close to your chest and keep the whole foot planted.'],
  ['Bodyweight squat','squat',[],'Sit between your hips and stand through the whole foot.']]],
 knee:['Quads','Knee extension',[
  ['Leg extension','extend',[12],'Align each knee with the pivot. Extend smoothly without snapping the joint.',true],
  ['Supported split squat','split',[],'Hold a fixed support, lower straight down and repeat on each side.']]],
 hinge:['Hamstrings','Hip hinge',[
  ['Dumbbell Romanian deadlift','hinge',[4],'Soften your knees and move your hips back. Keep the weights close.'],
  ['Bodyweight hip hinge','hinge',[],'Push the hips behind you and stop before your back rounds.']]],
 curlleg:['Hamstrings','Knee flexion',[
  ['Seated leg curl','curlleg',[13],'Keep hips against the seat while drawing your heels back.',true],
  ['Hamstring walkout','bridge',[],'From a low bridge, take small heel steps out and in. Keep hips level.']]],
 calf:['Calves','Ankle extension',[
  ['Machine calf raise','calf',[18],'Rise onto the forefoot. Pause before a slow descent.',true],
  ['Supported calf raise','calf',[],'Hold a steady support and raise the heels without bouncing.']]],
 hips:['Hips','Hip isolation',[
  ['Hip abduction machine','abduct',[16],'Keep your trunk still as your thighs move apart.',true],
  ['Hip adduction machine','adduct',[17],'Draw the thighs inward with control. Do not force the stretch.',true],
  ['Side-lying leg raise','side',[],'Stack your hips and lift the top leg without rolling backward. Switch sides.'],
  ['Side-lying adduction','inner',[],'Cross the top foot in front of the lower knee. Lift the straight lower leg. Switch sides.']]],
 chest:['Chest','Horizontal press',[
  ['Machine chest press','chest',[7],'Set the handles at mid-chest and keep shoulders against the pad.'],
  ['Dumbbell floor press','floor',[4],'Lie flat with knees bent. Lower until your upper arms touch the floor softly.'],
  ['Push-up','pushup',[],'Brace from head to heel and bend the elbows slightly toward the ribs.'],
  ['Wall push-up','wall',[],'Keep your body straight while lowering toward a sturdy wall.']]],
 incline:['Chest','Upper chest emphasis',[
  ['Incline dumbbell press','incline',[4,11],'Use a low incline. Keep wrists over elbows and feet stable.'],
  ['Low-to-high cable fly','fly',[14],'Start beside your hips and bring the handles up toward the upper chest.']]],
 row:['Back','Horizontal pull · upper back',[
  ['Chest-supported T-bar row','row',[15],'Use a wide grip. Keep your chest supported as elbows travel out and back.'],
  ['Seated row','seatedrow',[8],'Lead with your elbows and draw the handles toward the lower ribs.'],
  ['Supported dumbbell row','row',[4],'Brace your free hand on a stable surface. Pull toward your lower ribs. Switch sides.'],
  ['Prone W raise','prone',[],'Lie face down. Raise your elbows slightly in a W and draw the shoulder blades together.']]],
 vertical:['Back','Vertical pull · lats',[
  ['Lat pulldown','lat',[9],'Keep your chest tall and draw elbows down. Bring the bar in front of your head.'],
  ['Pull-up','pullup',[19],'Use a secured bar. Pull without swinging and lower under control.'],
  ['Kneeling cable pulldown','lat',[14],'Face the high pulley and pull the handle toward the ribs.']]],
 biceps:['Biceps','Elbow flexion',[
  ['Dumbbell curl','curl',[4],'Keep arms by your ribs. Lift without swinging.'],
  ['Cable curl','curl',[14],'Keep your elbows still while curling the handle toward your shoulders.'],
  ['Self-resisted curl','curl',[],'Press gently down with the opposite hand as you curl. Repeat on both sides.']]],
 triceps:['Triceps','Elbow extension',[
  ['Cable pressdown','down',[14],'Keep elbows near the ribs and press the handle toward your thighs.'],
  ['Wall triceps extension','wall',[],'Place hands on a wall at forehead height. Bend only at the elbows, then straighten.']]],
 overhead:['Triceps','Overhead extension',[
  ['Overhead cable extension','over',[14],'Use a light load. Extend elbows without arching the lower back.'],
  ['Overhead dumbbell extension','over',[4],'Hold one light dumbbell securely in both hands and keep your upper arms still.']]],
 shoulder:['Shoulders','Lateral raise',[
  ['Dumbbell lateral raise','raise',[4],'Lift with soft elbows and stop at a comfortable height.'],
  ['Cable lateral raise','raise',[14],'Stand tall. Lift the arm out to the side without shrugging.'],
  ['Side-lying arm raise','raisehome',[],'Lie on one side. Bring the top arm up slowly from your hip. Alternate sides.']]],
 core:['Core','Trunk stability',[
  ['Dead bug','bug',[],'Keep your low back quiet and reach the opposite arm and leg away. Alternate sides.']]]
}
const sessions={
 full:[['quad','chest','row','hinge','shoulder','biceps','triceps','calf'],['curlleg','vertical','incline','row','chest','knee','core','hips']],
 upper:[['chest','row','incline','vertical','biceps','triceps','overhead','shoulder','core'],['hinge','quad','curlleg','knee','calf','hips','core']],
 push:[['quad','chest','knee','incline','shoulder','triceps','overhead','calf'],['hinge','row','curlleg','vertical','biceps','hips','core']]
}
// Keep existing variation indices stable. Equipment changes generate a new set of choices.
const levels=['Beginner','Intermediate','Advanced']
const guides=['Male','Female']
for(const [key,...variation] of [
 ['quad','Chair squat','squat',[],'Use a steady chair against a wall. Tap the seat gently and stand without rocking.'],
 ['quad','Dumbbell squat','squat',[4],'Let the weights hang beside your legs. Lower only as far as you can keep your heels down.'],
 ['knee','Reverse lunge','split',[],'Step back and lower gently. Keep the front foot planted. Alternate legs.'],
 ['knee','Dumbbell split squat','split',[4],'Start in a stable split stance with the weights at your sides. Lower straight down and return. Switch sides.'],
 ['hinge','Band hip hinge','hinge',[20],'Stand securely on an intact band. Hold both ends close to the thighs and push the hips back.'],
 ['hinge','Staggered dumbbell hinge','hinge',[4],'Use the back toes for balance. Keep the weights close and the spine still. Switch sides.'],
 ['curlleg','Heel slide','bridge',[],'Lie on your back. Keeping the hips still, slowly slide one heel away and draw it back. Switch sides.'],
 ['calf','Dumbbell calf raise','calf',[4],'Hold one light weight at your side and use a stable support. Rise slowly and lower both heels.'],
 ['hips','Banded side leg raise','side',[20],'Loop a light band just above the knees. Keep the hips stacked. Lift the top leg, pause and lower.'],
 ['chest','Knee push-up','kneepush',[],'Make a straight line from knees to shoulders. Keep elbows slightly tucked and lower with control.'],
 ['chest','Close-grip floor press','floor',[4],'Keep palms facing each other and elbows close. Pause at the floor without bouncing.'],
 ['row','Seated band row','seatedrow',[20],'Use a secure, rated anchor at chest height. Sit tall and pull your elbows toward your ribs.'],
 ['row','Bent-over dumbbell row','dbrow',[4],'Keep hips back, knees soft and torso still. Draw the weights up toward your sides.'],
 ['vertical','Band pulldown','lat',[20],'Use a rated high anchor and check the band first. Kneel upright and pull elbows towards your ribs.'],
 ['biceps','Hammer curl','curl',[4],'Face palms inward and keep elbows at your sides. Lower slowly.'],
 ['biceps','Standing band curl','curl',[20],'Stand on the middle of an intact band. Keep upper arms still as you curl.'],
 ['triceps','Close-grip wall push-up','wall',[],'Place hands just inside shoulder width. Keep elbows close and body straight.'],
 ['triceps','Band pressdown','down',[20],'Use a secure rated overhead anchor. Keep elbows by your sides. Extend gently.'],
 ['shoulder','Band lateral raise','raise',[20],'Stand on the band. Raise one arm to a comfortable height. Repeat on the other side.'],
 ['core','Alternating heel tap','bug',[],'Keep knees bent and lower one heel toward the floor, then return. Keep breathing and alternate legs.'],
 ['core','Bird dog','bird',[],'On all fours, reach one arm and the opposite leg out. Keep hips level. Return and switch sides.']
])patterns[key][2].push(variation)
function eligible(k,t=training){
 const gear=t.kind==='Calisthenics'?[]:t.place==='Gym'?(t.gear[t.gym]??gyms[t.gym]?.[6]??[]):t.homeGear
 const options=patterns[k][2].filter(x=>x[2].every(n=>gear.includes(n)))
 const preferred=t.level==='Beginner'?['Wall push-up','Chair squat','Heel slide','Alternating heel tap','Supported split squat']:t.level==='Advanced'?['Reverse lunge','Staggered dumbbell hinge','Push-up','Bird dog']:[]
 return options.sort((a,b)=>Number(preferred.includes(b[0])&&(b[2].length||!options.some(o=>o[2].length)))-Number(preferred.includes(a[0])&&(a[2].length||!options.some(o=>o[2].length))))
}
const durationChoices=t=>[...new Set([20,30,40,50,60,75,90,t.mins,0])].sort((a,b)=>(a||999)-(b||999)).map(m=>[m,m?m+' minutes':'No time limit'])
const trainingTime=t=>t.mins?'Up to '+t.mins+' min':'No time limit'
function repRange(m,t=training){
 const resistance=m.eq.length&&t.kind!=='Calisthenics'
 if(t.place==='Home'||!resistance||m.k==='core')return t.level==='Beginner'?[8,12]:resistance?[10,15]:t.level==='Advanced'?[15,25]:[12,20]
 return t.level==='Beginner'?[10,15]:t.level==='Intermediate'?[8,12]:[6,8]
}
function dose(m){return m.sets+' × '+repRange(m).join('–')+' reps'}
function routineName(t=training){
 return t.kind==='Aerobic'?'Cardio intervals':phases[t.split][t.phase]+(t.kind==='Mixed'?' + cardio':'')
}
function routine(t=training){
 const indices=t.place==='Gym'?(t.gear[t.gym]??gyms[t.gym]?.[6]??[]):[],cardio=indices.find(i=>i<4)
 const aerobic={name:machines[cardio]||'Brisk marching',pose:['march','cycle','march','seatedrow'][cardio]||'march',note:'Alternate an easy minute with a slightly brisker minute. Keep a conversational pace.',time:t.kind==='Aerobic'?(t.mins||38)-8:6}
 const warm={name:'Warm up',pose:'walk',note:'Start easy. Practice the first movement with little or no load.',time:5}
 const cool={name:'Cool down',pose:'walk',note:'Walk easily and let your breathing settle.',time:3}
 if(t.kind==='Aerobic')return [warm,aerobic,cool]
 const cap=t.mins?Math.max(1,Math.floor((t.mins-8-(t.kind==='Mixed'?6:0))/4)):Infinity
 const list=[],seen=new Set(),groups={}
 for(const k of sessions[t.split][t.phase]){
  if(list.length>=cap)break
  const [group,pattern]=patterns[k],options=eligible(k,t)
  if(!options.length||groups[group]>=2)continue
  const [name,pose,eq,note,isolated]=options[t.swaps[k]??0]||options[0]
  if(seen.has(name))continue
  const sets=t.sets[k]??(t.level==='Beginner'||(t.level!=='Advanced'&&['calf','hips','biceps','overhead','core'].includes(k))?1:2)
  list.push({k,group,pattern,name,pose,eq,note,sets,isolated,available:options.length})
  seen.add(name);groups[group]=(groups[group]||0)+1
 }
 // If a vertical pulling station is unavailable, the other back movement stays horizontal.
 return [warm,...list,...(t.kind==='Mixed'?[aerobic]:[]),cool]
}
function workoutControls(t=training){
 return '<div class="split">'+select('split','Routine split',Object.entries(splits),t.split)+select('phase','Session',phases[t.split].map((s,i)=>[i,s]),t.phase)+'</div><p class="fine">'+(t.split==='full'?'FBEOD · Alternate A and B, leaving a rest day between sessions.':t.split==='upper'?'Alternate upper and lower days, with recovery days as needed.':'Push pairs with quads. Pull pairs with hamstrings. Allow time for recovery.')+'</p>'
}
function trainingFields(t,brief=false){
 const selectOne=(key,title,list)=>select(key,title,list.map(v=>[v,v]),t[key])
 return '<div class="split">'+select('place','Where',[['Home','At home'],['Gym','At my gym']],t.place)+select('levelTrain','Experience',levels.map(v=>[v,v]),t.level)+'</div>'+
 workoutControls(t)+'<div class="split">'+selectOne('kind','Training style',['Strength','Calisthenics','Aerobic','Mixed'])+select('mins','Time available',durationChoices(t),t.mins)+selectOne('figure','Exercise guide',guides)+selectOne('unit','Weight unit',['lb','kg'])+'</div>'+
 select('effort','Last set effort',[['easy','Leave 2–3 good reps'],['hard','Leave 1–2 good reps'],['limit','Advanced · optional technical failure on isolation machines']],t.effort)+
 '<h3>Home equipment</h3><div class="checks">'+[4,11,19,20].map(i=>check('home',i,machines[i],t.homeGear.includes(i))).join('')+'</div><p class="fine">Confirm your club’s machines under Workouts. Calisthenics uses bodyweight. No time limit keeps the full routine and lets you rest at your own pace. Cardio defaults to 30 minutes of intervals.</p>'
}
function readRoutine(d){
 const val=k=>d.get(k),level=val('levelTrain')
 return {place:val('place'),kind:val('kind'),split:val('split'),phase:+val('phase'),level,figure:val('figure'),unit:val('unit'),mins:+val('mins'),homeGear:d.getAll('home').map(Number),effort:val('effort')==='limit'&&level!=='Advanced'?'easy':val('effort')}
}
function applyRoutine(d){
 const next=readRoutine(d)
 const changed=['place','kind','split','phase','level','mins','homeGear'].some(k=>String(training[k])!==String(next[k]))
 if(changed){PaceWeek.clearChecks();training.done=[];training.swaps={};training.sets={}}
 Object.assign(training,next)
 Journal.persist()
}
function setupRoutine(t=training){
 modal('Personalize your routine','<form id="routinePrefs">'+trainingFields(t)+submit('Build routine')+'</form>')
}
function updatePhaseOptions(f){
 f.elements.phase.innerHTML=options(phases[f.elements.split.value].map((s,i)=>[i,s]),0)
}
function workoutAdjust(k){
 const v=routine().find(o=>o.k===k)
 if(!v)return
 modal(v.group+' · exercise',exerciseArt(v.pose,v.name,true)+motionButtons()+'<form id="lift" data-key="'+k+'">'+select('option','Available variations',eligible(k).map(([name],i)=>[i,name]),training.swaps[k]??0)+'<p class="fine" id="liftcue">'+v.note+'</p>'+select('sets','Working sets',[[1,'1 set'],[2,'2 sets']],v.sets)+'<p class="fine">'+v.pattern+'. These variations use the equipment you selected. Warm-up sets are separate.</p>'+submit('Apply to session')+'</form>')
}
// Original instructional schematics. Each pose specifies joints, support surfaces and a movement arrow.
const poses={
 kneepush:[82,47,69,54,48,72,30,94,9,95,28,91,12,92,68,73,69,94,'M88 80V57'],
 dbrow:[70,34,56,39,30,60,42,76,37,95,52,76,48,96,39,37,50,55,'M74 76V47'],
 bird:[82,52,68,58,39,58,37,79,17,81,23,55,6,53,68,75,68,95,'M85 78V61'],
 stand:[46,18,46,30,45,59,44,76,42,96,64,76,68,96,48,46,50,61],
 squat:[49,26,46,39,33,63,61,66,54,94,72,66,65,94,63,41,82,40,'M22 32V56'],
 split:[53,21,49,34,45,60,71,64,73,94,27,86,10,94,57,49,57,63,'M21 39V66'],
 hinge:[71,39,58,41,31,57,41,76,39,96,49,76,46,96,60,58,60,76,'M82 65V34'],
 row:[67,34,54,39,28,60,41,76,39,96,51,76,48,96,37,38,51,55,'M72 73L66 48','M21 65L67 34'],
 presslegs:[21,44,26,57,39,81,48,54,70,59,55,60,75,61,31,70,49,71,'M61 45L83 27','M15 46L32 86H64M68 48L84 74'],
 extend:[27,17,28,30,29,59,56,60,83,51,55,65,79,59,22,47,29,64,'M73 80Q88 73 88 55','M19 23V69H60V99'],
 curlleg:[27,17,28,30,29,59,56,60,43,86,63,64,47,90,23,47,29,64,'M83 70Q67 95 50 92','M19 23V69H60V99'],
 bridge:[15,79,29,80,48,67,70,53,87,90,66,60,78,90,43,88,57,91,'M79 73H95'],
 calf:[48,13,48,26,48,55,48,73,52,90,56,73,58,90,60,42,74,38,'M24 78V49','M79 16V96'],
 side:[14,72,26,77,51,80,71,62,90,42,71,82,92,83,20,91,31,92,'M93 72V50'],
 inner:[14,72,26,77,51,80,71,72,90,62,64,63,73,93,20,91,31,92,'M91 89V71'],
 abduct:[52,16,52,29,52,58,25,69,24,93,78,69,79,93,34,42,31,61,'M40 60L17 56M64 60L87 56','M32 69H71'],
 adduct:[52,16,52,29,52,58,40,69,39,93,62,69,63,93,34,42,31,61,'M12 60L35 58M91 60L69 58','M32 69H71'],
 chest:[30,16,30,29,32,61,59,62,62,95,51,68,53,95,47,34,66,29,'M63 17H87','M20 20V69H53V98'],
 floor:[17,78,32,80,59,81,73,59,88,92,79,65,94,92,33,61,32,41,'M53 62V35'],
 pushup:[84,52,69,56,43,70,25,79,10,89,22,80,12,89,66,74,68,92,'M87 85V65'],
 wall:[69,19,62,32,50,59,40,76,33,95,46,76,38,95,75,45,88,28,'M78 59L59 51','M91 6V97'],
 incline:[22,34,31,45,50,73,72,73,79,94,65,76,69,94,44,29,48,11,'M61 45L75 20','M10 33L42 81H72'],
 fly:[48,18,48,31,48,59,40,76,35,95,62,76,70,95,64,33,80,27,'M89 58L82 34'],
 seatedrow:[32,22,33,35,31,65,56,60,83,78,59,67,82,86,18,48,40,50,'M86 31H54','M15 73H51M43 50H95V89'],
 lat:[40,28,40,40,40,67,64,67,67,94,57,72,60,94,62,47,56,24,'M77 22V50','M15 20H68M40 20V3M27 75H58'],
 pullup:[46,22,46,34,46,61,52,80,33,89,61,76,42,87,69,31,62,9,'M20 61V27','M12 8H91'],
 prone:[81,75,66,79,41,83,25,83,7,85,21,88,7,91,47,63,64,49,'M82 66V42'],
 curl:[46,18,46,30,45,59,44,76,42,96,57,76,62,96,48,49,65,34,'M77 59Q83 40 71 25'],
 down:[46,18,46,30,45,59,44,76,42,96,57,76,62,96,50,49,58,66,'M79 44V70','M58 65L84 4'],
 over:[40,29,40,40,40,66,33,80,30,96,53,80,57,96,33,19,19,28,'M62 36V10'],
 raise:[50,18,50,30,50,59,43,77,40,96,60,77,62,96,68,35,87,32,'M77 61Q91 52 91 37'],
 raisehome:[14,72,26,77,51,80,71,82,92,83,71,87,92,90,35,59,39,41,'M64 54L50 38'],
 bug:[19,81,32,83,58,82,58,56,82,57,73,79,96,82,31,65,28,46,'M93 58V74'],
 march:[50,17,49,29,49,57,51,76,45,94,72,53,71,75,30,45,44,54,'M86 71V46'],
 walk:[51,17,49,29,49,57,36,76,19,93,64,73,76,94,60,45,71,56],
 cycle:[57,25,46,36,31,60,57,62,55,87,50,73,43,91,57,49,74,42,'M76 58Q91 76 77 86','M19 66H39M30 66V95M72 42L81 95H15']
}
function workouts(){
 const t=training,items=routine(),finished=items.every((_,i)=>t.done.includes(i)),tot={},lifts=items.filter(m=>m.k)
 for(const m of lifts)tot[m.group]=(tot[m.group]||0)+m.sets
 const selects=(name,label,vals)=>select(name,label,vals.map(v=>[v,v]),t[name])
 const summaryText=t.effort==='easy'?'Leave 2–3 good reps in reserve.':t.effort==='hard'?'Finish with 1–2 clean reps left.':'Experienced lifters can stop at technical failure on the last set of a marked isolation machine. Keep 1–2 reps in reserve elsewhere.'
 return heading('Your workout','Choose a split, then adapt it to your equipment.',btn('coach:training',ic('spark')+'Ask Pace AI','btn coach-cta')+btn('routinePrefs',ic('tune')+'<span>Customize</span>','btn dark'))+
 PaceWeek.bar(true)+Journal.bar()+(PaceWeek.rest()?PaceWeek.restView():'<div class="layout workout"><section><div class="session"><span class="eyebrow">'+placeName()+' · '+t.level+' · '+trainingTime(t)+'</span><h2>'+routineName()+'</h2><button type="button" class="btn focus-launch" data-focus="start">'+ic('Workouts',18)+(finished?'Review workout':t.done.length?'Resume workout':'Start workout')+ic('arrow',17)+'</button><span>'+(finished?'Session complete':t.done.length+' of '+items.length+' blocks done')+'</span><div class="track"><i style="width:'+t.done.length*100/items.length+'%"></i></div></div>'+
 (lifts.length?'<div class="lifting"><div class="between"><h3>Working sets</h3>'+btn('phase','Next session '+ic('next',15),'textbtn')+'</div><div class="chips">'+Object.entries(tot).map(([k,n])=>'<span>'+k+' · '+n+'</span>').join('')+'</div><p class="fine">Direct sets by primary muscle. Compound lifts also work other muscles. '+summaryText+' Rest long enough to repeat with good form. Reps are per side when applicable.</p></div>':'')+
 items.map((m,i)=>'<article class="exercise liftrow">'+(m.k?'<button type="button" data-do="lift:'+m.k+'" aria-label="See '+m.name+' diagram">'+exerciseArt(m.pose,m.name)+'</button>':exerciseArt(m.pose,m.name))+'<div><label><input type="checkbox" data-exercise="'+i+'" '+(t.done.includes(i)?'checked':'')+'><b>'+m.name+'</b></label><span class="dose">'+(m.k?dose(m)+' · '+m.group:m.time+' minutes')+'</span><small>'+(m.k?m.pattern+' · ':'')+m.note+(m.isolated&&t.effort==='limit'?' Last set only · stop when form would break.':'')+'</small>'+(m.k?Journal.row(m):'')+'</div></article>').join('')+
 btn('again',ic('refresh',16)+'Reset progress','textbtn')+'</section><aside><section class="panel"><div class="between"><h2>Routine settings</h2>'+btn('gyms','Find a gym','textbtn')+'</div><div id="train">'+
 select('split','Split',Object.entries(splits),t.split)+select('phase','Session',phases[t.split].map((x,i)=>[i,x]),t.phase)+
 selects('level','Experience',levels)+selects('figure','Guide figure',guides)+selects('place','Where',['Home','Gym'])+selects('kind','Workout style',['Strength','Calisthenics','Aerobic','Mixed'])+select('mins','Time available',durationChoices(t),t.mins)+
 (t.place==='Gym'?select('gym','Gym',gyms.map((r,i)=>[i,r[0]+' · '+r[2]]).slice(0,Math.max(25,t.gym+1)),t.gym)+'<p class="fine">'+gearSummary(t.gym)+'</p>'+btn('gear:'+t.gym,ic('tune')+'Check equipment','btn subtle wide'):btn('routinePrefs','Equipment & effort','btn subtle wide'))+
 '</div></section><section class="panel"><h3>Training notes</h3><p class="fine">FBEOD means full body every other day. Alternate A and B. Shorter sessions prioritize the first patterns. Exercises without suitable equipment are skipped. Choose a load you control. Technical failure means another clean rep is no longer possible. It is optional. Stop for pain or dizziness. Ask a trainer for setup help.</p><div class="links">'+ext('https://acsm.org/resistance-training-guidelines-update-2026/','ACSM guidance')+ext(refs.nhs,'Exercise guide')+'</div></section></aside></div>')
}

