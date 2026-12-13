/* 3G's Web Solutions client toolkit: shared helpers (sign-in gate, API calls, toast, safe localStorage). */
(function(){
  var KEY = ''; try { KEY = sessionStorage.getItem('ttDesk') || ''; } catch(e){}
  function $(id){ return document.getElementById(id); }
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
  function toast(msg){ var t = $('toast'); if (!t) return; t.textContent = msg; clearTimeout(toast.t); toast.t = setTimeout(function(){ t.textContent = ''; }, 3500); }
  // Shows the "Sign in first." box and hides the app when there is no desk key. Returns true when signed in.
  function gate(){ if (KEY) { $('app').hidden = false; return true; } $('gate').hidden = false; $('app').hidden = true; return false; }
  function signedOut(){ $('app').hidden = true; $('gate').hidden = false; }
  // api('list') / api('get', {qs:'&id=..'}) / api('save', {json:{..}})
  function api(action, opts){
    opts = opts || {};
    var init = { method: 'GET', headers: { 'X-TT-Key': KEY }, cache: 'no-store' };
    if (opts.json) { init.method = 'POST'; init.headers['Content-Type'] = 'application/json'; init.body = JSON.stringify(opts.json); }
    return fetch('/api/projects.php?a=' + action + (opts.qs || ''), init).then(function(r){
      if (r.status === 401 || r.status === 403) { signedOut(); throw new Error('Please sign in again.'); }
      return r.json().catch(function(){ return { error: 'The server sent a bad answer.' }; }).then(function(j){
        if (!r.ok || j.error) throw new Error(j.error === 'not_found' ? 'That project is gone. Refresh the page.' : (j.error || 'Something went wrong.'));
        return j;
      });
    }, function(){ throw new Error('No connection. Check your internet and try again.'); });
  }
  var store = {
    get: function(k, d){ try { var v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch(e){ return d; } },
    set: function(k, v){ try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch(e){ return false; } },
    del: function(k){ try { localStorage.removeItem(k); } catch(e){} }
  };
  function when(sec){
    if (!sec) return '';
    var d = new Date(sec * 1000);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) + ' at ' + d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  }
  window.TK = { $: $, esc: esc, toast: toast, gate: gate, api: api, store: store, when: when };
})();
