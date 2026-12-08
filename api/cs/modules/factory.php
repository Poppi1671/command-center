<?php
/* Phase 6 (12/08/2026): Marketing & Content Factory. Turns a campaign into ready-to-edit DRAFT pieces:
   - social:     one approved/draft piece → a version per platform, fitted to that platform's length and format
   - fundraiser: GGFG / GRBH fundraiser kit (flyer, outreach email, phone script, 3 follow-ups, group-order steps, timeline, thank-you, partnership ask)
   - launch:     product launch kit (listing with price and margin, launch checklist, 3-email flow, ad angles)
   - strategy:   strategy sheet (objective, offer, phases, day 3/7/14 checkpoints, revenue ladder, real results so far)
   Plain templates filled from the campaign, the brand kit and real results. No AI, nothing invented: every unknown is a [bracket] to fill.
   Every piece starts as a Draft and goes through the normal review. Running a kit twice skips pieces that already exist. */
declare(strict_types=1);

/* Common platform specs (12/2026). Lengths are the platform maximum; "shows" is what people see before "more". */
const CS_CHANNELS = [
  'instagram_feed' => ['label' => 'Instagram feed', 'kind' => 'social_post', 'max' => 2200, 'shows' => 125, 'size' => '1080×1350 (4:5)', 'tags' => '3–5 hashtags'],
  'instagram_reel' => ['label' => 'Instagram Reel', 'kind' => 'social_post', 'max' => 2200, 'shows' => 55, 'size' => '1080×1920 (9:16), first 3 seconds = hook', 'tags' => '3–5 hashtags'],
  'facebook'       => ['label' => 'Facebook', 'kind' => 'social_post', 'max' => 63206, 'shows' => 125, 'size' => '1080×1350 (4:5) or 1080×1080', 'tags' => '0–2 hashtags'],
  'tiktok'         => ['label' => 'TikTok', 'kind' => 'social_post', 'max' => 4000, 'shows' => 80, 'size' => '1080×1920 (9:16), hook in the first 2 seconds', 'tags' => '3–5 hashtags'],
  'youtube_short'  => ['label' => 'YouTube Short', 'kind' => 'video_script', 'max' => 5000, 'shows' => 100, 'size' => '1080×1920 (9:16), under 60 seconds', 'tags' => '2–3 hashtags'],
  'x'              => ['label' => 'X (Twitter)', 'kind' => 'social_post', 'max' => 280, 'shows' => 280, 'size' => '1600×900 (16:9)', 'tags' => '0–1 hashtag'],
  'linkedin'       => ['label' => 'LinkedIn', 'kind' => 'social_post', 'max' => 3000, 'shows' => 210, 'size' => '1200×627 or 1080×1080', 'tags' => '3 hashtags'],
  'pinterest'      => ['label' => 'Pinterest', 'kind' => 'social_post', 'max' => 500, 'shows' => 100, 'size' => '1000×1500 (2:3), title up to 100 characters', 'tags' => 'keywords, no hashtags'],
  'threads'        => ['label' => 'Threads', 'kind' => 'social_post', 'max' => 500, 'shows' => 500, 'size' => '1080×1350 (4:5)', 'tags' => '1 topic tag'],
  'email'          => ['label' => 'Email', 'kind' => 'email', 'max' => 20000, 'shows' => 50, 'size' => 'subject under 50 characters, one button', 'tags' => 'none'],
  'sms'            => ['label' => 'Text message (SMS)', 'kind' => 'other', 'max' => 160, 'shows' => 160, 'size' => 'one 160-character message, include "Reply STOP to stop"', 'tags' => 'none'],
];
const CS_KITS = ['social', 'fundraiser', 'launch', 'strategy'];

