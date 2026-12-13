/* 3G's Web Solutions client toolkit: AI add-on catalog.
   Used by desk/addons.html (catalog + attach to clients) and desk/proposals.html (optional add-ons on a quote).
   Ids must match PJ_ADDONS in api/projects.php. No prices here on purpose: none are set yet. */
window.TK_ADDONS = [
  {
    id: 'chatbot',
    name: 'Website chatbot',
    blurb: 'A chat box on the client’s site that answers common questions from the business’s own info (hours, services, area) and asks the visitor to call or leave their details. It works from what we give it, so it can get things wrong and should be checked before launch.',
    includes: [
      'Chat box set up on the client’s website',
      'Answers written from the client’s services, hours and area',
      'Asks for name and phone, and sends the details to the client',
      'Hand-off line: “Call us at …” when it cannot answer',
      'We read the chats in the first weeks and fix wrong answers'
    ],
    pricing_note: 'Price not set yet. Check your cost per message (AI usage + chat tool) before quoting. Grace is not included on client sites by default; it is added only when Robert approves it for that client.'
  },
  {
    id: 'missed_call_text',
    name: 'Missed-call text-back',
    blurb: 'When the business misses a call, the caller gets a short text right away saying they will be called back, with a way to reply. It helps the caller not move on to the next name on Google. It only works with a phone number that can send texts.',
    includes: [
      'Auto text sent after a missed call',
      'Message written in the client’s words, with their business name',
      'Replies forwarded to the client’s phone or email',
      'Opt-out wording (Reply STOP) included',
      'Test call from a phone before it goes live'
    ],
    pricing_note: 'Price not set yet. Check your cost per text and per phone number (and any texting registration fees) before quoting.'
  },
  {
    id: 'review_requests',
    name: 'Review requests',
    blurb: 'After a job, the customer gets a text or email asking how it went, with a link straight to the client’s Google review page. It asks every customer the same way. It does not filter out unhappy customers or write reviews for anyone.',
    includes: [
      'Request message by text or email with the Google review link',
      'One reminder if there is no reply',
      'Simple way for the client to add a customer after a job',
      'Monthly count of requests sent'
    ],
    pricing_note: 'Price not set yet. Check your cost per text/email and the tool’s monthly fee before quoting.'
  },
  {
    id: 'ai_receptionist',
    name: 'AI receptionist',
    blurb: 'An AI voice or chat helper that greets callers or site visitors, answers basic questions about the business and takes a message or books a callback. This is 3G’s Grace, set up for the client’s own business details and hand-off rules. Added only when Robert approves it for that client.',
    includes: [
      'Greeting and answers set up from the client’s business details',
      'Takes name, number and reason for the call',
      'Sends each message to the client by text or email',
      'Clear rule for when to pass to a real person',
      'Test calls before going live'
    ],
    pricing_note: 'Price not set yet. Check your cost per minute (voice) or per message (chat) before quoting. Grace is not included by default; price it as an add-on once Robert approves it for the client.'
  },
  {
    id: 'follow_up_emails',
    name: 'Follow-up emails',
    blurb: 'A short set of emails sent to new leads who did not book yet, reminding them who the business is and how to reach them. It stops when the lead replies or books. Results depend on the list and the offer.',
    includes: [
      'Three follow-up emails written in the client’s voice',
      'Sent to new leads from the website form',
      'Stops when the lead replies',
      'Unsubscribe link in every email'
    ],
    pricing_note: 'Price not set yet. Check the email tool’s monthly fee and sending limits before quoting.'
  }
];
