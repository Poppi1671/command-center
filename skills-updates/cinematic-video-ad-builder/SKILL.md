---
name: "cinematic-video-ad-builder"
description: "Research winning ads on the top ad-spy sites, then make original cinematic video ads (inspired, never copied) for any of Dr. Graham's products with his Command Center, ElevenLabs Studio and Video Express, using only real product photos. Use for any ad, trending-ad or ad-spy request."
---

# Cinematic Video Ad Builder

This is how every product ad gets made. Ads are a top priority. **Run this for every product that goes into the store:** winning-ad research first, then real photos, then one video per winning pattern, then the ad copy pack. Deliver all three before the product is called launched. Work in Dr. Graham's signed-in Chrome. He can't see well: short sentences, one next move, and send him pictures of the work as you go.

## Hard rules
- **Real product photos only.** Never generate or redraw the product. AI may create the scene around it (rooms, people, light), never the product itself.
- **Uncheck "Share this in the public gallery"** on every Video Express creation. It turns itself back on each time the dialog opens.
- **Cinematic prompts in every box Video Express asks for:** subject, setting, light, camera move, mood, music, plus negatives ("no text, no logos, do not change the product").
- **Inspired, never copied.** Take a winning ad's pattern (hook type, structure, offer mechanic, proof style, pacing). Never take its words, footage, music, models, logos, brand name or claims. Side-by-side test: if a viewer would think ours is the same ad or brand, redo it.
- **Honest claims only.** Use only facts on the store page. If a fact is unconfirmed (a disc count, a size), leave it out of the ad. No health or growth claims, no before/after (the FDA treats hair-growth claims as drug claims; Meta and Google flag the account).
- **Stop for one yes before:** export, posting or publishing, spending ad money, entering passwords. Generating clips and voiceovers inside his paid plans is fine.

## Step 0a: Find the winning ads (research before building)
Search the top sites for the product's keyword (and 2–3 close keywords). Run in his signed-in Chrome: a cloud browser gets blocked by Meta after one or two searches.

| Site | What to pull | Winner signal |
|---|---|---|
| **Meta Ad Library** (facebook.com/ads/library, US, Active, keyword) | Total result count, hooks, offers, formats | Still active **30+ days**, or one advertiser running **3+ versions** |
| **TikTok Creative Center → Top Ads** (ads.tiktok.com/business/creativecenter, US, last 30 days) | Top ads by likes / CTR for the keyword or category | Top 20 rank, high CTR label |
| **TikTok Shop data: Kalodata or FastMoss** | Best-selling listings and the videos driving sales | High units sold in the last 7–30 days |
| **Google Ads Transparency Center** (adstransparency.google.com) | Competitor search and Shopping ads | Same ad still live across months |
| **Ad spy tools he has logins for: Minea, PiPiAds, BigSpy, AdSpy, promer.ai** | Sort by days running, engagement or estimated spend | Long run + high engagement |
| **Foreplay** (if he has it) | Save winners to a swipe board | — |

1. Collect **5–10 winners**. If fewer than 3 are verified, say so. Never pad the list.
2. **Swipe table:** advertiser · days running · platform · format · hook (first 3 sec) · offer · proof used · link. Label each row **Verified** (seen live, with date) or **Pattern only** (from articles or search, unverified).
3. **Break each winner into its pattern:** hook type (question, callout, "don't say I didn't put you on", myth vs truth, POV, unboxing, problem close-up), structure with seconds, offer mechanic (BOGO, bundle, % off, gift), proof style (reviews, checklist, demo, comparison), visual style (UGC, studio hero, caption-on-screen).
4. **Recreate as ours:** new hook and copy in the brand's voice (no line of 5+ words matching theirs); only our real product photos and video; our real price and bundle; only real reviews and numbers (never invent testimonials, customer counts, ratings or results); drop claims we can't back.
5. Pick the **top 3 patterns** and make one ad per pattern (Steps 1–4). Each ad names the winner pattern it came from.
6. **No Chrome connected?** Do what the cloud allows (web search, one Ad Library pass), label it Pattern only, and build a draft from the real photo with ffmpeg so he has something to watch. Say plainly that it's a draft and not verified research.

## Step 0: Pick the product
The best ad product is very visual in motion, has an impulse price under about $40, fits the season, and already has several real photos on the store. Check the store page and price first. If the product has only 1 photo, add real supplier photos to the store before making the ad.

