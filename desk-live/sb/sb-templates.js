/* 3G's Section Builder starter templates (12/1/2026).
   window.SBT = [{id, name, desc, industry, style, color, tier, featured, sections:[{v, f}]}]
   v = a block variant id from sb-blocks.js, f = field overrides. All copy is original starter text.
   Rules: no invented numbers, no made-up reviews. Anything the owner must supply says [FILL].
   color is only a tag for now; the builder can map it to a palette later. */
(function (W) {
  var T = [];

  /* 1. Dentist */
  T.push({id: 'dental-calm', name: 'Calm Chair Dental', industry: 'dentist', style: 'Liquid', color: 'Cream', tier: 'free', featured: false,
    desc: 'A warm family dental page that answers the nervous patient first, then shows services and how to book.',
    sections: [
      {v: 'hero-liquid', f: {eyebrow: '[Town] · New patients welcome', title: 'Dental care that *never rushes you.*', text: 'Cleanings, fillings and family checkups with a team that explains every step before it happens. Tell us what worries you and we plan around it.', b1: 'Book a visit', b2: 'See services'}},
      {v: 'features-cards', f: {eyebrow: 'Why families stay', title: 'Easy visits, *start to finish.*', items: 'You hear the plan first | We show you what we see and talk through your choices before any work starts.\nNo surprise bills | You get the cost and what insurance may cover before your treatment.\nKids and grown-ups | Bring the whole family. We book back-to-back visits when we can.'}},
      {v: 'features-list', f: {eyebrow: 'Services', title: 'What we *take care of.*', items: 'Cleanings and checkups | Regular visits to keep small problems small.\nFillings and crowns | Repairs that match your natural teeth.\nWhitening | Brighter teeth with a plan that fits your schedule.\nEmergency visits | Call first thing and we will try to see you the same day.'}},
      {v: 'faq-accordion', f: {eyebrow: 'Straight answers', title: 'Before your *first visit.*', items: 'Do you take my insurance? | Call us with your plan name and we will check it while you are on the phone. [FILL list of plans]\nI get nervous at the dentist. Is that OK? | Yes. Tell us when you book. We go slow, explain each step and you can ask us to stop at any time.\nWhat should I bring? | Your insurance card, a photo ID and a list of any medicines you take.\nDo you see children? | Yes. [FILL youngest age you see].'}},
      {v: 'testimonials-cards', f: {eyebrow: 'Patient reviews', title: 'In our patients’ *own words.*'}},
      {v: 'cta-liquid', f: {title: 'Your next cleaning, *booked in minutes.*', text: 'Pick a time that works for you. We confirm by text the same business day.', b1: 'Book a visit', b2: 'Call [FILL phone]'}},
      {v: 'footer-columns', f: {brand: '[Practice name]', line: 'Family dental care in [Town].', cols: 'Explore | Services; New patients; Insurance; FAQ\nVisit | [FILL street address]; [FILL hours]\nTalk to us | [FILL phone]; Book a visit', legal: '© 2026 [Practice name]. All rights reserved.'}}
    ]});

  /* 2. Chiropractor */
  T.push({id: 'chiro-steady', name: 'Steady Spine Chiropractic', industry: 'chiropractor', style: 'Minimal', color: 'Sage', tier: 'pro', featured: false,
    desc: 'A quiet, clean page for a chiropractic office: what a first visit looks like, one clear new-patient offer and plain answers.',
    sections: [
      {v: 'hero-split', f: {eyebrow: '[Town] chiropractic care', title: 'Know what to expect *before you walk in.*', text: 'Your first visit starts with a conversation and an exam. You leave with a plan you understand, and you decide what happens next.', b1: 'Book a first visit', b2: 'How it works', alt: 'The doctor talking with a patient in the exam room'}},
      {v: 'features-list', f: {eyebrow: 'How a visit works', title: 'Plain steps, *no pressure.*', items: 'We listen first | Tell us where it hurts, when it started and what you have tried.\nA careful exam | We check movement, posture and anything that needs a referral.\nA plan in writing | You see the visits we suggest and the cost before you agree.\nCare that fits your week | Early and evening times when we can.'}},
      {v: 'pricing-single', f: {eyebrow: 'New patient visit', title: 'Your first visit, *one clear price.*', price: '$[FILL]', per: 'consultation and exam', items: 'A full conversation about your history\nA hands-on exam\nYour written care plan\nTime for every question', button: 'Book a first visit', buy: 'no', note: 'Write your real cancellation policy here.'}},
      {v: 'faq-columns', f: {eyebrow: 'Good to know', title: 'Questions about *your first visit.*', items: 'Do I need a referral? | Most people do not. Call and we will tell you what your plan asks for.\nHow long is the first visit? | Plan for about [FILL] minutes so nothing is rushed.\nWhat should I wear? | Comfortable clothes you can move in.\nDo you take insurance? | [FILL the plans you accept, or say you give receipts for claims].'}},
      {v: 'cta-bar', f: {title: 'Questions before you book?', phone: '[FILL phone]', button: 'Book a first visit'}},
      {v: 'footer-mini', f: {brand: '[Office name]', phone: '[FILL phone]', legal: '© 2026 [Office name] · Not medical advice.'}}
    ]});

  /* 3. Plumber / HVAC (featured) */
  T.push({id: 'plumb-hvac-ready', name: 'Ready Crew Plumbing & Air', industry: 'plumbing', style: 'Liquid', color: 'Gold', tier: 'free', featured: true,
    desc: 'The full home-service page: fast call-back promise, services, online booking, service plans, real reviews, answers, the towns you serve and a phone bar. Built to make the phone ring.',
    sections: [
      {v: 'hero-liquid', f: {eyebrow: '[Town] and nearby · Plumbing, heating and cooling', title: 'Leak, clog or no heat? *We pick up.*', text: 'Licensed techs who show up in the window we give you, explain the fix and give you the price before any work starts.', b1: 'Request service', b2: 'See services'}},
      {v: 'features-cards', f: {eyebrow: 'Why neighbors call us', title: 'The visit you *wish you always got.*', items: 'A real arrival window | We text when the tech is on the way, so you are not stuck home all day.\nThe price first | You approve the price before we open a wall or a unit.\nWe clean up | Floors covered, old parts hauled away, work area left neat.'}},
      {v: 'features-list', f: {eyebrow: 'Services', title: 'Plumbing, heating *and cooling.*', items: 'Drains and sewer lines | Clogs cleared and lines checked with a camera when needed.\nWater heaters | Repairs and new tank or tankless installs.\nFurnace and heat pump repair | We find the cause and fix it, not just the symptom.\nAC tune-ups and repair | Get ready for summer before the first hot day.\nLeaks and burst pipes | Shut-off help on the phone, then a tech at your door.\nNew fixtures | Sinks, toilets, faucets and disposals put in right.'}},
      {v: 'booking-split', f: {eyebrow: 'Request service', title: 'Not an emergency? *Book a time.*', text: 'Send a request from your phone in about a minute. We call or text to confirm the arrival window.', items: 'Tell us the problem | Pick the service and a day that suits you.\nSend the request | No account, no app.\nWe confirm | We call or text to lock in your arrival window.'}},
      {v: 'pricing-tiers', f: {eyebrow: 'Home care plans', title: 'Fewer surprises *all year.*', tiers: 'Basic | $[FILL] | per year | One plumbing check; Priority booking; [FILL discount] off repairs | Choose Basic\nHome | $[FILL] | per year | Everything in Basic; Spring AC tune-up; Fall furnace tune-up | Choose Home\nWhole house | $[FILL] | per year | Everything in Home; Water heater flush; Second system covered | Choose Whole house', featured: '2', buy: 'no'}},
      {v: 'testimonials-cards', f: {eyebrow: 'Reviews', title: 'What homeowners *tell us.*'}},
      {v: 'faq-accordion', f: {eyebrow: 'Straight answers', title: 'Questions people *ask first.*', items: 'Do you charge to come out? | [FILL your trip or diagnostic fee, and whether it goes toward the repair].\nAre you licensed and insured? | Yes. License number [FILL].\nDo you work nights and weekends? | [FILL your after-hours policy].\nWhat areas do you serve? | [FILL towns or zip codes].\nDo you guarantee the work? | [FILL your real guarantee].'}},
      {v: 'areas-chips', f: {eyebrow: 'Service area', title: 'Serving *[County] and nearby.*', towns: '[FILL town], [FILL town], [FILL town], [FILL town], [FILL town], [FILL town]', note: 'Not sure if we come to you? Call and ask.'}},
      {v: 'cta-bar', f: {title: 'Water on the floor right now? Call us.', phone: '[FILL phone]', button: 'Request service'}},
      {v: 'footer-columns', f: {brand: '[Company name]', line: 'Plumbing, heating and cooling for [Town] and nearby.', cols: 'Services | Plumbing; Heating; Cooling; Home care plans\nHours | [FILL hours]; [FILL after-hours line]\nTalk to us | [FILL phone]; Request service; License [FILL]', legal: '© 2026 [Company name]. All rights reserved.'}}
    ]});

  /* 4. Restaurant */
  T.push({id: 'restaurant-table', name: 'Corner Table Kitchen', industry: 'restaurant', style: 'Classic', color: 'Night', tier: 'pro', featured: false,
    desc: 'A classic restaurant page with a food photo up top, house favorites, hours, catering, one big review and directions.',
    sections: [
      {v: 'hero-split', f: {eyebrow: '[Neighborhood] · Dine in, takeout, catering', title: 'Made here, *served hot.*', text: 'Food cooked to order from recipes we are proud of. Come sit down, call ahead for pickup, or let us feed your next event.', b1: 'Order for pickup', b2: 'See the menu', alt: 'A plate of the house favorite on the table'}},
      {v: 'features-cards', f: {eyebrow: 'House favorites', title: 'What people *come back for.*', items: '[Dish one] | One line on what is in it and why it is good.\n[Dish two] | One line on what is in it and why it is good.\n[Dish three] | One line on what is in it and why it is good.'}},
      {v: 'features-list', f: {eyebrow: 'Plan your visit', title: 'Hours, pickup *and catering.*', items: 'Hours | [FILL days and hours].\nTakeout | Call ahead and your order is ready when you get here.\nCatering | Trays for office lunches, family parties and church events.\nParking | [FILL where to park].'}},
      {v: 'testimonials-big', f: {}},
      {v: 'faq-columns', f: {eyebrow: 'Good to know', title: 'Before you *come in.*', items: 'Do you take reservations? | [FILL yes, no, or for groups of how many].\nDo you have vegetarian dishes? | [FILL the dishes, or remove this question].\nHow much notice for catering? | Please give us [FILL] days for large orders.\nDo you deliver? | [FILL your delivery options].'}},
      {v: 'cta-liquid', f: {title: 'Hungry? *Call ahead.*', text: 'Your order will be hot and ready when you walk in.', b1: 'Order for pickup', b2: 'Call [FILL phone]'}},
      {v: 'footer-columns', f: {brand: '[Restaurant name]', line: 'Cooked to order in [Neighborhood].', cols: 'Eat | Menu; Takeout; Catering\nFind us | [FILL street address]; [FILL hours]\nCall | [FILL phone]; Order for pickup', legal: '© 2026 [Restaurant name]. All rights reserved.'}}
    ]});

  /* 5. Salon / barber */
  T.push({id: 'barber-fresh', name: 'Fresh Fade Barber Studio', industry: 'salon', style: 'Bold', color: 'Night', tier: 'free', featured: false,
    desc: 'A bold barbershop or salon page with prices up front, the services list and a fast booking bar.',
    sections: [
      {v: 'hero-liquid', f: {eyebrow: '[Town] · Walk-ins and appointments', title: 'Sharp cuts. *On your schedule.*', text: 'Book your chair online, show up and get a cut you will want to show off. Clean tools, clean shop, no long waits when you book.', b1: 'Book a chair', b2: 'See prices'}},
      {v: 'pricing-tiers', f: {eyebrow: 'Prices', title: 'Know the price *before you sit.*', tiers: 'Classic cut | $[FILL] | about [FILL] min | Wash and cut; Neck line clean-up; Style to finish | Book classic\nCut and beard | $[FILL] | about [FILL] min | Everything in classic; Beard shape-up; Hot towel | Book cut and beard\nThe full works | $[FILL] | about [FILL] min | Everything in cut and beard; Design or detail work; Scalp treatment | Book the full works', featured: '2', buy: 'no'}},
      {v: 'features-list', f: {eyebrow: 'Also on the menu', title: 'More than *a haircut.*', items: 'Kids cuts | Patient barbers and a quick chair for little ones.\nColor and line work | Ask about designs when you book.\nBraids and twists | [FILL who offers it and on which days].\nEvent groups | Weddings and proms, booked together so you all look sharp.'}},
      {v: 'testimonials-cards', f: {eyebrow: 'Reviews', title: 'Straight from *the chair.*'}},
      {v: 'cta-bar', f: {title: 'Need a cut this week?', phone: '[FILL phone]', button: 'Book a chair'}},
      {v: 'footer-mini', f: {brand: '[Shop name]', phone: '[FILL phone]', legal: '© 2026 [Shop name] · [FILL address]'}}
    ]});

  /* 6. Pet grooming */
  T.push({id: 'pet-groom-gentle', name: 'Gentle Paws Grooming', industry: 'pet', style: 'Classic', color: 'Cream', tier: 'free', featured: false,
    desc: 'A friendly grooming page that puts the pet’s comfort first, with packages, answers for worried owners and an easy booking band.',
    sections: [
      {v: 'hero-split', f: {eyebrow: '[Town] dog and cat grooming', title: 'A calm groom and a *happy pet.*', text: 'Baths, cuts and nail trims done with patience. We take breaks when your pet needs one and text you when they are ready to go home.', b1: 'Book a groom', b2: 'See packages', alt: 'A freshly groomed dog on the grooming table'}},
      {v: 'features-cards', f: {eyebrow: 'How we groom', title: 'Their comfort *comes first.*', items: 'One pet at a time | Less noise and less waiting in a crate.\nGentle handling | We go slow with nervous pets and stop if they need a rest.\nA text when ready | No guessing. We tell you when to come back.'}},
      {v: 'pricing-tiers', f: {eyebrow: 'Packages', title: 'Pick the groom *that fits.*', tiers: 'Bath and tidy | $[FILL] | price by size | Bath and dry; Brush out; Nail trim | Book bath and tidy\nFull groom | $[FILL] | price by size | Everything in bath and tidy; Breed or custom cut; Ear cleaning | Book full groom\nSpa day | $[FILL] | price by size | Everything in full groom; Teeth brushing; Paw balm | Book spa day', featured: '2', buy: 'no'}},
      {v: 'faq-accordion', f: {eyebrow: 'Owners ask', title: 'Before you *drop off.*', items: 'What vaccines do you need? | Please bring proof of [FILL vaccines required in your area].\nHow long does a groom take? | Most take [FILL] hours. We text when your pet is ready.\nMy dog is nervous. Can you help? | Yes. Tell us when you book so we can plan a quieter time.\nDo you groom cats? | [FILL yes or no and any limits].'}},
      {v: 'cta-liquid', f: {title: 'Ready for a *fresh, clean pup?*', text: 'Book online or call. New pets get a little extra time to settle in.', b1: 'Book a groom', b2: 'Call [FILL phone]'}},
      {v: 'footer-mini', f: {brand: '[Grooming shop name]', phone: '[FILL phone]', legal: '© 2026 [Grooming shop name]'}}
    ]});

  /* 7. Church / nonprofit */
  T.push({id: 'church-open-door', name: 'Open Door Community', industry: 'church', style: 'Classic', color: 'Sage', tier: 'free', featured: false,
    desc: 'A welcoming church or nonprofit page: what to expect on a first visit, the weekly schedule, ways to help and how to give.',
    sections: [
      {v: 'hero-liquid', f: {eyebrow: '[Town] · All are welcome', title: 'Come as you are. *Leave with family.*', text: 'Join us this [FILL day] at [FILL time]. Someone will meet you at the door, help you find a seat and answer any question you have.', b1: 'Plan your visit', b2: 'This week'}},
      {v: 'features-cards', f: {eyebrow: 'Get involved', title: 'Ways to *serve with us.*', items: 'Feed neighbors | Help pack and hand out food for families in [Town].\nTeach and mentor | Spend time with kids and teens who need a steady adult.\nWelcome team | Be the first friendly face people see on Sunday.'}},
      {v: 'features-list', f: {eyebrow: 'Weekly schedule', title: 'When we *gather.*', items: '[FILL day and time] | Worship service.\n[FILL day and time] | Bible study and prayer.\n[FILL day and time] | Youth group.\n[FILL day and time] | Community food pantry.'}},
      {v: 'faq-columns', f: {eyebrow: 'First time?', title: 'What to *expect.*', items: 'What should I wear? | Whatever you are comfortable in. You will fit right in.\nIs there something for my kids? | [FILL children’s program details].\nHow long is the service? | About [FILL] minutes.\nWhere do I park? | [FILL parking directions].'}},
      {v: 'cta-liquid', f: {title: 'Your gift *feeds and serves* [Town].', text: 'Every gift goes to the work in our community. Give online or in person.', b1: 'Give online', b2: 'Call [FILL phone]'}},
      {v: 'footer-columns', f: {brand: '[Church or group name]', line: 'Serving [Town] with open doors.', cols: 'Visit | Plan your visit; Schedule; Kids\nFind us | [FILL street address]; [FILL service times]\nConnect | [FILL phone]; Give; Volunteer', legal: '© 2026 [Church or group name] · [FILL nonprofit status, e.g. 501(c)(3)]'}}
    ]});

  /* 8. Real estate */
  T.push({id: 'realty-key', name: 'Key in Hand Realty', industry: 'realestate', style: 'Minimal', color: 'Cream', tier: 'pro', featured: false,
    desc: 'A clean agent page for buyers and sellers: how you work, one big client quote and straight answers about the process.',
    sections: [
      {v: 'hero-split', f: {eyebrow: '[Town] real estate agent', title: 'Buy or sell with *a plan you can see.*', text: 'I walk you through each step, from the first showing or listing photo to the day you get the keys. You always know what happens next.', b1: 'Book a call', b2: 'How I work', alt: 'The agent in front of a home for sale'}},
      {v: 'features-list', f: {eyebrow: 'How I help', title: 'For buyers *and sellers.*', items: 'Buyers | Search help, showings, offers and a calm close.\nSellers | Pricing advice, photos, listing and every showing handled.\nFirst-time buyers | Plain words on loans, inspections and closing costs.\nRelocating | Video walk-throughs when you cannot be here in person.'}},
      {v: 'testimonials-big', f: {}},
      {v: 'faq-accordion', f: {eyebrow: 'Common questions', title: 'Buying and selling, *explained.*', items: 'How much does it cost to work with you? | [FILL how you are paid and who pays it].\nShould I sell first or buy first? | It depends on your money and your timing. We will map both paths on a call.\nDo I need to be pre-approved? | It helps a lot. I can share lenders you can talk to, and you choose.\nHow long does closing take? | It varies. We set the dates together when an offer is accepted.'}},
      {v: 'cta-bar', f: {title: 'Thinking about a move this year?', phone: '[FILL phone]', button: 'Book a call'}},
      {v: 'footer-columns', f: {brand: '[Agent name]', line: '[Brokerage name] · [Town] and nearby.', cols: 'Work with me | Buy; Sell; First-time buyers\nOffice | [FILL brokerage address]; License [FILL]\nTalk to me | [FILL phone]; Book a call', legal: '© 2026 [Agent name] · [FILL required brokerage and fair housing notices]'}}
    ]});

  /* 9. Fitness */
  T.push({id: 'fitness-first-rep', name: 'First Rep Fitness', industry: 'fitness', style: 'Bold', color: 'Gold', tier: 'pro', featured: false,
    desc: 'A bold gym or studio page with a beginner-friendly promise, membership options with buy buttons and plain answers.',
    sections: [
      {v: 'hero-liquid', f: {eyebrow: '[Town] gym · Beginners welcome', title: 'Start where you are. *We will meet you there.*', text: 'Coaches who learn your name, classes for every level and a gym that does not feel like a show. Your first class is on us.', b1: 'Try a free class', b2: 'See memberships'}},
      {v: 'features-cards', f: {eyebrow: 'Why people stay', title: 'A gym that *feels like yours.*', items: 'Coached classes | Every class has a coach watching your form and helping you scale.\nA plan for beginners | Learn the basic moves in your first weeks, with no pressure.\nOpen early and late | [FILL hours], so the gym fits around work and family.'}},
      {v: 'pricing-tiers', f: {eyebrow: 'Memberships', title: 'Pick a plan. *Cancel any time.*', tiers: 'Open gym | $[FILL] | per month | Gym floor access; Locker room; Free first class | Join open gym\nClasses | $[FILL] | per month | Everything in open gym; Unlimited classes; Coach check-in | Join classes\nCoached | $[FILL] | per month | Everything in classes; [FILL] one-on-one sessions; A written plan | Join coached', featured: '2', buy: 'yes'}},
      {v: 'testimonials-cards', f: {eyebrow: 'Member reviews', title: 'From people who *started here.*'}},
      {v: 'faq-accordion', f: {eyebrow: 'Good questions', title: 'Before your *first class.*', items: 'I have not worked out in years. Is that OK? | Yes. Tell the coach and they will show you an easier version of every move.\nWhat should I bring? | Water, shoes you can move in and a towel.\nIs there a contract? | [FILL your real cancellation terms].\nDo you have child care? | [FILL yes or no and the hours].'}},
      {v: 'cta-liquid', f: {title: 'Your first class *is on us.*', text: 'Pick a time, show up ten minutes early and we will take it from there.', b1: 'Try a free class', b2: 'Call [FILL phone]'}},
      {v: 'footer-mini', f: {brand: '[Gym name]', phone: '[FILL phone]', legal: '© 2026 [Gym name] · Talk to your doctor before starting a new exercise plan.'}}
    ]});

  /* 10. Law / accounting */
  T.push({id: 'law-clear-counsel', name: 'Clear Counsel Office', industry: 'law', style: 'Minimal', color: 'Night', tier: 'pro', featured: false,
    desc: 'A calm, trustworthy page for a law or accounting office: practice areas, how a first meeting works and careful answers.',
    sections: [
      {v: 'hero-split', f: {eyebrow: '[Town] law and tax office', title: 'Clear answers for *the paperwork that matters.*', text: 'We explain your options in plain words, tell you what it will cost and keep you updated until the work is done.', b1: 'Book a consultation', b2: 'Practice areas', alt: 'The attorney at a desk with a client'}},
      {v: 'features-list', f: {eyebrow: 'Practice areas', title: 'How we *can help.*', items: 'Wills and estates | Plan ahead so your family is not left guessing.\nSmall business | Setting up, contracts and staying in good standing.\nTax preparation | Personal and small business returns, done on time.\nReal estate closings | Review of the papers before you sign.'}},
      {v: 'features-cards', f: {eyebrow: 'How we work', title: 'No guessing *about the next step.*', items: 'A first meeting | We listen, ask questions and tell you if we are the right fit.\nA written quote | You see the fee in writing before work begins.\nRegular updates | You hear from us at each step, not only at the end.'}},
      {v: 'faq-columns', f: {eyebrow: 'Good to know', title: 'Before you *call.*', items: 'Is the first meeting free? | [FILL your consultation fee or policy].\nWhat should I bring? | Any letters, contracts or tax papers about your question.\nDo you meet online? | [FILL yes or no].\nWhich areas do you serve? | [FILL the counties or state you are licensed in].'}},
      {v: 'cta-bar', f: {title: 'Have a question about your situation?', phone: '[FILL phone]', button: 'Book a consultation'}},
      {v: 'footer-columns', f: {brand: '[Firm name]', line: 'Law and tax help in [Town].', cols: 'Services | Wills and estates; Small business; Tax preparation\nOffice | [FILL street address]; [FILL hours]\nContact | [FILL phone]; Book a consultation', legal: '© 2026 [Firm name] · This website is general information, not legal or tax advice.'}}
    ]});

  /* 11. Ecommerce / apparel */
  T.push({id: 'apparel-drop', name: 'Thread Drop Apparel', industry: 'apparel', style: 'Bold', color: 'Gold', tier: 'free', featured: false,
    desc: 'A bold one-page shop for a clothing line: collections, one featured product with a green buy button, reviews and shipping answers.',
    sections: [
      {v: 'hero-liquid', f: {eyebrow: 'New drop · [FILL collection name]', title: 'Wear what *you stand for.*', text: 'Soft, heavy cotton tees and hoodies with designs made in-house. Printed when you order, shipped to your door.', b1: 'Shop the drop', b2: 'Size guide'}},
      {v: 'features-cards', f: {eyebrow: 'Collections', title: 'Pick your *style.*', items: 'Everyday tees | Soft, heavy cotton that holds its shape wash after wash.\nHoodies | Warm, roomy fit with a print that lasts.\nHats and extras | Finish the look with a cap or tote.'}},
      {v: 'pricing-single', f: {eyebrow: 'Featured piece', title: '[Product name], *in every size.*', price: '$[FILL]', per: 'plus shipping', items: 'Sizes [FILL] to [FILL]\n[FILL fabric] cotton\nPrinted to order\nShips in [FILL] business days', button: 'Buy now', buy: 'yes', note: 'Write your real return policy here.'}},
      {v: 'testimonials-cards', f: {eyebrow: 'Reviews', title: 'From people *wearing it.*'}},
      {v: 'faq-accordion', f: {eyebrow: 'Orders', title: 'Shipping, sizing *and returns.*', items: 'How does sizing run? | [FILL true to size, runs small, or runs big]. Check the size guide before you order.\nWhen will my order ship? | Most orders ship in [FILL] business days.\nCan I return it? | [FILL your real return policy].\nDo you do group or bulk orders? | Yes. Reach out with your design and how many you need.'}},
      {v: 'cta-liquid', f: {title: 'The new drop *is live.*', text: 'Every piece is printed when you order it.', b1: 'Shop the drop', b2: 'Call [FILL phone]'}},
      {v: 'footer-columns', f: {brand: '[Brand name]', line: 'Apparel with a message.', cols: 'Shop | Tees; Hoodies; Hats\nHelp | Size guide; Shipping; Returns\nContact | [FILL email]; [FILL phone]', legal: '© 2026 [Brand name]. All rights reserved.'}}
    ]});

  /* 12. Case study */
  T.push({id: 'case-study-full', name: 'Full Case Study', industry: 'casestudy', style: 'Liquid', color: 'Gold', tier: 'pro', featured: false,
    desc: 'Show a finished client project: who they are, the problem, how you built it, real results, screenshots and the client in their own words.',
    sections: [
      {v: 'cs-intro', f: {eyebrow: 'Case study', title: '[Client name]: *[the result in a few words]*', text: 'Who the client is, where they work and what they asked us to fix, in one or two sentences.', meta: 'Industry: [FILL] | Service: [FILL] | Launched: [FILL month] 2026'}},
      {v: 'cs-problem', f: {eyebrow: 'The problem', title: 'What was *holding them back.*', text: 'Describe the real problem in the client’s own words: what was not working, who it was costing and how long it had been going on.'}},
      {v: 'cs-process', f: {eyebrow: 'The process', title: 'How we *built it.*', items: 'Listen | What we learned on the first call, and what the client cared about most.\nPlan | The pages and sections we picked, and why.\nBuild | What we made, in plain words, with the client’s real photos.\nLaunch | How it went live, and what we tested on phones first.'}},
      {v: 'cs-result', f: {eyebrow: 'The result', title: 'What *changed.*'}},
      {v: 'cs-gallery', f: {eyebrow: 'The work', title: 'Screens *and photos.*'}},
      {v: 'testimonials-big', f: {}},
      {v: 'cta-liquid', f: {title: 'Want results like *[Client name]?*', text: 'Tell us about your business. We will show you what we would build first.', b1: 'Start your project', b2: 'Call (877) 864-3748'}},
      {v: 'footer-mini', f: {brand: '3G’s Web Solutions', phone: '(877) 864-3748', legal: '© 2026 3G’s Web Solutions'}}
    ]});

  W.SBT = T;
})(window);
