# Plate & Pace

[Use the live app](https://plateandpace.pages.dev/) · [Open the GitHub Pages preview](https://modgass.github.io/plateandpace/) · [Mohamed Gassama’s portfolio](https://modgass.github.io/)

Pace AI builds a week of meals, workouts and groceries around your food budget, nutrition goals, nearby stores and schedule.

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

## Shop by store

Choose **See store plan** on a weekly plan, or ask Pace “How much could I save by splitting my groceries across stores?” The calculation uses the weekly list and nearby price data on your device. The store breakdown stays on the device.

1. Compare **Lowest total**, **Up to 2** and **One store**. Pace can mix pack sizes to meet the same quantities. It keeps specific products separate and skips ingredients marked as already in the pantry.
2. Review the estimated savings against the cheapest complete one-store grocery quote, including eligible package sizes. If no store can price the entire basket, Pace shows the available prices and leaves savings unavailable.
3. Choose **Use this plan & shop** to update the weekly checkout and open a checklist with branch addresses, pack counts, price sources and maps. Choose **Change plan** to adjust the number of stops or return to the original list.

The figures cover the current list within the selected radius. Local prices can include dated listings, observations and shelf prices you enter. Equivalent ingredients may differ by brand. Travel, unentered taxes and extra trip fees can reduce savings. Orders and entered fees are included once in weekly spending.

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
