/* 3G's Command Center: TAB ROUTER FIX.
   The desk routes a tab through a hardcoded chain of six modules (TTOPS, TTGROW, TTRES,
   TTDATA, TTAMB, TTOG). Every module added after that chain was written owned a nav button
   the desk would never render - the screen just said "Loading..." forever. That was eight
   tabs: Narrator, Product Lab, The Wall, Costs, Housekeeping, What's on, Setup, Command View.
   Rather than edit the three long hardcoded lines, this wraps TTOG - which the chain asks
   first - so it answers for any later module too. It finds them by looking, not by a list,
   so every module added from here on is routed with no further change. */
(function(){
  if (window.__ttRouteFix) return;
  var CHAIN = {TTOPS:1, TTGROW:1, TTRES:1, TTDATA:1, TTAMB:1, TTOG:1};
  function find(tab){
    for (var k in window){
      if (k.indexOf('TT') !== 0 || CHAIN[k]) continue;
      var v; try { v = window[k]; } catch(e){ continue; }
      if (!v || typeof v.has !== 'function' || typeof v.html !== 'function') continue;
      try { if (v.has(tab)) return v; } catch(e){}
    }
    return null;
  }
  function wrap(){
    if (!window.TTOG || typeof TTOG.has !== 'function') return setTimeout(wrap, 150);
    if (window.__ttRouteFix) return;
    var oHas = TTOG.has, oHtml = TTOG.html, oBind = TTOG.bind;
    function own(t){ try { return oHas.call(TTOG, t); } catch(e){ return false; } }
    TTOG.has  = function(t){ return own(t) || !!find(t); };
    TTOG.html = function(t){ if (own(t)) return oHtml.call(TTOG, t);
                             var m = find(t); return m ? m.html(t) : oHtml.call(TTOG, t); };
    TTOG.bind = function(t){ if (own(t)) return oBind.call(TTOG, t);
                             var m = find(t); if (m && typeof m.bind === 'function') return m.bind(t); };
    window.__ttRouteFix = 1;
  }
  wrap();
})();
