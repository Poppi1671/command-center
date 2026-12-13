/* ===========================================================
   AI Web Solutions — Client Pack
   Tab: data-t="clients"   Global: TTCLIENTS
   =========================================================== */
(function () {
  'use strict';
  var KEY = '7c0612f4e229dd4e8292f732';
  var D = { clients: null, loading: false, editing: null, showNew: false };

  var G = '#C9A24E', INK = '#1C1815', LINE = '#E4DACB', MUT = '#7A6E60',
      OK = '#1F6B4E', WARN = '#9A4A22';

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function money(n) {
    n = Number(n) || 0;
    return '$' + n.toLocaleString('en-US', { maximumFractionDigits: 0 });
  }
  function api(method, body) {
    var o = { method: method, headers: { 'X-TT-Clients': KEY }, cache: 'no-store' };
    if (body) { o.headers['Content-Type'] = 'application/json'; o.body = JSON.stringify(body); }
    return fetch('../api/clients.php', o).then(function (r) { return r.json(); });
  }
  function load() {
    if (D.loading) return;
    D.loading = true;
    api('GET').then(function (j) {
      D.clients = (j && j.ok && j.clients) ? j.clients : [];
      D.loading = false; repaint();
    }).catch(function () { D.clients = []; D.loading = false; repaint(); });
  }
  function save() {
    return api('POST', { clients: D.clients || [] }).then(function (j) {
      if (!j || !j.ok) alert('Could not save. Nothing was lost — try again.');
      return j;
    });
  }
  function repaint() {
    var m = document.getElementById('main');
    if (!m) return;
    // TAB is private to the desk script, so detect our own UI instead
    if (m.querySelector('#cpRoot') || /Loading clients/.test(m.textContent || '')) {
      m.innerHTML = html();
    }
  }

  /* ---------- the money roll-up ---------- */
  function rollup() {
    var c = D.clients || [];
    var mrr = 0, owed = 0, live = 0;
    c.forEach(function (x) {
      if (x.status === 'live' || x.status === 'active') { mrr += Number(x.monthly) || 0; live++; }
      var b = Number(x.build) || 0, p = Number(x.paid) || 0;
      if (b > p) owed += (b - p);
    });
    return { mrr: mrr, arr: mrr * 12, owed: owed, live: live, total: c.length };
  }

  function stat(label, value, colour) {
    return '<div style="border:1px solid ' + LINE + ';border-radius:8px;padding:14px 18px;background:#fff;min-width:150px;flex:1">' +
      '<div style="font:800 26px/1 system-ui;color:' + (colour || INK) + '">' + esc(value) + '</div>' +
      '<div style="font:600 11px/1.4 system-ui;letter-spacing:.14em;text-transform:uppercase;color:' + MUT + ';margin-top:6px">' + esc(label) + '</div></div>';
  }

  /* ---------- the launcher ---------- */
  var TRIGGER = 'New client website for [CLIENT NAME] — run the proposal pack.';
  var PHASES = [
    'Brief — read their existing site, never invent the business',
    'Harvest their assets — logo, photos, catalogue; optimise hard',
    'Build the site — their art, their words, one config object for contact details',
    'Order system — intake, private order book, log above the web root',
    'Three launch pages — Drop Night, Lab Card, Street Gallery',
    'The sweep — contrast, broken images, scroll, links, placeholders',
    'Approval pack — one public link plus a QR code',
    'Proposal PDF — six pages, signature lines',
    'Send — confirm the address from your own mail first'
  ];

  function launcher() {
    if (!D.showNew) {
      return '<button class="btn" onclick="TTCLIENTS.toggleNew()" ' +
        'style="background:' + G + ';color:' + INK + ';border:1px solid ' + G + ';border-radius:999px;' +
        'padding:11px 20px;font:800 14px system-ui;cursor:pointer">+ Start a new client</button>';
    }
    return '<div style="border:2px solid ' + G + ';border-radius:10px;padding:18px 20px;background:#FFFCF4">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">' +
        '<b style="font:800 17px system-ui">Start a new client</b>' +
        '<button class="btn sm" onclick="TTCLIENTS.toggleNew()" style="border:1px solid ' + LINE + ';background:#fff;border-radius:999px;padding:6px 14px;font:700 13px system-ui;cursor:pointer">Close</button>' +
      '</div>' +
      '<p style="margin:10px 0 6px;font:600 12px system-ui;letter-spacing:.12em;text-transform:uppercase;color:' + MUT + '">Step 1 — say this to Claude</p>' +
      '<div style="display:flex;gap:8px;align-items:stretch;flex-wrap:wrap">' +
        '<code id="cpTrigger" style="flex:1;min-width:260px;background:' + INK + ';color:#E8C473;padding:12px 14px;border-radius:6px;font:600 14px/1.4 ui-monospace,monospace">' + esc(TRIGGER) + '</code>' +
        '<button class="btn sm" onclick="TTCLIENTS.copyTrigger()" style="background:' + OK + ';color:#fff;border:0;border-radius:6px;padding:0 18px;font:800 13px system-ui;cursor:pointer">Copy</button>' +
      '</div>' +
      '<p style="margin:12px 0 6px;font:600 12px system-ui;letter-spacing:.12em;text-transform:uppercase;color:' + MUT + '">Step 2 — have these ready</p>' +
      '<ul style="margin:0 0 12px;padding-left:18px;font:400 14px/1.7 system-ui;color:#3A3027">' +
        '<li>What they sell, to whom, in what city</li>' +
        '<li>Their existing website, if they have one</li>' +
        '<li>Their logo and photos</li>' +
        '<li>Their phone number and email</li>' +
      '</ul>' +
      '<p style="margin:0 0 6px;font:600 12px system-ui;letter-spacing:.12em;text-transform:uppercase;color:' + MUT + '">What comes back</p>' +
      '<ol style="margin:0;padding-left:18px;font:400 13.5px/1.75 system-ui;color:#3A3027">' +
        PHASES.map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('') +
      '</ol>' +
      '<p style="margin:12px 0 0;font:400 13px system-ui;color:' + MUT + '">Three things come out every time: the site, a one-link approval pack with a QR, and a six-page proposal PDF.</p>' +
      '<div style="margin-top:14px"><button class="btn sm" onclick="TTCLIENTS.addRow()" style="border:1px solid ' + G + ';background:#fff;color:' + INK + ';border-radius:999px;padding:8px 16px;font:700 13px system-ui;cursor:pointer">Add this client to the list</button></div>' +
    '</div>';
  }

  /* ---------- the list ---------- */
  function statusPill(s) {
    var map = { live: OK, active: OK, overdue: WARN, draft: MUT, preview: '#2F6FA8' };
    var col = map[s] || MUT;
    return '<span style="display:inline-block;border:1px solid ' + col + ';color:' + col +
      ';border-radius:999px;padding:2px 10px;font:700 11px system-ui;letter-spacing:.06em;text-transform:uppercase">' + esc(s || 'draft') + '</span>';
  }

  function row(c, i) {
    var owed = (Number(c.build) || 0) - (Number(c.paid) || 0);
    var acts = '';
    if (c.domain)   acts += '<a class="btn sm" target="_blank" rel="noopener" href="' + esc(c.domain) + '" style="border:1px solid ' + LINE + ';background:#fff;border-radius:999px;padding:5px 12px;font:700 12px system-ui;text-decoration:none;color:' + INK + '">Site</a> ';
    if (c.pack)     acts += '<a class="btn sm" target="_blank" rel="noopener" href="' + esc(c.pack) + '" style="border:1px solid ' + LINE + ';background:#fff;border-radius:999px;padding:5px 12px;font:700 12px system-ui;text-decoration:none;color:' + INK + '">Pack</a> ';
    if (c.proposal) acts += '<a class="btn sm" target="_blank" rel="noopener" href="' + esc(c.proposal) + '" style="border:1px solid ' + LINE + ';background:#fff;border-radius:999px;padding:5px 12px;font:700 12px system-ui;text-decoration:none;color:' + INK + '">PDF</a> ';
    acts += '<button class="btn sm" onclick="TTCLIENTS.edit(' + i + ')" style="border:1px solid ' + LINE + ';background:#fff;border-radius:999px;padding:5px 12px;font:700 12px system-ui;cursor:pointer">Edit</button>';

    return '<tr style="border-bottom:1px solid ' + LINE + '">' +
      '<td style="padding:11px 8px"><b style="font:700 15px system-ui">' + esc(c.name || '(no name)') + '</b>' +
        (c.notes ? '<div style="font:400 12.5px system-ui;color:' + MUT + ';margin-top:3px">' + esc(c.notes) + '</div>' : '') + '</td>' +
      '<td style="padding:11px 8px">' + statusPill(c.status) + '</td>' +
      '<td style="padding:11px 8px;font:600 14px system-ui">' + esc(c.plan === 'none' ? '—' : (c.plan || '—')) + '</td>' +
      '<td style="padding:11px 8px;text-align:right;font:700 14px system-ui">' + (Number(c.monthly) ? money(c.monthly) + '/mo' : '—') + '</td>' +
      '<td style="padding:11px 8px;text-align:right;font:700 14px system-ui;color:' + (owed > 0 ? WARN : OK) + '">' + (owed > 0 ? money(owed) : 'paid') + '</td>' +
      '<td style="padding:11px 8px;text-align:right;white-space:nowrap">' + acts + '</td>' +
    '</tr>';
  }

  function editor(i) {
    var c = D.clients[i] || {};
    function f(label, key, type, ph) {
      return '<label style="display:block;margin-bottom:10px"><span style="display:block;font:700 11px system-ui;letter-spacing:.12em;text-transform:uppercase;color:' + MUT + ';margin-bottom:4px">' + esc(label) + '</span>' +
        '<input data-k="' + key + '" type="' + (type || 'text') + '" value="' + esc(c[key] == null ? '' : c[key]) + '" placeholder="' + esc(ph || '') + '" ' +
        'style="width:100%;padding:9px 11px;border:1px solid ' + LINE + ';border-radius:6px;font:400 14px system-ui;background:#fff;color:' + INK + '"></label>';
    }
    return '<div id="cpEdit" style="border:2px solid ' + INK + ';border-radius:10px;padding:18px 20px;background:#fff;margin-bottom:16px">' +
      '<b style="font:800 16px system-ui;display:block;margin-bottom:14px">Edit client</b>' +
      '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:0 16px">' +
        f('Business name', 'name', 'text', 'TH-Thee Cannabis Co') +
        f('Status', 'status', 'text', 'draft / preview / live / overdue') +
        f('Plan', 'plan', 'text', 'none / Care / Grow / Partner') +
        f('Monthly', 'monthly', 'number', '249') +
        f('Build fee', 'build', 'number', '2850') +
        f('Paid so far', 'paid', 'number', '0') +
        f('Website', 'domain', 'text', 'https://…') +
        f('Approval pack', 'pack', 'text', 'https://…/drop/') +
        f('Proposal PDF', 'proposal', 'text', 'https://…/proposal.pdf') +
        f('Note', 'notes', 'text', 'waiting on phone + email') +
      '</div>' +
      '<div style="display:flex;gap:8px;margin-top:8px;flex-wrap:wrap">' +
        '<button class="btn sm" onclick="TTCLIENTS.commit(' + i + ')" style="background:' + OK + ';color:#fff;border:0;border-radius:999px;padding:9px 20px;font:800 13px system-ui;cursor:pointer">Save</button>' +
        '<button class="btn sm" onclick="TTCLIENTS.cancel()" style="border:1px solid ' + LINE + ';background:#fff;border-radius:999px;padding:9px 18px;font:700 13px system-ui;cursor:pointer">Cancel</button>' +
        '<button class="btn sm" onclick="TTCLIENTS.remove(' + i + ')" style="border:1px solid ' + WARN + ';color:' + WARN + ';background:#fff;border-radius:999px;padding:9px 18px;font:700 13px system-ui;cursor:pointer;margin-left:auto">Remove</button>' +
      '</div></div>';
  }

  function html() {
    if (D.clients === null) { load(); return '<div id="cpRoot" class="empty">Loading clients…</div>'; }
    var r = rollup(), c = D.clients;
    var out = '<div id="cpRoot" style="max-width:1240px;margin:0 auto">';

    out += '<div style="display:flex;justify-content:space-between;align-items:flex-end;gap:14px;flex-wrap:wrap;margin-bottom:16px">' +
      '<div><h2 style="margin:0;font:800 24px system-ui;color:' + INK + '">AI Web Solutions — Client Pack</h2>' +
      '<p style="margin:4px 0 0;font:400 14px system-ui;color:' + MUT + '">Every client gets the same three things: the site, the approval pack, the proposal.</p></div>' +
      launcher() + '</div>';

    out += '<div style="display:flex;gap:12px;flex-wrap:wrap;margin-bottom:18px">' +
      stat('Monthly recurring', money(r.mrr), OK) +
      stat('Per year', money(r.arr), INK) +
      stat('Outstanding', money(r.owed), r.owed > 0 ? WARN : OK) +
      stat('Live clients', r.live + ' of ' + r.total, INK) +
    '</div>';

    if (D.editing !== null && D.editing !== undefined) out += editor(D.editing);

    if (!c.length) {
      out += '<div class="empty" style="border:1px dashed ' + LINE + ';border-radius:10px;padding:34px 20px;text-align:center;color:' + MUT + ';font:400 15px system-ui">' +
        'No clients yet. Hit <b>Start a new client</b> above.</div>';
    } else {
      out += '<table style="width:100%;border-collapse:collapse;background:#fff;border:1px solid ' + LINE + ';border-radius:10px;overflow:hidden">' +
        '<thead><tr style="border-bottom:2px solid ' + INK + '">' +
        ['Client', 'Status', 'Plan', 'Monthly', 'Owed', ''].map(function (h, i) {
          return '<th style="padding:10px 8px;text-align:' + (i >= 3 ? 'right' : 'left') + ';font:700 11px system-ui;letter-spacing:.14em;text-transform:uppercase;color:' + MUT + '">' + h + '</th>';
        }).join('') + '</tr></thead><tbody>' +
        c.map(row).join('') + '</tbody></table>';
    }

    out += '<p style="margin:16px 0 0;font:400 12.5px system-ui;color:' + MUT + '">Saved on the server, above the web root. Not reachable from the internet.</p>';
    return out + '</div>';
  }

  window.TTCLIENTS = {
    html: html,
    reload: function () { D.clients = null; repaint(); },
    toggleNew: function () { D.showNew = !D.showNew; repaint(); },
    copyTrigger: function () {
      var t = TRIGGER;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(t).then(function () { alert('Copied. Paste it to Claude.'); },
          function () { window.prompt('Copy this:', t); });
      } else window.prompt('Copy this:', t);
    },
    addRow: function () {
      D.clients = D.clients || [];
      D.clients.push({ id: String(Date.now()), name: '', status: 'draft', plan: 'none', monthly: 0, build: 2850, paid: 0 });
      D.editing = D.clients.length - 1; D.showNew = false; repaint();
    },
    edit: function (i) { D.editing = i; repaint(); },
    cancel: function () { D.editing = null; repaint(); },
    commit: function (i) {
      var box = document.getElementById('cpEdit');
      if (box) {
        [].forEach.call(box.querySelectorAll('[data-k]'), function (el) {
          var k = el.getAttribute('data-k');
          D.clients[i][k] = (el.type === 'number') ? (parseFloat(el.value) || 0) : el.value;
        });
      }
      D.editing = null; save().then(repaint); repaint();
    },
    remove: function (i) {
      if (!confirm('Remove this client from the list? The website and files are not touched.')) return;
      D.clients.splice(i, 1); D.editing = null; save().then(repaint); repaint();
    }
  };
})();
