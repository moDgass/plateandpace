# Plate & Pace

[Use the live app](https://plateandpace.pages.dev/) · [Open the GitHub Pages preview](https://modgass.github.io/plateandpace/) · [Mohamed Gassama’s portfolio](https://modgass.github.io/)

A meal planner that shows what you eat and what you buy. It combines a daily food budget, nutrition goals, nearby places and workouts. The cost of a portion can be much lower than the price of the packages you need to buy.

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
