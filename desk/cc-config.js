/* =====================================================================
   COMMAND CENTER SETTINGS  (one file to make this system yours)
   Change the values below, save, and refresh. Nothing else needs editing.
   - owner:      your name, first name, photo, and the chat button label
   - brand:      the title and logo at the top of the sidebar
   - sections:   the business sections inside the "Businesses" menu
   - links:      outside links (websites, tools). Set url to '' to hide one.
   When the owner name changes, the old name is swapped for the new one everywhere on screen.
   ===================================================================== */
window.CC_CONFIG = {
  owner: {
    name: 'Dr. Robert Graham',
    first: 'Robert',
    short: 'Dr. Graham',            /* how the name appears in short, e.g. on the chat button */
    photo: 'https://3gswebsolutions.com/card/bobby-biz-400.jpg',
    chatLabel: 'Chat with Dr. Graham'
  },
  brand: {
    title: 'COMMAND CENTER',
    logo: 'brand/3gs-mark.webp'
  },

  /* Businesses menu: each section has a label and the tabs/links that belong to it.
     Tab names are the Command Center's tab codes; links start with "a:" plus the link id below. */
  sections: [
    { label: "💻 3G's Web Solutions", items: ['a:ccFactoryBtn','a:ccPagesBtn','a:xMotion','a:ccCardsBtn','a:ccGraceBtn','a:xCom','a:xShop','a:xPrice','a:xSig','a:xHalT','a:xHalR','a:xVelT','a:xVelR','a:xScripts','a:xBank','a:xAITeam','a:xGPT','a:xManus'] },
    { label: '🎉 GGFG Fundraising',   items: ['outreach','fund','leads'] },
    { label: '🤲 GRBH Nonprofit',      items: ['a:xGrant'] },   /* 12/07/2026: Grant Machine gets its own section */
    { label: '🚗 GPTS & Rides',        items: ['a:xRides','a:xPD','a:xTS','a:xATS','a:xEATS'] },
    { label: '🎓 Blueprint Academy',   items: ['ac','pub'] }
  ],

  /* Outside links. id: [label, url]. url '' hides the link. Pages inside the desk use a file name. */
  links: {
    xGrant:   ['🎯 Grant Machine Pro', 'grant-machine/index.html'],
    xRides:   ['🚗 Ride requests', 'rides.html'],
    xCom:     ['🌐 Our website (.com)', 'https://3gswebsolutions.com/'],
    xShop:    ['🌐 Our .shop site', 'https://3gswebsolutions.shop/'],
    xPrice:   ['💲 Pricing page', 'https://3gswebsolutions.com/pricing/'],
    xSig:     ['👑 Signature showcase', 'https://3gswebsolutions.com/signature/'],
    xHalT:    ['🖥 Sample: IT Top tier', 'https://3gswebsolutions.com/preview/halcyon-grid/'],
    xHalR:    ['🖥 Sample: IT Regular', 'https://3gswebsolutions.com/preview/halcyon-grid-regular/'],
    xVelT:    ['🐾 Sample: Pets Top tier', 'https://3gswebsolutions.com/preview/velvet-paws/'],
    xVelR:    ['🐾 Sample: Pets Regular', 'https://3gswebsolutions.com/preview/velvet-paws-regular/'],
    xScripts: ['📝 Call Scripts', 'https://claude.ai/artifact/Cwnh1UM9SCB6rStpSs9HCc'],
    xBank:    ['🗂 Site Bank (samples)', 'https://3gswebsolutions.com/samples/'],
    xAITeam:  ['🤖 AI Team', 'ai-team.html'],
    xGPT:     ["💬 ChatGPT · 3G's Command", 'https://chatgpt.com/g/g-p-6af9bdd529e481918255312b42f998b5/project'],
    xManus:   ['🧠 Manus', 'https://manus.im/app'],
    xPD:      ['🚗 Pristine Drive', 'https://pristinedrive.online/'],
    xTS:      ['🚗 Transportation Services', 'https://transportationservices.online/'],
    xATS:     ['✈️ Airport Transportation', 'https://airporttransportationservices.online/'],
    xEATS:    ['✈️ Executive Airport', 'https://executiveairporttransportationservices.online/'],
    xHeat:    ['🔥 Airport Heat', '']   /* separate app (heat.html); hidden from this menu */
  }
};