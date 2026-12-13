/* Crown Publish: ebooks, courses, writing tools, KDP research, interiors and covers */
(function(){
'use strict';
var API = window.PUB_API || '/api/publish.php';
var $ = function(s, r){ return (r || document).querySelector(s); };
var $$ = function(s, r){ return [].slice.call((r || document).querySelectorAll(s)); };
function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
function key(){ var d = ''; try { d = sessionStorage.getItem('ttDesk') || ''; } catch(e){} return d || window.PUB_KEY || ''; }
function api(a, body){
  return fetch(API + '?a=' + a, {method: body ? 'POST' : 'GET', headers: {'X-TT-Key': key(), 'Content-Type': 'application/json'}, body: body ? JSON.stringify(body) : undefined, cache: 'no-store'})
    .then(function(r){ return r.json().catch(function(){ return {ok: false, err: 'Server error ' + r.status}; }); })
    .then(function(j){ if (j && j.err === 'locked') { showLock(); throw new Error('locked'); } return j; });
}
function gen(kind, f){ return api('gen', {kind: kind, f: f}).then(function(j){ if (!j.ok) throw new Error(j.err || 'AI error'); return j; }); }
function msg(el, t, kind){ el = typeof el === 'string' ? $(el) : el; el.className = 'msg show ' + (kind || ''); el.innerHTML = t; }
function busy(b, on, label){ if (on) { b._t = b.textContent; b.disabled = true; b.textContent = label || '✨ Working…'; } else { b.disabled = false; if (b._t) b.textContent = b._t; } }
function download(name, blob){ var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(function(){ URL.revokeObjectURL(a.href); a.remove(); }, 1500); }
function slug(s){ return String(s || 'book').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50) || 'book'; }
function copyText(t, btn){ var done = function(){ if (btn) { var o = btn.textContent; btn.textContent = '✅ Copied'; setTimeout(function(){ btn.textContent = o; }, 1800); } }; if (navigator.clipboard) navigator.clipboard.writeText(t).then(done, function(){}); }
function readImg(file){ return new Promise(function(res, rej){ var r = new FileReader(); r.onload = function(){ var i = new Image(); i.onload = function(){ res(i); }; i.onerror = rej; i.src = r.result; }; r.onerror = rej; r.readAsDataURL(file); }); }
function jsPDF(){ return window.jspdf && window.jspdf.jsPDF; }

/* ---------- lock & tabs ---------- */
function showLock(){ $('#locked').hidden = false; $$('.pane').forEach(function(p){ p.classList.remove('on'); }); }
$('#keyGo').onclick = function(){ try { sessionStorage.setItem('ttDesk', $('#keyIn').value.trim()); } catch(e){ window.PUB_KEY = $('#keyIn').value.trim(); } location.reload(); };
$$('#nav button').forEach(function(b){ b.onclick = function(){ $$('#nav button').forEach(function(x){ x.classList.toggle('on', x === b); }); $$('.pane').forEach(function(p){ p.classList.toggle('on', p.id === 't-' + b.dataset.t); }); if (b.dataset.t === 'lib') loadLib(); if (b.dataset.t === 'cover') drawCover(); if (b.dataset.t === 'sell') loadStore(); }; });
function goTab(t){ var b = $('#nav button[data-t="' + t + '"]'); if (b) b.click(); }

/* =================== EBOOK =================== */
var EB = null;
function ebF(){ return {topic: $('#eTopic').value, audience: $('#eAud').value || 'beginners', tone: $('#eTone').value, brand: $('#eBrand').value, extra: $('#eNotes').value}; }
$('#eOutline').onclick = function(){
  if (!$('#eTopic').value.trim()) { msg('#eMsg', 'Type a topic first.', 'bad'); return; }
  var b = this; busy(b, true, '✨ Planning your book…'); $('#eMsg').className = 'msg';
  var f = ebF(); f.chapters = +$('#eCh').value || 8;
  gen('ebook_outline', f).then(function(j){ var d = j.data; EB = {title: d.title || $('#eTopic').value, subtitle: d.subtitle || '', promise: d.promise || '', author: $('#eAuthor').value, chapters: (d.chapters || []).map(function(c){ return {title: c.title, summary: c.summary || '', points: (c.points || []).join('; '), text: ''}; })}; renderEbook(); msg('#eMsg', '✅ Outline ready: <b>' + EB.chapters.length + ' chapters</b>. Edit any title, then tap <b>Write all chapters</b>.', 'good'); })
   .catch(function(e){ if (e.message !== 'locked') msg('#eMsg', esc(e.message), 'bad'); }).then(function(){ busy(b, false); });
};
function renderEbook(){
  $('#eBook').hidden = false; $('#eTitle').value = EB.title; $('#eSub').value = EB.subtitle; $('#eAuthor').value = EB.author || 'Dr. Robert D. Graham';
  $('#eChs').innerHTML = EB.chapters.map(function(c, i){ return '<div class="ch" data-i="' + i + '"><h4>Chapter ' + (i + 1) + ' <span class="pill ' + (c.text ? 'p-ok' : 'p-wait') + '">' + (c.text ? Math.round(c.text.split(/\s+/).length) + ' words' : 'not written') + '</span><button class="btn ghost" data-w="' + i + '" style="padding:5px 12px;font-size:14px">✍️ Write</button><button class="btn ghost" data-x="' + i + '" style="padding:5px 12px;font-size:14px">✕</button></h4><input type="text" data-f="title" value="' + esc(c.title) + '"><input type="text" data-f="points" value="' + esc(c.points) + '" class="small" style="margin-top:6px" placeholder="Key points"><textarea data-f="text" placeholder="Chapter text appears here. You can edit it.">' + esc(c.text) + '</textarea></div>'; }).join('');
}
$('#eChs').addEventListener('input', function(e){ var ch = e.target.closest('.ch'); if (!ch) return; var f = e.target.getAttribute('data-f'); if (f) EB.chapters[+ch.getAttribute('data-i')][f] = e.target.value; });
['eTitle', 'eSub', 'eAuthor'].forEach(function(id){ $('#' + id).addEventListener('input', function(){ if (!EB) return; EB[{eTitle: 'title', eSub: 'subtitle', eAuthor: 'author'}[id]] = this.value; }); });
$('#eChs').addEventListener('click', function(e){ var w = e.target.getAttribute('data-w'), x = e.target.getAttribute('data-x'); if (w != null) writeChapter(+w, e.target).then(renderEbook); if (x != null) { EB.chapters.splice(+x, 1); renderEbook(); } });
$('#eAddCh').onclick = function(){ if (!EB) return; EB.chapters.push({title: 'New chapter', points: '', text: ''}); renderEbook(); };
function writeChapter(i, btn){
  var c = EB.chapters[i]; if (btn) busy(btn, true, '✍️ Writing…');
  var f = ebF(); f.book = EB.title; f.chapter = c.title; f.points = c.points; f.words = +$('#eWords').value || 1200; f.prev = EB.chapters.slice(Math.max(0, i - 2), i).map(function(p){ return p.title; }).join(' | ');
  return gen('ebook_chapter', f).then(function(j){ c.text = j.text.replace(/^#\s.*\n/, ''); }).catch(function(e){ msg('#eMsg', 'Chapter ' + (i + 1) + ': ' + esc(e.message), 'bad'); }).then(function(){ if (btn) busy(btn, false); });
}
$('#eWriteAll').onclick = function(){
  if (!EB) return; var b = this; busy(b, true, '✍️ Writing your book…'); var i = 0;
  (function next(){ while (i < EB.chapters.length && EB.chapters[i].text) i++; if (i >= EB.chapters.length) { busy(b, false); $('#eProg').textContent = '✅ All chapters written. Read them, then download the PDF.'; renderEbook(); return; }
    $('#eProg').textContent = 'Writing chapter ' + (i + 1) + ' of ' + EB.chapters.length + '…'; writeChapter(i).then(function(){ renderEbook(); if (!EB.chapters[i].text) { busy(b, false); return; } i++; next(); }); })();
};
function bookText(){ return EB.title + (EB.subtitle ? '\n' + EB.subtitle : '') + '\nby ' + (EB.author || '') + '\n\n' + EB.chapters.map(function(c, i){ return 'CHAPTER ' + (i + 1) + ': ' + c.title + '\n\n' + c.text; }).join('\n\n\n'); }
$('#eTxt').onclick = function(){ if (EB) download(slug(EB.title) + '.txt', new Blob([bookText()], {type: 'text/plain'})); };

/* ---------- PDF text writer (shared by ebook + course) ---------- */
function Writer(doc, W, H, m){ this.d = doc; this.W = W; this.H = H; this.m = m; this.y = m.t; this.page = 1; this.num = true; }
Writer.prototype.inner = function(){ var odd = this.page % 2 === 1; return {x: odd ? this.m.in : this.m.out, w: this.W - this.m.in - this.m.out}; };
Writer.prototype.newPage = function(){ this.footer(); this.d.addPage([this.W, this.H], this.W > this.H ? 'l' : 'p'); this.page++; this.y = this.m.t; };
Writer.prototype.footer = function(){ if (!this.num) return; this.d.setFont('times', 'normal'); this.d.setFontSize(9); this.d.setTextColor(110); this.d.text(String(this.page), this.W / 2, this.H - this.m.b / 2, {align: 'center'}); this.d.setTextColor(20); };
Writer.prototype.need = function(h){ if (this.y + h > this.H - this.m.b) this.newPage(); };
Writer.prototype.para = function(t, o){ o = o || {}; var d = this.d, size = o.size || 11, lh = size / 72 * (o.lh || 1.45), ix = this.inner(), ind = o.indent || 0;
  d.setFont(o.font || 'times', o.bold ? 'bold' : (o.italic ? 'italic' : 'normal')); d.setFontSize(size); if (o.color != null) d.setTextColor(o.color);
  var lines = d.splitTextToSize(String(t), ix.w - ind);
  for (var k = 0; k < lines.length; k++) { this.need(lh); ix = this.inner(); d.text(lines[k], o.center ? this.W / 2 : ix.x + ind, this.y + size / 72 * 0.8, o.center ? {align: 'center'} : undefined); this.y += lh; }
  this.y += o.after != null ? o.after : size / 72 * 0.5; d.setTextColor(20); };
Writer.prototype.md = function(text){ var self = this; String(text || '').split(/\n/).forEach(function(line){ var l = line.trim(); if (!l) return;
  if (/^#{1,3}\s/.test(l)) { self.need(0.6); self.y += 0.08; self.para(l.replace(/^#+\s*/, ''), {size: 13.5, bold: true, font: 'helvetica', after: 0.06}); }
  else if (/^[-*•]\s/.test(l)) self.para('•  ' + l.replace(/^[-*•]\s*/, '').replace(/\*\*/g, ''), {indent: 0.12, after: 0.04});
  else if (/^\d+[.)]\s/.test(l)) self.para(l.replace(/\*\*/g, ''), {indent: 0.12, after: 0.04});
  else self.para(l.replace(/\*\*/g, ''), {}); }); };
function sizeOf(v){ return {'6x9': [6, 9], '5.5x8.5': [5.5, 8.5], '8.5x11': [8.5, 11], 'letter-ebook': [8.5, 11], '5x8': [5, 8], '7x10': [7, 10]}[v] || [6, 9]; }
function imgData(img, maxPx){ var c = document.createElement('canvas'); var s = Math.min(1, (maxPx || 2400) / Math.max(img.width, img.height)); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', 0.92); }

$('#ePdf').onclick = function(){
  if (!EB || !jsPDF()) return; var b = this; busy(b, true, 'Building PDF…');
  var sz = sizeOf($('#eSize').value), W = sz[0], H = sz[1], f = $('#eCover').files[0];
  (f ? readImg(f) : Promise.resolve(null)).then(function(cov){
    var J = jsPDF(), doc = new J({unit: 'in', format: [W, H], orientation: 'p'});
    var words = EB.chapters.reduce(function(a, c){ return a + String(c.text || '').split(/\s+/).length; }, 0), estPages = Math.round(words / (W >= 8 ? 520 : 320)) + 6;
    var m = W >= 8 ? {in: Math.max(1, gutter(estPages) + 0.25), out: 0.9, t: 0.9, b: 0.9} : {in: gutter(estPages) + 0.25, out: 0.55, t: 0.75, b: 0.75};
    var w = new Writer(doc, W, H, m); w.num = false;
    if (cov) { var r = Math.min(W / cov.width, H / cov.height), iw = cov.width * r, ih = cov.height * r; doc.addImage(imgData(cov), 'JPEG', (W - iw) / 2, (H - ih) / 2, iw, ih); w.newPage(); }
    w.y = H * 0.32; w.para(EB.title, {size: 26, bold: true, font: 'helvetica', center: true, after: 0.2}); if (EB.subtitle) w.para(EB.subtitle, {size: 14, italic: true, center: true, after: 0.6}); w.para(EB.author || '', {size: 13, center: true});
    w.newPage(); w.y = H - m.b - 1.4; w.para('© ' + new Date().getFullYear() + ' ' + (EB.author || '') + '. All rights reserved.', {size: 9}); w.para('No part of this book may be copied without written permission, except short quotes in reviews. This book is for information only and is not legal, financial, medical or tax advice.', {size: 9});
    w.newPage(); w.para('Contents', {size: 18, bold: true, font: 'helvetica', after: 0.25}); EB.chapters.forEach(function(c, i){ w.para((i + 1) + '.  ' + c.title, {size: 11.5, after: 0.08}); });
    w.num = true;
    EB.chapters.forEach(function(c, i){ w.newPage(); w.y = m.t + 0.5; w.para('CHAPTER ' + (i + 1), {size: 10, font: 'helvetica', bold: true, color: 120, after: 0.06}); w.para(c.title, {size: 20, bold: true, font: 'helvetica', after: 0.3}); w.md(c.text || '[ADD: write this chapter]'); });
    w.footer();
    var blob = doc.output('blob'); LAST = {blob: blob, name: slug(EB.title) + '.pdf', title: EB.title, subtitle: EB.subtitle, format: 'PDF ebook'}; download(slug(EB.title) + '.pdf', blob);
  }).catch(function(e){ msg('#eMsg', 'PDF error: ' + esc(e.message), 'bad'); }).then(function(){ busy(b, false); });
};
/* ---------- EPUB (Kindle, Apple Books, Google Play) ---------- */
function xesc(s){ return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
function mdToXhtml(t){ var out = [], inList = false; String(t || '').split(/\n/).forEach(function(l){ l = l.trim(); var isLi = /^[-*•]\s|^\d+[.)]\s/.test(l); if (inList && !isLi) { out.push('</ul>'); inList = false; } if (!l) return; var tx = xesc(l.replace(/^#+\s*/, '').replace(/^[-*•]\s*/, '').replace(/^\d+[.)]\s*/, '')).replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>');
  if (/^#{1,3}\s/.test(l)) out.push('<h2>' + tx + '</h2>'); else if (isLi) { if (!inList) { out.push('<ul>'); inList = true; } out.push('<li>' + tx + '</li>'); } else out.push('<p>' + tx + '</p>'); }); if (inList) out.push('</ul>'); return out.join('\n'); }
function xpage(title, body){ return '<?xml version="1.0" encoding="UTF-8"?>\n<!DOCTYPE html>\n<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" lang="en"><head><meta charset="UTF-8"/><title>' + xesc(title) + '</title><link rel="stylesheet" type="text/css" href="style.css"/></head><body>' + body + '</body></html>'; }
function buildEpub(cover){ var Z = new window.JSZip(), id = 'urn:uuid:' + 'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g, function(){ return (Math.random() * 16 | 0).toString(16); }), now = new Date().toISOString().replace(/\.\d+Z$/, 'Z');
  Z.file('mimetype', 'application/epub+zip', {compression: 'STORE'});
  Z.file('META-INF/container.xml', '<?xml version="1.0" encoding="UTF-8"?><container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>');
  Z.file('OEBPS/style.css', 'body{font-family:serif;line-height:1.5;margin:0 5%}h1{font-size:1.6em;margin:1.5em 0 .3em;text-align:center}h2{font-size:1.2em;margin:1.2em 0 .4em}.kick{text-align:center;font-size:.8em;letter-spacing:.15em;color:#777;margin-top:2em}p{margin:0 0 .8em;text-indent:0}ul{margin:0 0 .8em 1.2em}.c{text-align:center}');
  var items = [], spine = [], nav = [];
  if (cover) { Z.file('OEBPS/cover.jpg', cover.split(',')[1], {base64: true}); Z.file('OEBPS/cover.xhtml', xpage('Cover', '<div class="c"><img src="cover.jpg" alt="Cover" style="max-width:100%;max-height:100%"/></div>')); items.push('<item id="cover-image" href="cover.jpg" media-type="image/jpeg" properties="cover-image"/>', '<item id="coverpage" href="cover.xhtml" media-type="application/xhtml+xml"/>'); spine.push('<itemref idref="coverpage"/>'); }
  Z.file('OEBPS/title.xhtml', xpage(EB.title, '<h1>' + xesc(EB.title) + '</h1>' + (EB.subtitle ? '<p class="c"><i>' + xesc(EB.subtitle) + '</i></p>' : '') + '<p class="c">' + xesc(EB.author || '') + '</p><p class="c" style="margin-top:3em;font-size:.8em">© ' + new Date().getFullYear() + ' ' + xesc(EB.author || '') + '. All rights reserved.</p>'));
  items.push('<item id="title" href="title.xhtml" media-type="application/xhtml+xml"/>'); spine.push('<itemref idref="title"/>');
  EB.chapters.forEach(function(c, i){ var f = 'ch' + (i + 1) + '.xhtml'; Z.file('OEBPS/' + f, xpage(c.title, '<p class="kick">CHAPTER ' + (i + 1) + '</p><h1>' + xesc(c.title) + '</h1>' + mdToXhtml(c.text))); items.push('<item id="ch' + (i + 1) + '" href="' + f + '" media-type="application/xhtml+xml"/>'); spine.push('<itemref idref="ch' + (i + 1) + '"/>'); nav.push('<li><a href="' + f + '">' + xesc(c.title) + '</a></li>'); });
  Z.file('OEBPS/nav.xhtml', xpage('Contents', '<nav epub:type="toc" id="toc"><h1>Contents</h1><ol>' + nav.join('') + '</ol></nav>'));
  Z.file('OEBPS/toc.ncx', '<?xml version="1.0" encoding="UTF-8"?><ncx xmlns="http://www.daisy.org/z3986/2005/ncx/" version="2005-1"><head><meta name="dtb:uid" content="' + id + '"/></head><docTitle><text>' + xesc(EB.title) + '</text></docTitle><navMap>' + EB.chapters.map(function(c, i){ return '<navPoint id="n' + (i + 1) + '" playOrder="' + (i + 1) + '"><navLabel><text>' + xesc(c.title) + '</text></navLabel><content src="ch' + (i + 1) + '.xhtml"/></navPoint>'; }).join('') + '</navMap></ncx>');
  Z.file('OEBPS/content.opf', '<?xml version="1.0" encoding="UTF-8"?><package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="bookid" xml:lang="en"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:identifier id="bookid">' + id + '</dc:identifier><dc:title>' + xesc(EB.title) + '</dc:title><dc:creator>' + xesc(EB.author || '') + '</dc:creator><dc:language>en</dc:language><meta property="dcterms:modified">' + now + '</meta>' + (cover ? '<meta name="cover" content="cover-image"/>' : '') + '</metadata><manifest><item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/><item id="ncx" href="toc.ncx" media-type="application/x-dtbncx+xml"/><item id="css" href="style.css" media-type="text/css"/>' + items.join('') + '</manifest><spine toc="ncx">' + spine.join('') + '</spine></package>');
  return Z.generateAsync({type: 'blob', mimeType: 'application/epub+zip'}); }
$('#eEpub').onclick = function(){ if (!EB || !window.JSZip) return; var b = this, f = $('#eCover').files[0]; busy(b, true, 'Building EPUB…');
  (f ? readImg(f).then(function(i){ return imgData(i, 2560); }) : Promise.resolve(null)).then(buildEpub).then(function(blob){ LAST = {blob: blob, name: slug(EB.title) + '.epub', title: EB.title, subtitle: EB.subtitle, format: 'EPUB ebook'}; download(slug(EB.title) + '.epub', blob); msg('#eMsg', '✅ EPUB ready. Upload it to KDP as a Kindle eBook, or to Apple Books and Google Play.', 'good'); })
   .catch(function(e){ msg('#eMsg', 'EPUB error: ' + esc(e.message), 'bad'); }).then(function(){ busy(b, false); }); };
$('#eSell').onclick = function(){ if (!LAST) { msg('#eMsg', 'Download the PDF or EPUB first, then tap Sell.', 'bad'); return; } openSell(LAST); };
$('#eSave').onclick = function(){ if (!EB) return; saveItem({type: 'ebook', title: EB.title, data: EB, id: EB._id}).then(function(id){ EB._id = id; msg('#eMsg', '💾 Saved to My Library.', 'good'); }); };
$('#eToKdp').onclick = function(){ if (!EB) return; $('#lTopic').value = EB.title + (EB.subtitle ? ': ' + EB.subtitle : ''); $('#lType').value = 'nonfiction book'; $('#lAud').value = $('#eAud').value; goTab('kdp'); $('#lTopic').scrollIntoView({behavior: 'smooth'}); };

/* =================== COURSE =================== */
var CO = null;
function coF(){ return {topic: $('#cTopic').value, audience: $('#cAud').value || 'beginners', tone: $('#cTone').value, brand: 'The Blueprint Academy', extra: $('#cNotes').value}; }
$('#cOutline').onclick = function(){
  if (!$('#cTopic').value.trim()) { msg('#cMsg', 'Type a course topic first.', 'bad'); return; }
  var b = this; busy(b, true, '✨ Designing your course…'); var f = coF(); f.modules = +$('#cMods').value || 5;
  gen('course_outline', f).then(function(j){ var d = j.data; CO = {title: d.title, subtitle: d.subtitle || '', outcome: d.outcome || '', modules: (d.modules || []).map(function(m){ return {title: m.title, goal: m.goal || '', lessons: (m.lessons || []).map(function(l){ return {title: l.title, summary: l.summary || '', body: null}; })}; })}; renderCourse(); msg('#cMsg', '✅ Course outline ready. Tap <b>Write all lessons</b>.', 'good'); })
   .catch(function(e){ if (e.message !== 'locked') msg('#cMsg', esc(e.message), 'bad'); }).then(function(){ busy(b, false); });
};
function renderCourse(){
  $('#cCourse').hidden = false; $('#cTitle').value = CO.title; $('#cSub').value = CO.subtitle; $('#cOutcome').textContent = CO.outcome ? 'Outcome: ' + CO.outcome : '';
  $('#cMods2').innerHTML = CO.modules.map(function(m, mi){ return '<div class="ch"><h4>Module ' + (mi + 1) + ': ' + esc(m.title) + '</h4><p class="small">' + esc(m.goal) + '</p>' + m.lessons.map(function(l, li){ return '<div style="border-top:1px solid #eee;padding:8px 0"><b>' + (mi + 1) + '.' + (li + 1) + ' ' + esc(l.title) + '</b> <span class="pill ' + (l.body ? 'p-ok' : 'p-wait') + '">' + (l.body ? 'written' : 'not written') + '</span> <button class="btn ghost" data-l="' + mi + '.' + li + '" style="padding:4px 10px;font-size:13px">' + (l.body ? '👁 View' : '✍️ Write') + '</button>' + (l.open && l.body ? '<div class="out" style="margin-top:8px">' + esc(l.body.script || '') + '\n\nKEY POINTS\n' + esc((l.body.keypoints || []).map(function(k){ return '• ' + k; }).join('\n')) + '\n\nWORKSHEET\n' + esc((l.body.worksheet || []).map(function(k, n){ return (n + 1) + '. ' + k; }).join('\n')) + '\n\nQUIZ\n' + esc((l.body.quiz || []).map(function(q, n){ return (n + 1) + '. ' + q.q + '\n' + (q.options || []).map(function(o, k){ return '   ' + 'ABCD'[k] + ') ' + o + (k === q.answer ? '  ✔' : ''); }).join('\n'); }).join('\n')) + '</div>' : '') + '</div>'; }).join('') + '</div>'; }).join('');
}
['cTitle', 'cSub'].forEach(function(id){ $('#' + id).addEventListener('input', function(){ if (CO) CO[id === 'cTitle' ? 'title' : 'subtitle'] = this.value; }); });
function writeLesson(mi, li){ var l = CO.modules[mi].lessons[li], f = coF(); f.course = CO.title; f.lesson = l.title + ' (module: ' + CO.modules[mi].title + ')'; return gen('lesson', f).then(function(j){ l.body = j.data; }); }
$('#cMods2').addEventListener('click', function(e){ var k = e.target.getAttribute('data-l'); if (!k) return; var p = k.split('.'), l = CO.modules[+p[0]].lessons[+p[1]]; if (l.body) { l.open = !l.open; renderCourse(); return; } busy(e.target, true, '✍️…'); writeLesson(+p[0], +p[1]).then(function(){ l.open = true; renderCourse(); }).catch(function(er){ msg('#cMsg', esc(er.message), 'bad'); busy(e.target, false); }); });
$('#cWriteAll').onclick = function(){ if (!CO) return; var b = this, list = []; CO.modules.forEach(function(m, mi){ m.lessons.forEach(function(l, li){ if (!l.body) list.push([mi, li]); }); }); var n = 0, tot = list.length; busy(b, true, '✍️ Writing lessons…');
  (function next(){ if (!list.length) { busy(b, false); $('#cProg').textContent = '✅ All lessons written.'; renderCourse(); return; } var x = list.shift(); $('#cProg').textContent = 'Lesson ' + (++n) + ' of ' + tot + '…'; writeLesson(x[0], x[1]).then(function(){ renderCourse(); next(); }).catch(function(e){ busy(b, false); msg('#cMsg', esc(e.message), 'bad'); }); })(); };
$('#cScripts').onclick = function(){ if (!CO) return; var t = CO.title + '\n' + CO.subtitle + '\n\n' + CO.modules.map(function(m, mi){ return 'MODULE ' + (mi + 1) + ': ' + m.title + '\n\n' + m.lessons.map(function(l, li){ return 'LESSON ' + (mi + 1) + '.' + (li + 1) + ': ' + l.title + '\n\n' + (l.body ? l.body.script : '[not written yet]'); }).join('\n\n'); }).join('\n\n\n'); download(slug(CO.title) + '-video-scripts.txt', new Blob([t], {type: 'text/plain'})); };
$('#cPdf').onclick = function(){ if (!CO || !jsPDF()) return; var J = jsPDF(), W = 8.5, H = 11, doc = new J({unit: 'in', format: [W, H]}), m = {in: 0.9, out: 0.9, t: 0.9, b: 0.9}, w = new Writer(doc, W, H, m); w.num = false;
  w.y = 3.2; w.para(CO.title, {size: 28, bold: true, font: 'helvetica', center: true, after: 0.2}); if (CO.subtitle) w.para(CO.subtitle, {size: 14, italic: true, center: true, after: 0.3}); w.para('Student Workbook', {size: 13, center: true, after: 0.1}); w.para('The Blueprint Academy', {size: 12, center: true, color: 110});
  w.num = true;
  CO.modules.forEach(function(md, mi){ w.newPage(); w.para('MODULE ' + (mi + 1), {size: 10, bold: true, font: 'helvetica', color: 120, after: 0.05}); w.para(md.title, {size: 20, bold: true, font: 'helvetica', after: 0.15}); if (md.goal) w.para('Goal: ' + md.goal, {italic: true, after: 0.25});
    md.lessons.forEach(function(l, li){ w.need(1.2); w.para((mi + 1) + '.' + (li + 1) + '  ' + l.title, {size: 14, bold: true, font: 'helvetica', after: 0.08}); if (!l.body) { w.para('[Lesson not written yet]', {italic: true}); return; }
      w.para('Key points', {size: 11, bold: true, font: 'helvetica', after: 0.04}); (l.body.keypoints || []).forEach(function(k){ w.para('•  ' + k, {indent: 0.12, after: 0.03}); });
      w.y += 0.1; w.para('Your turn', {size: 11, bold: true, font: 'helvetica', after: 0.04}); (l.body.worksheet || []).forEach(function(k, n){ w.para((n + 1) + '. ' + k, {after: 0.05}); for (var z = 0; z < 3; z++) { w.need(0.32); var ix = w.inner(); w.y += 0.3; doc.setDrawColor(190); doc.setLineWidth(0.008); doc.line(ix.x, w.y, ix.x + ix.w, w.y); } w.y += 0.12; });
      w.y += 0.1; w.para('Quick quiz', {size: 11, bold: true, font: 'helvetica', after: 0.04}); (l.body.quiz || []).forEach(function(q, n){ w.para((n + 1) + '. ' + q.q, {after: 0.03}); (q.options || []).forEach(function(o, k){ w.para('○  ' + 'ABCD'[k] + ')  ' + o, {indent: 0.2, after: 0.02}); }); w.y += 0.06; });
      w.y += 0.2; });
  });
  w.newPage(); w.para('Answer key', {size: 18, bold: true, font: 'helvetica', after: 0.2}); CO.modules.forEach(function(md, mi){ md.lessons.forEach(function(l, li){ if (l.body && l.body.quiz) w.para((mi + 1) + '.' + (li + 1) + '  ' + l.body.quiz.map(function(q, n){ return (n + 1) + ':' + 'ABCD'[q.answer || 0]; }).join('   '), {after: 0.05}); }); });
  w.footer(); var blob = doc.output('blob'); LAST = {blob: blob, name: slug(CO.title) + '-workbook.pdf', title: CO.title, subtitle: CO.subtitle, format: 'Course workbook PDF'}; download(slug(CO.title) + '-workbook.pdf', blob); };
$('#cSave').onclick = function(){ if (!CO) return; saveItem({type: 'course', title: CO.title, data: CO, id: CO._id}).then(function(id){ CO._id = id; msg('#cMsg', '💾 Saved to My Library.', 'good'); }); };

/* =================== WRITING TOOLS =================== */
var TOOLS = [
 ['📧 Email writer', 'Write a short, warm email for this goal. Include a subject line at the top.'],
 ['🔁 Follow-up email', 'Write a polite follow-up email for someone who has not replied. Include a subject line.'],
 ['📰 Newsletter', 'Write a short newsletter with a headline, 3 short sections and a call to action.'],
 ['📱 Social captions', 'Write 5 social media captions with emojis and 5 relevant hashtags each.'],
 ['#️⃣ Hashtags', 'Give 30 relevant hashtags grouped into big, medium and small reach.'],
 ['🛍 Product description', 'Write a product description: a hook, 4 benefit bullets, details, and a call to action.'],
 ['🏷 Etsy / Shopify listing', 'Write a store listing: SEO title under 140 characters, description, and 13 tags under 20 characters each.'],
 ['💡 Slogans & taglines', 'Write 15 short slogans or taglines. Mix bold, faith-friendly and fun.'],
 ['👕 Shirt sayings', 'Write 20 short shirt sayings (under 6 words each) that would sell well.'],
 ['🎬 Video script', 'Write a 60-second video script for Reels or TikTok with a 3-second hook, scenes and on-screen text.'],
 ['🎙 YouTube script', 'Write a 6 to 8 minute YouTube script with hook, intro, sections and call to action.'],
 ['📝 Blog post', 'Write an SEO blog post of about 900 words with ## headings and a short FAQ at the end.'],
 ['🗂 Outline', 'Create a clear outline with sections and bullet points.'],
 ['🏆 Sales page', 'Write a sales page: headline, problem, solution, benefits, what is included, FAQ and call to action. Use [ADD] for price and proof.'],
 ['📣 Ad copy', 'Write 5 Facebook and Instagram ads: primary text, headline and description for each.'],
 ['🎯 Lead magnet ideas', 'Give 10 free lead magnet ideas (checklists, guides, templates) that would build an email list for this topic.'],
 ['👤 Bio', 'Write a short bio (60 words) and a long bio (150 words) in third person.'],
 ['📢 Press release', 'Write a press release with headline, dateline placeholder, body, quote placeholder and About section.'],
 ['🤝 Partnership letter', 'Write a partnership letter to a church, school or nonprofit leader.'],
 ['🙏 Devotional', 'Write a short devotional with a Bible verse reference (KJV), a reflection and a prayer.'],
 ['❓ FAQ', 'Write 10 frequently asked questions with clear answers.'],
 ['✍️ Rewrite', 'Rewrite the text to be clearer, warmer and more persuasive. Keep the meaning.'],
 ['📏 Shorten', 'Make the text about half as long without losing the key points.'],
 ['📐 Expand', 'Expand the text with more detail, examples and steps.'],
 ['🧾 Summarize', 'Summarize the text in 5 bullet points and one sentence.'],
 ['✅ Fix grammar', 'Fix spelling, grammar and punctuation. Keep the voice. Return only the fixed text.'],
 ['🎭 Change tone', 'Rewrite the text in the selected tone.'],
 ['🌎 Translate to Spanish', 'Translate the text into natural Spanish.'],
 ['🔤 Title generator', 'Give 15 strong titles, from safe to bold.'],
 ['📞 Phone script', 'Write a short, friendly phone script with an opener, 3 questions, objection answers and a close.']
];
var curTool = null, lastTool = null;
function renderTools(){ var q = $('#tSearch').value.toLowerCase(); $('#tList').innerHTML = TOOLS.map(function(t, i){ return (!q || t[0].toLowerCase().indexOf(q) > -1 || t[1].toLowerCase().indexOf(q) > -1) ? '<button data-t="' + i + '"' + (curTool === i ? ' class="on"' : '') + '>' + t[0] + '</button>' : ''; }).join(''); }
$('#tSearch').addEventListener('input', renderTools);
$('#tList').onclick = function(e){ var i = e.target.getAttribute('data-t'); if (i == null) return; curTool = +i; renderTools(); $('#tName').textContent = TOOLS[curTool][0]; $('#tDesc').textContent = TOOLS[curTool][1]; $('#tTopic').focus(); };
function runTool(again){ if (curTool == null) { $('#tOut').textContent = 'Pick a tool first.'; return; } var b = $('#tGo'); busy(b, true, '✨ Writing…');
  gen('tool', {tool: TOOLS[curTool][0].replace(/^\S+\s/, ''), instr: TOOLS[curTool][1] + (again ? ' Give a fresh, different version.' : ''), text: $('#tText').value, topic: $('#tTopic').value, brand: $('#tBrand').value, tone: $('#tTone').value, audience: 'customers'})
   .then(function(j){ $('#tOut').textContent = j.text; }).catch(function(e){ if (e.message !== 'locked') $('#tOut').textContent = '⚠ ' + e.message; }).then(function(){ busy(b, false); }); }
$('#tGo').onclick = function(){ runTool(false); }; $('#tAgain').onclick = function(){ runTool(true); };
$('#tCopy').onclick = function(){ copyText($('#tOut').textContent, this); };
renderTools();

/* =================== KDP =================== */
$('#kIdeas').onclick = function(){ var t = $('#kTopic').value.trim(); if (!t) { msg('#kMsg', 'Type a niche first.', 'bad'); return; } var b = this; busy(b, true, '🔎 Researching…'); $('#kAmz').href = 'https://www.amazon.com/s?k=' + encodeURIComponent(t) + '&i=stripbooks';
  gen('kdp_niche', {topic: t, audience: $('#kAud').value}).then(function(j){ var ideas = j.data.ideas || []; msg('#kMsg', '✅ ' + ideas.length + ' ideas. Tap <b>Check on Amazon</b> to see real competition before you build.', 'good');
    $('#kList').innerHTML = ideas.map(function(d, i){ return '<div class="idea"><b>' + esc(d.title) + '</b><div class="small">' + esc(d.subtitle || '') + '</div><p style="margin:6px 0"><span class="pill">' + esc(d.type) + '</span> <span class="pill">demand: ' + esc(d.demand) + '</span> <span class="pill">competition: ' + esc(d.competition) + '</span></p><div class="small">' + esc(d.buyer) + '</div><div class="small" style="margin-top:4px"><b>Our angle:</b> ' + esc(d.angle) + '</div><div class="small" style="margin-top:4px"><b>Keywords:</b> ' + esc((d.keywords || []).join(' · ')) + '</div><div class="bar"><a class="btn ghost" style="padding:6px 12px;font-size:14px" target="_blank" rel="noopener" href="https://www.amazon.com/s?k=' + encodeURIComponent(d.title) + '&i=stripbooks">Check on Amazon</a><button class="btn" style="padding:6px 12px;font-size:14px" data-use="' + i + '">Use this</button></div></div>'; }).join('');
    $('#kList')._ideas = ideas; }).catch(function(e){ if (e.message !== 'locked') msg('#kMsg', esc(e.message), 'bad'); }).then(function(){ busy(b, false); }); };
$('#kList').onclick = function(e){ var i = e.target.getAttribute('data-use'); if (i == null) return; var d = this._ideas[+i]; $('#lTopic').value = d.title + (d.subtitle ? ': ' + d.subtitle : ''); $('#lAud').value = d.buyer || ''; var t = (d.type || '').toLowerCase(); $$('#lType option').forEach(function(o){ if (t.indexOf(o.value) > -1) $('#lType').value = o.value; });
  $('#iTitle').value = d.title; $('#vTitle').value = d.title; $('#vSub').value = d.subtitle || ''; var map = {prayer: 'prayer', gratitude: 'gratitude', planner: 'planner', log: 'log', coloring: 'coloring', habit: 'habit'}; Object.keys(map).forEach(function(k){ if (t.indexOf(k) > -1) $('#iType').value = map[k]; }); iTypeUi(); $('#lTopic').scrollIntoView({behavior: 'smooth'}); };
var LISTING = null;
$('#lGo').onclick = function(){ var t = $('#lTopic').value.trim(); if (!t) { $('#lOut').innerHTML = '<p class="small">Type a book topic first.</p>'; return; } var b = this; busy(b, true, '✨ Writing listing…');
  gen('kdp_listing', {topic: t + ' (' + $('#lType').value + ')', audience: $('#lAud').value || 'readers'}).then(function(j){ LISTING = j.data; LISTING._topic = t; renderListing(); }).catch(function(e){ if (e.message !== 'locked') $('#lOut').innerHTML = '<p class="msg show bad">' + esc(e.message) + '</p>'; }).then(function(){ busy(b, false); }); };
function field(label, val, n){ return '<h3>' + label + (n ? ' <span class="small">(' + n + ')</span>' : '') + '</h3><div class="out" style="min-height:0">' + esc(val) + '</div><div class="bar"><button class="btn ghost" data-copy="' + esc(val) + '" style="padding:6px 12px;font-size:14px">📋 Copy</button></div>'; }
function renderListing(){ var L = LISTING; var kw = (L.keywords || []).slice(0, 7);
  $('#lOut').innerHTML = field('Title', L.title || '', (L.title || '').length + ' characters') + field('Subtitle', L.subtitle || '', ((L.title || '') + (L.subtitle || '')).length + ' of 200 characters with title') + field('Description (paste into KDP)', L.description_html || '') + field('7 backend keywords', kw.join('\n'), kw.filter(function(k){ return k.length > 50; }).length ? '⚠ one is over 50 characters' : 'each under 50 characters') + field('Categories', (L.categories || []).join('\n')) + field('Back cover text', L.back_cover || '') + field('Author bio', L.author_bio || '');
  if (L.back_cover) $('#vBack').value = L.back_cover; if (L.title) $('#vTitle').value = L.title; if (L.subtitle) $('#vSub').value = L.subtitle; }
$('#lOut').onclick = function(e){ var c = e.target.getAttribute('data-copy'); if (c != null) copyText(c, e.target); };
$('#lSave').onclick = function(){ if (!LISTING) return; saveItem({type: 'listing', title: LISTING.title || LISTING._topic, data: LISTING, id: LISTING._id}).then(function(id){ LISTING._id = id; $('#lSave').textContent = '✅ Saved'; setTimeout(function(){ $('#lSave').textContent = '💾 Save to library'; }, 1800); }); };
var CHK = ['Interior PDF made at the right trim size (📄 Interiors)', 'Page count is between 24 and 828 and even', 'Cover PDF made with the same trim size, page count and paper (🎨 Covers)', 'Title and subtitle match on cover and listing', 'Description, 7 keywords and 2–3 categories ready (📝 Listing Writer)', 'AI content disclosed in KDP if any text or images were AI-generated (Amazon asks this)', 'Ordered a proof copy and checked it before going live', 'Price set so royalty covers printing cost', 'Pressed Publish on kdp.amazon.com'];
$('#kChk').innerHTML = CHK.map(function(c, i){ var on = false; try { on = localStorage.getItem('pubChk' + i) === '1'; } catch(e){} return '<li><label style="font-weight:600;font-size:17px;color:var(--ink)"><input type="checkbox" data-c="' + i + '"' + (on ? ' checked' : '') + '>' + esc(c) + '</label></li>'; }).join('');
$('#kChk').onchange = function(e){ var i = e.target.getAttribute('data-c'); try { localStorage.setItem('pubChk' + i, e.target.checked ? '1' : '0'); } catch(x){} };

/* =================== INTERIORS =================== */
function trimOf(v){ return {'6x9': [6, 9], '5x8': [5, 8], '5.5x8.5': [5.5, 8.5], '7x10': [7, 10], '8.5x11': [8.5, 11]}[v] || [6, 9]; }
function gutter(p){ return p <= 150 ? 0.375 : p <= 300 ? 0.5 : p <= 500 ? 0.625 : p <= 700 ? 0.75 : 0.875; }
function iTypeUi(){ var t = $('#iType').value; $('#iColsBox').hidden = t !== 'log'; $('#iImgsBox').hidden = t !== 'coloring'; $('#iWordsBox').hidden = t !== 'wordsearch'; $('#iLevelBox').hidden = t !== 'sudoku'; $('#iSeedBox').hidden = ['wordsearch', 'sudoku', 'maze'].indexOf(t) < 0; }
$('#iType').onchange = iTypeUi; iTypeUi();
/* painter: same drawing code for PDF and canvas preview */
function PdfPainter(doc){ this.d = doc; }
PdfPainter.prototype = {
  line: function(x1, y1, x2, y2, g, w){ this.d.setDrawColor(g == null ? 150 : g); this.d.setLineWidth(w || 0.008); this.d.line(x1, y1, x2, y2); },
  rect: function(x, y, w, h, g, lw){ this.d.setDrawColor(g == null ? 120 : g); this.d.setLineWidth(lw || 0.01); this.d.rect(x, y, w, h); },
  fill: function(x, y, w, h, g){ this.d.setFillColor(g == null ? 225 : g); this.d.rect(x, y, w, h, 'F'); },
  dot: function(x, y, r, g){ this.d.setFillColor(g == null ? 140 : g); this.d.circle(x, y, r, 'F'); },
  text: function(s, x, y, size, o){ o = o || {}; this.d.setFont(o.font || 'helvetica', o.bold ? 'bold' : 'normal'); this.d.setFontSize(size); this.d.setTextColor(o.g == null ? 40 : o.g); this.d.text(String(s), x, y, o.center ? {align: 'center'} : undefined); },
  img: function(im, x, y, w, h){ this.d.addImage(imgData(im, 3000), 'JPEG', x, y, w, h); }
};
function CanPainter(ctx, s){ this.c = ctx; this.s = s; }
CanPainter.prototype = {
  line: function(x1, y1, x2, y2, g, w){ var c = this.c, s = this.s; g = g == null ? 150 : g; c.strokeStyle = 'rgb(' + g + ',' + g + ',' + g + ')'; c.lineWidth = Math.max(0.5, (w || 0.008) * s); c.beginPath(); c.moveTo(x1 * s, y1 * s); c.lineTo(x2 * s, y2 * s); c.stroke(); },
  fill: function(x, y, w, h, g){ g = g == null ? 225 : g; this.c.fillStyle = 'rgb(' + g + ',' + g + ',' + g + ')'; this.c.fillRect(x * this.s, y * this.s, w * this.s, h * this.s); },
  rect: function(x, y, w, h, g, lw){ var c = this.c, s = this.s; g = g == null ? 120 : g; c.strokeStyle = 'rgb(' + g + ',' + g + ',' + g + ')'; c.lineWidth = Math.max(0.6, (lw || 0.01) * s); c.strokeRect(x * s, y * s, w * s, h * s); },
  dot: function(x, y, r, g){ var c = this.c, s = this.s; g = g == null ? 140 : g; c.fillStyle = 'rgb(' + g + ',' + g + ',' + g + ')'; c.beginPath(); c.arc(x * s, y * s, Math.max(0.6, r * s), 0, 7); c.fill(); },
  text: function(str, x, y, size, o){ o = o || {}; var c = this.c, s = this.s, g = o.g == null ? 40 : o.g; c.fillStyle = 'rgb(' + g + ',' + g + ',' + g + ')'; c.font = (o.bold ? 'bold ' : '') + (size / 72 * s) + 'px ' + (o.font === 'times' ? 'Georgia,serif' : 'Helvetica,Arial,sans-serif'); c.textAlign = o.center ? 'center' : 'left'; c.fillText(String(str), x * s, y * s); },
  img: function(im, x, y, w, h){ this.c.drawImage(im, x * this.s, y * this.s, w * this.s, h * this.s); }
};
function linesIn(P, x, y, w, bottom, gap){ for (var yy = y + gap; yy <= bottom + 0.001; yy += gap) P.line(x, yy, x + w, yy, 170); }
function sections(P, x, y, w, bottom, list, date){ var cur = y; if (date) { P.text('Date: ______________________', x, cur + 0.12, 10, {g: 70}); cur += 0.38; }
  var total = list.reduce(function(a, s){ return a + s[1]; }, 0), avail = bottom - cur - list.length * 0.32, gap = Math.min(0.34, Math.max(0.26, avail / total));
  list.forEach(function(s){ P.text(s[0], x, cur + 0.16, 10.5, {bold: true, g: 50}); cur += 0.22; for (var i = 0; i < s[1]; i++) { cur += gap; if (cur > bottom) return; P.line(x, cur, x + w, cur, 170); } cur += 0.12; }); }
function drawInterior(P, pi, o){ // pi = page index (0-based), page number pi+1
  var W = o.W, H = o.H, odd = (pi % 2) === 0, g = gutter(o.pages), out = 0.5, top = 0.55, bot = 0.6;
  var x = odd ? g + 0.125 : out, w = W - g - 0.125 - out, y = top, bottom = H - bot;
  if (o.plan && pi > 0) { drawPuzzlePage(P, pi, o, x, y, w, bottom); return; }
  if (pi === 0) { P.text(o.title, W / 2, H * 0.36, 24, {bold: true, center: true, g: 20}); if (o.head) P.text(o.head, W / 2, H * 0.36 + 0.45, 12, {center: true, g: 90}); P.text('This book belongs to', W / 2, H * 0.62, 11, {center: true, g: 90}); P.line(W / 2 - 1.5, H * 0.62 + 0.5, W / 2 + 1.5, H * 0.62 + 0.5, 120); return; }
  if (o.type === 'coloring') { if (pi % 2 === 1) return; var im = o.imgs.length ? o.imgs[((pi / 2) - 1) % o.imgs.length | 0] : null; if (!im) { P.text('[your coloring image]', W / 2, H / 2, 12, {center: true, g: 150}); return; } var r = Math.min(w / im.width, (bottom - y) / im.height), iw = im.width * r, ih = im.height * r; P.img(im, x + (w - iw) / 2, y + (bottom - y - ih) / 2, iw, ih); return; }
  if (o.head) { P.text(o.head, x + w / 2, y + 0.1, 8.5, {center: true, g: 130}); y += 0.3; }
  P.text(String(pi + 1), W / 2, H - 0.3, 8, {center: true, g: 130});
  switch (o.type) {
    case 'lined': linesIn(P, x, y, w, bottom, 0.3125); break;
    case 'dot': for (var yy = y + 0.1; yy <= bottom; yy += 0.25) for (var xx = x; xx <= x + w + 0.001; xx += 0.25) P.dot(xx, yy, 0.012); break;
    case 'grid': for (var gy = y; gy <= bottom + 0.001; gy += 0.25) P.line(x, gy, x + w, gy, 200, 0.006); for (var gx = x; gx <= x + w + 0.001; gx += 0.25) P.line(gx, y, gx, bottom - ((bottom - y) % 0.25), 200, 0.006); break;
    case 'sketch': P.rect(x, y, w, bottom - y, 150); break;
    case 'prayer': sections(P, x, y, w, bottom, [['Scripture', 2], ['Today I am praying for', 5], ['I am thankful for', 3], ['What God is showing me', 3], ['Answered prayer', 2]], true); break;
    case 'gratitude': sections(P, x, y, w, bottom, [['Today I am grateful for', 3], ['Something good that happened', 3], ['How I can bless someone', 2], ['My affirmation', 2], ['Tomorrow I will', 2]], true); break;
    case 'bible': sections(P, x, y, w, bottom, [['Passage', 1], ['What does it say?', 4], ['What does it mean?', 4], ['How will I apply it?', 3], ['My prayer', 3]], true); break;
    case 'planner': P.text('Week of ____________________', x, y + 0.14, 11, {bold: true, g: 40}); var days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday', 'Notes'], bh = (bottom - y - 0.3) / 8;
      days.forEach(function(dn, k){ var by = y + 0.3 + k * bh; P.rect(x, by, w, bh - 0.04, 170, 0.008); P.text(dn, x + 0.06, by + 0.16, 8.5, {bold: true, g: 60}); }); break;
    case 'habit': P.text('Month ____________________', x, y + 0.14, 11, {bold: true, g: 40}); var rows = 12, cols = 31, top2 = y + 0.35, lab = Math.min(1.4, w * 0.3), cw = (w - lab) / cols, rh = (bottom - top2) / (rows + 1);
      for (var c = 0; c < cols; c++) P.text(String(c + 1), x + lab + c * cw + cw / 2, top2 + rh * 0.65, Math.min(6.5, cw * 72 * 0.7), {center: true, g: 90});
      for (var r2 = 0; r2 <= rows + 1; r2++) P.line(x, top2 + r2 * rh, x + w, top2 + r2 * rh, 180, 0.006); for (var c2 = 0; c2 <= cols; c2++) P.line(x + lab + c2 * cw, top2, x + lab + c2 * cw, top2 + (rows + 1) * rh, 200, 0.005); P.line(x, top2, x, top2 + (rows + 1) * rh, 180, 0.006); P.text('Habit', x + 0.05, top2 + rh * 0.65, 8, {bold: true, g: 60}); break;
    case 'log': var cols2 = o.cols.length ? o.cols : ['Date', 'Notes'], hh = 0.32, cw2 = w / cols2.length; cols2.forEach(function(cn, k){ P.text(cn, x + k * cw2 + 0.05, y + 0.2, 8.5, {bold: true, g: 50}); }); P.line(x, y + 0.3, x + w, y + 0.3, 90, 0.01);
      for (var ly = y + 0.3 + hh; ly <= bottom; ly += hh) P.line(x, ly, x + w, ly, 185); for (var k2 = 1; k2 < cols2.length; k2++) P.line(x + k2 * cw2, y, x + k2 * cw2, bottom, 205, 0.006); break;
  }
}
/* ---------- puzzle books ---------- */
function rng(seed){ var a = seed >>> 0; return function(){ a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function makeWordSearch(words, n, R){ var g = [], i, j, dirs = [[0,1],[1,0],[1,1],[-1,1],[0,-1],[-1,0],[-1,-1],[1,-1]], placed = [];
  for (i = 0; i < n; i++) { g.push([]); for (j = 0; j < n; j++) g[i].push(''); }
  words.map(function(w){ return w.toUpperCase().replace(/[^A-Z]/g, ''); }).filter(function(w){ return w.length >= 3 && w.length <= n; }).sort(function(a, b){ return b.length - a.length; }).forEach(function(w){
    for (var tries = 0; tries < 300; tries++) { var d = dirs[Math.floor(R() * (tries < 150 ? 4 : 8))], r = Math.floor(R() * n), c = Math.floor(R() * n), ok = true;
      for (var k = 0; k < w.length; k++) { var rr = r + d[0] * k, cc = c + d[1] * k; if (rr < 0 || cc < 0 || rr >= n || cc >= n || (g[rr][cc] && g[rr][cc] !== w[k])) { ok = false; break; } }
      if (ok) { for (k = 0; k < w.length; k++) g[r + d[0] * k][c + d[1] * k] = w[k]; placed.push({w: w, r: r, c: c, d: d}); return; } } });
  var AB = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'; for (i = 0; i < n; i++) for (j = 0; j < n; j++) if (!g[i][j]) g[i][j] = AB[Math.floor(R() * 26)];
  return {grid: g, placed: placed}; }
function sudokuSolve(b, count, R){ var idx = b.indexOf(0); if (idx < 0) return 1; var r = Math.floor(idx / 9), c = idx % 9, nums = [1,2,3,4,5,6,7,8,9], total = 0;
  if (R) for (var i = 8; i > 0; i--) { var j = Math.floor(R() * (i + 1)), t = nums[i]; nums[i] = nums[j]; nums[j] = t; }
  for (var k = 0; k < 9; k++) { var v = nums[k], ok = true; for (var z = 0; z < 9; z++) { if (b[r * 9 + z] === v || b[z * 9 + c] === v) { ok = false; break; } var br = 3 * Math.floor(r / 3) + Math.floor(z / 3), bc = 3 * Math.floor(c / 3) + z % 3; if (b[br * 9 + bc] === v) { ok = false; break; } }
    if (!ok) continue; b[idx] = v; total += sudokuSolve(b, count, R); if (!count && total) return total; if (total >= 2) { b[idx] = 0; return total; } b[idx] = 0; }
  return total; }
function makeSudoku(level, R){ var full = []; for (var i = 0; i < 81; i++) full.push(0); (function fill(b){ var idx = b.indexOf(0); if (idx < 0) return true; var r = Math.floor(idx / 9), c = idx % 9, nums = [1,2,3,4,5,6,7,8,9]; for (var i = 8; i > 0; i--) { var j = Math.floor(R() * (i + 1)), t = nums[i]; nums[i] = nums[j]; nums[j] = t; }
    for (var k = 0; k < 9; k++) { var v = nums[k], ok = true; for (var z = 0; z < 9; z++) { var br = 3 * Math.floor(r / 3) + Math.floor(z / 3), bc = 3 * Math.floor(c / 3) + z % 3; if (b[r * 9 + z] === v || b[z * 9 + c] === v || b[br * 9 + bc] === v) { ok = false; break; } } if (ok) { b[idx] = v; if (fill(b)) return true; b[idx] = 0; } } return false; })(full);
  var puz = full.slice(), order = []; for (i = 0; i < 81; i++) order.push(i); for (i = 80; i > 0; i--) { var j = Math.floor(R() * (i + 1)), t = order[i]; order[i] = order[j]; order[j] = t; }
  var target = {easy: 38, medium: 47, hard: 53}[level] || 45, removed = 0;
  for (i = 0; i < 81 && removed < target; i++) { var p = order[i], keep = puz[p]; puz[p] = 0; if (sudokuSolve(puz.slice(), true) !== 1) puz[p] = keep; else removed++; }
  return {puz: puz, sol: full}; }
function makeMaze(cols, rows, R){ var cells = [], i, stack = [[0, 0]]; for (i = 0; i < cols * rows; i++) cells.push({n: 1, e: 1, s: 1, w: 1, v: 0}); cells[0].v = 1;
  while (stack.length) { var cur = stack[stack.length - 1], x = cur[0], y = cur[1], nb = []; [[0, -1, 'n', 's'], [1, 0, 'e', 'w'], [0, 1, 's', 'n'], [-1, 0, 'w', 'e']].forEach(function(d){ var nx = x + d[0], ny = y + d[1]; if (nx >= 0 && ny >= 0 && nx < cols && ny < rows && !cells[ny * cols + nx].v) nb.push([nx, ny, d[2], d[3]]); });
    if (!nb.length) { stack.pop(); continue; } var n = nb[Math.floor(R() * nb.length)]; cells[y * cols + x][n[2]] = 0; cells[n[1] * cols + n[0]][n[3]] = 0; cells[n[1] * cols + n[0]].v = 1; stack.push([n[0], n[1]]); }
  var prev = {}, q = [0], seen = {0: 1}; while (q.length) { var c = q.shift(); if (c === cols * rows - 1) break; var cx = c % cols, cy = Math.floor(c / cols), cl = cells[c]; [[!cl.n, c - cols], [!cl.s, c + cols], [!cl.e, c + 1], [!cl.w, c - 1]].forEach(function(o2){ if (o2[0] && !seen[o2[1]]) { seen[o2[1]] = 1; prev[o2[1]] = c; q.push(o2[1]); } }); }
  var path = [], at = cols * rows - 1; while (at !== undefined) { path.unshift(at); at = prev[at]; if (at === 0) { path.unshift(0); break; } }
  cells[0].w = 0; cells[cols * rows - 1].e = 0; return {cols: cols, rows: rows, cells: cells, path: path}; }
var DEFAULT_WS = 'Faith Words: FAITH, HOPE, LOVE, GRACE, MERCY, PEACE, JOY, PRAYER, BLESSED, CHOSEN, REDEEMED, FORGIVEN, PSALM, GOSPEL\nFruit of the Spirit: LOVE, JOY, PEACE, PATIENCE, KINDNESS, GOODNESS, FAITHFUL, GENTLE, CONTROL, SPIRIT, FRUIT, VINE, GROW, ABIDE';
function wordLists(){ return ($('#iWords').value || DEFAULT_WS).split(/\n+/).map(function(l){ var m = l.split(':'); var title = m.length > 1 ? m[0].trim() : 'Word Search'; var words = (m.length > 1 ? m.slice(1).join(':') : m[0]).split(/[,;]+/).map(function(w){ return w.trim(); }).filter(Boolean); return {title: title, words: words}; }).filter(function(x){ return x.words.length >= 4; }); }
function puzzlePlan(o){ if (['wordsearch', 'sudoku', 'maze'].indexOf(o.type) < 0) return null; var R = rng(o.seed), n = 0; while (1 + (n + 1) + 1 + Math.ceil((n + 1) / (o.type === 'sudoku' ? 6 : 4)) <= o.pages) n++; n = Math.max(1, n);
  var lists = o.type === 'wordsearch' ? wordLists() : [], size = o.W >= 8 ? 17 : (o.W >= 6.9 ? 16 : 14), lvl = $('#iLevel').value, puzzles = [];
  for (var i = 0; i < n; i++) { if (o.type === 'wordsearch') { var L = lists.length ? lists[i % lists.length] : {title: 'Word Search', words: ['FAITH', 'HOPE', 'LOVE', 'GRACE']}; var ws = makeWordSearch(L.words, size, R); puzzles.push({title: L.title, ws: ws}); }
    else if (o.type === 'sudoku') puzzles.push({title: 'Sudoku #' + (i + 1) + ' · ' + lvl, sd: makeSudoku(lvl, R)});
    else puzzles.push({title: 'Maze #' + (i + 1), mz: makeMaze(o.W >= 8 ? 18 : 13, o.W >= 8 ? 22 : 18, R)}); }
  return {puzzles: puzzles, per: o.type === 'sudoku' ? 6 : 4}; }
function drawPuzzlePage(P, pi, o, x, y, w, bottom){ var pl = o.plan, n = pl.puzzles.length, k = pi - 1, H = o.H, W = o.W;
  P.text(String(pi + 1), W / 2, H - 0.3, 8, {center: true, g: 130});
  if (k < n) return drawPuzzle(P, pl.puzzles[k], x, y, w, bottom, false, k + 1);
  var ak = k - n; if (ak === 0) { P.text('Answers', W / 2, y + 0.4, 20, {bold: true, center: true, g: 20}); y += 0.7; }
  var start = ak * pl.per, items = pl.puzzles.slice(start - (ak > 0 ? 0 : 0), start + pl.per); if (start >= n) { P.text('Notes', x, y + 0.2, 11, {bold: true, g: 60}); linesIn(P, x, y + 0.3, w, bottom, 0.3125); return; }
  var cols = 2, rowsN = Math.ceil(pl.per / cols), cw = w / cols, ch = (bottom - y) / rowsN;
  items.forEach(function(pz, j){ var cx = x + (j % cols) * cw, cy = y + Math.floor(j / cols) * ch; drawPuzzle(P, pz, cx + 0.06, cy, cw - 0.12, cy + ch - 0.1, true, start + j + 1); }); }
function drawPuzzle(P, pz, x, y, w, bottom, ans, num){ var small = ans, fs = small ? 7 : 12;
  P.text(small ? '#' + num + ' ' + pz.title : pz.title, x + w / 2, y + (small ? 0.14 : 0.25), small ? 7.5 : 15, {bold: true, center: true, g: 30}); y += small ? 0.22 : 0.45;
  if (pz.ws) { var n = pz.ws.grid.length, list = small ? 0 : Math.ceil(pz.ws.placed.length / 3) * 0.24 + 0.2, cell = Math.min(w / n, (bottom - y - list) / n), gx = x + (w - cell * n) / 2;
    if (ans) pz.ws.placed.forEach(function(p){ for (var k = 0; k < p.w.length; k++) P.fill(gx + (p.c + p.d[1] * k) * cell, y + (p.r + p.d[0] * k) * cell, cell, cell, 215); });
    for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) P.text(pz.ws.grid[r][c], gx + c * cell + cell / 2, y + r * cell + cell * 0.72, Math.max(5, cell * 72 * 0.55), {center: true, g: ans ? 60 : 20, font: 'helvetica'});
    if (!ans) { P.rect(gx - 0.05, y - 0.05, cell * n + 0.1, cell * n + 0.1, 120); var ly = y + cell * n + 0.35, cwid = w / 3; pz.ws.placed.map(function(p){ return p.w; }).sort().forEach(function(word, i){ P.text(word, x + (i % 3) * cwid + 0.05, ly + Math.floor(i / 3) * 0.24, 9.5, {g: 40}); }); } return; }
  if (pz.sd) { var side = Math.min(w, bottom - y), cs = side / 9, sx = x + (w - side) / 2, b = ans ? pz.sd.sol : pz.sd.puz;
    for (var i = 0; i <= 9; i++) { var thick = i % 3 === 0; P.line(sx, y + i * cs, sx + side, y + i * cs, thick ? 30 : 150, thick ? (small ? 0.015 : 0.025) : 0.008); P.line(sx + i * cs, y, sx + i * cs, y + side, thick ? 30 : 150, thick ? (small ? 0.015 : 0.025) : 0.008); }
    for (var q = 0; q < 81; q++) if (b[q]) P.text(String(b[q]), sx + (q % 9) * cs + cs / 2, y + Math.floor(q / 9) * cs + cs * 0.7, Math.max(5, cs * 72 * 0.55), {center: true, bold: !ans || pz.sd.puz[q] > 0, g: (ans && !pz.sd.puz[q]) ? 110 : 20}); return; }
  if (pz.mz) { var m = pz.mz, cz = Math.min(w / m.cols, (bottom - y) / m.rows), mx = x + (w - cz * m.cols) / 2, lw = small ? 0.01 : 0.02;
    if (ans) m.path.forEach(function(ci){ P.fill(mx + (ci % m.cols) * cz + cz * 0.2, y + Math.floor(ci / m.cols) * cz + cz * 0.2, cz * 0.6, cz * 0.6, 190); });
    m.cells.forEach(function(cl, ci){ var cx = mx + (ci % m.cols) * cz, cy = y + Math.floor(ci / m.cols) * cz; if (cl.n) P.line(cx, cy, cx + cz, cy, 30, lw); if (cl.w) P.line(cx, cy, cx, cy + cz, 30, lw); if (cl.s) P.line(cx, cy + cz, cx + cz, cy + cz, 30, lw); if (cl.e) P.line(cx + cz, cy, cx + cz, cy + cz, 30, lw); });
    if (!ans) { P.text('START', mx - 0.02, y - 0.06, 7, {g: 80}); P.text('FINISH', mx + cz * m.cols - 0.45, y + cz * m.rows + 0.16, 7, {g: 80}); } }
}
function interiorOpts(){ var t = trimOf($('#iTrim').value), pages = Math.max(24, Math.min(500, (+$('#iPages').value || 120))); if (pages % 2) pages++; return {W: t[0], H: t[1], pages: pages, type: $('#iType').value, title: $('#iTitle').value || 'Journal', head: $('#iHead').value.trim(), cols: $('#iCols').value.split(',').map(function(s){ return s.trim(); }).filter(Boolean).slice(0, 8), imgs: [], seed: (+$('#iSeed').value || 7)}; }
function loadInteriorImgs(o){ o.plan = puzzlePlan(o); if (o.type !== 'coloring') return Promise.resolve(o); var fs = [].slice.call($('#iImgs').files || []); return Promise.all(fs.map(readImg)).then(function(a){ o.imgs = a; return o; }); }
$('#iPrev').onclick = function(){ var o = interiorOpts(); loadInteriorImgs(o).then(function(){ var box = $('#iPrevBox'); box.innerHTML = ''; [0, 1, 2, 3].forEach(function(pi){ var s = 60, c = document.createElement('canvas'); c.width = o.W * s; c.height = o.H * s; c.className = 'prev'; var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); drawInterior(new CanPainter(x, s), pi, o); var d = document.createElement('div'); d.appendChild(c); var p = document.createElement('div'); p.className = 'small'; p.textContent = 'Page ' + (pi + 1) + (pi % 2 === 0 ? ' (right side)' : ' (left side)'); d.appendChild(p); box.appendChild(d); }); $('#iInfo').textContent = o.pages + ' pages · ' + o.W + ' × ' + o.H + ' in · inside margin ' + (gutter(o.pages) + 0.125) + ' in'; }); };
$('#iPdf').onclick = function(){ if (!jsPDF()) return; var b = this; busy(b, true, 'Building ' + interiorOpts().pages + ' pages…'); var o = interiorOpts();
  loadInteriorImgs(o).then(function(){ var J = jsPDF(), doc = new J({unit: 'in', format: [o.W, o.H], orientation: 'p'}), P = new PdfPainter(doc);
    for (var pi = 0; pi < o.pages; pi++) { if (pi) doc.addPage([o.W, o.H], 'p'); drawInterior(P, pi, o); }
    var blob = doc.output('blob'); LAST = {blob: blob, name: slug(o.title) + '-' + o.W + 'x' + o.H + '.pdf', title: o.title, format: 'Printable PDF'}; download(slug(o.title) + '-interior-' + o.W + 'x' + o.H + '-' + o.pages + 'p.pdf', blob); $('#iInfo').textContent = '✅ ' + o.pages + '-page interior downloaded. Use ' + o.pages + ' pages on the cover too.'; $('#vPages').value = o.pages; $('#vTrim').value = $('#iTrim').value; })
   .catch(function(e){ $('#iInfo').textContent = 'Error: ' + e.message; }).then(function(){ busy(b, false); }); };
$('#iWordsAI').onclick = function(){ var b = this; busy(b, true, '✨…'); gen('wordlists', {topic: $('#iTitle').value || 'faith', n: 24}).then(function(j){ $('#iWords').value = (j.data.puzzles || []).map(function(p){ return p.title + ': ' + (p.words || []).join(', '); }).join('\n'); }).catch(function(e){ $('#iInfo').textContent = e.message; }).then(function(){ busy(b, false); }); };
$('#iPrompts').onclick = function(){ var b = this; busy(b, true, '✨…'); gen('prompts', {topic: $('#iTitle').value, n: 12}).then(function(j){ var o = $('#iPromptOut'); o.hidden = false; o.textContent = 'Paste these into ✨ AI art in Crown Studio, save the images, then add them above:\n\n' + (j.data.prompts || []).map(function(p, i){ return (i + 1) + '. ' + p; }).join('\n\n'); }).catch(function(e){ $('#iInfo').textContent = e.message; }).then(function(){ busy(b, false); }); };

/* =================== COVERS =================== */
var vImg = null;
$('#vImg').onchange = function(){ var f = this.files[0]; if (!f) { vImg = null; drawCover(); return; } readImg(f).then(function(i){ vImg = i; drawCover(); }); };
['vTrim', 'vPages', 'vPaper', 'vTitle', 'vSub', 'vAuthor', 'vBack', 'vBg', 'vFg', 'vAcc'].forEach(function(id){ $('#' + id).addEventListener('input', function(){ drawCover(); }); });
function coverDims(){ var t = trimOf($('#vTrim').value), p = Math.max(24, +$('#vPages').value || 120), spine = p * (+$('#vPaper').value), b = 0.125; return {tw: t[0], th: t[1], pages: p, spine: spine, bleed: b, W: 2 * t[0] + spine + 2 * b, H: t[1] + 2 * b}; }
function wrapText(c, text, maxW){ var words = String(text).split(/\s+/), lines = [], l = ''; words.forEach(function(w){ var t = l ? l + ' ' + w : w; if (c.measureText(t).width > maxW && l) { lines.push(l); l = w; } else l = t; }); if (l) lines.push(l); return lines; }
function paintCover(c, s, guides){ var D = coverDims(), x = c, b = D.bleed, bg = $('#vBg').value, fg = $('#vFg').value, ac = $('#vAcc').value;
  x.fillStyle = bg; x.fillRect(0, 0, D.W * s, D.H * s);
  var fx = b + D.tw + D.spine, safe = 0.375, fw = D.tw; // front panel starts at fx
  // front
  x.fillStyle = ac; x.fillRect((fx + safe) * s, (b + safe) * s, (fw - 2 * safe) * s, 0.06 * s);
  x.textAlign = 'center'; x.fillStyle = fg; var tsz = Math.min(0.62, fw * 0.11); x.font = 'bold ' + (tsz * s) + 'px Georgia,serif';
  var tl = wrapText(x, $('#vTitle').value.toUpperCase(), (fw - 2 * safe - 0.2) * s), ty = b + safe + 0.35 + tsz; tl.forEach(function(l){ x.fillText(l, (fx + fw / 2) * s, ty * s); ty += tsz * 1.12; });
  x.font = 'italic ' + (tsz * 0.42 * s) + 'px Georgia,serif'; x.fillStyle = ac; wrapText(x, $('#vSub').value, (fw - 2 * safe - 0.3) * s).forEach(function(l){ ty += tsz * 0.1; x.fillText(l, (fx + fw / 2) * s, (ty + tsz * 0.35) * s); ty += tsz * 0.5; });
  var authY = b + D.th - safe - 0.15; x.fillStyle = fg; x.font = 'bold ' + (tsz * 0.42 * s) + 'px Helvetica,Arial,sans-serif'; x.fillText($('#vAuthor').value.toUpperCase(), (fx + fw / 2) * s, authY * s);
  if (vImg) { var top = ty + 0.25, bh = authY - 0.5 - top, bw = fw - 2 * safe; if (bh > 0.5) { var r = Math.min(bw / vImg.width, bh / vImg.height), iw = vImg.width * r, ih = vImg.height * r; x.drawImage(vImg, (fx + (fw - iw) / 2) * s, (top + (bh - ih) / 2) * s, iw * s, ih * s); } }
  // back
  var bx = b + safe, bw2 = D.tw - 2 * safe; x.textAlign = 'left'; x.fillStyle = fg; x.font = (0.15 * s) + 'px Georgia,serif'; var by = b + safe + 0.4; wrapText(x, $('#vBack').value, (bw2 - 0.1) * s).forEach(function(l){ x.fillText(l, bx * s, by * s); by += 0.24; });
  x.fillStyle = ac; x.fillRect(bx * s, (b + safe + 0.08) * s, 0.9 * s, 0.05 * s);
  x.fillStyle = '#ffffff'; x.fillRect((b + D.tw - 0.25 - 2) * s, (b + D.th - 0.25 - 1.2) * s, 2 * s, 1.2 * s); // barcode area
  // spine
  if (D.pages >= 79) { x.save(); x.translate((b + D.tw + D.spine / 2) * s, (D.H / 2) * s); x.rotate(Math.PI / 2); x.fillStyle = fg; x.textAlign = 'center'; var ss = Math.min(D.spine * 0.55, 0.22); x.font = 'bold ' + (ss * s) + 'px Helvetica,Arial,sans-serif'; x.fillText(($('#vTitle').value + '  ·  ' + $('#vAuthor').value).toUpperCase(), 0, ss * 0.35 * s); x.restore(); }
  if (guides) { x.setLineDash([6, 5]); x.strokeStyle = 'rgba(255,80,80,.8)'; x.lineWidth = 1; x.strokeRect(b * s, b * s, (D.W - 2 * b) * s, D.th * s); [b + D.tw, b + D.tw + D.spine].forEach(function(v){ x.beginPath(); x.moveTo(v * s, 0); x.lineTo(v * s, D.H * s); x.stroke(); }); x.setLineDash([]); }
  return D; }
function drawCover(){ var c = $('#vCan'), D = coverDims(), s = Math.min(900 / D.W, 110); c.width = Math.round(D.W * s); c.height = Math.round(D.H * s); paintCover(c.getContext('2d'), s, true);
  $('#vInfo').innerHTML = 'Full cover: <b>' + D.W.toFixed(3) + ' × ' + D.H.toFixed(3) + ' in</b> · spine ' + D.spine.toFixed(3) + ' in' + (D.pages < 79 ? ' · no spine text (under 79 pages)' : '') + ' · 300 DPI = ' + Math.round(D.W * 300) + ' × ' + Math.round(D.H * 300) + ' px'; }
function bigCover(){ var D = coverDims(), c = document.createElement('canvas'); c.width = Math.round(D.W * 300); c.height = Math.round(D.H * 300); paintCover(c.getContext('2d'), 300, false); return {c: c, D: D}; }
$('#vAI').onclick = function(){ var b = this, p = $('#vPrompt').value.trim() || ('book cover art for "' + $('#vTitle').value + '", ' + $('#vSub').value + ', elegant, premium, no text, no letters'); busy(b, true, '🎨 Making art (about 30 seconds)…');
  fetch('/api/ai_image.php?a=gen', {method: 'POST', headers: {'X-TT-Key': key(), 'Content-Type': 'application/json'}, body: JSON.stringify({prompt: p + '. No words, no letters, no text.', n: 1, size: '1024x1536', quality: 'medium', transparent: false})}).then(function(r){ return r.json(); })
   .then(function(d){ if (d.error || !d.images || !d.images[0]) throw new Error(d.error || 'No image came back'); return new Promise(function(res, rej){ var i = new Image(); i.onload = function(){ res(i); }; i.onerror = function(){ rej(new Error('Image did not load')); }; i.src = d.images[0]; }); })
   .then(function(i){ vImg = i; drawCover(); $('#vInfo').insertAdjacentHTML('beforeend', '<br>✅ AI art added to the front.'); })
   .catch(function(e){ $('#vInfo').insertAdjacentHTML('beforeend', '<br>⚠ ' + esc(e.message)); }).then(function(){ busy(b, false); }); };
$('#vSellCover').onclick = function(){ var r = bigCover(), s = 1200 / (r.D.tw * 300), c = document.createElement('canvas'), fw = r.D.tw * 300, fx = (r.D.bleed + r.D.tw + r.D.spine) * 300; c.width = 1200; c.height = Math.round(r.D.th * 300 * s); c.getContext('2d').drawImage(r.c, fx, r.D.bleed * 300, fw, r.D.th * 300, 0, 0, c.width, c.height); c.toBlob(function(bl){ COVERBLOB = bl; $('#vInfo').insertAdjacentHTML('beforeend', '<br>✅ Front cover saved for your store listing (💰 Sell).'); }, 'image/jpeg', 0.92); };
$('#vPng').onclick = function(){ var r = bigCover(); r.c.toBlob(function(bl){ download(slug($('#vTitle').value) + '-cover.png', bl); }, 'image/png'); };
$('#vPdf').onclick = function(){ if (!jsPDF()) return; var r = bigCover(), J = jsPDF(), doc = new J({unit: 'in', format: [r.D.W, r.D.H], orientation: 'l'}); doc.addImage(r.c.toDataURL('image/jpeg', 0.95), 'JPEG', 0, 0, r.D.W, r.D.H); download(slug($('#vTitle').value) + '-cover-' + r.D.W.toFixed(3) + 'x' + r.D.H.toFixed(3) + '.pdf', doc.output('blob')); };

/* =================== SELL (digital store) =================== */
var LAST = null, COVERBLOB = null, SELLFILE = null, EDITID = '';
function storeUrl(id){ return location.origin + '/api/digital.php?a=page&p=' + id; }
function openSell(f){ goTab('sell'); SELLFILE = f || null; EDITID = ''; $('#sTitle').value = (f && f.title) || ''; $('#sSub').value = (f && f.subtitle) || ''; $('#sFormat').value = (f && f.format) || 'PDF'; $('#sFileNote').textContent = f ? '📎 Using: ' + f.name : ''; $('#sForm').scrollIntoView({behavior: 'smooth'}); }
function loadStore(){ api('dp_list').then(function(j){ var ps = j.products || [], tot = 0, n = 0; ps.forEach(function(p){ tot += p.stats.rev; n += p.stats.n; });
  $('#sKpi').innerHTML = '<b>' + ps.filter(function(p){ return p.active; }).length + '</b> live · <b>' + n + '</b> sales / downloads · <b>$' + (tot / 100).toFixed(2) + '</b> earned';
  $('#sList').innerHTML = ps.map(function(p){ return '<div class="idea"><b>' + esc(p.title) + '</b><div class="small">' + (p.price ? '$' + (p.price / 100).toFixed(2) : 'Free (builds your email list)') + ' · ' + esc(p.format || '') + ' · ' + (p.size ? Math.round(p.size / 1024) + ' KB' : 'no file') + '</div><p style="margin:6px 0"><span class="pill ' + (p.active ? 'p-ok' : 'p-wait') + '">' + (p.active ? 'LIVE' : 'hidden') + '</span> <span class="small">' + p.stats.n + ' sold · $' + (p.stats.rev / 100).toFixed(2) + '</span></p><div class="bar"><button class="btn ghost" style="padding:6px 12px;font-size:14px" data-copy="' + esc(storeUrl(p.id)) + '">📋 Copy link</button><a class="btn ghost" style="padding:6px 12px;font-size:14px" target="_blank" rel="noopener" href="' + esc(storeUrl(p.id)) + '">👁 View page</a><button class="btn" style="padding:6px 12px;font-size:14px" data-live="' + esc(p.id) + '" data-on="' + (p.active ? '0' : '1') + '">' + (p.active ? 'Hide' : 'Go live') + '</button><button class="btn ghost" style="padding:6px 12px;font-size:14px" data-edit="' + esc(p.id) + '">✏️ Edit</button></div></div>'; }).join('') || '<p class="small">No products yet. Make an ebook, then tap 💰 Sell this.</p>';
  $('#sList')._ps = ps; $('#sRecent').innerHTML = (j.recent || []).slice(0, 12).map(function(x){ return '<div class="small">' + new Date(x.at * 1000).toLocaleString() + ' · ' + esc(x.title) + ' · ' + esc(x.email) + ' · ' + (x.amount ? '$' + (x.amount / 100).toFixed(2) : 'free') + '</div>'; }).join('') || '<p class="small">No sales yet.</p>'; }); }
function postProduct(fields, file, cover){ var fd = new FormData(); Object.keys(fields).forEach(function(k){ fd.append(k, fields[k]); }); if (file) fd.append('file', file.blob || file, file.name || 'file.pdf'); if (cover) fd.append('cover', cover, 'cover.jpg');
  return fetch(API + '?a=dp_save', {method: 'POST', headers: {'X-TT-Key': key()}, body: fd}).then(function(r){ return r.json(); }); }
$('#sList').onclick = function(e){ var t = e.target, id;
  if ((id = t.getAttribute('data-copy'))) copyText(id, t);
  if ((id = t.getAttribute('data-live'))) postProduct({id: id, active: t.getAttribute('data-on')}).then(function(j){ if (!j.ok) alert(j.err); loadStore(); });
  if ((id = t.getAttribute('data-edit'))) { var p = (this._ps || []).filter(function(x){ return x.id === id; })[0]; if (!p) return; EDITID = id; SELLFILE = null; $('#sTitle').value = p.title; $('#sSub').value = p.subtitle || ''; $('#sPrice').value = (p.price / 100).toFixed(2); $('#sDesc').value = p.desc || ''; $('#sBrand').value = p.brand || 'The Blueprint Academy'; $('#sFormat').value = p.format || 'PDF'; $('#sFileNote').textContent = '📎 Current file: ' + (p.fname || '') + ' (choose a new one to replace it)'; $('#sForm').scrollIntoView({behavior: 'smooth'}); } };
$('#sDescAI').onclick = function(){ var b = this; busy(b, true, '✨…'); gen('product_copy', {topic: $('#sTitle').value + (($('#sSub').value) ? ': ' + $('#sSub').value : ''), audience: 'buyers', brand: $('#sBrand').value, extra: 'Format: ' + $('#sFormat').value}).then(function(j){ $('#sDesc').value = j.text; }).catch(function(e){ $('#sMsg').textContent = e.message; }).then(function(){ busy(b, false); }); };
$('#sSave').onclick = function(){ var b = this, file = $('#sFile').files[0] ? {blob: $('#sFile').files[0], name: $('#sFile').files[0].name} : SELLFILE, cover = $('#sCover').files[0] || COVERBLOB;
  if (!$('#sTitle').value.trim()) { $('#sMsg').textContent = 'Add a title.'; return; } if (!file && !EDITID) { $('#sMsg').textContent = 'Choose the file to sell (or make one in Ebook, Course or Interiors first).'; return; }
  busy(b, true, 'Saving…'); var fields = {title: $('#sTitle').value, subtitle: $('#sSub').value, price: $('#sPrice').value || '0', desc: $('#sDesc').value, brand: $('#sBrand').value, format: $('#sFormat').value, biz: {'The Blueprint Academy': 'BA', 'Dr. Robert D. Graham': 'BA', 'Grahams Global Fundraising Group': 'GGFG', 'Urban Canvas Co.': 'UC', 'Grahams Rainbows Blessing Hands': 'GRBH'}[$('#sBrand').value] || 'BA'};
  if (EDITID) fields.id = EDITID;
  postProduct(fields, file, cover).then(function(j){ if (!j.ok) { $('#sMsg').textContent = '⚠ ' + j.err; return; } EDITID = j.id; $('#sMsg').innerHTML = '✅ Saved. It is <b>hidden</b> until you tap <b>Go live</b> below. Page: <a target="_blank" rel="noopener" href="' + esc(storeUrl(j.id)) + '">view</a>'; SELLFILE = null; loadStore(); })
   .catch(function(e){ $('#sMsg').textContent = '⚠ ' + e.message; }).then(function(){ busy(b, false); }); };
$('#sShop').href = location.origin + '/api/digital.php?a=shop';

/* =================== LIBRARY =================== */
function saveItem(it){ return api('save', {item: it}).then(function(j){ if (!j.ok) throw new Error(j.err); return j.id; }); }
function loadLib(){ api('list').then(function(j){ var ic = {ebook: '📘', course: '🎓', listing: '📝'}; $('#libList').innerHTML = (j.items || []).map(function(x){ return '<div class="idea" data-id="' + esc(x.id) + '"><b>' + (ic[x.type] || '📄') + ' ' + esc(x.title) + '</b><div class="small">' + esc(x.type) + ' · ' + new Date(x.upd * 1000).toLocaleString() + '</div></div>'; }).join('') || '<p class="small">Nothing saved yet.</p>'; }); }
$('#libList').onclick = function(e){ var el = e.target.closest('[data-id]'); if (!el) return; api('get', {id: el.getAttribute('data-id')}).then(function(j){ if (!j.ok) return; var it = j.item, d = it.data || {}; d._id = it.id;
  if (it.type === 'ebook') { EB = d; renderEbook(); goTab('ebook'); }
  else if (it.type === 'course') { CO = d; renderCourse(); goTab('course'); }
  else if (it.type === 'listing') { LISTING = d; goTab('kdp'); renderListing(); } }); };

/* ---------- start ---------- */
if (!key()) { showLock(); return; }
api('ping').then(function(j){ $('#aiState').textContent = j.ai ? '● AI ready' : '● AI key not set (add it in Print Studio)'; }).catch(function(){});
drawCover();
})();
