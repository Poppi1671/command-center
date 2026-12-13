/* Art Vault shared helpers: all of your artwork in one private place (Library › Print files › Art_Vault).
   Used by the Art Vault page and by the Design studio's "My Art Vault" picker. */
(function(){
'use strict';
var ROOT = '1_Print_Files/Art_Vault';
var DEFAULT_COLS = ['Threaded Truths','Say What You Want','3Gs Built By Faith','Grahams Global Fundraising','Blueprint Academy','Dr Robert D Graham','Customer Art','Logos','Mockups','Other'];
var IMG = /\.(png|jpe?g|webp|gif|svg|bmp)$/i;
function key(){ try { return sessionStorage.getItem('ttDesk') || ''; } catch(e){ return ''; } }
function api(a, body, opt){ opt = opt || {}; var o = {method: body ? 'POST' : 'GET', headers: {'X-TT-Key': key()}};
  if (body instanceof FormData) o.body = body; else if (body){ o.headers['Content-Type'] = 'application/json'; o.body = JSON.stringify(body); }
  return fetch('/api/library.php?a=' + a + (opt.q || ''), o).then(function(r){ return r.json().catch(function(){ return {error:'Server error (' + r.status + ')'}; }); }); }
var cache = null;
function list(force){
  if (cache && !force) return Promise.resolve(cache);
  return api('list').then(function(d){ if (d.error) throw new Error(d.error);
    var items = (d.items || []).filter(function(i){ return i.p.indexOf(ROOT + '/') === 0; });
    var cols = items.filter(function(i){ return i.d && i.p.split('/').length === 3; }).map(function(i){ return i.p.split('/')[2]; });
    var files = items.filter(function(i){ return !i.d; }).map(function(i){ var parts = i.p.split('/'); return {p:i.p, name:parts[parts.length - 1], col:parts[2] || 'Other', sub:parts.slice(3, -1).join('/'), s:i.s, m:i.m, img:IMG.test(i.p)}; });
    var VC = {'Say What You Want':'Say What You Want', 'Customer_Art':'Customer Art', 'Customer_Uploads':'Customer Art', 'Practice Store':'Practice Store', 'Studio':'Designed in the Studio'};
    (d.items || []).forEach(function(i){ if (i.d || i.p.indexOf('1_Print_Files/') !== 0 || i.p.indexOf(ROOT + '/') === 0 || !IMG.test(i.p)) return; var parts = i.p.split('/'), top = parts.length > 2 ? parts[1] : '', col = top ? (VC[top] || top.replace(/_/g, ' ')) : 'Saved print files'; files.push({p:i.p, name:parts[parts.length - 1], col:col, sub:parts.slice(2, -1).join('/'), s:i.s, m:i.m, img:true, saved:true}); if (cols.indexOf(col) < 0) cols.push(col); });
    cache = {cols:cols.sort(), files:files.sort(function(a, b){ return b.m - a.m; })}; return cache; });
}
function ensure(){ // make the vault and its starter collections the first time
  return api('mkdir', {dir:'1_Print_Files', name:'Art_Vault'}).then(function(){ return list(true); }).then(function(L){
    var missing = DEFAULT_COLS.filter(function(c){ return L.cols.indexOf(c) < 0; });
    return Promise.all(missing.map(function(c){ return api('mkdir', {dir:ROOT, name:c}); })).then(function(){ return missing.length ? list(true) : L; }); });
}
function addCol(name){ name = String(name || '').replace(/[^A-Za-z0-9 ._()&+,#@-]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 40); if (!name) return Promise.reject(new Error('Give the collection a name.')); return api('mkdir', {dir:ROOT, name:name}).then(function(d){ if (d.error) throw new Error(d.error); return list(true); }); }
function link(p){ return api('link', null, {q:'&p=' + encodeURIComponent(p)}).then(function(d){ if (!d.url) throw new Error(d.error || 'no link'); return d.url; }); }
function blob(p){ return link(p).then(function(u){ return fetch(u); }).then(function(r){ if (!r.ok) throw new Error('download failed'); return r.blob(); }); }
/* PNG DPI (pHYs) so artwork keeps its real print size */
function pngDpi(buf){ var u = new Uint8Array(buf); if (u[0] !== 0x89 || u[1] !== 0x50) return 0; var p = 8, dv = new DataView(buf); while (p + 8 < u.length){ var len = dv.getUint32(p), t = String.fromCharCode(u[p + 4], u[p + 5], u[p + 6], u[p + 7]); if (t === 'pHYs'){ return u[p + 16] === 1 ? Math.round(dv.getUint32(p + 8) * 0.0254) : 0; } if (t === 'IDAT') break; p += 12 + len; } return 0; }
function toCanvas(b){ return new Promise(function(res, rej){ var u = URL.createObjectURL(b), im = new Image(); im.onload = function(){ var w = im.naturalWidth || 1600, h = im.naturalHeight || 1600; if (/svg/.test(b.type) && Math.max(w, h) < 3000){ var k0 = 3000 / Math.max(w, h); w *= k0; h *= k0; } var k = Math.min(1, 6000 / Math.max(w, h)), c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u); res(c); }; im.onerror = function(){ URL.revokeObjectURL(u); rej(new Error('not an image')); }; im.src = u; }); }
function art(p){ return blob(p).then(function(b){ return b.arrayBuffer().then(function(ab){ var dpi = /\.png$/i.test(p) ? pngDpi(ab) : 0; return toCanvas(new Blob([ab], {type:b.type || (/\.svg$/i.test(p) ? 'image/svg+xml' : 'image/png')})).then(function(c){ return {canvas:c, dpi:dpi || 300, name:p.split('/').pop().replace(/\.[^.]+$/, ''), w:c.width, h:c.height, hasDpi:!!dpi}; }); }); }); }
/* thumbnails, cached on this computer */
function idb(){ return new Promise(function(res, rej){ var r = indexedDB.open('ttvault', 1); r.onupgradeneeded = function(){ r.result.createObjectStore('t'); }; r.onsuccess = function(){ res(r.result); }; r.onerror = function(){ rej(r.error); }; }); }
function tget(k){ return idb().then(function(db){ return new Promise(function(res){ var q = db.transaction('t').objectStore('t').get(k); q.onsuccess = function(){ res(q.result); }; q.onerror = function(){ res(null); }; }); }).catch(function(){ return null; }); }
function tput(k, v){ return idb().then(function(db){ db.transaction('t', 'readwrite').objectStore('t').put(v, k); }).catch(function(){}); }
var TQ = [], TB = 0;
function thumb(f){
  var k = f.p + '|' + f.m;
  return tget(k).then(function(v){ if (v) return v;
    return new Promise(function(res){ TQ.push(function(){ return art(f.p).then(function(a){ var c = a.canvas, s = 220 / Math.max(c.width, c.height), t = document.createElement('canvas'); t.width = Math.max(1, Math.round(c.width * s)); t.height = Math.max(1, Math.round(c.height * s)); var g = t.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, t.width, t.height);
      var v2 = {u:t.toDataURL('image/png'), w:a.w, h:a.h, dpi:a.hasDpi ? a.dpi : 0}; tput(k, v2); res(v2); }).catch(function(){ res(null); }); }); pump(); }); });
}
function pump(){ while (TB < 3 && TQ.length){ TB++; TQ.shift()().then(function(){ TB--; pump(); }); } }
function upload(file, col, onProg){ return new Promise(function(res){ var fd = new FormData(); fd.append('a', 'upload'); fd.append('dir', ROOT + '/' + col); fd.append('f[]', file, file.name);
  var x = new XMLHttpRequest(); x.open('POST', '/api/library.php?a=upload'); x.setRequestHeader('X-TT-Key', key());
  x.upload.onprogress = function(e){ if (e.lengthComputable && onProg) onProg(e.loaded / e.total); };
  x.onload = function(){ var d = {}; try { d = JSON.parse(x.responseText); } catch(e){ d = {error:'Server error (' + x.status + ')'}; } res(d.error ? {ok:false, error:d.error} : {ok:!!(d.saved && d.saved[0] && d.saved[0].ok), name:d.saved && d.saved[0] && d.saved[0].name}); };
  x.onerror = function(){ res({ok:false, error:'network'}); }; x.send(fd); }); }
function unzip(p){ return api('unzip', {p:p}); }
function trash(p){ return api('trash', {p:p}).then(function(d){ cache = null; return d; }); }
function move(p, col){ return api('move', {p:p, to:ROOT + '/' + col}).then(function(d){ cache = null; return d; }); }
function size(n){ if (!n) return '0 KB'; return n > 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB'; }
window.TTVAULT = {ROOT:ROOT, key:key, list:list, ensure:ensure, addCol:addCol, link:link, blob:blob, art:art, thumb:thumb, upload:upload, unzip:unzip, trash:trash, move:move, size:size, IMG:IMG};
})();