## Step 0b: Get the real supplier photos (exact match)
- Store photos named `S` + 32 hex characters (for example `Sf3e49...6aM.webp`) came from AliExpress. That code is AliExpress's image ID.
- In a signed-in aliexpress.us tab, fetch `/w/wholesale-<keywords>.html` and search the HTML for the code. The nearest `"productId"` is the exact listing. Fetch `/item/<id>.html` and read `"imagePathList"` for the full gallery. Prefer a listing whose first image is the store's photo.
- Check every candidate photo before adding it (screenshot a contact sheet). **Skip** photos with another brand's name or watermark, the wrong quantity, a different color or size than the store sells, Chinese-only text, or claims the store page doesn't make.
- Show Dr. Graham the picks (blue = on store now, green = add, red = skip with the reason), send the review as pictures in chat, and add them after his yes with productUpdate `media` (originalSource = the AliExpress image URL). Remove a bad store photo with fileUpdate `referencesToRemove`.
- No match on AliExpress usually means the product came from CJdropshipping. Ask him to sign into CJ once.

## Step 1: Command Center Video Studio (shot plan)
- Open urbancanvasapparelco.com/desk, then Make > Video & Voice > Video Studio. The form is in an iframe (/desk/video-studio.html), so fill it with JS through `document.querySelector('iframe').contentDocument`.
- Field ids: hero, prod, hook, offer (product name + price), url, the setting select, then s1/s2/s3 (shot prompts), t1/t2/t3 (on-screen text), an (ad name).
- The tool's auto-written shots are built for apparel (crowns, jackets). Always rewrite s1 to s3 for the actual product.
- 15 to 30 second formula: **Hook** (stop the scroll, emotion, 0 to 6s), **Product** (start from the real product photo), **Offer** (name, price, free shipping, store address).

## Step 2: Video Express clips (app.videoexpress.ai)
- Set Vertical 9:16. Create with AI > Create Video From Prompt.
- **Scene shots (hook, offer):** type a cinematic Image Prompt, then Create Image, check the still, write the Video and Audio Prompt, then Create Video.
- **Product shots (real photo):** Video Express needs a 9:16 image. In the page, fetch the Shopify CDN photo (`?width=1080&format=png`), draw it on a 1080x1920 canvas with a blurred, darkened copy behind it and the real square photo centered and unchanged. Upload it through Media Library > Images > Upload file: click Upload file, then set the File on `input[type=file]` with a DataTransfer and dispatch `change`, then click Upload files. Then in Create Video From Prompt, use Use from Library > Images > pick it > Choose, and write a motion-only prompt (slow push-in, light sweep, twinkling stars) that says to keep the product and its text exactly as they are.
- Make the extra real photos move too (360 views, what's in the box). Every real photo can become a moving shot.
- Clips take 3 to 4 minutes each and land in Media Library > My AI Videos.

## Step 3: Voiceover (Command Center ElevenLabs Studio)
- /desk/eleven.html > Voice. Default voice is Dr Robert Graham (his voice), quality Best. Script about 12 seconds: hook, product, features, price, free shipping, web address spelled for speech ("gifts four us dot site").
- To move the audio into Video Express: read the `audio` element blob, upload it to Shopify Files (stagedUploadsCreate, POST the form from the page, fileCreate), then fetch the CDN URL in the Video Express tab and upload it into Media Library > Audio.

## Step 4: Build the timeline
- Drag clips to the video track in order. Click the track's close-gaps button (the first icon on the track row).
- Voiceover goes on its own track from 0s.
- Add a top track for text. Text Animations > Lower Third Animation 2 (gold). Hook card in the first 3 to 4 seconds, offer card ("PRODUCT $XX.XX" / "FREE US SHIPPING · STORE.SITE") over the offer shot to the end. A new text drop lands long and can push other clips, so trim and re-place after every drop.
- Text cards do not show in the preview, only after export.
- Save the project as "[Store] [Product] Ad [n]". Check one frame from each shot, and send him the pictures.

## Step 4b: Ad copy pack (every product)
Write it ready to paste, from store facts only:
- **3 angles**, with Dr. Graham's top pick marked: (A) gift or emotion, (B) problem and solution or how it works, (C) value or bundle and price.
- For each angle: **primary text** (under 125 characters), **headline** (under 40 characters), **description** (under 30 characters), **CTA button** (Shop Now).
- **5 extra hooks** (6 words max) to test as the opening text card.
- **1 video caption** for Instagram and TikTok with 3 to 5 hashtags.
- Every line names the real price and "free US shipping" only if the store offers it. No unconfirmed numbers.
- Make one video per angle when it's worth testing: same clips, new hook card and new offer card text (duplicate the Video Express project and save it as Ad 2, Ad 3).

## Step 5: Approval, then launch
- Ask for one yes to export. Send him the finished video to watch.
- After his yes on the video, set up the campaign in the working ad account (Meta Ad Account #1) with a stop-loss: about $10/day; pause at $25 spent with no add-to-cart, or $50 with no sale.
- Check that tracking works (Meta pixel, Google purchase conversion) before spending.

## Also
- ChatGPT and Manus can make extra cinematic versions. Give them the same rules: attach the real product photo, never redraw it, cinematic shot list, honest claims.
- Artistly needs him signed in first. Ask once, and use the Google button if it has one.
- When campaigns run, tell him when an ad needs a new hook, headline or thumbnail.