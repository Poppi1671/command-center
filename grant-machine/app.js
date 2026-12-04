/* Grant Machine Pro — client grant service app. Data stays in this browser (localStorage) until a server store is added. */
{
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=n=>n==null||n===''||isNaN(n)?'':n>=1e6?'$'+(n/1e6).toFixed(n%1e6?1:0)+'M':n>=1e3?'$'+Math.round(n/1e3)+'K':'$'+Math.round(n);
const toNum=v=>{const n=parseFloat(String(v??'').replace(/[^0-9.]/g,''));return isFinite(n)&&n>0?n:null};
const uid=()=>Math.random().toString(36).slice(2,9);
const now=new Date();const today=new Date(now.getFullYear(),now.getMonth(),now.getDate());
const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const parse=s=>{if(!s)return null;const [y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)};
const days=s=>{const d=parse(s);return d?Math.round((d-today)/864e5):null};
const fmt=s=>{const d=parse(s);return d?d.toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'}):''};
const fmtS=s=>{const d=parse(s);return d?d.toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric'}):''};
const shift=(s,n)=>{const d=parse(s);d.setDate(d.getDate()+n);return iso(d)};
const words=t=>(String(t||'').trim().match(/\S+/g)||[]).length;
const toast=m=>{const t=$('#toast');t.textContent=m;t.hidden=false;clearTimeout(toast.h);toast.h=setTimeout(()=>t.hidden=true,2600)};
async function copy(text,msg){try{await navigator.clipboard.writeText(text);toast(msg||'Copied')}catch(e){toast('Your browser blocked copy. Select the text and copy by hand.')}}

/* ---------------- constants from the v4 rulebook ---------------- */
const GROUP={np:['12','13','99'],fp:['22','23','99'],ind:['21','99'],gov:['00','01','02','04','05','06','07','08','20','99']};
const TYPES={np3:['501(c)(3) nonprofit',['12','99']],np:['Nonprofit, no 501(c)(3)',['13','99']],sb:['Small business',['23','99']],fp:['For-profit, not small',['22','99']],ind:['Individual',['21','99']],city:['City or county government',['01','02','99']],state:['State government',['00','99']],sd:['School district',['05','99']],ihe:['College or university',['06','20','99']],tribe:['Tribe or tribal group',['07','11','99']]};
const CAUSES={food:['Food and hunger',['FN'],'food|hunger|nutrition|meal|pantry|feeding'],youth:['Youth and drug prevention',['ED','LJL'],'youth|teen|adolescen|substance|drug|opioid|prevention|mentor|after.school|juvenile'],community:['Community development',['CD','RD'],'community|neighborhood|revitaliz'],housing:['Housing and homelessness',['HO'],'housing|homeless'],health:['Health',['HL'],'health|wellness|behavioral'],edu:['Education',['ED'],'education|school|literacy|student'],social:['Families and social services',['ISS'],'low-income|poverty|families|senior|caregiver'],work:['Jobs and workforce',['ELT'],'workforce|job training|employment|apprentice'],arts:['Arts and culture',['AR','HU'],'arts|culture|museum|humanities'],biz:['Small business and tech',['BC','ST'],'small business|sbir|sttr|innovation|technolog|digital|commerciali|entrepreneur'],env:['Environment',['ENV','NR'],'environment|conservation|climate|water'],ag:['Agriculture',['AG'],'agricultur|farm|rural'],justice:['Justice and reentry',['LJL'],'justice|reentry|violence|crime'],disaster:['Disaster relief',['DPR'],'disaster|emergency|resilien']};
const STATES=Object.fromEntries('AL:Alabama,AK:Alaska,AZ:Arizona,AR:Arkansas,CA:California,CO:Colorado,CT:Connecticut,DE:Delaware,FL:Florida,GA:Georgia,HI:Hawaii,ID:Idaho,IL:Illinois,IN:Indiana,IA:Iowa,KS:Kansas,KY:Kentucky,LA:Louisiana,ME:Maine,MD:Maryland,MA:Massachusetts,MI:Michigan,MN:Minnesota,MS:Mississippi,MO:Missouri,MT:Montana,NE:Nebraska,NV:Nevada,NH:New Hampshire,NJ:New Jersey,NM:New Mexico,NY:New York,NC:North Carolina,ND:North Dakota,OH:Ohio,OK:Oklahoma,OR:Oregon,PA:Pennsylvania,RI:Rhode Island,SC:South Carolina,SD:South Dakota,TN:Tennessee,TX:Texas,UT:Utah,VT:Vermont,VA:Virginia,WA:Washington,WV:West Virginia,WI:Wisconsin,WY:Wyoming,PR:Puerto Rico,GU:Guam'.split(',').map(x=>x.split(':')));
const GENERIC=new Set(['health','education','community','school','student','families','technolog','digital','water','culture','emergency']);
const DOCS=['IRS 501(c)(3) determination letter','W-9 (current, signed)','Last 1-3 years of Form 990','Audited financials or CPA review','Current year operating budget (board approved)','Year-to-date financial statements','Board list with affiliations','Articles of incorporation and bylaws','Conflict of interest and non-discrimination policies','Organizational chart','Key staff resumes or bios','Annual report or impact report','Program outcome data and evaluation tools','Letters of support and MOUs','Photos with signed releases','Logo files','State good standing and charitable solicitation registration','Insurance certificate','SAM.gov registration (active) and UEI','Negotiated indirect cost rate (NICRA)','Most recent Single Audit (if $1M+ federal spend)'];
const BLOCKING_DOCS=[0,2,4,6,18];
const STATUSES=['Researching','LOI','Drafting','In review','Awaiting client approval','Submitted','Won','Lost','Declined to apply'];
const LEDGER=['VERIFIED','CLIENT CONFIRMED','PROPOSED','ESTIMATED','PENDING','UNVERIFIED','CONTRADICTED'];
const BID=['Mission fit with funder priorities (in the funder\'s words)','Geography fit','Entity type and eligibility (hard stop if 0)','Budget size fits the funder\'s typical grantee','Ask size fits the funder\'s typical grant','Client has the data and outcomes the funder asks for','Client has the documents and registrations','Time left vs. effort needed (federal 6+ weeks; foundation 2-4)','Past relationship or warm contact with the funder','Client can deliver, report and float costs'];
const SECTIONS=['Project summary (write last)','Organization background','Needs statement','Goals','SMART objectives','Methods and activities','Timeline','Staffing','Evaluation plan','Budget narrative','Sustainability'];
const QUALITY=[['Funder alignment',15],['Community need',15],['Program design and feasibility',15],['Measurable goals and outcomes',15],['Organizational capacity',10],['Budget and justification',10],['Evaluation',10],['Sustainability',5],['Writing and compliance',5]];
const REVIEW=[['Every required section present, in the funder\'s order, with the funder\'s headings','A'],['Every limit met (words, characters, pages, fonts)','A'],['Every question answered directly in the first sentence','C'],['Numbers match everywhere: request, budget total, narrative, forms, people served','C'],['Budget math adds up exactly; every line in the narrative; no unallowable costs','C'],['Objectives are SMART and tie to the evaluation plan','C'],['No invented facts; every bracket and UNVERIFIED item listed as open','C'],['Client, funder and program names correct everywhere','C'],['Attachments complete, named per rules, right file type and size','A'],['Tone plain, specific, human; no deficit language','C'],['Funder priorities named and answered in the funder\'s words','C'],['Sustainability is real (names other funding sources)','C'],['Outputs not passed off as outcomes','C'],['Service area named exactly; how and where services happen','C'],['People served described concretely; community input shown','C'],['Other funding secured and pending listed with amounts','C'],['Need section shows existing services, gaps, duplication risk','C'],['Approach is evidence-informed','C'],['Scope fits the time and money','C'],['Opening grabs a tired reader with the strongest evidence','C'],['Needs statement is about the community, not the organization','C'],['Risks named with a backup plan for each','C'],['Ask size fits the funder\'s typical grant','C'],['Letters of support are specific','C'],['One contact person and one authorized signer','A'],['No desperate tone','C'],['Says what is new or better than what exists','C'],['Requirements matrix: every row done','A'],['AI check: no fabricated citations, client voice, funder AI policy followed','C'],['SAM.gov active, right forms and opportunity number, signature and certifications, authorized submitter','A']];
const JARGON=/\b(synerg\w*|leverag\w*|holistic|stakeholders?|utiliz\w*|impactful|robust|cutting-edge|paradigm|best-in-class|delve|tapestry|testament|in today's|it is important to note|navigate the complexities|game-?changer)\b/gi;
const DESPERATE=/\b(will close without|desperate|struggling to survive|last chance|beg)\b/gi;
const COMMANDS=[
 ['Client setup','INTAKE','Build the full client profile from pasted answers. Lists missing items, blockers first.','Paste the client answers'],
 ['Client setup','FAST INTAKE','Pull every fact from any text (email, website, old proposal). Asks only the 5-10 facts that block the next application.','Paste anything you have'],
 ['Client setup','GAPS','Every missing document and fact, ranked by what delays submission most.',''],
 ['Client setup','READINESS','Rate organization, finances, program, documents and grant management 1-5. Says which grant sizes they are ready for.',''],
 ['Client setup','PREFILL','Fill the profile from public sources only (website, latest Form 990). Each fact tagged with its source.','Client website or name'],
 ['Client setup','FEE-CHECK','Flags percentage, commission or success-fee terms in a contract. Suggests flat-fee wording.','Paste the contract'],
 ['Finding','FIND','Open grants that fit, best first, with fit line, effort level and where to apply.','Keywords or place'],
 ['Finding','QUICK WINS','Small, fast grants ($500-$10,000) open to small groups in the client\'s area.',''],
 ['Finding','MATCH','Score a list of funders 1-10 for fit and name the top 5.','Paste the funder list'],
 ['Finding','RESEARCH','Funder brief: what they fund, past grantees and amounts from 990s, average grant, best angle.','Funder name'],
 ['Finding','WEEKLY','Weekly grant alert for every active client.',''],
 ['Writing','ANALYZE','GO/NO-GO, requirement capture, matrix, eligibility, win themes, disqualifiers, backward work plan.','Paste the RFP or NOFO'],
 ['Writing','OUTLINE','Proposal skeleton in the funder\'s order, with limits and which facts go where.',''],
 ['Writing','DRAFT','Full proposal, one section at a time, with evidence tables and counts.','Project in 2-3 sentences, and the amount'],
 ['Writing','ANSWER','Answer one question within its limit, strongest fact first.','Paste the question and the limit'],
 ['Writing','LOI','One-page letter of intent.','Funder and amount'],
 ['Writing','BUDGET','Line-item budget and narrative that equals the request exactly.','Amount and project'],
 ['Writing','LOGIC MODEL','Inputs, activities, outputs, short and long-term outcomes, measures.','Project'],
 ['Writing','EVALUATION','What we measure, tool, who collects, when, target, reporting.','Project'],
 ['Writing','LETTER','Letter of support for a partner to edit and sign.','Partner name and role'],
 ['Writing','POLISH','Make a draft sound like real people. Grades clarity before and after.','Paste the draft'],
 ['Writing','CUT','Trim to a limit without losing facts.','Paste the text and the limit'],
 ['Quality','REVIEW','The full QA and red-flag review: score, fixes, APPROVE / REVISE / STOP.','Paste the full application'],
 ['Quality','SCORE','Three-reviewer panel. Funder score and internal score, kept separate.','Paste the application and rubric'],
 ['Quality','RED TEAM','Attack the draft like a reviewer trying to reject it.','Paste the draft'],
 ['Quality','CONSISTENCY','Find every conflicting number, name and date.','Paste all sections and forms'],
 ['Quality','CITATIONS','Check each outside source exists and says what we claim.','Paste the draft'],
 ['Quality','COLD READ','Read fresh. Lists confusion, unproven claims, jargon, open questions.','Paste the draft'],
 ['Quality','FACTCHECK','Every claim in a table: status, source, conflict.','Paste the draft'],
 ['Quality','BUDGETCHECK','Reconcile budget and narrative line by line.','Paste budget and narrative'],
 ['Quality','APPROVAL','Client approval package with sign-off line.',''],
 ['Quality','SUBMIT','Final pre-submission checklist.',''],
 ['Tracking','PIPELINE','Pipeline table and what must start this week.',''],
 ['Tracking','BOARD','Half-page board update for the client.',''],
 ['Tracking','REPORT','Funder report: spending, outcomes vs. goals, one true story.','Funder, amount, spending, results'],
 ['Tracking','AWARD','Post-award plan: budget, promises, report schedule, closeout.','Paste the award letter'],
 ['Tracking','DECLINED','Log the loss, draft the feedback email, plan next cycle.','Funder feedback, if any'],
 ['Tracking','LESSONS','Log what reviewers said and add winning language to the library.',''],
 ['Tracking','THANK YOU','Thank-you letter and a plan to keep the funder close.','Funder and amount'],
 ['Tracking','DASHBOARD','Service numbers across all clients.',''],
 ['Service','QUOTE','Hours and a flat fee for this job. Never a percentage.','Scope'],
 ['Service','AI-POLICY','Find and record the funder\'s AI rules before drafting.','Funder']
];
const PORTALS=[
['Federal','Grants.gov','https://www.grants.gov/search-grants','All federal grants. Find grants pulls from it.','Register once (Login.gov + SAM UEI). Apply here.'],
['Federal','Simpler.Grants.gov','https://simpler.grants.gov','Easier federal search from Grants.gov.','Same data, plain view. Free API key for the daily feed.'],
['Federal','SAM.gov','https://sam.gov','UEI and registration for any federal award.','Free. Renew every 12 months. Warn clients about paid "SAM services".'],
['Federal','SBIR.gov topics','https://www.sbir.gov/topics','Small business research money.','Reauthorized April 2026.'],
['Federal','USAspending.gov','https://www.usaspending.gov/search','Who won before, and how much.','Search the Listing number on each grant.'],
['Michigan','MI Funding Hub','https://mifundinghub.org/','State and federal funding help for Michigan.','Free help from LEO.'],
['Michigan','LEO Workforce funding','https://www.michigan.gov/leo/bureaus-agencies/wd/funding-opportunities','Job training grants.','Check monthly.'],
['Michigan','Michigan Community Service Commission','https://www.michigan.gov/leo/boards-comms-councils/mcsc/nfr/funding','AmeriCorps and volunteer grants.','Pairs with the federal AmeriCorps grant.'],
['Michigan','MDHHS housing and homeless funding','https://www.michigan.gov/mdhhs/assistance-programs/housing-and-homeless-services/funding/funding-opportunities','Housing and homeless services.','Recheck monthly.'],
['Michigan','MDE grants','https://www.michigan.gov/mde/services/financial-management/grants','Education and child nutrition.','Meal programs with schools.'],
['Florida','Catalog of State Financial Assistance','https://espanol.myfloridacfo.com/sdapps/dfldfs/fsaa/catalog.aspx','Every Florida state grant program.','Find the program, then the agency\'s open calls.'],
['Florida','Vendor Bid System','https://www.myflorida.com/apps/vbs/vbs_www.main_menu','State notices, some grant calls.','Search ad type "Grant". Link not tested.'],
['Florida','FLDOE grants','https://www.fldoe.org/finance/contracts-grants-procurement/grants-management','School and youth grants.','Prevention and after-school.'],
['Foundations','ProPublica Nonprofit Explorer','https://projects.propublica.org/nonprofits/','Free 990s. Who a foundation funds.','Read Schedule I and Part XV grant lists.'],
['Foundations','Candid Foundation Directory','https://candid.org/','Biggest private funder database.','Often free at libraries.'],
['Listings','GrantWatch, FundsforNGOs, GrantExec','https://michigan.grantwatch.com/','Private, state and local grants.','Scan weekly. Confirm on the funder site.']
];

/* ---------------- store ---------------- */
const KEY='gmpro_v1';
const load=()=>{try{return JSON.parse(localStorage.getItem(KEY))}catch(e){return null}};
const blankClient=(o={})=>({id:uid(),name:'New client',type:'np3',causes:[],docs:{},match:'u',sam:'u',ggov:'u',research:'n',float:'u',controls:'u',aiok:'u',indirect:'u',readiness:{},created:iso(today),...o});
let S=load()||{clients:[],grants:[],library:[],active:'',activeGrant:'',by:'Grant Machine Pro',drops:{}};
if(!S.clients.length&&!S.seeded){S.seeded=true;
 const old=(()=>{try{return JSON.parse(localStorage.getItem('gm_clients'))}catch(e){return null}})();
 S.clients=(old&&old.length?old:[
  {id:'grbh',name:"Graham's Rainbows (Blessing Hands)",type:'np3',state:'MI',area:'Wayne, Oakland, Macomb',causes:['food','social','community'],kw:'faith-based, food pantry',notes:'Seeded from project notes. Mission, EIN, budget and programs still needed.'},
  {id:'sntd',name:'Saying No to Drugs Is Cool',type:'np3',state:'FL',area:'Orlando',causes:['youth','edu','health'],kw:'drug-free, mentoring',notes:'Seeded from project notes. Mission, EIN, budget and programs still needed.'},
  {id:'dv',name:'DigiVault',type:'sb',causes:['biz'],kw:'digital products',notes:'For-profit grants only. Product and customers still needed.'}]).map(c=>blankClient(c));
 S.active=S.clients[0].id;
}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){toast('Could not save in this browser')}};
const client=id=>S.clients.find(c=>c.id===(id??S.active));
const grant=id=>S.grants.find(g=>g.id===(id??S.activeGrant));

/* ---------------- grants data ---------------- */
let ALL=[],META={},MASTER='';
const link=r=>'https://www.grants.gov/search-results-detail/'+encodeURIComponent(r.id);
const amtText=r=>r.hi?(r.lo&&r.lo!==r.hi?money(r.lo)+' to '+money(r.hi):r.lo===r.hi?money(r.hi)+' each':'Up to '+money(r.hi)):r.tot?money(r.tot)+' total':'Amount not listed';

/* ---------------- fit score 0-100 ---------------- */
function score(r,c){
 const why=[],warn=[];const codes=(TYPES[c.type]||TYPES.np3)[1];
 const elig=r.at.some(a=>codes.includes(a)),other=!elig&&r.at.includes('25');
 if(!elig&&!other)return {s:0,why:['Not eligible for this type of group'],warn};
 const txt=(r.t+' '+r.ds).toLowerCase(),tl=r.t.toLowerCase();
 const hitNo=(c.no||'').split(',').map(x=>x.trim().toLowerCase()).filter(Boolean).find(w=>txt.includes(w));
 if(hitNo)return {s:0,why:[`Mentions "${hitNo}", which this client skips`],warn};
 let s=elig?20:8;
 if(elig)why.push('Eligible: '+(r.at.includes('99')?'open to any group':'this group type is listed'));else warn.push('Only "other" groups listed. Read the eligibility text');
 const cats=new Set(),wd=new Map();
 const add=(w,b)=>{const v=(GENERIC.has(w)?3:b)*(tl.includes(w)?2:1);wd.set(w,Math.max(wd.get(w)||0,v))};
 (c.causes||[]).forEach(k=>{const z=CAUSES[k];if(!z)return;if(z[1].some(x=>r.fc.includes(x)))cats.add(z[0]);(txt.match(new RegExp(z[2],'g'))||[]).forEach(w=>add(w,6))});
 (c.kw||'').split(',').map(x=>x.trim().toLowerCase()).filter(x=>x.length>2).forEach(w=>{if(txt.includes(w))add(w,12)});
 if(wd.size){const top=[...wd].sort((a,b)=>b[1]-a[1]);s+=Math.min(30,top.reduce((a,x)=>a+x[1],0));why.push('Mentions '+top.slice(0,3).map(w=>'"'+w[0]+'"').join(', '))}
 if(cats.size){s+=wd.size?Math.min(15,10+5*(cats.size-1)):6;why.push('Cause match: '+[...cats].slice(0,2).join(', '))}
 if(['sb','fp'].includes(c.type)&&r.at.some(a=>a==='22'||a==='23')){s+=5;why.push('Names for-profits or small businesses')}
 if(/continuation|change of recipient|\byear [2-9]\b|renewal/i.test(r.t)){s-=25;warn.push('Only for groups that already hold this grant')}
 const mn=toNum(c.min),mx=toNum(c.max),bud=toNum(c.budget),hi=r.hi||r.tot;
 if(hi==null)s+=7;else if((mn==null||hi>=mn)&&(mx==null||(r.lo||hi)<=mx)){s+=15;why.push('Award size fits ('+amtText(r)+')')}
 else if(mx!=null&&(r.lo||hi)>mx)warn.push('Award may be too big to manage');else warn.push('Award may be too small to be worth it');
 if(bud&&r.lo&&r.lo>bud*2){s-=10;warn.push('Smallest award is over twice their budget')}
 const d=days(r.dl);
 if(r.k==='close'){if(d>=30)s+=15;else if(d>=14)s+=8;else warn.push('Under 14 days left')}else if(r.k==='rolling')s+=12;else s+=6;
 if(r.s==='forecasted')warn.push('Forecast. The final notice may change');
 if(r.cs){if(c.match==='n'){s-=15;warn.push('Needs match money they do not have')}else warn.push('Match money required')}
 const cs=(c.state||'').trim().toUpperCase();const named=Object.entries(STATES).find(([k,v])=>new RegExp('\\b'+v+'\\b').test(r.t)&&!(v==='Washington'&&/D\.?C\.?/.test(r.t)));
 if(named&&named[0]!==cs&&named[1].toUpperCase()!==cs){s-=30;warn.push('Seems limited to '+named[1])}else if(named)why.push('Names '+named[1]);
 if(/^(DOS|USAID|USTDA|USDA-FAS|MCC)/.test(r.ac)||/\b(international|overseas|embassy)\b/i.test(r.t)){if(!/international|overseas|global/i.test((c.kw||'')+' '+(c.programs||''))){s=Math.min(s,20);warn.push('Overseas or State Dept project')}}
 if(/\brural\b/i.test(r.t)&&!(c.causes||[]).includes('ag')&&!/rural/i.test((c.kw||'')+' '+(c.area||''))){s-=12;warn.push('For rural areas. Check the service area qualifies')}
 if((r.rs||/^(NSF|NASA|DOD)/.test(r.ac)||/surveillance|laborator|clinical|antimicrobial|antibiotic/i.test(r.t))&&c.research!=='y'&&c.type!=='ihe'){s=Math.min(s,25);warn.push('Research grant. Hard for a non-research group')}
 return {s:Math.max(0,Math.min(100,Math.round(s))),why,warn};
}
const level=s=>s>=70?['hi','Strong']:s>=50?['md','Good']:s>0?['','Low']:['','No'];

/* ---------------- Claude (artifact "sample" when available; copy-prompt everywhere) ---------------- */
let AI=null;
(async()=>{try{if(window.claude&&window.claude.use){AI=await window.claude.use('sample')}}catch(e){AI=null}aiBadge()})();
function aiBadge(){$('#aiState').textContent=AI?'Claude is connected':'Claude: copy-prompt mode';}
const SENSITIVE=['ein','uei','contact','signer','address','logins','aor','offlimits'];
function clientBrief(c){
 if(!c)return '[NO ACTIVE CLIENT]';
 const L=(k,v)=>v&&String(v).trim()?`${k}: ${v}`:`${k}: [NOT SUPPLIED]`;
 return [L('Name',c.name),L('Type',(TYPES[c.type]||[])[0]),L('State',c.state),L('Service area',c.area),L('ZIP codes',c.zips),L('Year founded',c.founded),L('Website',c.website),L('Mission',c.mission),L('Founding story',c.story),L('What makes them different',c.different),L('Programs',c.programs),L('People served',c.demographics),L('Number served last year',c.served),L('Need in numbers (with source)',c.need),L('Annual budget',c.budget),L('Last year budget',c.budgetLast),L('Revenue mix',c.revenue),L('Last audit or review',c.audit),L('Federally negotiated indirect rate',{y:'yes',n:'no',u:'unknown'}[c.indirect]),L('Can float reimbursement 60-90 days',{y:'yes',n:'no',u:'unknown'}[c.float]),L('Board',c.board),L('Board giving',c.boardGiving),L('Staff',c.staff),L('Volunteers',c.volunteers),L('Key leaders',c.bios),L('Past grants',c.pastGrants),L('Current grants',c.currentGrants),L('Partners',c.partners),L('SAM.gov active',{y:'yes',n:'no',u:'unknown'}[c.sam]),L('Grants.gov ready',{y:'yes',n:'no',u:'unknown'}[c.ggov]),L('Dollar goal this year',c.goal),L('Funders to avoid',c.avoid),L('AI use allowed by client',{y:'yes',n:'no',u:'not asked yet'}[c.aiok]),L('Notes',c.notes)].join('\n')+'\n(EIN, UEI, logins, contact details and participant data are withheld on purpose. Rule 9.)';
}
function grantBrief(g){
 if(!g)return '[NO ACTIVE GRANT]';const k=g.cap||{};
 const lines=[`Grant: ${g.title}`,`Funder: ${g.funder||'[NOT STATED]'}`,`Opportunity number: ${g.number||'[NOT STATED]'}`,`Assistance Listing: ${g.listing||'[NOT STATED]'}`,`Link: ${g.url||'[NOT STATED]'}`,`Deadline: ${g.deadline?fmt(g.deadline):'[NOT STATED]'} ${k.time||''} ${k.tz||''} ${k.received||''}`,`Request amount: ${g.amount?money(toNum(g.amount)):'[NOT SET]'}`];
 Object.entries(CAPTURE).forEach(([key,lab])=>{if(k[key])lines.push(`${lab}: ${k[key]}`)});
 if(g.rfp)lines.push('\nFUNDER NOTICE TEXT (separate block, funder words only):\n'+g.rfp.slice(0,30000));
 return lines.join('\n');
}
function buildPrompt(cmd,extra,opts={}){
 const c=client(),g=opts.noGrant?null:grant();
 return `${MASTER||'[Master prompt v4 did not load]'}\n\n=====\nACTIVE CLIENT: ${c?c.name:'none'} | GRANT: ${g?g.title:'none'}\n\n[CLIENT FACT BLOCK]\n${clientBrief(c)}\n\n[GRANT BLOCK]\n${g?grantBrief(g):'none'}\n\n=====\nCOMMAND: ${cmd}\n${extra||''}`;
}
async function runAI(prompt,outEl,btn){
 if(!AI){await copy(prompt,'Prompt copied. Paste it into Claude.');outEl.textContent='Prompt copied. Open Claude, paste it, and paste the answer back here if you want to keep it.';return}
 btn&&(btn.disabled=true);outEl.textContent='Thinking…';
 try{const r=await AI(prompt,{modelTier:'complex',cache:false,onText:({text})=>{outEl.textContent=text}});outEl.textContent=r.text}
 catch(e){if(e&&e.code==='not_granted'){AI=null;aiBadge();await copy(prompt,'Prompt copied instead.');outEl.textContent='Claude is not allowed here. The prompt was copied. Paste it into Claude.'}else outEl.textContent='Claude could not answer ('+(e&&e.message||'error')+'). Try again in a minute, or use Copy prompt.'}
 btn&&(btn.disabled=false);
}

/* ---------------- header + routing ---------------- */
function fillClientSelects(){
 $('#active').innerHTML=S.clients.map(c=>`<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('');$('#active').value=S.active;
 $$('.clientsel').forEach(sel=>{const v=sel.value;sel.innerHTML=(sel.dataset.blank?`<option value="">${esc(sel.dataset.blank)}</option>`:'')+S.clients.map(c=>`<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('');sel.value=[...sel.options].some(o=>o.value===v)?v:(sel.dataset.blank?'':S.active)});
 const g=grant();$('#activeGrant').textContent=g&&g.client===S.active?g.title.slice(0,60):'none';
}
let VIEW='dash';
function show(v){VIEW=v;$$('#tabs button').forEach(b=>b.setAttribute('aria-selected',b.dataset.v===v));$$('main>section').forEach(s=>s.hidden=s.id!=='v-'+v);
 ({dash:drawDash,find:filt,clients:drawClients,report:drawReport,work:drawWork,pipe:drawPipe,lib:drawLib,cmd:drawCmd,src:drawSrc})[v]?.();
 try{history.replaceState(null,'','#'+v)}catch(e){}}
$('#tabs').addEventListener('click',e=>{const v=e.target.dataset?.v;if(v)show(v)});
$('#active').addEventListener('change',()=>{S.active=$('#active').value;const g=grant();if(!g||g.client!==S.active)S.activeGrant=(S.grants.find(x=>x.client===S.active)||{}).id||'';save();fillClientSelects();show(VIEW)});

/* ---------------- DASHBOARD ---------------- */
function drawDash(){
 const G=S.grants,sum=(a,f)=>a.reduce((t,g)=>t+(toNum(f(g))||0),0);
 const sub=G.filter(g=>['Submitted','Won','Lost'].includes(g.status)),won=G.filter(g=>g.status==='Won'),lost=G.filter(g=>g.status==='Lost'),pend=G.filter(g=>g.status==='Submitted');
 const open=G.filter(g=>!['Submitted','Won','Lost','Declined to apply'].includes(g.status));
 const due30=open.filter(g=>g.deadline&&days(g.deadline)>=0&&days(g.deadline)<=30).sort((a,b)=>a.deadline.localeCompare(b.deadline));
 const rep30=G.filter(g=>g.reportDue&&days(g.reportDue)>=0&&days(g.reportDue)<=30);
 const wk=thisWeek();
 const age=META.pulled?-days(META.pulled):0;
 $('#v-dash').innerHTML=`${age>7?`<div class="card" style="border-color:var(--red)"><b class="bad">The grant list is ${age} days old.</b> New grants are missed and closed ones may still show. Run the weekly refresh.</div>`:''}<h2>Today's desk</h2><p class="note">All clients. ${ALL.length?ALL.length.toLocaleString()+' federal grants loaded, pulled '+fmt(META.pulled)+'.':'Loading grants…'}</p>
 <div class="kpis">${[[S.clients.length,'clients'],[open.length,'grants in progress'],[due30.length,'deadlines in 30 days'],[rep30.length,'reports due in 30 days'],[sub.length,'applications submitted'],[money(sum(sub,g=>g.amount))||'$0','dollars requested'],[money(sum(won,g=>g.awarded||g.amount))||'$0','dollars won'],[won.length+lost.length?Math.round(100*won.length/(won.length+lost.length))+'%':'n/a','win rate'],[money(sum(G.filter(g=>g.paid),g=>g.fee))||'$0','fees collected'],[money(sum(G.filter(g=>g.invoiced&&!g.paid),g=>g.fee))||'$0','fees invoiced, unpaid'],[S.clients.filter(c=>c.scope!=='y'||!c.letter).length,'clients without a signed letter'],[META.pulled?Math.max(0,-days(META.pulled))+' days':'?','age of grant list']].map(([n,l])=>`<div class="kpi"><b>${esc(n)}</b><span>${l}</span></div>`).join('')}</div>
 <div class="grid"><div class="card w2"><h3>Must start this week</h3>${wk.length?`<ul class="tl">${wk.map(x=>`<li><b>${fmtS(x.date)}</b><span>${esc(x.step)} · <a href="#work" data-open="${esc(x.g.id)}">${esc(x.g.title)}</a> <span class="note">(${esc(client(x.g.client)?.name||'')})</span></span></li>`).join('')}</ul>`:'<p class="note">Nothing scheduled this week. Add deadlines in the Grant workspace to build schedules.</p>'}</div>
 <div class="card"><h3>Blockers by client</h3>${S.clients.map(c=>{const b=gaps(c).filter(x=>x.block).length;return `<p style="margin:8px 0"><a href="#clients" data-client="${esc(c.id)}">${esc(c.name)}</a><br><span class="note">${b?b+' blocking items':'No blockers'}</span></p>`}).join('')}</div></div>
 <div class="card"><h3>Next 30 days</h3>${due30.length?`<table class="stack"><thead><tr><th>Due</th><th>Grant</th><th>Client</th><th>Status</th></tr></thead><tbody>${due30.map(g=>`<tr><td><b class="${days(g.deadline)<=14?'bad':''}">${fmt(g.deadline)}</b></td><td><a href="#work" data-open="${esc(g.id)}">${esc(g.title)}</a></td><td>${esc(client(g.client)?.name||'')}</td><td>${esc(g.status)}</td></tr>`).join('')}</tbody></table>`:'<p class="note">No deadlines in the next 30 days.</p>'}</div>
 <div class="card"><h3>Backup</h3><p class="note">Everything lives in this browser for now. Copy a backup to the project folder each week.</p><div class="acts"><button class="btn ghost" id="bk">Copy backup</button><button class="btn ghost" id="rs">Restore from backup</button></div><div id="rsbox" hidden><textarea id="rsta" placeholder="Paste a backup here"></textarea><button class="btn sm" id="rsgo">Restore</button></div></div>`;
 $('#bk').onclick=()=>copy(JSON.stringify(S),'Backup copied');
 $('#rs').onclick=()=>$('#rsbox').hidden=!$('#rsbox').hidden;
 $('#rsgo').onclick=()=>{try{const o=JSON.parse($('#rsta').value);if(!o.clients)throw 0;S=o;save();fillClientSelects();drawDash();toast('Restored')}catch(e){toast('That is not a backup')}};
}
document.addEventListener('click',e=>{const a=e.target.closest('[data-open]');if(a){e.preventDefault();const g=grant(a.dataset.open);if(g){S.activeGrant=g.id;S.active=g.client;save();fillClientSelects();show('work')}}
 const b=e.target.closest('[data-client]');if(b){e.preventDefault();S.active=b.dataset.client;save();fillClientSelects();show('clients')}});

/* ---------------- FIND (directory) ---------------- */
let view=[],page=0;const PER=40;
function filt(){
 if(!ALL.length)return;
 const q=$('#q').value.trim().toLowerCase(),org=$('#fclient').value,el=$('#el').value,cat=$('#cat').value,win=$('#win').value,sort=$('#sort').value,st=$('#stale').checked;
 const c=org?client(org):null;
 view=ALL.filter(r=>{if(!st&&r.k==='stale')return false;if(el&&!r.at.some(a=>GROUP[el].includes(a)))return false;if(cat&&!r.fc.includes(cat))return false;const d=days(r.dl);
  if(win==='open'&&r.k!=='close')return false;if(win==='rolling'&&!(r.k==='rolling'||r.k==='tbd'))return false;if(win==='fc'&&r.s!=='forecasted')return false;
  if(win==='qw'&&!((r.hi&&r.hi<=10000)||r.k==='rolling'))return false;
  if(/^\d+$/.test(win)&&!(r.k==='close'&&d<=+win))return false;
  if(q&&!(r.t+' '+r.a+' '+r.n+' '+r.ac+' '+r.ds).toLowerCase().includes(q))return false;return true});
 view.forEach(r=>r._f=c?score(r,c):null);if(c)view=view.filter(r=>r._f.s>0);
 if(sort==='fit'&&c)view.sort((a,b)=>b._f.s-a._f.s||(a.dl||'9').localeCompare(b.dl||'9'));else if(sort==='amt')view.sort((a,b)=>(b.hi||b.tot||0)-(a.hi||a.tot||0));else if(sort==='new')view.sort((a,b)=>(+b.id)-(+a.id));else view.sort((a,b)=>(a.dl||'9').localeCompare(b.dl||'9'));
 page=0;drawFind();
}
function dlCell(r){const d=days(r.dl);
 if(r.k==='rolling')return `<div class="dl"><b>Rolling</b><small>No close date</small></div>`;if(r.k==='tbd')return `<div class="dl"><b>TBD</b><small>Forecast, no date</small></div>`;
 const cls=r.k==='close'&&d<=14?'hot':r.k==='close'&&d<=30?'soon':'';return `<div class="dl ${cls}"><b>${fmt(r.dl)}</b><small>${r.k==='close'?(d===0?'Closes today':d+' days left'):r.k==='est'?'Estimated date':'Old forecast date'}</small></div>`}
function drawFind(){
 $('#cnt').textContent=`${view.length.toLocaleString()} grants match`;
 const rows=view.slice(page*PER,(page+1)*PER),ac=client();
 $('#list').innerHTML=rows.length?rows.map(r=>{const f=r._f,lv=f?level(f.s):null,has=S.grants.find(g=>g.oppId===r.id&&g.client===S.active);
  const who=[['np','Nonprofits'],['fp','For-profit'],['ind','Individuals'],['gov','Government']].filter(([g])=>r.at.some(a=>GROUP[g].includes(a))).map(([,l])=>`<span class="chip">${l}</span>`).join('');
  return `<article class="ent">${dlCell(r)}<div><h3>${esc(r.t)}</h3><div class="meta">${esc(r.a)} · ${esc(r.n)}${r.s==='forecasted'?' · Forecast':''}${r.cf?' · Listing '+esc(r.cf.split(' ')[0]):''}</div>
  <div class="chips" style="margin-top:8px">${f?`<span class="chip ${lv[0]}">Score ${f.s}: ${lv[1]} fit</span>`:''}${who}${r.cs?'<span class="chip warn">Match money required</span>':''}${r.k==='stale'?'<span class="chip warn">Forecast date passed</span>':''}</div>
  ${f?`<div class="why"><b>Why:</b> ${esc(f.why.join('. '))}${f.warn.length?`. <span class="warn">Watch: ${esc(f.warn.join('. '))}</span>`:''}</div>`:''}
  <details style="margin-top:8px;font-size:14px"><summary>Summary and eligibility</summary><p>${esc(r.ds||'No summary on file.')}</p>${r.ed?`<p><b>Eligibility note:</b> ${esc(r.ed)}</p>`:''}</details>
  <div class="acts"><a class="btn" href="${link(r)}" target="_blank" rel="noopener">Open on Grants.gov</a>${has?`<a class="btn ghost" href="#work" data-open="${esc(has.id)}">Open workspace</a>`:`<button class="btn ghost" data-start="${esc(r.id)}">Start grant for ${esc((ac?.name||'client').split(' (')[0])}</button>`}</div>
  </div><div class="amt">${amtText(r)}${r.na?`<small>${r.na} award${r.na>1?'s':''}</small>`:''}</div></article>`}).join(''):'<div class="empty">No grants match. Clear a filter or widen the deadline.</div>';
 const pages=Math.max(1,Math.ceil(view.length/PER));$('#pg').textContent=`Page ${page+1} of ${pages}`;$('#prev').disabled=page===0;$('#next').disabled=page>=pages-1;
}
function startGrant(r){
 const c=client();const f=r?score(r,c):null;
 const g={id:uid(),client:S.active,oppId:r?.id||'',title:r?.t||'New grant',funder:r?r.a:'',number:r?.n||'',listing:r?.cf?.split(' ')[0]||'',url:r?link(r):'',deadline:r&&(r.k==='close'||r.k==='est')?r.dl:'',federal:!!r,amount:'',awardRange:r?amtText(r):'',status:'Researching',fit:f?Math.round(f.s/10):'',next:'Read the full notice and fill the capture',owner:'',submitted:'',decision:'',reportDue:'',
  cap:{match:r?.cs?'Required (see notice)':'',eligibility:r?.ed||''},elig:[],bid:Array(10).fill(''),matrix:[],sections:SECTIONS.map(n=>({id:uid(),name:n,limit:'',unit:'words',brief:'',text:'',claims:[]})),review:{checks:{},quality:{},rubric:[]},approval:{},created:iso(today)};
 S.grants.push(g);S.activeGrant=g.id;save();fillClientSelects();toast('Grant added to the pipeline');return g;
}
['#fclient','#el','#cat','#win','#sort','#stale'].forEach(s=>$(s).addEventListener('change',filt));
let qt;$('#q').addEventListener('input',()=>{clearTimeout(qt);qt=setTimeout(filt,200)});
$('#reset').onclick=()=>{['#q','#el','#cat','#win'].forEach(s=>$(s).value='');$('#sort').value='dl';$('#stale').checked=false;filt()};
$('#prev').onclick=()=>{page--;drawFind();scrollTo(0,$('#list').offsetTop-80)};$('#next').onclick=()=>{page++;drawFind();scrollTo(0,$('#list').offsetTop-80)};
$('#list').addEventListener('click',e=>{const id=e.target.dataset.start;if(!id)return;const r=ALL.find(x=>x.id===id);const g=startGrant(r);drawFind()});
$('#copycsv').onclick=()=>{const q=v=>'"'+String(v??'').replace(/"/g,'""')+'"';copy([['Title','Agency','Number','Deadline','Type','Floor','Ceiling','Score','Why','Link'].join(',')].concat(view.map(r=>[r.t,r.a,r.n,r.dl,r.k,r.lo,r.hi,r._f?.s??'',r._f?r._f.why.join('. '):'',link(r)].map(q).join(','))).join('\n'),'Copied '+view.length+' rows')};

/* ---------------- CLIENTS (INTAKE, GAPS, READINESS, CHECKLIST) ---------------- */
const yn=(id,lab)=>`<div><label for="c_${id}">${lab}</label><select id="c_${id}" data-f="${id}"><option value="u">Unknown</option><option value="y">Yes</option><option value="n">No</option></select></div>`;
const fi=(id,lab,ph='',cls='')=>`<div class="${cls}"><label for="c_${id}">${lab}</label><input id="c_${id}" data-f="${id}" placeholder="${esc(ph)}"></div>`;
const ta=(id,lab,ph='',cls='w')=>`<div class="${cls}"><label for="c_${id}">${lab}</label><textarea id="c_${id}" data-f="${id}" placeholder="${esc(ph)}"></textarea></div>`;
const PROFILE=[
 ['A. Identity',fi('name','Legal name (exactly as on IRS letter)','','w2')+fi('dba','Other names (DBA)')+fi('ein','EIN (kept out of AI prompts)')+fi('uei','UEI from SAM.gov (kept out of AI prompts)')+yn('sam','SAM.gov active?')+`<div><label for="c_samExp">SAM.gov expires</label><input type="date" id="c_samExp" data-f="samExp"></div>`+fi('state','State','MI')+fi('founded','Year founded')+fi('website','Website')+fi('address','Address (kept out of AI prompts)','','w2')+fi('contact','Main contact (name, title, email, phone)','','w2')+fi('signer','Authorized signer (name, title)')+fi('poc','One point of contact for approvals')+fi('logins','Who holds portal logins (never passwords)','','w2')],
 ['B. Tax status',`<div><label for="c_type">Organization type</label><select id="c_type" data-f="type">${Object.entries(TYPES).map(([k,v])=>`<option value="${k}">${v[0]}</option>`).join('')}</select></div>`+fi('letterDate','IRS letter date')+fi('f990','990 type filed (990-N, EZ, 990)')+fi('last990','Last 990 year')+fi('fy','Fiscal year (Jan-Dec, Jul-Jun)')+fi('sponsor','Fiscal sponsor, if no 501(c)(3)')],
 ['C. Mission and story',fi('mission','Mission in one sentence','Leave blank until the client confirms','w')+ta('story','Why they started (3-5 sentences)')+ta('different','What makes them different')],
 ['D. Programs',ta('programs','Programs (name, what it does, who, how many, where, how often, outcomes, how measured, baseline)')],
 ['E. People served',fi('area','Cities or counties','Wayne, Oakland, Macomb','w2')+fi('zips','ZIP codes')+ta('demographics','Who they are (age, income, background)','','w2')+fi('served','Total served last year')+ta('need','Need in numbers, with source')],
 ['F. Money',fi('budget','Annual budget this year ($)')+fi('budgetLast','Budget last year ($)')+fi('revenue','Revenue mix (% grants, donations, government, earned)')+fi('audit','Last audit or CPA review (year)')+yn('indirect','Federally negotiated indirect rate?')+yn('float','Can float costs 60-90 days?')+yn('controls','Written financial controls?')+yn('match','Can put up match money?')],
 ['G. People',ta('board','Board (name, role, where they work)','','w2')+fi('boardGiving','How many board members give')+fi('staff','Paid staff (full/part-time)')+fi('volunteers','Volunteers (number, hours)')+ta('bios','2-3 key leader bios','','w')],
 ['H. Track record',ta('pastGrants','Past grants (funder, year, amount, purpose)','','w2')+ta('currentGrants','Current grants and report due dates','','')+ta('declined','Grants turned down (and feedback)','','w2')+ta('issues','Missed reports or compliance problems','','')],
 ['I. Partners',ta('partners','Partners, what you do together, letter or MOU available?')],
 ['K. Accounts and engagement',yn('scope','Scope, fee and hours approved in writing?')+`<div><label for="c_letter">Engagement letter signed</label><input type="date" id="c_letter" data-f="letter"></div>`+yn('expect','Expectations agreed (no award promise, timelines)?')+yn('ggov','Grants.gov ready with submit role?')+fi('aor','Who has the submit (AOR) role')+yn('aiok','Client allows AI writing tools?')+fi('offlimits','What must never go into AI tools','','w')],
 ['L. Goals',fi('goal','Dollar goal this year')+fi('needMost','Programs that need money most','','w2')+fi('known','Funders they know personally','','w2')+fi('avoid','Funders to avoid')],
 ['Matching (for Find and Match Report)',`<div class="w"><fieldset style="border:0;padding:0;margin:0"><legend class="note" style="margin-bottom:6px">Causes</legend><div class="checks" id="c_causes">${Object.entries(CAUSES).map(([k,v])=>`<label><input type="checkbox" value="${k}"> ${esc(v[0])}</label>`).join('')}</div></fieldset></div>`+fi('kw','Extra keywords, comma separated','mentoring, food pantry','w')+fi('no','Never match grants that mention','clinical trial','w')+fi('min','Smallest award worth it ($)','10000')+fi('max','Largest award they can manage ($)','500000')+`<div><label for="c_research">Do they do formal research?</label><select id="c_research" data-f="research"><option value="n">No</option><option value="y">Yes</option></select></div>`],
 ['Notes',ta('notes','Notes and unknowns')]
];
function gaps(c){
 const g=[],need=(cond,text,block)=>{if(cond)g.push({text,block})};
 need(c.type!=='ind'&&c.sam!=='y','SAM.gov registration and UEI not confirmed. Needed for any federal money. Start 6+ weeks out.',true);
 need(c.type!=='ind'&&c.ggov!=='y','Grants.gov account with submit role not confirmed.',true);
 need(c.type==='np3'&&(c.docs||{})[0]!=='on','IRS 501(c)(3) letter not on file.',true);
 need(!c.mission,'Mission statement missing.',true);need(!c.programs,'Programs not described.',true);need(!toNum(c.budget),'Annual budget missing.',true);
 need((c.docs||{})[4]!=='on','Board-approved budget not on file.',true);need((c.docs||{})[6]!=='on','Board list not on file.',true);
 need((c.docs||{})[2]!=='on'&&c.type.startsWith('np'),'Recent Form 990s not on file.',true);
 need(!c.signer,'Authorized signer not named.',true);need(c.aiok==='u','Not yet asked if AI tools may be used on their documents.',true);
 need(c.scope!=='y'||!c.letter,'Engagement letter (scope, flat fee, no award promise) not signed. Do not start paid work.',true);
 need(c.expect!=='y','Client expectations not agreed in writing.',false);
 need(!c.need,'Need in numbers (with sources) missing.',false);need(!c.served,'Number served last year missing.',false);need(!c.board,'Board list missing.',false);
 need(!c.audit,'Audit or CPA review year missing.',false);need(c.float==='u','Unknown if they can float reimbursement grants.',false);need(!c.partners,'Partners missing.',false);need(!c.bios,'Leader bios missing.',false);need(!c.pastGrants,'Grant history missing.',false);
 DOCS.forEach((d,i)=>{const s=(c.docs||{})[i];if(s==='exp')g.push({text:d+' is EXPIRED.',block:BLOCKING_DOCS.includes(i)})});
 return g.sort((a,b)=>b.block-a.block);
}
function readinessAuto(c){const d=c.docs||{},on=i=>d[i]==='on';
 return {org:Math.min(5,1+(c.type==='np3'&&on(0)?1:0)+(on(7)?1:0)+(on(8)?1:0)+(c.board?1:0)),fin:Math.min(5,1+(toNum(c.budget)?1:0)+(on(3)?1:0)+(c.float==='y'?1:0)+(c.controls==='y'?1:0)),prog:Math.min(5,1+(c.programs?1:0)+(c.served?1:0)+(on(12)?1:0)+(c.need?1:0)),docs:Math.min(5,1+Math.floor(DOCS.filter((x,i)=>on(i)).length/4)),mgmt:Math.min(5,1+(c.pastGrants?1:0)+(c.sam==='y'?1:0)+(c.ggov==='y'?1:0)+(!c.issues?1:0))}}
const RAREAS=[['org','Organization (status, board, policies)'],['fin','Finances (budget, statements, cash to float)'],['prog','Program (clear model, track record)'],['docs','Documents (checklist)'],['mgmt','Grant management (tracking, reporting, history)']];
function drawClients(){
 const c=client();
 $('#v-clients').innerHTML=`<div class="two"><div><h2>Clients</h2><div class="list" id="clist">${S.clients.map(x=>{const b=gaps(x).filter(y=>y.block).length;return `<button class="item" data-cid="${esc(x.id)}" aria-current="${x.id===S.active}">${esc(x.name)}<small>${b?b+' blockers':'Ready'} · ${S.grants.filter(g=>g.client===x.id).length} grants</small></button>`}).join('')}</div>
 <button class="btn" id="cnew" style="width:100%">Add a client</button><p class="note">Fields marked "kept out of AI prompts" never leave this page in a prompt.</p></div>
 <div>${c?`<div class="subtabs" id="csub">${['Profile','Gaps','Readiness','Documents','Fast intake'].map((t,i)=>`<button data-s="${i}" aria-selected="${(S.csub||0)==i}">${t}</button>`).join('')}</div><div id="cbody"></div>`:'<div class="empty">Add a client to start.</div>'}</div></div>`;
 $('#clist').onclick=e=>{const b=e.target.closest('[data-cid]');if(b){S.active=b.dataset.cid;save();fillClientSelects();drawClients()}};
 $('#cnew').onclick=()=>{const n=blankClient();S.clients.push(n);S.active=n.id;S.csub=0;save();fillClientSelects();drawClients();$('#c_name')?.select()};
 if(!c)return;$('#csub').onclick=e=>{const b=e.target.closest('[data-s]');if(b){S.csub=+b.dataset.s;save();drawClients()}};
 const sub=S.csub||0,B=$('#cbody');
 if(sub===0){
  B.innerHTML=PROFILE.map(([t,h],i)=>`<details class="grp"${i<3||i===11?' open':''}><summary>${t}</summary><div><div class="grid">${h}</div></div></details>`).join('')+`<div class="acts"><button class="btn" id="csave">Save profile</button><button class="btn ghost" id="cmatch">See matches</button><button class="btn ghost" id="ccopy">Copy profile</button><button class="btn ghost" id="cdel">Remove client</button></div><p class="note" id="cmsg" role="status"></p>`;
  $$('#cbody [data-f]').forEach(el=>el.value=c[el.dataset.f]??(el.tagName==='SELECT'?el.options[0].value:''));
  $$('#c_causes input').forEach(i=>i.checked=(c.causes||[]).includes(i.value));
  const read=()=>{const old={...c};$$('#cbody [data-f]').forEach(el=>c[el.dataset.f]=el.value.trim());c.causes=$$('#c_causes input:checked').map(i=>i.value);c.updated=iso(today);
   const ch=Object.keys(c).filter(k=>k!=='updated'&&JSON.stringify(old[k]??'')!==JSON.stringify(c[k]??''));return ch};
  $('#csave').onclick=()=>{const ch=read();save();fillClientSelects();$('#cmsg').textContent=ch.length?'Saved. Changed: '+ch.join(', ')+'.':'Saved. No changes.';$$('#clist .item')};
  $('#cmatch').onclick=()=>{read();save();$('#fclient').value=S.active;$('#sort').value='fit';show('find')};
  $('#ccopy').onclick=()=>{read();save();copy(JSON.stringify(c,null,1),'Profile copied')};
  $('#cdel').onclick=e=>{const b=e.target;if(b.dataset.sure!=='1'){b.dataset.sure='1';b.textContent='Press again to remove';setTimeout(()=>{b.dataset.sure='';b.textContent='Remove client'},3000);return}
   S.clients=S.clients.filter(x=>x.id!==c.id);S.grants=S.grants.filter(g=>g.client!==c.id);S.active=S.clients[0]?.id||'';save();fillClientSelects();drawClients()};
 }
 if(sub===1){const g=gaps(c);B.innerHTML=`<h3>GAPS: ${esc(c.name)}</h3><p class="note">Ranked by what could delay submission most.</p>${g.length?`<ol>${g.map(x=>`<li style="margin:6px 0">${x.block?'<span class="chip bad">Blocks</span> ':'<span class="chip">Later</span> '}${esc(x.text)}</li>`).join('')}</ol>`:'<p>No gaps found. Recheck after each new grant.</p>'}<div class="acts"><button class="btn ghost" id="gcopy">Copy as client request list</button></div>`;
  $('#gcopy').onclick=()=>copy(`Hi ${c.contact?c.contact.split(',')[0]:'[name]'},\n\nTo get your grant applications ready, we need these items. The first ones block us most:\n\n`+g.map((x,i)=>`${i+1}. ${x.text}`).join('\n')+`\n\nReply with what you have. Write "don't know" if unsure. We never guess facts for you.`,'Request list copied')}
 if(sub===2){const a=readinessAuto(c),r=c.readiness||{};const val=k=>+(r[k]||a[k]);const low=RAREAS.filter(([k])=>val(k)<=2);
  const tier=low.length?'Small, fast grants only ($500 to $10,000) while the low areas are fixed. No federal or large grants yet.':RAREAS.every(([k])=>val(k)>=4)?'Ready for federal and large foundation grants.':'Ready for local and foundation grants. Fix the 3s before federal grants.';
  B.innerHTML=`<h3>READINESS: ${esc(c.name)}</h3><p class="note">Auto-rated from the profile and documents. Change any score if you know better.</p><table class="stack"><thead><tr><th>Area</th><th>Auto</th><th>Your score</th></tr></thead><tbody>${RAREAS.map(([k,l])=>`<tr><td>${l}</td><td>${a[k]} of 5</td><td><select data-r="${k}"><option value="">Use auto</option>${[1,2,3,4,5].map(n=>`<option${r[k]==n?' selected':''}>${n}</option>`).join('')}</select></td></tr>`).join('')}</tbody></table><div class="card" style="margin-top:12px"><b>Ready for:</b> ${tier}${low.length?`<p class="bad" style="margin:6px 0 0">Fix first: ${low.map(x=>x[1].split(' (')[0]).join(', ')}.</p>`:''}</div>`;
  B.onchange=e=>{const k=e.target.dataset.r;if(!k)return;c.readiness={...(c.readiness||{}),[k]:e.target.value};save();drawClients()}}
 if(sub===3){const d=c.docs||{};B.innerHTML=`<h3>CHECKLIST: ${esc(c.name)}</h3><p class="note">Missing items that block applications are marked. Set each one as you collect it.</p><table class="stack"><thead><tr><th>Document</th><th>Status</th></tr></thead><tbody>${DOCS.map((x,i)=>`<tr><td>${esc(x)}${BLOCKING_DOCS.includes(i)?' <span class="chip bad">Blocks</span>':''}</td><td><select data-d="${i}"><option value="">Missing</option><option value="on"${d[i]==='on'?' selected':''}>On file</option><option value="exp"${d[i]==='exp'?' selected':''}>Expired</option><option value="na"${d[i]==='na'?' selected':''}>Not needed</option></select></td></tr>`).join('')}</tbody></table>`;
  B.onchange=e=>{const i=e.target.dataset.d;if(i==null)return;c.docs={...(c.docs||{}),[i]:e.target.value};save()}}
 if(sub===4){B.innerHTML=`<h3>FAST INTAKE</h3><p class="note">Paste anything: an email, website text, an old proposal, 990 data. Claude pulls out the facts and asks only for what blocks the next application. Copy the facts you confirm into the profile.</p><textarea id="fit" style="min-height:180px" placeholder="Paste here. Leave out EINs, bank details and personal data."></textarea><div class="acts"><button class="btn" id="fgo">Run FAST INTAKE</button><button class="btn ghost" id="fcp">Copy prompt</button></div><div class="out" id="fout" hidden></div>`;
  const p=()=>buildPrompt('FAST INTAKE',$('#fit').value,{noGrant:true});$('#fgo').onclick=()=>{$('#fout').hidden=false;runAI(p(),$('#fout'),$('#fgo'))};$('#fcp').onclick=()=>copy(p(),'Prompt copied')}
}

/* ---------------- MATCH REPORT ---------------- */
function topFor(c){const dr=(S.drops||{})[c.id]||[];
 return ALL.filter(r=>r.k!=='stale'&&!(r.k==='close'&&days(r.dl)<14)).map(r=>({r,f:score(r,c)})).filter(x=>x.f.s>0&&!dr.includes(x.r.id)).sort((a,b)=>b.f.s-a.f.s||(a.r.dl||'9').localeCompare(b.r.dl||'9')).slice(0,10)}
function nextStep(r){if(r.k==='close'){const d=days(r.dl);return d>=35?`Decide go or no-go by ${fmtS(shift(r.dl,-28))}. Start the draft by ${fmtS(shift(r.dl,-21))}.`:`Decide go or no-go this week. Submit 3 days early, by ${fmtS(shift(r.dl,-3))}.`}return r.k==='rolling'?'Read the full notice and contact the program officer this week.':'Watch for the final notice. Get registrations and documents ready now.'}
function drawReport(){
 const c=client();const el=$('#v-report');if(!c){el.innerHTML='<div class="empty">Add a client first.</div>';return}
 const top=topFor(c),soon=top.filter(x=>x.r.k==='close'&&days(x.r.dl)<=45).length,avg=top.length?Math.round(top.reduce((a,x)=>a+x.f.s,0)/top.length):0;
 const ready=[['SAM.gov registration and UEI',c.sam],['Grants.gov account with submit role',c.ggov]].filter(x=>x[1]!=='y').map(x=>`<li>${esc(x[0])}: ${x[1]==='n'?'<b>not ready. Fix first. Federal grants need it.</b>':'not confirmed yet. Check this week.'}</li>`).join('');
 el.innerHTML=`<div class="bar noprint"><label for="rby" style="color:inherit">Prepared by</label><input id="rby" style="max-width:260px" value="${esc(S.by)}"><span class="sp"></span><button class="btn ghost" id="rprint">Print or save PDF</button><button class="btn" id="rcopy">Copy report text</button></div>
 <p class="note noprint">The $97 Grant Match Report for the active client. Top 10 by score. Grants closing in under 14 days are left out. Tick "Drop" to swap one for the next best.</p>
 <article class="rep"><div class="hd"><h2>Grant Match Report</h2><p>${esc(c.name)}${c.state?' · '+esc(c.state):''} · ${now.toLocaleDateString('en-US',{month:'long',day:'numeric',year:'numeric'})} · Prepared by ${esc(S.by)}</p></div>
 <div class="bd"><div class="sum"><div><b>${top.length}</b><span>best federal matches</span></div><div><b>${avg}</b><span>average fit score (of 100)</span></div><div><b>${soon}</b><span>close in the next 45 days</span></div></div>
 <p style="margin:0 0 6px">We checked ${ALL.length.toLocaleString()} open and upcoming federal grants against this profile. These are the 10 with the best score.</p>
 ${ready?`<div style="border-left:3px solid var(--gold);padding:6px 12px;margin:12px 0"><b>Before you apply</b><ul style="margin:6px 0">${ready}</ul></div>`:''}
 ${top.length?top.map((x,i)=>`<div class="rit"><div class="score">${x.f.s}<small>of 100</small></div><div><label class="drop"><input type="checkbox" data-drop="${esc(x.r.id)}"> Drop</label><h3>${i+1}. ${esc(x.r.t)}</h3><div class="meta">${esc(x.r.a)} · ${esc(x.r.n)} · ${x.r.dl?(x.r.k==='close'?'Due ':'Est. ')+fmt(x.r.dl):x.r.k==='rolling'?'Rolling':'Date TBD'} · ${amtText(x.r)}</div>
 <ul><li><b>Why it fits:</b> ${esc(x.f.why.join('. '))}.</li>${x.f.warn.length?`<li><b>Watch out:</b> ${esc(x.f.warn.join('. '))}.</li>`:''}<li><b>Next step:</b> ${esc(nextStep(x.r))}</li><li>Link: <a href="${link(x.r)}" target="_blank" rel="noopener">${esc(link(x.r))}</a></li></ul></div></div>`).join(''):'<div class="empty">No matches yet. Add causes and keywords to the profile.</div>'}
 </div><p class="ft">Scores come from the profile on file and Grants.gov data pulled ${fmt(META.pulled)}. A score is a lead, not a promise of funding. Confirm every deadline and rule on the funder's own page before you start.</p></article>`;
 $('#rby').oninput=()=>{S.by=$('#rby').value;save()};$('#rby').onchange=drawReport;
 el.onchange=e=>{const id=e.target.dataset.drop;if(!id)return;S.drops=S.drops||{};S.drops[c.id]=(S.drops[c.id]||[]).concat(id);save();drawReport()};
 $('#rprint').onclick=()=>{try{window.print()}catch(e){toast('Printing is blocked here. Use Copy report text.')}};
 $('#rcopy').onclick=()=>copy([`GRANT MATCH REPORT: ${c.name}`,`Date: ${now.toLocaleDateString('en-US')} | Prepared by ${S.by}`,`Checked ${ALL.length} federal grants. Top ${top.length} below.`,''].concat(top.map((x,i)=>`${i+1}. ${x.r.t} (score ${x.f.s}/100)\n   ${x.r.a} | ${x.r.n} | ${x.r.dl?(x.r.k==='close'?'Due ':'Est. ')+fmt(x.r.dl):'No date'} | ${amtText(x.r)}\n   Why: ${x.f.why.join('. ')}.\n${x.f.warn.length?'   Watch: '+x.f.warn.join('. ')+'.\n':''}   Next: ${nextStep(x.r)}\n   ${link(x.r)}\n`)).concat(['Confirm every deadline on the funder page. A score is a lead, not a promise of funding.']).join('\n'),'Report copied');
}

/* ---------------- GRANT WORKSPACE ---------------- */
const CAPTURE={time:'Deadline time',tz:'Time zone',received:'Received-by or postmarked-by',loi:'LOI deadline',info:'Info session',award:'Award range, average, pool, number of awards',period:'Project period and start date',eligibility:'Eligibility (entity, geography, budget size, years)',priorities:'Funding priorities (funder\'s words)',notfund:'What they will NOT fund',portal:'Submission portal and who must submit',format:'Format (font, spacing, margins, page/word/character limits, file rules)',order:'Required sections in order',attach:'Required attachments and forms',budgetRules:'Budget rules (indirect cap, unallowable costs, template)',match:'Match or cost share',evaluation:'Evaluation and data rules',reporting:'Reporting requirements',payment:'Payment terms (upfront or reimbursement)',contact:'Funder contact and how to ask questions',rubric:'Scoring rubric (points per section)',screening:'Screening rules (what makes it incomplete)',preferences:'Preference or priority points',ai:'Funder AI policy',limits:'Limits on applications per org',past:'Past awardees'};
const WSUB=['Overview','Capture','Screen','Checklist','Schedule','Matrix','Draft','Budget','Review','Approval'];
function schedule(g){
 if(!g.deadline)return [];const fed=g.federal||/grants\.gov/i.test((g.cap||{}).portal||'');const internal=shift(g.deadline,fed?-3:-2);
 const st=[[shift(internal,-35),'Intake form and documents back from client'],[shift(internal,-28),'Working call with the program lead'],[shift(internal,-24),'Requirements matrix and outline done'],[shift(internal,-14),'Full draft to client, questions marked inside'],[shift(internal,-9),'One consolidated client edit round due'],[shift(internal,-5),'REVIEW and FACTCHECK pass; budget reconciled'],[shift(internal,-2),'Client approval signed'],[internal,'Internal deadline: submit ('+(fed?'72':'48')+' hours early)'],[g.deadline,'Funder deadline']];
 const c=client(g.client);if(fed&&c&&c.sam!=='y')st.unshift([shift(g.deadline,-42),'Start SAM.gov registration or renewal (can take 6+ weeks)']);
 if(fed&&c&&c.ggov!=='y')st.unshift([shift(g.deadline,-42),'Set up Grants.gov roles: EBiz POC gives AOR role; Login.gov linked']);
 return st.sort((a,b)=>a[0].localeCompare(b[0]));
}
function thisWeek(){const out=[];S.grants.filter(g=>!['Submitted','Won','Lost','Declined to apply'].includes(g.status)).forEach(g=>schedule(g).forEach(([d,s])=>{const n=days(d);if(n!=null&&n>=-3&&n<=7)out.push({date:d,step:(n<0?'LATE: ':'')+s,g})}));return out.sort((a,b)=>a.date.localeCompare(b.date))}
function bidScore(g){const v=g.bid.map(x=>x===''?null:+x);const tot=v.reduce((a,x)=>a+(x||0),0),done=v.every(x=>x!=null);const fail=(g.elig||[]).some(e=>e.st==='FAIL')||v[2]===0;
 return {tot,done,verdict:fail?'DO NOT APPLY':tot>=16?'APPLY':tot>=11?'INVESTIGATE':'DO NOT APPLY',fail}}
function compliance(g){const c=client(g.client)||{},out=[];const P=(s,t)=>out.push([s,t]);
 if(g.federal){P(c.sam==='y'?'PASS':c.sam==='n'?'STOP':'FIX','SAM.gov active with UEI'+(c.samExp?` (expires ${fmt(c.samExp)})`:''));if(c.samExp&&g.deadline&&c.samExp<g.deadline)P('FIX','SAM.gov expires before the deadline. Renew now.');P(c.ggov==='y'?'PASS':c.ggov==='n'?'STOP':'FIX','Grants.gov applicant profile and AOR role')}
 const el=g.elig||[];P(el.some(e=>e.st==='FAIL')?'STOP':el.some(e=>e.st==='UNKNOWN'||e.st==='CONDITIONAL'||!e.st)||!el.length?'FIX':'PASS','Entity type, geography and other eligibility rules'+(el.length?'':' (none entered yet)'));
 P((c.docs||{})[4]==='on'?'PASS':'FIX','Board-approved budget on file');
 P(BLOCKING_DOCS.every(i=>(c.docs||{})[i]==='on'||(c.docs||{})[i]==='na')?'PASS':'FIX','Required documents on file and current');
 const pay=((g.cap||{}).payment||'').toLowerCase();P(/reimburs/.test(pay)?(c.float==='y'?'PASS':c.float==='n'?'STOP':'FIX'):'PASS','Can float costs if the grant pays back later'+(/reimburs/.test(pay)?'':' (not a reimbursement grant, or not stated)'));
 P(((g.cap||{}).match||'')&&c.match==='n'?'STOP':'PASS','Match or cost share can be met');
 return out}
function counts(t,s){const w=words(t),ch=t.length;return {w,ch,over:s.limit&&(s.unit==='chars'?ch>+s.limit:w>+s.limit)}}
function autoReview(g){const c=client(g.client)||{},A=[],C=[];const text=g.sections.map(s=>s.text).join('\n');
 g.sections.forEach(s=>{const k=counts(s.text||'',s);if(k.over)A.push(`"${s.name}" is over its limit (${s.unit==='chars'?k.ch+' characters':k.w+' words'} of ${s.limit}).`);});const emp=g.sections.filter(s=>!s.text.trim()).map(s=>s.name);if(emp.length)C.push(`${emp.length} sections are empty: ${emp.slice(0,4).join(', ')}${emp.length>4?'…':''}.`);
 const br=(text.match(/\[[^\]]*\]/g)||[]);if(br.length)C.push(`${br.length} open [brackets] in the draft: ${[...new Set(br)].slice(0,5).join(', ')}${br.length>5?'…':''}`);
 const unv=(text.match(/UNVERIFIED|STAT NEEDED|NOT SUPPLIED/g)||[]).length;if(unv)C.push(`${unv} UNVERIFIED, STAT NEEDED or NOT SUPPLIED tags still in the text.`);
 const cl=g.sections.flatMap(s=>s.claims);const weak=cl.filter(x=>!['VERIFIED','CLIENT CONFIRMED','PROPOSED'].includes(x.st));if(weak.length)C.push(`${weak.length} claims are not VERIFIED or CLIENT CONFIRMED.`);
 if(cl.some(x=>x.st==='CONTRADICTED'))A.push('A FACT CONFLICT is open (claim marked CONTRADICTED). Stop and ask the client.');
 const mx=g.matrix.filter(m=>m.st!=='Done');if(g.matrix.length&&mx.length)A.push(`${mx.length} requirements matrix rows are not done.`);if(!g.matrix.length)C.push('No requirements matrix yet.');
 const amt=toNum(g.amount);if(amt&&text.trim()){const figs=(text.match(/\$\s?[\d,]+(\.\d+)?/g)||[]).map(toNum);if(!figs.includes(amt))C.push(`The request amount (${money(amt)}) does not appear in the draft text.`)}
 S.clients.filter(x=>x.id!==g.client&&x.name.length>4).forEach(x=>{const n=x.name.split(' (')[0];if(text.includes(n))A.push(`Another client's name appears in the draft: "${n}". Copy-paste error.`)});
 const j=[...new Set((text.match(JARGON)||[]).map(x=>x.toLowerCase()))];if(j.length)C.push('Jargon or AI-sounding words: '+j.join(', ')+'.');
 const d=[...new Set(text.match(DESPERATE)||[])];if(d.length)C.push('Desperate tone: '+d.join(', ')+'.');
 const bt=budgetTotals(g);if(bt.lines){if(amt&&Math.round(bt.request)!==Math.round(amt))C.push(`Budget total (${money(bt.request)}) does not equal the request (${money(amt)}).`);if(bt.capOver)C.push('Indirect rate is over the funder cap.');if(bt.noJust)C.push(bt.noJust+' budget lines have no justification.');if(bt.notInNarr.length)C.push('Budget lines not explained in the budget narrative: '+bt.notInNarr.slice(0,4).join(', ')+'.')}else if(amt)C.push('No budget built yet.');
 if(((g.cap||{}).match||'').trim()&&!/^(no|none|not)/i.test(g.cap.match)&&!(bt.match>0))A.push('Match or cost share is required but no match lines are in the budget.');
 compliance(g).filter(x=>x[0]==='STOP').forEach(x=>A.push('Compliance STOP: '+x[1]+'.'));
 if(g.deadline&&days(g.deadline)<0&&!['Submitted','Won','Lost'].includes(g.status))A.push('The deadline has passed.');
 return {A,C}}
function drawWork(){
 const el=$('#v-work');const mine=S.grants.filter(g=>g.client===S.active);let g=grant();if(!g||g.client!==S.active){g=mine[0];S.activeGrant=g?.id||''}
 fillClientSelects();
 const pick=`<div class="bar noprint"><label for="wg" style="color:inherit">Grant</label><select id="wg" style="max-width:420px">${mine.map(x=>`<option value="${esc(x.id)}"${x.id===g?.id?' selected':''}>${esc(x.title)}</option>`).join('')||'<option>No grants for this client yet</option>'}</select><button class="btn ghost" id="wnew">Add a grant by hand</button></div>`;
 if(!g){el.innerHTML=pick+'<div class="empty">No grants yet for this client. Use Find grants and press "Start grant", or add one by hand.</div>';bindPick();return}
 const sub=S.wsub||0;
 el.innerHTML=pick+`<h2>${esc(g.title)}</h2><p class="note">${esc(g.funder)}${g.number?' · '+esc(g.number):''}${g.deadline?' · Due '+fmt(g.deadline)+' ('+days(g.deadline)+' days)':''} · ${esc(g.status)}</p><div class="subtabs noprint" id="wsub">${WSUB.map((t,i)=>`<button data-s="${i}" aria-selected="${sub===i}">${t}</button>`).join('')}</div><div id="wbody"></div>`;
 bindPick();$('#wsub').onclick=e=>{const b=e.target.closest('[data-s]');if(b){S.wsub=+b.dataset.s;save();drawWork()}};
 const B=$('#wbody'),up=()=>{save()};
 if(sub===0){
  B.innerHTML=`<div class="grid">${[['title','Grant name'],['funder','Funder'],['number','Opportunity or reference number'],['listing','Assistance Listing'],['url','Official link']].map(([k,l])=>`<div class="${k==='title'||k==='url'?'w2':''}"><label>${l}</label><input data-g="${k}" value="${esc(g[k]||'')}"></div>`).join('')}
  <div><label>Deadline</label><input type="date" data-g="deadline" value="${esc(g.deadline||'')}"></div><div><label>Request amount ($)</label><input data-g="amount" inputmode="numeric" value="${esc(g.amount||'')}"></div><div><label>Award range listed</label><input data-g="awardRange" value="${esc(g.awardRange||'')}"></div>
  <div><label>Status</label><select data-g="status">${STATUSES.map(s=>`<option${s===g.status?' selected':''}>${s}</option>`).join('')}</select></div><div><label>Fit score (1-10)</label><input data-g="fit" value="${esc(g.fit||'')}"></div><div><label>Federal (Grants.gov)?</label><select data-g="federal"><option value="true"${g.federal?' selected':''}>Yes</option><option value="false"${!g.federal?' selected':''}>No</option></select></div>
  <div class="w2"><label>Next action</label><input data-g="next" value="${esc(g.next||'')}"></div><div><label>Owner</label><input data-g="owner" value="${esc(g.owner||'')}"></div>
  <div><label>Date submitted</label><input type="date" data-g="submitted" value="${esc(g.submitted||'')}"></div><div><label>Decision date</label><input type="date" data-g="decision" value="${esc(g.decision||'')}"></div><div><label>Report due</label><input type="date" data-g="reportDue" value="${esc(g.reportDue||'')}"></div>
  <div><label>Amount awarded ($)</label><input data-g="awarded" value="${esc(g.awarded||'')}"></div>
  <div class="w"><p class="sec" style="margin-top:6px">Project facts (from the intake form)</p></div>
  <div><label>Total project cost ($)</label><input data-g="projTotal" value="${esc(g.projTotal||'')}"></div><div class="w2"><label>Other funding secured or pending (source, amount)</label><input data-g="otherFunding" value="${esc(g.otherFunding||'')}"></div>
  <div class="w2"><label>Staff on the project (title, pay, % time, fringe rate)</label><input data-g="projStaff" value="${esc(g.projStaff||'')}"></div><div><label>Any cost also paid by another funder?</label><input data-g="dup" value="${esc(g.dup||'')}" placeholder="No"></div>
  <div class="w2"><label>How the people served were asked what they need</label><input data-g="community" value="${esc(g.community||'')}"></div><div><label>Baseline numbers before the program</label><input data-g="baseline" value="${esc(g.baseline||'')}"></div>
  <div class="w"><label>Risks and backup plan for each</label><textarea data-g="risks">${esc(g.risks||'')}</textarea></div>
  <div class="w"><p class="sec" style="margin-top:6px">Our fee for this grant (flat, hourly or retainer only. Never a percentage of the award.)</p></div>
  <div><label>Fee type</label><select data-g="feeType">${['','Flat fee','Hourly','Retainer (monthly)','Match Report ($97)','Pro bono'].map(s=>`<option${s===(g.feeType||'')?' selected':''}>${s}</option>`).join('')}</select></div><div><label>Fee ($)</label><input data-g="fee" value="${esc(g.fee||'')}"></div><div><label>Hours logged</label><input data-g="hours" value="${esc(g.hours||'')}"></div>
  <div><label>Invoiced on</label><input type="date" data-g="invoiced" value="${esc(g.invoiced||'')}"></div><div><label>Paid on</label><input type="date" data-g="paid" value="${esc(g.paid||'')}"></div><div id="feewarn" class="bad" style="align-self:end"></div><div class="w"><label>Funder notice text (paste the RFP or NOFO; used by ANALYZE and DRAFT)</label><textarea data-g="rfp" style="min-height:140px">${esc(g.rfp||'')}</textarea></div></div>
  <div class="acts">${g.url?`<a class="btn" href="${esc(g.url)}" target="_blank" rel="noopener">Open funder page</a>`:''}<button class="btn ghost" id="wan">Run ANALYZE</button><button class="btn ghost" id="wdel">Remove grant</button></div><div class="out" id="wout" hidden></div>`;
  B.oninput=B.onchange=e=>{const k=e.target.dataset.g;if(!k)return;g[k]=k==='federal'?e.target.value==='true':e.target.value;up();if(k==='title')fillClientSelects();
   if(k==='fee'){$('#feewarn').textContent=/%|percent|commission|success|contingen/i.test(g.fee)?'Not allowed: our fee is never a percentage, commission or success fee (GPA ethics). Use a flat fee.':''}};
  $('#wan').onclick=()=>{$('#wout').hidden=false;runAI(buildPrompt('ANALYZE','Use the FUNDER NOTICE TEXT in the grant block.'),$('#wout'),$('#wan'))};
  $('#wdel').onclick=e=>{const b=e.target;if(b.dataset.sure!=='1'){b.dataset.sure='1';b.textContent='Press again to remove';setTimeout(()=>{b.dataset.sure='';b.textContent='Remove grant'},3000);return}S.grants=S.grants.filter(x=>x.id!==g.id);S.activeGrant='';save();drawWork()};
 }
 if(sub===1){g.cap=g.cap||{};B.innerHTML=`<p class="note">FUNDER REQUIREMENT CAPTURE. Fill from the official page. Anything not found: write NOT STATED and ask the funder. Date checked: <input type="date" data-k="checked" value="${esc(g.cap.checked||'')}" style="width:auto;display:inline-block"></p><div class="grid">${Object.entries(CAPTURE).map(([k,l])=>`<div class="${['eligibility','priorities','format','order','attach','budgetRules','rubric','screening'].includes(k)?'w':''}"><label>${l}</label>${['eligibility','priorities','format','order','attach','budgetRules','rubric','screening','notfund','reporting'].includes(k)?`<textarea data-k="${k}">${esc(g.cap[k]||'')}</textarea>`:`<input data-k="${k}" value="${esc(g.cap[k]||'')}">`}</div>`).join('')}</div>
  <div class="acts"><button class="btn ghost" id="mkm">Build matrix from required sections</button><button class="btn ghost" id="aip">Run AI-POLICY</button></div><div class="out" id="cout" hidden></div>`;
  B.oninput=e=>{const k=e.target.dataset.k;if(k){g.cap[k]=e.target.value;up()}};
  $('#mkm').onclick=()=>{const lines=(g.cap.order||'').split(/\n|;/).map(x=>x.trim()).filter(Boolean);if(!lines.length){toast('Fill "Required sections in order" first');return}
   g.matrix=lines.map(x=>({id:uid(),req:x,page:'',pts:'',sec:x,st:'Open'}));g.sections=lines.map(x=>{const m=x.match(/(\d[\d,]*)\s*(words?|characters?|chars?)/i);return {id:uid(),name:x.replace(/\(.*?\)/g,'').trim(),limit:m?m[1].replace(/,/g,''):'',unit:m&&/char/i.test(m[2])?'chars':'words',brief:'',text:'',claims:[]}});up();toast('Matrix and draft sections built in the funder\'s order')};
  $('#aip').onclick=()=>{$('#cout').hidden=false;runAI(buildPrompt('AI-POLICY',g.funder),$('#cout'),$('#aip'))};
 }
 if(sub===2){g.elig=g.elig||[];const b=bidScore(g),cp=compliance(g);
  B.innerHTML=`<div class="grid"><div class="card w2"><h3>Eligibility, rule by rule</h3><p class="note">PASS, FAIL, UNKNOWN or CONDITIONAL. Never call a client eligible while a must-have is UNKNOWN.</p><table class="stack"><thead><tr><th>Funder requirement</th><th>Status</th><th>Note</th><th></th></tr></thead><tbody>${g.elig.map((e,i)=>`<tr><td><input data-e="${i}" data-k="req" value="${esc(e.req)}"></td><td><select data-e="${i}" data-k="st">${['','PASS','FAIL','UNKNOWN','CONDITIONAL'].map(s=>`<option${s===e.st?' selected':''}>${s}</option>`).join('')}</select></td><td><input data-e="${i}" data-k="note" value="${esc(e.note||'')}"></td><td><button class="btn ghost sm" data-edel="${i}">Remove</button></td></tr>`).join('')}</tbody></table><div class="acts"><button class="btn ghost sm" id="eadd">Add a rule</button><button class="btn ghost sm" id="eseed">Add the usual rules</button></div></div>
  <div class="card"><h3>Verdict</h3><div class="verdict ${b.verdict==='APPLY'?'ok':b.verdict==='INVESTIGATE'?'warn':'bad'}">${b.verdict}</div><p class="big" style="margin:12px 0 0">${b.tot}<span class="note"> / 20</span></p><p class="note">${b.done?'All 10 scored.':'Score all 10 factors.'} 16-20 apply, 11-15 investigate, 10 or less do not apply. Any FAIL stops it.</p></div></div>
  <div class="card"><h3>GO / NO-GO (BID)</h3><table class="stack"><thead><tr><th>Factor</th><th>Score 0-2</th></tr></thead><tbody>${BID.map((f,i)=>`<tr><td>${i+1}. ${esc(f)}</td><td><select data-b="${i}">${['','0','1','2'].map(v=>`<option${String(g.bid[i])===v?' selected':''}>${v}</option>`).join('')}</select></td></tr>`).join('')}</tbody></table><p class="note">Also check the client's expectations in writing: how much, how fast, and what a grant writer does not do.</p></div>
  <div class="card"><h3>COMPLIANCE: PASS / FIX / STOP</h3><table class="stack"><thead><tr><th>Result</th><th>Check</th></tr></thead><tbody>${cp.map(([s,t])=>`<tr><td><span class="chip ${s==='PASS'?'hi':s==='STOP'?'bad':'warn'}">${s}</span></td><td>${esc(t)}</td></tr>`).join('')}</tbody></table></div>`;
  B.onchange=B.oninput=e=>{const t=e.target;if(t.dataset.b!=null){g.bid[+t.dataset.b]=t.value;up();if(e.type==='change')drawWork();return}if(t.dataset.e!=null){g.elig[+t.dataset.e][t.dataset.k]=t.value;up();if(e.type==='change'&&t.tagName==='SELECT')drawWork()}};
  B.onclick=e=>{const t=e.target;if(t.id==='eadd'){g.elig.push({req:'',st:''});up();drawWork()}if(t.id==='eseed'){const c=client(g.client)||{};['Entity type: '+((TYPES[c.type]||[])[0]||''),'Geography: '+(c.area||c.state||''),'Budget size limit','Years operating','Prior grantee rules','One application per organization'].forEach(r=>g.elig.push({req:r,st:''}));up();drawWork()}if(t.dataset.edel!=null){g.elig.splice(+t.dataset.edel,1);up();drawWork()}};
 }
 if(sub===3){const c=client(g.client),d=c.docs||{};g.extraDocs=g.extraDocs||[];
  B.innerHTML=`<h3>CHECKLIST for this grant</h3><p class="note">Client documents plus anything this grant adds. Changes to client documents update the client record.</p><table class="stack"><thead><tr><th>Item</th><th>Status</th></tr></thead><tbody>${DOCS.map((x,i)=>`<tr><td>${esc(x)}${BLOCKING_DOCS.includes(i)?' <span class="chip bad">Blocks</span>':''}</td><td><select data-d="${i}"><option value="">Missing</option><option value="on"${d[i]==='on'?' selected':''}>On file</option><option value="exp"${d[i]==='exp'?' selected':''}>Expired</option><option value="na"${d[i]==='na'?' selected':''}>Not needed</option></select></td></tr>`).join('')}${g.extraDocs.map((x,i)=>`<tr><td><input data-x="${i}" data-k="name" value="${esc(x.name)}"></td><td><select data-x="${i}" data-k="st"><option value="">Missing</option><option value="on"${x.st==='on'?' selected':''}>On file</option><option value="na"${x.st==='na'?' selected':''}>Not needed</option></select></td></tr>`).join('')}</tbody></table>
  <div class="acts"><button class="btn ghost sm" id="xadd">Add a grant attachment</button>${g.federal?'<button class="btn ghost sm" id="xfed">Add federal forms (SF-424 family)</button>':''}</div>`;
  B.onchange=e=>{const t=e.target;if(t.dataset.d!=null){c.docs={...(c.docs||{}),[t.dataset.d]:t.value};up()}if(t.dataset.x!=null){g.extraDocs[+t.dataset.x][t.dataset.k]=t.value;up()}};
  B.onclick=e=>{if(e.target.id==='xadd'){g.extraDocs.push({name:'New attachment',st:''});up();drawWork()}if(e.target.id==='xfed'){['SF-424 Application for Federal Assistance','SF-424A Budget (non-construction)','SF-424B Assurances (if required)','SF-LLL Lobbying disclosure (if lobbying)','Project abstract','Project narrative','Budget justification','Logic model','Letters of support','Key staff resumes'].forEach(n=>g.extraDocs.push({name:n,st:''}));up();drawWork()}};
 }
 if(sub===4){const st=schedule(g);
  B.innerHTML=`<h3>SCHEDULE</h3>${g.deadline?`<p class="note">Worked backward from ${fmt(g.deadline)}. Internal deadline is ${g.federal?'72':'48'} hours early.</p><ul class="tl">${st.map(([d,s])=>{const n=days(d);return `<li><b class="${n<0?'bad':n<=7?'warn':''}">${fmtS(d)}</b><span>${esc(s)}${n<0?' <span class="chip bad">Late</span>':n<=7?' <span class="chip warn">This week</span>':''}</span></li>`}).join('')}</ul><div class="acts"><button class="btn ghost" id="ics">Calendar file (.ics)</button><button class="btn ghost" id="scp">Copy schedule</button></div>`:'<p>Add a deadline on the Overview tab first.</p>'}`;
  if(g.deadline){$('#scp').onclick=()=>copy(`${g.title} (${client(g.client).name})\n`+st.map(([d,s])=>`${fmtS(d)}: ${s}`).join('\n'),'Schedule copied');$('#ics').onclick=()=>saveFile(`${g.title.slice(0,40)}.ics`,ics(st.map(([d,s])=>({d,s:`${s}: ${g.title}`}))),'text/calendar')}
 }
 if(sub===5){B.innerHTML=`<h3>REQUIREMENTS MATRIX</h3><p class="note">One row per requirement, in the funder's words. Nothing is submitted with an open row.</p><div><table class="stack"><thead><tr><th>Requirement (funder's words)</th><th>RFP page</th><th>Points</th><th>Our section</th><th>Status</th><th></th></tr></thead><tbody>${g.matrix.map((m,i)=>`<tr><td><input data-m="${i}" data-k="req" value="${esc(m.req)}"></td><td style="width:90px"><input data-m="${i}" data-k="page" value="${esc(m.page)}"></td><td style="width:80px"><input data-m="${i}" data-k="pts" value="${esc(m.pts)}"></td><td><input data-m="${i}" data-k="sec" value="${esc(m.sec)}"></td><td style="width:150px"><select data-m="${i}" data-k="st">${['Open','Needs fact','Drafted','Done'].map(s=>`<option${s===m.st?' selected':''}>${s}</option>`).join('')}</select></td><td><button class="btn ghost sm" data-mdel="${i}">Remove</button></td></tr>`).join('')}</tbody></table></div><div class="acts"><button class="btn ghost" id="madd">Add a row</button></div><p class="note">${g.matrix.filter(m=>m.st==='Done').length} of ${g.matrix.length} rows done.</p>`;
  B.oninput=B.onchange=e=>{const t=e.target;if(t.dataset.m!=null){g.matrix[+t.dataset.m][t.dataset.k]=t.value;up()}};
  B.onclick=e=>{if(e.target.id==='madd'){g.matrix.push({id:uid(),req:'',page:'',pts:'',sec:'',st:'Open'});up();drawWork()}if(e.target.dataset.mdel!=null){g.matrix.splice(+e.target.dataset.mdel,1);up();drawWork()}};
 }
 if(sub===6)drawDraft(g,B);
 if(sub===7)drawBudget(g,B);
 if(sub===8)drawReview(g,B);
 if(sub===9)drawApproval(g,B);
}
function bindPick(){$('#wg')&&($('#wg').onchange=()=>{S.activeGrant=$('#wg').value;save();drawWork()});$('#wnew').onclick=()=>{startGrant(null);S.wsub=0;drawWork()}}

/* ---------------- DRAFT with claim tables ---------------- */
function drawDraft(g,B){
 const c=client(g.client);const lib=S.library.filter(x=>x.client===g.client);
 const ready=(g.sections.find(s=>s.name==='__one')||{}).text;
 B.innerHTML=`<div class="card"><h3>Two-pass writing</h3><p class="note">Pass 1: for each section, fill the approved brief (facts only, with status). Pass 2: draft. Every key claim goes in the claim table with a status and a source. Unknowns stay in [brackets].</p>
 <label for="onep">The whole project in one paragraph (if you can't write it, the project isn't ready)</label><textarea id="onep">${esc(g.onePara||'')}</textarea></div>
 ${g.sections.map((s,i)=>{const k=counts(s.text||'',s);return `<details class="grp"${S.openSec===s.id?' open':''} data-sid="${esc(s.id)}"><summary>${esc(s.name)} <span class="note">· ${k.w} words${s.limit?' of '+esc(s.limit)+(s.unit==='chars'?' characters':''):''}${s.claims.length?' · '+s.claims.length+' claims':''}</span>${k.over?' <span class="chip bad">Over limit</span>':''}</summary><div>
  <div class="grid"><div class="w2"><label>Section heading (funder's words)</label><input data-s="${i}" data-k="name" value="${esc(s.name)}"></div><div style="display:flex;gap:8px"><div><label>Limit</label><input data-s="${i}" data-k="limit" value="${esc(s.limit)}" inputmode="numeric"></div><div><label>Unit</label><select data-s="${i}" data-k="unit"><option value="words"${s.unit==='words'?' selected':''}>words</option><option value="chars"${s.unit==='chars'?' selected':''}>characters</option></select></div></div>
  <div class="w"><label>Approved brief (Pass 1: labeled facts, commitments, gaps. Non-sensitive.)</label><textarea data-s="${i}" data-k="brief" placeholder="FACT (CLIENT CONFIRMED): served 240 families in 2025 [CLIENT: sign-in sheets]&#10;GAP: county food insecurity rate [STAT NEEDED]">${esc(s.brief)}</textarea></div>
  <div class="w"><label>Draft text (Pass 2)</label><textarea data-s="${i}" data-k="text" style="min-height:200px">${esc(s.text)}</textarea><div class="count${k.over?' over':''}" data-cnt="${i}">${k.w} words · ${k.ch} characters</div></div></div>
  <div class="acts"><button class="btn" data-ai="${i}">Draft this section with Claude</button><button class="btn ghost" data-cp="${i}">Copy DRAFT prompt</button>${lib.length?`<select data-ins="${i}" style="width:auto;max-width:280px"><option value="">Insert from library…</option>${lib.map(l=>`<option value="${esc(l.id)}">${esc(l.topic)} (${words(l.text)} w)</option>`).join('')}</select>`:''}<button class="btn ghost" data-lib="${i}">Save to library</button></div>
  <div class="out" data-out="${i}" hidden></div>
  <p class="sec">Evidence table: claim | status | source</p><div><table class="stack"><thead><tr><th>Claim</th><th>Status</th><th>Source</th><th></th></tr></thead><tbody>${s.claims.map((x,j)=>`<tr><td><input data-c="${i}.${j}" data-k="claim" value="${esc(x.claim)}"></td><td style="width:180px"><select data-c="${i}.${j}" data-k="st">${LEDGER.map(l=>`<option${l===x.st?' selected':''}>${l}</option>`).join('')}</select></td><td><input data-c="${i}.${j}" data-k="src" value="${esc(x.src)}" placeholder="[CLIENT: doc/date] or [SOURCE: link, date]"></td><td><button class="btn ghost sm" data-cdel="${i}.${j}">Remove</button></td></tr>`).join('')}</tbody></table></div>
  <div class="acts"><button class="btn ghost sm" data-cadd="${i}">Add a claim</button><button class="btn ghost sm" data-cpull="${i}">Pull numbers from the text</button><button class="btn ghost sm" data-sdel="${i}">Remove section</button></div>
 </div></details>`}).join('')}
 <div class="acts"><button class="btn ghost" id="sadd">Add a section</button><button class="btn ghost" id="dcopy">Copy full draft</button><button class="btn ghost" id="dclean">Copy client copy (tags stripped)</button></div>`;
 const up=()=>save();
 $('#onep').oninput=e=>{g.onePara=e.target.value;up()};
 B.ontoggle=null;$$('#wbody details.grp').forEach(d=>d.addEventListener('toggle',()=>{if(d.open)S.openSec=d.dataset.sid}));
 B.oninput=e=>{const t=e.target;if(t.dataset.s!=null){const s=g.sections[+t.dataset.s];s[t.dataset.k]=t.value;up();if(t.dataset.k==='text'||t.dataset.k==='limit'||t.dataset.k==='unit'){const k=counts(s.text,s),cn=B.querySelector(`[data-cnt="${t.dataset.s}"]`);cn.textContent=`${k.w} words · ${k.ch} characters${s.limit?' (limit '+s.limit+' '+(s.unit==='chars'?'characters':'words')+')':''}`;cn.classList.toggle('over',!!k.over)}}
  if(t.dataset.c){const [i,j]=t.dataset.c.split('.').map(Number);g.sections[i].claims[j][t.dataset.k]=t.value;up()}};
 B.onchange=e=>{const t=e.target;if(t.dataset.ins!=null&&t.value){const l=S.library.find(x=>x.id===t.value),s=g.sections[+t.dataset.ins];s.text=(s.text?s.text+'\n\n':'')+l.text;up();S.openSec=s.id;drawWork()}if(t.dataset.c&&t.tagName==='SELECT'){const [i,j]=t.dataset.c.split('.').map(Number);g.sections[i].claims[j].st=t.value;up()}if(t.dataset.k==='unit')up()};
 B.onclick=e=>{const t=e.target,d=t.dataset;
  const prompt=i=>{const s=g.sections[i];return buildPrompt('DRAFT',`Write ONLY this section: "${s.name}". Limit: ${s.limit?s.limit+' '+(s.unit==='chars'?'characters':'words'):'[NOT STATED]'}.\nProject in one paragraph: ${g.onePara||'[NOT SUPPLIED]'}\nRequest amount: ${g.amount||'[NOT SET]'}\nAPPROVED BRIEF FOR THIS SECTION (draft only from this and the client fact block; write [NOT SUPPLIED] for gaps):\n${s.brief||'[EMPTY: interview the client first]'}\n${s.text?'\nCURRENT DRAFT TO IMPROVE:\n'+s.text:''}\nOutput: the section text, then the count, then an EVIDENCE TABLE (claim | status | source), then questions for the client.`)};
  if(d.ai!=null){const o=B.querySelector(`[data-out="${d.ai}"]`);o.hidden=false;runAI(prompt(+d.ai),o,t).then(()=>{if(AI&&o.textContent&&!/^Thinking|could not/.test(o.textContent)){o.insertAdjacentHTML('afterend',`<div class="acts"><button class="btn sm" data-use="${d.ai}">Use this as the draft</button></div>`)}})}
  if(d.use!=null){const o=B.querySelector(`[data-out="${d.use}"]`),s=g.sections[+d.use];const txt=o.textContent.split(/\n\s*(EVIDENCE TABLE|Evidence table|Count:|Word count)/)[0].trim();s.text=txt;
   (o.textContent.match(/^\|?\s*[^|\n]+\|\s*(VERIFIED|CLIENT CONFIRMED|PROPOSED|ESTIMATED|PENDING|UNVERIFIED|CONTRADICTED)\s*\|[^\n]*$/gm)||[]).forEach(row=>{const p=row.split('|').map(x=>x.trim()).filter(Boolean);if(p.length>=2)s.claims.push({claim:p[0],st:p[1],src:p[2]||''})});up();S.openSec=s.id;drawWork();toast('Draft placed. Check every number against the original.')}
  if(d.cp!=null)copy(prompt(+d.cp),'DRAFT prompt copied');
  if(d.lib!=null){const s=g.sections[+d.lib];if(!s.text.trim()){toast('Write the section first');return}S.library.push({id:uid(),client:g.client,topic:s.name,size:String(words(s.text)),text:s.text,date:iso(today),source:'Grant: '+g.title,owner:'',approver:'',checked:iso(today)});up();toast('Saved to the library. Add who approved it.')}
  if(d.cadd!=null){g.sections[+d.cadd].claims.push({claim:'',st:'PENDING',src:''});S.openSec=g.sections[+d.cadd].id;up();drawWork()}
  if(d.cpull!=null){const s=g.sections[+d.cpull];const have=new Set(s.claims.map(x=>x.claim));(s.text.match(/[^.!?\n]*\d[^.!?\n]*(?:\.\d[^.!?\n]*)*[.!?]?/g)||[]).map(x=>x.trim()).filter(x=>!have.has(x)).forEach(x=>s.claims.push({claim:x,st:'PENDING',src:''}));S.openSec=s.id;up();drawWork()}
  if(d.cdel){const [i,j]=d.cdel.split('.').map(Number);g.sections[i].claims.splice(j,1);S.openSec=g.sections[i].id;up();drawWork()}
  if(d.sdel!=null){g.sections.splice(+d.sdel,1);up();drawWork()}
  if(t.id==='sadd'){const s={id:uid(),name:'New section',limit:'',unit:'words',brief:'',text:'',claims:[]};g.sections.push(s);S.openSec=s.id;up();drawWork()}
  if(t.id==='dcopy')copy(g.sections.map(s=>`${s.name}\n\n${s.text}\n`).join('\n'),'Full draft copied');
  if(t.id==='dclean')copy(g.sections.map(s=>`${s.name}\n\n${s.text.replace(/\s*\[(CLIENT|SOURCE|FUNDER):[^\]]*\]/g,'').replace(/\b(VERIFIED|CLIENT CONFIRMED)\b\s*/g,'')}\n`).join('\n'),'Client copy copied. Open brackets are kept on purpose.');
 };
}

/* ---------------- BUDGET (BUDGET + BUDGETCHECK math) ---------------- */
const BCATS=['Personnel','Fringe','Travel','Equipment','Supplies','Contractual','Other'];
function budgetTotals(g){const b=g.budget||{lines:[]},L=b.lines||[];const amt=l=>l.base&&l.pct?toNum(l.base)*(parseFloat(l.pct)||0)/100:(toNum(l.amt)||0);
 const req=L.filter(l=>!l.match),direct=req.reduce((a,l)=>a+amt(l),0),mtdc=req.filter(l=>l.cat!=='Equipment').reduce((a,l)=>a+amt(l),0);
 const pct=parseFloat(b.ind)||0,ind=Math.round(mtdc*pct/100),cap=parseFloat(b.cap);const narr=((g.sections||[]).find(s=>/budget/i.test(s.name))||{}).text||'';
 return {lines:L.length,amt,direct,ind,request:direct+ind,match:L.filter(l=>l.match).reduce((a,l)=>a+amt(l),0),capOver:!isNaN(cap)&&pct>cap,noJust:L.filter(l=>!(l.just||'').trim()).length,est:L.filter(l=>l.est==='y').length,
  notInNarr:narr?L.filter(l=>l.desc&&!narr.toLowerCase().includes(l.desc.toLowerCase().split(' ')[0])).map(l=>l.desc):L.map(l=>l.desc).filter(Boolean),equipSmall:L.filter(l=>l.cat==='Equipment'&&amt(l)<10000).map(l=>l.desc||'(unnamed line)')}}
function drawBudget(g,B){g.budget=g.budget||{lines:[],ind:'',cap:''};const b=g.budget,t=budgetTotals(g),req=toNum(g.amount);const diff=req?Math.round(t.request-req):null;
 const sumHtml=(t)=>`<div class="kpis">${[[money(t.direct)||'$0','direct costs'],[money(t.ind)||'$0','indirect'],[money(t.request)||'$0','total request'],[money(t.match)||'$0','match / cost share']].map(([n,l])=>`<div class="kpi"><b>${n}</b><span>${l}</span></div>`).join('')}</div>
 <div class="card">${(()=>{const req=toNum(g.amount),diff=req?Math.round(t.request-req):null;return req==null?'<p class="warn">Set the request amount on Overview.</p>':diff===0?'<p class="ok"><b>Budget total equals the request exactly.</b></p>':`<p class="bad"><b>Budget is ${money(Math.abs(diff))} ${diff>0?'over':'under'} the request (${money(req)}).</b> They must match exactly.</p>`})()}
 ${t.capOver?'<p class="bad">Indirect rate is over the funder cap.</p>':''}${t.noJust?`<p class="warn">${t.noJust} lines have no one-line justification.</p>`:''}${t.est?`<p class="warn">${t.est} lines are ESTIMATES. Replace with real quotes before submitting.</p>`:''}${t.equipSmall.length?`<p class="warn">Federal rule: equipment means $10,000 or more per item. Move these to Supplies: ${esc(t.equipSmall.join(', '))}.</p>`:''}${t.notInNarr.length&&t.lines?`<p class="warn">Not yet explained in the Budget narrative section: ${esc(t.notInNarr.slice(0,6).join(', '))}.</p>`:''}</div>`;
 B.innerHTML=`<div id="bsum">${sumHtml(t)}</div>
 <div class="grid"><div><label>Indirect rate (%)</label><input data-bi="ind" value="${esc(b.ind)}" placeholder="15 (federal de minimis, no NICRA)"></div><div><label>Funder cap on indirect (%)</label><input data-bi="cap" value="${esc(b.cap)}" placeholder="From the notice"></div><div class="note" style="align-self:end">Indirect is figured on direct costs minus equipment. Confirm the base the funder uses.</div></div>
 <div style="margin-top:12px"><table class="stack"><thead><tr><th>Category</th><th>Line item</th><th>Salary or base ($)</th><th>% time</th><th>Amount ($)</th><th>Estimate?</th><th>Match?</th><th>Justification (one line)</th><th></th></tr></thead><tbody>${b.lines.map((l,i)=>`<tr><td><select data-bl="${i}" data-k="cat">${BCATS.map(c=>`<option${c===l.cat?' selected':''}>${c}</option>`).join('')}</select></td><td><input data-bl="${i}" data-k="desc" value="${esc(l.desc||'')}"></td><td><input data-bl="${i}" data-k="base" value="${esc(l.base||'')}"></td><td><input data-bl="${i}" data-k="pct" value="${esc(l.pct||'')}"></td><td><input data-bl="${i}" data-k="amt" value="${esc(l.amt||'')}" placeholder="or salary x %"><div class="note" data-calc="${i}">${l.base&&l.pct?'= '+money(t.amt(l)):''}</div></td><td><select data-bl="${i}" data-k="est"><option value="">No</option><option value="y"${l.est==='y'?' selected':''}>ESTIMATE</option></select></td><td><select data-bl="${i}" data-k="match"><option value="">No</option><option value="1"${l.match?' selected':''}>Match</option></select></td><td><input data-bl="${i}" data-k="just" value="${esc(l.just||'')}"></td><td><button class="btn ghost sm" data-bdel="${i}">Remove</button></td></tr>`).join('')}</tbody></table></div>
 <div class="acts"><button class="btn ghost" id="badd">Add a line</button><button class="btn ghost" id="bcopy">Copy budget</button><button class="btn" id="bai">Run BUDGETCHECK with Claude</button></div><div class="out" id="bout" hidden></div>`;
 const req2=()=>toNum(g.amount);const refresh=()=>{const t2=budgetTotals(g);const d2=req2()?Math.round(t2.request-req2()):null;$('#bsum').innerHTML=sumHtml(Object.assign(t2,{_d:d2}));b.lines.forEach((l,i)=>{const c=B.querySelector(`[data-calc="${i}"]`);if(c)c.textContent=l.base&&l.pct?'= '+money(t2.amt(l)):''})};
 B.oninput=B.onchange=e=>{const x=e.target;if(x.dataset.bi){b[x.dataset.bi]=x.value;save();refresh()}if(x.dataset.bl!=null){const l=b.lines[+x.dataset.bl];l[x.dataset.k]=x.dataset.k==='match'?!!x.value:x.value;save();refresh()}};
 B.onclick=e=>{const x=e.target;if(x.id==='badd'){b.lines.push({cat:'Personnel',desc:'',est:'y'});save();drawWork()}if(x.dataset.bdel!=null){b.lines.splice(+x.dataset.bdel,1);save();drawWork()}
  const txt=()=>b.lines.map(l=>`${l.cat} | ${l.desc} | ${money(t.amt(l))}${l.base?` (${money(toNum(l.base))} x ${l.pct}%)`:''} | ${l.est==='y'?'ESTIMATE':''} | ${l.match?'MATCH':''} | ${l.just||''}`).join('\n')+`\nDirect: ${t.direct}\nIndirect (${b.ind||0}%): ${t.ind}\nTotal request: ${t.request}\nMatch: ${t.match}\nRequest on file: ${g.amount}`;
  if(x.id==='bcopy')copy(txt(),'Budget copied');
  if(x.id==='bai'){$('#bout').hidden=false;const narr=((g.sections||[]).find(s=>/budget/i.test(s.name))||{}).text||'[NO BUDGET NARRATIVE YET]';runAI(buildPrompt('BUDGETCHECK','BUDGET:\n'+txt()+'\n\nBUDGET NARRATIVE:\n'+narr),$('#bout'),x)}};
}

/* ---------------- REVIEW / SCORE ---------------- */
function drawReview(g,B){
 const ar=autoReview(g),rv=g.review=g.review||{checks:{},quality:{},rubric:[]};
 const manualA=REVIEW.filter((r,i)=>r[1]==='A'&&rv.checks[i]==='Problem').length,manualC=REVIEW.filter((r,i)=>r[1]==='C'&&rv.checks[i]==='Problem').length;
 const q=QUALITY.reduce((a,[n,w],i)=>a+(+rv.quality[i]||0),0),qDone=QUALITY.every((x,i)=>rv.quality[i]!==undefined&&rv.quality[i]!=='');
 const band=q>=90?'Submit-ready':q>=80?'Minor fixes':q>=70?'Needs work':q>=60?'Major revision':'Not ready';
 const fT=rv.rubric.reduce((a,r)=>a+(+r.ours||0),0),fM=rv.rubric.reduce((a,r)=>a+(+r.max||0),0);
 const admin=ar.A.length+manualA;const verdict=admin?'STOP':(q<80||manualC||ar.C.length>3)?'REVISE':'APPROVE';
 B.innerHTML=`<div class="grid"><div class="card"><h3>Decision</h3><div class="verdict ${verdict==='APPROVE'?'ok':verdict==='REVISE'?'warn':'bad'}">${verdict}</div><p class="note">Any administrative problem means STOP. A strong writing score never overrides a compliance failure.</p></div>
 <div class="card"><h3>Internal quality score</h3><p class="big">${q}<span class="note"> / 100</span></p><p class="note">${qDone?band+'. Our quality bar, not a prediction of winning.':'Score all 9 areas below.'}</p></div>
 <div class="card"><h3>Funder score</h3><p class="big" id="fscore">${fT}<span class="note"> / ${fM||'?'}</span></p><p class="note">From the funder's own rubric. Kept separate from our score.</p></div></div>
 <div class="card"><h3>Automatic checks</h3>${ar.A.length+ar.C.length?`${ar.A.map(x=>`<p style="margin:6px 0"><span class="chip bad">Administrative</span> ${esc(x)}</p>`).join('')}${ar.C.map(x=>`<p style="margin:6px 0"><span class="chip warn">Competitive</span> ${esc(x)}</p>`).join('')}`:'<p class="ok">No automatic problems found.</p>'}</div>
 <details class="grp"><summary>QA and red-flag checklist (${REVIEW.length} checks)</summary><div><table class="stack"><thead><tr><th>Check</th><th>Type</th><th>Result</th></tr></thead><tbody>${REVIEW.map(([t,k],i)=>`<tr><td>${i+1}. ${esc(t)}</td><td>${k==='A'?'Administrative':'Competitive'}</td><td><select data-rc="${i}">${['','OK','Problem','N/A'].map(v=>`<option${rv.checks[i]===v?' selected':''}>${v}</option>`).join('')}</select></td></tr>`).join('')}</tbody></table></div></details>
 <details class="grp"><summary>Internal quality score (9 areas)</summary><div><table class="stack"><thead><tr><th>Area</th><th class="num">Weight</th><th>Points</th></tr></thead><tbody>${QUALITY.map(([n,w],i)=>`<tr><td>${n}</td><td class="num">${w}</td><td><select data-q="${i}"><option value="">Not scored</option>${[[1,'Outstanding'],[.85,'Very good'],[.7,'Good'],[.55,'Satisfactory'],[.3,'Poor']].map(([f,l])=>{const v=Math.round(w*f);return `<option value="${v}"${String(rv.quality[i])===String(v)?' selected':''}>${l} (${v})</option>`}).join('')}</select></td></tr>`).join('')}</tbody></table></div></details>
 <details class="grp"><summary>Funder rubric</summary><div><table class="stack"><thead><tr><th>Criterion (funder's words)</th><th>Max points</th><th>Our estimate</th><th></th></tr></thead><tbody>${rv.rubric.map((r,i)=>`<tr><td><input data-fr="${i}" data-k="name" value="${esc(r.name)}"></td><td><input data-fr="${i}" data-k="max" value="${esc(r.max)}"></td><td><input data-fr="${i}" data-k="ours" value="${esc(r.ours)}"></td><td><button class="btn ghost sm" data-frdel="${i}">Remove</button></td></tr>`).join('')}</tbody></table><button class="btn ghost sm" id="fradd">Add a criterion</button></div></details>
 <div class="acts"><button class="btn" id="rvai">Run REVIEW with Claude</button><button class="btn ghost" id="scai">Run SCORE (3-reviewer panel)</button><button class="btn ghost" id="rtai">Run RED TEAM</button><button class="btn ghost" id="fcai">Run FACTCHECK</button></div><div class="out" id="rvout" hidden></div>`;
 const up=()=>save();
 B.onchange=e=>{const t=e.target;if(t.dataset.rc!=null){rv.checks[t.dataset.rc]=t.value;up();drawWork()}if(t.dataset.q!=null){rv.quality[t.dataset.q]=t.value;up();drawWork()}};
 B.oninput=e=>{const t=e.target;if(t.dataset.fr!=null){rv.rubric[+t.dataset.fr][t.dataset.k]=t.value;up();const fT2=rv.rubric.reduce((a,r)=>a+(+r.ours||0),0),fM2=rv.rubric.reduce((a,r)=>a+(+r.max||0),0);$('#fscore').innerHTML=`${fT2}<span class="note"> / ${fM2||'?'}</span>`}};
 const full=()=>g.sections.map(s=>`## ${s.name}${s.limit?` (limit ${s.limit} ${s.unit})`:''}\n${s.text}\n\nEVIDENCE TABLE:\n`+s.claims.map(c=>`${c.claim} | ${c.st} | ${c.src}`).join('\n')).join('\n\n');
 B.onclick=e=>{const t=e.target;if(t.id==='fradd'){rv.rubric.push({name:'',max:'',ours:''});up();drawWork()}if(t.dataset.frdel!=null){rv.rubric.splice(+t.dataset.frdel,1);up();drawWork()}
  const run=(cmd)=>{$('#rvout').hidden=false;runAI(buildPrompt(cmd,'FULL APPLICATION DRAFT:\n'+full()+(rv.rubric.length?'\n\nFUNDER RUBRIC:\n'+rv.rubric.map(r=>`${r.name}: ${r.max} points`).join('\n'):'')),$('#rvout'),t)};
  if(t.id==='rvai')run('REVIEW');if(t.id==='scai')run('SCORE');if(t.id==='rtai')run('RED TEAM');if(t.id==='fcai')run('FACTCHECK')};
}

/* ---------------- APPROVAL ---------------- */
function drawApproval(g,B){
 const c=client(g.client);g.approval=g.approval||{};const ar=autoReview(g);
 const confirm=g.sections.flatMap(s=>s.claims.filter(x=>x.st!=='VERIFIED').map(x=>`${x.claim} (${x.st})`)).concat([...new Set(g.sections.map(s=>s.text).join(' ').match(/\[[^\]]*\]/g)||[])].map(x=>'Open item: '+x));
 const obj=(g.sections.find(s=>/objective/i.test(s.name))||{}).text||'[Objectives not drafted yet]';
 B.innerHTML=`<div class="rep"><div class="hd"><h2>Client approval</h2><p>${esc(c.name)} · ${esc(g.title)}</p></div><div class="bd">
 <table><tbody><tr><th>Funder</th><td>${esc(g.funder||'[NOT STATED]')}</td></tr><tr><th>Request</th><td>${g.amount?money(toNum(g.amount)):'[NOT SET]'}</td></tr><tr><th>Deadline</th><td>${g.deadline?fmt(g.deadline):'[NOT STATED]'}</td></tr><tr><th>Match or cost share</th><td>${esc((g.cap||{}).match||'None stated')}</td></tr><tr><th>Reporting promised</th><td>${esc((g.cap||{}).reporting||'[NOT STATED]')}</td></tr><tr><th>Who submits</th><td>${esc(c.aor||c.signer||'[NAME THE SUBMITTER]')}</td></tr><tr><th>What we promise</th><td style="white-space:pre-wrap">${esc(obj.slice(0,1200))}</td></tr></tbody></table>
 <h3 style="margin:18px 0 6px">Facts you must confirm (${confirm.length})</h3>${confirm.length?`<ol>${confirm.slice(0,60).map(x=>`<li>${esc(x)}</li>`).join('')}</ol>`:'<p>All claims are verified.</p>'}
 ${ar.A.length?`<p class="bad"><b>Not ready to approve:</b> ${ar.A.length} administrative problems are open. See Review.</p>`:''}
 <p style="margin-top:18px;border-top:1px solid #e3dccf;padding-top:12px">I confirm the facts are true and approve submission.<br>Name: ____________________ Title: ____________________ Date: __________</p></div></div>
 <div class="card noprint" style="margin-top:12px"><h3>Record the approval</h3><div class="grid"><div><label>Approved by</label><input data-a="name" value="${esc(g.approval.name||'')}"></div><div><label>Title</label><input data-a="title" value="${esc(g.approval.title||'')}"></div><div><label>Date</label><input type="date" data-a="date" value="${esc(g.approval.date||'')}"></div></div>
 <div class="acts"><button class="btn ghost" id="apcopy">Copy approval package</button><button class="btn ghost" id="apprint">Print</button><button class="btn ghost" id="subchk">Run SUBMIT checklist</button></div><div class="out" id="apout" hidden></div></div>`;
 B.oninput=e=>{const k=e.target.dataset.a;if(k){g.approval[k]=e.target.value;if(k==='date'&&e.target.value&&g.status==='Awaiting client approval')g.next='Submit '+(g.federal?'72':'48')+' hours early and save the confirmation';save()}};
 $('#apcopy').onclick=()=>copy(`CLIENT APPROVAL: ${c.name}\nGrant: ${g.title}\nFunder: ${g.funder}\nRequest: ${g.amount}\nDeadline: ${g.deadline?fmt(g.deadline):''}\n\nFacts to confirm:\n${confirm.map((x,i)=>`${i+1}. ${x}`).join('\n')}\n\nI confirm the facts are true and approve submission.\nName: ________ Title: ________ Date: ________`,'Approval package copied');
 $('#apprint').onclick=()=>{try{window.print()}catch(e){toast('Printing is blocked here')}};
 $('#subchk').onclick=()=>{$('#apout').hidden=false;$('#apout').textContent=`SUBMIT CHECKLIST: ${g.title}\n[ ] Portal login works (${(g.cap||{}).portal||'portal not stated'})\n[ ] Every form complete\n[ ] Attachments uploaded and named per the rules\n[ ] Budget totals match the request (${g.amount||'?'})\n[ ] Signer ready: ${c.signer||'[NAME]'}\n[ ] Submitting by ${g.deadline?fmt(shift(g.deadline,g.federal?-3:-2)):'[date]'} (${g.federal?'72':'48'} hours early)\n[ ] Save the confirmation number and a screenshot\n[ ] Give the client a full copy of everything submitted`};
}

/* ---------------- PIPELINE ---------------- */
function drawPipe(){
 const G=[...S.grants].sort((a,b)=>(a.deadline||'9').localeCompare(b.deadline||'9'));const wk=thisWeek();
 $('#v-pipe').innerHTML=`<h2>Pipeline</h2><p class="note">All clients, sorted by deadline. URGENT is 14 days or less. SOON is 60 days or less. Reports due within 30 days are flagged.</p>
 <div class="card"><h3>What must start this week</h3>${wk.length?`<ul class="tl">${wk.map(x=>`<li><b>${fmtS(x.date)}</b><span>${esc(x.step)} · <a href="#work" data-open="${esc(x.g.id)}">${esc(x.g.title)}</a></span></li>`).join('')}</ul>`:'<p class="note">Nothing this week.</p>'}</div>
 ${G.length?`<div class="scroll"><table class="stack"><thead><tr><th>Client</th><th>Grant</th><th>Amount</th><th>Deadline</th><th>Fit</th><th>Status</th><th>Next action</th><th>Report due</th></tr></thead><tbody>${G.map(g=>{const d=days(g.deadline),rd=days(g.reportDue);const flag=d==null?'':d<0?'<span class="chip">Past</span>':d<=14?'<span class="chip bad">URGENT</span>':d<=60?'<span class="chip warn">SOON</span>':'';
  return `<tr><td>${esc(client(g.client)?.name||'')}</td><td><a href="#work" data-open="${esc(g.id)}">${esc(g.title)}</a><div class="note">${esc(g.funder)}</div></td><td class="num">${g.amount?money(toNum(g.amount)):''}</td><td>${g.deadline?fmt(g.deadline)+' '+flag+(d!=null&&d>=0?`<div class="note">${d} days</div>`:''):'No date'}</td><td>${esc(g.fit||'')}</td><td><select data-ps="${esc(g.id)}">${STATUSES.map(s=>`<option${s===g.status?' selected':''}>${s}</option>`).join('')}</select></td><td><input data-pn="${esc(g.id)}" value="${esc(g.next||'')}"></td><td>${g.reportDue?fmt(g.reportDue)+(rd!=null&&rd>=0&&rd<=30?' <span class="chip warn">Due soon</span>':''):''}</td></tr>`}).join('')}</tbody></table></div>`:'<div class="empty">No grants yet. Start one from Find grants.</div>'}
 <div class="acts"><button class="btn ghost" id="pcsv">Copy pipeline (CSV)</button><button class="btn ghost" id="pics">Calendar file of all deadlines (.ics)</button><button class="btn ghost" id="pboard">Run BOARD update for the active client</button></div><div class="out" id="pout" hidden></div>`;
 const P=$('#v-pipe');P.onchange=P.oninput=e=>{const t=e.target;if(t.dataset.ps){grant(t.dataset.ps).status=t.value;save()}if(t.dataset.pn){grant(t.dataset.pn).next=t.value;save()}};
 $('#pcsv').onclick=()=>{const q=v=>'"'+String(v??'').replace(/"/g,'""')+'"';copy(['client,grant,funder,amount,deadline,days_left,fit_score,status,next_action,owner,submitted,decision_date,report_due'].concat(G.map(g=>[client(g.client)?.name,g.title,g.funder,g.amount,g.deadline,days(g.deadline)??'',g.fit,g.status,g.next,g.owner,g.submitted,g.decision,g.reportDue].map(q).join(','))).join('\n'),'Pipeline copied')};
 $('#pics').onclick=()=>saveFile('grant-deadlines.ics',ics(G.flatMap(g=>[g.deadline&&{d:g.deadline,s:'DEADLINE: '+g.title},g.deadline&&{d:shift(g.deadline,g.federal?-3:-2),s:'Internal deadline: '+g.title},g.reportDue&&{d:g.reportDue,s:'REPORT DUE: '+g.title}].filter(Boolean))),'text/calendar');
 $('#pboard').onclick=()=>{$('#pout').hidden=false;runAI(buildPrompt('BOARD','PIPELINE FOR THIS CLIENT:\n'+G.filter(g=>g.client===S.active).map(g=>`${g.title} | ${g.funder} | ${g.amount} | ${g.deadline} | ${g.status} | next: ${g.next}`).join('\n'),{noGrant:true}),$('#pout'),$('#pboard'))};
}
function ics(ev){const z=d=>d.replace(/-/g,'');return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Grant Machine Pro//EN'].concat(ev.flatMap((e,i)=>['BEGIN:VEVENT','UID:'+uid()+i+'@grantmachine','DTSTAMP:'+z(iso(today))+'T000000Z','DTSTART;VALUE=DATE:'+z(e.d),'DTEND;VALUE=DATE:'+z(shift(e.d,1)),'SUMMARY:'+e.s.replace(/[,;]/g,' '),'BEGIN:VALARM','TRIGGER:-P2D','ACTION:DISPLAY','DESCRIPTION:Reminder','END:VALARM','END:VEVENT'])).concat(['END:VCALENDAR']).join('\r\n')}
async function saveFile(name,data,type){
 try{const dl=window.claude&&window.claude.use?await window.claude.use('downloads'):null;if(dl){await dl.save({filename:name,data});toast('Saved '+name);return}}catch(e){}
 try{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type}));a.download=name;document.body.appendChild(a);a.click();a.remove();toast('Downloading '+name)}catch(e){copy(data,'Download blocked. Text copied instead.')}
}

/* ---------------- LIBRARY ---------------- */
const TOPICS=['Organization history','Mission and vision','Program description','Staff bios','Evaluation methods','Community statement','Needs statement','Sustainability plan','Organizational capacity','Budget narrative framework','Client story (with consent)','Other'];
function drawLib(){
 const c=client(),q=(S.libq||'').toLowerCase();const L=S.library.filter(x=>x.client===S.active&&(!q||(x.topic+' '+x.text).toLowerCase().includes(q)));
 const stale=x=>days(x.checked||x.date)<-365;
 $('#v-lib').innerHTML=`<h2>Library: ${esc(c?.name||'')}</h2><p class="note">Approved, reusable blocks for this client only. Each has a date, source, owner and approver. Blocks unchecked for 12 months are flagged. Keep 100, 250 and 500-word versions of the key pieces.</p>
 <div class="bar"><input id="libq" type="search" placeholder="Find by topic or words" value="${esc(S.libq||'')}" style="max-width:360px"><span class="sp"></span><button class="btn" id="libadd">Add a block</button><button class="btn ghost" id="libai">Build missing pieces with Claude</button></div>
 <div class="kpis">${[[L.length,'blocks'],[L.filter(stale).length,'stale (over 12 months)'],[L.filter(x=>!x.approver).length,'not yet approved'],[TOPICS.slice(0,9).filter(t=>!S.library.some(x=>x.client===S.active&&x.topic===t)).length,'key topics missing']].map(([n,l])=>`<div class="kpi"><b>${n}</b><span>${l}</span></div>`).join('')}</div>
 ${L.map(x=>`<details class="grp" data-lid="${esc(x.id)}"><summary>${esc(x.topic)} <span class="note">· ${words(x.text)} words · ${fmt(x.date)}</span> ${stale(x)?'<span class="chip warn">Stale</span>':''}${!x.approver?' <span class="chip">Not approved</span>':''}</summary><div><div class="grid">
  <div><label>Topic</label><select data-l="topic">${TOPICS.concat(TOPICS.includes(x.topic)?[]:[x.topic]).map(t=>`<option${t===x.topic?' selected':''}>${esc(t)}</option>`).join('')}</select></div><div><label>Version</label><select data-l="size">${['100','250','500','Full'].map(t=>`<option${t===x.size?' selected':''}>${t}</option>`).join('')}</select></div><div><label>Date written</label><input type="date" data-l="date" value="${esc(x.date)}"></div>
  <div class="w"><label>Text</label><textarea data-l="text" style="min-height:150px">${esc(x.text)}</textarea><div class="count">${words(x.text)} words · ${x.text.length} characters</div></div>
  <div><label>Source</label><input data-l="source" value="${esc(x.source||'')}"></div><div><label>Owner</label><input data-l="owner" value="${esc(x.owner||'')}"></div><div><label>Approved by</label><input data-l="approver" value="${esc(x.approver||'')}"></div><div><label>Last checked</label><input type="date" data-l="checked" value="${esc(x.checked||'')}"></div>${/story|photo/i.test(x.topic)?`<div><label>Consent and photo release on file?</label><select data-l="consent"><option value="">No. Do not use yet</option><option value="y"${x.consent==='y'?' selected':''}>Yes, signed</option></select></div>`:''}</div>
  <div class="acts"><button class="btn ghost sm" data-lcopy="1">Copy text</button><button class="btn ghost sm" data-lchk="1">Mark checked today</button><button class="btn ghost sm" data-ldel="1">Remove</button></div></div></details>`).join('')||'<div class="empty">No blocks yet. Add approved text, or save a section from a draft.</div>'}
 <div class="out" id="libout" hidden></div>`;
 const V=$('#v-lib');const item=e=>S.library.find(x=>x.id===e.target.closest('[data-lid]')?.dataset.lid);
 $('#libq').oninput=e=>{S.libq=e.target.value;clearTimeout(drawLib.t);drawLib.t=setTimeout(()=>{drawLib();$('#libq').focus();$('#libq').setSelectionRange(99,99)},300)};
 V.oninput=V.onchange=e=>{const k=e.target.dataset.l;if(!k)return;const x=item(e);x[k]=e.target.value;save()};
 V.onclick=e=>{const t=e.target;if(t.id==='libadd'){S.library.unshift({id:uid(),client:S.active,topic:'Organization history',size:'250',text:'',date:iso(today),source:'',owner:'',approver:'',checked:iso(today)});save();drawLib();V.querySelector('details.grp')?.setAttribute('open','')}
  if(t.dataset.lcopy)copy(item(e).text);if(t.dataset.lchk){item(e).checked=iso(today);save();drawLib()}if(t.dataset.ldel){S.library=S.library.filter(x=>x!==item(e));save();drawLib()}
  if(t.id==='libai'){$('#libout').hidden=false;runAI(buildPrompt('LIBRARY',`Build the missing pieces for this client in 100, 250 and 500 words: ${TOPICS.slice(0,9).filter(tp=>!S.library.some(x=>x.client===S.active&&x.topic===tp)).join(', ')}. Use only facts in the client block. Use [brackets] for anything missing.`,{noGrant:true}),$('#libout'),t)}};
}

/* ---------------- COMMANDS ---------------- */
function drawCmd(){
 const cur=S.cmd||'FIND';const cm=COMMANDS.find(x=>x[1]===cur)||COMMANDS[0];
 $('#v-cmd').innerHTML=`<h2>Commands</h2><p class="note">Every Grant Machine Pro command. Each one sends the master prompt, the active client's fact block (no EIN, logins or contact details) and the active grant. ${AI?'Claude is connected here.':'Claude is not connected on this page, so each command copies a ready prompt for you to paste into Claude.'}</p>
 <div class="two"><div class="list">${[...new Set(COMMANDS.map(x=>x[0]))].map(gp=>`<p class="note" style="margin:10px 0 6px">${gp}</p>`+COMMANDS.filter(x=>x[0]===gp).map(x=>`<button class="item" data-cmd="${esc(x[1])}" aria-current="${x[1]===cur}">${esc(x[1])}<small>${esc(x[2].split('.')[0])}</small></button>`).join('')).join('')}</div>
 <div class="card"><h3>${esc(cm[1])}</h3><p>${esc(cm[2])}</p><p class="note">ACTIVE CLIENT: ${esc(client()?.name||'none')} | GRANT: ${esc(grant()&&grant().client===S.active?grant().title:'none')}</p>
 ${cm[3]?`<label for="cmdin">${esc(cm[3])}</label><textarea id="cmdin" style="min-height:160px">${esc((S.cmdin||{})[cm[1]]||'')}</textarea>`:''}
 <div class="acts"><button class="btn" id="cmdrun">${AI?'Run with Claude':'Copy prompt'}</button>${AI?'<button class="btn ghost" id="cmdcp">Copy prompt</button>':''}<button class="btn ghost" id="cmdout">Copy answer</button></div><div class="out" id="cmdo" hidden></div></div></div>`;
 const V=$('#v-cmd');V.onclick=e=>{const b=e.target.closest('[data-cmd]');if(b){S.cmd=b.dataset.cmd;save();drawCmd()}};
 $('#cmdin')&&($('#cmdin').oninput=e=>{S.cmdin={...(S.cmdin||{}),[cm[1]]:e.target.value};save()});
 const p=()=>buildPrompt(cm[1],$('#cmdin')?.value||'',{noGrant:['INTAKE','FAST INTAKE','GAPS','READINESS','PREFILL','FEE-CHECK','FIND','QUICK WINS','MATCH','WEEKLY','PIPELINE','DASHBOARD'].includes(cm[1])});
 $('#cmdrun').onclick=()=>{$('#cmdo').hidden=false;runAI(p(),$('#cmdo'),$('#cmdrun'))};$('#cmdcp')&&($('#cmdcp').onclick=()=>copy(p(),'Prompt copied'));$('#cmdout').onclick=()=>copy($('#cmdo').textContent,'Answer copied');
}

/* ---------------- SOURCES ---------------- */
function drawSrc(){$('#v-src').innerHTML=`<h2>Sources</h2><p class="note">Federal grants load automatically. These sites have no open feed yet. Check them weekly. Warn clients when a "grant" site asks for fees: likely a scam.</p><table class="stack"><thead><tr><th>Where</th><th>Source</th><th>Best for</th><th>How to use it</th></tr></thead><tbody>${PORTALS.map(p=>`<tr><td>${esc(p[0])}</td><td><a href="${esc(p[2])}" target="_blank" rel="noopener">${esc(p[1])}</a></td><td>${esc(p[3])}</td><td>${esc(p[4])}</td></tr>`).join('')}</tbody></table>`}

/* ---------------- boot ---------------- */
fillClientSelects();
const start=(location.hash||'#dash').slice(1);show(['dash','find','clients','report','work','pipe','lib','cmd','src'].includes(start)?start:'dash');
Promise.all([fetch('grants.json').then(r=>r.json()),fetch('meta.json').then(r=>r.json()),fetch('master-prompt.txt').then(r=>r.ok?r.text():'').catch(()=>'')]).then(([g,m,mp])=>{
 ALL=g.filter(r=>!(r.k==='close'&&days(r.dl)<0));META=m;MASTER=mp;
 const c=$('#cat');Object.entries(META.FC||{}).sort((a,b)=>a[1].localeCompare(b[1])).forEach(([k,v])=>{const n=ALL.filter(r=>r.fc.includes(k)).length;if(n)c.insertAdjacentHTML('beforeend',`<option value="${esc(k)}">${esc(v.split(' (')[0])} (${n})</option>`)});
 show(VIEW);
}).catch(()=>{toast('The grant list did not load. Refresh the page.')});
}
