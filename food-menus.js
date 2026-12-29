'use strict'
// Menu names from Inkwell's public food menu. Approximate profiles for one typical order.
// No nutrition, portions, allergen assurances or current store prices published by Inkwell.
const inkSite='https://www.inkwellbtown.com/menu'
const inkHistory='https://www.allmenus.com/in/bloomington/757571-the-inkwell/menu/'
const inkFood=[
 // Item, estimated macros, price in cents (negative = planning estimate), known exclusions, type
 ['Broken Yolk Egg & Cheese Sandwich',530,24,42,30,750,'egg dairy wheat','veg'],
 ['The Daily',390,18,43,16,400,'egg dairy wheat','veg'],
 ['The Weekly',610,30,46,34,-895,'egg dairy wheat','veg'],
 ['Eggs & Bacon',420,24,20,27,700,'egg wheat','meat'],
 ['Avocado Toast',365,7,35,23,625,'wheat','plant'],
 ['Loaded Avocado Toast',460,13,44,26,825,'wheat dairy','veg'],
 ['Bacon Cheddar Scramble',455,31,4,35,-895,'egg dairy','meat'],
 ['Avocado Scramble',400,23,10,30,-895,'egg dairy','veg'],
 ['Three Cheese Scramble',425,31,4,32,-895,'egg dairy','veg'],
 ['The Denver Scramble',395,33,6,26,-895,'egg dairy','meat'],
 ['Cinnamon Sugar Toast',230,5,35,8,225,'wheat dairy','veg'],
 ['Granola',410,12,51,18,600,'nuts dairy soy','veg'],
 ['Granola Parfait',380,17,51,12,625,'nuts dairy','veg'],
 ['Waffle (weekends)',475,9,65,20,600,'egg wheat dairy','veg'],
 ['English Muffin',210,5,27,9,250,'dairy wheat','veg'],
 ['BLT',510,18,43,30,-950,'egg wheat','meat'],
 ['Chicken Salad Sandwich',610,34,53,29,-1050,'egg wheat','meat'],
 ['Chicken Salad Cup',300,24,6,20,-675,'egg','meat'],
 ['Ham & Swiss Sandwich',540,32,56,21,-995,'wheat dairy','meat'],
 ['Turkey Sandwich',640,38,59,29,-1095,'wheat dairy egg','meat'],
 ['Capicola Sandwich',630,30,54,33,-1095,'wheat dairy egg','meat'],
 ['Turkey Club Sandwich',705,40,55,36,-1150,'wheat dairy egg','meat'],
 ['Grilled Cheese Sandwich',560,24,44,32,-875,'wheat dairy','veg'],
 ['Veggie Sandwich',520,19,58,24,-950,'wheat dairy','veg'],
 ['Cobb Salad',625,37,14,47,-1200,'egg dairy','meat'],
 ['Spinach Salad',240,6,25,13,-925,'sesame soy','veg'],
 ['House Salad',180,3,15,12,-750,'','plant'],
 ['Greek Salad',325,9,18,24,-995,'dairy','veg']
]
const inkDrinks=[
 ['Brewed coffee',5,0,1,0,250],['Coffee to go',5,0,1,0,225],['Espresso',5,0,1,0,300],
 ['Cappuccino',90,5,8,4,375,'dairy'],['Cortado',45,2,4,2,375,'dairy'],
 ['Chai latte',235,7,38,6,400,'dairy'],['Hot chocolate',280,9,41,9,300,'dairy'],
 ['Americano',5,0,1,0,300],['Mocha',290,10,39,10,475,'dairy'],['Latte',155,8,12,8,425,'dairy'],
 ['Tea',0,0,0,0,250],['Cold brew',5,0,1,0,375],['Orange juice',110,2,26,0,350],
 ['Bottled water',0,0,0,0,100],['Lemonade',145,0,36,0,250]
]
function inkwellMenu(r){
 return [...inkFood,...inkDrinks].map(([n,c,p,carb,fat,price,skip='',kind],i)=>{
  const drink=i>=inkFood.length,history=price>0
  return {n,brand:r.name,tag:tagFood(n),code:'inkwell-'+i,manualOnly:true,unchecked:true,meat:kind==='meat',
   vegan:kind==='plant'||drink&&!skip,avoid:skip?skip.split(' '):[],facts:[c,p,carb,fat],am:i<15,
   section:drink?'Drinks':i<15?'Breakfast':i<24?'Sandwiches':'Salads',
   how:drink?'Drink from an older downtown listing. Confirm size, ingredients and current availability.':'Listed on Inkwell’s food menu. Serving size, nutrition and current price need confirmation.',
   branch:{key:r.key,addr:r.addr,link:inkSite,price:Math.abs(price),estimate:history?'Older downtown listing':'Price estimate',source:history?inkHistory:'',factNote:'Nutrition estimate · typical serving'}}
 })
}
const similarFood=[
 ['Chicken sandwich',460,30,45,18,799,'wheat','meat'],['Burger with cheese',540,29,39,30,899,'wheat dairy','meat'],
 ['Chicken & rice bowl',560,36,69,16,999,'','meat'],['Cheese pizza slice',290,12,35,11,349,'wheat dairy','veg'],
 ['Chicken salad',380,31,13,23,995,'','meat'],['Bean & rice burrito',470,15,76,12,749,'wheat','veg'],
 ['Turkey sub',430,25,54,12,899,'wheat','meat'],['Side of fries',340,4,44,16,329,'','plant'],
 ['Green side salad',130,3,14,7,395,'','plant'],['Rice and vegetables',420,10,79,7,795,'','plant'],
 ['Fish sandwich',450,22,45,20,799,'fish wheat','fish'],['Egg breakfast sandwich',390,18,40,17,550,'wheat egg','veg'],
 ['Brewed coffee, plain',5,0,1,0,250,'','plant'],['Latte, 12 fl oz',155,8,12,8,425,'dairy','veg'],
 ['Regular soda, 12 fl oz',140,0,35,0,229,'','plant'],['Water',0,0,0,0,150,'','plant'],
 ['Cookie',205,3,28,9,199,'dairy egg wheat','veg']
]
function similarMenu(r){
 return similarFood.map(([n,c,p,carb,fat,price,skip,kind])=>({brand:r.name,n,how:'Comparable dish only. Confirm what this restaurant actually serves and adjust the numbers if needed.',
  section:'Similar foods',manualOnly:true,meat:kind==='meat'||kind==='fish',fish:kind==='fish',vegan:kind==='plant',facts:[c,p,carb,fat],
  unchecked:true,avoid:skip?skip.split(' '):[],branch:{addr:r.addr,key:r.key,link:homepage(r),price,estimate:'Similar food',factNote:'Estimated nutrition'}}))
}
function foodSection(n,section=''){
 if(section&&section!=='Other'&&!/^(?:menu|items)$/i.test(section)){
  if(/beverage|coffee|drinks?|soda|shake|refresh|espresso|tea\b|smoothie/i.test(section))return 'Drinks'
  if(/entrée|entree|burgers?|sandwich|mains?|combo|bowls?|meals?|wraps?|chicken|pizza|taco|salad|pasta|burrito/i.test(section))return 'Mains'
 }
 if(/breakfast|croissant|bagel|biscuit|muffin/i.test(n))return 'Breakfast'
 if(/combo|meal|burger|chicken|sandwich|burrito|taco|hot dog|wrap|pizza|steak|pasta|bowl|salad|nugget|wings?|cheeseburger|whopper|quesadilla|sub\b/i.test(n))return 'Mains'
 if(/coffee|shake|latte|water\b|coke|cola|soda|sprite|tea\b|pepsi|root beer|fanta|punch|juice|milk|dr\.? pepper|lemonade|smoothie|lemon|dew\b|espresso|mocha|cappuccino|americano|cold brew|freeze|frapp|iced|slush|gatorade|powerade|drink/i.test(n))return 'Drinks'
 if(/waffle|breakfast|egg/i.test(section))return 'Breakfast'
 if(/sundae|cookie|brownie|ice cream|cake|frosty|donut|pie\b|dessert|blizzard|churro/i.test(n+' '+section))return 'Desserts'
 return 'Sides & more'
}
const menuCode=n=>n.toLowerCase().replace(/[^a-z0-9]/g,'')
function extraPickup(r){
 if(!r.quote)return []
 const [slug,b,,,,day,costs]=r.quote
 return (PICKUP[slug]||[]).map(([n,cost,group,facts,year])=>{
  const code=menuCode(n),section=foodSection(n,group),meat=/chicken|beef|pork|steak|ham\b|bacon|turkey|pepperoni|sausage|salmon|fish|shrimp/i.test(n)
  const avoid=[...(/fish|salmon/i.test(n)?['fish']:[]),...(/shrimp|lobster|crab\b/i.test(n)?['shellfish']:[]),...(/peanut/i.test(n)?['peanut']:[]),...(/cheese|milk|cheddar/i.test(n)?['dairy']:[]),...(/\begg/i.test(n)?['egg']:[])]
  return {brand:r.name,n,section,manualOnly:true,unchecked:true,code:b+'-'+code,meat,avoid,unknownDiet:true,fish:/salmon|fish|shrimp/i.test(n)&&!/chicken|beef|bacon/i.test(n),
   am:section==='Breakfast',facts,how:'One pickup order. Check size, add-ons, ingredients and availability with this location.',
   branch:{key:r.key,addr:r.addr,link:homepage(r),price:costs[code]??cost,source:priceLink(slug),stamp:r.dates?.[code]||day,
    nut:facts?sourceNY:'',factNote:facts?'Estimated nutrition · '+year+' MenuStat':'Nutrition unavailable'}}
 })
}
function menuCount(r){
 if(r.inkwell)return inkFood.length+inkDrinks.length
 if(r.quote)return Object.keys(r.quote[6]).length
 return 0
}
function confirmFood(){
 const labels=p.avoid.map(k=>excludes[k]).filter(Boolean)
 if(PP.dietOf(p)!=='any')labels.unshift(PP.diets[PP.dietOf(p)])
 return labels.length?'<div class="notice">'+check('confirmed','yes','I checked ingredients and cross-contact with the restaurant for these preferences — '+labels.join(', '),false)+'</div>':''
}
function namedConflicts(m){
 const diet=PP.dietOf(p),avoid=new Set(m.avoid)
 const name=m.n||''
 // Names can reveal conflicts. Absence of a keyword never establishes that a dish is safe.
 const clues={peanut:/\bpeanut/i,nuts:/almond|pecan|walnut|cashew|pistachio|hazelnut/i,egg:/\beggs?\b/i,
  dairy:/cheddar|cheese|mozzarella|yogurt|cream cheese/i,soy:/\bsoy\b|tofu/i,sesame:/sesame|tahini/i,
  wheat:/\bwheat\b/i,fish:/fish|salmon|tuna|cod\b/i,shellfish:/shrimp|lobster|crab\b/i}
 for(const [k,pattern] of Object.entries(clues))if(pattern.test(name))avoid.add(k)
 const conflicts=[...avoid].filter(k=>p.avoid.includes(k)).map(k=>excludes[k])
 const flesh=/\b(chicken|beef|steak|pork|ham|turkey|bacon|pepperoni|sausage|ribs|lamb)\b/i.test(name)
 const fish=avoid.has('fish')||avoid.has('shellfish')||m.fish
 const conflict=m.unknownDiet?
  (['vegan','vegetarian','pescatarian'].includes(diet)&&(flesh||m.meat&&!fish))||
  (['vegan','vegetarian'].includes(diet)&&fish)||(diet==='vegan'&&(avoid.has('dairy')||avoid.has('egg')))||
  (diet==='carnivore'&&/bread|rice|pasta|burger bun|sandwich|tortilla|beans|salad|fries|noodle|\btoast\b/i.test(name)):
  !PP.dietOK(m,p)
 if(conflict)conflicts.unshift(PP.diets[diet]+' diet')
 return conflicts
}
function factInputs(f){
 return ['Calories (kcal)','Protein (g)','Carbs (g)','Fat (g)'].map((l,j)=>field('fact'+j,l,f?.[j]??'',0,99999,.1)).join('')
}
function chooseReference(i){
 const f=$('#order'),m=menuList[Number(f.dataset.index)],facts=i===''?m.facts:similarFood[Number(i)].slice(1,5)
 delete f.selectedServing;delete f.compared
 for(let j=0;j<4;j++)f.elements['fact'+j].value=facts?.[j]??''
 $('#macroPreview').innerHTML=facts?nutrients(facts):''
 $('#matchStatus').textContent=facts?'Estimated from '+similarFood[Number(i)][0]+'. Check the serving size.':'Choose a serving or comparison, or enter nutrition below.'
}