function cs_fx_first_sentence(string $t): string {
  $t = trim(preg_replace('/\s+/u', ' ', $t) ?? '');
  if ($t === '') return '';
  return preg_match('/^(.{10,220}?[.!?])(\s|$)/u', $t, $m) ? $m[1] : mb_substr($t, 0, 120);
}
/* Fit text into $max characters, cutting at the last sentence (or word) that fits. Never adds words. */
function cs_fx_fit(string $t, int $max): array {
  $t = trim($t);
  if (mb_strlen($t) <= $max) return [$t, false];
  $cut = mb_substr($t, 0, $max);
  $p = max(mb_strrpos($cut, '. ') ?: 0, mb_strrpos($cut, '! ') ?: 0, mb_strrpos($cut, '? ') ?: 0, mb_strrpos($cut, "\n") ?: 0);
  if ($p < $max * 0.4) $p = mb_strrpos($cut, ' ') ?: $max;
  else $p += 1;
  return [rtrim(mb_substr($t, 0, $p)), true];
}
function cs_fx_money(int $c): string { return '$' . number_format($c / 100, 2); }
function cs_fx_or(string $v, string $ph): string { $v = trim($v); return $v === '' ? $ph : $v; }

/* Add one draft piece unless the campaign already has a piece with that title. Same rules and audit as assets.save. */
function cs_fx_add(array $u, array $c, string $kind, string $channel, string $title, string $body, array &$made, array &$skipped): void {
  $title = mb_substr($title, 0, 160);
  if (cs_row('SELECT id FROM cs_assets WHERE campaign_id = ? AND title = ?', [$c['id'], $title])) { $skipped[] = $title; return; }
  $now = time();
  $id = cs_insert('INSERT INTO cs_assets (workspace_id, campaign_id, kind, channel, title, body, file_id, status, version, created_by, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, NULL, ?, 1, ?, ?, ?)',
    [$c['workspace_id'], $c['id'], $kind, mb_substr($channel, 0, 60), $title, $body, 'draft', $u['id'] ?? null, $now, $now]);
  cs_insert('INSERT INTO cs_asset_versions (asset_id, version, title, body, file_id, saved_by, saved_at) VALUES (?, 1, ?, ?, NULL, ?, ?)', [$id, $title, $body, $u['id'] ?? null, $now]);
  $made[] = ['id' => $id, 'title' => $title];
}

function cs_fx_social(array $u, array $c, array $b, array &$made, array &$skipped): void {
  $src = cs_asset_load($u, $b['source'] ?? null);
  if ((int)$src['campaign_id'] !== (int)$c['id']) cs_fail(400, 'Pick a piece from this campaign.');
  $text = trim((string)$src['body']);
  if ($text === '') cs_fail(400, 'That piece has no text yet. Write it first, then make the platform versions.');
  $chs = isset($b['channels']) && is_array($b['channels']) && $b['channels'] ? $b['channels'] : array_keys(CS_CHANNELS);
  $hook = cs_fx_first_sentence($text);
  $offer = trim((string)$c['offer']);
  foreach ($chs as $k) {
    if (!is_string($k) || !isset(CS_CHANNELS[$k])) cs_fail(400, 'Pick valid platforms.');
    $s = CS_CHANNELS[$k];
    if ($k === 'sms') {
      [$fit] = cs_fx_fit($hook, 160 - 52);
      $msg = $fit . ' [short link] Reply STOP to stop.';
      $body = "PLATFORM: {$s['label']} · {$s['size']}\nLENGTH: " . mb_strlen($msg) . " of 160 (the [short link] adds about 20)\n\n" . $msg;
    } elseif ($k === 'email') {
      [$subj] = cs_fx_fit($hook, 50);
      $body = "PLATFORM: {$s['label']} · {$s['size']}\n\nSUBJECT: " . $subj . "\nPREVIEW TEXT: [one line, under 90 characters]\n\n" . $text . "\n\nBUTTON: [button words] → [link]\n\nFooter: unsubscribe link and mailing address (added by Reach).";
    } else {
      $cta = $offer !== '' ? cs_fx_first_sentence($offer) : '[what to do + link]';
      $room = $s['max'] - mb_strlen($cta) - 1 - ($s['max'] <= 500 ? 30 : 40);   // caption + call to action + room for tags fit the limit
      [$fit, $cut] = cs_fx_fit($text, $room);
      $body = "PLATFORM: {$s['label']} · {$s['size']}\nLENGTH LIMIT: " . number_format($s['max']) . " characters · the first {$s['shows']} show before \"more\"\n\n"
        . ($k === 'youtube_short' || $k === 'instagram_reel' || $k === 'tiktok' ? "ON-SCREEN HOOK (first seconds): " . $hook . "\nVOICEOVER / SCRIPT:\n" : "HOOK (first line): " . $hook . "\n\nCAPTION:\n")
        . $fit . ($cut ? "\n[trimmed to fit: finish this line]" : '')
        . "\n\nCALL TO ACTION: " . $cta
        . "\nTAGS: [" . $s['tags'] . "]\nVISUAL: real product photo or approved video only.";
    }
    cs_fx_add($u, $c, $s['kind'], $s['label'], $src['title'] . ' · ' . $s['label'], $body, $made, $skipped);
  }
}

