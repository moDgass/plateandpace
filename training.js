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
// Append only. Gym inventories and saved sessions use these numeric IDs.
PP.machines[13]='Seated leg curl'
PP.machines.push('Barbell & plates','Hack squat','Pec deck / chest fly','Standing leg curl','Single-leg extension','Seated calf raise','Decline bench','Ab crunch machine','Rotary torso machine','Chest-supported row machine','Shoulder press machine','Preacher bench','Dip bars','Weight belt & plates','Close-grip handle','Lying leg curl','Incline chest press machine','Preacher curl machine','Lateral raise machine','Assisted pull-up / dip','Rope attachment','Plate-loaded high row','Cable crossover','Biceps curl machine','Triceps extension machine','Horizontal leg press','Standing calf raise','Dual pulley row','Belt squat','Pendulum squat')
PP.machines.push('Kettlebells','Stair climber')
// Match branch URLs and coordinates together. A chain name alone says
// nothing about which machines the member actually has access to.
const PaceClubs=(()=>{
 const profiles={
 "pf3477": {
  "name": "Planet Fitness",
  "street": "3477 W 3rd St",
  "short": "W 3rd St",
  "city": "Bloomington",
  "state": "IN",
  "zip": "47404",
  "latitude": 39.162546,
  "longitude": -86.578202,
  "sourceId": "node/5754954598",
  "url": "https://www.planetfitness.com/gyms/bloomington",
  "listed": [
   0,
   1,
   2,
   3,
   4,
   5,
   10,
   14,
   21,
   52
  ],
  "examples": [
   6,
   18,
   20,
   22,
   51
  ],
  "more": [
   0,
   4,
   5,
   8,
   9,
   10,
   11,
   12,
   13,
   14,
   15,
   16
  ],
  "asOf": "2026-12-31"
 },
 "af2822": {
  "name": "Anytime Fitness",
  "street": "2894 E 3rd St, Ste 160",
  "short": "E 3rd St",
  "city": "Bloomington",
  "state": "IN",
  "zip": "47401",
  "latitude": 39.1621,
  "longitude": -86.4965,
  "sourceId": "/gyms/2822/",
  "url": "https://www.anytimefitness.com/locations/bloomington-indiana-2822",
  "listed": [
   0,
   1,
   2,
   3,
   4,
   5,
   20,
   21,
   51,
   52
  ],
  "examples": [],
  "more": [
   0,
   2,
   3,
   4,
   5,
   6,
   7
  ],
  "asOf": "2026-12-31"
 },
 "af5471": {
  "name": "Anytime Fitness",
  "street": "4264 N Cypress Ln",
  "short": "Cypress Ln · Ellettsville",
  "city": "Bloomington",
  "state": "IN",
  "zip": "47404",
  "latitude": 39.2141,
  "longitude": -86.5901,
  "sourceId": "/gyms/5471/",
  "url": "https://www.anytimefitness.com/locations/bloomington-indiana-5471",
  "listed": [
   0,
   1,
   2,
   3,
   4,
   5,
   20,
   21,
   51,
   52
  ],
  "examples": [],
  "more": [
   3,
   4,
   5,
   6,
   7
  ],
  "asOf": "2026-12-31"
 }
}
 const details=["Plate-loaded equipment","Cable crossover","Spin bikes","Suspension trainer","Battle ropes","Medicine balls","Plyometric boxes","Multi-function rack","Recumbent bike","Upright bike","Recumbent stepper","Arc trainer","Arm ergometer","Selectorized machines","Stretching room","Supine bench press","Bodyweight machines"]
 const cardio=n=>n<4||n===52
 const sameKit=(a,b)=>a.length===b.length&&a.every(v=>b.includes(v))
 function identify(row){
  if(row.type!=='Gyms')return
  const entry=Object.entries(profiles).find(([,c])=>row.name===c.name&&
   Math.abs(row.xy[0]-c.latitude)<.002&&Math.abs(row.xy[1]-c.longitude)<.002&&
   (row.link===c.url||row.link==='https://www.openstreetmap.org/'+c.sourceId||
    row.link?.startsWith('https://www.anytimefitness.com'+c.sourceId)))
  if(!entry)return
  const [key,c]=entry
  Object.assign(row,{link:c.url,osm:false,street:c.street,town:c.city,state:c.state,
   addr:c.street+', '+c.city+', '+c.state+' '+c.zip,profile:key,gear:[...c.listed]})
 }
 async function load(){
  const live='https://plateandpace.pages.dev'
  if(![live,'https://modgass.github.io'].includes(location.origin))return
  const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),10000)
  try{
   const r=await fetch(live+'/api/gym-equipment',{signal:ctrl.signal,credentials:'omit',referrerPolicy:'no-referrer',redirect:'error'})
   if(!r.ok||!r.headers.get('content-type')?.includes('application/json'))return
   const data=await r.json()
   const codes=(a,max)=>Array.isArray(a)&&a.length<=max&&a.every(n=>Number.isInteger(n)&&n>=0&&n<max)&&new Set(a).size===a.length
   if(data?.schema!==1)return
   for(const [id,c] of Object.entries(profiles)){
    const item=data.clubs?.[id]
    if(!item||!['checked','cached'].includes(item.status)||!/^\d{4}-\d\d-\d\d$/.test(item.asOf)||item.asOf<c.asOf||
     !(Date.parse(item.asOf)<=Date.now()+86400000)||!codes(item.listed,53)||item.listed.length<5||
     !codes(item.examples,53)||!codes(item.more,details.length)||item.examples.some(i=>item.listed.includes(i)))continue
    const {listed,examples,more,asOf}=item
    Object.assign(c,{listed,examples,more,asOf})
    for(const [idx,g] of PP.gyms.entries()){
     if(g[8]!==id)continue
     // Keep a workout already under way stable. Changes remain available
     // via Use club list, even if the user has previously removed a lift.
     if(training.place==='Gym'&&training.gym===idx&&!training.gear[idx]&&!sameKit(g[6],listed))training.gear[idx]=g[6].slice()
     g[6]=listed.slice()
    }
   }
  }catch{}finally{clearTimeout(timer)}
 }
 const get=id=>Object.hasOwn(profiles,id)?profiles[id]:null
 const summary=(c,gear)=>sameKit(c.listed,gear)?gear.length+' preselected from the club list':gear.length+' selected · customized'
 const note=c=>'Club page checked '+new Date(c.asOf+'T12:00:00Z').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'})
 function picker(id,field,gear){
  const c=get(id)
  if(!c)return kitPicker(field,gear)
  const tags=gear.map(i=>'<span>'+machines[i]+'</span>').join('')
  const extra=c.more.length?'<details class="club-more"><summary>Other features listed</summary><p>'+c.more.map(i=>details[i]).join(' · ')+'. Includes equipment categories and examples. These don’t add specific exercises.</p></details>':''
  return '<section class="club-panel" data-branch="'+id+'">'+
   '<div class="club-head">'+ic('check',18)+'<b aria-live="polite" data-club-count>'+summary(c,gear)+'</b></div>'+
   '<div class="club-tags" data-club-tags>'+tags+'</div>'+
   '<div class="club-source">'+ext(c.url,'Official club page')+'<span>'+note(c)+'</span></div>'+
   '<p>Ready to plan. You can remove a machine if it’s busy, out of service or missing. The club’s list may be incomplete.</p>'+
   (c.examples.length?'<div class="club-examples"><b>Confirm before adding</b><p>This club shows these as examples. Tap only the ones you’ve seen.</p>'+
    c.examples.map(i=>'<button type="button" data-club-extra="'+i+'" aria-pressed="'+gear.includes(i)+'">'+machines[i]+'</button>').join('')+'</div>':'')+
   extra+'<button type="button" class="textbtn" data-restore-club>Use club list</button>'+
   '<details class="club-edit"><summary>Edit all equipment</summary>'+kitPicker(field,gear)+'</details></section>'
 }
 function update(panel){
  const c=get(panel.dataset.branch)
  const ids=[...panel.querySelectorAll('input[type=checkbox]:checked')].map(el=>+el.value)
  panel.querySelector('[data-club-count]').textContent=summary(c,ids)
  const tags=panel.querySelector('[data-club-tags]')
  tags.replaceChildren(...ids.map(n=>{const e=document.createElement('span');e.textContent=machines[n];return e}))
  for(const b of panel.querySelectorAll('[data-club-extra]'))b.setAttribute('aria-pressed',String(ids.includes(+b.dataset.clubExtra)))
 }
 document.addEventListener('click',e=>{
  const b=e.target.closest('[data-restore-club],[data-club-extra]')
  if(!b)return
  const panel=b.closest('[data-branch]'),inputs=panel.querySelectorAll('input[type=checkbox]')
  const c=get(panel.dataset.branch)
  if(b.hasAttribute('data-restore-club')){
   for(const input of inputs)input.checked=c.listed.includes(+input.value)
  }else{
   const input=panel.querySelector('input[value="'+b.dataset.clubExtra+'"]')
   if(!input)return
   input.checked=!input.checked
  }
  panel.querySelector('[data-kit-search]').value=''
  inputs[0].dispatchEvent(new Event('input',{bubbles:true}))
 })
 return {load,get,cardio,identify,picker,summary,update}
})()
const kitSections=[
 ['Free weights & supports',[4,21,5,10,11,27,32,19,33,34,40,20,51]],
 ['Cables & attachments',[14,43,41,35,48]],
 ['Chest & shoulders',[7,23,37,31,39]],
 ['Back & arms',[15,30,8,42,9,38,44,45]],
 ['Legs & calves',[6,46,22,49,50,12,25,13,24,36,16,17,18,26,47]],
 ['Core',[28,29]],['Cardio',[0,1,2,3,52]]
]
function kitPicker(name,selected){
 const preset=selected.length?selected:[]
 return '<div class="pp-kit"><div class="between"><strong data-kit-count>'+preset.length+' selected</strong><div>'+['Essentials','All','Clear'].map(label=>'<button type="button" class="textbtn" data-kit="'+label+'">'+label+'</button>').join(' ')+'</div></div>'+
 '<p class="fine">Presets are suggestions. Only leave equipment you can use checked. A cable station includes a standard handle.</p><input aria-label="Search equipment" type="search" placeholder="Find a machine or attachment" data-kit-search>'+
 kitSections.map(([title,ids])=>'<fieldset><legend>'+title+'</legend><div class="checks">'+ids.map(i=>check(name,i,machines[i],preset.includes(i))).join('')+'</div></fieldset>').join('')+'</div>'
}
function onKit(e){
 const box=e.target.closest('.pp-kit')
 if(!box)return
 const act=e.target.closest('[data-kit]')?.dataset.kit
 if(e.type==='click'&&!act)return
 const inputs=[...box.querySelectorAll('input[type=checkbox]')]
 if(act){
  for(const input of inputs)input.checked=act==='All'||act==='Essentials'&&[0,1,4,6,7,8,9,10,11,12,13,14,16,17,18,23,31,35,41].includes(+input.value)
  box.querySelector('[data-kit-search]').value=''
 }
 const search=box.querySelector('[data-kit-search]').value.toLowerCase().trim()
 for(const input of inputs)input.closest('label').hidden=!machines[input.value].toLowerCase().includes(search)
 for(const section of box.querySelectorAll('fieldset'))section.hidden=!section.querySelector('label:not([hidden])')
 box.querySelector('[data-kit-count]').textContent=inputs.filter(i=>i.checked).length+' selected'
 const panel=box.closest('.club-panel')
 if(panel)PaceClubs.update(panel)
}
document.addEventListener('click',onKit)
document.addEventListener('input',onKit)
for(const [key,name,pose,equipment,cue,isolation] of [
 ['quad','Hack squat','hack',[22],'Set the stops first. Keep your back on the pad, feet flat and knees tracking over your toes.'],
 ['quad','Horizontal leg press','horizontal',[46],'Keep your hips against the seat. Push evenly and leave the knees soft.'],
 ['quad','Barbell back squat','squat',[5,21],'Set rack safeties with a coach. Brace and sit between your hips with your feet rooted.'],
 ['quad','Smith machine squat','squat',[10],'Set catches first. Align your stance with the track before releasing the bar.'],
 ['quad','Belt squat','squat',[49],'Attach the belt as instructed. Stand tall to release the catch and lower between your hips.'],
 ['quad','Pendulum squat','hack',[50],'Adjust the stops. Keep your shoulders against the pads through the arc.'],
 ['knee','Single-leg extension','extend',[25],'Align the working knee to the pivot. Straighten one leg smoothly, lower and switch sides.',true],
 ['hinge','Barbell Romanian deadlift','hinge',[21],'Start standing with a double overhand grip. Keep the bar close and hinge until your hamstrings stretch. Stand without leaning back.'],
 ['hinge','Smith machine Romanian deadlift','hinge',[10],'Set stops. Keep a soft knee, guide the bar close to your thighs and drive your hips through.'],
 ['curlleg','Standing leg curl','standingcurl',[24],'Brace your upper body on the pad. Keep the knees level. Curl one heel back and lower slowly. Switch sides.',true],
 ['curlleg','Lying leg curl','lyingcurl',[36],'Align the knees with the pivot and keep hips pressed down. Curl the pad toward the seat.',true],
 ['calf','Seated calf raise','seatedcalf',[26],'Set the thigh pad above your knees. Raise both heels, pause and lower slowly.',true],
 ['calf','Leg press calf raise','sledcalf',[6],'Use only a sled approved for calf work. Set stops, keep the forefeet secure and move at the ankles.',true],
 ['calf','Standing machine calf raise','calf',[47],'Stand under the pads. Press through both forefeet, pause and lower without bouncing.',true],
 ['chest','Machine chest fly','pec',[23],'Set the handles near chest height. Sweep the arms together without letting the upper arms travel behind you.',true],
 ['chest','Barbell bench press','bench',[5,11,21],'Set safety pins and use a spotter. Plant your feet, lower to the mid chest and press back up.'],
 ['chest','Smith machine bench press','bench',[10,11],'Set the stops and position the bench so the bar meets mid chest. Keep the shoulder blades stable.'],
 ['chest','Dumbbell bench press','bench',[4,11],'Plant both feet and bring the weights above the chest. Keep forearms vertical.'],
 ['chest','Cable chest fly','pec',[43],'Set the pulleys around chest height. Take a split stance, soften elbows and sweep hands together.'],
 ['incline','Smith machine incline press','incline',[10,11],'Set a low bench incline under the track. Set stops and lower toward the upper chest with straight wrists.'],
 ['incline','Incline barbell press','incline',[5,21,11],'Use rack safeties and a spotter. Lower toward the upper chest and press with wrists over elbows.'],
 ['incline','Incline machine press','incline',[37],'Set the seat so the handles start at the upper chest. Press up and forward.'],
 ['row','Chest-supported machine row','machineRow',[30],'Keep the chest on the pad and neck neutral. Draw elbows out and back, then reach forward slowly.'],
 ['row','Plate-loaded high row','highRow',[42],'Set the thigh pad. Pull the handles down and back as the chest stays on the pad.'],
 ['row','Dual pulley row','seatedrow',[48],'Sit tall with one handle in each hand. Pull toward the lower ribs and return slowly.'],
 ['vertical','Close-grip lat pulldown','lat',[9,35],'Use the narrow handle. Lead with your elbows toward your sides, keeping the chest tall.'],
 ['vertical','Wide-grip pull-up','pullup',[19],'Choose a comfortable grip just outside shoulder width. Pull elbows down without swinging. Lower slowly.'],
 ['vertical','Weighted wide-grip pull-up','pullup',[19,34],'First master controlled pull-ups. Secure a small load to a rated belt. Pull elbows down and avoid swinging.'],
 ['vertical','Assisted pull-up','pullup',[40],'Select support before stepping on. Keep the knee pad controlled and pull elbows down.'],
 ['biceps','Dumbbell preacher curl','preacher',[4,32],'Rest the upper arm on the pad. Curl one weight without lifting your shoulder. Switch sides.'],
 ['biceps','Machine preacher curl','preacher',[38],'Align elbows with the pivot and curl without bouncing at the bottom.',true],
 ['biceps','Biceps curl machine','preacher',[44],'Set the arm pad under the elbows and keep the upper arms still as you curl.',true],
 ['triceps','Single-arm cable pressdown','down',[14],'Set one handle high. Keep the working elbow by your ribs and extend straight down. Switch sides.'],
 ['triceps','Rope pressdown','down',[14,41],'Clip the rope high. Keep shoulders still and separate the ends at the bottom.'],
 ['triceps','Triceps extension machine','tricepsMachine',[45],'Match elbow and pivot. Straighten your arms while the upper arms stay on the pad.',true],
 ['overhead','Parallel-bar dip','dip',[33],'Use stable bars. Lower only as far as comfortable, keeping shoulders controlled. Press back up without swinging.'],
 ['overhead','Weighted dip','dip',[33,34],'Master the unweighted dip first. Secure a light load on a rated belt. Lower within comfortable shoulder range and press up.'],
 ['overhead','Assisted dip','dip',[40],'Set assistance before mounting. Control the support pad and avoid a deep shoulder stretch.'],
 ['shoulder','Machine shoulder press','pressUp',[31],'Set handles near shoulder height. Keep your ribs down while pressing overhead.'],
 ['shoulder','Smith machine shoulder press','pressUp',[10,11],'Use an upright bench and stops. Set up so the bar clears your face. Press in front of your head.'],
 ['shoulder','Lateral raise machine','raise',[39],'Center elbows on the pads and raise them out to the sides, keeping the shoulders down.',true],
 ['core','Kneeling cable crunch','crunch',[14],'Use a high pulley. Kneel facing the stack and hold the handle near your head. Curl ribs toward pelvis, keeping hips quiet.'],
 ['core','Standing cable crunch','standingAbs',[14],'Brace with knees slightly bent. Hold the high cable by your shoulders. Curl the ribs down without pulling on the neck.'],
 ['core','Machine crunch','machineAbs',[28],'Adjust the chest pad and brace feet. Exhale as you bring the ribs toward the pelvis. Return slowly.',true],
 ['core','Weighted decline sit-up','decline',[27,4],'Secure the feet. Start unloaded, then hold a light dumbbell at the chest. Curl up without pulling on the neck.'],
 ['core','Machine oblique rotation','twist',[29],'Secure the pelvis and choose a light resistance. Rotate smoothly in a short pain-free arc. Repeat on both sides.',true],
 ['core','Dumbbell side bend','bend',[4],'Stand tall with one dumbbell. Lower a short distance to the side without twisting, then return upright. Switch sides.']
])patterns[key][2].push([name,pose,equipment,cue,isolation])
patterns.quad[2].push(['Kettlebell goblet squat','squat',[51],'Hold the sides of the handle at chest height. Keep your feet planted and knees tracking over your toes. Stand tall without leaning back.'])
const rotations=[['same','Repeat the same lifts'],['ab','Alternate A / B'],['abc','Rotate A / B / C']]
const rotationChoices=t=>Array.from('ABC').slice(0,cycleSize(t)).map((v,i)=>[i,'Version '+v])
const rotationSelect=t=>'<div class="pp-cycle" '+(t.kind==='Aerobic'?'hidden':'')+'>'+select('variation','Exercise rotation',rotations,t.variation||'same')+'<div data-first-rotation '+(cycleSize(t)<2?'hidden':'')+'>'+select('offset','Start this week with',rotationChoices(t),t.offset||0)+'</div></div>'
const sessionSelect=t=>'<div data-phase-select '+(t.split==='full'?'hidden':'')+'>'+select('phase','Session',phases[t.split].map((s,i)=>[i,s]),t.phase)+'</div>'
document.addEventListener('change',e=>{
 const f=e.target.closest('form,#train'),box=f?.querySelector('.pp-cycle')
 if(!box)return
 if(e.target.name==='kind')box.hidden=e.target.value==='Aerobic'
 if(e.target.name==='split'&&f.querySelector('[data-phase-select]'))f.querySelector('[data-phase-select]').hidden=e.target.value==='full'
 if(e.target.name==='variation'){
  const choices=rotationChoices({variation:e.target.value})
  box.querySelector('[name=offset]').innerHTML=options(choices,0)
  box.querySelector('[data-first-rotation]').hidden=choices.length===1
 }
})
const gymStrength=t=>t.place==='Gym'&&t.kind!=='Calisthenics'&&t.kind!=='Aerobic'
const cycleSize=t=>t.variation==='abc'?3:t.variation==='ab'?2:1
const visit=t=>((t.visit||0)+(t.offset||0))%cycleSize(t)
const swapKey=(k,t)=>cycleSize(t)>1?k+'_'+visit(t):k
const muscleGroup=(k,name)=>k==='hips'?(/adduction/i.test(name)?'Adductors':'Abductors'):patterns[k][0]
function slotLabel(k,name){
 if(k==='hips')return /adduction/i.test(name)?'Inner thigh · hip adduction':'Outer hip · hip abduction'
 if(k==='core')return /rotation/i.test(name)?'Trunk rotation':/crunch|sit-up/i.test(name)?'Trunk flexion':/bend/i.test(name)?'Lateral flexion':'Trunk stability'
 if(k==='overhead'&&/dip/i.test(name))return 'Parallel-bar press · triceps & chest'
 if(k==='chest'&&/fly/i.test(name))return 'Horizontal adduction'
 if(k==='shoulder'&&/press/i.test(name))return 'Vertical press'
 return patterns[k][1]
}
function eligible(k,t=training){
 const gym=gymStrength(t),gear=t.kind==='Calisthenics'?[]:t.place==='Gym'?(t.gear[t.gym]??gyms[t.gym]?.[6]??[]):t.homeGear
 const options=patterns[k][2].filter(x=>x[2].every(n=>gear.includes(n))&&(!gym||x[2].length&&x[0]!=='Staggered dumbbell hinge'&&!x[2].includes(20)))
 if(gym)return options
 const preferred=t.level==='Beginner'?['Wall push-up','Chair squat','Heel slide','Alternating heel tap','Supported split squat']:t.level==='Advanced'?['Reverse lunge','Push-up','Bird dog']:[]
 return options.sort((a,b)=>Number(preferred.includes(b[0])&&(b[2].length||!options.some(o=>o[2].length)))-Number(preferred.includes(a[0])&&(a[2].length||!options.some(o=>o[2].length))))
}
// Movement order stays stable for saved swaps. Rotation chooses a default for each visit.
const dayPicks={
 chest:[/machine chest press|dumbbell bench/i,/chest fly/i,/^barbell bench|smith machine bench/i],
 incline:[/incline dumbbell/i,/smith machine incline/i,/smith machine incline|incline barbell/i],
 row:[/t-bar/i,/chest-supported machine/i,/high row|seated row/i],
 vertical:[/^lat pulldown/i,/close-grip/i,/wide-grip pull-up/i],
 biceps:[/^dumbbell curl/i,/^cable curl/i,/preacher/i],
 triceps:[/^cable pressdown/i,/single-arm/i,/rope/i],
 overhead:[/overhead cable/i,/dip/i,/overhead dumbbell/i],
 shoulder:[/^dumbbell lateral/i,/machine shoulder press/i,/cable lateral/i],
 quad:[/^leg press/i,/hack squat/i,/horizontal leg|pendulum|leg press/i],
 hinge:[/^barbell/i,/^dumbbell romanian/i,/smith machine/i],
 knee:[/^leg extension/i,/single-leg/i,/^leg extension/i],
 curlleg:[/seated/i,/standing/i,/lying/i],
 calf:[/^machine calf/i,/seated/i,/leg press calf/i],
 hips:[/abduction/i,/adduction/i,/abduction/i],
 core:[/kneeling cable/i,/machine crunch|decline/i,/standing cable|oblique/i]
}
function pickLift(k,t,choices,selected){
 const manual=t.swaps[swapKey(k,t)]
 if(choices[manual])return choices[manual]
 const v=visit(t)
 if(!gymStrength(t))return choices[v%choices.length]
 const i=k==='core'&&t.split==='upper'?(v*2+t.phase)%4:v
 const fly=selected.some(m=>m.k==='chest'&&/fly/i.test(m.name))
 const canDip=fly&&t.level!=='Beginner'
 let pool=choices
 if(k==='overhead')pool=choices.filter(o=>o[1]!=='dip'||canDip||fly&&o[0]==='Assisted dip')
 if(k==='shoulder'&&!fly&&selected.some(m=>m.k==='chest'||m.k==='incline'))pool=choices.filter(o=>o[1]!=='pressUp')
 if(k==='core'){
  const order=[/Kneeling/,/Machine crunch/,/Standing cable/,/decline|oblique/]
  const found=pool.find(o=>order[i].test(o[0]))
  if(found)return found
 }
 if(k==='vertical'&&v===2&&t.level==='Advanced'||k==='overhead'&&canDip&&v===1&&t.level==='Advanced'){
  const weighted=pool.find(o=>o[0].startsWith('Weighted'))
  if(weighted)return weighted
 }
 if(t.level==='Beginner'){
  const light=pool.filter(o=>!/^Weighted |^Barbell |^Wide-grip |^Pull-up$|^Parallel-bar/.test(o[0]))
  if(light.length)pool=light
 }
 return pool.find(o=>dayPicks[k][i]?.test(o[0]))||pool[i%pool.length]
}
function warmup(t){
 const upper=t.split==='upper'&&!t.phase,lower=t.split==='upper'&&t.phase
 const drills=upper?['8 small-to-large arm circles each way','8 wall slides with relaxed shoulders','6 gentle upper-back rotations per side']:
 lower?['8 ankle rocks per side with heels down','8 slow hip hinges','8 comfortable squats and 5 reverse steps per side']:
 ['8 shoulder circles each way','8 ankle rocks per side','8 hip hinges and 6 easy squats']
 return {name:'Warm up',pose:'walk',time:5,note:'Walk or cycle easily for 2 minutes. '+(t.kind==='Aerobic'?'Gradually increase the pace for another 3 minutes.':drills.join(' · ')+'. Add light practice sets before your first big lift. Allow extra time as needed.')}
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
 return t.kind==='Aerobic'?'Cardio intervals':(t.split==='full'?'Full body':phases[t.split][t.phase])+(cycleSize(t)>1?' '+('ABC'[visit(t)]):'')+(t.kind==='Mixed'?' + cardio':'')
}
function routine(t=training){
 const indices=t.place==='Gym'?(t.gear[t.gym]??gyms[t.gym]?.[6]??[]):[],cardio=indices.find(PaceClubs.cardio)
 const aerobic={name:machines[cardio]||'Brisk marching',pose:['march','cycle','march','seatedrow'][cardio]||'march',note:'Alternate an easy minute with a slightly brisker minute. Keep a conversational pace.',time:t.kind==='Aerobic'?(t.mins||38)-8:6}
 const warm=warmup(t)
 const cool={name:'Cool down',pose:'walk',note:'Walk easily and let your breathing settle.',time:3}
 if(t.kind==='Aerobic')return [warm,aerobic,cool]
 const cap=t.mins?Math.max(1,Math.floor((t.mins-8-(t.kind==='Mixed'?6:0))/4)):Infinity
 const list=[],seen=new Set(),groups={}
 const fullOrders=[
  ['quad','chest','row','hinge','shoulder','biceps','triceps','calf','core'],
  ['quad','row','chest','curlleg','hinge','overhead','vertical','shoulder','core'],
  ['hinge','chest','vertical','quad','row','shoulder','triceps','biceps','calf','core']
 ]
 const order=t.split==='full'?fullOrders[visit(t)]:t.split!=='upper'?sessions[t.split][t.phase]:t.phase?['quad','hinge','curlleg','knee','calf','hips','core']:['chest','row','overhead','incline','vertical','biceps','triceps','shoulder','core']
 for(const k of order){
  const options=eligible(k,t)
  if(!options.length)continue
  const choice=pickLift(k,t,options,list)
  if(!choice)continue
  const [name,pose,eq,note,isolated]=choice
  const group=muscleGroup(k,name),pattern=slotLabel(k,name)
  if(seen.has(name)||groups[group]>=2)continue
  const sets=t.sets[k]??(t.level==='Beginner'||(t.level!=='Advanced'&&['calf','hips','biceps','overhead','core'].includes(k))?1:2)
  list.push({k,group,pattern,name,pose,eq,note,sets,isolated,available:options.length})
  seen.add(name);groups[group]=(groups[group]||0)+1
 }
 if(t.split==='upper'&&!t.phase){
  const dip=list.some(m=>m.pose==='dip')
  if(dip&&list.some(m=>m.k==='chest')&&list.some(m=>m.k==='incline'))list.splice(list.findIndex(m=>m.k==='incline'),1)
  const priority=dip?['overhead','row','chest','vertical','incline','biceps','triceps','shoulder','core']:sessions.upper[0]
  list.sort((a,b)=>priority.indexOf(a.k)-priority.indexOf(b.k))
 }
 list.splice(cap)
 return [warm,...list,...(t.kind==='Mixed'?[aerobic]:[]),cool]
}
function workoutControls(t=training){
 return '<div class="split">'+select('split','Routine split',Object.entries(splits),t.split)+sessionSelect(t)+'</div>'+rotationSelect(t)+'<p class="fine">'+(t.split==='full'?'FBEOD · Leave a rest day between full-body sessions. A rotation advances at each workout.':t.split==='upper'?'Alternate upper and lower days, with recovery days as needed.':'Push pairs with quads. Pull pairs with hamstrings. Allow time for recovery.')+'</p>'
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
 return {offset:+val('offset')||0,variation:val('variation')||'same',place:val('place'),kind:val('kind'),split:val('split'),phase:+val('phase'),level,figure:val('figure'),unit:val('unit'),mins:+val('mins'),homeGear:d.getAll('home').map(Number),effort:val('effort')==='limit'&&level!=='Advanced'?'easy':val('effort')}
}
function applyRoutine(d){
 const next=readRoutine(d)
 const changed=['place','kind','split','phase','level','mins','homeGear','variation','offset'].some(k=>String(training[k])!==String(next[k]))
 if(next.split!==training.split)training.visit=0
  if(changed){PaceWeek.clearChecks();training.done=[];training.swaps={};training.sets={}}
 Object.assign(training,next)
 if(changed&&PaceWeek.active())training.visit=PaceWeek.sessionVisit(training)
 Journal.persist()
}
function setupRoutine(t=training){
 modal('Personalize your routine','<form id="routinePrefs">'+trainingFields(t)+submit('Build routine')+'</form>')
}
function updatePhaseOptions(f){
 f.elements.phase.innerHTML=options(phases[f.elements.split.value].map((s,i)=>[i,s]),0)
}
function studioSteps(name,pose,note,cue){
 const bar=/barbell|smith/i.test(name),one=/single/i.test(name)
 const steps={
  bench:[bar?(/smith/i.test(name)?'Set the safety stops. Line up the bench so the bar travels over mid-chest.':'Use safety arms and a spotter. Center the bench under the bar.'):'Start with one dumbbell in each hand. Settle onto the bench with both feet supported.',
   'Plant both feet and keep your hips and upper back on the pad.',
   bar?'Take an even grip just outside shoulder width. With help if needed, bring the bar over the chest.':'Hold the weights above your chest. Stack each wrist over its elbow.',
   'Lower slowly toward the middle of your chest. Use the range you can control without your shoulders rolling forward.',
   'Press both hands up together. Keep your wrists straight and your feet steady.',
   bar?'At the end of your set, make sure both ends are secure before releasing your grip.':'Bring the weights down under control when you finish the set.'],
  hinge:/Romanian/i.test(name)?[
   /smith/i.test(name)?'Set the stops before you lift. Position your feet so the bar can travel close to your legs.':'Stand tall with your feet about hip-width apart. Hold the weight close to the fronts of your thighs.',
   'Soften your knees, brace your middle and let your arms hang long.',
   'Send your hips back as your torso tips forward. Keep your neck in line with your back.',
   'Keep the weight near your legs. Reverse the movement when you feel tension through the backs of your thighs, before your back starts to round.',
   'Press through your feet and bring your hips forward until you stand tall. Avoid leaning back.']:null,
  pec:[/machine/i.test(name)?'Adjust the seat until the grips are level with your chest. Rest your back on the pad and plant both feet.':'Set the two pulleys at chest height. Step forward into a steady split stance with one handle in each hand.',
   'Set a small bend in each elbow. Keep that bend as you move.',
   'Sweep both arms inward in matching arcs until your hands are close in front of your chest.',
   'Open slowly, keeping your shoulders down. Stop before your upper arms drift behind your torso.'],
  extend:['Line each knee up with the machine pivot. Adjust the roller to sit low on the front of your shins, above the ankles.',
   'Sit back against the pad, take the handles and start with your knees bent.',
   one?'Lift the pad with the working leg. Keep the other leg still.':'Lift the roller evenly with both legs. Keep your thighs in contact with the seat.',
   'Pause just short of locking your knees. Lower smoothly, keeping tension on the pad.'+(one?' Switch legs after the set.':'')],
  curlleg:['Align the machine pivots with your knees. Position the lower roller behind your lower legs, just above your heels.',
   'Secure the thigh pad and hold the handles. Keep your hips on the seat.',
   'Bend both knees to draw your heels under the seat. Keep your upper legs still.',
   'Let the pad rise gradually until your legs are nearly straight. Avoid letting the weights drop.'],
  standingcurl:['Line up the working knee with the pivot. Set the pad just above the heel.',
   'Rest against the support and steady yourself on the handles.',
   'Bend the working knee, bringing your heel toward your seat without moving your thigh forward.',
   'Ease the weight down. Complete the set and switch legs.'],
  lyingcurl:['Lie face down with your knees in line with the pivot and the roller above the backs of your heels.',
   'Hold the handles and keep your hips in contact with the bench.',
   'Draw your heels toward your glutes, keeping the rest of your body still.',
   'Return gradually to the starting position without dropping the weight.']
 }[pose]
 return (steps||[...note.split(/(?<=\.)\s+(?=[A-Z])/),cue]).filter(Boolean).map(s=>'<li>'+s+'</li>').join('')
}

