"""Refresh the grant directory from Grants.gov (free public API, no key).
Run on any computer or server with internet:  python3 refresh_grants.py && python3 build_data.py
Writes grants_raw.json. Takes about 3-5 minutes for ~1,400 grants."""
import json, re, html, datetime as dt, urllib.request
from concurrent.futures import ThreadPoolExecutor
API = 'https://api.grants.gov/v1/api/'

def post(path, body):
    req = urllib.request.Request(API + path, json.dumps(body).encode(), {'Content-Type': 'application/json'})
    for t in range(3):
        try:
            with urllib.request.urlopen(req, timeout=60) as r: return json.load(r)
        except Exception:
            if t == 2: raise

def strip(s):
    return re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', ' ', s or ''))).strip()

hits, start, total = [], 0, 1
while start < total:
    j = post('search2', {'rows': 500, 'startRecordNum': start, 'oppStatuses': 'posted|forecasted'})
    total = j['data']['hitCount']; hits += j['data']['oppHits']; start += 500
print('found', len(hits))
AT, FC = {}, {}

def detail(h):
    d = post('fetchOpportunity', {'opportunityId': int(h['id'])})['data']
    s = d.get('synopsis') or d.get('forecast') or {}
    for a in s.get('applicantTypes') or []: AT[a['id']] = a['description']
    for a in s.get('fundingActivityCategories') or []: FC[a['id']] = a['description']
    ids = lambda k: ' '.join(a['id'] for a in s.get(k) or [])
    return [h['id'], h['number'], h['title'], h['agencyCode'], h['agency'], h['oppStatus'], h['openDate'], h['closeDate'],
            s.get('awardFloor') or '', s.get('awardCeiling') or '', s.get('estimatedFunding') or '', s.get('numberOfAwards') or '',
            1 if s.get('costSharing') else 0, ids('applicantTypes'), ids('fundingActivityCategories'), ids('fundingInstruments'),
            strip(s.get('applicantEligibilityDesc'))[:250], strip(s.get('synopsisDesc') or s.get('forecastDesc'))[:300],
            strip(s.get('responseDateDesc') or s.get('estApplicationResponseDateDesc'))[:160],
            s.get('estApplicationResponseDateStr') or '', ' '.join(h.get('cfdaList') or [])]

with ThreadPoolExecutor(8) as ex: rows = list(ex.map(detail, hits))
json.dump({'AT': AT, 'FC': FC, 'rows': rows, 'pulled': dt.date.today().isoformat()}, open('grants_raw.json', 'w'))
print('saved', len(rows), 'to grants_raw.json')