function cs_fx_fundraiser(array $u, array $c, array $ws, array &$made, array &$skipped): void {
  $org = '[Organization name]'; $lead = '[Leader name]'; $me = '[Your name]';
  $goal = cs_fx_or((string)$c['goal'], '[fundraising goal]');
  $offer = cs_fx_or((string)$c['offer'], '[what supporters buy, and the price]');
  $start = cs_fx_or((string)$c['start_date'], '[start date]'); $end = cs_fx_or((string)$c['end_date'], '[end date]');
  $partner = $ws['name'];
  $promise = "No upfront cost. Zero risk. We only succeed when you do.";
  $kit = [
    ['flyer', 'Flyer', "HEADLINE: Help {$org} reach {$goal}\nSUBHEAD: {$promise}\n\nWHAT: {$offer}\nWHEN: {$start} to {$end}\nHOW TO ORDER: [order link or QR code]\nQUESTIONS: [phone] · [email]\n\nFOOTER: In partnership with {$partner}.\nPhotos: real product photos only."],
    ['email', 'Outreach email', "SUBJECT: A no-cost fundraiser for {$org}\n\nHi {$lead},\n\nI'm {$me} with {$partner}. We help churches, schools, nonprofits and teams raise money. {$promise}\n\nWe would love to help {$org} reach this goal: {$goal}.\n\nHere is how it works:\n1. We set up your fundraiser page and flyer for free.\n2. Your members share it from {$start} to {$end}.\n3. Your group keeps [profit per item or percent] of every sale.\n\nCould we talk for 10 minutes this week? Reply with a good time, or call me at [phone].\n\nThank you for all you do,\n{$me}\n{$partner}"],
    ['other', 'Phone script', "OPEN: Hi, is this {$lead}? This is {$me} with {$partner}. Do you have two minutes?\n\nWHY I'M CALLING: We help groups like {$org} raise money with no upfront cost and zero risk. We only succeed when you do.\n\nQUESTION: What are you raising money for this season?\n[Listen. Write down their goal and date.]\n\nOFFER: {$offer}. Your group keeps [profit per item or percent].\n\nASK: Can I send you the flyer and a one-page plan today?\n\nIF BUSY: When is a better time this week?\nIF NO: Thank you. May I check back next season?"],
    ['email', 'Follow-up 1 (day 2)', "SUBJECT: The fundraiser plan for {$org}\n\nHi {$lead},\n\nFollowing up on my note. The plan is simple: no upfront cost, zero risk, and your group keeps [profit per item or percent].\n\nI attached the flyer. Want me to set up your page?\n\n{$me}"],
    ['email', 'Follow-up 2 (day 5)', "SUBJECT: Quick question, {$lead}\n\nWhat date would work best to start? Most groups run [number] days. I can have everything ready in [number] days.\n\n{$me}"],
    ['email', 'Follow-up 3 (day 10)', "SUBJECT: Should I close your file?\n\nHi {$lead},\n\nI don't want to fill your inbox. If now isn't the right time, just say \"later\" and I'll check back next season. If you'd like to start, reply \"yes\" and I'll take it from there.\n\n{$me}"],
    ['other', 'Group-order steps', "1. Leader approves the item and price: {$offer}.\n2. We build the order page and flyer (free).\n3. Members share the link from {$start} to {$end}.\n4. Orders close on {$end}. We print and pack by [date].\n5. Delivery to [one address] on [date], sorted by name.\n6. Your group's share is paid by [date] with a simple report.\n\nTrack every order in the Order Desk. No order, no cost."],
    ['other', 'Launch timeline', "[2 weeks before {$start}] Leader says yes. Pick item and price.\n[10 days before] Flyer and order page approved.\n[1 week before] Announce to members (email + text).\n[{$start}] Orders open. Post on social.\n[Halfway] Reminder with progress toward the goal (real numbers only).\n[2 days before {$end}] Last-call reminder.\n[{$end}] Orders close.\n[{$end} + 10 days] Delivery and payout.\n[{$end} + 14 days] Thank-you and partnership ask."],
    ['email', 'Thank-you message', "SUBJECT: Thank you, {$org}\n\nHi {$lead},\n\nThank you for trusting {$partner}. Together your members raised [real total] for {$goal}.\n\nEvery order was a vote for your mission. We're grateful we got to serve you.\n\nWith gratitude,\n{$me}"],
    ['email', 'Partnership ask', "SUBJECT: Let's plan your next one\n\nHi {$lead},\n\nYour group raised [real total] with no upfront cost. Would you like to make this a yearly partnership? We can plan [season] now, so it's ready when you need it.\n\nReply \"yes\" and I'll send dates.\n\n{$me}\n{$partner}"],
  ];
  foreach ($kit as $k) cs_fx_add($u, $c, $k[0], $k[0] === 'email' ? 'Email' : ($k[0] === 'flyer' ? 'Print' : 'Phone / ops'), 'Fundraiser · ' . $k[1], $k[2] . "\n\nFill every [bracket] before sending. No invented numbers, donors or results.", $made, $skipped);
}

