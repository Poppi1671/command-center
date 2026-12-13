/* 3G's Headline Bank (12/1/2026). window.SBH = [{id, industry, kind, text}]
   kind: hero | features | pricing | testimonials | faq | cta | booking. *word* = italic gold emphasis.
   All original. Plain, specific, benefit-first. No hype words, no income or medical promises. */
(function (W) {
  var R = {
    dentist: {
      hero: ['Dental care that *never rushes you.*', 'Checkups for the whole family, *one easy visit.*', 'A dentist who *explains first.*'],
      features: ['Why nervous patients *come back.*', 'Everything your smile needs, *under one roof.*'],
      pricing: ['Know the cost *before the chair.*'],
      testimonials: ['What our patients *tell their friends.*'],
      faq: ['Questions before your *first cleaning.*'],
      cta: ['Your next cleaning, *booked in minutes.*', 'Tooth hurting? *Call us first thing.*'],
      booking: ['Book your cleaning *in under a minute.*', 'Pick a time. *We confirm by text.*']
    },
    chiropractor: {
      hero: ['Know what to expect *before you walk in.*', 'Care that starts with *listening.*'],
      features: ['How a visit *actually works.*', 'A plan you can read, *not a sales pitch.*'],
      pricing: ['Your first visit, *one clear price.*'],
      testimonials: ['From people who *walked in sore.*'],
      faq: ['Fair questions about *chiropractic care.*'],
      cta: ['Book a first visit *this week.*', 'Ask us anything *before you book.*'],
      booking: ['Book your first visit *from your phone.*']
    },
    plumbing: {
      hero: ['Leak, clog or no heat? *We pick up.*', 'The price first. *Then the fix.*', 'Comfortable at home, *every season.*'],
      features: ['The service visit you *wish you always got.*', 'Plumbing, heating *and cooling.*'],
      pricing: ['Fewer surprises *all year.*'],
      testimonials: ['What homeowners *say after we leave.*'],
      faq: ['What people ask *before we come out.*'],
      cta: ['Water on the floor? *Call now.*', 'Book your tune-up *before the rush.*'],
      booking: ['Book a service visit. *We confirm fast.*', 'Pick a day. *We show up on time.*']
    },
    restaurant: {
      hero: ['Made here, *served hot.*', 'Your table is *ready when you are.*'],
      features: ['What people *come back for.*', 'Hours, pickup *and catering.*'],
      pricing: ['Catering trays *for every size crowd.*'],
      testimonials: ['Heard at *our tables.*'],
      faq: ['Good to know *before you come in.*'],
      cta: ['Hungry? *Call ahead.*', 'Feeding a crowd? *Let us cook.*'],
      booking: ['Reserve a table *in a few taps.*']
    },
    salon: {
      hero: ['Sharp cuts. *On your schedule.*', 'Leave the chair *feeling like you.*'],
      features: ['More than *a haircut.*', 'Clean tools, *clean shop, every time.*'],
      pricing: ['Know the price *before you sit.*'],
      testimonials: ['Straight from *the chair.*'],
      faq: ['Before your *first appointment.*'],
      cta: ['Need a cut *this week?*', 'Book your chair *in under a minute.*'],
      booking: ['Book your chair *before it fills up.*', 'Your next appointment, *two taps away.*']
    },
    pet: {
      hero: ['A calm groom and a *happy pet.*', 'Clean, fluffy and *glad to see you.*'],
      features: ['Their comfort *comes first.*', 'One pet at a time, *never a crowded room.*'],
      pricing: ['Pick the groom *that fits.*'],
      testimonials: ['From owners who *trust us with family.*'],
      faq: ['What owners ask *before drop-off.*'],
      cta: ['Ready for a *fresh, clean pup?*', 'Book the next groom *before you forget.*'],
      booking: ['Book a grooming spot *this week.*']
    },
    church: {
      hero: ['Come as you are. *Leave with family.*', 'A place to belong *in [Town].*'],
      features: ['Ways to *serve with us.*', 'When we *gather.*'],
      pricing: ['Every gift goes *to the work here.*'],
      testimonials: ['Why people *found a home here.*'],
      faq: ['Your first Sunday, *explained.*'],
      cta: ['Plan your visit *this week.*', 'Your gift *feeds and serves* [Town].'],
      booking: ['Plan your visit. *We\'ll save you a seat.*']
    },
    realestate: {
      hero: ['Buy or sell with *a plan you can see.*', 'From first showing *to the keys.*'],
      features: ['For buyers *and sellers.*', 'What I handle, *so you do not have to.*'],
      pricing: ['How I am paid, *in plain words.*'],
      testimonials: ['From clients *now at home.*'],
      faq: ['Buying and selling, *explained.*'],
      cta: ['Thinking about a move *this year?*', 'Find out what your home *could list for.*'],
      booking: ['Book a showing *on your schedule.*']
    },
    fitness: {
      hero: ['Start where you are. *We will meet you there.*', 'A gym that *feels like yours.*'],
      features: ['Coached classes *for every level.*', 'A plan for *your first weeks.*'],
      pricing: ['Pick a plan. *Cancel any time.*'],
      testimonials: ['From members who *started here.*'],
      faq: ['Before your *first class.*'],
      cta: ['Your first class *is on us.*', 'Pick a time and *just show up.*'],
      booking: ['Book your first class, *free to try.*']
    },
    law: {
      hero: ['Clear answers for *the paperwork that matters.*', 'Plain words, *a fair quote, no guessing.*'],
      features: ['How we *can help.*', 'No guessing *about the next step.*'],
      pricing: ['The fee in writing, *before work begins.*'],
      testimonials: ['What clients say about *working with us.*'],
      faq: ['Before you *call us.*'],
      cta: ['Have a question about *your situation?*', 'Book a consultation *at a time that suits you.*'],
      booking: ['Book a consultation. *Straight answers.*']
    },
    apparel: {
      hero: ['Wear what *you stand for.*', 'Printed when you order. *Made to last.*'],
      features: ['Pick your *style.*', 'Soft fabric, *prints that hold up.*'],
      pricing: ['One piece, *every size.*'],
      testimonials: ['From people *wearing it.*'],
      faq: ['Shipping, sizing *and returns.*'],
      cta: ['The new drop *is live.*', 'Order for your group, *all in one box.*'],
      booking: ['Book a fitting or *a group-order call.*']
    },
    casestudy: {
      hero: ['[Client name]: *[the result in a few words]*', 'How [Client name] got *a site that works.*'],
      features: ['What was *holding them back.*', 'How we *built it.*'],
      pricing: ['What the project *included.*'],
      testimonials: ['In the client’s *own words.*'],
      faq: ['Questions clients *ask us next.*'],
      cta: ['Want results like *[Client name]?*', 'Your business could be *the next case study.*']
    },
    any: {
      hero: ['Built to make your *phone ring.*', 'Good work, *done on time.*', 'Local, honest and *easy to reach.*'],
      features: ['Everything in *one place.*', 'What we *do.*', 'Why people *pick us.*'],
      pricing: ['Simple prices. *No surprises.*', 'One clear price, *nothing hidden.*', 'Choose the plan *that fits.*'],
      testimonials: ['What customers *say.*', 'Real reviews from *real neighbors.*', 'Word of mouth, *written down.*'],
      faq: ['Questions people *ask.*', 'Straight answers, *before you call.*', 'Good to *know.*'],
      cta: ['Ready when *you are.*', 'Talk to *a real person today.*', 'Tell us what you need. *We call back.*'],
      booking: ['Pick a time that *works for you.*', 'Book online. *No phone tag.*', 'Start with *a conversation.*', 'Send a request. *We confirm within a day.*']
    }
  };
  var A = [], short = {dentist: 'den', chiropractor: 'chi', plumbing: 'plu', restaurant: 'res', salon: 'sal', pet: 'pet', church: 'chu', realestate: 'rea', fitness: 'fit', law: 'law', apparel: 'app', casestudy: 'cs', any: 'any'};
  Object.keys(R).forEach(function (ind) {
    Object.keys(R[ind]).forEach(function (kind) {
      R[ind][kind].forEach(function (text, i) { A.push({id: short[ind] + '-' + kind + '-' + (i + 1), industry: ind, kind: kind, text: text}); });
    });
  });
  W.SBH = A;
})(window);
