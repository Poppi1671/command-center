"""Turn grants_raw.json (from refresh_grants.py or the browser pull) into site/grants.json.
One record per line. Adds deadline, amounts, eligibility groups and fit guesses for our 3 orgs."""
import json, re, sys, html, datetime as dt
src = sys.argv[1] if len(sys.argv) > 1 else 'grants_raw.json'
out = sys.argv[2] if len(sys.argv) > 2 else 'site/grants.json'
d = json.load(open(src))
today = dt.date.today()

def num(v):
    v = (v or '').replace(',', '').replace('$', '').strip()
    try:
        n = float(v); return int(n) if n >= 100 else None
    except ValueError: return None

def mdY(s):
    try: return dt.datetime.strptime(s, '%m/%d/%Y').date()
    except Exception: return None

def est(s):
    m = re.match(r'(\d{4})-(\d{2})-(\d{2})', s or '')
    return dt.date(*map(int, m.groups())) if m else None

FIT = {
 'grbh': dict(elig={'12','99','13'}, cats={'FN':3,'ISS':3,'CD':2,'HO':2,'HL':1,'ED':1,'DPR':1},
   kw=r'food|hunger|nutrition|meal|homeless|poverty|low-income|community|feeding|pantry|senior|families|faith'),
 'sntd': dict(elig={'12','99','13'}, cats={'HL':1,'ED':2,'ISS':1,'LJL':2},
   kw=r'substance|drug|opioid|prevention|youth|teen|adolescen|mentor|alcohol|tobacco|vap|after.school|juvenile|students'),
 'dv': dict(elig={'22','23','99'}, cats={'ST':2,'BC':3,'ELT':1,'CD':1},
   kw=r'small business|sbir|sttr|digital|technolog|innovation|commerciali|entrepreneur|software|artificial intelligence|online|startup'),
}

def fit(org, at, fc, text, research):
    f = FIT[org]
    if not (set(at) & f['elig']): return 0
    s = 1 + sum(f['cats'].get(c, 0) for c in fc)
    s += min(4, len(set(m.lower() for m in re.findall(f['kw'], text, re.I))))
    if org != 'dv' and research: s = min(s, 2)  # NIH-style research: poor fit for small community nonprofits
    return s

recs = []
for r in d['rows']:
    (oid, number, title, acode, agency, status, opend, closed, fl, ce, ef, na, cs,
     at, fc, fi, ed, ds, rdd, erd, cfda) = r
    at, fc = at.split(), fc.split()
    title, ds, ed, agency = (html.unescape(x or '') for x in (title, ds, ed, agency))
    close = mdY(closed); e = est(erd)
    if status == 'posted':
        dl, kind = (close, 'close') if close else (None, 'rolling')
    else:
        dl, kind = (e, 'est') if e else (None, 'tbd')
        if dl and dl < today: kind = 'stale'
    if kind == 'close' and dl < today: continue  # already closed
    text = f'{title} {ds}'
    research = bool(acode.startswith('HHS-NIH') or re.search(r'\b(R|U|K|F|T|P|UG|UH|RM)\d{2}\b|\bresearch\b|clinical trial', title, re.I))
    recs.append(dict(id=oid, n=number, t=title, ac=acode, a=agency, s=status,
        dl=dl.isoformat() if dl else '', k=kind, op=opend,
        lo=num(fl), hi=num(ce), tot=num(ef), na=num(na), cs=cs,
        at=at, fc=fc, fi=fi.split(), ed=ed, ds=ds, cf=cfda,
        fit={o: fit(o, at, fc, text, research) for o in FIT}, rs=1 if research else 0))
recs.sort(key=lambda x: (x['dl'] == '', x['dl']))
with open(out, 'w') as f:
    f.write('[\n' + ',\n'.join(json.dumps(x, separators=(',', ':')) for x in recs) + '\n]\n')
meta = dict(AT=d['AT'], FC=d['FC'], pulled=d.get('pulled', today.isoformat()), count=len(recs))
json.dump(meta, open(out.replace('grants.json', 'meta.json'), 'w'))
print(len(recs), 'records ->', out)
