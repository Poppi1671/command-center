/* Print Studio · editable artwork library. Every element is generated as true vector paths (sharp at any size),
   so color, outline, size and shape are all editable, and many have settings (rays, points, leaves) you can change. */
(function(){
'use strict';
var P2 = Math.PI * 2;
function f(n){ return Math.round(n * 100) / 100; }
function circ(cx, cy, r){ return 'M' + f(cx - r) + ' ' + f(cy) + 'a' + f(r) + ' ' + f(r) + ' 0 1 0 ' + f(2 * r) + ' 0a' + f(r) + ' ' + f(r) + ' 0 1 0 ' + f(-2 * r) + ' 0Z'; }
function poly(pts){ return 'M' + pts.map(function(p){ return f(p[0]) + ' ' + f(p[1]); }).join('L') + 'Z'; }
function starPts(cx, cy, n, ro, ri, rot){ var a = [], i; rot = rot || -Math.PI / 2; for (i = 0; i < n * 2; i++){ var r = i % 2 ? ri : ro, t = rot + i * Math.PI / n; a.push([cx + r * Math.cos(t), cy + r * Math.sin(t)]); } return a; }
function leaf(cx, cy, len, wid, ang){ // pointed leaf as two quadratic curves
  var c = Math.cos(ang), s = Math.sin(ang), tip = [cx + c * len, cy + s * len], nx = -s * wid, ny = c * wid, mx = cx + c * len / 2, my = cy + s * len / 2;
  return 'M' + f(cx) + ' ' + f(cy) + 'Q' + f(mx + nx) + ' ' + f(my + ny) + ' ' + f(tip[0]) + ' ' + f(tip[1]) + 'Q' + f(mx - nx) + ' ' + f(my - ny) + ' ' + f(cx) + ' ' + f(cy) + 'Z'; }
function arcBand(cx, cy, r1, r2, a0, a1){ var p = function(r, a){ return f(cx + r * Math.cos(a)) + ' ' + f(cy + r * Math.sin(a)); }, big = Math.abs(a1 - a0) > Math.PI ? 1 : 0;
  return 'M' + p(r2, a0) + 'A' + r2 + ' ' + r2 + ' 0 ' + big + ' 1 ' + p(r2, a1) + 'L' + p(r1, a1) + 'A' + r1 + ' ' + r1 + ' 0 ' + big + ' 0 ' + p(r1, a0) + 'Z'; }
function rnd(seed){ return function(){ seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

var G = {
  sunburst: function(o){ var n = o.n || 24, d = ''; for (var i = 0; i < n; i++){ var a = i / n * P2, w = Math.PI / n * 0.55; d += poly([[100, 100], [100 + 100 * Math.cos(a - w), 100 + 100 * Math.sin(a - w)], [100 + 100 * Math.cos(a + w), 100 + 100 * Math.sin(a + w)]]); } return d; },
  starburst: function(o){ return poly(starPts(100, 100, o.n || 32, 100, 86)); },
  scallop: function(o){ var n = o.n || 18, R = 88, r = 12, pts = []; for (var k = 0; k < n * 8; k++){ var t = k / (n * 8) * P2, rr = R + r * Math.abs(Math.sin(t * n / 2)); pts.push([100 + rr * Math.cos(t), 100 + rr * Math.sin(t)]); } return poly(pts); },
  dotring: function(o){ var n = o.n || 40, d = ''; for (var i = 0; i < n; i++){ var a = i / n * P2; d += circ(100 + 92 * Math.cos(a), 100 + 92 * Math.sin(a), 4.2); } return d; },
  ring: function(){ return circ(100, 100, 100) + circ(100, 100, 92); },
  dring: function(){ return circ(100, 100, 100) + circ(100, 100, 92) + circ(100, 100, 86) + circ(100, 100, 82); },
  ringstars: function(){ var d = circ(100, 100, 100) + circ(100, 100, 74); [-0.35, -0.175, 0, 0.175, 0.35].forEach(function(k){ var a = Math.PI / 2 + k; d += poly(starPts(100 + 87 * Math.cos(a), 100 + 87 * Math.sin(a), 5, 8, 3.4)); }); return d; },
  hexbadge: function(){ var o = [], i = [], k; for (k = 0; k < 6; k++){ var a = k / 6 * P2 - Math.PI / 2; o.push([100 + 100 * Math.cos(a), 100 + 100 * Math.sin(a)]); i.push([100 + 88 * Math.cos(a), 100 + 88 * Math.sin(a)]); } return poly(o) + poly(i.reverse()); },
  octbadge: function(){ var o = [], i = [], k; for (k = 0; k < 8; k++){ var a = k / 8 * P2 + Math.PI / 8; o.push([100 + 100 * Math.cos(a), 100 + 100 * Math.sin(a)]); i.push([100 + 89 * Math.cos(a), 100 + 89 * Math.sin(a)]); } return poly(o) + poly(i.reverse()); },
  shieldline: function(){ return 'M100 0L190 30V95C190 150 152 188 100 205C48 188 10 150 10 95V30Z' + 'M100 14L176 40V95C176 142 144 174 100 190C56 174 24 142 24 95V40Z'; },
  diamondframe: function(){ return poly([[100, 0], [200, 100], [100, 200], [0, 100]]) + poly([[100, 14], [14, 100], [100, 186], [186, 100]]); },
  laurel: function(o){ var n = o.n || 9, d = ''; [-1, 1].forEach(function(side){ for (var i = 0; i < n; i++){ var t = i / (n - 1), a = Math.PI / 2 + side * (0.3 + t * 2.15), x = 100 + 80 * Math.cos(a), y = 100 + 80 * Math.sin(a), dir = a + side * Math.PI / 2;
    d += leaf(x, y, i === n - 1 ? 30 : 27, 7, dir - side * 0.55) + (i < n - 1 ? leaf(x, y, 23, 6, dir + side * 0.6) : ''); }
    var a0 = Math.PI / 2 + side * 0.3, a1 = Math.PI / 2 + side * 2.45; d += arcStroke(100, 100, 80, Math.min(a0, a1), Math.max(a0, a1), 1.8); }); return d; },
  branch: function(o){ var n = o.n || 7, d = 'M0 98H200V102H0Z'; for (var i = 0; i < n; i++){ var x = 14 + i * 186 / n; d += leaf(x, 99, 34, 7, -0.75) + leaf(x + 6, 101, 34, 7, 0.75); } d += leaf(196, 100, 26, 6, 0); return d; },
  flourish: function(){ return 'M100 92C80 70 50 70 40 88C32 102 46 116 58 108C66 102 62 92 54 94C62 82 80 84 92 98Z' + 'M100 92C120 70 150 70 160 88C168 102 154 116 142 108C134 102 138 92 146 94C138 82 120 84 108 98Z' + 'M0 99H70V101H0ZM130 99H200V101H130Z' + poly([[100, 90], [110, 100], [100, 110], [90, 100]]); },
  ddivider: function(){ return 'M0 99H82V101H0ZM118 99H200V101H118Z' + poly([[100, 88], [112, 100], [100, 112], [88, 100]]) + poly([[78, 96], [82, 100], [78, 104], [74, 100]]) + poly([[122, 96], [126, 100], [122, 104], [118, 100]]); },
  sdivider: function(){ return 'M24 99H86V101H24ZM114 99H176V101H114Z' + poly(starPts(100, 100, 5, 11, 4.5)) + poly(starPts(12, 100, 5, 7, 3)) + poly(starPts(188, 100, 5, 7, 3)); },
  corners: function(){ var c = function(x, y, sx, sy){ return 'M' + x + ' ' + y + 'h' + 40 * sx + 'v' + 4 * sy + 'h' + (-36 * sx) + 'v' + 36 * sy + 'h' + (-4 * sx) + 'Z' + circ(x + 12 * sx, y + 12 * sy, 4); }; return c(0, 0, 1, 1) + c(200, 0, -1, 1) + c(0, 200, 1, -1) + c(200, 200, -1, -1); },
  ribbon: function(){ return 'M30 40H170V90H30ZM30 52H0L14 74 0 96H40V90H30ZM170 52H200L186 74 200 96H160V90H170Z'; },
  curveribbon: function(){ return arcBand(100, 260, 200, 240, -Math.PI / 2 - 0.42, -Math.PI / 2 + 0.42) + 'M14 86L-6 70 22 60 34 80ZM186 86L206 70 178 60 166 80Z'; },
  tag: function(){ return 'M12 0H188A12 12 0 0 1 200 12V36A12 12 0 0 1 188 48H12A12 12 0 0 1 0 36V12A12 12 0 0 1 12 0Z'; },
  arrowbanner: function(){ return 'M0 0H170L200 30 170 60H0L20 30Z'; },
  sunset: function(o){ var n = o.n || 5, d = 'M0 100A100 100 0 0 1 200 100Z'; for (var i = 0; i < n; i++){ var y1 = 92 - i * 15, y2 = y1 + 3 + i * 0.9 + 2, dy = 100 - y1, half = Math.sqrt(Math.max(0, 10000 - dy * dy)); d += 'M' + f(100 - half) + ' ' + f(y1) + 'H' + f(100 + half) + 'V' + f(y2) + 'H' + f(100 - half) + 'Z'; } return d; },
  speed: function(){ var d = ''; for (var i = 0; i < 6; i++){ var w = 200 - i * 26; d += 'M' + (200 - w) + ' ' + (i * 16) + 'H200V' + (i * 16 + 7) + 'H' + (200 - w) + 'Z'; } return d; },
  halftone: function(o){ var d = '', n = o.n || 14; for (var y = 0; y < n; y++) for (var x = 0; x < n; x++){ var dx = x - (n - 1) / 2, dy = y - (n - 1) / 2, dist = Math.sqrt(dx * dx + dy * dy) / (n / 2), r = (1 - dist) * 200 / n * 0.62; if (r > 0.6) d += circ(x * 200 / n + 100 / n, y * 200 / n + 100 / n, r); } return d; },
  htfade: function(o){ var d = '', cols = o.n || 24, rows = 6; for (var x = 0; x < cols; x++) for (var y = 0; y < rows; y++){ var r = (1 - x / cols) * 200 / cols * 0.55; if (r > 0.5) d += circ(x * 200 / cols + 100 / cols + (y % 2) * 100 / cols, y * 9 + 5, r); } return d; },
  mountains: function(){ return 'M0 140L48 62 70 92 104 30 140 88 160 66 200 140Z' + 'M104 30L92 50 100 46 106 54 112 46 117 50Z'; },
  waves: function(){ var d = ''; for (var k = 0; k < 3; k++){ var y = 20 + k * 22, top = 'M0 ' + y, bot = ''; for (var i = 0; i <= 8; i++){ top += 'Q' + (i * 25 + 12.5) + ' ' + (y + (i % 2 ? 9 : -9)) + ' ' + ((i + 1) * 25) + ' ' + y; } top += 'V' + (y + 6); for (var j = 8; j >= 0; j--){ top += 'Q' + (j * 25 + 12.5) + ' ' + (y + 6 + (j % 2 ? 9 : -9)) + ' ' + (j * 25) + ' ' + (y + 6); } d += top + 'Z'; } return d; },
  chevrons: function(){ var d = ''; for (var i = 0; i < 3; i++){ var y = i * 26; d += 'M0 ' + y + 'L100 ' + (y + 40) + 'L200 ' + y + 'V' + (y + 14) + 'L100 ' + (y + 54) + 'L0 ' + (y + 14) + 'Z'; } return d; },
  splatter: function(o){ var r = rnd(o.seed || 11), d = circ(100, 100, 46); for (var i = 0; i < 26; i++){ var a = r() * P2, dist = 50 + r() * 50, s = 3 + r() * 11; d += circ(100 + dist * Math.cos(a), 100 + dist * Math.sin(a), s); } for (var k = 0; k < 9; k++){ var a2 = r() * P2; d += 'M' + f(100 + 40 * Math.cos(a2 - 0.08)) + ' ' + f(100 + 40 * Math.sin(a2 - 0.08)) + 'L' + f(100 + 82 * Math.cos(a2)) + ' ' + f(100 + 82 * Math.sin(a2)) + 'L' + f(100 + 40 * Math.cos(a2 + 0.08)) + ' ' + f(100 + 40 * Math.sin(a2 + 0.08)) + 'Z'; } return d; },
  brush: function(o){ var r = rnd(o.seed || 5), top = [], bot = [], i; for (i = 0; i <= 40; i++){ top.push([i * 5, 4 + r() * 8]); bot.push([200 - i * 5, 52 + r() * 8]); } top.unshift([-4, 14]); bot.push([-6, 50]); return poly(top.concat([[206, 20], [204, 46]]).concat(bot)); },
  stararc: function(){ var d = ''; for (var i = 0; i < 5; i++){ var a = -Math.PI / 2 + (i - 2) * 0.32; d += poly(starPts(100 + 120 * Math.cos(a), 130 + 120 * Math.sin(a), 5, i === 2 ? 15 : 11, i === 2 ? 6 : 4.4)); } return d; },
  starfield: function(o){ var r = rnd(o.seed || 3), d = ''; for (var i = 0; i < 16; i++){ var s = 3 + r() * 9; d += poly(starPts(r() * 200, r() * 120, 4, s, s * 0.32)); } return d; },
  checker: function(){ var d = ''; for (var x = 0; x < 20; x++) for (var y = 0; y < 2; y++) if ((x + y) % 2 === 0) d += 'M' + x * 10 + ' ' + y * 10 + 'h10v10h-10Z'; return d; },
  stripes: function(){ return 'M0 0H200V10H0ZM0 18H200V28H0ZM0 36H200V46H0Z'; },
  crossrays: function(){ var d = '', n = 20; for (var i = 0; i < n; i++){ var a = i / n * P2, w = Math.PI / n * 0.35; d += poly([[100 + 30 * Math.cos(a - w), 100 + 30 * Math.sin(a - w)], [100 + 100 * Math.cos(a), 100 + 100 * Math.sin(a)], [100 + 30 * Math.cos(a + w), 100 + 30 * Math.sin(a + w)]]); } return d + 'M92 40h16v30h28v16h-28v74H92V86H64V70h28Z'; },
  crosscircle: function(){ return circ(100, 100, 100) + circ(100, 100, 90) + 'M90 22h20v46h46v20h-46v90H90V88H44V68h46Z'; },
  heartcross: function(){ return 'M100 190S10 132 10 70A45 45 0 0 1 100 46A45 45 0 0 1 190 70C190 132 100 190 100 190Z' + 'M93 62h14v24h24v14h-24v46H93V100H69V86h24Z'; },
  church: function(){ return 'M90 0h20v18h14v14h-14v18l40 34v86H40V84l40-34V32H66V18h24Z' + 'M86 170v-46a14 14 0 0 1 28 0v46Z'; },
  bible: function(){ return 'M100 40C80 26 40 22 6 30V170C40 162 80 166 100 180C120 166 160 162 194 170V30C160 22 120 26 100 40Z' + 'M100 46V174C120 160 156 156 186 162V38C156 32 120 34 100 46Z' + 'M95 70h10v20h18v10h-18v34H95v-34H77V90h18Z'; },
  baseball: function(){ var d = circ(100, 100, 100) + circ(100, 100, 92); for (var s = -1; s <= 1; s += 2){ for (var i = 0; i < 9; i++){ var a = -0.9 + i * 0.225, x = 100 + s * (60 - 22 * Math.cos(a * 1.6)), y = 100 + 70 * Math.sin(a); d += 'M' + f(x - 7) + ' ' + f(y - 3) + 'L' + f(x + 7) + ' ' + f(y + 3) + 'L' + f(x + 6) + ' ' + f(y + 6) + 'L' + f(x - 8) + ' ' + f(y) + 'Z'; } } return d; },
  football: function(){ return 'M100 20C160 20 200 60 200 100S160 180 100 180 0 140 0 100 40 20 100 20Z' + 'M60 96h80v8H60Z' + 'M70 86h6v28h-6zM88 86h6v28h-6zM106 86h6v28h-6zM124 86h6v28h-6z'; },
  ticket: function(){ return 'M0 0H200V30A14 14 0 0 0 200 58V88H0V58A14 14 0 0 0 0 30Z'; },
  speech: function(){ return 'M20 0H180A20 20 0 0 1 200 20V110A20 20 0 0 1 180 130H80L40 170V130H20A20 20 0 0 1 0 110V20A20 20 0 0 1 20 0Z'; },
  burstbadge: function(o){ return poly(starPts(100, 100, o.n || 16, 100, 78)) + circ(100, 100, 70); },
  roundframe: function(){ return 'M24 0H176A24 24 0 0 1 200 24V136A24 24 0 0 1 176 160H24A24 24 0 0 1 0 136V24A24 24 0 0 1 24 0Z' + 'M28 10H172A18 18 0 0 1 190 28V132A18 18 0 0 1 172 150H28A18 18 0 0 1 10 132V28A18 18 0 0 1 28 10Z'; }
};
function arcStroke(cx, cy, r, a0, a1, w){ return arcBand(cx, cy, r - w, r + w, a0, a1); }

var LIB = [
  ['Badges & seals', [['sunburst','Sunburst',{n:24}],['ring','Ring'],['starburst','Starburst seal',{n:32}],['scallop','Scalloped seal',{n:18}],['burstbadge','Burst badge',{n:16}],['dotring','Dotted ring',{n:40}],['dring','Double ring'],['ringstars','Ring + stars'],['hexbadge','Hexagon'],['octbadge','Octagon'],['shieldline','Shield'],['diamondframe','Diamond'],['roundframe','Rounded frame']]],
  ['Laurels & ornaments', [['laurel','Laurel wreath',{n:9}],['branch','Laurel branch',{n:7}],['flourish','Flourish divider'],['ddivider','Diamond divider'],['sdivider','Star divider'],['corners','Corner frame']]],
  ['Banners & labels', [['ribbon','Ribbon banner'],['curveribbon','Curved ribbon'],['tag','Label tag'],['arrowbanner','Arrow banner'],['ticket','Ticket'],['speech','Speech bubble']]],
  ['Retro & texture', [['sunset','Retro sunset',{n:5}],['speed','Speed lines'],['halftone','Halftone dots',{n:14}],['htfade','Halftone fade',{n:24}],['splatter','Paint splatter',{seed:11}],['brush','Brush stroke',{seed:5}],['chevrons','Chevrons'],['stripes','Varsity stripes'],['checker','Checker strip'],['waves','Waves'],['mountains','Mountains'],['stararc','Star arc'],['starfield','Starfield',{seed:3}]]],
  ['Faith', [['crossrays','Cross + rays'],['crosscircle','Cross in circle'],['heartcross','Heart + cross'],['church','Church'],['bible','Open Bible']]],
  ['Sports', [['baseball','Baseball'],['football','Football']]]
];
var NZ = {laurel:1, branch:1, splatter:1, crossrays:1, flourish:1, stararc:1, starfield:1, sunburst:1};
window.TTELEMENTS = {NZ:NZ, LIB:LIB, G:G, svg:function(k, o){ return G[k](o || {}); }};
})();