function liftGuide(name,brief=false){
 const {key,target,assist,opt}=anatomy(name)
 if(!opt)return ''
 const [,pose,eq,note]=opt
 const equip=eq.map(index=>machines[index]).join(' · ')||'Bodyweight'
 const cues={
  quad:'Keep your foot in contact with the platform. Let your knees follow the direction of your toes.',
  knee:'Pause briefly at the top. Lower the pad under control without lifting your hips.',
  hinge:'Keep your head in line with your spine. Finish tall, without arching your back.',
  curlleg:'Let the knee move while the thigh stays supported. Resist the pad on the way down.',
  calf:'Move through a comfortable range at the ankle. Avoid bouncing out of the bottom.',
  hips:'Keep your pelvis still. Pause at the end of each repetition before returning slowly.',
  chest:/fly/i.test(name)?'Keep a soft bend in each elbow. Bring the arms together in an arc without shrugging.':'Let your elbows track comfortably below shoulder level. Avoid bouncing at the bottom.',
  incline:'Keep both shoulder blades supported and lower only as far as your shoulders allow.',
  row:'Let your shoulder blades glide as you reach. Avoid rocking the trunk or shrugging.',
  vertical:'Lead with your elbows and keep the neck neutral. Avoid swinging or pulling behind the neck.',
  biceps:'Keep your wrist straight. Lower slowly until the elbow is comfortably extended.',
  triceps:'Keep your upper arm steady. Return only as far as you can control the resistance.',
  overhead:pose==='dip'?'Keep your forearms steady. Start with a short, pain-free range.':'Keep the ribs down. Use a comfortable elbow position and avoid forcing the stretch.',
  shoulder:pose==='pressUp'?'Keep your forearms under the handles. Keep your lower back supported.':'Initiate with the elbow. Avoid swinging the torso for momentum.',
  core:'Exhale through the effort. Stay unhurried and avoid using momentum.'
 }
 return `<div class="pp-muscles"><span>${target}</span>${assist.map(m=>'<span>'+m+'</span>').join('')}</div>`+
  (brief?'':`<p class="pp-meta">Primary · ${target}${assist.length?' &nbsp; Assists · '+assist.join(', '):''}</p>
  <div class="pp-art">${exerciseArt(pose,name,true)}${motionButtons()}</div>
  <p class="pp-meta">${slotLabel(key,name)} · ${equip}</p>
  <h3 class="pp-instruction-title">How to do it</h3><ol class="pp-form">${studioSteps(name,pose,note,cues[key])}</ol>
  <p class="fine">${eq.includes(34)?'Log only the weight added to your belt. ':''}Use a light practice set first. Stop if you feel pain. Machines vary by model.</p>`)
}
let libraryFilter='',libraryQuery='',libraryGear=false
function library(){
 const list=Object.entries(patterns).flatMap(([k,entry])=>entry[2].map(([name,pose,eq],i)=>({k,i,name,pose,eq,group:muscleGroup(k,name)})))
 const tags=[...new Set(list.map(v=>v.group))].sort()
 modal('Exercise library',`<p class="fine">${list.length} movement guides · select a lift to see the full rep.</p>
  <label>Find a movement<input type="search" id="lift-search" placeholder="Try cable, chest or RDL"></label>
  <div class="pp-tags">${['',...tags].map(t=>'<button type="button" data-group="'+t+'">'+(t||'All')+'</button>').join('')}</div>
  ${check('onlyAvailable','yes','Only exercises for my current setup',libraryGear)}<p id="lib-count" class="fine" role="status"></p><div class="pp-lib"></div>`)
 const input=$('#lift-search')
 input.value=libraryQuery
 function display(){
  const terms=libraryQuery.trim().toLowerCase().replace(/\brdl\b/g,'romanian').split(/\s+/)
  const rows=list.filter(v=>(!libraryFilter||v.group===libraryFilter)&&(!libraryGear||eligible(v.k).some(o=>o[0]===v.name))&&terms.every(t=>[v.name,v.group,anatomy(v.name).target,...v.eq.map(i=>machines[i])].join(' ').toLowerCase().includes(t)))
  for(const b of dialog.querySelectorAll('[data-group]'))b.setAttribute('aria-pressed',String(b.dataset.group===libraryFilter))
  $('#lib-count').textContent=rows.length?rows.length+' exercises':'No exercises match. Try another muscle or equipment filter.'
  $('.pp-lib').innerHTML=rows.map(v=>`<button type="button" data-guide="${v.k}:${v.i}"><span class="pp-stills">${GuideArt(v.pose,v.name,0)}${GuideArt(v.pose,v.name,1)}</span><b>${v.name}</b><small>${v.group} · ${v.eq.length?machines[v.eq[0]]:'Bodyweight'}</small></button>`).join('')
 }
 input.oninput=()=>{libraryQuery=input.value;display()}
 $('[name=onlyAvailable]').onchange=e=>{libraryGear=e.target.checked;display()}
 $('.pp-tags').onclick=e=>{const b=e.target.closest('[data-group]');if(b){libraryFilter=b.dataset.group;display()}}
 display()
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-guide]')
 if(!b)return
 if(b.dataset.guide==='library'){library();return}
 const [k,i]=b.dataset.guide.split(':'),name=patterns[k][2][+i][0]
 const allowed=eligible(k).some(o=>o[0]===name)
 const active=!PaceWeek.rest()&&routine().some(o=>o.k===k)
 modal(name,liftGuide(name)+(allowed&&active?'<button class="btn dark wide" data-propose-lift>Review for my session</button>':'<p class="fine">'+(allowed?'This movement pattern isn’t in today’s session.':'This lift is outside your selected equipment or training style.')+'</p>')+'<button type="button" class="textbtn" data-guide="library">Back to exercise library</button>')
 const apply=$('[data-propose-lift]')
 if(apply)apply.onclick=()=>workoutAdjust(k,name)
})
function workoutAdjust(k,requested){
 const v=routine().find(o=>o.k===k)
 if(!v)return
 const name=requested||v.name
 modal(name,'<section id="liftcue">'+liftGuide(name)+'</section><form id="lift" data-key="'+k+'">'+select('option','Available variations',eligible(k).map(([name],i)=>[i,name]),eligible(k).findIndex(o=>o[0]===name))+select('sets','Working sets',[[1,'1 set'],[2,'2 sets']],v.sets)+'<p class="fine">These lifts use your chosen equipment. Exercise choices apply to this variation. Set counts apply to the movement across days.</p>'+submit('Apply to session')+'</form>')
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
 return heading('Your workout','Choose a split, then adapt it to your equipment.',btn('coach:training',ic('spark')+'Ask Pace AI','btn coach-cta')+'<button type="button" class="btn subtle" data-guide="library">Exercise library</button>'+btn('routinePrefs',ic('tune')+'<span>Customize</span>','btn dark'))+
 PaceWeek.bar(true)+Journal.bar()+(PaceWeek.rest()?PaceWeek.restView():'<div class="layout workout"><section><div class="session"><span class="eyebrow">'+placeName()+' · '+t.level+' · '+trainingTime(t)+'</span><h2>'+routineName()+'</h2><button type="button" class="btn focus-launch" data-focus="start">'+ic('Workouts',18)+(finished?'Review workout':t.done.length?'Resume workout':'Start workout')+ic('arrow',17)+'</button><span>'+(finished?'Session complete':t.done.length+' of '+items.length+' blocks done')+'</span><div class="track"><i style="width:'+t.done.length*100/items.length+'%"></i></div></div>'+
 (lifts.length?'<div class="lifting"><div class="between"><h3>Working sets</h3>'+btn('phase','Next session '+ic('next',15),'textbtn')+'</div><div class="chips">'+Object.entries(tot).map(([k,n])=>'<span>'+k+' · '+n+'</span>').join('')+'</div><p class="fine">Direct sets by primary muscle. Compound lifts also work other muscles. '+summaryText+' Rest long enough to repeat with good form. Reps are per side when applicable.</p></div>':gymStrength(t)?'<div class="pp-verify">Choose strength equipment to see your working sets. '+btn('gear:'+t.gym,'Select equipment','btn dark wide')+'</div>':'')+
 items.map((m,i)=>'<article class="exercise liftrow">'+(m.k?'<button type="button" data-do="lift:'+m.k+'" aria-label="See '+m.name+' movement guide">'+exerciseArt(m.pose,m.name)+'</button>':exerciseArt(m.pose,m.name))+'<div><label><input type="checkbox" data-exercise="'+i+'" '+(t.done.includes(i)?'checked':'')+'>'+(m.k?'<span class="sr">Mark '+m.name+' done</span>':'<b>'+m.name+'</b>')+'</label>'+(m.k?'<button class="name-lift" type="button" data-do="lift:'+m.k+'">'+m.name+' '+ic('next',14)+'</button>':'')+'<span class="dose">'+(m.k?dose(m)+' · '+m.group:m.time+' minutes')+'</span><small>'+(m.k?m.pattern+' · ':'')+m.note+(m.isolated&&t.effort==='limit'?' Last set only · stop when form would break.':'')+'</small>'+(m.k?Journal.row(m):'')+'</div></article>').join('')+
 btn('again',ic('refresh',16)+'Reset progress','textbtn')+'</section><aside><section class="panel"><div class="between"><h2>Routine settings</h2>'+btn('gyms','Find a gym','textbtn')+'</div><div id="train">'+
 select('split','Split',Object.entries(splits),t.split)+sessionSelect(t)+
 rotationSelect(t)+selects('level','Experience',levels)+selects('figure','Guide figure',guides)+selects('place','Where',['Home','Gym'])+selects('kind','Workout style',['Strength','Calisthenics','Aerobic','Mixed'])+select('mins','Time available',durationChoices(t),t.mins)+
 (t.place==='Gym'?select('gym','Gym',gyms.map((r,i)=>[i,r[0]+' · '+r[2]]).slice(0,Math.max(25,t.gym+1)),t.gym)+'<p class="fine">'+gearSummary(t.gym)+'</p>'+btn('gear:'+t.gym,ic('tune')+(gyms[t.gym]?.[8]?'View club list & edit':'Check equipment'),'btn subtle wide'):btn('routinePrefs','Equipment & effort','btn subtle wide'))+
 '</div></section><section class="panel"><h3>Training notes</h3><p class="fine">FBEOD means full body every other day. Alternate A and B. Shorter sessions prioritize the first patterns. Exercises without suitable equipment are skipped. Choose a load you control. Technical failure means another clean rep is no longer possible. It is optional. Stop for pain or dizziness. Ask a trainer for setup help.</p><div class="links">'+ext('https://acsm.org/resistance-training-guidelines-update-2026/','ACSM guidance')+ext(refs.nhs,'Exercise guide')+'</div></section></aside></div>')
}