function cs_fx_launch(array $u, array $c, array $ws, array $b, array &$made, array &$skipped): void {
  $brand = json_decode((string)($ws['brand_json'] ?? '{}'), true) ?: [];
  $price = cs_money_in($b['price'] ?? null, 'Price'); $blank = cs_money_in($b['blank'] ?? null, 'Blank cost');
  $print = cs_money_in($b['print'] ?? null, 'Print cost'); $ship = cs_money_in($b['ship'] ?? null, 'Shipping cost');
  $margin = "PRICE AND MARGIN: [enter price and costs in the Content Factory]";
  if ($price > 0) {
    $fee = (int)round($price * 0.029) + 30; $cost = $blank + $print + $ship + $fee; $profit = $price - $cost;
    $margin = "PRICE AND MARGIN\nPrice: " . cs_fx_money($price) . "\nBlank: " . cs_fx_money($blank) . " · Print: " . cs_fx_money($print) . " · Shipping: " . cs_fx_money($ship)
      . "\nCard fee (estimate, 2.9% + 30¢): " . cs_fx_money($fee) . "\nProfit per order: " . cs_fx_money($profit) . " (" . round($profit * 100 / $price) . "% margin)"
      . ($profit * 100 / $price < 40 ? "\nWARNING: under 40% margin. Raise the price or bundle." : '');
  }
  $aud = cs_fx_or((string)$c['audience'], cs_fx_or((string)($brand['audience'] ?? ''), '[who buys this]'));
  $offer = cs_fx_or((string)$c['offer'], '[the offer]');
  $voice = trim((string)($brand['voice'] ?? '')); $tag = trim((string)($brand['taglines'] ?? ''));
  $kit = [
    ['landing_page', 'Listing', 'Store', "TITLE: [Product name] | [main search keyword]\nSEO KEYWORDS: [5–10 words people really search]\nCUSTOMER: {$aud}\nOFFER: {$offer}\n\nDESCRIPTION:\n[2 short lines on the feeling it gives]\n[3 bullets: fabric, fit, print method]\n\nBUNDLE: [2 or 3 items, free shipping]\nUPSELL: [matching item at checkout]\n\n{$margin}\n\nLAYOUT RULES: size, quantity and Add to Cart stacked on the right, trust seals under the button. Only buy buttons are green. Real product photos only."],
    ['other', 'Launch checklist', 'Ops', "- [ ] Title with the main keyword\n- [ ] 5–10 SEO keywords\n- [ ] Customer avatar written: {$aud}\n- [ ] Price and margin checked (40%+)\n- [ ] Bundle set up\n- [ ] Upsell set up\n- [ ] Mockups from real product photos\n- [ ] Print file: 300 DPI, transparent PNG\n- [ ] DTF or DTG chosen for this design\n- [ ] 3-email launch flow approved\n- [ ] 3 ad angles approved\n- [ ] Repeat-purchase hook (next drop, collection, or reorder discount)"],
    ['email', 'Launch email flow', 'Email', "EMAIL 1 (launch day)\nSUBJECT: [It's here: product name]\nBODY: {$offer}\nBUTTON: Shop now → [link]\n\nEMAIL 2 (day 3)\nSUBJECT: [Why we made this]\nBODY: [the story behind the design, 3 short lines]" . ($tag !== '' ? "\nSIGN-OFF: {$tag}" : '') . "\nBUTTON: See it → [link]\n\nEMAIL 3 (day 6)\nSUBJECT: [Last call: bundle ends tonight]\nBODY: [real deadline] · [bundle]\nBUTTON: Get the bundle → [link]"],
    ['ad_copy', 'Ad angles', 'Ads', "ANGLE 1, PAIN → PROMISE\nHook: [the problem {$aud} feels]\nBody: {$offer}\n\nANGLE 2, IDENTITY\nHook: [who wears this and what it says about them]" . ($voice !== '' ? "\nVoice: {$voice}" : '') . "\n\nANGLE 3, PROOF\nHook: [a real review or real order count, only if you have it]\n\nEach ad: real product photo or approved video. One clear button."],
  ];
  foreach ($kit as $k) cs_fx_add($u, $c, $k[0], $k[2], 'Launch · ' . $k[1], $k[3], $made, $skipped);
}

