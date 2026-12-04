---
name: year-round-ad-factory
description: Make 9:16 commercial video ads (3 angles) plus the ad copy pack for any Dr. Graham product from its real store photo, using the Command Center Ad Studio or the ad-factory script. Use for any "make the ads / commercials / video ads" request, every new product, and the monthly ad refresh.
---

# Year-Round Ad Factory

Every product gets **3 videos (angles A, B, C) + 1 copy pack** before it counts as launched.
Short sentences. One next move. Send Dr. Graham pictures of the work.

## Hard rules
- **Real product photos only.** Never generate or redraw the product.
- **Store facts only.** Read the live product page first. No health, growth or before/after claims. No unconfirmed numbers. "Free shipping" only if the store says it.
- Watch the photo for **another brand's name or claims the store doesn't make**. Flag it to him before ads spend.
- **Stop for one yes** before posting, publishing, ad spend or passwords.

## Step 1 · Pull the facts (Shopify connector)
GraphQL query `products(query:"title:*<keyword>*")`: title, descriptionHtml, variants (price, compareAtPrice), media images, onlineStoreUrl.
Photo URL for the tools = CDN url + `&width=1080&format=png`. Shopify CDN allows cross-origin loads.

## Step 2 · Write the spec
Copy `ad-factory/products/batana-glow.json` to `ad-factory/products/<product>.json`. Fill:
- `photo`, `facts` (pasted from the store page), `page`.
- `angles` A-gift, B-howto, C-value. Each has 4 text cards: t1 hook (0–4s), t2 product (4–8s), t3 benefit (8–11.5s), t4 offer (11.5–16s: name + price / bundle / STORE.SITE). Each card = `[["Big line",72],["Small line",44]]`. Big line under 22 characters.

## Step 3 · Render
- **Cloud or terminal:** `python3 ad-factory/make_ad.py ad-factory/products/<product>.json` → `ad-factory/out/<product>-<angle>.mp4` (1080x1920, 16s, H.264). Add `--audio vo.mp3` to lay a voiceover under it. `--angle B-howto` for one.
- **In Chrome (Command Center):** open `/desk/ad-studio.html`. Pick a preset or paste the photo URL, fill the cards, optional voiceover file, then **Make all 3**. Add a new product as a new entry in the `PRESETS` object at the top of the script.
- Check 4 frames (2s, 6s, 10s, 14.5s) as a contact sheet before showing him.

## Step 4 · Voiceover (optional, his voice)
`/desk/eleven.html` > Voice > "Dr Robert Graham", quality Best. About 12 seconds: hook, product, use, price, web address spelled for speech ("gifts four us dot site"). Download, then add with `--audio` or the Ad Studio file picker.

## Step 5 · Copy pack (paste-ready, from facts only)
For angles A, B, C: Primary (<125 chars), Headline (<40), Description (<30), CTA Shop Now. Mark the top pick. Add 5 extra hooks (6 words max) and 1 IG/TikTok caption with 3–5 hashtags. Save as `ad-factory/products/<product>-copy.md`.

## Step 6 · Approval, then launch
Send the 3 videos + copy pack. After his yes: Meta Ad Account #1, about $10/day per winner. Stop-loss: pause at $25 spent with no add-to-cart, or $50 with no sale. Check Meta pixel and Google purchase conversion first.

## Year-round rhythm
- **New product:** full run, same day it lists.
- **Every 2 weeks:** new hook cards on the running winner (fatigue fix).
- **Seasonal:** swap t1 for the season (Valentine's, Mother's Day, Back to School, Black Friday, Christmas). Same clips, new hook.
- Log each ad in the Command Center: product, angle, date, spend, result.

## Upgrade path (when he's signed in to Chrome)
Video Express clips (motion from the real photo, Vertical 9:16, public-gallery box OFF) replace the pan shots for a more cinematic cut. Same text cards and copy pack.
