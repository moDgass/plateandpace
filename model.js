// US planner. USD in cents. Nutrients are kcal, protein, carbohydrate and fat in grams.
const PP = (() => {
const areas = [
 ['Back Bay','Copley Square',42.35,-71.077,'back-bay','659 Boylston St','553 Boylston St',2341,995,1345,'02116'],
 ['Fenway','Fenway Park',42.3467,-71.0972,'fenway','132 Brookline Ave','148 Brookline Ave',1224,980,1295,'02215'],
 ['Downtown','Downtown Crossing',42.3556,-71.0606,'downtown-crossing','13 School St','283 Washington St',1653,965,1345,'02108']
]
const locs=[
 [[42.350,-71.079],[42.351,-71.076]],
 [[42.345,-71.101],[42.345,-71.102]],
 [[42.3576,-71.0594],[42.358,-71.059]]
]
const shops=[
 ['Fenway','1341 Boylston St',42.3446,-71.0992,'https://www.target.com/sl/boston-fenway/2822/grocery'],
 ['Beacon Hill','100 Cambridge St, Ste 2',42.3603,-71.0615,'https://www.target.com/sl/boston-beacon-hill/3368']
]
const machines=['Treadmill','Exercise bike','Elliptical','Rower','Dumbbells','Squat rack','Leg press','Chest press','Seated row','Lat pulldown','Smith machine']
const gyms=[
 ['Planet Fitness','Back Bay','361 Newbury St, Boston',42.3484,-71.0878,'https://www.planetfitness.com/gyms/boston-back-bay-ma',[],'Club address verified. Check machines with the front desk at (857) 302-0860.'],
 ['Planet Fitness','Downtown Crossing','17 Winter St, Boston',42.356,-71.0618,'https://www.planetfitness.com/gyms/boston-downtown-crossing-ma',[],'The club shows a cardio area and 30-minute circuit. For individual machines call (617) 482-1210.'],
 ['BU FitRec','Boston University','915 Commonwealth Ave, Boston',42.3518,-71.1167,'https://www.bu.edu/fitrec/what-we-offer/fitness/facilities/',[0,1,2,3],'Matrix and FreeMotion treadmills, Precor ellipticals, Matrix bikes and Concept2 rowers. Check university access and membership.'],
 ['Anytime Fitness','Melrose','462 Main St, Melrose',42.455,-71.064,'https://www.anytimefitness.com/locations/melrose-massachusetts-2655',[0,1,2,3,4,5],'Outside Boston proper. This club lists cardio machines, dumbbells and squat racks. Check member access.']
]
// Name, pack description, price, label servings/pack, unit amount and unit, four nutrients per unit, Target item ID, nutrition estimate.
const goods={
 oats:['Rolled oats','42 oz',439,30,40,'g',150,5,27,2.5,79364999],
 pb:['Peanut butter','16 oz',229,14,2,'tbsp',180,7,7,15,84067786],
 banana:['Banana','each',29,1,1,'fruit',110,1,30,0,15013944,1],
 yogurt:['Plain Greek yogurt','32 oz',329,5,170,'g',100,18,6,0,94895373],
 berries:['Blueberries','12 oz frozen',249,2.5,1,'cup',70,1,17,1,54532041],
 granola:['Honey almond granola','12 oz',479,6,56,'g',260,6,39,9,54531208,1],
 eggs:['Extra large eggs','12 pack',189,12,1,'egg',80,7,0,5,94684072],
 bread:['Whole wheat bread','20 oz',219,21,1,'slice',60,3,11,.5,14766199,1],
 avocado:['Avocado','each',119,2,90,'g',150,3,9,13.5,94769016,1],
 chicken:['Chicken breast','40 oz frozen',899,10,4,'oz raw',100,20,0,2.5,14777815],
 rice:['Brown rice','32 oz',199,20,45,'g dry',160,3,34,1,89285656],
 broccoli:['Broccoli florets','12 oz frozen',129,4,.75,'cup',30,3,4,0,79397039],
 oil:['Olive oil','16.9 fl oz',639,33,1,'tbsp',120,0,0,14,77643078],
 beans:['Black beans','1 can',99,3.5,.5,'cup',110,7,20,0,95187719],
 corn:['Sweet corn','1 can',119,3.5,.5,'cup',70,2,14,1,0,1],
 tomatoes:['Grape tomatoes','10 oz',329,4,70,'g',13,1,3,0,85849984,1],
 pasta:['Chickpea rotini','8 oz',359,4,2,'oz dry',190,11,34,3,50407889],
 sauce:['Marinara','24 oz',259,5,124,'g',70,2,11,2,79373209],
 spinach:['Baby spinach','5 oz',229,1,142,'g',40,4,5,.5,54555524]
}
// Optional cuts and dry staples. The units here are for a recipe, not a whole retail package.
// Check each local package separately. Macro estimates remain marked as such.
Object.assign(goods,{
 tofu:['Organic extra-firm tofu','14 oz',329,14/3,3,'oz',90,9,3,4.5,0,0,'https://www.kroger.com/p/nasoya-extra-firm-tofu/0002548400012'],
 turkey:['Lean ground turkey','16 oz',549,4,4,'oz raw',170,22,0,8,0,0,'https://www.jennieo.com/products/lean-ground-turkey-raised-with-no-antibiotics-ever/'],
 tuna:['Light tuna in water','2.6 oz pouch',159,1,2.6,'oz',70,17,0,.5,0,0,'https://starkist.com/product/light-tuna-in-water-pouch/'],
 whiteRice:['Long-grain white rice','32 oz',219,20.15,45,'g dry',160,3,36,0,0,1],
 beef:['85% lean ground beef','16 oz',639,4,4,'oz raw',240,21,0,17,0,1],
 cheddar:['Cheddar cheese','8 oz',249,8,1,'oz',110,7,1,9,0,1],
 salmon:['Pink salmon in water','2.5 oz pouch',239,1,2.5,'oz',70,15,0,1,0,1],
 wraps:['Flour tortillas','10 pack',225,10,1,'tortilla',130,4,22,3.5,0,1],
 macaroni:['Elbow macaroni','16 oz',179,8,2,'oz dry',200,7,42,1,0,1],
 vegMix:['Mixed vegetables','15 oz can',109,3.5,.5,'cup',60,2,11,.5,0,1]
})
const meals=[
 {n:'Banana peanut butter oats',mins:8,items:{oats:2,pb:1,banana:1},avoid:['peanut'],how:'Cook the oats with water as directed. Stir in the peanut butter and top with banana.'},
 {n:'Blueberry yogurt crunch',mins:5,items:{yogurt:2,berries:1,granola:1},avoid:['dairy','nuts'],how:'Prepare berries according to the package. Layer with yogurt and top with granola.'},
 {n:'Avocado & egg toast',mins:12,items:{eggs:2,bread:2,avocado:1},avoid:['egg'],how:'Toast the bread, mash the avocado and top with cooked eggs.'},
 {n:'Chicken burrito bowl',brand:'Chipotle',facts:[565,45,67,14.5],meat:true,avoid:[],how:'Chicken, brown rice, black beans, fajita vegetables and fresh tomato salsa. Standard single scoops, no extras.'},
 {n:'Harvest Bowl',brand:'Sweetgreen',facts:[760,40,60,42],meat:true,avoid:['nuts','dairy'],how:'Roasted chicken with sweet potatoes, kale, wild rice, apple, almonds, goat cheese and balsamic dressing.'},
 {n:'Shroomami',brand:'Sweetgreen',facts:[665,20,51,45],avoid:['soy','nuts','sesame'],how:'Tofu, portobellos, wild rice, kale, cabbage, almonds, cucumber, basil and sesame ginger dressing.'},
 {n:'Chicken, rice & broccoli',mins:55,meat:true,items:{chicken:1.5,rice:2,broccoli:2,oil:1},avoid:[],how:'Cook brown rice according to the packet. Cook chicken thoroughly, steam broccoli and finish with olive oil.'},
 {n:'Black bean & avocado bowl',mins:55,items:{rice:1.5,beans:2,avocado:1,corn:1,tomatoes:1},avoid:[],how:'Cook the rice. Heat the beans and corn, then top with sliced avocado and tomatoes.'},
 {n:'Spinach chickpea rotini',mins:18,items:{pasta:2,sauce:1.5,spinach:.5,oil:.5},avoid:[],how:'Boil the rotini as directed. Wilt the spinach in olive oil, stir in the sauce and toss with the pasta.'},
 {n:'Grilled chicken sandwich',brand:'Chick-fil-A',facts:[390,28,45,11],meat:true,avoid:['egg'],how:'One standard grilled chicken sandwich, without a side or drink.',nut:'https://www.chick-fil-a.com/menu/entrees/grilled-chicken-sandwich'},
 {n:'Bean burrito',brand:'Taco Bell',facts:[360,13,54,10],avoid:['dairy'],how:'One standard bean burrito. Nutrition is a third-party estimate. Confirm local ingredients before ordering.',nut:'https://tacomenu.app/taco-bell-nutrition-calculator'},
 {n:'Spinach, feta & egg white wrap',brand:'Starbucks',facts:[290,20,34,8],avoid:['egg','dairy'],am:true,how:'One wrap, without a drink. Example price only.',nut:'https://www.starbucks.com/menu/product/371/single/nutrition'},
 {n:'Turkey bacon & egg white sandwich',brand:'Starbucks',facts:[260,17,30,9],meat:true,avoid:['egg','dairy'],am:true,how:'One breakfast sandwich, without a drink. Example price only.',nut:'https://www.starbucks.com/menu/product/368/single/nutrition'}
]
meals[2].avoid.push('wheat')
meals[9].avoid.push('wheat','soy')
meals[10].avoid.push('wheat','soy')
meals[11].avoid.push('wheat','soy')
meals[12].avoid.push('wheat','soy')
meals[6].how='Cook the rice according to the package. Keep raw chicken separate. Cook it to 165°F (74°C) at the thickest part, checking with a thermometer. Steam the broccoli and drizzle with olive oil.'
meals[2].how='Toast the bread. Mash the avocado and spread it over the toast. Cook eggs until the white and yolk are firm and place on top.'
meals[10].how='One standard burrito. Nutrition is an estimate. Check current ingredients with the restaurant.'
meals[11].how='One wrap, without a drink.'
meals[12].how='One breakfast sandwich, without a drink.'
;['oats','yogurt','eggs','bowls','bowls','bowls','chicken','bowls','pasta','sandwich','wraps','wraps','sandwich'].forEach((t,i)=>meals[i].tag=t)
meals.push(
 {n:'Spinach & tomato scramble',tag:'eggs',am:true,mins:12,items:{eggs:3,spinach:.3,tomatoes:1,bread:2,oil:.3},avoid:['egg','wheat'],how:'Toast the bread. Heat oil in a pan and soften the sliced tomatoes and spinach. Add beaten eggs and stir until fully set at 160°F (71°C). Serve with toast.'},
 {n:'Banana blueberry oats',tag:'oats',am:true,mins:10,items:{oats:2,banana:1,berries:1},avoid:[],how:'Prepare the frozen berries as directed on the bag, keeping their juices. Bring the water specified on the oat package to a simmer. Stir in the oats and reduce the heat so they bubble gently. Mash half the banana into the oats toward the end of the packet cooking time. Remove from the heat when a spoon leaves a brief trail. Spoon the berries and their juices over the top and finish with slices of the remaining banana.'},
 {n:'Peanut butter banana toast',tag:'sandwich',am:true,mins:5,items:{bread:2,pb:1,banana:1},avoid:['peanut','wheat'],how:'Slice the banana into thin coins while the bread toasts to a deep gold. Rest the toast upright for 30 seconds so trapped steam can escape. Divide the peanut butter between the warm slices and spread to the edges. Overlap the banana coins in rows so each bite has fruit.'},
 {n:'Chicken & tomato rotini',tag:'pasta',mins:28,meat:true,items:{pasta:1.5,sauce:1.5,chicken:1,spinach:.25,oil:.5},avoid:[],how:'Boil and drain the pasta. Use a separate board for raw chicken. Cook diced chicken in the oil to an internal temperature of 165°F (74°C). Stir in marinara, wilt the spinach and toss with pasta.'},
 {n:'Avocado chicken sandwich',tag:'sandwich',meat:true,mins:24,items:{chicken:1.25,avocado:1,bread:2,tomatoes:1,spinach:.15},avoid:['wheat'],how:'Cook the chicken to 165°F (74°C) in the center. Slice it on a clean board. Spread mashed avocado on toasted bread and layer with chicken, spinach and tomatoes.'},
 {n:'Black bean & egg rice skillet',tag:'bowls',mins:40,items:{eggs:2,rice:1,beans:1,corn:1,oil:.5},avoid:['egg'],how:'Prepare the rice according to the package. Sauté the beans and corn in oil until hot. Fold in the rice and beaten eggs. Stir until the eggs are fully set at 160°F (71°C).'},
 {n:'Warm broccoli & bean salad',tag:'greens',mins:16,items:{broccoli:2,beans:2,tomatoes:1,avocado:1,oil:.5},avoid:[],how:'Steam broccoli as directed on the bag. Drain the beans and heat until steaming. Toss with the sliced tomatoes, avocado and olive oil.'})
// The first 20 entries retain their historical indices for locally saved plans.
const riceStep='Prepare the measured rice with the water and timing on its bag. Let it stand covered for 5 minutes, then fluff with a fork.'
const henStep='Cut chicken into bite-sized pieces on a separate board. Wash hands and tools. In a covered nonstick pan over medium heat, cook with a splash of water, turning until the thickest pieces reach 165°F (74°C) on a thermometer.'
const beefStep='Brown the beef in a wide skillet over medium heat, breaking up clumps and stirring until the center reaches 160°F (71°C) on a thermometer.'
const elbStep='Boil the measured macaroni until just tender, following the box. Save a little cooking water before draining.'
const meltStep='Take the pan off the heat. Tear in the cheddar a little at a time, stirring with a spoonful of hot water until it coats the filling.'
const eggStep='Beat the eggs in a clean bowl. Lower the heat, add the eggs and fold gently until set throughout at 160°F (71°C).'
const fishStep='Open the ready-to-eat salmon pouch just before serving. Flake the fish with a fork and fold it through the hot filling.'
const peanutStep='Whisk warm water into the peanut butter one spoonful at a time until it flows from the spoon. Stir again just before serving.'
const beanStep='Rinse and drain the beans. Warm them with a splash of water until steaming, then crush about a third with the back of a spoon.'
const sourcePath='https://www.budgetbytes.com/'
function recipe(n,tag,mins,items,steps,options={}){
 const allergens={tofu:'soy',tuna:'fish',eggs:'egg',yogurt:'dairy',cheddar:'dairy',bread:'wheat',macaroni:'wheat',wraps:'wheat',pb:'peanut',salmon:'fish'}
 const avoid=Array.from(new Set([...Object.keys(items).map(k=>allergens[k]).filter(Boolean),...(items.salmon||items.tuna?['soy']:[])]))
 meals.push({n,tag,mins,items,how:steps.join(' '),avoid,meat:!!(items.chicken||items.beef||items.salmon||items.turkey||items.tuna),fish:!!(items.salmon||items.tuna),...options})
}
recipe('Southwest chicken & black bean rice','chicken',35,{chicken:1.25,whiteRice:2,beans:1,corn:1,cheddar:1},[riceStep,henStep,'Drain the beans and corn and stir them into the skillet with a few spoonfuls of water. Simmer until hot and fold in the rice.','Scatter the torn cheddar on top and cover for a minute to melt. Divide the chicken evenly across the bowls.'],{inspiration:sourcePath+'southwest-chicken-skillet/'})
recipe('Peanut chicken & vegetable rice','chicken',35,{chicken:1.5,whiteRice:2,vegMix:1.5,pb:1.25},[riceStep,peanutStep,henStep,'Drain the vegetables and heat through in the pan. Remove from heat, toss with half the sauce and spoon over the rice. Drizzle with the remaining sauce.'],{inspiration:sourcePath+'chicken-in-peanut-sauce/'})
recipe('Chicken & cheddar skillet mac','chicken',28,{chicken:1,macaroni:2.5,cheddar:1.5,vegMix:1},[elbStep,henStep,'Drain the vegetables and warm through with the chicken. Stir in the elbows and loosen with a little pasta water.',meltStep])
recipe('Crispy chicken rice wraps','wraps',35,{chicken:1.25,whiteRice:1.5,wraps:2,cheddar:1,beans:1},[riceStep,henStep,beanStep,'Warm tortillas briefly in a dry skillet. Spread each with beans, then add chicken, some rice and cheese. Fold in the ends and roll snugly.','Toast seam-side down over medium heat until sealed, then brown the other side. Serve any extra rice and filling alongside.'])
recipe('Chicken & corn rice skillet','chicken',35,{chicken:1,whiteRice:2.5,cheddar:1.5,corn:1.5},[riceStep,henStep,'Drain the corn, add it to the pan and cook uncovered until the edges are golden. Fold the rice into the chicken and corn.','Press lightly into a thin layer and let the bottom crisp for a minute. Scatter torn cheddar over the top and cover until melted.'])
recipe('Beef, rice & black bean bowl','beef',32,{beef:1,whiteRice:2.5,beans:1,corn:1},[riceStep,beefStep,'Drain and rinse the beans. Add the beans and drained corn to the pan with a splash of water and stir until steaming.','Fold in half the rice to pick up the pan juices. Spoon the mixture over the rest of the rice.'])
recipe('Cheeseburger macaroni & vegetables','beef',25,{beef:1,macaroni:2.25,cheddar:1,vegMix:1},[elbStep,beefStep,'Stir the drained vegetables into the pan and heat through. Toss with the drained macaroni and a little of its cooking water.',meltStep])
recipe('Beef & cheddar rice burritos','wraps',32,{beef:1,whiteRice:1.5,cheddar:1,wraps:2},[riceStep,beefStep,'Mix enough rice into the skillet to pick up the juices. Warm each tortilla until pliable.','Layer beef, rice and torn cheese down the center, leaving space at each end. Tuck in the sides and roll tightly. Brown seam-side down in a dry pan, serving any extra filling on the side.'])
recipe('Salmon & avocado rice bowl','fish',30,{salmon:1.5,whiteRice:2,vegMix:1,avocado:1},[riceStep,'Drain the vegetables and heat in a small pan with a splash of water. Stir them into the rice.',fishStep,'Wash the avocado, remove the pit and slice the flesh. Fan over the bowls just before serving.'])
recipe('Salmon & broccoli rotini','fish',20,{salmon:1,pasta:2,broccoli:1,cheddar:1},['Cook the rotini according to the box. Reserve a little pasta water and drain.','Cook broccoli following the package directions. Chop and stir into the pasta with a spoonful of hot cooking water.',meltStep,fishStep])
recipe('Black bean quesadillas with rice','wraps',30,{beans:1.5,cheddar:1.5,wraps:2,whiteRice:1.5},[riceStep,beanStep,'Cover one half of each tortilla with mashed beans and cheese, then fold. Cook in a dry nonstick pan over medium heat until crisp on both sides and melted in the middle.','Rest briefly before slicing into wedges. Serve with rice and any remaining beans.'])
recipe('Peanut noodles & vegetables','pasta',20,{macaroni:2.25,pb:1.5,vegMix:1.5},[elbStep,peanutStep,'Let the drained vegetables sit in a sieve so the sauce stays thick. Hold back a spoonful of sauce for serving.','Warm drained vegetables in the pasta pot with a spoonful of pasta water. Return the macaroni to the pot.','Turn off the heat and fold in most of the sauce.','Lift and turn the noodles off the heat until glossy. Loosen with the reserved water a spoonful at a time and finish with the remaining sauce.'])
recipe('Black bean & rotini chili bowls','bowls',24,{pasta:2,beans:1.5,corn:1,sauce:1.5},['Boil rotini for the time on the box and drain.',beanStep,'Add the drained corn and marinara to the beans and bring to a gentle bubble. Simmer for 5 minutes, stirring regularly.','Fold in the noodles until coated and hot. Thin with warm water as needed.'])
recipe('Cheddar egg breakfast wraps','eggs',15,{eggs:2,cheddar:1,wraps:2,beans:1},[beanStep,eggStep,'Warm each tortilla until soft. Lay the filling across the middle, add torn cheddar and roll tightly. Toast on both sides in a dry skillet.'],{am:true})
recipe('Peanut & banana yogurt oats','oats',12,{oats:2,pb:1,banana:1,yogurt:1},['Bring water to a simmer using the oat package ratio. Cook the oats until tender, stirring near the end.','Mash half the banana and mix it through the hot oats with the peanut butter. Let cool for a few minutes.','Spoon the plain yogurt over the oats. Finish with the remaining banana, thinly sliced.'],{am:true})
recipe('Beef & egg breakfast skillet','eggs',18,{beef:1,eggs:2,cheddar:1},[beefStep,eggStep,'Tear the cheese over the scrambled eggs. Cover off the heat until melted, then serve while warm.'],{am:true})
recipe('Chicken & cheddar omelet','chicken',25,{chicken:1.5,eggs:2,cheddar:1},[henStep,'Set the cooked chicken aside on a clean plate and shred with two forks. Warm a nonstick pan over medium-low heat.','Beat the eggs and pour into the pan. When the edges set, lift them gently to let liquid run underneath.','Top with shredded chicken and cheddar, fold over and cook through to 160°F (71°C) in the egg layer.'])
recipe('Seared beef patties with cheddar','beef',20,{beef:1.75,cheddar:1.5},['Shape the beef into thin, evenly sized patties on a separate board. Wash hands and utensils.','Heat a nonstick skillet over medium-high heat. Cook the patties on both sides until a thermometer inserted sideways into the center registers 160°F (71°C).','Turn off the heat, layer on the cheddar and cover briefly to melt. Transfer to a clean plate.'])
recipe('Chicken & beef skillet','chicken',25,{beef:1,chicken:1.5},[henStep,'Transfer the chicken to a clean plate. Use a separate utensil to add the raw beef.',beefStep,'Return the chicken to the pan with a splash of water. Toss to coat with the juices and heat until steaming.'])
recipe('Pan-seared beef & eggs','beef',20,{beef:1.5,eggs:2},[beefStep,'Move the beef to one side of the pan and tip the pan slightly to coat the other side with the juices.',eggStep,'Combine the beef and eggs and serve on a clean plate.'])
recipe('Beef & rice with golden banana','beef',35,{beef:1,whiteRice:2.25,banana:1,corn:1},[riceStep,beefStep,'Stir drained corn into the beef until steaming, then spoon over rice.','Slice a firm banana lengthwise. Lay it cut side down in a clean nonstick skillet over medium heat for a minute or two, turn when golden and serve alongside the bowl.'])
recipe('Chicken & vegetable rice with warm banana','chicken',35,{chicken:1,whiteRice:2.5,vegMix:1.5,banana:1},[riceStep,henStep,'Drain the mixed vegetables. Warm through in the pan with the chicken, then spoon over the rice.','Halve a firm banana lengthwise and brown in a dry nonstick skillet over medium heat. Serve the warm fruit on the side.'])
recipe('Beef & vegetable macaroni','beef',25,{beef:.75,macaroni:2.5,vegMix:1.5},[elbStep,beefStep,'Add drained vegetables to the pan. Stir until steaming, scraping up the browned bits with a small splash of pasta water.','Toss with the drained elbows and reduce until the liquid lightly coats the pasta.'])
recipe('Chicken & bean rice plate','chicken',35,{chicken:1,whiteRice:2,beans:1,banana:1,corn:1},[riceStep,henStep,beanStep,'Combine the drained corn, beans and chicken over low heat until steaming. Spoon over the rice. Serve with sliced fresh banana for dessert.'])
recipe('Salmon, corn & rice wraps','fish',30,{salmon:1,whiteRice:1.5,corn:1,wraps:2,cheddar:1},[riceStep,'Drain and heat the corn in a pan, stir in the rice and warm through.',fishStep,'Let excess moisture evaporate before filling the wraps. Warm each tortilla in a dry pan just until it bends without cracking. Place cheese and filling in a short strip below the center, leaving both sides clear. Tuck the sides inward and roll away from you. Set seam side down in the warm pan until it holds together. Serve extra filling alongside.'])
recipe('Pan-crisped chicken & vegetable pilaf','chicken',35,{chicken:1,whiteRice:3,oil:1,vegMix:1},[riceStep,henStep,'Drain the vegetables well. Heat the olive oil in a wide skillet over medium heat and stir in the rice. Flatten it lightly and let the underside turn golden.','Break the rice into pieces. Add vegetables and chicken and stir until hot throughout.'])
recipe('Golden chicken & black bean skillet','chicken',35,{chicken:1,whiteRice:2.5,beans:1,oil:1.5},[riceStep,henStep,'Remove the chicken and stir the drained beans into half the oil. Crush a few beans, add a splash of water and warm through.','Toss the rice and chicken in the remaining oil until lightly browned. Serve the beans over the rice.'])
recipe('Sizzling beef & vegetable rice','beef',30,{beef:.75,whiteRice:3,oil:.5,vegMix:1.5},[riceStep,beefStep,'Push the beef to one side, then add the oil and well-drained vegetables. Cook until the edges begin to brown.','Fold in the rice. Spread out in a thin layer and cook for another minute, then toss and divide between bowls.'])
// Extra directions for the original recipes. Always measure from the scaled shopping lines.
// Keep existing built-in meal indices stable. Extra recipes appear when requested.
const previousMealCount=meals.length
const tofuStep='Drain and pat the tofu dry, then cut it into even cubes. Heat the measured oil over medium heat. Turn the cubes gently until browned and hot throughout, following the package instructions.'
const turkeyStep='Keep raw poultry and utensils apart from prepared food. Brown the turkey in a skillet, breaking up large pieces. Check the center with a food thermometer for 165°F (74°C). Wash hands, surfaces and utensils after handling raw turkey.'
recipe('Crispy tofu & broccoli rice bowl','tofu',30,{tofu:2,broccoli:1.5,whiteRice:1.5,oil:.5},[riceStep,tofuStep,'Steam the broccoli according to its package. Layer broccoli and tofu over the rice.'],{preference:'tofu'})
recipe('Spinach & tomato tofu scramble','tofu',15,{tofu:2,spinach:.5,tomatoes:1,oil:.4,avocado:1},[tofuStep,'Break the cubes into crumbles. Stir in washed spinach and halved tomatoes until the greens wilt. Top with sliced avocado.'],{am:true,preference:'tofu'})
recipe('Ground turkey & black bean bowl','turkey',30,{turkey:1.5,beans:1,whiteRice:1.5,corn:.5},[riceStep,turkeyStep,beanStep,'Drain and heat the corn. Spoon over rice with the cooked turkey and beans.'],{preference:'turkey'})
recipe('Turkey & egg breakfast wrap','turkey',20,{turkey:1,eggs:2,wraps:1,spinach:.25},[turkeyStep,'Fold in washed spinach until wilted.',eggStep,'Warm the tortilla as directed, fill with turkey and egg, then roll.'],{am:true,preference:'turkey'})
recipe('Tuna & avocado rice bowl','tuna',25,{tuna:1,whiteRice:1.5,avocado:1,corn:1,spinach:.4},[riceStep,'Rinse the spinach and slice the avocado. Drain and heat the corn. Layer over the rice and flake in the ready-to-eat tuna.'],{preference:'tuna'})
recipe('Tuna & bean wraps','tuna',10,{tuna:1,wraps:2,beans:1,tomatoes:1,spinach:.25},[beanStep,'Wash and chop spinach and tomatoes. Flake the ready-to-eat tuna over the beans. Warm the tortillas, divide the filling and roll.'],{preference:'tuna'})
// Append dishes to preserve the IDs of saved recipes. All macros come from the basket.
recipe('Chicken & peanut rotini with broccoli','chicken',30,{chicken:1.5,pasta:1.5,broccoli:1,pb:1},[
 'Boil the rotini as directed. Reserve a mug of the starchy water before draining.',henStep,
 'Steam the broccoli according to the package. Cut larger florets to match the pasta.',peanutStep,
 'Take the pan off the heat. Toss the rotini and broccoli with the chicken, folding in the sauce a little at a time. If it clumps, loosen with the reserved water.'],{inspiration:sourcePath+'peanut-noodles-with-chicken/'})
recipe('Crisp tofu & peanut noodle bowls','tofu',25,{tofu:2,pasta:1.5,pb:1,broccoli:1,oil:.5},[
 'Boil the rotini until tender, following the package time. Drain and set aside.',tofuStep,
 'Cook the broccoli as directed, then let the steam escape so the sauce will stick.',peanutStep,
 'Dress the pasta and broccoli in a wide bowl. Set the browned tofu on top to keep the edges crisp.'],{inspiration:sourcePath+'peanut-tofu-noodle-bowls/'})
recipe('Roasted tomato chicken & yogurt rice','chicken',35,{chicken:1.5,whiteRice:1.75,tomatoes:2,yogurt:.5,spinach:.25,oil:.5},[
 riceStep,'Heat the oven to 425°F. Halve the washed tomatoes and toss with the oil. Place cut side up on a rimmed pan and roast until wrinkled at the edges, about 15 minutes.',henStep,
 'Stir washed spinach through the rice until wilted. Spoon the warm tomatoes and chicken over it. Swirl a little of the tomato juice into the yogurt and spoon on top off the heat.'])
recipe('Skillet turkey & chickpea pasta','turkey',25,{turkey:1.5,pasta:1.5,sauce:1.5,spinach:.5,cheddar:.5},[
 'Cook rotini according to its label. Save a little pasta water and drain the rest.',turkeyStep,
 'Add marinara and let it bubble gently. Fold in the spinach in handfuls until wilted. Toss in the pasta and a splash of pasta water. Scatter grated cheddar over the skillet and cover off heat until melted.'])
recipe('Salmon & black bean tostadas','fish',18,{salmon:1.5,beans:1,wraps:2,tomatoes:1,avocado:1,yogurt:.25},[
 beanStep,'Heat the tortillas in a dry pan over medium heat, turning until the edges curl and the centers crisp. Cool them on a rack.',
 'Dice washed tomatoes. Mash the avocado with the yogurt until streaky. Open the cooked salmon pouch and flake into a clean bowl. Spread the beans over each crisp tortilla. Top with salmon, tomatoes and avocado cream.'])
recipe('Berry yogurt breakfast toast','yogurt',10,{bread:2,yogurt:1.5,berries:1,pb:.75},[
 'Prepare blueberries according to the package. Crush lightly with the back of a fork and set aside to cool.',
 'Toast bread until crisp. Spread peanut butter to the edges, then add a spoonful of thick yogurt. Swirl in the berries. Serve the rest as a yogurt bowl alongside.'],{am:true,base:1})
recipe('Banana oat skillet cakes','oats',18,{banana:1,eggs:2,oats:1,yogurt:1,oil:.25},[
 'Mash the ripe banana smooth. Beat in eggs, stir in the oats and leave for 5 minutes to soften. Keep the raw batter away from the serving plate.',
 'Warm a nonstick skillet over medium low heat with the measured oil. Spoon in small rounds with space to turn them. Flip once the edges are set and the bases release. Cook the centers to 160°F (71°C). Top with cold Greek yogurt.'],{am:true,base:0})
recipe('Black bean egg melts','eggs',18,{eggs:2,bread:2,beans:1,spinach:.25,cheddar:1},[
 beanStep,'Toast the bread. Spread the beans on it. Wilt spinach in the warm nonstick pan with a splash of water.',eggStep,
 'Divide the eggs between the slices. Top with grated cheddar and cover loosely for a minute while the cheese softens.'],{am:true,base:13})
const tips={
 0:'Use the liquid ratio on the oat label and stir often as the mixture thickens. Mash half the banana into the warm oats and slice the rest on top.',
 1:'Cool the prepared berries before assembly. Add the granola just before eating so it stays crisp.',
 2:'Wash and halve the avocado before scooping out the flesh. If making several servings, toast in batches and assemble just before serving.',
 6:'Set the cooked chicken on a clean board for a few minutes. Slice across the grain, then divide the rice, chicken and broccoli evenly between plates.',
 7:'Drain the corn and rinse the beans before heating. Wash and halve the tomatoes. Fluff the rice after resting and add the avocado only when ready to serve.',
 8:'Keep a few spoonfuls of pasta water before draining. Loosen the sauce with a splash at a time, stirring until it clings to the spirals.',
 13:'Reduce the heat once the eggs go in. Sweep the edges toward the middle with a spatula so the curds cook evenly.',
 14:'Leave the cooked oats covered for a minute to thicken. Fold in the fruit gently so the blueberries stay intact.',
 15:'Press the banana slices gently into the spread. Cut into halves and eat while the toast is still crisp.',
 16:'Reserve a little pasta water to loosen the sauce. Toss the pasta over low heat until every piece is coated.',
 17:'Toast the cut sides of the bread and pat the washed greens dry. Place the greens below the tomato to keep the bread crisp.',
 18:'Drain the corn and rinse the beans before heating. Spread the rice in a thin layer to brown lightly before adding the eggs.',
 19:'Drain any cooking liquid from the broccoli. Halve the washed tomatoes and gently fold in diced avocado last.'
}
for(const [i,tip] of Object.entries(tips))meals[i].tip=tip
const extras=[]
const refs={
 energy:'https://www.canada.ca/en/health-canada/services/food-nutrition/healthy-eating/dietary-reference-intakes/tables/equations-estimate-energy-requirement.html',
 food:'https://fdc.nal.usda.gov/',fruit:'https://www.fda.gov/food/nutrition-food-labeling-and-critical-foods/raw-fruits-poster-text-version-accessible-version',
 cdc:'https://www.cdc.gov/physical-activity-basics/guidelines/adults.html',nhs:'https://www.nhs.uk/live-well/exercise/strength-exercises/',
 chip:'https://www.chipotle.com/content/dam/chipotle/menu/nutrition/US-Nutrition-Facts-Paper-Menu-3-2025.pdf'
}
const maps=q=>'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(q)
const nearbyMenu = new Map()
function branch(i,area){
 if(meals[i]?.branch)return meals[i].branch
 if(area===-1||i>8)return nearbyMenu.get(i)
 const a=areas[area], chip=i===3,addr=a[chip?6:5]
 const link=chip?'https://locations.chipotle.com/ma/boston/'+addr.toLowerCase().replaceAll(' ','-'):'https://www.sweetgreen.com/locations/'+a[4]
 return {addr,link,source:chip?'https://drivethruindex.com/restaurants/us/ma/boston/chipotle-'+a[7]:link,nut:chip?refs.chip:'https://www.sweetgreen.com/nutrition/'+a[4],price:i===3?a[8]:i===4?1395:a[9]}
}
function dist([lat,lng],[lat2,lng2]){return Math.hypot((lat-lat2)*69,(lng-lng2)*69*Math.cos(lat*Math.PI/180))}
// Health Canada DRI adult maintenance equations. y, cm, kg.
function energyFactors(sex,activity){
 const coeff=sex==='M'?[[753.07,10.83,6.5,14.10],[581.47,10.83,8.30,14.94],[1004.82,10.83,6.52,15.91],[-517.88,10.83,15.61,19.11]]:
 [[584.90,7.01,5.72,11.71],[575.77,7.01,6.60,12.14],[710.25,7.01,6.54,12.34],[511.83,7.01,9.07,12.56]]
 return coeff[activity]
}
function energy(sex,activity,age,cm,kg){
 const [a,b,c,d]=energyFactors(sex,activity)
 return Math.round((a-b*age+c*cm+d*kg)/10)*10
}
const defaults=()=>({area:-1,budget:2200,basis:'portion',people:1,skips:[],likes:[],goal:'maintain',cal:2000,protein:100,style:'mix',favorite:'Any',veg:false,avoid:[],count:3,prices:{},pantry:[],custom:false,fee:0})
const diets={any:'No restriction',vegetarian:'Vegetarian',vegan:'Vegan',pescatarian:'Pescatarian',carnivore:'Carnivore'}
const dietOf=p=>p.diet&&Object.hasOwn(diets,p.diet)?p.diet:p.veg?'vegetarian':'any'
function dietOK(m,p){
 const d=dietOf(p)
 if(d==='any')return true
 if(d==='carnivore')return !!m.items&&Object.keys(m.items).every(k=>['beef','chicken','eggs','salmon','cheddar','yogurt'].includes(k))
 if(d==='pescatarian')return !m.meat||!!m.fish
 if(d==='vegan')return m.vegan===true||(!m.brand&&!m.meat&&!m.avoid.includes('egg')&&!m.avoid.includes('dairy')&&!m.items.granola&&!m.items.bread)
 return !m.meat
}
// Match any relevant ingredient, including secondary proteins, rather than just the recipe category.
const foods={chicken:'Chicken',beef:'Beef & steak',fish:'Fish',salmon:'Salmon',tuna:'Tuna',turkey:'Turkey',pork:'Pork',eggs:'Eggs',beans:'Black beans',yogurt:'Greek yogurt',cheddar:'Cheese',pb:'Peanut butter',rice:'Rice',oats:'Oats',pasta:'Pasta',bread:'Bread & toast',wraps:'Tacos & wraps',bowls:'Grain bowls',sandwich:'Sandwiches & burgers',greens:'Salads & greens',spinach:'Spinach',avocado:'Avocado',broccoli:'Broccoli',tomatoes:'Tomatoes',corn:'Sweet corn',banana:'Bananas',berries:'Berries',potatoes:'Potatoes',tofu:'Tofu',pizza:'Pizza'}
const foodNames={chicken:/\b(chicken|poultry)\b/i,beef:/\b(beef|steak|cheeseburger)\b/i,fish:/\b(fish|tuna|salmon|cod|tilapia)\b/i,salmon:/\bsalmon\b/i,tuna:/\btuna\b/i,turkey:/\bturkey\b/i,pork:/\b(pork|ham|bacon|carnitas)\b/i,eggs:/\beggs?\b/i,beans:/\bbeans?\b/i,yogurt:/\byogh?urt\b/i,cheddar:/\b(cheese|cheddar|feta|mozzarella)\b/i,pb:/peanut butter/i,rice:/\brice\b/i,oats:/\boat(s|meal)?\b/i,pasta:/\b(pasta|noodles|macaroni|rotini|spaghetti|mac)\b/i,bread:/\b(bread|toast)\b/i,wraps:/\b(wraps?|tacos?|burritos?|tortillas?|quesadillas?)\b/i,bowls:/\bbowls?\b/i,sandwich:/\b(sandwich(es)?|burgers?)\b/i,greens:/\b(salads?|greens?|lettuce|kale|spinach)\b/i,spinach:/spinach/i,avocado:/avocado|guacamole/i,broccoli:/broccoli/i,tomatoes:/\btomato(es)?\b/i,corn:/\bcorn\b/i,banana:/banana/i,berries:/berr(y|ies)/i,potatoes:/potato|fries/i,tofu:/\b(tofu|sofritas)\b/i,pizza:/\bpizza\b/i}
function hasFood(m,k){
 if(!Object.hasOwn(foods,k))return false
 const it=m.items||{}
 if(it[k]||m.tag===k||k==='rice'&&it.whiteRice||k==='pasta'&&it.macaroni||k==='fish'&&m.fish||k==='greens'&&it.spinach)return true
 return foodNames[k].test(m.n)
}
function valid(i,p){
 const m=meals[i]
 return !!m&&(!p.cookLimit||m.brand||m.mins<=p.cookLimit)&&(!m.preference||p.likes?.includes(m.preference))&&!m.manualOnly&&!(p.skips||[]).some(k=>hasFood(m,k))&&dietOK(m,p)&&!m.avoid.some(k=>p.avoid.includes(k))&&!(m.brand&&(p.style==='home'||!branch(i,p.area)))&&
  !(m.custom||m.unchecked&&(p.avoid.length||dietOf(p)!=='any'))
}
// Pack changes only affect purchase quantity and cost. A recipe substitution
// changes the ingredient used for both nutrition and the consolidated basket.
function packYield(k,p){return p.packageChoices?.[k]?.yieldN??goods[k][3]}
function price(k,p){return p.packageChoices?.[k]?.cost??p.prices[k]??goods[k][2]}
function noPrice(k,p){return !p.packageChoices?.[k]&&goods[k].unpriced&&p.prices[k]==null}
const equivalents={rice:'whiteRice',whiteRice:'rice',beans:'corn',corn:'beans'}
function alternative(i,k,p){
 const m=meals[i],to=equivalents[k]
 if(!to||p.skips?.includes(to)||p.skips?.includes('rice')&&to==='whiteRice'||!m?.items?.[k]||m.items[to]||p.avoid.length||!dietOK(m,p)||goods[k][5]!==goods[to][5])return
 return to
}
function substitute(i,k,p){
 return p.ingredientChoices?.[i]?.[k]&&alternative(i,k,p)||k
}
function info([i,q],p){
 const m=meals[i],items={},facts=[0,0,0,0];let cost=0,incomplete=false
 if(m.brand){
  cost=p.prices[priceKey(i,p)]??branch(i,p.area).price
  m.facts.forEach((x,j)=>facts[j]=x*q)
 }else for(const [original,units] of Object.entries(m.items)){
  const k=substitute(i,original,p),g=goods[k],v=units*goods[original][4]/g[4]
  items[k]=v*q*(p.people||1)
  if(noPrice(k,p))incomplete=true
  else cost+=price(k,p)*items[k]/packYield(k,p)
  facts.forEach((_,j)=>facts[j]+=g[6+j]*v*q)
 }
 return {i,q,m,items,facts,incomplete,cost:Math.round(cost)}
}
function totals(plan,p,added=typeof PaceWeek==='undefined'?extras:PaceWeek.extras()){
 const rows=plan.map(x=>info(x,p)),basket={},facts=[0,0,0,0]
 let portion=0,orders=0,packages=0
 for(const row of rows){
  facts.forEach((_,i)=>facts[i]+=row.facts[i])
  portion+=row.cost
  if(row.m.brand)orders+=row.cost
  for(const [k,v] of Object.entries(row.items))basket[k]=(basket[k]||0)+v
 }
 if(p.skipRecipes)for(const k of Object.keys(basket))delete basket[k]
 if(p.moreGroceries)for(const [k,v] of Object.entries(p.moreGroceries))if(Object.hasOwn(goods,k)&&Number.isInteger(v)&&v>0&&v<=120)basket[k]=(basket[k]||0)+v
 let unpriced=p.buyMissing||0
 for(const [k,v] of Object.entries(basket))if(!p.pantry.includes(k)){
  if(noPrice(k,p))unpriced++
  else packages+=Math.ceil(v/packYield(k,p))*price(k,p)
 }
 packages+=p.buyCost||0
 let additions=0,missing=0
 for(const item of added){
  facts.forEach((_,i)=>facts[i]+=item.facts[i])
  if(item.cost==null)missing++
  else additions+=item.cost
 }
 portion+=additions
 const checkout=orders+packages+p.fee+additions
 portion+=p.fee
 return {rows,basket,facts:facts.map(Math.round),portion,orders,packages,checkout,additions,missing,unpriced,portionMissing:!!missing||rows.some(r=>r.incomplete),used:p.basis==='portion'?portion:checkout}
}
const slots=p=>p.count===2?['Lunch','Dinner']:p.count===4?['Breakfast','Lunch','Dinner','Snack']:['Breakfast','Lunch','Dinner']
function choices(label,p){
 const breakfast=label==='Breakfast'||label==='Snack'
 return meals.flatMap((m,i)=>valid(i,p)&&((i<3||!!m.am)===breakfast)&&!(label==='Snack'&&m.brand)?[i]:[])
}
const sizes=Array.from({length:11},(_,j)=>(j+2)/4)
const sizesFor=(m,label)=>m.brand?[1]:label==='Snack'?sizes.slice(0,3):sizes
function plans(p){
 // Enumerate all lunch/dinner pairs. For longer days keep a diverse shortlist of partial days.
 // Per-person nutrition, group groceries, pantry supplies and whole-pack rounding mirror totals().
 const labels=slots(p),cart=p.basis==='cart',wanted=p.style==='mix'?1:p.style==='out'?2:0
 const base=totals([],p,p.weeklyPool?[]:undefined),goalC=Math.max(1,p.cal-base.facts[0]),goalP=Math.max(1,p.protein-base.facts[1])
 const keys=Object.keys(goods),idx=new Map(keys.map((k,j)=>[k,j]))
 const cost=keys.map(k=>p.pantry.includes(k)?0:price(k,p)),pack=keys.map(k=>packYield(k,p))
 const initial=keys.map(k=>base.basket[k]||0),totalShare=labels.length===2?2:labels.length===3?2.8:3.2
 const share=l=>l==='Snack' ? .4 : l==='Breakfast' ? .8 : 1
 const normC=Math.max(1,p.cal),normP=Math.max(1,p.protein)
 const options=labels.map(l=>choices(l,p).flatMap(i=>{
  const m=meals[i],out=!!m.brand
  return sizesFor(m,l).map(q=>{
   const row=info([i,q],p),items=Object.entries(row.items)
   const missing=items.some(([k])=>noPrice(k,p)&&(!cart||!p.pantry.includes(k)))
   const extra=(out&&branch(i,p.area).estimate&&p.prices[priceKey(i,p)]==null ? .026 : 0)+
    (m.unchecked ? .012 : 0)+(p.likes?.length&&!p.likes.some(k=>hasFood(m,k)) ? .055 : 0)+(missing ? 12 : 0)+
    Math.max(q-1.5,0)*.009+Math.max(q-2.5,0)*.018+Math.abs(row.facts[0]-goalC*share(l)/totalShare)/normC*.032+
    (out&&l!=='Lunch' ? .0005 : 0)
   return {i,q,c:row.facts[0],pr:row.facts[1],out:+out,fav:m.brand===p.favorite,extra,
    pay:out||!cart?row.cost:0,list:cart&&!p.skipRecipes?items.map(([k,v])=>[idx.get(k),v]):[]}
  })
 }))
 if(options.some(a=>!a.length))return []
 const sequence=labels.length===4?[0,3,1,2]:labels.length===3?[0,1,2]:[0,1]
 let pool=[{rows:[],c:0,pr:0,spend:base.used,out:0,fav:false,extra:0,qty:initial}],part=0
 for(const j of sequence){
  part+=share(labels[j])
  const end=j===sequence.at(-1),fraction=end?1:part/totalShare
  const results=new Map(),choicesHere=options[j],unique=choicesHere.some(o=>o.i!==choicesHere[0].i)
  for(const left of pool){
   const qty=left.qty,stem=left.rows.map(x=>x?.[0]).join(',')+'|'
   let last=-1,pairKey
   for(const right of choicesHere){
    if(unique&&left.rows.some(row=>row&&row[0]===right.i))continue
    const c=left.c+right.c,pr=left.pr+right.pr,out=left.out+right.out,fav=left.fav||right.fav
    let spend=left.spend+right.pay
    for(const [k,v] of right.list)spend+=cost[k]*(Math.ceil((qty[k]+v)/pack[k])-Math.ceil(qty[k]/pack[k]))
    const excess=p.weeklyPool?0:Math.max(0,spend-p.budget)
    const dc=Math.abs(Math.round(c)-goalC*fraction)/normC,dp=(Math.round(pr)-goalP*fraction)/normP
    const extra=left.extra+right.extra
    // Protect against large shortfalls. Protein over the target is a smaller tie-breaker.
    const score=(excess?10+excess/p.budget*3:0)+dc*(end?1.65:1.15)+(dp<0?-dp*(end?2:1.12):dp*.19)+
     (end&&(dc>.04||dp<-.025) ? .12 : 0)+extra+spend/p.budget*(end ? .012 : .07)+
     (end?Math.abs(out-wanted)*.058+(wanted&&p.favorite!=='Any'&&!fav ? .063 : 0):Math.max(0,out-wanted)*.04)
    if(last!==right.i){
     last=right.i
     pairKey=stem+right.i
     if(end){
      const lunch=left.rows[j-1][0]
      pairKey=(labels.length===2?'':left.rows[0][0]+'|'+(left.rows[3]?.[0]??'')+'|')+Math.min(lunch,right.i)+'|'+Math.max(lunch,right.i)
     }
    }
    const key=end?pairKey:pairKey+'|'+(labels.length===2?right.q:Math.round(c/130))
    if(results.get(key)?.score<=score)continue
    const rows=left.rows.slice();rows[j]=[right.i,right.q]
    const nextQty=end?null:qty.slice()
    if(!end)for(const [k,v] of right.list)nextQty[k]+=v
    results.set(key,{score,c,pr,spend,rows,out,fav,extra,qty:nextQty})
   }
  }
  const sorted=Array.from(results.values()).sort((a,b)=>a.score-b.score)
  if(end){
   if(!p.weeklyPool)return sorted.slice(0,100).map(o=>o.rows)
   // Retain affordable, diverse home menus even where many restaurants rank well.
   const home=sorted.filter(o=>!o.out)
   const low=home.filter(o=>Math.abs(o.c-p.cal)<=p.cal*.1&&o.pr>=p.protein*.9)
    .sort((a,b)=>a.spend-b.spend||a.score-b.score)
   return [...new Set([...sorted.slice(0,100),...home.slice(0,50),...low.slice(0,35)])].map(o=>o.rows)
  }
  if(labels.length===2){pool=sorted;continue}
  // Retain low-cost shared-ingredient paths as well as the best nutrient matches.
  const low=sorted.slice().sort((a,b)=>a.spend-b.spend||a.score-b.score).slice(0,50)
  pool=Array.from(new Set([...sorted.slice(0,300),...low]))
 }
 return []
}
function swapOptions(plan,j,p){
 const label=slots(p)[j]
 return choices(label,p).filter(i=>i!==plan[j][0]&&!plan.some(([other])=>other===i)).map(i=>{
  return sizesFor(meals[i],label).map(q=>{
   const day=totals(plan.map((r,k)=>k===j?[i,q]:r),p)
   const [c,pr]=day.facts,over=Math.max(0,day.used-p.budget)
   const score=(over?10+3*over/p.budget:0)+1.65*Math.abs(c-p.cal)/p.cal+Math.abs(pr-p.protein)*(pr<p.protein?2:.19)/p.protein
   return {day,i,q,score}
  }).sort((a,b)=>a.score-b.score)[0]
 }).sort((a,b)=>a.score-b.score)
}
function priceKey(i,p){return (meals[i].code||i)+'@'+(branch(i,p.area)?.key??p.area)}
return {energyFactors,previousMealCount,foods,foodNames,hasFood,packYield,noPrice,alternative,substitute,diets,dietOf,dietOK,sizes,swapOptions,extras,areas,locs,shops,gyms,machines,goods,meals,refs,maps,branch,dist,energy,defaults,valid,price,info,totals,slots,choices,plans,nearbyMenu,priceKey}
})()
// Drive Thru Index typical pickup prices in cents. See app.js for the source of each series.
const pricesByState=[{"AL":655,"TX":659,"GA":659,"NC":659,"TN":659,"SC":659,"OK":659,"LA":659,"MS":659,"KY":665,"AR":665,"WV":665,"IN":675,"KS":675,"ID":675,"VA":679,"OH":679,"UT":679,"WI":679,"IA":679,"FL":685,"PA":685,"MO":685,"NM":685,"ND":685,"SD":685,"MI":689,"NV":689,"NE":689,"MD":699,"IL":699,"MN":699,"MT":699,"AZ":709,"DE":709,"WY":709,"NJ":725,"CO":725,"ME":725,"NH":735,"MA":739,"OR":739,"RI":739,"CT":745,"NY":749,"WA":749,"CA":799,"HI":825,"DC":759},{"ND":915,"WY":915,"MN":920,"KS":920,"MS":920,"MO":935,"WV":935,"OH":950,"NC":950,"MI":950,"AL":950,"OK":950,"TX":965,"FL":965,"IL":965,"GA":965,"CO":965,"IN":965,"SC":965,"NV":965,"KY":965,"UT":965,"TN":970,"NE":980,"AR":980,"LA":980,"MT":980,"VA":995,"WA":995,"OR":995,"IA":995,"ID":995,"NM":995,"SD":995,"AZ":1010,"WI":1010,"PA":1015,"MD":1015,"NH":1015,"DE":1015,"MA":1020,"RI":1020,"NJ":1035,"CT":1035,"ME":1035,"VT":1035,"CA":1070,"NY":1135,"DC":1035},{"LA":189,"KS":189,"TX":199,"TN":199,"AL":199,"WV":199,"NM":199,"HI":199,"SD":199,"ND":199,"WY":199,"VT":199,"NC":209,"IN":219,"GA":219,"KY":219,"MS":219,"ID":219,"CO":229,"MN":229,"MD":229,"IA":229,"NE":229,"DE":229,"FL":239,"MO":239,"VA":239,"OK":239,"SC":239,"OH":249,"MI":249,"WI":249,"WA":249,"AR":249,"NV":249,"PA":259,"UT":259,"CA":269,"NY":269,"NH":279,"ME":279,"MT":280,"OR":289,"MA":289,"CT":289,"AK":289,"IL":299,"AZ":299,"NJ":299,"RI":299,"DC":249}]

