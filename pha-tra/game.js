/*
 * PHA TRÀ CHUẨN VỊ - LOGIC GAME
 * JavaScript thuần, không thư viện ngoài. Số liệu lấy từ config.js.
 * Phần 1: các hàm chấm điểm (thuần, test được bằng Node).
 * Phần 2: khung game, 6 bước, màn kết quả, quà, cấp độ.
 */
(function (global) {
  'use strict';

  var C = global.CONFIG || (typeof require === 'function' ? require('./config.js') : null);

  /* =========================================================
   * PHẦN 1. CHẤM ĐIỂM
   * ======================================================= */
  var EPS = 1e-9;                       // bù sai số số thực khi so biên dung sai
  var ORDER = ['perfect', 'good', 'off'];
  function within(diff, tol) { return Math.abs(diff) <= tol + EPS; }
  function worse(a, b) { return ORDER.indexOf(a) >= ORDER.indexOf(b) ? a : b; }
  function lowerGrade(g) { return g === 'perfect' ? 'good' : 'off'; }

  /* Bước 1 */
  function mixTemp(vBoil, vCold) {
    var v = vBoil + vCold;
    if (v <= 0) return null;
    return (vBoil * C.step1.boilTemp + vCold * C.step1.coldTemp) / v;
  }
  function gradeStep1(volume, temp, target) {
    var s = C.step1;
    var volOk = volume >= s.volMin - EPS && volume <= s.volMax + EPS;
    if (!volOk || temp == null) return 'off';
    var d = temp - target;
    if (within(d, s.perfectTempDiff)) return 'perfect';
    if (within(d, s.goodTempDiff)) return 'good';
    return 'off';
  }

  /* Bước 2 */
  function gradePot(teaId, potId) { return C.teas[teaId].pots[potId] || 'off'; }
  function gradeRinse(dev) {
    if (dev <= C.step2.perfectDev + EPS) return 'perfect';
    if (dev <= C.step2.goodDev + EPS) return 'good';
    return 'off';
  }
  function gradeStep2(teaId, potId, dev) { return worse(gradePot(teaId, potId), gradeRinse(dev)); }

  /* Bước 3: lượng trà sau t giây giữ liên tục (tốc độ = startRate + accel*t) */
  function gramsAfter(t) { return C.step3.startRate * t + 0.5 * C.step3.accel * t * t; }
  function gradeStep3(grams, target) {
    var d = grams - target;
    if (within(d, C.step3.perfectDiff)) return 'perfect';
    if (within(d, C.step3.goodDiff)) return 'good';
    return 'off';
  }

  /* Bước 4 */
  function leavesDropped(tiltSec) {
    var s = C.step4;
    if (tiltSec >= s.tiltMinSec - EPS) return 0;
    return Math.ceil((s.tiltMinSec - tiltSec) / s.secPerLeaf - EPS);
  }
  // m: { offRatio, speedVar, centerSec, startDelay, tiltSec }
  function step4Errors(m) {
    var s = C.step4, list = [];
    if (m.offRatio > s.offTrackMaxRatio + EPS || m.speedVar > s.speedVarMax + EPS) list.push('A');
    if (m.centerSec > s.centerMaxSec + EPS) list.push('B');
    if (m.startDelay < s.waitMin - EPS || m.startDelay > s.waitMax + EPS) list.push('C');
    if (leavesDropped(m.tiltSec) >= s.leavesForError) list.push('D');
    return list;
  }
  function gradeStep4(errorCount) {
    if (errorCount <= 0) return 'perfect';
    if (errorCount === 1) return 'good';
    return 'off';
  }

  /* Bước 5 */
  function hexToRgb(h) { var n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  function rgbToHex(c) { return '#' + c.map(function (v) { return ('0' + Math.round(v).toString(16)).slice(-2); }).join('').toUpperCase(); }
  function colorAt(p) {
    var st = C.step5.colorStops;
    p = Math.max(st[0][0], Math.min(st[st.length - 1][0], p));
    for (var i = 0; i < st.length - 1; i++) {
      var a = st[i], b = st[i + 1];
      if (p <= b[0]) {
        var f = (p - a[0]) / (b[0] - a[0]), ca = hexToRgb(a[1]), cb = hexToRgb(b[1]);
        return rgbToHex([0, 1, 2].map(function (k) { return ca[k] + (cb[k] - ca[k]) * f; }));
      }
    }
    return st[st.length - 1][1];
  }
  function gradeStep5(p, t, tempAtPour, autoPoured) {
    if (autoPoured) return 'off';
    var d = p - t, g;
    if (within(d, C.step5.perfectDiff)) g = 'perfect';
    else if (within(d, C.step5.goodDiff)) g = 'good';
    else g = 'off';
    if (tempAtPour < C.step5.minPourTemp - EPS) g = lowerGrade(g);
    return g;
  }

  /* Bước 6: levels = % chiều cao lòng chén của 3 chén */
  function gradeStep6(levels) {
    var s = C.step6;
    var hi = Math.max.apply(null, levels), lo = Math.min.apply(null, levels), spread = hi - lo;
    if (levels.some(function (v) { return v > s.overflowPct + EPS; })) return 'off';
    var inR = function (a, b) { return levels.every(function (v) { return v >= a - EPS && v <= b + EPS; }); };
    if (inR(s.perfectMin, s.perfectMax) && spread <= s.perfectSpread + EPS) return 'perfect';
    if (inR(s.goodMin, s.goodMax) && spread <= s.goodSpread + EPS) return 'good';
    return 'off';
  }

  /* Tổng kết ván */
  function summarize(grades, levelIdx) {
    var R = C.rewards;
    var score = 0, perfect = 0, off = 0;
    grades.forEach(function (g) { score += C.points[g] || 0; if (g === 'perfect') perfect++; if (g === 'off') off++; });
    var chuanVi = off === 0 && perfect >= R.chuanViMinPerfect;
    var small = perfect >= R.smallGiftMinPerfect;
    var gift = null;
    if (chuanVi) gift = (levelIdx + 1 === R.bigVoucherLevel) ? 'bigVoucher' : 'voucher';
    else if (small) gift = 'smallGift';
    return {
      score: score, max: grades.length * C.points.perfect, perfect: perfect, off: off,
      chuanVi: chuanVi, gift: gift, unlocksNext: small,
      needPerfect: Math.max(0, R.smallGiftMinPerfect - perfect)
    };
  }

  var Scoring = {
    mixTemp: mixTemp, gradeStep1: gradeStep1,
    gradePot: gradePot, gradeRinse: gradeRinse, gradeStep2: gradeStep2,
    gramsAfter: gramsAfter, gradeStep3: gradeStep3,
    leavesDropped: leavesDropped, step4Errors: step4Errors, gradeStep4: gradeStep4,
    colorAt: colorAt, gradeStep5: gradeStep5,
    gradeStep6: gradeStep6, lowerGrade: lowerGrade, summarize: summarize
  };
  global.Scoring = Scoring;
  if (typeof module !== 'undefined' && module.exports) module.exports = Scoring;
  if (typeof document === 'undefined') return;   // chạy test trong Node: dừng ở đây

  /* =========================================================
   * PHẦN 2. GAME
   * ======================================================= */
  var DEBUG = /[?&]debug=1\b/.test(location.search);
  var stage = document.getElementById('stage');
  var screenEl = document.getElementById('screen');
  var STEP_NAMES = ['Pha nhiệt độ', 'Chọn ấm và tráng ấm', 'Cân trà', 'Rửa trà', 'Hãm trà', 'Rót đều ra chén'];
  var SUM_NAMES = ['Pha nhiệt độ', 'Ấm và tráng ấm', 'Cân trà', 'Rửa trà', 'Hãm trà', 'Rót chén'];
  var GRADE_TEXT = { perfect: 'Hoàn hảo', good: 'Tốt', off: 'Lệch' };
  var RESULT_TITLE = { perfect: 'Hoàn hảo!', good: 'Tốt!', off: 'Lệch rồi' };
  // Chữ bổ sung (không có trong danh sách chữ gốc), sửa ở đây nếu cần
  var EXTRA = {
    howToTitle: 'Cách chơi',
    howTo: [
      'Mỗi ván, khách gọi một ly trà. Hãy nhớ kỹ đơn rồi pha qua 6 bước.',
      'Mỗi bước được chấm Hoàn hảo, Tốt hoặc Lệch. Bước Lệch được thử lại một lần.',
      'Đạt từ 3 bước Hoàn hảo để nhận quà nhỏ và mở cấp tiếp theo. Không bước nào Lệch và từ 4 bước Hoàn hảo là Trà chuẩn vị.',
      'Quên đơn thì mở sổ tay ở góc phải.'
    ],
    giftLimit: 'Hôm nay máy này đã nhận quà. Mời bạn quay lại vào ngày mai.',
    waterLabel: 'Lượng nước',
    potLabel: 'Ấm',
    rinseLabel: 'Độ lệch khi tráng',
    errorsLabel: 'Số lỗi',
    errA: 'Rót lệch vòng dẫn',
    errB: 'Rót vào giữa lá',
    errCEarly: 'Đổ nước quá sớm',
    errCLate: 'Đổ nước quá muộn',
    threshold: 'ngưỡng',
    belowTemp: 'Nhiệt độ khi rót',
    target: 'mục tiêu',
    max: 'tối đa'
  };

  /* ---------- Tiện ích ---------- */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function k(root, key) { return root.querySelector('[data-k="' + key + '"]'); }
  function el(html) { var t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function rand(a, b) { return a + Math.random() * (b - a); }
  function fmt(n, d) {
    var s = Number(n).toFixed(d == null ? 1 : d);
    if (s.indexOf('.') >= 0) s = s.replace(/0+$/, '').replace(/\.$/, '');
    return s.replace('.', ',');
  }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function dmy(d) { return pad2(d.getDate()) + '/' + pad2(d.getMonth() + 1) + '/' + d.getFullYear(); }
  function dayKey(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
  function tf(node, x, y, extra) { node.style.transform = 'translate(' + x + 'px,' + y + 'px)' + (extra || ''); }

  /* ---------- Lưu trữ ---------- */
  var Store = {
    d: null,
    load: function () {
      var d = null;
      try { d = JSON.parse(localStorage.getItem(C.storageKey)); } catch (e) { d = null; }
      d = d && typeof d === 'object' ? d : {};
      d.unlocked = d.unlocked || 1;          // cấp cao nhất đã mở (1..3)
      d.best = d.best || 0;                  // kỷ lục điểm
      d.bestByLevel = d.bestByLevel || [0, 0, 0];
      d.games = d.games || 0;                // số ván đã chơi xong
      d.gifts = Array.isArray(d.gifts) ? d.gifts : []; // quà đã nhận kèm ngày
      this.d = d;
    },
    save: function () { try { localStorage.setItem(C.storageKey, JSON.stringify(this.d)); } catch (e) { /* bỏ qua */ } }
  };

  /* ---------- Vòng lặp khung hình ---------- */
  var tweens = [];
  var active = null;         // bước đang chạy: { update(dt), runWhilePaused }
  var paused = false;
  var lastTs = 0;
  function tween(dur, fn, done) { var t = { t: 0, d: dur, fn: fn, done: done }; tweens.push(t); return t; }
  function after(sec, fn) { return tween(sec, null, fn); }
  function frame(ts) {
    var dt = lastTs ? Math.min(0.25, (ts - lastTs) / 1000) : 0;
    lastTs = ts;
    if (active && active.update && (!paused || active.runWhilePaused)) active.update(dt);
    var list = tweens.slice();
    for (var i = 0; i < list.length; i++) {
      var tw = list[i];
      if (tweens.indexOf(tw) < 0) continue;
      tw.t += dt;
      var p = tw.d > 0 ? Math.min(1, tw.t / tw.d) : 1;
      if (tw.fn) tw.fn(p);
      if (p >= 1) { tweens.splice(tweens.indexOf(tw), 1); if (tw.done) tw.done(); }
    }
    requestAnimationFrame(frame);
  }

  /* ---------- Co giãn khung và tọa độ chạm ---------- */
  var scale = 1;
  function fit() {
    var vw = window.innerWidth, vh = window.innerHeight;
    scale = Math.min(vw / 390, vh / 844);
    stage.style.transform = 'scale(' + scale + ')';
  }
  function toStage(e) {
    var r = stage.getBoundingClientRect();
    return { x: (e.clientX - r.left) / scale, y: (e.clientY - r.top) / scale };
  }
  // Kéo/giữ bằng Pointer Events, giữ con trỏ trong phần tử cho đến khi thả
  function onPointer(node, h) {
    var id = null;
    node.addEventListener('pointerdown', function (e) {
      if (id !== null || node.disabled) return;
      id = e.pointerId;
      try { node.setPointerCapture(id); } catch (err) { /* */ }
      e.preventDefault();
      if (h.down) h.down(toStage(e), e);
    });
    node.addEventListener('pointermove', function (e) { if (e.pointerId === id && h.move) h.move(toStage(e), e); });
    function end(e) { if (e.pointerId !== id) return; id = null; if (h.up) h.up(toStage(e), e); }
    node.addEventListener('pointerup', end);
    node.addEventListener('pointercancel', end);
    node.addEventListener('lostpointercapture', end);
    node.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  }
  function onTap(node, fn) {
    node.addEventListener('click', function (e) { if (!node.disabled) fn(e); });
  }

  /* ---------- Màn hình và lớp phủ ---------- */
  function setScreen(node) {
    tweens.length = 0; active = null; paused = false;
    screenEl.replaceChildren(node);
    dbg('');
  }
  function openOverlay(content, opts) {
    opts = opts || {};
    var ov = el('<div class="overlay"></div>');
    ov.appendChild(content);
    stage.appendChild(ov);
    paused = true;
    tween(0.18, function (p) { ov.style.opacity = p; content.style.transform = 'translateY(' + (1 - p) * 24 + 'px)'; });
    return {
      node: ov,
      close: function () {
        if (!ov.parentNode) return;
        ov.parentNode.removeChild(ov);
        if (!stage.querySelector('.overlay')) paused = false;
      }
    };
  }
  function closeAllOverlays() {
    Array.prototype.forEach.call(stage.querySelectorAll('.overlay'), function (o) { o.parentNode.removeChild(o); });
    paused = false;
  }

  /* ---------- Debug ---------- */
  var dbgEl = null;
  function dbg(text) {
    if (!DEBUG) return;
    if (!dbgEl) { dbgEl = el('<div id="debug"></div>'); stage.appendChild(dbgEl); }
    var base = G.order ? ('ĐƠN: ' + G.tea.name + ' · ' + G.str.name + ' | nhiệt mục tiêu ' + G.tea.temp + '°C | ' +
      G.str.grams + ' g | màu t=' + G.str.colorTarget + '% | ấm hợp: ' + C.pots[bestPot(G.order.tea)].name + ' | hãm ' + G.tea.brewSeconds + ' s') : 'debug';
    dbgEl.textContent = base + (text ? '\n' + text : '');
  }

  /* ---------- Hình vẽ (SVG tự sinh) ---------- */
  var uid = 0;
  function nid(p) { return p + (++uid); }
  var CUP_BODY = 'M8 16 C8 62 26 88 50 88 C74 88 92 62 92 16Z';
  // Nửa bề rộng lòng chén tại độ cao y (từ đường cong Bezier của thân chén)
  var cupHalfW = (function () {
    var pts = [];
    for (var i = 0; i <= 60; i++) {
      var t = i / 60, u = 1 - t;
      var x = u * u * u * 8 + 3 * u * u * t * 8 + 3 * u * t * t * 26 + t * t * t * 50;
      var y = u * u * u * 16 + 3 * u * u * t * 62 + 3 * u * t * t * 88 + t * t * t * 88;
      pts.push([y, 50 - x]);
    }
    return function (y) {
      for (var j = 1; j < pts.length; j++) if (pts[j][0] >= y) {
        var a = pts[j - 1], b = pts[j], f = (y - a[0]) / ((b[0] - a[0]) || 1);
        return a[1] + (b[1] - a[1]) * f;
      }
      return 0;
    };
  })();
  function lighten(hex, f) { var c = hexToRgb(hex); return rgbToHex(c.map(function (v) { return v + (255 - v) * f; })); }
  function darken(hex, f) { var c = hexToRgb(hex); return rgbToHex(c.map(function (v) { return v * (1 - f); })); }
  // Chén thử. colors: danh sách lớp màu (chồng nhau, hòa bằng opacity)
  function cupSvg(o) {
    var cp = nid('cp'), gr = nid('cg');
    var layers = o.colors.map(function (c, i) {
      return '<g class="lay" style="opacity:' + (i === 0 ? 1 : 0) + '">' +
        '<rect x="-10" y="0" width="120" height="110" fill="' + c + '"/>' +
        '<rect x="-10" y="16" width="120" height="110" fill="' + darken(c, 0.12) + '" opacity=".45"/>' +
        '<g class="surf"><ellipse cx="0" cy="0" rx="1" ry=".2" fill="' + lighten(c, 0.3) + '" stroke="' + darken(c, 0.1) + '" stroke-width=".03"/></g></g>';
    }).join('');
    return '<svg viewBox="0 0 100 100" style="width:' + (o.w || 96) + 'px;height:' + Math.round((o.w || 96) * 0.95) + 'px;overflow:visible;filter:drop-shadow(0 8px 5px rgba(11,74,58,.28))">' +
      '<defs><clipPath id="' + cp + '"><path d="' + CUP_BODY + '"/></clipPath>' +
      '<linearGradient id="' + gr + '" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#E4EDF4"/><stop offset=".3" stop-color="#FFFFFF"/><stop offset=".7" stop-color="#F6F9FB"/><stop offset="1" stop-color="#C9D8E4"/></linearGradient></defs>' +
      '<ellipse cx="50" cy="93" rx="30" ry="4" fill="#9FB8A6" opacity=".6"/>' +
      '<path d="' + CUP_BODY + '" fill="url(#' + gr + ')"/>' +
      '<g clip-path="url(#' + cp + ')"><g class="liq">' + layers + '</g></g>' +
      (o.mark ? '<path class="mark" d="M10 37.6 Q50 45.6 90 37.6" stroke="#F0B400" stroke-width="3" stroke-dasharray="5 4" fill="none"/>' : '') +
      '<path d="' + CUP_BODY + '" fill="none" stroke="#A9BCCD" stroke-width="3.5"/>' +
      '<ellipse cx="50" cy="16" rx="42" ry="9" fill="none" stroke="#A9BCCD" stroke-width="3.5"/>' +
      '<path d="M16 28 C18 50 26 66 36 76" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" opacity=".8"/>' +
      (o.check ? '<g class="ok" style="opacity:0"><circle cx="86" cy="12" r="11" fill="#3F8F5B" stroke="#fff" stroke-width="2"/><path d="M80 12 L85 17 L92 7" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>' : '') +
      '</svg>';
  }
  // Đặt mực nước của chén (pct: % chiều cao lòng chén)
  function setCupLevel(cupRoot, pct) {
    var liq = cupRoot.querySelector('.liq');
    if (pct <= 0.01) { liq.style.opacity = 0; return; }
    liq.style.opacity = 1;
    var y = 88 - 72 * clamp(pct, 0, 100) / 100;
    liq.style.transform = 'translate(0px,' + y + 'px)';
    var hw = cupHalfW(y);
    Array.prototype.forEach.call(cupRoot.querySelectorAll('.surf'), function (s) {
      s.style.transform = 'translate(50px,0px) scale(' + hw + ',' + hw + ')';
    });
  }
  // Hòa màu theo p: lớp i hiện đủ, lớp i+1 hiện theo tỉ lệ (tuyến tính giữa 2 nấc)
  function setCupColor(cupRoot, p) {
    var lays = cupRoot.querySelectorAll('.lay');
    var st = C.step5.colorStops, seg = 0;
    p = clamp(p, 0, 100);
    for (var i = 0; i < st.length - 1; i++) if (p >= st[i][0]) seg = i;
    if (seg > st.length - 2) seg = st.length - 2;
    var f = (p - st[seg][0]) / (st[seg + 1][0] - st[seg][0]);
    for (var j = 0; j < lays.length; j++) {
      lays[j].style.opacity = j <= seg ? 1 : (j === seg + 1 ? f : 0);
    }
  }
  function beakerSvg() {
    var ticks = '', labels = '';
    for (var ml = 25; ml <= 200; ml += 25) {
      var y = 240 - ml, major = ml % 50 === 0;
      ticks += '<line x1="16" y1="' + y + '" x2="' + (ml === 200 ? 50 : major ? 38 : 28) + '" y2="' + y + '" stroke="' + (ml === 200 ? '#F0B400' : '#6FA2BC') + '" stroke-width="' + (ml === 200 ? 3 : 2) + '"/>';
      if (major) labels += '<text x="' + (ml === 200 ? 54 : 42) + '" y="' + (y + 4) + '" font-family="Be Vietnam Pro,sans-serif" font-size="11" font-weight="800" fill="#3F78A0">' + ml + '</text>';
    }
    return '<svg viewBox="0 0 128 260" style="width:128px;height:260px;overflow:visible;filter:drop-shadow(0 8px 5px rgba(11,74,58,.28))">' +
      '<defs><clipPath id="bkc"><path d="M16 22 H112 V230 C112 240 106 246 96 246 H32 C22 246 16 240 16 230Z"/></clipPath>' +
      '<linearGradient id="bkg" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#D9EEF5"/><stop offset=".3" stop-color="#FFFFFF" stop-opacity=".85"/><stop offset=".75" stop-color="#EAF6FA"/><stop offset="1" stop-color="#B6D6E2"/></linearGradient>' +
      '<linearGradient id="bkw" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ACCABB"/><stop offset=".35" stop-color="#CFE8DC"/><stop offset="1" stop-color="#9DB8AB"/></linearGradient></defs>' +
      '<ellipse cx="64" cy="252" rx="52" ry="6" fill="rgba(11,74,58,.3)"/>' +
      '<path d="M16 22 H112 V230 C112 240 106 246 96 246 H32 C22 246 16 240 16 230Z" fill="url(#bkg)"/>' +
      '<g clip-path="url(#bkc)"><g class="water" style="transform:translate(0px,260px)"><rect x="0" y="0" width="128" height="260" fill="url(#bkw)"/><ellipse cx="64" cy="0" rx="48" ry="7" fill="#E2F1EA"/></g></g>' +
      ticks + labels +
      '<path d="M16 22 H112 V230 C112 240 106 246 96 246 H32 C22 246 16 240 16 230Z" fill="none" stroke="#6FA2BC" stroke-width="4"/>' +
      '<ellipse cx="64" cy="22" rx="48" ry="9" fill="#F4FBFD" fill-opacity=".6" stroke="#6FA2BC" stroke-width="4"/>' +
      '<path d="M100 60 V120" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".6"/></svg>';
  }
  function thermoY(T) { return 190 - (clamp(T, 20, 100) - 20) * 2.2; }
  function thermoSvg(target) {
    var t = '';
    for (var T = 20; T <= 100; T += 10) {
      var y = thermoY(T);
      t += '<line x1="27" y1="' + y + '" x2="' + (T % 20 === 0 ? 35 : 32) + '" y2="' + y + '" stroke="#6FA2BC" stroke-width="2"/>';
      if (T % 20 === 0) t += '<text x="38" y="' + (y + 4) + '" font-family="Be Vietnam Pro,sans-serif" font-size="11" font-weight="800" fill="#3F78A0">' + T + '</text>';
    }
    var ty = thermoY(target);
    return '<svg viewBox="0 0 64 230" style="width:64px;height:230px;overflow:visible;filter:drop-shadow(0 8px 5px rgba(11,74,58,.28))">' +
      '<defs><radialGradient id="tbb" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#FF8E7F"/><stop offset="1" stop-color="#B02A20"/></radialGradient>' +
      '<linearGradient id="ttb" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#E4EEF3"/><stop offset=".4" stop-color="#FFFFFF"/><stop offset="1" stop-color="#C6D8E2"/></linearGradient></defs>' +
      '<rect x="13" y="8" width="14" height="182" rx="7" fill="url(#ttb)" stroke="#6FA2BC" stroke-width="3"/>' +
      '<g class="merc" style="transform-box:fill-box;transform-origin:50% 100%;transform:scaleY(0.03)"><rect x="17" y="14" width="6" height="186" rx="3" fill="#D8392C"/><rect x="18" y="14" width="2" height="186" fill="#FF9C90"/></g>' +
      '<circle cx="20" cy="196" r="18" fill="url(#tbb)" stroke="#8F2A22" stroke-width="3"/><circle cx="14" cy="190" r="4" fill="#fff" opacity=".7"/>' +
      t + '<line x1="2" y1="' + ty + '" x2="34" y2="' + ty + '" stroke="#F0B400" stroke-width="3" stroke-dasharray="4 3"/></svg>';
  }
  function plateSvg(R) {
    return '<svg viewBox="0 0 390 330" style="width:390px;height:330px;overflow:visible">' +
      '<defs><radialGradient id="pr" cx=".35" cy=".3" r=".9"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".6" stop-color="#F3EEDD"/><stop offset="1" stop-color="#C9C1A8"/></radialGradient>' +
      '<radialGradient id="pi" cx=".5" cy=".55" r=".6"><stop offset="0" stop-color="#F6FAF3"/><stop offset=".7" stop-color="#E4EEE2"/><stop offset="1" stop-color="#B8C9B8"/></radialGradient>' +
      '<linearGradient id="pl" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#A5E26A"/><stop offset="1" stop-color="#3FA23A"/></linearGradient>' +
      '<radialGradient id="pg" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="rgba(11,74,58,.4)"/><stop offset="1" stop-color="rgba(11,74,58,0)"/></radialGradient></defs>' +
      '<ellipse cx="195" cy="236" rx="130" ry="108" fill="url(#pg)"/>' +
      '<circle cx="195" cy="215" r="114" fill="url(#pr)" stroke="#A9BCCD" stroke-width="5"/>' +
      '<circle cx="195" cy="215" r="98" fill="url(#pi)" stroke="#9FB2A6" stroke-width="3"/>' +
      '<circle class="pw" cx="195" cy="215" r="97" fill="#BFE3F0" style="opacity:0"/>' +
      '<path d="M105 175 C118 140 160 118 200 118" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round" opacity=".8"/>' +
      '<g fill="url(#pl)" stroke="#2F8A3A" stroke-width="1.5"><ellipse cx="170" cy="200" rx="22" ry="9" transform="rotate(-30 170 200)"/><ellipse cx="222" cy="205" rx="22" ry="9" transform="rotate(25 222 205)"/><ellipse cx="195" cy="232" rx="24" ry="9"/><ellipse cx="190" cy="190" rx="20" ry="8" transform="rotate(70 190 190)"/></g>' +
      '<g class="guides"><circle cx="195" cy="215" r="' + C.step4.centerRadius + '" fill="#C8372D" opacity=".18"/>' +
      '<path d="M180 200 L210 230 M210 200 L180 230" stroke="#C8372D" stroke-width="4" stroke-linecap="round" opacity=".55"/>' +
      '<circle cx="195" cy="215" r="' + R + '" fill="none" stroke="#F0B400" stroke-width="6" stroke-dasharray="12 9" stroke-linecap="round"/></g>' +
      '<path class="arrow" d="M330 160 C344 190 344 240 330 270 M330 270 L324 256 M330 270 L344 262" stroke="#5E6B64" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  }
  var LEAF = '<svg viewBox="0 0 20 10" style="width:16px;height:8px;display:block"><ellipse cx="10" cy="5" rx="9" ry="4" fill="#6CC055" stroke="#2F8A3A" stroke-width="1.2"/></svg>';
  function resultIcon(g) {
    if (g === 'perfect') return '<svg class="res-ic" viewBox="0 0 84 84"><defs><radialGradient id="rs" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#FFF2A8"/><stop offset="1" stop-color="#FFB300"/></radialGradient></defs><circle cx="42" cy="46" r="34" fill="#0B4A3A" opacity=".15"/><path d="M42 8 L52 30 L76 32 L58 48 L64 72 L42 59 L20 72 L26 48 L8 32 L32 30Z" fill="url(#rs)" stroke="#C98A00" stroke-width="3" stroke-linejoin="round"/><path d="M30 26 L38 24" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".8"/></svg>';
    if (g === 'good') return '<svg class="res-ic" viewBox="0 0 84 84"><defs><radialGradient id="rg" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#C9F09A"/><stop offset="1" stop-color="#3F8F5B"/></radialGradient></defs><circle cx="42" cy="44" r="32" fill="url(#rg)" stroke="#226B2B" stroke-width="3"/><path d="M28 44 L38 54 L58 32" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    return '<svg class="res-ic" viewBox="0 0 84 84"><defs><radialGradient id="ro" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#FF9C90"/><stop offset="1" stop-color="#C8372D"/></radialGradient></defs><circle cx="42" cy="44" r="32" fill="url(#ro)" stroke="#8F231B" stroke-width="3"/><path d="M42 26 V48" stroke="#fff" stroke-width="7" stroke-linecap="round"/><circle cx="42" cy="60" r="4.5" fill="#fff"/></svg>';
  }
  function img(name, style, extra) { return '<img src="assets/' + name + '.svg" alt="" style="' + (style || '') + '" ' + (extra || '') + '>'; }

  /* ---------- Trạng thái ván ---------- */
  var G = {
    level: 0, order: null, tea: null, str: null,
    results: [], retried: [], notebookUsed: 0,
    brewTemp: null, potId: null, mode: 'flow', gift: null, recorded: false
  };
  function bestPot(teaId) {
    var p = C.teas[teaId].pots;
    for (var id in p) if (p[id] === 'perfect') return id;
    return C.potOrder[0];
  }
  function lv() { return C.levels[G.level]; }
  function chipText() { return G.tea.name + ' · ' + G.str.name + ' · ' + G.tea.temp + '°C'; }
  function pickOrder() {
    var combos = [];
    Object.keys(C.teas).forEach(function (t) { Object.keys(C.strengths).forEach(function (s) { combos.push(t + '|' + s); }); });
    var last = Store.d.lastOrder;
    var pool = combos.filter(function (c) { return c !== last; });
    var pick = pool[Math.floor(Math.random() * pool.length)];
    Store.d.lastOrder = pick; Store.save();
    var parts = pick.split('|');
    return { tea: parts[0], str: parts[1] };
  }
  function notebookLeft() {
    var lim = lv().notebookUses;
    return lim == null ? Infinity : Math.max(0, lim - G.notebookUsed);
  }

  /* ---------- Thành phần chung ---------- */
  function topBar(opts) {
    var left = notebookLeft();
    var bar = el('<div class="topbar">' +
      '<button class="btn-round" data-k="back" aria-label="Quay lại">' + img('icon-back') + '</button>' +
      (opts.chip ? '<div class="chip-cream">' + chipText() + '</div>' : '') +
      (opts.book ? '<button class="btn-round" data-k="book" aria-label="Sổ tay">' + img('icon-book') +
        (left !== Infinity ? '<span class="badge">' + left + '</span>' : '') + '</button>' : '<div class="spacer48"></div>') +
      '</div>');
    onTap(k(bar, 'back'), function () { opts.onBack ? opts.onBack() : goHome(); });
    var b = k(bar, 'book');
    if (b) {
      if (left <= 0) b.disabled = true;
      onTap(b, function () { openNotebook(b); });
    }
    return bar;
  }
  function progressDots(i) {
    var html = '<div class="progress"><div class="dots">';
    for (var j = 0; j < 6; j++) {
      var r = G.results[j];
      if (j === i) html += '<div class="dot cur"></div>';
      else if (r) html += '<div class="dot done ' + r.grade + '">' + img('icon-check') + '</div>';
      else html += '<div class="dot"></div>';
    }
    return html + '</div><div class="step-title">Bước ' + (i + 1) + '/6: ' + STEP_NAMES[i] + '</div></div>';
  }
  function stepShell(i) {
    var root = el('<div class="screen"></div>');
    root.appendChild(topBar({ chip: true, book: true }));
    root.insertAdjacentHTML('beforeend', progressDots(i));
    return root;
  }

  /* ---------- Sổ tay ---------- */
  function openNotebook(btn) {
    if (notebookLeft() <= 0) return;
    G.notebookUsed++;
    if (btn) {
      var left = notebookLeft();
      var badge = btn.querySelector('.badge');
      if (badge) badge.textContent = left;
      if (left <= 0) btn.disabled = true;
    }
    var rows1 = Object.keys(C.teas).map(function (id) {
      var t = C.teas[id];
      return '<div class="tr card-green"><span>' + t.name + '</span><span>' + t.temp + '°C</span><span>' + C.pots[bestPot(id)].name.toLowerCase() + '</span></div>';
    }).join('');
    var rows2 = Object.keys(C.strengths).map(function (id) {
      var s = C.strengths[id];
      return '<div class="tr card-green"><span>' + s.name + '</span><span>' + fmt(s.grams, 1) + ' g</span></div>';
    }).join('');
    var sheet = el('<div class="sheet card">' +
      '<h2>Sổ tay pha trà</h2>' +
      '<div class="sec-title">Nhiệt độ và ấm</div><div class="tbl">' + rows1 + '</div>' +
      '<div class="sec-title">Lượng trà</div><div class="tbl">' + rows2 + '</div>' +
      '<p>Mở sổ tay không tốn điểm, nhưng mỗi ván chỉ mở được vài lần</p>' +
      '<button class="btn-primary" data-k="ok">Đã hiểu</button></div>');
    var ov = openOverlay(sheet);
    onTap(k(sheet, 'ok'), ov.close);
  }
  function openHowTo() {
    var sheet = el('<div class="sheet card"><h2>' + EXTRA.howToTitle + '</h2>' +
      EXTRA.howTo.map(function (t) { return '<div class="res-line card-green" style="font-weight:600">' + t + '</div>'; }).join('') +
      '<button class="btn-primary" data-k="ok">Đã hiểu</button></div>');
    var ov = openOverlay(sheet);
    onTap(k(sheet, 'ok'), ov.close);
  }

  /* =========================================================
   * S0: MÀN CHỜ, CHỌN CẤP
   * ======================================================= */
  var selLevel = null;
  function goHome() {
    closeAllOverlays();
    G.order = null;
    if (selLevel == null || selLevel >= Store.d.unlocked) selLevel = Store.d.unlocked - 1;
    var root = el('<div class="screen"></div>');
    var lvHtml = C.levels.map(function (L, i) {
      var open = i < Store.d.unlocked;
      var sprouts = ''; for (var j = 0; j <= i; j++) sprouts += img('sprout');
      return '<button class="lvl' + (open ? ' open' : '') + (i === selLevel ? ' sel' : '') + '" data-lv="' + i + '"' + (open ? '' : ' disabled') + '>' +
        '<div class="sprouts">' + sprouts + '</div><div>' + L.name + '</div>' +
        (open ? (i === selLevel ? '<svg class="state" viewBox="0 0 24 24"><circle cx="12" cy="12" r="12" fill="#2F8A3A"/><path d="M6.5 12.5 L10.5 16.5 L17.5 8" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>' : '<div class="state"></div>')
          : '<svg class="state" viewBox="0 0 24 24"><rect x="5" y="10" width="14" height="11" rx="3" fill="#8E9A92"/><rect x="5" y="10" width="14" height="4" rx="2" fill="#B4BFB7"/><path d="M8 10 V7 C8 3 16 3 16 7 V10" stroke="#8E9A92" stroke-width="3" fill="none"/></svg>') +
        '</button>';
    }).join('');
    root.innerHTML =
      '<div class="abs" style="left:70px;top:70px;width:250px;height:250px;border-radius:50%;background:radial-gradient(circle,rgba(255,244,170,.9),rgba(255,244,170,0) 65%)"></div>' +
      img('steam', 'position:absolute;left:20px;top:80px;width:70px') + img('steam', 'position:absolute;left:300px;top:80px;width:70px') +
      '<div class="abs will" data-k="hero" style="left:75px;top:96px;width:240px">' + img('pot-su', 'width:240px;display:block') + '</div>' +
      '<div class="h-3d" style="top:296px">Pha Trà Chuẩn Vị</div>' +
      '<div class="abs" style="left:24px;right:24px;top:362px;display:flex;gap:8px">' +
      ['6 bước', 'Chính xác từng bước', 'Pha chuẩn nhận quà'].map(function (t) {
        return '<div class="chip-cream" style="flex:1;min-height:48px;padding:6px 8px;display:flex;align-items:center;justify-content:center;text-align:center;white-space:normal;font-size:12.5px;line-height:1.2">' + t + '</div>';
      }).join('') + '</div>' +
      '<div class="abs card-green" style="left:24px;right:24px;top:432px;padding:16px 14px 14px;display:flex;flex-direction:column;gap:12px">' +
      '<div style="text-align:center;font-size:18px;font-weight:800;text-shadow:0 2px 0 #fff">Cấp độ</div>' +
      '<div class="levels">' + lvHtml + '</div>' +
      '<div style="text-align:center;font-size:13px;font-weight:600;color:var(--muted)">Nhận quà nhỏ ở cấp trước để mở</div></div>' +
      '<button class="btn-primary" data-k="start" style="top:688px">Bắt đầu</button>' +
      '<div class="center-x" style="top:768px"><button class="btn-link" data-k="how">Cách chơi</button></div>';
    Array.prototype.forEach.call(root.querySelectorAll('.lvl'), function (b) {
      onTap(b, function () { selLevel = +b.getAttribute('data-lv'); goHome(); });
    });
    onTap(k(root, 'start'), function () { newGame(selLevel); });
    onTap(k(root, 'how'), openHowTo);
    setScreen(root);
    var hero = k(root, 'hero'), t = 0;
    active = { update: function (dt) { t += dt; hero.style.transform = 'translateY(' + Math.sin(t * 1.6) * 5 + 'px)'; } };
  }

  /* =========================================================
   * S1: ĐƠN CỦA KHÁCH
   * ======================================================= */
  function newGame(levelIdx) {
    G.level = levelIdx;
    G.order = pickOrder();
    G.tea = C.teas[G.order.tea];
    G.str = C.strengths[G.order.str];
    G.results = []; G.retried = [false, false, false, false, false, false];
    G.notebookUsed = 0; G.brewTemp = null; G.potId = null; G.mode = 'flow'; G.gift = null; G.recorded = false;
    showOrder();
  }
  function showOrder() {
    var root = el('<div class="screen"></div>');
    root.appendChild(topBar({ chip: false, book: true }));
    var color = colorAt(G.str.colorTarget);
    var row = function (icon, lb, vl) {
      return '<div class="row-info card-green"><div class="ic">' + icon + '</div><div class="lb">' + lb + '</div><div class="vl">' + vl + '</div></div>';
    };
    root.insertAdjacentHTML('beforeend',
      '<div class="h-3d" style="top:88px;font-size:30px">Đơn của khách</div>' +
      '<div class="abs card" style="left:24px;right:24px;top:146px;padding:20px;display:flex;flex-direction:column;gap:12px">' +
      '<div style="display:flex;flex-direction:column;align-items:center;gap:6px"><div data-k="cup">' + cupSvg({ colors: [color], w: 120 }) + '</div>' +
      '<div style="font-size:13px;font-weight:700;color:var(--muted)">Màu nước mong muốn</div></div>' +
      row(img('sprout', 'width:22px;height:23px'), 'Trà', G.tea.name) +
      row(img('icon-thermo'), 'Nhiệt độ', G.tea.temp + '°C') +
      row(img('icon-weight'), 'Độ đặc', G.str.name) + '</div>' +
      '<div class="center-x" style="top:600px"><div class="chip-cream" style="font-size:14px;padding:10px 18px">Nhớ kỹ đơn này, mỗi ván một khác</div></div>' +
      '<button class="btn-primary" data-k="go" style="top:716px">Bắt đầu pha</button>');
    setCupLevel(k(root, 'cup'), 80);
    onTap(k(root, 'go'), function () { startStep(0); });
    setScreen(root);
    dbg('');
  }

  /* =========================================================
   * ĐIỀU PHỐI 6 BƯỚC
   * ======================================================= */
  var STEPS;
  function startStep(i) {
    closeAllOverlays();
    var ctx = { i: i, lv: lv(), tea: G.tea, str: G.str, finish: function (res) { onStepDone(i, res); } };
    var step = STEPS[i](ctx);
    setScreen(step.root);
    active = step;
  }
  function onStepDone(i, res) {
    res.points = C.points[res.grade];
    G.results[i] = res;
    after(0.35, function () { showStepResult(i); });
  }
  function nextAfterResult(i) {
    if (G.mode === 'fix' || i >= 5) showFinal();
    else startStep(i + 1);
  }
  function retryStep(i) {
    G.retried[i] = true;
    startStep(i);
  }

  /* S2 / S2b / S2c: kết quả từng bước */
  function showStepResult(i) {
    var res = G.results[i], g = res.grade;
    var canRetry = g === 'off' && !G.retried[i];
    var lines = res.lines.map(function (l) { return '<div class="res-line card-green"><span>' + l[0] + '</span><b>' + l[1] + '</b></div>'; }).join('');
    var sheet = el('<div class="sheet card">' + resultIcon(g) +
      '<div class="res-title ' + g + '">' + RESULT_TITLE[g] + '</div>' +
      '<div class="res-lines">' + lines + '</div>' +
      '<div class="res-score">Điểm <b>' + C.points[g] + '</b></div>' +
      (g !== 'perfect' ? '<p>Gần rồi, lần sau chính xác hơn</p>' : '') +
      (canRetry ? '<button class="btn-ghost" data-k="retry">Thử lại bước này</button>' : '') +
      '<button class="btn-primary" data-k="next">Bước tiếp theo</button></div>');
    var ov = openOverlay(sheet);
    onTap(k(sheet, 'next'), function () { ov.close(); nextAfterResult(i); });
    if (canRetry) onTap(k(sheet, 'retry'), function () { ov.close(); retryStep(i); });
    if (g === 'perfect') sparkle(sheet);
  }
  function sparkle(host) {
    for (var n = 0; n < 10; n++) (function (n) {
      var c = el('<div class="abs will" style="left:50%;top:70px;width:8px;height:14px;border-radius:3px;background:' + (n % 2 ? '#FFB800' : '#C8372D') + '"></div>');
      host.style.position = 'relative';
      host.appendChild(c);
      var a = (n / 10) * Math.PI * 2, d = rand(70, 130);
      tween(0.9, function (p) {
        c.style.transform = 'translate(' + Math.cos(a) * d * p + 'px,' + (Math.sin(a) * d * p + 60 * p * p) + 'px) rotate(' + p * 400 + 'deg)';
        c.style.opacity = 1 - p;
      }, function () { c.remove(); });
    })(n);
  }

  /* =========================================================
   * BƯỚC 1: PHA NHIỆT ĐỘ
   * ======================================================= */
  function stepTemp(ctx) {
    var S = C.step1, L = ctx.lv, target = ctx.tea.temp;
    var f = (target - S.coldTemp) / (S.boilTemp - S.coldTemp); // tỉ lệ nước sôi lý tưởng
    var root = stepShell(0);
    root.insertAdjacentHTML('beforeend',
      '<div class="center-x" style="top:152px"><div class="pill-target">Mục tiêu ' + target + '°C</div></div>' +
      img('kettle-hot', 'position:absolute;left:10px;top:200px;width:120px;transform-origin:70% 80%', 'class="will" data-k="khot"') +
      img('kettle-cold', 'position:absolute;left:262px;top:200px;width:120px;transform:scaleX(-1);transform-origin:30% 80%', 'class="will" data-k="kcold"') +
      '<svg class="abs" viewBox="0 0 390 160" style="left:0;top:220px;width:390px;height:160px;overflow:visible">' +
      '<g data-k="shot" style="opacity:0"><path d="M132 10 C150 60 168 90 172 150" stroke="#E4574C" stroke-width="8" fill="none" stroke-linecap="round" opacity=".9"/><path d="M132 10 C150 60 168 90 172 150" stroke="#FFB3AA" stroke-width="2.5" fill="none" stroke-linecap="round"/></g>' +
      '<g data-k="scold" style="opacity:0"><path d="M262 10 C244 60 224 90 220 150" stroke="#6AA9E0" stroke-width="8" fill="none" stroke-linecap="round" opacity=".9"/><path d="M262 10 C244 60 224 90 220 150" stroke="#C4E2FA" stroke-width="2.5" fill="none" stroke-linecap="round"/></g></svg>' +
      '<div class="abs" data-k="beaker" style="left:131px;top:330px">' + beakerSvg() + '</div>' +
      '<div class="abs" data-k="thermo" style="left:50px;top:356px">' + thermoSvg(target) + '</div>' +
      '<div class="bubble red" data-k="tl" style="left:30px;top:318px">--°C</div>' +
      '<div class="bubble" data-k="vl" style="left:268px;top:392px">0 / 200 ml</div>' +
      (L.hints ? '<div class="ratio-track" style="left:272px;top:448px;width:96px"><div class="fill" data-k="ratio"></div></div>' +
        '<div class="ratio-mark" style="left:' + (272 + 96 * f - 3) + 'px;top:442px"></div>' : '') +
      (L.distractions ? '<div class="fog will" data-k="fog" style="left:8px;top:360px;width:130px;height:150px"></div>' : '') +
      '<div class="note small" style="top:612px">Giữ nút để rót, thả khi bình đầy 200 ml</div>' +
      '<div class="abs" style="left:24px;right:24px;top:646px;display:flex;gap:14px">' +
      '<button class="btn-water hot" data-k="bhot">Nước sôi<span>' + S.boilTemp + '°C</span></button>' +
      '<button class="btn-water cold" data-k="bcold">Nước lọc<span>' + S.coldTemp + '°C</span></button></div>');

    var vb = 0, vc = 0, idle = 0, time = 0, hold = null, done = false, hist = [];
    var water = root.querySelector('.water'), merc = root.querySelector('.merc');
    var tl = k(root, 'tl'), vl = k(root, 'vl'), ratio = k(root, 'ratio'), fog = k(root, 'fog');
    var bh = k(root, 'bhot'), bc = k(root, 'bcold');
    function setHold(which) {
      hold = which;
      bh.classList.toggle('pressed', which === 'hot');
      bc.classList.toggle('pressed', which === 'cold');
      k(root, 'shot').style.opacity = which === 'hot' ? 1 : 0;
      k(root, 'scold').style.opacity = which === 'cold' ? 1 : 0;
      k(root, 'khot').style.transform = which === 'hot' ? 'rotate(16deg)' : '';
      k(root, 'kcold').style.transform = which === 'cold' ? 'scaleX(-1) rotate(16deg)' : 'scaleX(-1)';
    }
    [['hot', bh], ['cold', bc]].forEach(function (pair) {
      onPointer(pair[1], {
        down: function () { if (!done) setHold(pair[0]); },
        up: function () { if (hold === pair[0]) setHold(null); }
      });
    });
    function lock() {
      if (done) return;
      done = true; setHold(null); bh.disabled = bc.disabled = true;
      var vol = vb + vc, temp = mixTemp(vb, vc);
      G.brewTemp = temp == null ? S.coldTemp : temp;
      var grade = gradeStep1(vol, temp, target);
      after(0.5, function () {
        ctx.finish({
          grade: grade, lines: [
            ['Nhiệt độ', (temp == null ? '--' : fmt(temp, 1)) + '°C (' + EXTRA.target + ' ' + target + '°C)'],
            [EXTRA.waterLabel, Math.round(vol) + ' ml (' + EXTRA.target + ' 200 ml)']
          ]
        });
      });
    }
    return {
      root: root,
      update: function (dt) {
        time += dt;
        if (!done) {
          var total = vb + vc;
          if (hold) {
            var add = Math.min(S.flowMlPerSec * dt, S.maxMl - total);
            if (hold === 'hot') vb += add; else vc += add;
            idle = 0;
            if (vb + vc >= S.maxMl - 1e-9) lock();
          } else if (total > 0) {
            idle += dt;
            if (idle >= S.lockIdleSec) lock();
          }
        }
        var vol = vb + vc, temp = mixTemp(vb, vc);
        hist.push([time, temp]);
        // nhiệt kế (cấp 3 hiển thị trễ)
        var shown = temp;
        if (L.thermoDelaySec > 0) {
          shown = null;
          for (var i = hist.length - 1; i >= 0; i--) if (hist[i][0] <= time - L.thermoDelaySec) { shown = hist[i][1]; break; }
          while (hist.length > 2 && hist[1][0] < time - L.thermoDelaySec - 0.5) hist.shift();
        } else if (hist.length > 4) hist.shift();
        var T = shown == null ? 20 : shown;
        merc.style.transform = 'scaleY(' + ((200 - thermoY(T)) / 186) + ')';
        tl.textContent = shown == null ? '--°C' : Math.round(shown) + '°C';
        water.style.transform = 'translate(0px,' + (vol > 0 ? 240 - vol : 260) + 'px)';
        vl.textContent = Math.round(vol) + ' / 200 ml';
        if (ratio) ratio.style.transform = 'scaleX(' + (vol > 0 ? vb / vol : 0) + ')';
        if (fog) fog.style.opacity = 0.62 + 0.3 * Math.sin(time * 1.3);
        dbg('nhiệt thật ' + (temp == null ? '--' : temp.toFixed(2)) + '°C | ' + vol.toFixed(1) + ' ml | sôi ' + vb.toFixed(1) + ' / lọc ' + vc.toFixed(1) +
          ' | tỉ lệ sôi lý tưởng ' + (f * 100).toFixed(1) + '% (vd ' + (200 * f).toFixed(0) + ' ml sôi + ' + (200 * (1 - f)).toFixed(0) + ' ml lọc)');
      }
    };
  }

  /* =========================================================
   * BƯỚC 2: CHỌN ẤM VÀ TRÁNG ẤM
   * ======================================================= */
  function stepPot(ctx) {
    var S = C.step2, L = ctx.lv, best = bestPot(G.order.tea);
    var root = stepShell(1);
    var sel = null, phase = 'choose';
    var cards = C.potOrder.map(function (id) {
      var p = C.pots[id];
      return '<button class="pot-card" data-pot="' + id + '">' + img('pot-' + id) +
        '<div class="info"><div class="nm">' + p.name + '</div><div class="chip-soft">' + p.keep + '</div>' +
        (L.hints && id === best ? '<div class="chip-match">' + img('icon-check') + 'Hợp với trà này</div>' : '') + '</div></button>';
    }).join('');
    var choose = el('<div class="abs" style="inset:0">' +
      '<div class="note" style="top:146px;font-size:17px;font-weight:800;color:var(--ink)">Chọn ấm hợp với trà</div>' +
      '<div class="abs" style="left:24px;right:24px;top:184px;display:flex;flex-direction:column;gap:16px">' + cards + '</div>' +
      '<button class="btn-primary" data-k="pick" style="top:716px" disabled>Chọn</button></div>');
    root.appendChild(choose);
    Array.prototype.forEach.call(choose.querySelectorAll('.pot-card'), function (b) {
      onTap(b, function () {
        sel = b.getAttribute('data-pot');
        Array.prototype.forEach.call(choose.querySelectorAll('.pot-card'), function (x) { x.classList.toggle('sel', x === b); });
        k(choose, 'pick').disabled = false;
      });
    });
    onTap(k(choose, 'pick'), function () { if (sel) startRinse(); });

    // Tráng ấm
    var R = S.ringRadius, CX = 195, CY = 420, lap = L.rinseLapSec, total = lap * S.laps;
    var rinse, dot, finger, lapChip, started = false, el2 = 0, devSum = 0, devT = 0, down = false, fx = 0, fy = 0, done = false, pulse = 0;
    function startRinse() {
      phase = 'rinse';
      G.potId = sel;
      choose.remove();
      rinse = el('<div class="abs" style="inset:0">' +
        '<div class="center-x" style="top:146px"><div class="pill-green" data-k="lap">Vòng 1/' + S.laps + '</div></div>' +
        '<svg class="abs" viewBox="0 0 390 320" style="left:0;top:' + (CY - 160) + 'px;width:390px;height:320px;overflow:visible">' +
        '<circle cx="195" cy="160" r="' + (R + 18) + '" fill="rgba(255,255,255,.55)"/>' +
        '<circle cx="195" cy="160" r="' + R + '" fill="none" stroke="#F0B400" stroke-width="6" stroke-dasharray="12 9" stroke-linecap="round"/>' +
        '<path d="M' + (195 + R + 26) + ' 110 C' + (195 + R + 40) + ' 140 ' + (195 + R + 40) + ' 180 ' + (195 + R + 26) + ' 210 M' + (195 + R + 26) + ' 210 L' + (195 + R + 20) + ' 196 M' + (195 + R + 26) + ' 210 L' + (195 + R + 40) + ' 202" stroke="#5E6B64" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
        img('pot-' + sel, 'position:absolute;left:' + (CX - 80) + 'px;top:' + (CY - 62) + 'px;width:160px') +
        '<div class="abs will" data-k="finger" style="left:0;top:0;width:52px;height:52px;margin:-26px 0 0 -26px;border-radius:50%;background:radial-gradient(circle,rgba(124,200,240,.75),rgba(124,200,240,.15) 70%);border:3px solid #fff;opacity:0"></div>' +
        '<div class="abs will" data-k="dot" style="left:0;top:0;width:36px;height:36px;margin:-18px 0 0 -18px;border-radius:50%;background:radial-gradient(circle at 40% 35%,#FFFDE8,#FFD43B 55%,#F0A000);box-shadow:0 0 0 6px rgba(255,212,59,.35),0 0 22px 8px rgba(255,220,80,.75)"></div>' +
        '<div class="note" style="top:604px;font-size:17px;font-weight:800;color:var(--ink)">Xoay ngón tay theo chấm sáng</div>' +
        '<div class="abs" data-k="pad" style="left:0;top:130px;width:390px;height:714px;touch-action:none"></div></div>');
      root.appendChild(rinse);
      dot = k(rinse, 'dot'); finger = k(rinse, 'finger'); lapChip = k(rinse, 'lap');
      tf(dot, CX, CY - R);
      onPointer(k(rinse, 'pad'), {
        down: function (p) { down = true; fx = p.x; fy = p.y; started = true; finger.style.opacity = 1; tf(finger, fx, fy); },
        move: function (p) { fx = p.x; fy = p.y; tf(finger, fx, fy); },
        up: function () { down = false; finger.style.opacity = 0; }
      });
    }
    return {
      root: root,
      update: function (dt) {
        if (phase !== 'rinse' || done) return;
        if (!started) {
          pulse += dt;
          dot.style.transform = 'translate(' + CX + 'px,' + (CY - R) + 'px) scale(' + (1 + 0.15 * Math.sin(pulse * 6)) + ')';
          dbg('ấm chọn ' + C.pots[sel].name + ' (' + gradePot(G.order.tea, sel) + ') | chờ chạm để bắt đầu');
          return;
        }
        el2 = Math.min(total, el2 + dt);
        var th = -Math.PI / 2 + 2 * Math.PI * el2 / lap;
        var dx = CX + Math.cos(th) * R, dy = CY + Math.sin(th) * R;
        tf(dot, dx, dy);
        var d = down ? Math.min(1, Math.hypot(fx - dx, fy - dy) / R) : 1;
        devSum += d * dt; devT += dt;
        lapChip.textContent = 'Vòng ' + Math.min(S.laps, Math.floor(el2 / lap) + 1) + '/' + S.laps;
        var dev = devT ? devSum / devT : 0;
        dbg('ấm ' + C.pots[sel].name + ' (' + gradePot(G.order.tea, sel) + ') | độ lệch TB ' + (dev * 100).toFixed(1) + '% | ' + el2.toFixed(1) + '/' + total + ' s');
        if (el2 >= total) {
          done = true; finger.style.opacity = 0;
          var grade = gradeStep2(G.order.tea, sel, dev);
          after(0.3, function () {
            ctx.finish({
              grade: grade, lines: [
                [EXTRA.potLabel, C.pots[sel].name + ' (' + GRADE_TEXT[gradePot(G.order.tea, sel)] + ')'],
                [EXTRA.rinseLabel, Math.round(dev * 100) + '% (' + GRADE_TEXT[gradeRinse(dev)] + ')']
              ]
            });
          });
        }
      }
    };
  }

  /* =========================================================
   * BƯỚC 3: CÂN TRÀ
   * ======================================================= */
  function stepWeigh(ctx) {
    var S = C.step3, L = ctx.lv, target = ctx.str.grams, W = 330;
    var root = stepShell(2);
    var pos = function (g) { return clamp(g / S.scaleMaxG, 0, 1) * W; };
    root.insertAdjacentHTML('beforeend',
      '<div class="center-x" style="top:152px"><div class="pill-target">Mục tiêu ' + fmt(target, 1) + ' g</div></div>' +
      img('scale', 'position:absolute;left:65px;top:236px;width:260px') +
      img('pot-' + (G.potId || 'su'), 'position:absolute;left:140px;top:226px;width:110px') +
      '<div class="abs will" data-k="spoon" style="left:0;top:190px;width:390px;height:110px;transform-origin:252px 8px">' + img('spoon', 'width:390px;height:110px;display:block') + '</div>' +
      '<div class="scale-screen" data-k="scr" style="left:107px;top:370px;width:176px;height:44px">0 g</div>' +
      (L.hints ? '<div class="track" style="left:30px;top:470px;width:' + W + 'px">' +
        '<div class="zone soft" style="left:' + pos(target - S.goodDiff) + 'px;width:' + (pos(target + S.goodDiff) - pos(target - S.goodDiff)) + 'px"></div>' +
        '<div class="zone" style="left:' + pos(target - S.perfectDiff) + 'px;width:' + (pos(target + S.perfectDiff) - pos(target - S.perfectDiff)) + 'px"></div>' +
        '<div class="marker will" data-k="mk"></div></div>' +
        '<div class="abs" style="left:30px;top:506px;width:' + W + 'px;height:20px;font-size:13px;font-weight:700;color:var(--ink2)">' +
        '<span class="abs" style="left:0">0 g</span><span class="abs" style="left:' + pos(target) + 'px;transform:translateX(-50%)">' + fmt(target, 1) + ' g</span><span class="abs" style="right:0">' + S.scaleMaxG + ' g</span></div>' : '') +
      '<div class="note" style="top:546px">Thả khi đủ gram</div>' +
      '<div class="abs" style="left:0;right:0;top:590px;display:flex;flex-direction:column;align-items:center;gap:8px">' +
      '<button class="btn-hold" data-k="hold">' + img('icon-hand') + '</button>' +
      '<div style="font-size:18px;font-weight:800;color:var(--ink);text-shadow:0 2px 0 #fff">Giữ để đổ trà</div></div>');
    var holdBtn = k(root, 'hold'), scr = k(root, 'scr'), mk = k(root, 'mk'), spoon = k(root, 'spoon');
    var t = 0, g = 0, holding = false, locked = false, used = false, jit = 0, jitT = 0, leafAcc = 0;
    onPointer(holdBtn, {
      down: function () { if (used) return; used = true; holding = true; holdBtn.classList.add('pressed'); spoon.style.transform = 'rotate(10deg)'; },
      up: function () { if (holding) release(); }
    });
    function release() {
      holding = false; locked = true; holdBtn.classList.remove('pressed'); holdBtn.disabled = true; spoon.style.transform = '';
      var grade = gradeStep3(g, target);
      after(0.6, function () {
        ctx.finish({ grade: grade, lines: [['Lượng trà', fmt(g, 2) + ' g (' + EXTRA.target + ' ' + fmt(target, 1) + ' g)']] });
      });
    }
    function dropLeaf() {
      var lf = el('<div class="abs will" style="left:0;top:0">' + LEAF + '</div>');
      root.appendChild(lf);
      var x0 = rand(296, 320), y0 = rand(236, 246), x1 = rand(178, 212), y1 = rand(250, 262), r = rand(-200, 200);
      tween(0.45, function (p) {
        tf(lf, x0 + (x1 - x0) * p, y0 + (y1 - y0) * p - 30 * Math.sin(Math.PI * p), ' rotate(' + r * p + 'deg)');
        lf.style.opacity = p > 0.85 ? (1 - p) / 0.15 : 1;
      }, function () { lf.remove(); });
    }
    return {
      root: root,
      update: function (dt) {
        if (holding) {
          t += dt; g = gramsAfter(t);
          leafAcc += (S.startRate + S.accel * t) * dt;
          while (leafAcc > 0.25) { leafAcc -= 0.25; dropLeaf(); }
          if (g >= S.scaleMaxG * 2) release();
        }
        jitT += dt;
        if (L.scaleJitter > 0 && jitT > 0.12) { jitT = 0; jit = rand(-L.scaleJitter, L.scaleJitter); }
        var shown = Math.max(0, g + (L.scaleJitter > 0 && g > 0 ? jit : 0));
        if (L.scaleBlankRatio != null && g > L.scaleBlankRatio * target) scr.textContent = '';
        else scr.textContent = fmt(shown, 1).indexOf(',') < 0 ? fmt(shown, 1) + ',0 g' : fmt(shown, 1) + ' g';
        if (mk) mk.style.transform = 'translateX(' + pos(g) + 'px)';
        dbg('lượng thật ' + g.toFixed(3) + ' g | tốc độ ' + (S.startRate + S.accel * t).toFixed(2) + ' g/s | đã giữ ' + t.toFixed(2) + ' s');
      }
    };
  }

  /* =========================================================
   * BƯỚC 4: RỬA TRÀ
   * ======================================================= */
  function stepWash(ctx) {
    var S = C.step4, L = ctx.lv, R = L.washRingRadius, CX = 195, CY = 415;
    var root = stepShell(3);
    root.insertAdjacentHTML('beforeend',
      '<div class="center-x" style="top:150px"><div class="pill-green will" data-k="lap">Vòng 1/' + S.laps + '</div></div>' +
      img('kettle-hot', 'position:absolute;left:14px;top:178px;width:110px', 'class="will" data-k="kettle"') +
      '<div class="abs will" data-k="aroma" style="left:' + (CX - 132) + 'px;top:' + (CY - 132) + 'px;width:264px;height:264px;border-radius:50%;border:8px solid #FFD43B;box-shadow:0 0 26px 10px rgba(255,212,59,.8),inset 0 0 18px 6px rgba(255,212,59,.6);opacity:0"></div>' +
      '<div class="abs will" data-k="plate" style="left:0;top:200px;width:390px;height:330px;transform-origin:195px 215px">' + plateSvg(R) + '</div>' +
      '<div class="abs will" data-k="stream" style="left:0;top:0;width:10px;height:240px;margin-left:-5px;border-radius:5px;background:linear-gradient(180deg,rgba(207,234,244,0),#CFEAF4 30%,#7CC8F0);opacity:0"></div>' +
      '<div class="abs will" data-k="drop" style="left:0;top:0;width:44px;height:44px;margin:-22px 0 0 -22px;border-radius:50%;background:radial-gradient(circle,#fff 0 30%,#7CC8F0 32% 55%,rgba(124,200,240,0) 72%);opacity:0"></div>' +
      (L.distractions ? '<div class="fog will" data-k="fog" style="left:96px;top:300px;width:200px;height:180px"></div>' : '') +
      '<div class="center-x" style="top:150px"><div class="bubble will" data-k="leaves" style="position:static;opacity:0">Lá rơi: 0</div></div>' +
      '<div class="note big" data-k="n1" style="top:560px">Rót vòng quanh thành ấm</div>' +
      '<div class="note" data-k="n2" style="top:596px">Đừng rót vào giữa lá</div>' +
      '<div class="lever" data-k="lever" style="left:65px;top:650px;width:' + S.leverPx + 'px;opacity:0;pointer-events:none"><div class="fill" data-k="lfill"></div><div class="lbl">Đổ bỏ nước rửa</div><div class="knob will" data-k="knob">›</div></div>' +
      '<div class="abs" data-k="pad" style="left:0;top:190px;width:390px;height:440px;touch-action:none"></div>');
    var plate = k(root, 'plate'), pw = root.querySelector('.pw'), stream = k(root, 'stream'), drop = k(root, 'drop');
    var lapChip = k(root, 'lap'), aroma = k(root, 'aroma'), fog = k(root, 'fog'), lever = k(root, 'lever'), knob = k(root, 'knob'), lfill = k(root, 'lfill');
    var leavesEl = k(root, 'leaves'), pad = k(root, 'pad');
    var phase = 1, time = 0;
    // pha 1
    var down = false, fx = 0, fy = 0, prevA = null, angle = 0, downT = 0, offT = 0, centerT = 0, wT = 0, wA = 0, speeds = [];
    // pha 2
    var wait = 0, started = false, startDelay = 0, dragT0 = 0, knobX = 0, kx0 = 0, px0 = 0, travel = S.leverPx - 56, tiltSec = null, finished = false;
    onPointer(pad, {
      down: function (p) { if (phase !== 1) return; down = true; fx = p.x; fy = p.y; prevA = Math.atan2(fy - CY, fx - CX); show(true); },
      move: function (p) { fx = p.x; fy = p.y; },
      up: function () { down = false; prevA = null; show(false); }
    });
    function show(on) { stream.style.opacity = on ? 1 : 0; drop.style.opacity = on ? 1 : 0; k(root, 'kettle').style.transform = on ? 'rotate(14deg)' : ''; }
    function endPour() {
      phase = 2; down = false; show(false);
      pad.style.pointerEvents = 'none';
      lapChip.style.opacity = 0;
      k(root, 'n1').textContent = 'Chờ trà tỉnh hương rồi đổ bỏ nước';
      k(root, 'n1').style.fontSize = '17px';
      k(root, 'n2').textContent = 'Kéo cần nghiêng thật chậm';
      lever.style.opacity = 1; lever.style.pointerEvents = 'auto';
      root.querySelector('.guides').style.opacity = 0.25;
    }
    onPointer(knob, {
      down: function (p) {
        if (phase !== 2 || finished) return;
        if (!started) { started = true; startDelay = wait; dragT0 = wait; }
        kx0 = knobX; px0 = p.x;
      },
      move: function (p) {
        if (phase !== 2 || finished || !started) return;
        knobX = clamp(kx0 + (p.x - px0), 0, travel);
        if (knobX >= travel - 0.5) { knobX = travel; finishTilt(); }
      }
    });
    function speedVar() {
      var s = speeds.length > 2 ? speeds.slice(1, -1) : speeds.slice();
      if (!s.length) return 0;
      var mean = s.reduce(function (a, b) { return a + b; }, 0) / s.length;
      if (mean <= 0) return 0;
      return Math.max.apply(null, s.map(function (v) { return Math.abs(v - mean) / mean; }));
    }
    function finishTilt() {
      if (finished) return;
      finished = true;
      tiltSec = wait - dragT0;
      var n = leavesDropped(tiltSec);
      for (var i = 0; i < n; i++) flyLeaf(i);
      if (n > 0) { leavesEl.textContent = 'Lá rơi: ' + n; leavesEl.style.opacity = 1; }
      var m = { offRatio: downT ? offT / downT : 1, speedVar: speedVar(), centerSec: centerT, startDelay: startDelay, tiltSec: tiltSec };
      var errs = step4Errors(m);
      var lines = [[EXTRA.errorsLabel, String(errs.length)]];
      errs.forEach(function (e) {
        if (e === 'A') lines.push([EXTRA.errA, '']);
        if (e === 'B') lines.push([EXTRA.errB, '']);
        if (e === 'C') lines.push([startDelay < S.waitMin ? EXTRA.errCEarly : EXTRA.errCLate, '']);
        if (e === 'D') lines.push(['Lá rơi: ' + n, '']);
      });
      after(1.1, function () { ctx.finish({ grade: gradeStep4(errs.length), lines: lines, data: m }); });
    }
    function flyLeaf(i) {
      var lf = el('<div class="abs will" style="left:0;top:0">' + LEAF + '</div>');
      root.appendChild(lf);
      var x0 = CX + 80 + rand(-10, 10), y0 = CY + rand(-20, 20), vx = rand(60, 140), r = rand(-300, 300);
      tween(0.9 + i * 0.05, function (p) {
        tf(lf, x0 + vx * p, y0 + 260 * p * p - 40 * p, ' rotate(' + r * p + 'deg)');
        lf.style.opacity = 1 - p * p;
      }, function () { lf.remove(); });
    }
    return {
      root: root,
      update: function (dt) {
        time += dt;
        var shake = '';
        if (L.distractions) {
          shake = 'translate(' + (Math.sin(time * 23) * 1.6).toFixed(2) + 'px,' + (Math.cos(time * 29) * 1.2).toFixed(2) + 'px) ';
          if (fog) fog.style.opacity = 0.45 + 0.4 * Math.sin(time * 0.9);
        }
        if (phase === 1) {
          plate.style.transform = shake;
          if (down) {
            tf(stream, fx, fy - 240); tf(drop, fx, fy);
            var a = Math.atan2(fy - CY, fx - CX), r = Math.hypot(fx - CX, fy - CY);
            if (prevA != null) {
              var da = a - prevA;
              if (da > Math.PI) da -= 2 * Math.PI; if (da < -Math.PI) da += 2 * Math.PI;
              angle += da; wA += da;
            }
            prevA = a;
            downT += dt; wT += dt;
            if (Math.abs(r - R) > S.offTrackPx) offT += dt;
            if (r < S.centerRadius) centerT += dt;
            if (wT >= S.speedWindowSec) { speeds.push(Math.abs(wA) / wT); wT = 0; wA = 0; }
          }
          var laps = Math.abs(angle) / (2 * Math.PI);
          lapChip.textContent = 'Vòng ' + Math.min(S.laps, Math.floor(laps) + 1) + '/' + S.laps;
          pw.style.opacity = Math.min(0.75, laps / S.laps * 0.75);
          dbg('vòng ' + laps.toFixed(2) + '/' + S.laps + ' | lệch >' + S.offTrackPx + 'px ' + (downT ? (offT / downT * 100).toFixed(0) : 0) + '% | biến thiên tốc độ ' + (speedVar() * 100).toFixed(0) + '% | giữa ' + centerT.toFixed(2) + ' s');
          if (laps >= S.laps) endPour();
        } else {
          wait += dt;
          if (L.hints) {
            var inWin = wait >= S.waitMin && wait <= S.waitMax;
            aroma.style.opacity = inWin ? 0.75 + 0.25 * Math.sin(time * 8) : 0.08;
          }
          var pr = knobX / travel;
          tf(knob, knobX, 0);
          lfill.style.transform = 'scaleX(' + ((knobX + 56) / S.leverPx) + ')';
          plate.style.transform = shake + 'translateX(' + (pr * 14) + 'px) rotate(' + (pr * 28) + 'deg)';
          pw.style.opacity = 0.75 * (1 - pr);
          dbg('chờ ' + wait.toFixed(2) + ' s (đúng ' + S.waitMin + '-' + S.waitMax + ') | bắt đầu kéo ' + (started ? startDelay.toFixed(2) : '--') +
            ' | thời gian kéo ' + (started ? (finished ? tiltSec : wait - dragT0).toFixed(2) : '--') + ' s (tối thiểu ' + S.tiltMinSec + ')');
        }
      }
    };
  }

  /* =========================================================
   * BƯỚC 5: HÃM TRÀ
   * ======================================================= */
  function stepBrew(ctx) {
    var S = C.step5, L = ctx.lv, t = ctx.str.colorTarget, brew = ctx.tea.brewSeconds;
    var pot = C.pots[G.potId || 'su'], T0 = G.brewTemp == null ? ctx.tea.temp : G.brewTemp;
    var root = stepShell(4);
    var colors = S.colorStops.map(function (s) { return s[1]; });
    var W = 330;
    root.insertAdjacentHTML('beforeend',
      img('steam', 'position:absolute;left:105px;top:150px;width:60px', 'class="will" data-k="steam"') +
      '<div class="abs will" data-k="pot" style="left:100px;top:186px;width:190px">' + img('pot-' + (G.potId || 'su'), 'width:190px;display:block') + '</div>' +
      '<div class="abs" style="left:24px;top:208px;display:flex;flex-direction:column;align-items:center;gap:4px">' +
      '<div class="bubble red" data-k="temp" style="position:static;padding:6px 10px">--°C</div>' +
      '<div class="chip-cream" style="padding:2px 8px;font-size:12px;font-weight:700;border-radius:10px">' + EXTRA.threshold + ' ' + S.minPourTemp + '°C</div></div>' +
      '<div class="abs" style="left:24px;right:24px;top:342px;display:flex;justify-content:center;align-items:center;gap:20px">' +
      '<div style="display:flex;flex-direction:column;align-items:center;gap:4px"><div data-k="cur">' + cupSvg({ colors: colors }) + '</div><div style="font-size:13.5px;font-weight:800">Màu hiện tại</div></div>' +
      '<div style="font-size:30px;font-weight:800;color:var(--ink2);padding-bottom:22px">≈</div>' +
      '<div style="display:flex;flex-direction:column;align-items:center;gap:4px"><div data-k="tgt">' + cupSvg({ colors: [colorAt(t)] }) + '</div><div style="font-size:13.5px;font-weight:800;text-decoration:underline;text-decoration-color:#FFC21A;text-decoration-thickness:3px;text-underline-offset:4px">Màu mong muốn</div></div></div>' +
      '<div class="fog will" data-k="fog" style="left:20px;top:300px;width:176px;height:170px"></div>' +
      (L.hints ? '<div class="track color-track" style="left:30px;top:494px;width:' + W + 'px;height:24px">' +
        '<div class="abs" style="top:-3px;left:' + (W * (t - S.hintZone) / 100) + 'px;width:' + (W * 2 * S.hintZone / 100) + 'px;height:30px;border-radius:15px;border:4px solid #3F8F5B;box-shadow:0 3px 5px rgba(11,74,58,.35)"></div>' +
        '<div class="marker will" data-k="mk"></div></div>' : '') +
      '<div class="note" style="top:534px">Khi màu khớp, hãy rót</div>' +
      '<div class="abs" style="left:24px;right:24px;top:600px;display:flex;align-items:center;gap:14px">' +
      '<button class="btn-lid" data-k="lid">' + img('icon-lid') + 'Ủ nắp<div class="cd" data-k="cd"></div></button>' +
      '<button class="btn-primary" data-k="pour" style="position:static;flex:1;height:88px;border-radius:30px;font-size:26px">Rót</button></div>' +
      '<div class="ask will" data-k="ask">Khách hỏi bao giờ xong?<button data-k="answer">Trả lời</button><div class="timer" data-k="atimer"></div></div>' +
      '<div class="banner-bad will" data-k="stuffy">Ủ nhiều quá, trà bị ngộp!</div>');
    var cur = k(root, 'cur'), tgt = k(root, 'tgt'), tempEl = k(root, 'temp'), mk = k(root, 'mk'), fog = k(root, 'fog');
    var lid = k(root, 'lid'), cd = k(root, 'cd'), pourBtn = k(root, 'pour'), ask = k(root, 'ask'), atimer = k(root, 'atimer');
    var stuffyEl = k(root, 'stuffy'), potEl = k(root, 'pot'), steam = k(root, 'steam');
    setCupLevel(cur, 80); setCupLevel(tgt, 80);
    var p = 0, time = 0, boosts = 0, cool = 0, presses = [], stuffy = 0, done = false;
    var nextAsk = rand(S.askEveryMin, S.askEveryMax), asking = 0, fogT = 0, fogDur = 1;
    var nextSteam = rand(2, S.steamEverySec);
    function temp() { return T0 - pot.heatLossPer10s * time / 10 + boosts * S.lidBoost; }
    onTap(lid, function () {
      if (done || cool > 0) return;
      boosts++; cool = S.lidCooldownSec;
      presses.push(time);
      presses = presses.filter(function (x) { return x > time - S.stuffyWindowSec - 1e-9; });
      if (presses.length >= S.stuffyPresses && stuffy <= 0) { stuffy = S.stuffySec; presses = []; }
    });
    onTap(k(root, 'answer'), function () { asking = 0; ask.classList.remove('on'); ask.style.opacity = 0; });
    onTap(pourBtn, function () { pour(false); });
    function showFog(sec) { fogT = Math.max(fogT, sec); fogDur = Math.max(fogT, 0.01); }
    function pour(auto) {
      if (done) return;
      done = true; lid.disabled = true; pourBtn.disabled = true; ask.style.opacity = 0; ask.classList.remove('on');
      var T = temp(), grade = gradeStep5(p, t, T, auto);
      var lines = [['Màu nước', Math.round(p) + '% (' + EXTRA.target + ' ' + t + '%)'],
        [EXTRA.belowTemp, Math.round(T) + '°C (' + EXTRA.threshold + ' ' + S.minPourTemp + '°C)']];
      after(0.5, function () { ctx.finish({ grade: grade, lines: lines }); });
    }
    return {
      root: root,
      runWhilePaused: true,   // mở sổ tay ở bước 5: đồng hồ ngầm vẫn chạy
      update: function (dt) {
        if (done) return;
        time += dt;
        p = Math.min(100, p + (100 / brew) * (stuffy > 0 ? S.stuffySpeed : 1) * dt);
        if (stuffy > 0) stuffy -= dt;
        stuffyEl.style.opacity = stuffy > 0 ? Math.min(1, stuffy * 2, (S.stuffySec - stuffy) * 4) : 0;
        if (cool > 0) cool = Math.max(0, cool - dt);
        cd.style.transform = 'scaleY(' + (cool / S.lidCooldownSec) + ')';
        setCupColor(cur, p);
        var T = temp();
        tempEl.textContent = Math.round(T) + '°C';
        if (mk) mk.style.transform = 'translateX(' + (W * p / 100) + 'px)';
        steam.style.opacity = 0.6 + 0.4 * Math.sin(time * 2);
        steam.style.transform = 'translateY(' + (-4 * Math.sin(time * 2)) + 'px)';
        // khách hỏi (từ cấp 2)
        if (L.customerAsks) {
          if (asking > 0) {
            asking -= dt;
            atimer.style.transform = 'scaleX(' + Math.max(0, asking / S.askAnswerSec) + ')';
            if (asking <= 0) { ask.classList.remove('on'); ask.style.opacity = 0; showFog(S.askMissSteamSec); }
          } else {
            nextAsk -= dt;
            if (nextAsk <= 0) { asking = S.askAnswerSec; nextAsk = rand(S.askEveryMin, S.askEveryMax); ask.classList.add('on'); ask.style.opacity = 1; }
          }
        }
        // cấp 3: hơi nước ngẫu nhiên, ấm rung
        if (L.distractions) {
          nextSteam -= dt;
          if (nextSteam <= 0) { showFog(S.steamSec); nextSteam = S.steamEverySec; }
          potEl.style.transform = 'translate(' + (Math.sin(time * 23) * 1.6).toFixed(2) + 'px,' + (Math.cos(time * 29) * 1.2).toFixed(2) + 'px)';
        }
        if (fogT > 0) { fogT -= dt; fog.style.opacity = Math.min(1, fogT * 3, (fogDur - fogT) * 4 + 0.2); }
        else fog.style.opacity = 0;
        dbg('p=' + p.toFixed(1) + '% | t=' + t + '% | |p-t|=' + Math.abs(p - t).toFixed(1) + ' | nhiệt ' + T.toFixed(2) + '°C (bắt đầu ' + T0.toFixed(1) + ', ' + pot.name + ' -' + pot.heatLossPer10s + '/10s) | ' + time.toFixed(1) + '/' + (brew * S.autoPourFactor).toFixed(0) + ' s' + (stuffy > 0 ? ' | NGỘP' : ''));
        if (time >= brew * S.autoPourFactor) pour(true);
      }
    };
  }

  /* =========================================================
   * BƯỚC 6: RÓT ĐỀU RA CHÉN
   * ======================================================= */
  function stepServe(ctx) {
    var S = C.step6, L = ctx.lv;
    var root = stepShell(5);
    var cx = [72, 195, 318], cupTop = 408, landY = 440, sx = 302, sy = 205;
    var tea = colorAt(G.str.colorTarget);
    var streams = cx.map(function (x, i) {
      var d = 'M' + sx + ' ' + sy + ' C310 260 ' + (x + 15) + ' 300 ' + x + ' ' + landY;
      return '<g data-k="st' + i + '" style="opacity:0"><path d="' + d + '" stroke="' + darken(tea, 0.08) + '" stroke-width="8" fill="none" stroke-linecap="round"/><path d="' + d + '" stroke="' + lighten(tea, 0.5) + '" stroke-width="2.5" fill="none" stroke-linecap="round"/></g>';
    }).join('');
    root.insertAdjacentHTML('beforeend',
      '<div class="abs will" data-k="pot" style="left:150px;top:144px;width:150px;transform:rotate(22deg)">' + img('pot-' + (G.potId || 'su'), 'width:150px;display:block') + '</div>' +
      '<svg class="abs" viewBox="0 0 390 844" style="left:0;top:0;width:390px;height:844px;overflow:visible;pointer-events:none">' + streams + '</svg>' +
      cx.map(function (x, i) {
        return '<div class="abs will" data-k="glow' + i + '" style="left:' + (x - 60) + 'px;top:' + (cupTop + 52) + 'px;width:120px;height:44px;border-radius:50%;background:radial-gradient(closest-side,rgba(255,212,59,.75),rgba(255,212,59,0));opacity:0"></div>' +
          '<div class="abs" style="left:' + (x - 60) + 'px;top:' + cupTop + 'px;width:120px;display:flex;flex-direction:column;align-items:center;gap:6px">' +
          '<div data-k="cup' + i + '">' + cupSvg({ colors: [tea], mark: true, check: L.hints }) + '</div>' +
          '<div class="chip-cream" style="padding:4px 12px;font-size:13.5px">Chén ' + (i + 1) + '</div>' +
          (L.hints ? '<div data-k="pc' + i + '" style="font-size:16px;font-weight:800;text-shadow:0 2px 0 #fff">0%</div>' : '') + '</div>';
      }).join('') +
      '<div class="abs" style="left:24px;right:24px;top:580px;background:linear-gradient(180deg,#fff,#F1F7F0);border-radius:20px;padding:10px 14px;box-shadow:inset 0 2px 0 #fff,0 5px 0 #CFE0D2,0 12px 16px rgba(11,74,58,.14);display:flex;align-items:center;gap:12px">' +
      '<div style="font-size:13.5px;font-weight:800;white-space:nowrap">Nước trong ấm</div>' +
      '<div style="flex:1;height:14px;border-radius:7px;background:#DCE8DC;box-shadow:inset 0 2px 4px rgba(11,74,58,.3);overflow:hidden"><div data-k="potbar" style="width:100%;height:100%;background:linear-gradient(180deg,#EDE88A,#C9C24A);transform-origin:0 50%"></div></div>' +
      '<div data-k="potpct" style="font-size:14px;font-weight:800;min-width:42px;text-align:right">100%</div></div>' +
      '<div class="note small" style="top:650px">Giữ và kéo ngang để chia nước</div>' +
      '<button class="btn-primary" data-k="pour" style="top:692px;height:72px;border-radius:36px;touch-action:none;box-shadow:inset 0 3px 0 rgba(255,255,255,.75),inset 0 -5px 0 rgba(190,110,0,.28),0 7px 0 #CF8A00,0 16px 22px rgba(120,76,0,.38),0 0 0 8px rgba(255,200,40,.28)">Rót</button>');
    var levels = [0, 0, 0], left = S.unitsInPot, pouring = false, cup = 1, time = 0, done = false;
    var cups = [0, 1, 2].map(function (i) { return k(root, 'cup' + i); });
    var potEl = k(root, 'pot'), pourBtn = k(root, 'pour');
    cups.forEach(function (c) { setCupLevel(c, 0); });
    function cupAt(x) { return x < 133 ? 0 : x < 257 ? 1 : 2; }
    function setActive(i, on) {
      for (var j = 0; j < 3; j++) {
        k(root, 'st' + j).style.opacity = on && j === i ? 1 : 0;
        k(root, 'glow' + j).style.opacity = j === i ? (on ? 1 : 0.45) : 0;
      }
    }
    onPointer(pourBtn, {
      down: function (p) { if (done) return; pouring = true; cup = cupAt(p.x); pourBtn.classList.add('pressed'); setActive(cup, true); },
      move: function (p) { if (!pouring) return; cup = cupAt(p.x); setActive(cup, true); },
      up: function () { pouring = false; pourBtn.classList.remove('pressed'); setActive(cup, false); }
    });
    return {
      root: root,
      update: function (dt) {
        time += dt;
        if (!done && pouring && left > 0) {
          var amt = Math.min(S.unitsPerSec * dt, left);
          levels[cup] += amt * S.unitPct; left -= amt;
          if (left <= 1e-9) {
            left = 0; done = true; pouring = false; setActive(cup, false); pourBtn.disabled = true;
            var lv2 = levels.map(function (v) { return Math.round(v * 10) / 10; });
            var spread = Math.max.apply(null, lv2) - Math.min.apply(null, lv2);
            var grade = gradeStep6(levels);
            after(0.6, function () {
              ctx.finish({
                grade: grade, lines: [
                  ['Chén 1', fmt(lv2[0], 1) + '%'], ['Chén 2', fmt(lv2[1], 1) + '%'], ['Chén 3', fmt(lv2[2], 1) + '%'],
                  ['Chênh lệch', fmt(spread, 1) + '% (' + EXTRA.max + ' ' + S.perfectSpread + '%)']
                ]
              });
            });
          }
        }
        for (var i = 0; i < 3; i++) {
          setCupLevel(cups[i], Math.min(levels[i], 100));
          var pc = k(root, 'pc' + i);
          if (pc) pc.textContent = Math.round(levels[i]) + '%';
          var ok = cups[i].querySelector('.ok');
          if (ok) ok.style.opacity = levels[i] >= S.perfectMin && levels[i] <= S.perfectMax ? 1 : 0;
          if (L.fadeCupMarks && i !== 1) cups[i].querySelector('.mark').style.opacity = Math.max(0, 1 - time / S.markFadeSec);
        }
        k(root, 'potbar').style.transform = 'scaleX(' + (left / S.unitsInPot) + ')';
        k(root, 'potpct').textContent = Math.round(left / S.unitsInPot * 100) + '%';
        var rot = pouring ? [34, 26, 18][cup] : 14;
        var sh = L.distractions ? 'translate(' + (Math.sin(time * 23) * 1.6).toFixed(2) + 'px,' + (Math.cos(time * 29) * 1.2).toFixed(2) + 'px) ' : '';
        potEl.style.transform = sh + 'rotate(' + rot + 'deg)';
        dbg('chén: ' + levels.map(function (v) { return v.toFixed(1); }).join(' / ') + '% | còn ' + left.toFixed(2) + ' đv | chuẩn 65-75%, chênh ≤5');
      }
    };
  }

  STEPS = [stepTemp, stepPot, stepWeigh, stepWash, stepBrew, stepServe];

  /* =========================================================
   * S3 / S3b: KẾT QUẢ CUỐI
   * ======================================================= */
  function giftsToday() {
    var today = dayKey(new Date());
    return Store.d.gifts.filter(function (g) { return g.day === today; }).length;
  }
  function recordGame(sum) {
    var d = Store.d;
    if (!G.recorded) { d.games++; G.recorded = true; }
    d.best = Math.max(d.best, sum.score);
    d.bestByLevel[G.level] = Math.max(d.bestByLevel[G.level] || 0, sum.score);
    if (sum.unlocksNext) d.unlocked = Math.min(C.levels.length, Math.max(d.unlocked, G.level + 2));
    Store.save();
  }
  function firstRetryable() {
    for (var i = 0; i < 6; i++) if (G.results[i] && G.results[i].grade === 'off' && !G.retried[i]) return i;
    return -1;
  }
  function showFinal() {
    var grades = G.results.map(function (r) { return r.grade; });
    var sum = summarize(grades, G.level);
    recordGame(sum);
    var root = el('<div class="screen"></div>');
    root.appendChild(topBar({ chip: false, book: false }));
    var rows = grades.map(function (g, i) {
      return '<div class="sum-row"><div class="n">' + SUM_NAMES[i] + '</div><div class="grade-chip ' + g + '">' + GRADE_TEXT[g] + '</div><div class="p">' + C.points[g] + '</div></div>';
    }).join('');
    var retry = firstRetryable();
    var btns = '';
    if (sum.gift) btns += '<button class="btn-primary" data-k="gift" style="position:static;width:100%;height:60px">Nhận quà</button>';
    if (!sum.chuanVi && retry >= 0) btns += '<button class="btn-ghost" data-k="retry" style="position:static;width:100%;height:56px">Thử lại bước Lệch</button>';
    btns += '<button class="' + (sum.gift ? 'btn-ghost' : 'btn-primary') + '" data-k="again" style="position:static;width:100%;height:' + (sum.gift ? 56 : 60) + 'px">Pha ly mới</button>';
    root.insertAdjacentHTML('beforeend',
      '<div class="abs" style="left:165px;top:18px">' + img('sprout', 'width:60px;height:64px;filter:drop-shadow(0 6px 4px rgba(11,74,58,.3))') + '</div>' +
      '<div class="h-3d" style="top:84px;font-size:' + (sum.chuanVi ? 36 : 30) + 'px">' + (sum.chuanVi ? 'Trà chuẩn vị!' : 'Chưa đạt chuẩn vị') + '</div>' +
      '<div class="note" style="top:134px;font-size:16px;font-weight:700">Kết quả 6 bước</div>' +
      '<div class="h-3d" style="top:156px;font-size:80px;line-height:1">' + sum.score + '<span style="font-size:34px;color:#3A5A4C;text-shadow:0 2px 0 #fff">/' + sum.max + '</span></div>' +
      '<div class="abs card" style="left:24px;right:24px;top:262px;padding:10px 18px">' + rows + '</div>' +
      '<div class="abs" style="left:24px;right:24px;top:' + (sum.needPerfect > 0 ? 538 : 560) + 'px;display:flex;flex-direction:column;gap:14px">' +
      (sum.needPerfect > 0 ? '<div style="text-align:center;font-size:14px;font-weight:700;color:var(--ink2)">Cần thêm ' + sum.needPerfect + ' bước Hoàn hảo để nhận quà nhỏ</div>' : '') +
      btns + '</div>');
    if (sum.gift) onTap(k(root, 'gift'), function () { claimGift(sum.gift); });
    if (k(root, 'retry')) onTap(k(root, 'retry'), function () { G.mode = 'fix'; retryStep(retry); });
    onTap(k(root, 'again'), function () { newGame(G.level); });
    setScreen(root);
    if (sum.chuanVi) confetti(root);
  }
  function confetti(root) {
    var cols = ['#FFB800', '#C8372D', '#6CC055', '#FFE07A'];
    for (var n = 0; n < 26; n++) (function (n) {
      var c = el('<div class="abs will" style="left:0;top:0;width:10px;height:' + (14 + n % 3 * 4) + 'px;border-radius:3px;background:' + cols[n % 4] + ';box-shadow:0 4px 4px rgba(11,74,58,.25)"></div>');
      root.appendChild(c);
      var x = rand(10, 380), d = rand(1.6, 2.8), delay = rand(0, 0.8), r = rand(-500, 500), sway = rand(10, 30);
      tween(d + delay, function (p) {
        var q = Math.max(0, (p * (d + delay) - delay) / d);
        tf(c, x + Math.sin(q * 8) * sway, -30 + q * 520, ' rotate(' + r * q + 'deg)');
        c.style.opacity = q <= 0 ? 0 : 1 - q * q;
      }, function () { c.remove(); });
    })(n);
  }

  /* =========================================================
   * Q1: PHIẾU QUÀ
   * ======================================================= */
  function giftCode() {
    var A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', out = '';
    var bytes = new Uint8Array(8);
    try { crypto.getRandomValues(bytes); } catch (e) { for (var i = 0; i < 8; i++) bytes[i] = Math.floor(Math.random() * 256); }
    for (var j = 0; j < 8; j++) out += A[bytes[j] % A.length] + (j === 3 ? '-' : '');
    return C.rewards.codePrefix + '-' + out;
  }
  function claimGift(type) {
    if (G.gift) return showTicket(G.gift);
    if (giftsToday() >= C.rewards.maxGiftsPerDay) {
      var sheet = el('<div class="sheet card"><h2>' + C.rewards.names[type] + '</h2><p style="font-size:15px">' + EXTRA.giftLimit + '</p><button class="btn-primary" data-k="ok">Đã hiểu</button></div>');
      var ov = openOverlay(sheet);
      onTap(k(sheet, 'ok'), ov.close);
      return;
    }
    var now = new Date(), exp = new Date(now.getTime() + C.rewards.validDays * 86400000);
    var gift = { type: type, name: C.rewards.names[type], code: giftCode(), day: dayKey(now), at: now.toISOString(), expires: dmy(exp), level: G.level + 1 };
    Store.d.gifts.push(gift); Store.save();
    G.gift = gift;
    showTicket(gift);
  }
  function showTicket(gift) {
    var root = el('<div class="screen"></div>');
    root.insertAdjacentHTML('beforeend',
      '<div class="h-3d" style="top:70px">Chúc mừng!</div>' +
      '<div class="abs card ticket" style="left:24px;right:24px;top:150px">' +
      img('sprout', 'width:56px;height:60px') +
      '<div style="font-size:16px;font-weight:700;color:var(--ink2)">Bạn nhận được: <span class="gift-name">' + gift.name + '</span></div>' +
      '<div class="cut"></div>' +
      '<div class="code">' + gift.code + '</div>' +
      '<p style="margin:0;font-size:14px;font-weight:600;color:var(--ink2);line-height:1.45">' + C.rewards.redeemNote + '</p>' +
      '<div class="chip-cream" style="font-size:14px">Hạn dùng: ' + gift.expires + '</div></div>' +
      '<button class="btn-primary" data-k="save" style="top:620px">Lưu quà</button>' +
      '<button class="btn-ghost" data-k="go" style="top:704px">Chơi tiếp</button>');
    onTap(k(root, 'save'), function () { saveTicket(gift); });
    onTap(k(root, 'go'), goHome);
    setScreen(root);
    confetti(root);
  }
  // Lưu phiếu quà thành ảnh PNG trên máy (không gửi đi đâu)
  function saveTicket(gift) {
    var cv = document.createElement('canvas'), w = 780, h = 900;
    cv.width = w; cv.height = h;
    var c = cv.getContext('2d'), F = "'Be Vietnam Pro', system-ui, sans-serif";
    var bg = c.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#CFEEC9'); bg.addColorStop(1, '#FFFFFF');
    c.fillStyle = bg; c.fillRect(0, 0, w, h);
    c.fillStyle = '#FFFFFF'; roundRect(c, 40, 150, w - 80, 690, 48); c.fill();
    c.textAlign = 'center';
    c.fillStyle = '#0E5A44'; c.font = '800 64px ' + F; c.fillText('Chúc mừng!', w / 2, 105);
    c.fillStyle = '#34463D'; c.font = '700 32px ' + F; c.fillText('Bạn nhận được:', w / 2, 240);
    c.fillStyle = '#0E5A44'; c.font = '800 46px ' + F; c.fillText(gift.name, w / 2, 305);
    c.fillStyle = '#FFF3C2'; roundRect(c, 90, 360, w - 180, 120, 28); c.fill();
    c.setLineDash([14, 10]); c.lineWidth = 5; c.strokeStyle = '#E0A400'; roundRect(c, 90, 360, w - 180, 120, 28); c.stroke(); c.setLineDash([]);
    c.fillStyle = '#0B4A3A'; c.font = '800 54px ' + F; c.fillText(gift.code, w / 2, 440);
    c.fillStyle = '#34463D'; c.font = '600 28px ' + F;
    wrap(c, C.rewards.redeemNote, w / 2, 560, w - 180, 40);
    c.fillStyle = '#0B4A3A'; c.font = '800 32px ' + F; c.fillText('Hạn dùng: ' + gift.expires, w / 2, 740);
    var name = 'qua-' + gift.code + '.png';
    cv.toBlob(function (blob) {
      if (!blob) return;
      var file = null;
      try { file = new File([blob], name, { type: 'image/png' }); } catch (e) { file = null; }
      if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
        navigator.share({ files: [file] }).catch(function () { download(blob, name); });
      } else download(blob, name);
    }, 'image/png');
  }
  function download(blob, name) {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
  }
  function roundRect(c, x, y, w, h, r) {
    c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  }
  function wrap(c, text, x, y, maxW, lh) {
    var words = text.split(' '), line = '';
    for (var i = 0; i < words.length; i++) {
      var test = line ? line + ' ' + words[i] : words[i];
      if (c.measureText(test).width > maxW && line) { c.fillText(line, x, y); line = words[i]; y += lh; } else line = test;
    }
    if (line) c.fillText(line, x, y);
  }

  /* =========================================================
   * KHỞI ĐỘNG
   * ======================================================= */
  function boot() {
    Store.load();
    fit();
    window.addEventListener('resize', fit);
    window.addEventListener('orientationchange', fit);
    // chặn cuộn, kéo trang, phóng to khi đang chơi
    document.addEventListener('touchmove', function (e) { e.preventDefault(); }, { passive: false });
    document.addEventListener('gesturestart', function (e) { e.preventDefault(); });
    document.addEventListener('dblclick', function (e) { e.preventDefault(); });
    goHome();
    requestAnimationFrame(frame);
    // Móc kiểm thử (chỉ khi ?debug=1)
    if (DEBUG) global.__game = { G: G, Store: Store, startStep: startStep, newGame: newGame, showFinal: showFinal, showTicket: showTicket, goHome: goHome };
  }
  boot();
})(typeof window !== 'undefined' ? window : globalThis);