function cs_fx_strategy_text(array $c, array $ws): string {
  $t = cs_campaign_totals((int)$c['id']);
  $d = function (int $days) use ($c) { return $c['start_date'] !== '' ? date('M j', strtotime($c['start_date'] . ' +' . $days . ' days')) : 'Day ' . $days; };
  $res = $t['entries'] ? "Spend " . cs_fx_money($t['spend_cents']) . " · revenue " . cs_fx_money($t['revenue_cents']) . " · ROAS " . ($t['roas'] === null ? '—' : $t['roas'] . 'x') . " · orders " . $t['orders'] . ($t['cpa_cents'] === null ? '' : " · cost per order " . cs_fx_money($t['cpa_cents'])) : 'No results entered yet.';
  $by = cs_all("SELECT channel, SUM(spend_cents) s, SUM(revenue_cents) r, SUM(orders) o FROM cs_results WHERE workspace_id = ? AND channel <> '' GROUP BY channel ORDER BY SUM(revenue_cents) DESC LIMIT 5", [$ws['id']]);
  $chan = $by ? implode("\n", array_map(function ($x) { $s = (int)$x['s']; return '- ' . $x['channel'] . ': revenue ' . cs_fx_money((int)$x['r']) . ', spend ' . cs_fx_money($s) . ', ROAS ' . ($s > 0 ? round((int)$x['r'] / $s, 2) . 'x' : '—') . ', orders ' . (int)$x['o']; }, $by)) : '- No channel results for this business yet.';
  return implode("\n", [
    'STRATEGY SHEET: ' . $c['name'], 'Business: ' . $ws['name'], '',
    'OBJECTIVE: ' . cs_fx_or((string)$c['goal'], '[goal]'),
    'SUCCESS METRIC (one number): ' . cs_fx_or((string)$c['success_metric'], '[example: 20 paid orders in 14 days]'),
    'OFFER: ' . cs_fx_or((string)$c['offer'], '[who it is for · pain · promise · price · guarantee]'),
    'AUDIENCE: ' . cs_fx_or((string)$c['audience'], '[who]'),
    'CHANNELS: ' . cs_fx_or((string)$c['channels'], '[channels]') . ' · BUDGET: ' . ((int)$c['budget_cents'] > 0 ? cs_fx_money((int)$c['budget_cents']) : '[budget]'), '',
    'PHASES',
    '1. Prepare (before ' . $d(0) . '): brief, pieces approved, links tested, tracking on. Owner: [name]',
    '2. Launch (' . $d(0) . ' to ' . $d(3) . '): post and send everything approved. Owner: [name]',
    '3. Optimize (' . $d(4) . ' to ' . $d(14) . '): change one thing at a time (hook, offer or audience). Owner: [name]',
    '4. Scale (after ' . $d(14) . '): only if kept at day 14. Raise budget 20% every 3 days while ROAS holds. Owner: [name]', '',
    'CHECKPOINTS (enter real results first)',
    '- Day 3 (' . $d(3) . '): links, tracking and orders working? Fix anything broken.',
    '- Day 7 (' . $d(7) . '): at least half way to the success metric → KEEP. Under a quarter → FIX one thing.',
    '- Day 14 (' . $d(14) . '): hit the metric → SCALE. Still under half after a fix → KILL and move the budget.', '',
    'REVENUE LADDER',
    '- Free item: [lead magnet]', '- Low-ticket: [under $20]', '- Core offer: ' . cs_fx_or((string)$c['offer'], '[core offer]'), '- Upsell: [at checkout]', '- Recurring: [membership or reorder]', '',
    'RESULTS SO FAR (from entered reports): ' . $res, '',
    'THIS BUSINESS BY CHANNEL (all campaigns, entered reports):', $chan,
  ]);
}

