/* 3G's Command Center: COMMAND VIEW (TTMKT).
   Candles, volume, the 20 and 200 SMA, and the consolidation box drawn on the chart so you
   can SEE it coil and SEE it break. Everything is drawn here on a canvas - no chart library,
   nothing loaded from anybody else's server, nothing to renew.
   It shows what price did. It does not tell anybody what to buy. Backend: ../api/market.php */
(function(){
var TABS = {cmdview:'Command View'};
var S = {sym:'GC=F', tf:'15m', d:null, scan:null, view:'board', msg:'', err:'', busy:false,
         range:(window.innerWidth<560?120:250), show:{sma20:true, sma200:true, bb:false, rsi:false, macd:false, vol:true},
         hover:null, set:null, watchText:'', uni:null, fav:null, confirm:null, pricecheck:null, backtest:null, stopcalc:null, timer:0, lastAt:0, scanTf:'',
         marks:[], tool:'', mcol:'#C9A24E', drag:null, snap:true};
var MCOLS = [['#15803D','Green'], ['#B91C1C','Red'], ['#C9A24E','Gold'], ['#2F6F8F','Blue']];
var TOOLS = [['box','\u25AD Zone'], ['line','\u2571 Line'], ['lvl','\u2500 Level'], ['erase','\u232B Erase']];
var TOOLHINT = {
  box:   'Press and drag on the chart to box a zone. It snaps to the candle highs and lows.',
  line:  'Press at one point and drag to another to draw the line.',
  lvl:   'Tap a price on the chart to lay a flat line across it.',
  erase: 'Tap any mark to rub it out.'
};
var TF = [['1m','1 min'],['2m','2 min'],['5m','5 min'],['15m','15 min'],['30m','30 min'],['1h','1 hour'],['1d','Daily']];
function $(i){ return document.getElementById(i); }
function e(s){ return String(s==null?'':s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
function K(){ try { return sessionStorage.getItem('ttDesk') || ''; } catch(x){ return ''; } }
function get(p){ return fetch('../api/market.php'+p, {headers:{'X-TT-Key':K()}, cache:'no-store'}).then(function(r){ return r.json(); }); }
function post(b){ return fetch('../api/market.php', {method:'POST', headers:{'Content-Type':'application/json','X-TT-Key':K()}, body:JSON.stringify(b)}).then(function(r){ return r.json(); }); }
function dpOf(){ return (S.d && S.d.dp != null) ? S.d.dp : 2; }
function n2(x, d){ if (x==null||isNaN(x)) return '–'; return (+x).toFixed(d==null?dpOf():d); }
function ago(sec){ if(sec<60) return sec+'s ago'; if(sec<3600) return Math.round(sec/60)+' min ago'; return Math.round(sec/3600)+'h ago'; }
function css(v, f){ try { return (getComputedStyle(document.documentElement).getPropertyValue(v)||'').trim() || f; } catch(x){ return f; } }

var STATE_TXT = {
  FIRING:   ['🔥 BREAKING OUT', 'It was coiled, and it has just broken the range.'],
  COILED:   ['🎯 COILED',       'Tight range, volatility falling. This is the wind-up.'],
  EXTENDED: ['⏩ ALREADY MOVED',      'It broke out a few days ago. The easy entry has gone.'],
  TRENDING: ['↗ TRENDING',           'Moving with purpose, but not out of a consolidation.'],
  CHOPPY:   ['〰 CHOPPY',             'No tight range and no clean break. Nothing to do here.'],
  SNAPBACK: ['↩ HEADING BACK TO THE 20', 'It ran a long way from the 20 and the last bars are closing back toward it. The 20 is where it is headed.'],
  STRETCHED:['➤ STRETCHED FROM THE 20',  'A long way from the 20 and it has not turned yet. This is the one to watch for the move home.'],
  FAILED:   ['⚠ BREAK FAILED',           'It broke the range and fell straight back inside. The break did not hold.']
};
var KIND = {avoid:['⛔','neg'], go:['✓','pos'], watch:['◉',''], caution:['⚠',''], context:['·','mute']};
/* Red means price broke DOWN, not 'a breakout happened'. A break upward is green. */
function stateCls(s, dir){
  if (s==='FIRING')   return dir==='down' ? 'neg' : 'pos';
  if (s==='FAILED')   return 'neg';
  if (s==='SNAPBACK') return 'pos';
  return '';
}
var UPC = '#15803D', DNC = '#B91C1C';

/* ---------------- where things sit on the canvas ----------------
   drawChart fills GEO on every paint. Everything his pointer does reads it, so a mark is
   stored in CLOCK TIME and PRICE and never in pixels: draw it on the 15 minute and it sits
   in the same place on the 2 minute, after a resize, and after a reload. */
var GEO = null;
function geoStep(){ var b=GEO.bars, n=b.length; if(n<2) return 60;
  return Math.max(1, Math.round((b[n-1].t-b[0].t)/(n-1))); }
function fiToX(fi){ return GEO.padL + (fi-GEO.i0)*GEO.cw + GEO.cw/2; }
function xToFi(px){ return (px-GEO.padL-GEO.cw/2)/GEO.cw + GEO.i0; }
function fiToT(fi){
  var b=GEO.bars, n=b.length, st=geoStep();
  if (fi<=0)   return b[0].t + Math.round(fi*st);
  if (fi>=n-1) return b[n-1].t + Math.round((fi-(n-1))*st);
  var a=Math.floor(fi), f=fi-a;
  return Math.round(b[a].t + (b[a+1].t-b[a].t)*f);
}
function tToFi(t){
  var b=GEO.bars, n=b.length, st=geoStep();
  if (n<2) return 0;
  if (t<=b[0].t)   return (t-b[0].t)/st;
  if (t>=b[n-1].t) return (n-1) + (t-b[n-1].t)/st;
  var lo=0, hi=n-1;
  while (hi-lo>1){ var m=(lo+hi)>>1; if (b[m].t<=t) lo=m; else hi=m; }
  var span=b[hi].t-b[lo].t;
  return lo + (span ? (t-b[lo].t)/span : 0);
}
function tToX(t){ return fiToX(tToFi(t)); }
function xToT(px){ return fiToT(xToFi(px)); }
function pToY(pr){ return GEO.padT + (GEO.hi-pr)/(GEO.hi-GEO.lo) * (GEO.H-GEO.padT-GEO.padB); }
function yToP(py){ return GEO.hi - (py-GEO.padT)/(GEO.H-GEO.padT-GEO.padB) * (GEO.hi-GEO.lo); }

/* How far his tap was from a mark, in pixels. null when the mark is off this chart. */
function markDist(m, px, py){
  if (!GEO) return null;
  if (m.k==='lvl') return Math.abs(py - pToY(m.p1));
  var ax=tToX(m.t1), ay=pToY(m.p1), bx=tToX(m.t2), by=pToY(m.p2);
  if (m.k==='box'){
    var x0=Math.min(ax,bx), x1=Math.max(ax,bx), y0=Math.min(ay,by), y1=Math.max(ay,by);
    var dx=Math.max(x0-px, 0, px-x1), dy=Math.max(y0-py, 0, py-y1);
    return Math.sqrt(dx*dx + dy*dy);          // 0 anywhere inside the zone
  }
  var vx=bx-ax, vy=by-ay, L=vx*vx+vy*vy;
  var u = L ? Math.max(0, Math.min(1, ((px-ax)*vx + (py-ay)*vy)/L)) : 0;
  var qx=ax+u*vx, qy=ay+u*vy;
  return Math.sqrt((px-qx)*(px-qx) + (py-qy)*(py-qy));
}
function markHit(px, py){
  var best=-1, bd=16;
  (S.marks||[]).forEach(function(m,i){
    var d=markDist(m,px,py);
    if (d!=null && d<bd){ bd=d; best=i; }
  });
  return best;
}
function saveMarks(){
  var sym=S.sym, list=(S.marks||[]).slice(0,120);
  post({a:'marks', s:sym, marks:list}).then(function(r){
    if (r && r.marks && sym===S.sym) S.marks=r.marks;
    var el=$('mkSaved');
    if (el){ el.textContent='Saved'; setTimeout(function(){ var q=$('mkSaved'); if(q) q.textContent=''; }, 1500); }
  });
}
function bullChip(txt, dir){
  var bg = dir>0 ? UPC : (dir<0 ? DNC : 'transparent');
  var fg = dir===0 ? 'var(--mute)' : '#fff';
  var bd = dir===0 ? 'var(--line)' : bg;
  return '<span style="background:'+bg+';color:'+fg+';border:1px solid '+bd+
         ';border-radius:8px;padding:3px 9px;font-weight:800;display:inline-block;white-space:nowrap">'+txt+'</span>';
}
function trendDir(d){ return d==='up'||d==='up-pullback' ? 1 : (d==='down'||d==='down-rally' ? -1 : 0); }
var TREND = {
  'up':          ['↑ BULLISH · UPTREND',             'pos'],
  'up-pullback': ['↗ BULLISH · pulled back',          'pos'],
  'flat':        ['→ NO CLEAR TREND',                 ''],
  'down-rally':  ['↘ BEARISH · rallied',             'neg'],
  'down':        ['↓ BEARISH · DOWNTREND',           'neg']
};
/* The slower chart behind the one he is looking at, and which way the evidence in the range
   points. It is a lean, never a forecast, and the card says so. */
function leanCard(sq){
  var H = sq && sq.htf, L = sq && sq.lean;
  if (!H && !L) return '';
  var h = '<div class="card">';
  if (H){
    var t = TREND[H.dir] || [H.dir,''];
    h += '<div class="row" style="align-items:center"><div><b>The bigger picture</b>'+
         '<div class="mute" style="font-size:.86rem">What the <b>'+e(H.name)+'</b> chart is doing behind your '+e(H.under||'')+' bars</div></div>'+
         '<div style="text-align:right">'+bullChip(t[0], trendDir(H.dir))+
         '<div class="mute" style="font-size:.8rem;margin-top:4px">'+
         (H.above20?'above':'below')+' its 20'+(H.above200===null?'':(H.above200?', above':', below')+' its 200')+'</div></div></div>';
  }
  if (L){
    var dirTxt = L.dir==='up' ? 'LEANS UP' : (L.dir==='down' ? 'LEANS DOWN' : 'NO CLEAR LEAN');
    var cls = L.dir==='up' ? 'pos' : (L.dir==='down' ? 'neg' : '');
    h += (H?'<hr style="border:0;border-top:1px solid var(--line);margin:12px 0">':'')+
      '<div class="row" style="align-items:center"><div><b>Which way is it likely to break?</b></div>'+
      '<div>'+bullChip(dirTxt+' · '+(L.lean>0?'+':'')+L.lean, L.dir==='up'?1:(L.dir==='down'?-1:0))+'</div></div>'+
      '<table style="margin-top:6px">'+(L.parts||[]).map(function(p){
        var pc = p.lean>8?'pos':(p.lean<-8?'neg':'mute');
        return '<tr><td>'+e(p.what)+'<div class="mute" style="font-size:.8rem">'+e(p.reading)+'</div></td>'+
               '<td class="r"><b class="'+pc+'">'+(p.lean>0?'+':'')+p.lean+'</b><div class="mute" style="font-size:.74rem">weight '+p.weight+'</div></td></tr>';
      }).join('')+'</table>'+
      '<p class="mute" style="margin:8px 0 0;font-size:.86rem"><b>A range can break either way, and plenty break against every one of these.</b> '+
      'This is what the evidence already in the chart points at — it is not a forecast, and it does not know what the news will say.</p>';
  }
  return h+'</div>';
}

/* He validates on the 15, the 30 and the hour before trading down on the 5 or the 15.
   This shows that check, each timeframe on its own line, with a plain verdict. */
function confirmCard(){
  var C = S.confirm;
  if (!C) return '<div class="card" id="mkConfirm"><b>Checked on the 15, the 30 and the hour</b>'+
    '<p class="mute" style="margin:6px 0 0">Reading those three\u2026</p></div>';
  if (!C.rows) return '';
  var v = C.verdict==='up' ? 1 : (C.verdict==='down' ? -1 : 0);
  var head = C.verdict==='up' ? '\u2191 ALL POINTING UP' : (C.verdict==='down' ? '\u2193 ALL POINTING DOWN' : '\u2194 THEY DISAGREE');
  return '<div class="card">'+
    '<div class="row" style="align-items:center"><div><b>Checked on the 15, the 30 and the hour</b>'+
    '<div class="mute" style="font-size:.86rem">Validate up here, then trade down on the 5 or the 15</div></div>'+
    '<div>'+bullChip(head, v)+'</div></div>'+
    '<table style="margin-top:6px">'+C.rows.map(function(r){
      if (!r.ok) return '<tr><td>'+e(r.label)+'</td><td class="r mute">not enough history</td></tr>';
      var t = TREND[r.dir] || [r.dir,''];
      var ld = r.leanDir==='up'?1:(r.leanDir==='down'?-1:0);
      return '<tr><td><b>'+e(r.label)+'</b></td>'+
        '<td><span style="font-size:.78rem">'+bullChip(e(t[0]), trendDir(r.dir))+'</span></td>'+
        '<td class="r"><span style="font-size:.78rem">'+bullChip((ld===0?'flat':(ld>0?'\u2191 up ':'\u2193 down ')+Math.abs(r.lean)), ld)+'</span></td></tr>';
    }).join('')+'</table>'+
    '<p class="mute" style="margin:8px 0 0;font-size:.86rem">'+e(C.say)+'</p></div>';
}
/* Where the stop can actually go once the spread is paid for, and the win rate it forces. */
function stopCalcCard(){
  var V = S.stopcalc; if (!V) return '';
  var vcls = (V.verdict==='no'||V.verdict==='toobig') ? -1 : (V.verdict==='ok' ? 1 : 0);
  var vtxt = V.verdict==='no' ? 'THIS STOP LOSES MONEY' :
             (V.verdict==='toobig' ? 'TOO BIG FOR YOUR ACCOUNT' :
             (V.verdict==='ok' ? 'THIS STOP CAN WORK' :
             (V.verdict==='tight' ? 'ONLY JUST WORKS' : 'NOT MEASURED YET')));
  return '<div class="card'+(V.verdict==='no'?' alert red':'')+'">'+
    '<div class="row" style="align-items:center"><div><b>Where your stop can actually go</b>'+
    '<div class="mute" style="font-size:.86rem">The nearest it can sit and still be a real trade once the spread is paid</div></div>'+
    '<div>'+bullChip(vtxt, vcls)+'</div></div>'+
    '<table style="margin-top:8px">'+
    '<tr><td>Your spread'+(V.spreadIsGuess?' <b class="neg">(my estimate \u2014 replace it in Settings)</b>':'')+'</td>'+
      '<td class="r"><b>'+n2(V.spread)+'</b></td></tr>'+
    '<tr><td>A tick beyond this bar\u2019s '+(V.side==='long'?'low':'high')+'</td>'+
      '<td class="r mute">'+n2(V.byBar)+' away'+
      (V.distInAtr>1.5?'<div class="neg" style="font-size:.78rem">that bar was '+V.distInAtr+'\u00d7 a normal range \u2014 so this is a wide stop, not a tight one</div>':'')+'</td></tr>'+
    '<tr><td>Clearing the spread needs</td><td class="r mute">'+n2(V.bySpread)+' away ('+V.multipleUsed+'\u00d7 the spread)</td></tr>'+
    '<tr><td><b>Put the stop here</b><div class="mute" style="font-size:.8rem">whichever of those two is further out</div></td>'+
      '<td class="r"><b class="pos" style="font-size:1.1rem">'+n2(V.stop)+'</b><div class="mute" style="font-size:.8rem">'+n2(V.distance)+' away \u00b7 size <b>'+(V.size==null?'\u2013':V.size)+'</b>'+
        (V.tooBig?' <span class="neg">\u2014 you cannot take this one</span>':'')+'</div></td></tr>'+
    '<tr><td>The spread costs you</td><td class="r"><b>'+(V.costR==null?'\u2013':V.costR+'R')+'</b><div class="mute" style="font-size:.8rem">of every trade, win or lose</div></td></tr>'+
    '<tr><td><b>Win rate this stop forces you to beat</b><div class="mute" style="font-size:.8rem">at your '+V.rr+'R target</div></td>'+
      '<td class="r"><b class="'+(vcls<0?'neg':'pos')+'" style="font-size:1.1rem">'+(V.needWinPct==null?'\u2013':V.needWinPct+'%')+'</b></td></tr>'+
    '<tr><td>What you actually did on this market</td>'+
      '<td class="r"><b class="'+(vcls<0?'neg':'pos')+'">'+(V.measuredWinPct==null?'not measured':V.measuredWinPct+'%')+'</b></td></tr>'+
    '</table>'+
    '<p class="mute" style="margin:8px 0 0;font-size:.86rem">'+e(V.say)+'</p>'+
    '<p class="mute" style="margin:6px 0 0;font-size:.82rem">With a '+V.rr+'R target and no costs at all you would need 33%. '+
    'Every penny of spread pushes that number up. That is the whole arithmetic of why tight stops on wide spreads do not work.</p></div>';
}

/* Did any of this ever work? The scorecard, reported straight - including when it says no. */
function backtestCard(){
  var B = S.backtest;
  if (B === null) return '<div class="card"><b>Has this ever worked?</b><p class="mute" style="margin:6px 0 0">Walking back through the history\u2026</p></div>';
  if (!B || !B.rows) return '';
  return '<div class="card"><b>Has this ever worked on '+e(S.d&&S.d.name||S.sym)+'?</b>'+
    '<div class="mute" style="font-size:.86rem">Every signal this tool would have shown on the '+e(B.tfLabel||'')+' chart, '+
    'traded your way: in at the signal, out at the invalidation, target at '+B.rr+' times the risk, '+
    'give up after '+B.hold+' bars.</div>'+
    '<table style="margin-top:8px"><tr><th>Setup</th><th>Stop used</th><th class="r">Settled</th><th class="r">Won</th><th class="r">Lost</th><th class="r">Win rate</th><th class="r">Average R</th></tr>'+
    B.rows.map(function(r, idx){
      var t = (B.tight && B.tight[idx]) ? B.tight[idx] : null;
      function line(r2, label, lead){
        var cls = r2.avgR == null ? 'mute' : (r2.avgR > 0 ? 'pos' : 'neg');
        return '<tr><td>'+(lead?'<b>'+e(r2.name)+'</b>':'')+'</td>'+
          '<td class="mute" style="font-size:.86rem">'+label+'</td>'+
          '<td class="r">'+r2.settled+'</td><td class="r pos">'+r2.win+'</td><td class="r neg">'+r2.loss+'</td>'+
          '<td class="r"><b class="'+cls+'">'+(r2.winPct==null?'\u2013':r2.winPct+'%')+'</b></td>'+
          '<td class="r"><b class="'+cls+'">'+(r2.avgR==null?'\u2013':(r2.avgR>0?'+':'')+r2.avgR+'R')+'</b></td></tr>'+
          (r2.enough?'':'<tr><td></td><td colspan="6" class="mute" style="font-size:.78rem;padding-top:0">\u26A0 only '+r2.settled+' settled \u2014 too few to mean anything</td></tr>');
      }
      return (t ? line(t, '<b>yours</b> \u2014 '+(B.ticks||1)+' tick beyond the bar', true) : '') +
             line(r, 'the other side of the range', !t);
    }).join('')+'</table>'+
    '<p class="mute" style="margin:8px 0 0;font-size:.86rem"><b>Read this honestly.</b> No spread, no slippage, no commission, and it assumes you were awake for every one. '+
    'Where a bar hit both the stop and the target it is counted as a loss, on purpose. And it is testing the rules on the same history they were written from, which flatters them. '+
    '<b>A positive average R here is a reason to keep watching, not a reason to size up.</b></p></div>';
}

/* Where the price came from and whether anything disagrees with it. One feed means no second
   opinion by default, so this gets one wherever a second instrument tracks the same thing. */
function priceCheckCard(){
  var V = S.pricecheck; if (!V || !V.checks) return '';
  var bad = V.checks.filter(function(c){ return c.ok === false; }).length;
  return '<div class="card'+(bad?' alert red':'')+'">'+
    '<div class="row" style="align-items:center"><div><b>Where this price came from</b>'+
    '<div class="mute" style="font-size:.86rem">Feed: '+e(V.feed||'')+' \u00b7 one source, so it is checked against whatever else tracks the same thing</div></div>'+
    '<div>'+bullChip(bad? (bad+' PROBLEM'+(bad>1?'S':'')) : 'CHECKS PASS', bad?-1:1)+'</div></div>'+
    '<table style="margin-top:6px">'+V.checks.map(function(c){
      var ic = c.ok===false ? '\u26D4' : (c.ok===null ? '\u00b7' : '\u2713');
      var cl = c.ok===false ? 'neg' : (c.ok===null ? 'mute' : 'pos');
      return '<tr><td style="width:24px" class="'+cl+'">'+ic+'</td><td><b>'+e(c.what)+'</b>'+
             '<div class="mute" style="font-size:.86rem">'+e(c.say)+'</div></td></tr>';
    }).join('')+'</table></div>';
}

/* fetched after the chart is already on screen, so a slow feed never delays the picture */
function loadConfirm(sym){
  S.confirm = null; S.pricecheck = null; S.backtest = null;
  get('?a=backtest&s='+encodeURIComponent(sym)+'&tf='+S.tf+'&ticks='+((S.set&&S.set.stopTicks)||1)).then(function(d){
    if (sym !== S.sym) return;
    S.stopcalc = (d && d.stopcalc) ? d.stopcalc : null;
    S.backtest = (d && d.backtest)
      ? Object.assign({}, d.backtest, {tfLabel:d.tfLabel, ticks:(S.set&&S.set.stopTicks)||1,
          tight:(d.backtestTight&&d.backtestTight.rows)?d.backtestTight.rows:null})
      : {rows:null};
    var bel = $('mkBack');
    if (bel && S.view==='chart') bel.innerHTML = stopCalcCard() + backtestCard();
  });
  get('?a=confirm&s='+encodeURIComponent(sym)+'&tf='+S.tf).then(function(d){
    if (sym !== S.sym) return;
    S.pricecheck = (d && d.pricecheck) ? d.pricecheck : null;
    S.confirm = (d && d.confirm) ? d.confirm : {rows:null};
    var el = $('mkConfirm');
    if (el && S.view==='chart') el.innerHTML = confirmCard()+priceCheckCard();
    else if (S.view==='chart') draw();
  });
}

/* The setups, trap first. Each says what it is, where the level is, and where it is wrong. */
function setupCards(sq){
  var list = (sq && sq.setups) || [];
  if (!list.length) return '';
  return '<div class="card"><b>What this chart is showing you</b>'+
    '<p class="mute" style="margin:4px 0 10px">Your two trades first: a break out of a consolidation, and the move back to the 20 after price has run from it. Nothing here is a recommendation.</p>'+
    '<table>'+list.map(function(x){
      var k = KIND[x.kind] || ['·',''];
      return '<tr><td style="width:26px;font-size:1.1rem">'+k[0]+'</td>'+
        '<td><b class="'+k[1]+'">'+e(x.name)+'</b><div class="mute" style="font-size:.86rem">'+e(x.what)+'</div></td>'+
        '<td class="r mute" style="white-space:nowrap;font-size:.86rem">'+
          (x.level!=null?'level <b>'+n2(x.level)+'</b><br>':'')+
          (x.invalid!=null?'wrong at <b>'+n2(x.invalid)+'</b>':'')+'</td></tr>';
    }).join('')+'</table></div>';
}

/* ---------------- the chart ---------------- */
function drawChart(){
  var cv = $('mkCanvas'); if (!cv || !S.d) return;
  var bars = S.d.bars || [], ind = S.d.ind || {}, sq = S.d.squeeze || null;
  if (!bars.length) return;
  var dpr = Math.min(window.devicePixelRatio||1, 2);
  var W = cv.clientWidth, H = cv.clientHeight;
  cv.width = Math.round(W*dpr); cv.height = Math.round(H*dpr);
  var x = cv.getContext('2d'); x.setTransform(dpr,0,0,dpr,0,0);
  x.clearRect(0,0,W,H);

  var ink = css('--ink','#1B1714'), line = css('--line','#E7DDCF'),
      mute = css('--mute','#6B6158'), gold = css('--gold','#C9A24E'),
      card = css('--card','#ffffff');
  var UP = '#15803D', DN = '#B91C1C';

  var N = Math.min(S.range, bars.length);
  var i0 = bars.length - N;
  var padL = 8, padR = 62, padT = 10;
  var hasVol = !!(S.d.squeeze && S.d.squeeze.hasVolume);
  var volH = (S.show.vol && hasVol) ? Math.round(H*0.16) : 0;
  var padB = 22 + volH;
  var cw = (W - padL - padR) / N;              // one candle slot
  var bodyW = Math.max(1, Math.min(14, cw*0.7));

  var hi = -Infinity, lo = Infinity;
  for (var i=i0;i<bars.length;i++){ hi=Math.max(hi,bars[i].h); lo=Math.min(lo,bars[i].l); }
  [['sma20',S.show.sma20],['sma200',S.show.sma200],['bbUpper',S.show.bb],['bbLower',S.show.bb]].forEach(function(p){
    if(!p[1]||!ind[p[0]]) return;
    for (var i=i0;i<bars.length;i++){ var v=ind[p[0]][i]; if(v!=null){ hi=Math.max(hi,v); lo=Math.min(lo,v); } }
  });
  if (sq){ hi=Math.max(hi,sq.boxHigh); lo=Math.min(lo,sq.boxLow); }
  var pad = (hi-lo)*0.06 || 1; hi+=pad; lo-=pad;
  var Y = function(p){ return padT + (hi-p)/(hi-lo) * (H-padT-padB); };
  var X = function(i){ return padL + (i-i0)*cw + cw/2; };
  GEO = {W:W, H:H, padL:padL, padR:padR, padT:padT, padB:padB, cw:cw, i0:i0, hi:hi, lo:lo, bars:bars};

  // grid + price axis
  x.strokeStyle = line; x.fillStyle = mute; x.font = '11px system-ui'; x.lineWidth = 1;
  for (var g=0; g<=4; g++){
    var py = padT + g*(H-padT-padB)/4;
    x.globalAlpha=.55; x.beginPath(); x.moveTo(padL,py); x.lineTo(W-padR,py); x.stroke(); x.globalAlpha=1;
    x.fillText(n2(hi-(hi-lo)*g/4), W-padR+6, py+4);
  }

  // the consolidation box - the whole point of this screen
  if (sq && sq.boxHigh && sq.boxLow){
    var bx0 = X(Math.max(i0, bars.length-1-20)) - cw/2, bx1 = W-padR;
    x.fillStyle = gold; x.globalAlpha = .13;
    x.fillRect(bx0, Y(sq.boxHigh), bx1-bx0, Y(sq.boxLow)-Y(sq.boxHigh));
    x.globalAlpha = 1; x.strokeStyle = gold; x.setLineDash([5,4]); x.lineWidth = 1.5;
    x.beginPath(); x.moveTo(bx0,Y(sq.boxHigh)); x.lineTo(bx1,Y(sq.boxHigh));
    x.moveTo(bx0,Y(sq.boxLow));  x.lineTo(bx1,Y(sq.boxLow)); x.stroke(); x.setLineDash([]);
    /* Each label sits on its own little plate so it is never lost in the candles, it is
       pulled back inside the plot if it would run off the edge, and the two are pushed
       further apart when the range is too thin to hold them both. */
    var thin = (Y(sq.boxLow) - Y(sq.boxHigh)) < 30;
    var lean0 = (sq.lean && sq.lean.dir) || 'none';
    chip('break up above ' + n2(sq.boxHigh), bx0+6, Y(sq.boxHigh) - (thin?9:5),
         (lean0==='down') ? mute : UP);
    chip('break down below ' + n2(sq.boxLow), bx0+6, Y(sq.boxLow) + (thin?20:14),
         (lean0==='up') ? mute : DN);
  }
  function chip(txt, cx, cy, colour){
    x.font = 'bold 11px system-ui';
    var w = x.measureText(txt).width + 10;
    if (cx + w > W-padR-2) cx = W-padR-2-w;
    if (cx < padL+2) cx = padL+2;
    x.fillStyle = card; x.globalAlpha = .88; x.fillRect(cx-5, cy-11, w, 15);
    x.globalAlpha = 1; x.fillStyle = colour; x.fillText(txt, cx, cy);
  }

  // volume
  if (S.show.vol && hasVol){
    var vmax = 0; for (var i=i0;i<bars.length;i++) vmax = Math.max(vmax, bars[i].v);
    var vTop = H-22-volH;
    for (var i=i0;i<bars.length;i++){
      var b=bars[i], vh = vmax? (b.v/vmax)*volH : 0;
      x.fillStyle = b.c>=b.o ? UP : DN; x.globalAlpha=.30;
      x.fillRect(X(i)-bodyW/2, vTop+volH-vh, bodyW, vh);
    }
    x.globalAlpha=1;
  }

  // candles
  for (var i=i0;i<bars.length;i++){
    var b=bars[i], up = b.c>=b.o, col = up?UP:DN;
    x.strokeStyle=col; x.fillStyle=col; x.lineWidth=1;
    x.beginPath(); x.moveTo(X(i), Y(b.h)); x.lineTo(X(i), Y(b.l)); x.stroke();
    var yo=Y(b.o), yc=Y(b.c), top=Math.min(yo,yc), hgt=Math.max(1,Math.abs(yc-yo));
    x.fillRect(X(i)-bodyW/2, top, bodyW, hgt);
  }

  // the two moving averages he asked for, plus anything else switched on
  function drawLine(arr, colour, width){
    if (!arr) return;
    x.strokeStyle=colour; x.lineWidth=width||1.8; x.beginPath(); var started=false;
    for (var i=i0;i<bars.length;i++){
      var v=arr[i]; if(v==null){ started=false; continue; }
      if(!started){ x.moveTo(X(i),Y(v)); started=true; } else x.lineTo(X(i),Y(v));
    }
    x.stroke();
  }
  if (S.show.bb){ drawLine(ind.bbUpper,'#8aa0b8',1); drawLine(ind.bbLower,'#8aa0b8',1); }
  if (S.show.sma20)  drawLine(ind.sma20, gold, 2);
  if (S.show.sma200) drawLine(ind.sma200, '#2F6F8F', 2);

  /* An arrow at every past breakout, so the ones to the left can be judged by eye: solid
     where the break held, hollow where it snapped straight back inside. */
  function arrow(i, up2, solid, size){
    if (i < i0 || i >= bars.length) return;
    var s2 = size || 7;
    var py2 = up2 ? Y(bars[i].l) + 4 + s2*2 : Y(bars[i].h) - 4 - s2*2;
    x.beginPath();
    if (up2){ x.moveTo(X(i), py2 - s2*1.6); x.lineTo(X(i)-s2, py2); x.lineTo(X(i)+s2, py2); }
    else    { x.moveTo(X(i), py2 + s2*1.6); x.lineTo(X(i)-s2, py2); x.lineTo(X(i)+s2, py2); }
    x.closePath();
    if (solid){ x.fillStyle = up2?UP:DN; x.fill(); }
    else { x.strokeStyle = up2?UP:DN; x.lineWidth = 1.6; x.stroke(); }
  }
  (S.d.breakouts||[]).forEach(function(b){ arrow(b.i, b.dir==='up', !b.failed, 7); });
  if (sq && sq.state==='FIRING' && sq.firedAgo!=null) arrow(bars.length-1-sq.firedAgo, sq.dir==='up', true, 9);

  /* And where the NEXT one would be: an arrow sitting on each edge of the range, the side the
     evidence leans toward drawn bold and the other left faint. */
  if (sq && sq.boxHigh && sq.boxLow){
    var lean = (sq.lean && sq.lean.dir) || 'none';
    [[sq.boxHigh, true], [sq.boxLow, false]].forEach(function(p){
      var lv = p[0], isUp = p[1];
      var hot = (lean==='none') || (isUp ? lean==='up' : lean==='down');
      var yy = Y(lv), xx = W-padR-2;
      x.globalAlpha = hot ? 1 : .35;
      x.fillStyle = isUp?UP:DN; x.beginPath();
      if (isUp){ x.moveTo(xx, yy-13); x.lineTo(xx-8, yy-2); x.lineTo(xx+8, yy-2); }
      else     { x.moveTo(xx, yy+13); x.lineTo(xx-8, yy+2); x.lineTo(xx+8, yy+2); }
      x.closePath(); x.fill();
      x.globalAlpha = 1;
    });
  }

  /* ------- his own marks: zones, trendlines and flat levels -------
     Drawn last of the chart furniture so they sit on top of the candles, and clipped to the
     plot so nothing bleeds over the price axis. */
  var allMarks = (S.marks||[]).concat(S.drag ? [S.drag] : []);
  if (allMarks.length){
    x.save();
    x.beginPath();
    x.rect(padL, padT, Math.max(1, W-padR-padL), Math.max(1, H-padB-padT));
    x.clip();
    allMarks.forEach(function(m){
      var col = m.c || gold;
      x.strokeStyle=col; x.fillStyle=col; x.setLineDash([]);
      if (m.k==='lvl'){
        x.lineWidth=2; x.beginPath(); x.moveTo(padL, Y(m.p1)); x.lineTo(W-padR, Y(m.p1)); x.stroke();
      } else if (m.k==='box'){
        var ax=tToX(m.t1), bx2=tToX(m.t2), ay=Y(m.p1), by=Y(m.p2);
        var rx=Math.min(ax,bx2), rw=Math.abs(bx2-ax), ry=Math.min(ay,by), rh=Math.abs(by-ay);
        x.globalAlpha=.16; x.fillRect(rx,ry,rw,rh); x.globalAlpha=1;
        x.lineWidth=1.8; x.strokeRect(rx,ry,rw,rh);
      } else {
        x.lineWidth=2.2; x.beginPath();
        x.moveTo(tToX(m.t1), Y(m.p1)); x.lineTo(tToX(m.t2), Y(m.p2)); x.stroke();
      }
    });
    x.restore();
    /* The price of every mark, on its own plate, so he never has to read it off the axis. */
    allMarks.forEach(function(m){
      if (m.k==='lvl'){ chip(n2(m.p1), W-padR-2, Y(m.p1)-5, m.c||gold); return; }
      if (m.k==='box'){
        var t1p=Math.max(m.p1,m.p2), t2p=Math.min(m.p1,m.p2);
        var lx=Math.min(tToX(m.t1), tToX(m.t2))+6;
        chip(n2(t1p), lx, Y(t1p)-5, m.c||gold);
        chip(n2(t2p), lx, Y(t2p)+15, m.c||gold);
        return;
      }
      chip(n2(m.p2), tToX(m.t2)+6, Y(m.p2)-5, m.c||gold);
    });
  }

  // dates
  x.fillStyle=mute; x.font='11px system-ui';
  [i0, Math.floor((i0+bars.length-1)/2), bars.length-1].forEach(function(i,k){
    var t=bars[i].d, tx=X(i); x.textAlign = k===0?'left':(k===2?'right':'center');
    x.fillText(t, Math.max(padL, Math.min(W-padR, tx)), H-6);
  });
  x.textAlign='left';

  // crosshair readout
  if (S.hover!=null && S.hover>=i0 && S.hover<bars.length){
    var b=bars[S.hover];
    x.strokeStyle=mute; x.globalAlpha=.6; x.setLineDash([3,3]);
    x.beginPath(); x.moveTo(X(S.hover),padT); x.lineTo(X(S.hover),H-padB); x.stroke();
    x.setLineDash([]); x.globalAlpha=1;
    var txt = b.d+'   O '+n2(b.o)+'  H '+n2(b.h)+'  L '+n2(b.l)+'  C '+n2(b.c)+'   vol '+(b.v/1e6).toFixed(2)+'M';
    x.font='bold 12px system-ui'; var tw=x.measureText(txt).width+14;
    var bxx=Math.max(padL, Math.min(W-padR-tw, X(S.hover)-tw/2));
    x.fillStyle=card; x.globalAlpha=.95; x.fillRect(bxx,padT,tw,22);
    x.globalAlpha=1; x.strokeStyle=line; x.strokeRect(bxx,padT,tw,22);
    x.fillStyle=ink; x.fillText(txt,bxx+7,padT+15);
  }
}

/* ---------------- views ---------------- */
function vChart(){
  var d=S.d, sq=d&&d.squeeze;
  var h = picker();
  h += '<div class="filters">'+
    '<input id="mkSym" value="'+e(S.sym)+'" style="max-width:130px;text-transform:uppercase" placeholder="GC=F" '+
      'onkeydown="if(event.key===\'Enter\'){event.preventDefault();TTMKT.go(this.value)}">'+
    '<button class="btn sm" onclick="TTMKT.go(document.getElementById(\'mkSym\').value)">Show it</button>'+
    '<span class="mute">|</span>'+
    TF.map(function(t){ return '<button class="btn sm'+(S.tf===t[0]?'':' ghost')+'" onclick="TTMKT.setTf(\''+t[0]+'\')">'+t[1]+'</button>'; }).join('')+
    '<span class="mute">|</span>'+
    [[120,'Less'],[250,'More'],[600,'Most']].map(function(r){
      return '<button class="btn sm'+(S.range===r[0]?'':' ghost')+'" onclick="TTMKT.range('+r[0]+')">'+r[1]+'</button>'; }).join('')+
    '<button class="btn ghost sm" onclick="TTMKT.tab(\'board\')">\u2190 The board</button>'+
    '</div>';
  h += '<div id="mkTools">'+markBar()+'</div>';
  h += '<div class="filters" style="align-items:center"><a class="btn sm" href="'+e(tvOpen(S.sym))+'" target="_blank" rel="noopener">\uD83D\uDCC8 Open in my TradingView \u2197</a><a class="btn ghost sm" href="#tvcv" onclick="var x=document.getElementById(\'tvcv\');if(x)x.scrollIntoView({behavior:\'smooth\'});return false;">TradingView chart below \u2193</a></div>';
  if (S.err) h += '<div class="card alert red"><b class="err">'+e(S.err)+'</b></div>';
  if (!d) return h+'<div class="empty">Loading '+e(S.sym)+'…</div>';

  h += '<div id="mkHead">' + headCard() + '</div>';
  h += '<div class="card" style="padding:8px"><canvas id="mkCanvas" style="width:100%;height:420px;display:block;touch-action:none"></canvas></div>';
  h += tvBlock();
  h += tailCards();
  return h;
}
/* TradingView: open his own account, and a live TradingView chart under ours (added 11/10). */
function tvSym(s){ var M={'GC=F':'COMEX:GC1!','SI=F':'COMEX:SI1!','PL=F':'NYMEX:PL1!','PA=F':'NYMEX:PA1!','HG=F':'COMEX:HG1!','CL=F':'NYMEX:CL1!','BZ=F':'TVC:UKOIL','NG=F':'NYMEX:NG1!','NQ=F':'CME_MINI:NQ1!','ES=F':'CME_MINI:ES1!','YM=F':'CBOT_MINI:YM1!','RTY=F':'CME_MINI:RTY1!','DX-Y.NYB':'TVC:DXY','^NDX':'NASDAQ:NDX','^IXIC':'NASDAQ:IXIC','^GSPC':'SP:SPX','^DJI':'DJ:DJI','^RUT':'TVC:RUT','^VIX':'TVC:VIX'};
  s=String(s||''); if (M[s]) return M[s]; if (/=X$/.test(s)) return 'FX_IDC:'+s.replace('=X',''); if (/-USD$/.test(s)) return 'COINBASE:'+s.replace('-',''); return s; }
function tvW(s){ var M={'GC=F':'OANDA:XAUUSD','SI=F':'OANDA:XAGUSD','PL=F':'OANDA:XPTUSD','PA=F':'OANDA:XPDUSD','HG=F':'OANDA:XCUUSD','CL=F':'OANDA:WTICOUSD','BZ=F':'OANDA:BCOUSD','NG=F':'OANDA:NATGASUSD',
  'NQ=F':'OANDA:NAS100USD','^NDX':'OANDA:NAS100USD','^IXIC':'OANDA:NAS100USD','ES=F':'OANDA:SPX500USD','^GSPC':'OANDA:SPX500USD','YM=F':'OANDA:US30USD','^DJI':'OANDA:US30USD','RTY=F':'OANDA:US2000USD','^RUT':'OANDA:US2000USD','DX-Y.NYB':'TVC:DXY','^VIX':'TVC:VIX','USDCNY=X':'FX_IDC:USDCNY'};
  s=String(s||''); if (M[s]) return M[s]; if (/=X$/.test(s)) return 'OANDA:'+s.replace('=X',''); return tvSym(s); }
function tvIv(tf){ return ({'1m':'1','2m':'3','5m':'5','15m':'15','30m':'30','1h':'60','1d':'D'})[tf] || '15'; }
function tvOpen(s){ return 'https://www.tradingview.com/chart/?symbol='+encodeURIComponent(tvSym(s))+'&interval='+tvIv(S.tf); }
function tvBlock(){
  var src='https://s.tradingview.com/widgetembed/?frameElementId=tv_cv&symbol='+encodeURIComponent(tvW(S.sym))+'&interval='+tvIv(S.tf)+'&theme=dark&style=1&timezone=America%2FNew_York&withdateranges=1&hidesidetoolbar=0&saveimage=0&studies=%5B%5D&locale=en';
  return '<div class="card" id="tvcv" style="margin-top:14px"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap"><b>\uD83D\uDCC8 TradingView chart</b>'+
    '<a class="btn sm" href="'+e(tvOpen(S.sym))+'" target="_blank" rel="noopener">Open it in my TradingView \u2197</a></div>'+
    '<div class="mute" style="font-size:.82rem;margin:4px 0 8px">Live TradingView chart with their indicators and drawing tools. Metals and index futures show the matching spot price here (TradingView keeps futures charts on its own site). Drawings made here do not save. To keep them, open your own account with the button.</div>'+
    '<iframe src="'+e(src)+'" title="TradingView chart" style="width:100%;height:560px;border:0;border-radius:10px;background:#131722" allowtransparency="true" scrolling="no" allowfullscreen loading="lazy"></iframe></div>';
}
/* The drawing tools. Big plain buttons, one job each, and the tool stays on until he
   switches it off, so he is never hunting for it twice. */
function markBar(){
  var h = '<div class="filters" style="align-items:center">'+
    '<b style="margin-right:4px">Mark it:</b>'+
    TOOLS.map(function(t){
      return '<button class="btn sm'+(S.tool===t[0]?'':' ghost')+'" onclick="TTMKT.tool(\''+t[0]+'\')">'+t[1]+'</button>';
    }).join('')+
    '<span class="mute">|</span>'+
    MCOLS.map(function(c){
      var on = S.mcol===c[0];
      return '<button class="btn sm ghost" title="'+c[1]+'" onclick="TTMKT.mcol(\''+c[0]+'\')" '+
        'style="background:'+c[0]+';color:#fff;border-color:'+c[0]+';'+(on?'outline:3px solid var(--ink);outline-offset:1px':'opacity:.55')+'">'+c[1]+'</button>';
    }).join('')+
    '<span class="mute">|</span>'+
    '<button class="btn ghost sm" onclick="TTMKT.undoMark()">\u21B6 Undo</button>'+
    '<button class="btn ghost sm" onclick="TTMKT.clearMarks()">Clear all</button>'+
    '<span class="mute" id="mkSaved" style="min-width:48px"></span>'+
    '</div>';
  if (S.tool){
    h += '<div class="card alert" style="padding:8px 10px"><b>'+
      e((TOOLS.filter(function(t){return t[0]===S.tool;})[0]||['',''])[1].replace(/^\S+\s/,''))+
      ' tool is on.</b> '+e(TOOLHINT[S.tool]||'')+
      ' <button class="btn sm" onclick="TTMKT.tool(\''+S.tool+'\')">Done</button></div>';
  } else if ((S.marks||[]).length){
    h += '<div class="mute" style="margin:2px 0 6px">'+(S.marks.length)+
      ' mark'+(S.marks.length===1?'':'s')+' saved on '+e(S.sym)+
      '. They stay put on every timeframe.</div>';
  }
  return h;
}
/* Refresh just the tool row - the chart, the scroll and the crosshair all stay put. */
function syncTools(){
  var el=$('mkTools');
  if (el) el.innerHTML = markBar(); else draw();
}
function headCard(){
  var d=S.d, sq=d&&d.squeeze, h='';
  if (sq){
    var t = STATE_TXT[sq.state] || [sq.state,''];
    h += '<div class="card alert'+(sq.state==='FIRING'?' red':'')+'">'+
      '<div class="row"><div><div class="big" style="font-size:1.35rem">'+e(d.name||S.sym)+' · '+n2(d.bars[d.bars.length-1].c)+'</div>'+
      '<div class="mute">'+e(d.bars[d.bars.length-1].d)+' · '+e(d.tfLabel||'')+' bars · '+e(S.sym)+' '+liveBadge()+'</div></div>'+
      '<div style="text-align:right"><div class="big '+stateCls(sq.state, sq.dir)+'" style="font-size:1.2rem">'+t[0]+'</div>'+
      '<div class="mute">coiled '+sq.coil+' / 100'+
      (sq.stretch!=null?' \u00b7 stretched '+sq.stretch+' / 100':'')+'</div>'+
      (sq.stretchAtr!=null?'<div class="mute" style="font-size:.8rem">'+Math.abs(sq.stretchAtr)+' ranges '+e(sq.stretchSide||'')+' the 20 ('+n2(sq.sma20)+')</div>':'')+
      '</div></div>'+
      '<p class="mute" style="margin:6px 0 0">'+e(t[1])+
      (sq.state==='FIRING'? ' Broke <b>'+e(sq.dir)+'</b> '+(sq.firedAgo===0?'on this bar':sq.firedAgo+(sq.firedAgo===1?' bar ago':' bars ago'))+
        (sq.hasVolume ? (sq.firedOnVolume?' <b>on heavy volume</b>.':' on ordinary volume — weaker.') : '.') : '')+'</p></div>';
  }

  return h;
}
function tailCards(){
  var d=S.d, sq=d&&d.squeeze;
  var h = '<div id="mkConfirm">'+confirmCard()+priceCheckCard()+'</div>' + leanCard(sq) + setupCards(sq) +
          '<div id="mkBack">'+stopCalcCard()+backtestCard()+'</div>';
  h += '<div class="filters">'+
    [['sma20','20 SMA'],['sma200','200 SMA'],['vol','Volume'],['bb','Bollinger'],['rsi','RSI'],['macd','MACD']]
      .filter(function(k){ return k[0]!=='vol' || (sq && sq.hasVolume); })
      .map(function(k){
      return '<button class="chip" aria-pressed="'+(S.show[k[0]]?'true':'false')+'" onclick="TTMKT.toggle(\''+k[0]+'\')">'+e(k[1])+'</button>'; }).join('')+
    '</div>';

  if (S.show.rsi || S.show.macd){
    var i = d.bars.length-1;
    h += '<div class="card"><table>'+
      (S.show.rsi ? '<tr><td><b>RSI (14)</b></td><td class="r">'+n2((d.ind.rsi||[])[i])+'</td><td class="mute">over 70 stretched, under 30 beaten down</td></tr>':'')+
      (S.show.macd? '<tr><td><b>MACD</b></td><td class="r">'+n2((d.ind.macd||[])[i])+' / signal '+n2((d.ind.macdSignal||[])[i])+'</td><td class="mute">line above signal = momentum up</td></tr>':'')+
      '</table></div>';
  }

  if (sq){
    h += '<div class="card"><b>Why it scored '+sq.coil+'</b>'+
      '<table><tr><th>What was measured</th><th class="r">Score</th><th>Reading</th></tr>'+
      '<tr><td>Band width vs its own 6 months</td><td class="r"><b>'+sq.parts.bands+'</b></td><td class="mute">'+(sq.bbwRank==null?'–':'tighter than '+(100-sq.bbwRank).toFixed(0)+'% of the last 6 months')+'</td></tr>'+
      '<tr><td>How tight the last 20 bars are</td><td class="r"><b>'+sq.parts.range+'</b></td><td class="mute">'+(sq.rangePct==null?'–':sq.rangePct+'% wide')+'</td></tr>'+
      '<tr><td>Volatility falling (ATR 14 vs 50)</td><td class="r"><b>'+sq.parts.volatility+'</b></td><td class="mute">'+(sq.atrRatio==null?'–':sq.atrRatio+'×')+'</td></tr>'+
      (sq.parts.volume==null
        ? '<tr><td>Volume</td><td class="r mute">–</td><td class="mute">spot forex carries no real volume, so it is left out and the other measures carry its weight</td></tr>'
        : '<tr><td>Volume quiet beforehand</td><td class="r"><b>'+sq.parts.volume+'</b></td><td class="mute">'+(sq.volDry==null?'–':sq.volDry+'× normal'+(sq.volDry>1.3?' — busy now, which is what you want on a break':''))+'</td></tr>')+
      '<tr><td>Inside / narrow bars (last 10)</td><td class="r"><b>'+sq.parts.tightBars+'</b></td><td class="mute">'+sq.tightBars+' of the last 10</td></tr>'+
      '</table></div>';

    if (sq.stop!=null){
      h += '<div class="card"><b>Your own risk maths</b>'+
        '<p class="mute">From <b>your</b> numbers in Settings, not a recommendation. Two stops, because they buy different things.</p>'+
        '<table>'+
        '<tr><td><b>Your stop — '+sq.stopTicks+' tick'+(sq.stopTicks>1?'s':'')+' beyond this bar</b>'+
          '<div class="mute" style="font-size:.8rem">one tick on '+e((d&&d.name)||S.sym)+' is '+sq.tick+(sq.tick===0.01?' — a penny':'')+'</div></td>'+
          '<td class="r"><b class="pos">'+n2(sq.stopTight)+'</b><div class="mute" style="font-size:.8rem">risk '+n2(sq.riskTight)+' · size <b>'+(sq.sizeTight==null?'–':sq.sizeTight)+'</b></div></td></tr>'+
        '<tr><td>The other side of the range, or 1.5 ATR'+
          '<div class="mute" style="font-size:.8rem">wider, survives noise, far smaller size</div></td>'+
          '<td class="r">'+(sq.stop==null?'–':'<b>'+n2(sq.stop)+'</b><div class="mute" style="font-size:.8rem">risk '+n2(sq.riskPerShare)+' · size <b>'+(sq.shares==null?'–':sq.shares)+'</b></div>')+'</td></tr>'+
        '<tr><td>Range</td><td class="r">'+n2(sq.boxLow)+' – '+n2(sq.boxHigh)+'</td></tr>'+
        '<tr><td>ATR (14) — what it moves in a normal bar</td><td class="r">'+n2(sq.atr)+'</td></tr>'+
        '</table>'+
        '<p class="mute" style="margin:8px 0 0;font-size:.86rem">A tick is the smallest move this market makes. On shares that is <b>a penny</b>. '+
        'On gold it is <b>ten cents</b>, on the Nasdaq future a quarter point, on EUR/USD a fraction of a pip — '+
        '<b>a one-cent stop cannot be placed on most of these at all.</b></p></div>';
    }
  }
  h += disclaimer();
  return h;
}
function picker(){
  if (!S.uni) return '';
  var here = false;
  var opts = Object.keys(S.uni).map(function(g){
    return '<optgroup label="'+e(g)+'">'+S.uni[g].map(function(r){
      if (r[0]===S.sym) here = true;
      return '<option value="'+e(r[0])+'"'+(r[0]===S.sym?' selected':'')+'>'+e(r[1])+'  ('+e(r[0])+')</option>';
    }).join('')+'</optgroup>';
  }).join('');
  var h = '<div class="filters" style="margin:4px 0;gap:6px">'+
    (S.fav||[]).map(function(r){
      return '<button class="chip" aria-pressed="'+(S.sym===r[0]?'true':'false')+'" onclick="TTMKT.go(\''+e(r[0])+'\')">'+e(r[1])+'</button>';
    }).join('')+'</div>';
  h += '<div class="filters" style="margin:4px 0">'+
    '<label class="mute" style="font-size:.84rem">Every market</label>'+
    '<select id="mkPick" style="min-width:260px;max-width:100%;padding:9px;font-size:1rem" '+
      'onchange="TTMKT.go(this.value)">'+
      (here?'':'<option value="'+e(S.sym)+'" selected>'+e(S.sym)+'</option>')+opts+'</select>'+
    '</div>';
  return h;
}
function liveBadge(){
  var d = S.d; if (!d || !d.live) return '';
  if (!d.trading) return '<span class="mute" style="font-size:.8rem">\u25CB market shut \u00b7 last traded '+e(ago(d.lastBarAgo||0))+'</span>';
  var s = Math.max(0, (Date.now()/1000|0) - (S.lastAt||0));
  return '<span class="pos" style="font-size:.8rem">\u25CF LIVE \u00b7 updated '+e(ago(s))+'</span>';
}
function sessionsBar(){
  var se = S.scan && S.scan.sessions; if (!se) return '';
  return '<div class="filters" style="margin:2px 0 10px">'+
    '<b class="mute" style="font-size:.82rem">'+e(se.at)+'</b>'+
    (se.markets||[]).map(function(m){
      var txt = m.open ? 'open' : (m.opensInMin==null ? 'shut'
        : 'opens in '+Math.floor(m.opensInMin/60)+'h '+('0'+(m.opensInMin%60)).slice(-2)+'m');
      return '<span class="chip" aria-pressed="'+(m.open?'true':'false')+'" style="cursor:default">'+
             e(m.name)+' \u00b7 '+e(txt)+'</span>';
    }).join('')+'</div>';
}
/* One sentence, so he knows whether this screen is worth reading today. */
function headline(){
  var rows = (S.scan && S.scan.rows) || [];
  if (!rows.length) return '';
  var fire = rows.filter(function(r){ return r.state==='FIRING'; });
  var coil = rows.filter(function(r){ return r.state==='COILED'; });
  var bits = [];
  if (fire.length) bits.push('<b>'+fire.length+' breaking out</b> \u2014 '+fire.map(function(r){ return e(r.name)+' '+e(r.dir); }).join(', '));
  if (coil.length) bits.push('<b>'+coil.length+' wound up</b> \u2014 '+coil.map(function(r){ return e(r.name)+' ('+r.coil+')'; }).join(', '));
  var snap = rows.filter(function(r){ return r.state==='SNAPBACK'; });
  var strt = rows.filter(function(r){ return r.state==='STRETCHED'; });
  if (snap.length) bits.push('<b>'+snap.length+' heading back to the 20</b> \u2014 '+snap.map(function(r){ return e(r.name); }).join(', '));
  if (strt.length) bits.push('<b>'+strt.length+' stretched from the 20</b> \u2014 '+strt.map(function(r){ return e(r.name)+' ('+r.stretch+')'; }).join(', '));
  if (!bits.length) bits.push('Nothing is coiled or breaking out on the '+e(S.scan.tfLabel||'')+' chart. Quiet.');
  var se = S.scan.sessions, shut = se && (se.markets||[]).every(function(m){ return !m.open; });
  return '<div class="card alert"><p style="margin:0">'+bits.join('. ')+'.'+
    (shut ? ' <span class="mute">Everything is shut right now, so these are the levels it closed on.</span>' : '')+
    '</p></div>';
}
function spark(id, vals){
  var cv = document.getElementById(id); if (!cv || !vals || vals.length < 2) return;
  var up = vals[vals.length-1] >= vals[0];   // colour the line by where it went, not by today's %
  var dpr = Math.min(window.devicePixelRatio||1, 2), W = cv.clientWidth, H = cv.clientHeight;
  cv.width = Math.round(W*dpr); cv.height = Math.round(H*dpr);
  var x = cv.getContext('2d'); x.setTransform(dpr,0,0,dpr,0,0);
  var hi = Math.max.apply(null, vals), lo = Math.min.apply(null, vals), rng = (hi-lo)||1;
  x.strokeStyle = up ? '#15803D' : '#B91C1C'; x.lineWidth = 1.6; x.beginPath();
  for (var i=0;i<vals.length;i++){
    var px = i/(vals.length-1)*(W-2)+1, py = H-2 - (vals[i]-lo)/rng*(H-4);
    i ? x.lineTo(px,py) : x.moveTo(px,py);
  }
  x.stroke();
}
function vBoard(){
  var h = '<div class="filters">'+
    '<b style="font-size:1.05rem">The board</b>'+
    '<button class="btn sm" onclick="TTMKT.scan()"'+(S.busy?' disabled':'')+'>'+(S.busy?'Reading\u2026':'\u21bb Refresh')+'</button>'+
    '<span class="mute">|</span>'+
    TF.map(function(t){ return '<button class="btn sm'+(S.scanTf===t[0]?'':' ghost')+'" onclick="TTMKT.scanTf(\''+t[0]+'\')">'+t[1]+'</button>'; }).join('')+
    '<button class="btn ghost sm" onclick="TTMKT.tab(\'chart\')">\uD83D\uDCC8 One chart</button>'+
    '<button class="btn ghost sm" onclick="TTMKT.tab(\'set\')">\u2699 Settings</button></div>';
  if (!S.scan) return h+'<div class="empty">'+(S.busy?'Reading every market on your list\u2026':'Tap Refresh.')+'</div>';
  h += sessionsBar() + headline();
  if (S.scan.tfAuto && !S.scan.anyOpen) h += '<div class="card"><p class="mute" style="margin:0">'+
    'Nothing is trading, so this is the <b>daily</b> chart. A shut market sends the same price '+
    'over and over, and on a 15-minute chart that dead flat line reads as a perfect coil \u2014 '+
    'which would have shown you setups that are not there. Pick a shorter timeframe yourself if '+
    'you want to study Friday\u2019s session.</p></div>';
  var rows = S.scan.rows||[];
  if (!rows.length) return h+'<div class="empty">Nothing came back. Check the list in Settings.</div>';
  h += '<div class="card" style="overflow-x:auto"><table><tr><th>Market</th><th></th><th class="r">Price</th><th>Doing</th><th>Bigger picture</th><th class="r">Coiled</th><th class="r">Stretched</th><th class="r">Leans</th><th></th></tr>'+
    rows.map(function(r,i){
      var t = STATE_TXT[r.state]||[r.state,''], rd = r.dp==null?2:r.dp;
      return '<tr><td><b>'+e(r.name||r.sym)+'</b><div class="mute" style="font-size:.78rem">'+e(r.date)+'</div></td>'+
        '<td style="width:96px"><canvas id="sp'+i+'" style="width:92px;height:30px;display:block"></canvas></td>'+
        '<td class="r"><b>'+n2(r.close,rd)+'</b><div class="mute '+(r.chg>=0?'pos':'neg')+'">'+(r.chg>=0?'+':'')+r.chg+'%</div></td>'+
        '<td><b class="'+stateCls(r.state, r.dir)+'">'+t[0]+'</b>'+
        (r.dir?'<div class="mute" style="font-size:.78rem">broke '+e(r.dir)+' '+(r.firedAgo===0?'on this bar':r.firedAgo+(r.firedAgo===1?' bar ago':' bars ago'))+'</div>':'')+'</td>'+
        '<td>'+(r.htf?('<span style="font-size:.78rem">'+bullChip(e((TREND[r.htf.dir]||[r.htf.dir])[0]), trendDir(r.htf.dir))+'</span><div class="mute" style="font-size:.74rem">'+e(r.htf.name)+'</div>'):'<span class="mute">\u2013</span>')+'</td>'+
        '<td class="r"><b>'+r.coil+'</b></td>'+
        '<td class="r"><b>'+(r.stretch==null?'\u2013':r.stretch)+'</b>'+
          (r.stretchAtr!=null?'<div class="mute" style="font-size:.74rem">'+Math.abs(r.stretchAtr)+' '+e(r.stretchSide||'')+'</div>':'')+'</td>'+
        '<td class="r">'+(r.lean? '<span style="font-size:.78rem">'+bullChip((r.lean.dir==='none'?'flat':(r.lean.dir==='up'?'\u2191 up':'\u2193 down')+' '+Math.abs(r.lean.lean)), r.lean.dir==='up'?1:(r.lean.dir==='down'?-1:0))+'</span>' : '<span class="mute">\u2013</span>')+
          '<div class="mute" style="font-size:.74rem">'+n2(r.boxLow,rd)+'\u2013'+n2(r.boxHigh,rd)+'</div></td>'+
        '<td class="r" style="white-space:nowrap"><button class="btn ghost sm" onclick="TTMKT.go(\''+e(r.sym)+'\')">Chart</button> <a class="btn ghost sm" title="Open in my TradingView" href="'+e(tvOpen(r.sym))+'" target="_blank" rel="noopener">TV \u2197</a></td></tr>';
    }).join('')+'</table></div>';
  if ((S.scan.errors||[]).length) h += '<div class="card alert"><b>Some did not load</b><p class="mute">'+e(S.scan.errors.join(' \u00b7 '))+'</p></div>';
  return h + disclaimer();
}
function vSet(){
  var st = S.set || (S.scan&&S.scan.settings) || (S.d&&S.d.settings) || {account:10000,risk:1,minCoil:60};
  var watch = S.watchText!==''? S.watchText : ((S.d&&S.d.watch)||(S.scan&&S.scan.rows&&S.scan.rows.map(function(r){return r.sym;}))||[]).join('\n');
  return '<div class="filters"><button class="btn ghost sm" onclick="TTMKT.tab(\'board\')">← The board</button></div>'+
    (S.msg?'<div class="card alert"><b>'+e(S.msg)+'</b></div>':'')+
    '<div class="card"><b>Your watchlist</b><p class="mute">One per line. Metals and oil end in <b>=F</b> (GC=F gold, SI=F silver, PL=F platinum, CL=F crude). Currency pairs end in <b>=X</b> (EURUSD=X, USDJPY=X). Indexes start with <b>^</b>. Plain tickers for stocks and ETFs. Tap any button on the chart screen to see its code.</p>'+
    '<textarea id="mkWatch" rows="10">'+e(watch)+'</textarea>'+
    '<button class="btn" onclick="TTMKT.saveWatch()">Save the list</button></div>'+
    '<div class="card"><b>Your risk</b><p class="mute">Only used to work out how many shares your own rule allows. Nothing is ever ordered.</p>'+
    '<div class="two"><div><label class="mute">Account size</label><input class="num" id="mkAcct" value="'+e(st.account)+'"></div>'+
    '<div><label class="mute">Risk per trade (%)</label><input class="num" id="mkRisk" value="'+e(st.risk)+'"></div></div>'+
    '<label class="mute">Call it COILED above this score</label><input class="num" id="mkCoil" value="'+e(st.minCoil)+'">'+
    '<label class="mute">Stop goes this many ticks beyond the signal bar</label><input class="num" id="mkTicks" value="'+e(st.stopTicks==null?1:st.stopTicks)+'">'+
    '<label class="mute">Your broker\u2019s spread on <b>'+e(S.sym)+'</b> (the single most important number here)</label>'+
    '<input class="num" id="mkSpread" value="'+e((st.spreads&&st.spreads[S.sym])||'')+'" placeholder="e.g. 0.30 on gold, 0.00012 on EUR/USD">'+
    '<button class="btn" onclick="TTMKT.saveSet()">Save</button>'+
    '<button class="btn ghost" onclick="TTMKT.clear()">Clear the saved price data</button></div>'+disclaimer();
}
function disclaimer(){
  return '<div class="card"><p class="mute" style="margin:0"><b>What this is.</b> It measures what price has already done and shows it. '+
    'It is not advice and it does not know the future. Nothing here places an order — your broker does that, and the trade is yours.<br>'+
    '<b>How live it is.</b> Metals, forex and the dollar index come through within about a minute. '+
    'US stocks and ETFs on this free feed run roughly 15 minutes behind. The newest candle is still forming until that bar closes. '+
    '</p></div>';
}
function draw(){
  var b=$('mkBody'); if(!b) return;
  b.innerHTML = S.view==='board'?vBoard():(S.view==='set'?vSet():vChart());
  if (S.view==='chart') setTimeout(function(){ drawChart(); wire(); }, 0);
  if (S.view==='board') setTimeout(function(){
    ((S.scan&&S.scan.rows)||[]).forEach(function(r,i){ spark('sp'+i, r.spark); });
  }, 0);
}
function wire(){
  var cv=$('mkCanvas'); if(!cv||cv._w) return; cv._w=1;
  function pos(ev){
    var r=cv.getBoundingClientRect();
    var t=(ev.touches && ev.touches[0]) ? ev.touches[0] : ev;
    return {x:t.clientX-r.left, y:t.clientY-r.top};
  }
  function at(ev){
    if (!S.d||!S.d.bars.length||!GEO) return null;
    var i=Math.round(xToFi(pos(ev).x));
    return Math.max(GEO.i0, Math.min(S.d.bars.length-1, i));
  }
  /* A mark lands on the candle he aimed at: within 9px of that bar's high, low, open or
     close it snaps there, so a zone sits on the real level and not two pennies off it. */
  function pt(ev){
    var q=pos(ev), o={x:q.x, y:q.y, t:xToT(q.x), price:yToP(q.y)};
    if (!S.snap) return o;
    var i=Math.round(tToFi(o.t));
    if (i<0 || i>=GEO.bars.length) return o;
    var b=GEO.bars[i], best=null, bd=9;
    [b.h, b.l, b.c, b.o].forEach(function(v){ var d=Math.abs(pToY(v)-q.y); if (d<bd){ bd=d; best=v; } });
    if (best!=null) o.price=best;
    return o;
  }
  cv.addEventListener('pointerdown', function(ev){
    if (!S.tool || !GEO) return;
    ev.preventDefault();
    if (S.tool==='erase'){
      var q=pos(ev), k=markHit(q.x, q.y);
      if (k>=0){ S.marks.splice(k,1); saveMarks(); syncTools(); }
      drawChart(); return;
    }
    var a=pt(ev);
    if (S.tool==='lvl'){
      S.marks.push({k:'lvl', t1:a.t, p1:a.price, t2:a.t, p2:a.price, c:S.mcol});
      saveMarks(); syncTools(); drawChart(); return;
    }
    S.drag={k:(S.tool==='box'?'box':'line'), t1:a.t, p1:a.price, t2:a.t, p2:a.price, c:S.mcol};
    try { cv.setPointerCapture(ev.pointerId); } catch(x){}
    drawChart();
  });
  cv.addEventListener('pointermove', function(ev){
    if (S.drag){ ev.preventDefault(); var a=pt(ev); S.drag.t2=a.t; S.drag.p2=a.price; drawChart(); return; }
    if (S.tool) return;                       // a tool is on: no crosshair chasing the pointer
    S.hover=at(ev); drawChart();
  });
  cv.addEventListener('pointerup', function(){
    if (!S.drag) return;
    var m=S.drag; S.drag=null;
    var dx=Math.abs(tToX(m.t2)-tToX(m.t1)), dy=Math.abs(pToY(m.p2)-pToY(m.p1));
    if (dx<6 && dy<6){ drawChart(); return; }   // that was a tap, not a drag: draw nothing
    S.marks.push(m); saveMarks(); syncTools(); drawChart();
  });
  cv.addEventListener('pointercancel', function(){ S.drag=null; drawChart(); });
  cv.addEventListener('mouseleave', function(){ if(!S.drag){ S.hover=null; drawChart(); } });
  if (!window._mkResize){ window._mkResize=1; window.addEventListener('resize', function(){ drawChart(); }); }
}

window.TTMKT = {
  has: function(t){ return !!TABS[t]; },
  html: function(){ setTimeout(function(){ TTMKT.loadUni(); if(!S.scan) TTMKT.scan(); else draw(); },0);
    return '<div id="mkBody"><div class="empty">Loading Command View\u2026</div></div>'; },
  bind: function(){ draw(); },
  refresh: function(){ S.d=null; S.scan=null; if(S.view==='chart') TTMKT.go(S.sym); else TTMKT.scan(); },
  tab: function(v){ S.view=v; S.msg=''; draw(); if(v==='board'&&!S.scan) TTMKT.scan();
                    if(v!=='chart') TTMKT.stopLive(); else TTMKT.startLive(); window.scrollTo(0,0); },
  toggle: function(k){ S.show[k]=!S.show[k]; draw(); },
  tool: function(t){ S.tool = (S.tool===t) ? '' : t; S.drag=null; S.hover=null; syncTools(); drawChart(); },
  mcol: function(c){ S.mcol=c; syncTools(); },
  undoMark: function(){ if(!(S.marks||[]).length) return; S.marks.pop(); saveMarks(); syncTools(); drawChart(); },
  clearMarks: function(){
    if(!(S.marks||[]).length) return;
    if(!window.confirm('Rub out all '+S.marks.length+' marks on '+S.sym+'?')) return;
    S.marks=[]; saveMarks(); syncTools(); drawChart();
  },
  range: function(r){ S.range=r; draw(); },
  setTf: function(tf){ if(S.tf===tf) return; S.tf=tf; S.d=null; TTMKT.go(S.sym); },
  scanTf: function(tf){ S.scanTf=tf; S.scan=null; TTMKT.scan(); },

  loadUni: function(){
    if (S.uni) return;
    get('?a=universe').then(function(d){ if(d && d.groups){ S.uni=d.groups; S.fav=d.favourites||[]; if(S.view==='chart') draw(); } });
  },

  go: function(sym){
    sym = String(sym||'').toUpperCase().replace(/[^A-Z0-9.\-=^]/g,'');
    if(!sym) return;
    if (sym!==S.sym){ S.marks=[]; S.drag=null; }    // his marks belong to the market he drew them on
    S.sym=sym; S.view='chart'; S.err=''; S.d=null; draw();
    TTMKT.load();
  },
  /* One place that pulls the bars, used by the first draw and by every live refresh. */
  load: function(quiet){
    var want = S.sym, wantTf = S.tf;
    return get('?a=bars&s='+encodeURIComponent(want)+'&tf='+wantTf+'&n=2000').then(function(d){
      if (want!==S.sym || wantTf!==S.tf) return;          // he moved on while this was in flight
      if (d.error){ if(!quiet){ S.err=d.error; S.d=null; draw(); } return; }
      S.d=d; S.set=d.settings; S.err=''; S.lastAt = d.fetchedAt || (Date.now()/1000|0);
      /* Only a full load takes the saved marks. A quiet refresh leaves his drawing alone,
         or a mark made a second before the poll would vanish under him. */
      if (!quiet) S.marks = d.marks || [];
      if (!quiet) loadConfirm(want);
      var head = $('mkHead');
      if (quiet && S.view==='chart' && head && $('mkCanvas')){
        head.innerHTML = headCard();   // only the price card and the chart move, so a half-typed
        drawChart();                   // symbol or the place he has scrolled to is never lost
      } else {
        draw();
      }
      TTMKT.startLive();
    });
  },
  startLive: function(){
    TTMKT.stopLive();
    if (!S.d || !S.d.live || S.view!=='chart') return;
    if (!S.d.trading) return;          // nothing is trading, so polling would only burn requests
    var every = Math.max(20, Math.min(120, S.d.every||60)) * 1000;
    S.timer = setInterval(function(){
      if (S.view!=='chart' || !document.getElementById('mkCanvas')) { TTMKT.stopLive(); return; }
      if (document.hidden) return;                        // do not poll a tab nobody is looking at
      TTMKT.load(true);
    }, every);
  },
  stopLive: function(){ if(S.timer){ clearInterval(S.timer); S.timer=0; } },

  scan: function(){
    if(S.busy) return; S.busy=true; S.view='board'; TTMKT.stopLive(); draw();
    get('?a=scan'+(S.scanTf?'&tf='+S.scanTf:'')).then(function(d){ S.busy=false;
      if(d.error){ S.err=d.error; draw(); return; }
      S.scan=d; S.set=d.settings; if(!S.scanTf) S.scanTf=d.tf; draw(); });
  },
  saveWatch: function(){
    var v=($('mkWatch')||{}).value||'';
    S.watchText=v;
    var list=v.split(/[\s,]+/).map(function(x){return x.trim().toUpperCase();}).filter(Boolean);
    post({a:'watch', watch:list}).then(function(r){
      if(r.error){ S.err=r.error; draw(); return; }
      S.msg='Saved '+(r.watch||[]).length+' symbols.'; S.scan=null; S.watchText=''; draw(); });
  },
  saveSet: function(){
    var s={account:parseFloat(($('mkAcct')||{}).value)||0,
           risk:parseFloat(($('mkRisk')||{}).value)||1,
           minCoil:parseInt(($('mkCoil')||{}).value,10)||60,
           stopTicks:parseInt(($('mkTicks')||{}).value,10)||1};
    var sv=parseFloat(($('mkSpread')||{}).value);
    var sp=Object.assign({}, (S.set&&S.set.spreads)||{});
    if (sv>0) sp[S.sym]=sv;
    if (Object.keys(sp).length) s.spreads=sp;
    post({a:'settings', settings:s}).then(function(r){
      if(r.error){ S.err=r.error; draw(); return; }
      S.set=r.settings; S.msg='Saved.'; S.scan=null; S.d=null; draw(); });
  },
  clear: function(){
    if(!window.confirm('Throw away the saved price data and pull it fresh?')) return;
    post({a:'clear'}).then(function(){ S.msg='Cleared. It will reload from the feed.'; S.d=null; S.scan=null; draw(); });
  }
};
(function(){
  function add(){
    var nav=document.getElementById('tabs');
    if(!nav||!nav.querySelector('button[data-t]')) return setTimeout(add,250);
    if(nav.querySelector('button[data-t="cmdview"]')) return;
    var b=document.createElement('button');
    b.type='button'; b.dataset.t='cmdview'; b.setAttribute('aria-pressed','false');
    b.innerHTML='📈 Command View <span class="n" id="n-cmdview" hidden></span>';
    nav.appendChild(b);
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',add); else add();
})();
})();
