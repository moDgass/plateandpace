# Plate & Pace

[Use the live app](https://plateandpace.pages.dev/) · [Open the GitHub Pages preview](https://modgass.github.io/plateandpace/) · [Mohamed Gassama’s portfolio](https://modgass.github.io/)

A meal planner that shows what you eat and what you buy. It combines a daily food budget, nutrition goals, nearby places and workouts. The cost of a portion can be much lower than the price of the packages you need to buy.

## Start with a conversation

[Start a new plan with Pace AI](https://plateandpace.pages.dev/#setup) or open the app from its home page. Pick your main goal or describe it in your own words. Choose an area, a daily or weekly budget, meal preferences, nutrition targets, and a training location and schedule. Review the meals, total spending and workout before selecting **Create my plan**. Returning users can resume their saved plan or go through the steps again.

Quick choices, city and ZIP searches, GPS, and the optional nutrition estimator work on the device. Using **Send to AI** during setup shares the typed response and setup step name with Cloudflare. Leave private details out of messages. The directory covers US locations. Nearby choices, prices and gym equipment vary by area.

[Chat with Pace AI](https://plateandpace.pages.dev/#pace) to ask a question, preview a change, refine it in a follow-up, then apply or discard it. Try “Swap lunch for something with more protein and give me a 30-minute home workout.” The planner checks meal options, prices, equipment and exercise limits on your device. The chat shows an undo option after you apply changes.

Sending an AI message shares the text, up to two recent exchanges and a short plan summary with Cloudflare Workers AI. Expand the sharing details to preview the summary. Avoid entering personal or medical details. Closing the chat clears the conversation in the app. The daily AI allowance is shared. The guided option below also works when AI is unavailable.

[Plan with Pace](https://modgass.github.io/plateandpace/#coach) turns short phrases or quick choices into an editable meal and workout plan. Try “I live in Bloomington, IN. I spend $140 a week, like chicken and rice, skip dairy and lift at home.” Check the selections before applying them. The guide uses a local phrase matcher. It discards messages and sends no chat transcript to a server. Verify ingredients separately with food providers.

Use the [workout guide](https://modgass.github.io/plateandpace/#workout-chat) to set a level, equipment, time and demonstration figure. Open a lift to see start and finish poses, change variations or log weight, reps and effort. Workout history offers editing, deletion and separate opt-in saving in this browser. The privacy reset clears both plans and workout history.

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