cs_route('factory.kits', 'GET', function () {
  cs_require_user();
  return ['channels' => CS_CHANNELS, 'kits' => CS_KITS];
});

cs_route('factory.strategy', 'GET', function () {
  $u = cs_require_user();
  $c = cs_campaign_load($u, $_GET['id'] ?? null);
  return ['strategy' => cs_fx_strategy_text($c, $c['_ws'])];
});

cs_route('factory.make', 'POST', function () {
  $u = cs_require_user(); $b = cs_body();
  $c = cs_campaign_load($u, $b['campaign'] ?? null, 'staff');
  $kit = cs_enum($b['kit'] ?? '', CS_KITS, 'kit');
  $made = []; $skipped = [];
  if ($kit === 'social') cs_fx_social($u, $c, $b, $made, $skipped);
  elseif ($kit === 'fundraiser') cs_fx_fundraiser($u, $c, $c['_ws'], $made, $skipped);
  elseif ($kit === 'launch') cs_fx_launch($u, $c, $c['_ws'], $b, $made, $skipped);
  else cs_fx_add($u, $c, 'other', 'Strategy', 'Strategy sheet', cs_fx_strategy_text($c, $c['_ws']), $made, $skipped);
  if ($made) { cs_q('UPDATE cs_campaigns SET updated_at = ? WHERE id = ?', [time(), $c['id']]); cs_audit($u, (int)$c['workspace_id'], 'factory.' . $kit, 'campaign:' . $c['id'], ['made' => count($made), 'skipped' => count($skipped)]); }
  return ['made' => $made, 'skipped' => $skipped];
});
