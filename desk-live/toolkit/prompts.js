/* 3G's Web Solutions - Prompt Library (Module 5). Original 3G's writing, 12/2026.
   Each prompt: {id, title, when, prompt, inputs:[{key,label,hint}]}.
   {{key}} in the prompt text is replaced live by the "Fill in" form on /desk/prompts.html. */
window.TK_PROMPTS = [
{
  id: 'site-audit',
  title: 'Website audit (before the sales call)',
  when: 'Before you call a business. Paste in what you can see on their website and Google profile. You get a short list of real problems to open the call with.',
  inputs: [
    {key: 'business_name', label: 'Business name', hint: 'Example: Sunrise Plumbing'},
    {key: 'website_url', label: 'Their website address', hint: 'Example: sunriseplumbing.com (or "none")'},
    {key: 'city', label: 'City and state', hint: 'Example: Ocala, FL'},
    {key: 'industry', label: 'Type of business', hint: 'Example: plumber'},
    {key: 'page_notes', label: 'What you saw (paste page text or your notes)', hint: 'Example: no phone number at top, last post 2021, slow on my phone'}
  ],
  prompt: 'You are helping 3G\'s Web Solutions review a small business website before a sales call.\n\nBusiness: {{business_name}}\nWebsite: {{website_url}}\nLocation: {{city}}\nType of business: {{industry}}\nWhat we saw on the site and Google profile:\n{{page_notes}}\n\nYour job: find the problems that most likely cost this business phone calls. Use ONLY the notes above. If something is not in the notes, do not guess. Write "Not checked" instead.\n\nCheck these areas:\n1. Can a visitor on a phone see the phone number and tap to call within 3 seconds?\n2. Does the top of the page say what they do and where, in plain words?\n3. Are there real photos of their work, team or place, or only stock pictures?\n4. Is it clear what to do next (call, book, get a quote)?\n5. Are hours, service area and address easy to find?\n6. Does anything look out of date (old dates, broken links, old offers)?\n7. Is there anything that could hurt trust (no reviews shown, missing contact info, errors)?\n\nRules:\n- Plain words. Short sentences. No tech talk the owner would not understand.\n- Never invent numbers, rankings, traffic or reviews. If you give an estimate, label it "Estimate".\n- Do not promise results.\n\nOutput format:\nA. Top 3 problems (one line each, most costly first, with the area number).\nB. One sentence the caller can open with, naming problem #1 kindly. Example tone: "I noticed your number is hard to find on a phone."\nC. A table with columns: Area | What we saw | Fix | Not checked (yes/no).\nD. Two questions to ask the owner on the call.\nKeep the whole answer under 350 words.'
},
{
  id: 'homepage-copy',
  title: 'Homepage words for a client site',
  when: 'After the client says yes and you have their real details. You get the words for every section of the homepage, ready to paste into the Site Factory.',
  inputs: [
    {key: 'business_name', label: 'Business name', hint: 'Example: Bright Smile Family Dental'},
    {key: 'industry', label: 'Type of business', hint: 'Example: family dentist'},
    {key: 'city', label: 'City and area served', hint: 'Example: Ocala and Belleview, FL'},
    {key: 'services', label: 'Main services (comma list)', hint: 'Example: cleanings, fillings, crowns, kids visits'},
    {key: 'client_phone', label: 'Client phone number', hint: 'The CLIENT\'s number, not 3G\'s'},
    {key: 'facts', label: 'True facts the client gave you', hint: 'Example: family owned since 2009, open Saturdays, Spanish spoken'},
    {key: 'customer', label: 'Who their best customer is', hint: 'Example: busy parents with young kids'}
  ],
  prompt: 'Write homepage words for a small business website that 3G\'s Web Solutions is building.\n\nBusiness: {{business_name}}\nType: {{industry}}\nArea served: {{city}}\nMain services: {{services}}\nPhone (the client\'s own number): {{client_phone}}\nTrue facts from the owner: {{facts}}\nBest customer: {{customer}}\n\nRules you must follow:\n- Plain words a 12-year-old can read. Short sentences. No buzzwords like "solutions", "elevate" or "world-class".\n- Use ONLY the facts above. Do not invent years in business, awards, prices, guarantees, counts of customers or reviews. If a section needs a fact we do not have, write [FILL: what is needed].\n- No made-up testimonials. For the reviews section, write [PASTE REAL REVIEWS HERE] and nothing else.\n- Photo notes must ask for real photos of the client\'s own work, team or place. Never suggest stock or AI-made photos of people or work.\n- Use the client\'s phone number above, never any other number.\n\nOutput these sections, each with a label:\n1. Hero: headline (under 10 words, says what and where), one sub-line, button text.\n2. Three reasons to choose them (title + one sentence each, based only on the facts).\n3. Services: one short line for each service listed.\n4. How it works: 3 simple steps for the customer.\n5. About: 2-3 sentences in the owner\'s voice.\n6. Reviews: placeholder only.\n7. Final call to action: one line + button text.\n8. Page title (under 60 characters) and meta description (under 155 characters).\n9. Photo list: 4-6 real photos to ask the owner for.\nEnd with a list of every [FILL] item so we can ask the owner once.'
},
{
  id: 'service-page',
  title: 'One service page',
  when: 'When a client needs a full page for one service (for example "Drain cleaning" or "Teeth whitening"). Run it once per service.',
  inputs: [
    {key: 'business_name', label: 'Business name', hint: 'Example: Sunrise Plumbing'},
    {key: 'service', label: 'The one service', hint: 'Example: water heater repair'},
    {key: 'city', label: 'City and area served', hint: 'Example: Ocala, FL'},
    {key: 'service_facts', label: 'True facts about this service', hint: 'Example: same-day visits on weekdays, gas and electric, licensed'},
    {key: 'client_phone', label: 'Client phone number', hint: 'The CLIENT\'s number'},
    {key: 'common_questions', label: 'Questions customers really ask (optional)', hint: 'Example: how long does it take? do you fix all brands?'}
  ],
  prompt: 'Write one service page for {{business_name}}, a local business in {{city}}. The page is about one service only: {{service}}.\n\nTrue facts from the owner about this service:\n{{service_facts}}\n\nQuestions customers really ask:\n{{common_questions}}\n\nPhone to use on the page (the client\'s own number): {{client_phone}}\n\nRules:\n- Plain words, short sentences, warm and direct. Talk to the customer as "you".\n- Use ONLY the facts above. Do not invent prices, time frames, warranties, licenses, awards or numbers. If the page needs a fact we lack, write [FILL: what is needed].\n- No made-up reviews or quotes. If a review fits, write [PASTE A REAL REVIEW ABOUT THIS SERVICE].\n- No health, legal or money promises. Say what the business does, not what result is guaranteed.\n- Photo notes ask for real photos of this service being done by the client\'s team.\n- Do not repeat the city name over and over. Use it where a person would naturally say it.\n\nOutput format:\n1. Page title (under 60 characters) and meta description (under 155 characters).\n2. H1 headline.\n3. Opening paragraph (3-4 sentences): the problem the customer has and how this business helps.\n4. "What you get" list (4-6 bullets from the facts).\n5. "How it works" in 3 steps.\n6. "Signs you need this" list (3-5 bullets, general and honest).\n7. FAQ: answer the customer questions above. If an answer needs a fact we lack, write [FILL].\n8. Call to action line and button text using the client\'s phone.\n9. Two real photos to ask for.\n10. A list of every [FILL] item.\nLength: 400-600 words for the page itself.'
},
{
  id: 'local-seo-pages',
  title: 'Local area pages (city + service), no spam',
  when: 'When a client truly serves more than one town and you want a page for each. It plans honest pages and warns you when a town does not deserve one.',
  inputs: [
    {key: 'business_name', label: 'Business name', hint: 'Example: Sunrise Plumbing'},
    {key: 'service', label: 'Main service', hint: 'Example: plumbing repair'},
    {key: 'home_city', label: 'Home base city', hint: 'Example: Ocala, FL'},
    {key: 'towns', label: 'Towns they really serve (comma list)', hint: 'Example: Belleview, Dunnellon, Silver Springs'},
    {key: 'town_facts', label: 'Real local facts per town', hint: 'Example: Dunnellon - many older homes with well water; we did 2 jobs there this month'},
    {key: 'client_phone', label: 'Client phone number', hint: 'The CLIENT\'s number'}
  ],
  prompt: 'Plan and write local area pages for {{business_name}}. Main service: {{service}}. Home base: {{home_city}}. Towns they say they serve: {{towns}}.\n\nReal local facts from the owner:\n{{town_facts}}\n\nClient phone: {{client_phone}}\n\nThese pages must help real people, not trick search engines. Follow these rules:\n- Only make a page for a town where we have at least one real, specific local fact. If a town has none, do NOT write a page. Instead list it under "Needs a real fact first" and say what to ask the owner.\n- Each page must be clearly different: different opening, different local details, different questions. Never swap the town name into the same text.\n- Do not invent addresses, landmarks, job counts, drive times, reviews or prices. Missing fact = [FILL: what is needed].\n- No made-up reviews. Use [PASTE A REAL REVIEW FROM THIS TOWN] only if the owner says one exists.\n- Plain words. Short sentences. Do not stuff the town name; use it the way a person would say it.\n- Photos: ask for real photos of jobs done in that town, with the customer\'s permission.\n\nOutput format:\nA. A table: Town | Make a page? (yes/no) | Why.\nB. For each "yes" town, a page with: page title (under 60 characters), meta description (under 155), H1, 2 short paragraphs using that town\'s real facts, 3 bullets of what they do there, 2 FAQs a person in that town would ask, and a call line with the client phone.\nC. Linking plan: which pages link to the main service page and back.\nD. "Needs a real fact first" list with one question per town.'
},
{
  id: 'proposal-writer',
  title: 'One-page proposal (3G\'s website)',
  when: 'Right after a good sales call, when the owner has seen their free preview. You get a one-page proposal that leads with what they get, ready to send after Robert says yes.',
  inputs: [
    {key: 'client_name', label: 'Owner\'s name', hint: 'Example: Maria Lopez'},
    {key: 'business_name', label: 'Business name', hint: 'Example: Lopez Lawn Care'},
    {key: 'problem', label: 'Their main problem, in their words', hint: 'Example: "People can\'t find my number on my phone"'},
    {key: 'goal', label: 'What they want', hint: 'Example: more calls for spring cleanups'},
    {key: 'preview_link', label: 'Preview link you built for them', hint: 'Paste the preview link'},
    {key: 'proposal_date', label: 'Date sent', hint: 'Example: December 1, 2026'},
    {key: 'expiry_date', label: 'Expires on (14 days later)', hint: 'Example: December 15, 2026'}
  ],
  prompt: 'Write a one-page proposal from 3G\'s Web Solutions (owner: Dr. Robert D. Graham) to {{client_name}} of {{business_name}}.\n\nTheir problem, in their words: {{problem}}\nWhat they want: {{goal}}\nThe free preview we built for them: {{preview_link}}\nDate: {{proposal_date}}. This offer is good until {{expiry_date}} (14 days).\n\nUse ONLY these 3G\'s facts. Do not add other prices, discounts or promises:\n- New website: $997 paid at once, or 3 monthly payments of $349.\n- Care plan: $97 a month. Includes hosting, domain, updates and a monthly call report. Month to month, cancel any time.\n- Hosting and domain are included.\n- The site is built first. The client sees it finished before paying.\n- Live within 48 hours of their yes.\n- 60-day Phone-Ring Guarantee. Do not explain its terms; write "Terms: [FILL]" after it.\n- 3G\'s phone: (877) 864-3748.\n\nRules:\n- Lead with the outcome they want, not with us. First line answers "what do I get?"\n- Plain words. Short sentences. No jargon. Bold the one action at the end.\n- Never invent results, numbers, reviews or client names. Any estimate must be labeled "Estimate".\n- Fit on one printed page (about 250-320 words).\n\nOutput format:\n1. Headline: the outcome in their words.\n2. "Where you are now": 2 sentences on their problem.\n3. "What we will do": 4-5 bullets.\n4. "See it first": one line with the preview link.\n5. "Your price": the two payment choices plus the care plan, as a short table.\n6. "Timeline": yes, then live within 48 hours.\n7. "Our promise": the guarantee line.\n8. Next step: one bold action and the 3G\'s phone number.\n9. Footer: "Offer good until {{expiry_date}}."'
},
{
  id: 'review-reply-positive',
  title: 'Reply to a good review',
  when: 'When a client gets a 4 or 5 star review on Google or Facebook. You get 3 short, warm replies to choose from. The owner posts it, not us.',
  inputs: [
    {key: 'business_name', label: 'Business name', hint: 'Example: Bright Smile Family Dental'},
    {key: 'reviewer_first_name', label: 'Reviewer first name (as shown)', hint: 'Example: James'},
    {key: 'review_text', label: 'The review (paste it)', hint: 'Paste the full review'},
    {key: 'owner_name', label: 'Who signs the reply', hint: 'Example: Dr. Kim and the team'}
  ],
  prompt: 'Write replies to a positive online review for {{business_name}}.\n\nReviewer first name: {{reviewer_first_name}}\nThe review:\n"{{review_text}}"\nSigned by: {{owner_name}}\n\nRules:\n- Short: 2-4 sentences each. Warm, plain words, sounds like a real person.\n- Thank them by first name only. Never add a last name.\n- Mention one specific thing they actually said in the review, so it does not feel copied.\n- Never share or confirm any private details: no appointment dates, treatments, prices paid, addresses, order numbers or health or legal details, even if the reviewer mentioned them. If they did, thank them without repeating it.\n- No sales pitch, no discount codes, no links.\n- Do not stuff in keywords or city names.\n- Do not invent anything that is not in the review.\n- No phone number unless the owner asks. If used, it must be the client\'s own number, never 3G\'s.\n\nOutput format:\nOption A (very short, 2 sentences)\nOption B (warm, 3 sentences)\nOption C (3-4 sentences, invites them back)\nThen one line: "Check before posting: [any detail from the review you left out on purpose, and why]".\nUnder 200 words in total.'
},
{
  id: 'review-reply-negative',
  title: 'Reply to a bad review (calm, never argue)',
  when: 'When a client gets a 1 to 3 star review. You get a calm public reply that moves the talk offline. Read it with the owner before anyone posts.',
  inputs: [
    {key: 'business_name', label: 'Business name', hint: 'Example: Sunrise Plumbing'},
    {key: 'reviewer_first_name', label: 'Reviewer first name (as shown)', hint: 'Example: Pat'},
    {key: 'review_text', label: 'The review (paste it)', hint: 'Paste the full review'},
    {key: 'owner_side', label: 'What the owner says happened (private, for context only)', hint: 'Example: we came the next morning, not same day; part was back-ordered'},
    {key: 'contact_way', label: 'How the reviewer can reach the owner', hint: 'Example: call the office and ask for Dan, or email help@...'},
    {key: 'owner_name', label: 'Who signs the reply', hint: 'Example: Dan, owner'}
  ],
  prompt: 'Write a public reply to a negative online review for {{business_name}}.\n\nReviewer first name: {{reviewer_first_name}}\nThe review:\n"{{review_text}}"\nWhat the owner says happened (PRIVATE, for your understanding only; do not put it in the reply unless it is harmless and needed): {{owner_side}}\nHow to reach the owner: {{contact_way}}\nSigned by: {{owner_name}}\n\nRules:\n- Never argue, blame or correct the reviewer in public. Do not say "that is not true".\n- Thank them for telling us. Say you are sorry about how they felt or what went wrong, without admitting fault for anything the owner did not confirm.\n- Never share private information: no names other than their first name, no dates, prices, addresses, job details, health or legal details. Do not confirm they were ever a customer if the business is in health care or law.\n- Invite them to talk privately using the contact way above.\n- No discounts or offers in public. No legal threats. No promises of refunds.\n- Plain words, calm, 3-5 sentences, under 90 words.\n- Do not invent facts. If something is unclear, leave it out.\n- Never use 3G\'s phone number. Use only the contact way given.\n\nOutput format:\n1. Reply to post (under 90 words).\n2. Shorter version (under 50 words).\n3. "Do not post if" list: 2-3 warning signs that the owner should talk to a lawyer or their insurer first (for example the review mentions injury, a lawsuit or a threat).\n4. A private note to the owner: one suggestion to fix the real problem, in one or two sentences.'
}
];
