'use strict'
// Shared by the browser and the Pages worker. Only these values can be
// translated into a preview. No paths, executable operations or arbitrary keys.
const PaceRules=(()=>{
 const foods='chicken beef fish salmon tuna turkey pork eggs beans yogurt cheddar pb rice oats pasta bread wraps bowls sandwich greens spinach avocado broccoli tomatoes corn banana berries potatoes tofu pizza'.split(' ')
 const enums={
  period:['week'],basis:['portion','cart'],style:['home','mix','out'],goal:['maintain','muscle','gain','lose','recomp'],
  diet:['any','vegetarian','vegan','pescatarian','carnivore'],
  meal:['breakfast','lunch','dinner','snack','day'],prefer:['cheaper','protein','lighter','different'],
  mealDiet:['vegetarian','vegan','pescatarian','carnivore'],
  place:['Home','Gym'],level:['Beginner','Intermediate','Advanced'],kind:['Strength','Calisthenics','Aerobic','Mixed'],
  split:['full','upper','push'],session:['first','second','next']
 }
 const lists={likes:foods,skip:foods,withFood:foods,withoutFood:foods,exclude:['dairy','egg','peanut','nuts','fish','soy','sesame','wheat','shellfish'],gear:['dumbbells','bench','bar','bands','none']}
 const ranges={sessions:[0,7],daily:[.01,10000],weekly:[.07,10000],count:[2,4],people:[1,20],calories:[1,20000],protein:[1,1000],minutes:[15,180],sets:[1,2]}
 const match=(values,val)=>values.find(x=>typeof val==='string'&&x.toLowerCase()===val.trim().toLowerCase())
 function read(obj){
  if(!obj||typeof obj!=='object'||Array.isArray(obj))return null
  const data={}
  for(const [k,v] of Object.entries(obj)){
   if(![enums,lists,ranges].some(group=>Object.hasOwn(group,k))&&!['movement','replacement'].includes(k))return null
   if(v==null||v===''||Array.isArray(v)&&!v.length)continue
   if(Object.hasOwn(enums,k)){
    const x=match(enums[k],v)
    if(!x)return null
    data[k]=x
   }else if(Object.hasOwn(lists,k)){
    const vals=(Array.isArray(v)?v:[v]).map(a=>match(lists[k],a))
    if(vals.length>12||vals.includes(undefined)||vals.includes('none')&&vals.length>1)return null
    data[k]=[...new Set(vals)]
   }else if(Object.hasOwn(ranges,k)){
    const n=typeof v==='string'&&/^\d+(\.\d+)?$/.test(v)?Number(v):v
    const [min,max]=ranges[k]
    if(!Number.isFinite(n)||!(k==='minutes'&&n===0)&&(n<min||n>max)||!['daily','weekly'].includes(k)&&!Number.isInteger(n))return null
    data[k]=n
   }else if(['movement','replacement'].includes(k)){
    if(typeof v!=='string'||!/^[a-z0-9][a-z0-9 .()/'’–-]{0,63}$/i.test(v))return null
    data[k]=v.trim()
   }else return null
  }
  if(data.daily&&data.weekly||data.replacement&&!data.movement||data.sets&&!data.movement)return null
  return data
 }
 // Pin explicit amounts and guard against diet inference from a single food.
 // A question about terminology does not request a settings change.
 function costQuestion(message){
  return /\b(?:check[ -]?out|portions? (?:eaten|cost)|food (?:eaten|cost)|budget (?:mode|basis))\b/i.test(message)
   &&/\b(?:explain|what(?:'s|’s| is| does| are)|difference|mean|compare|how (?:does|do|much)|why)\b/i.test(message)
   &&!/\b(?:switch|change|set|use|apply|make|move|swap|give me|update)\b/i.test(message)
 }
 function frequency(message){
  const s=message.toLowerCase()
  if(/\b(?:meals only|no workouts?|skip workouts?)\b/.test(s))return 0
  const words='zero one two three four five six seven'.split(' ')
  const match=s.match(/\b([0-7]|one|two|three|four|five|six|seven)\s+(?:(?:at[ -]home|home|gym) )?(?:workouts?|sessions?|training days?|gym days?)\b|\b(?:train|work out|lift|gym)\s+(?:for )?([0-7]|one|two|three|four|five|six|seven)\s+(?:days?|times?)\b/)
  const n=match?.[1]||match?.[2]
  if(n)return Number.isInteger(Number(n))?Number(n):words.indexOf(n)
 }
 function pinPlan(edits,s){
  const sessions=frequency(s)
  if(sessions!=null){
   edits.sessions=sessions
   if(sessions>0&&!/\b(?:or|without|skip|avoid|except)\b/.test(s)){
    if(/\bhome (?:workouts?|sessions?)\b/.test(s)&&!/\bgym\b/.test(s))edits.place='Home'
    if(/\bgym (?:workouts?|sessions?)\b/.test(s)&&!/\bhome\b/.test(s))edits.place='Gym'
   }
  }
  if(/\b(?:plan (?:my |the |a |this )?week|(?:my |a |the )?(?:full |whole |entire )week(?: of| for| with|$)|weekly (?:meal |workout )?plan|(?:7|seven)[ -]day(?:s)?(?: of| meal| plan| workout))\b/.test(s))edits.period='week'
  const money=Array.from(s.matchAll(/(?:\$\s*|\b(?:spend|budget (?:of|to|is))\s*)(\d+(?:\.\d{1,2})?)\s*(?:dollars?|bucks?|usd)?\s*(?:(?:a|per|each|\/)\s*)?(week(?:ly)?|day|daily|wk)\b/g))
  if(edits.period==='week'&&!money.length){
   const amounts=[...s.matchAll(/\$\s*(\d+(?:\.\d{1,2})?)\b/g)]
   if(amounts.length===1&&!/\b(?:daily budget|per day)\b/.test(s)){
    delete edits.daily
    edits.weekly=Number(amounts[0][1])
   }
  }
  const other=s.match(/\b(weekly|daily) (?:food |grocery )?budget\s*(?:(?:is|to|of|at)\s*)?\$?\s*(\d+(?:\.\d{1,2})?)\b/)
  if(money.length===1||!money.length&&other){
   const period=money[0]?.[2]||other[1],amount=Number(money[0]?.[1]||other[2])
   delete edits.daily;delete edits.weekly
   edits[/^w/.test(period)?'weekly':'daily']=amount
  }
 }
 function reconcile(raw,message){
  if(costQuestion(message))return {}
  const edits=read(raw)
  if(!edits)return null
  const s=message.trim().toLowerCase().replace(/[’]/g,"'").replace(/(\d),(?=\d{3}\b)/g,'$1')
  // A weekly amount specifies a period. It doesn't choose how purchases
  // should count against the budget.
  if(edits.basis&&!/\b(check[ -]?out|cart|basket|whole (?:shop|packs?|packages?)|full (?:shop|packs?|packages?)|grocery bill|portions?|food (?:used|eaten)|at the (?:register|store|till)|what i (?:actually )?eat)\b/.test(s))delete edits.basis
  const names={vegan:/\b(?:vegan|plant[ -]based)\b/,vegetarian:/\b(?:vegetarian|meat[ -]free|no meat)\b/,pescatarian:/\bpesc[ae]tarian\b/,carnivore:/\b(?:carnivore|meat[ -]only|only meat)\b/}
  if(edits.diet&&!names[edits.diet]?.test(s))delete edits.diet
  if(edits.mealDiet&&!names[edits.mealDiet]?.test(s))delete edits.mealDiet
  if(edits.diet&&edits.meal&&edits.meal!=='day'&&!/my diet|all meals|every meal|i(?: am|'m) (?:a )?/.test(s)){
   edits.mealDiet=edits.diet;delete edits.diet
  }
  // A separate final command can follow a comparison or a negation in the backstory.
  const uncertain=/^(what|why|is|how|do|would|could i|can i)\b|\b(if|instead of|from|not|never|don't|wouldn't|can't|increase by|decrease by|more per|less per)\b/
  if(uncertain.test(s)){
   const end=s.slice(Math.max(s.lastIndexOf('. '),s.lastIndexOf('! '),s.lastIndexOf('? '),s.lastIndexOf('\n'))+1).trim()
   if(end!==s&&/^(?:please )?(set|change|update|plan|schedule|make|build)\b/.test(end)&&
    !uncertain.test(end)&&!/\?|\b(or|without|except|avoid|skip|unless)\b/.test(end))pinPlan(edits,end)
  }else{
   pinPlan(edits,s)
   if(Object.keys(edits).length){
    const targets=/\b(?:targets?|goals?|aim(?:ing)? for|shooting for|i want|i need|set|hit)\b/.test(s)&&!edits.meal
    const cal=s.match(/\b(\d{3,5})\s*(?:kcal|cal(?:orie)?s?)\b/),protein=s.match(/\b(\d{1,3})\s*(?:grams?|g)\s*(?:of )?protein\b/)
    if(targets&&cal)edits.calories=Number(cal[1])
    if(targets&&protein)edits.protein=Number(protein[1])
    if(!edits.meal){
     const omitted=Array.from(s.matchAll(/\b(?:no|exclude|skip|avoid|without)\s+(dairy|eggs?|peanuts?|nuts|fish|soy|sesame|wheat|shellfish)\b/g),m=>m[1].replace(/^(egg|peanut)s$/,'$1'))
     if(omitted.length)edits.exclude=[...new Set([...(edits.exclude||[]),...omitted])]
    }
   }
  }
  return read(edits)
 }
 return {foods,read,costQuestion,reconcile,frequency}
})()
