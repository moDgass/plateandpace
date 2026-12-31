# Plate & Pace

[Use the live app](https://plateandpace.pages.dev/) · [Open the GitHub Pages preview](https://modgass.github.io/plateandpace/) · [Mohamed Gassama’s portfolio](https://modgass.github.io/)

Pace AI builds a week of meals, workouts and groceries around your food budget, nutrition goals, nearby stores and schedule.

## Voice messages and longer requests

Tap the microphone in Pace AI or setup. Speak for up to 45 seconds in English. **Transcribe** stops the recording and sends the clip to Cloudflare Workers AI to turn it into an editable draft. Choose **Stop** to play it back or redo it first. Cancel with the × button. Add another clip to continue a longer thought, or **Undo** to restore what you had typed. Check the budget, dates and targets before choosing **Send to AI**.

The app keeps the clip in memory and never writes it to your account. Keep private information out of recordings. The microphone requires website permission. Device-only mode and guided chat use installed on-device speech where supported and never upload recordings. On unsupported devices, use offline keyboard dictation or type. Text messages have no app word count or 600-character cutoff. The service still has a 1 MiB total request safeguard, AI context and free usage limits. No billing upgrade is required.

## Google accounts and cross-device sync

Open [Account](https://plateandpace.pages.dev/#account) in a regular browser. Choose **Sign in with Google**. On the first device, build a plan and choose **Save this plan & sync**. On another device, sign in with the same Google account and choose **Open saved plan**. Check for **Synced** before closing the tab. **Sync now** checks for changes from another device. Two different versions trigger a choice before either is replaced.

Accounts are optional. The GitHub Pages preview and standalone file link to the main app for sign-in. Guest copies remain in their original browser and site. If you have a guest copy you want to keep, sign in from that copy on the main site. Opening a different account copy replaces unsaved changes in that tab.

An account holds one active daily or weekly plan, its grocery items, quantities, prices, pantry and checklist, meal and snack checkmarks, training schedule and equipment, completion marks and the latest 300 exercise logs. It includes preferences such as food exclusions, budget and nutrition targets. Exact GPS, gym name, body measurements, pasted receipts and chat transcripts stay out of the sync record. GPS plans use a nearby city. Store and restaurant selections can still indicate your area.

Sign-in lasts for the tab session. **Sign out** clears that tab's account copy. Use **Delete account** to remove the plan and Plate & Pace sign-in after Google verifies your identity. Guest copies are managed separately. [Firebase Spark](https://firebase.google.com/docs/projects/billing/firebase-pricing-plans) has free quotas. When sync is unavailable, keep the tab open and retry.

## Using the daily planner

- **Set up the week.** Choose a goal or edit one of the starting prompts. Examples only fill the text box. In Meals, limit the cooking time per home recipe and pick a balanced menu, more variety or repeated recipes. The planner still checks dietary filters, nutrition targets and the cost of whole packages.
- **Ask Pace.** Try “What’s for dinner tomorrow?”, “Show my weekly nutrition”, “How much protein do I have left?” or “Move my Monday workout to Tuesday.” Quick answers use this device. The destination for a workout must be an open day. In-progress sessions stay where they are. Simple swaps such as “Make Wednesday dinner cheaper” show a preview. Confirm or discard changes, or undo the last applied change before closing the chat. Select **Device only** in chat to keep questions and supported edits on your device. Try “Set my weekly budget to $110 and schedule 4 workouts per week”, “Make my workouts 30 minutes” or “How do I cook dinner tomorrow?” Unrecognized requests in this mode stay in your text box. Other messages sent to AI use Cloudflare.
- **Cook and log.** Tap a home dish and choose **Start cooking mode**. Check ingredients and step through the method. When the recipe repeats, you can see the combined quantities without changing the grocery list. Use **Log meal** after eating. **Progress** counts your selected serving and any snacks you marked. A different dish or portion needs a fresh checkmark. Saving a meal plan does not automatically save these checkmarks. To keep them, enable plan saving, then turn on remembering checkmarks in Progress.
- **Swap one meal.** Search by dish or ingredient. Sort by best fit, price, protein or prep time. The budget filter excludes incomplete prices. Weekly swaps count shared packages across all seven days. **Undo swap** is available until the plan changes.
- **Shop.** In the grocery checklist or Shop by store, hide picked items and copy the remaining list. The checklist distinguishes estimated items in the cart from items still to buy. The full budget remains unchanged.
- **Train.** Start or resume a workout one block at a time. Timers for warm-up and cardio can be paused or reset. For strength blocks, check movement diagrams, rest between sets and log weights and reps. Marking a block complete without logging adds no weight record.

## Start with a conversation

[Start a new plan with Pace AI](https://plateandpace.pages.dev/#week) or open the app from its home page. Pick your main goal or describe it in your own words. Choose an area, a daily or weekly budget, meal preferences, nutrition targets, and a training location and schedule. Pick a start date and how many days to train. Review the meals, total spending and workouts before selecting **Create my week**. Returning users can resume their saved plan or go through the steps again.

Quick choices, city and ZIP searches, GPS, and the optional nutrition estimator work on the device. Using **Send to AI** during setup shares the typed response and setup step name with Cloudflare. Leave private details out of messages. The directory covers US locations. Nearby choices, prices and gym equipment vary by area.

[Chat with Pace AI](https://plateandpace.pages.dev/#pace) to ask a question, preview a change, refine it in a follow-up, then apply or discard it. Try “Swap lunch for something with more protein and give me a 30-minute home workout.” The planner checks meal options, prices, equipment and exercise limits on your device. The chat shows an undo option after you apply changes.

Sending an AI message shares the text, up to two recent exchanges and a short plan summary with Cloudflare Workers AI. Expand the sharing details to preview the summary. Avoid entering personal or medical details. Closing the chat clears the conversation in the app. The daily AI allowance is shared. The guided option below also works when AI is unavailable.

[Plan with Pace](https://modgass.github.io/plateandpace/#coach) turns short phrases or quick choices into an editable meal and workout plan. Try “I live in Bloomington, IN. I spend $140 a week, like chicken and rice, skip dairy and lift at home.” Check the selections before applying them. The guide uses a local phrase matcher. It discards messages and sends no chat transcript to a server. Verify ingredients separately with food providers.

Use the [workout guide](https://modgass.github.io/plateandpace/#workout-chat) to set a level, equipment, time and demonstration figure. Open a lift to see start and finish poses, change variations or log weight, reps and effort. Workout history offers editing, deletion and separate opt-in saving in this browser. The privacy reset clears both plans and workout history.

## Plan and shop for seven days

Try asking Pace to “Plan my week with $100 for groceries, home meals and three workouts.” A daily amount is multiplied by seven. A weekly amount is kept to the cent. The planner tries combinations of meals, checks nutrition each day and counts whole packages across the entire week. It shows budget overruns and nutrition gaps when preferences are hard to meet.

- Choose a day to open its meals or workout. Swapping one meal updates the shared grocery list. Changing the overall budget or food preferences rebuilds the week.
- Open **Full week** to expand each day and inspect portions, exercises and recovery days. Use **Workouts → Edit days** to move sessions.
- **Grocery list** shows the packages needed after pantry items, plus orders and extra costs. **Shop with a checklist** tracks items picked up while keeping their cost in the total.
- Pace favors nearby stores with more ingredient prices and compares costs for similar coverage. Partial coverage can include labeled estimates. Open **Compare stores** for branch quotes and price dates. Enter a shelf price where needed. Taxes, tips and fees are included only if you add them.

### Review the basket before checkout

Open **Cost by store** on a single-store or split shopping checklist. Each store shows the estimated cost in your cart, what remains, and a count of unpriced lines. **Hide picked** narrows both this breakdown and **Save CSV** to items still needed. The file includes the store, product, pack, quantity, estimated line total, price status and pickup status. A missing price stays blank. The CSV is generated on your device.

Run `node --test basket-export.test.cjs` to check totals, filtering and spreadsheet escaping. Run `node integrity.mjs` to verify the asset references.

## Shop by store

Choose **See store plan** on a weekly plan, or ask Pace “How much could I save by splitting my groceries across stores?” The calculation uses the weekly list and nearby price data on your device. The store breakdown stays on the device.

1. Compare **Best trip**, **Low prices**, **Up to 2** and **One store**. Pace can mix pack sizes to meet the same quantities. It keeps specific products separate and skips ingredients marked as already in the pantry.
2. Review the estimated savings against the cheapest complete one-store grocery quote, including eligible package sizes. If no store can price the entire basket, Pace shows the available prices and leaves savings unavailable.
3. Choose **Use this plan & shop** to update the weekly checkout and open a checklist with branch addresses, pack counts, price sources and maps. Choose **Change plan** to adjust the number of stops or return to the original list.

The figures cover the current list within the selected radius. Local prices can include dated listings, observations and shelf prices you enter. Equivalent ingredients may differ by brand. Travel, unentered taxes and extra trip fees can reduce savings. Orders and entered fees are included once in weekly spending.

### Is the extra stop worth it?

**Best trip** compares grocery packages, round-trip fuel and the value of driving and extra stops. **Up to 2** and **One store** limit the number of stops. **Low prices** prioritizes the grocery bill. Travel is shown separately from your food budget. The comparison includes driving for the single store too. If no store has a complete price list, there is no estimate of savings against a single store.

Open **Gas & time settings** to enter your own pump price or change the defaults of 28 mpg, $15 per hour and ten minutes per additional stop. Set time to $0 for a cash comparison. Ask “Are the extra stops worth it at 24 mpg and $4 per gallon?” to try different values before applying them. Opening **Round trip** shows the order of stops, miles and time for each leg, including the drive back.

The planner checks every subset and stop order for up to ten priced branches. In larger searches it compares every single store, a shortlist for splits and the grocery-only plan. The start point is the selected city or ZIP reference point, or a one-time device location. The [Bloomington street network](assets/btown-roads.js) uses © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Each row contains latitude and longitude in hundred-thousandths of a degree relative to 39, -87, a snap flag and triples of destination index, meters and modeled seconds. The local calculation uses road directions and speeds estimated by street type. It may miss turn restrictions. Elsewhere the app labels rough estimates using 1.3 times direct distance at 25 mph. Tolls are excluded.

[Route planner](https://plateandpace.pages.dev/#route) lets you choose up to ten nearby grocery stops across the US even without a priced basket. It compares all stop orders, includes the return trip and reports any improvement over the order in which you selected stores. In the weekly planner, **Best trip** compares priced groceries and travel together.

The regular gas feed uses weekly [EIA survey prices](https://www.eia.gov/dnav/pet/pet_pri_gnd_a_epmr_pte_dpgal_w.htm) and [US Gas Gauge](https://usgasgauge.com/gas-price-data) state data adapted under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The app labels surveys and estimates, prioritizing a same-state city series within 15 miles, then state, regional and national data. A manually entered price takes priority. The tab uses a dated snapshot if the feed fails and stops using old readings after two weeks. When no valid data remains it labels an example of $3.50/gal. All users receive the same table. The browser identifies the state from simplified [US Census boundaries](https://www.census.gov/geographies/mapping-files/time-series/geo/cartographic-boundary.html).

**Check roads online** is optional for up to twelve priced branches. Pace compares combinations locally, then checks up to four leading round trips with [TomTom Routing](https://docs.tomtom.com/routing-api/documentation/tomtom-maps/v1/calculate-route). These include a one-store comparison if a single store can fill the basket. The fastest possible trip may be outside this shortlist. In **Road check details**, **Check every store pair** requests a separate [Matrix Routing](https://docs.tomtom.com/matrix-routing-v2-api/documentation/synchronous-matrix) comparison.

New online checks can switch to [ArcGIS Simple routing](https://developers.arcgis.com/rest/routing/route-service-direct/) as TomTom approaches its free routing allowance or if TomTom is unavailable. ArcGIS uses current speeds where covered and typical speeds elsewhere. It does not supply a separate congestion delay. The app displays the provider and timestamp. Powered by Esri.

Online checks share the start rounded to three decimals and store coordinates via Cloudflare with TomTom or Esri, or with [FOSSGIS](https://routing.openstreetmap.de/about.html) for standard OSRM road times. Providers may log coordinates and IP addresses. The app reuses identical live routes in the current tab for five minutes. A Google Maps link shares the rounded start and stops only when opened. Automatic weekly routing requires opt-in. Previously saved consent covers the original providers. Switch automatic checks off and back on under Route planner to include ArcGIS.

### Free traffic allowances

The counter is shared by the live site and GitHub preview. It reserves provider units before each request, including unsuccessful attempts. Cache hits use no units. The counter only sees requests through this app after installation. It can differ from the account billing dashboards. Limits follow [TomTom Freemium](https://docs.tomtom.com/pricing) and [ArcGIS Location Platform](https://location.arcgis.com/pricing/).

| Service | Free per period | Pace stops at | Fallback |
| --- | ---: | ---: | --- |
| TomTom routes | 20,000 routes | 18,000 | ArcGIS when permitted |
| TomTom Matrix | 2,500 transactions | 2,250 | Keep or check the leading trips |
| ArcGIS Simple routing | 20,000 routes | 18,000 | Standard times or a labeled local estimate |

Pace switches the entire new batch before it would exceed its budget. TomTom restarts automatically in a new UTC calendar month. ArcGIS uses this account's billing period beginning on the 30th Pacific time, capped at the last day of a short month. Keep TomTom on Freemium and ArcGIS pay-as-you-go disabled. All stop ordering happens in Pace. It never asks ArcGIS for paid stop optimization or matrix services.

## Try a comparison

1. Open the [Bloomington sample](https://modgass.github.io/plateandpace/#packs-bloomington) in a fresh browser profile.
2. Compare the peanut butter packages. The smaller jar lowers the estimated checkout while raising the cost of the portion slightly. Switching jars keeps the same serving.
3. Try your own package size and shelf price or restore the original. Missing prices leave a subtotal. Prices, portions and availability can vary by branch.
4. In **Personalize**, set a portion budget and an optional separate checkout limit. Review the shopping list and meals together.

## What's included

The GitHub Pages version runs the browser app with a dated menu snapshot and bundled store listings. The [Cloudflare version](https://plateandpace.pages.dev/) receives weekly menu updates and supports live price checks at participating stores. The GitHub site displays the menu check date. Each store listing has its own source and date when available.

Plans stay in your browser. Saving is optional. This site and the Cloudflare site store plans separately. The **Privacy & reset** panel explains optional location searches, external links and local storage. See **Sources & assumptions** for data providers, attribution and coverage. The assets folder includes the Inter and ZXing licenses. The club, local place and Open Prices datasets have their own attribution and ODbL terms in the app.

## Local preview

Run `python -m http.server 8000 --bind 127.0.0.1` from the repository and open [localhost](http://127.0.0.1:8000/). No API keys, dependency installation or build step are needed. After changing a script or stylesheet, run `node integrity.mjs --update` to refresh the asset references and `node integrity.mjs` to verify them. Include the updated HTML with those changes.

## Checking a personalized week

Pace AI lets people review a transcript or typed introduction before applying changes. Weekly budgets are stored in cents. The monthly conversion uses 12 months divided by 52 weeks. Estimated portion costs and the seven-day checkout are shown separately. Swap reprices the basket for each portion, ranks close substitutions and flags missing local quotes. It preserves the other meals.

Select the calorie or protein target for a breakdown. The adult maintenance calculator uses the [2023 DRI energy equations](https://www.canada.ca/en/health-canada/services/food-nutrition/healthy-eating/dietary-reference-intakes/tables/equations-estimate-energy-requirement.html) and asks for overall activity. The optional lifting target uses 0.7 g per pound. [Resistance training research](https://pubmed.ncbi.nlm.nih.gov/28698222/) gives context for the population average. Neither number is a prescription. Recalculate to get a personalized breakdown after a reload.

For a gym plan, select a nearby gym or choose a manual setup. Check the equipment at that specific branch. The presets are editable starting points. Upper/lower sessions can repeat or cycle through A/B or A/B/C. The searchable exercise library uses original SVG diagrams, with separate primary and assisting muscles and static start and finish views for reduced motion. Exercise diagrams are general cues. Check the setup instructions on the actual machine.
## Branch equipment and training details

Bloomington equipment profiles come from the official [Planet Fitness on W 3rd](https://www.planetfitness.com/gyms/bloomington), [Anytime on E 3rd](https://www.anytimefitness.com/locations/bloomington-indiana-2822) and [Anytime near Ellettsville on Cypress](https://www.anytimefitness.com/locations/bloomington-indiana-5471). The first list of each branch is built from the published inventory, checked on Dec 31, 2026. Selection requires the correct brand, source identifier and coordinates. Categories and illustrative examples never imply a particular machine. Use the club list to reset your changes. Equipment can change and the list does not show real-time occupancy.

The public /api/gym-equipment feed contains all three clubs. A weekly GitHub Actions task checks the fixed public club URLs when access is permitted. Valid data is published to the gym-inventory branch, separate from the app. Cloudflare reads and validates the public file and caches it for six hours. Invalid pages and blocked requests leave the previously published list and its date in place. Planet Fitness currently prevents the automated check. Club choice, account information, location and measurements are excluded from these requests.

The optional detailed activity calculation estimates everyday needs first. It adds rough weekly training energy above quiet time, averaged over seven days. The standard overall mode uses the DRI equations unchanged. Activity costs use typical [Adult Compendium](https://pacompendium.com/) estimates. The detailed calculation is a planning approximation. No change in body composition is guaranteed. Strength splits can repeat or rotate through two or three versions. A full-body rotation advances each workout. Paired splits advance each time the same session type recurs.

### Exercise demonstrations

The exercise library, workout cards and guided sessions use a shared 3D skeleton. The embedded adult meshes were adapted from [MakeHuman's CC0 core assets](https://www.makehumancommunity.org/about/license.html) and the [MPFB game rig](https://github.com/makehumancommunity/mpfb2). Geometry, playback and rendering work locally with a 2D canvas and depth buffer. There are no external media requests. The model uses joint constraints, approximate equipment dimensions and illustrative muscle regions. Highlights do not measure activation. The camera button cycles between three-quarter, side, back and front views. Reduced motion starts at a still frame. Use Switch sides on one-sided demonstrations to view the mirrored movement. The rig mirrors in three dimensions before projecting the camera, recalculating lighting and depth. The local source package includes studio-kinematics.mjs and studio-qa.mjs for geometry and playback regression checks. These checks cannot establish clinical safety or certify a specific machine.

Equipment references include the [Mayo Clinic leg press](https://www.mayoclinic.org/healthy-lifestyle/fitness/multimedia/leg-press/vid-20084684), [seated row](https://www.mayoclinic.org/healthy-lifestyle/fitness/multimedia/seated-row/vid-20084688), [ACE lat pulldown](https://www.acefitness.org/resources/everyone/exercise-library/158/seated-lat-pulldown/) and [standing chest fly](https://www.acefitness.org/resources/everyone/exercise-library/160/standing-chest-fly/).

Form references include [ACE on the Romanian deadlift](https://www.acefitness.org/continuing-education/certified/may-2025/8865/the-ace-do-it-better-series-the-romanian-deadlift/), [ACE on bench press](https://www.acefitness.org/resources/everyone/exercise-library/5/chest-press/), [Mayo Clinic on seated curls](https://www.mayoclinic.org/healthy-lifestyle/fitness/multimedia/seated-hamstring-curl/vid-20084685) and [Mayo Clinic on knee extensions](https://www.mayoclinic.org/healthy-lifestyle/fitness/multimedia/knee-extension/vid-20084686).
