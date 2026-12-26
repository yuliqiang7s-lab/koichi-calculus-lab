window.addEventListener('load', function(){
(function () {
  'use strict';

  var MIN_DEG = -74;
  var MAX_DEG = 254;
  var GAP_LO = 74;
  var GAP_HI = 106;

  function clampSafeDeg(d) {
    if (!isFinite(d)) return 45;
    if (d < MIN_DEG) d = MIN_DEG;
    if (d > MAX_DEG) d = MAX_DEG;
    if (d > GAP_LO && d < GAP_HI) d = d < 90 ? GAP_LO : GAP_HI;
    return d;
  }

  function frameToDeg(idx, total) {
    // 48 frames: 0..23 sweep right branch (-70..+70), 24..47 sweep left branch (110..250)
    var half = total / 2;
    if (idx < half) {
      return -70 + (idx / (half - 1)) * 140;
    }
    return 110 + ((idx - half) / (half - 1)) * 140;
  }

  function branchName(deg) {
    if (Math.abs(deg) < 1.2) return '右顶点 (1, 0) · 竖直切线';
    if (Math.abs(deg - 180) < 1.2) return '左顶点 (-1, 0) · 竖直切线';
    if (deg < 90) return deg < 0 ? '右支下半 · 自下而上接近顶点' : '右支上半 · 贴向渐近线 y = x';
    return deg < 180 ? '左支下半 · 跨断点跳至左下' : '左支上半 · 贴向渐近线 y = -x';
  }

  function renderMath(el, tex, display) {
    if (!el) return;
    if (window.katex && typeof window.katex.render === 'function') {
      try {
        window.katex.render(tex, el, { displayMode: !!display, throwOnError: false, strict: 'ignore' });
        return;
      } catch (_) {}
    }
    el.textContent = tex;
  }

  function readColors(scope) {
    var cs = getComputedStyle(scope || document.documentElement);
    var isDark = document.documentElement.classList.contains('dark');
    function pick(name, fallback) {
      var v = (cs.getPropertyValue(name) || '').trim();
      return v || fallback;
    }
    return {
      isDark: isDark,
      grid: pick('--grid', isDark ? 'rgba(255,255,255,0.08)' : 'rgba(60,50,120,0.08)'),
      axis: pick('--axis', isDark ? 'rgba(220,215,255,0.38)' : 'rgba(60,50,120,0.38)'),
      ink: pick('--ink', isDark ? '#ecebf7' : '#2a2547'),
      mut: pick('--mut', isDark ? '#b4b0d4' : '#635c82'),
      cHyp: pick('--c1', isDark ? '#a78bfa' : '#6a55d6'),
      cTan: pick('--c2', isDark ? '#2dd4bf' : '#0e8c84'),
      cSec: pick('--c3', isDark ? '#fbbf24' : '#d97706'),
      triSoft: pick('--tanSoft', isDark ? 'rgba(251,191,36,0.18)' : 'rgba(217,119,6,0.15)'),
      tanSoft: pick('--f1Soft', isDark ? 'rgba(45,212,191,0.16)' : 'rgba(14,140,132,0.14)'),
      rim: pick('--w-rim', isDark ? '#17152d' : '#ffffff')
    };
  }

  function createOverlay(host) {
    var ol = host.querySelector('.ol');
    if (!ol) {
      ol = document.createElement('div');
      ol.className = 'ol';
      host.appendChild(ol);
    }
    var map = {};
    function set(key, tex, cls, x, y, w, h, opts) {
      opts = opts || {};
      var el = map[key];
      if (!el) {
        el = document.createElement('span');
        el.className = 'w-kl ' + (cls || '');
        ol.appendChild(el);
        map[key] = el;
      }
      el.hidden = false;
      el.className = 'w-kl ' + (cls || '');
      if (el._tex !== tex) {
        if (opts.raw) el.textContent = tex;
        else renderMath(el, tex, false);
        el._tex = tex;
      }
      var ax = opts.ax != null ? opts.ax : 0.5;
      var ay = opts.ay != null ? opts.ay : 0.5;
      var zx = opts.zoomX || 1;
      var zy = opts.zoomY || 1;
      var r = el.getBoundingClientRect();
      var lw = (r.width / zx) || el.offsetWidth || 16;
      var lh = (r.height / zy) || el.offsetHeight || 14;
      var pad = opts.pad != null ? opts.pad : 5;
      var left = Math.max(pad, Math.min(w - lw - pad, x - lw * ax));
      var top = Math.max(pad, Math.min(h - lh - pad, y - lh * ay));
      el.style.left = left.toFixed(1) + 'px';
      el.style.top = top.toFixed(1) + 'px';
    }
    function hide(key) {
      if (map[key]) map[key].hidden = true;
    }
    return { set: set, hide: hide, el: ol };
  }

  function prepCanvas(canvas) {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var rect = canvas.getBoundingClientRect();
    var w = canvas.clientWidth || rect.width || 300;
    var h = canvas.clientHeight || rect.height || 260;
    var zx = w ? (rect.width / w) || 1 : 1;
    var zy = h ? (rect.height / h) || 1 : 1;
    var pw = Math.max(1, Math.round(w * zx * dpr));
    var ph = Math.max(1, Math.round(h * zy * dpr));
    if (canvas.width !== pw || canvas.height !== ph) {
      canvas.width = pw;
      canvas.height = ph;
    }
    var ctx = canvas.getContext('2d');
    ctx.setTransform(zx * dpr, 0, 0, zy * dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    return { ctx: ctx, w: w, h: h, zoomX: zx, zoomY: zy };
  }

  function arrowHead(ctx, x, y, dx, dy, color, size) {
    var L = Math.hypot(dx, dy) || 1;
    var ux = dx / L, uy = dy / L;
    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - ux * size - uy * size * 0.52, y - uy * size + ux * size * 0.52);
    ctx.lineTo(x - ux * size + uy * size * 0.52, y - uy * size - ux * size * 0.52);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawDot(ctx, x, y, r, fill, stroke, lw) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
    if (stroke) {
      ctx.lineWidth = lw || 1.8;
      ctx.strokeStyle = stroke;
      ctx.stroke();
    }
  }

  function createGeoPanel(host, scope, opts) {
    opts = opts || {};
    var canvas = host.querySelector('canvas');
    var ol = createOverlay(host);
    var compact = !!opts.compact;

    function draw(degRaw) {
      var deg = clampSafeDeg(degRaw);
      var rad = (deg * Math.PI) / 180;
      var p = prepCanvas(canvas);
      var ctx = p.ctx, w = p.w, h = p.h, zx = p.zoomX, zy = p.zoomY;
      var C = readColors(scope);

      var rngX = compact ? 3.8 : 4.2;
      var rngY = compact ? 3.4 : 3.9;
      var pad = opts.pad != null ? opts.pad : 22;
      var sc = Math.min((w - pad * 2) / (rngX * 2), (h - pad * 2) / (rngY * 2));
      var mx = function (x) { return w / 2 + x * sc; };
      var my = function (y) { return h / 2 - y * sc; };

      // Fine grid
      ctx.strokeStyle = C.grid;
      ctx.lineWidth = 1;
      for (var gx = -4; gx <= 4; gx++) {
        ctx.beginPath(); ctx.moveTo(mx(gx), my(rngY)); ctx.lineTo(mx(gx), my(-rngY)); ctx.stroke();
      }
      for (var gy = -4; gy <= 4; gy++) {
        ctx.beginPath(); ctx.moveTo(mx(-rngX), my(gy)); ctx.lineTo(mx(rngX), my(gy)); ctx.stroke();
      }

      // Axes
      ctx.strokeStyle = C.axis;
      ctx.lineWidth = 1.25;
      ctx.beginPath(); ctx.moveTo(mx(-rngX), my(0)); ctx.lineTo(mx(rngX), my(0)); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(mx(0), my(-rngY)); ctx.lineTo(mx(0), my(rngY)); ctx.stroke();
      arrowHead(ctx, mx(rngX), my(0), 1, 0, C.axis, 6.5);
      arrowHead(ctx, mx(0), my(rngY), 0, -1, C.axis, 6.5);

      // Asymptotes y = x, y = -x
      ctx.save();
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = C.mut;
      ctx.globalAlpha = 0.56;
      ctx.lineWidth = 1.15;
      var lim = Math.min(rngX, rngY) - 0.1;
      ctx.beginPath(); ctx.moveTo(mx(-lim), my(-lim)); ctx.lineTo(mx(lim), my(lim)); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(mx(-lim), my(lim)); ctx.lineTo(mx(lim), my(-lim)); ctx.stroke();
      // Line x = 1 (reads tan t)
      ctx.strokeStyle = C.cTan;
      ctx.globalAlpha = 0.48;
      ctx.beginPath(); ctx.moveTo(mx(1), my(-rngY + 0.1)); ctx.lineTo(mx(1), my(rngY - 0.1)); ctx.stroke();
      ctx.restore();

      // Auxiliary unit circle x^2 + y^2 = 1
      ctx.save();
      ctx.strokeStyle = C.cSec;
      ctx.globalAlpha = 0.60;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(mx(0), my(0), sc, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Hyperbola x^2 - y^2 = 1 (both branches)
      ctx.save();
      ctx.strokeStyle = C.cHyp;
      ctx.lineWidth = compact ? 2.4 : 2.6;
      [[-1.33, 1.33], [Math.PI - 1.33, Math.PI + 1.33]].forEach(function (rg) {
        ctx.beginPath();
        var started = false;
        for (var i = 0; i <= 140; i++) {
          var a = rg[0] + (rg[1] - rg[0]) * (i / 140);
          var xv = 1 / Math.cos(a), yv = Math.tan(a);
          if (Math.abs(xv) > rngX - 0.08 || Math.abs(yv) > rngY - 0.08) { started = false; continue; }
          if (!started) { ctx.moveTo(mx(xv), my(yv)); started = true; } else ctx.lineTo(mx(xv), my(yv));
        }
        ctx.stroke();
      });
      // Upward flow arrows on both branches
      [0.72, Math.PI + 0.72].forEach(function (a) {
        var xv = 1 / Math.cos(a), yv = Math.tan(a);
        if (Math.abs(xv) < rngX - 0.3 && Math.abs(yv) < rngY - 0.3) {
          var inv2 = 1 / (Math.cos(a) * Math.cos(a));
          arrowHead(ctx, mx(xv), my(yv), Math.sin(a) * inv2 * sc, -inv2 * sc, C.cHyp, compact ? 7 : 8.5);
        }
      });
      ctx.restore();

      // Construction for current t
      var cs = Math.cos(rad), sn = Math.sin(rad);
      var qx = cs, qy = sn;
      var tx = 1 / cs, sy = Math.tan(rad);
      var px = tx, py = sy;

      // Soft triangle OQT highlight
      ctx.save();
      ctx.fillStyle = C.triSoft;
      ctx.beginPath();
      ctx.moveTo(mx(0), my(0));
      ctx.lineTo(mx(qx), my(qy));
      ctx.lineTo(mx(tx), my(0));
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Radius OQ = 1
      ctx.strokeStyle = C.cSec;
      ctx.lineWidth = 1.9;
      ctx.beginPath(); ctx.moveTo(mx(0), my(0)); ctx.lineTo(mx(qx), my(qy)); ctx.stroke();

      // Extended line ray from O to S(1, tan t)
      ctx.save();
      ctx.setLineDash([3.5, 3.5]);
      ctx.strokeStyle = C.cTan;
      ctx.lineWidth = 1.4;
      ctx.globalAlpha = 0.75;
      ctx.beginPath(); ctx.moveTo(mx(0), my(0)); ctx.lineTo(mx(1), my(sy)); ctx.stroke();
      ctx.restore();

      // Tangent segment QT (length |tan t|)
      ctx.strokeStyle = C.cSec;
      ctx.lineWidth = 2.1;
      ctx.beginPath(); ctx.moveTo(mx(qx), my(qy)); ctx.lineTo(mx(tx), my(0)); ctx.stroke();

      // Right angle symbol at Q
      var dtX = tx - qx, dtY = -qy;
      var dtL = Math.hypot(dtX, dtY);
      if (dtL > 0.22) {
        var ux = -qx, uy = -qy;
        var vx = dtX / dtL, vy = dtY / dtL;
        var mm = 0.20;
        ctx.strokeStyle = C.mut;
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.moveTo(mx(qx + ux * mm), my(qy + uy * mm));
        ctx.lineTo(mx(qx + ux * mm + vx * mm), my(qy + uy * mm + vy * mm));
        ctx.lineTo(mx(qx + vx * mm), my(qy + vy * mm));
        ctx.stroke();
      }

      // Highlight vertical segment x = 1 from (1,0) to S(1, tan t)
      ctx.strokeStyle = C.cTan;
      ctx.lineWidth = 2.8;
      ctx.beginPath(); ctx.moveTo(mx(1), my(0)); ctx.lineTo(mx(1), my(sy)); ctx.stroke();

      // Projection dashed crosshairs to P(sec t, tan t)
      ctx.save();
      ctx.setLineDash([4, 3]);
      ctx.lineWidth = 1.3;
      ctx.strokeStyle = C.cSec;
      ctx.beginPath(); ctx.moveTo(mx(tx), my(0)); ctx.lineTo(mx(px), my(py)); ctx.stroke();
      ctx.strokeStyle = C.cTan;
      ctx.beginPath(); ctx.moveTo(mx(1), my(sy)); ctx.lineTo(mx(px), my(py)); ctx.stroke();
      ctx.restore();

      // Vertices & key points
      drawDot(ctx, mx(1), my(0), 3.1, C.cHyp, C.rim, 1.4);
      drawDot(ctx, mx(-1), my(0), 3.1, C.cHyp, C.rim, 1.4);
      drawDot(ctx, mx(qx), my(qy), 3.8, C.cSec, C.rim, 1.6);
      drawDot(ctx, mx(1), my(sy), 3.8, C.cTan, C.rim, 1.6);
      drawDot(ctx, mx(tx), my(0), 3.8, C.cSec, C.rim, 1.6);
      drawDot(ctx, mx(px), my(py), compact ? 5.2 : 6.0, C.cHyp, C.rim, 2.0);

      // HTML KaTeX labels (radially spaced & collision-free across ALL angles!)
      ol.set('x', 'x', '', mx(rngX) - 4, my(0) - 10, w, h, { ax: 1, ay: 1, zoomX: zx, zoomY: zy });
      ol.set('y', 'y', '', mx(0) + 10, my(rngY) + 4, w, h, { ax: 0, ay: 0, zoomX: zx, zoomY: zy });
      if (!compact) {
        ol.set('as1', 'y=x', 'mono', mx(lim - 0.5), my(lim - 0.15), w, h, { ax: 0.7, ay: 1, zoomX: zx, zoomY: zy });
        ol.set('as2', 'y=-x', 'mono', mx(-lim + 0.5), my(lim - 0.15), w, h, { ax: 0.3, ay: 1, zoomX: zx, zoomY: zy });
      } else {
        ol.hide('as1');
        ol.hide('as2');
      }
      // Q pushed slightly outward-upper-left from circle point (never touches x=1 line or S!)
      var qDx = qx >= 0 ? -9 : -10;
      var qDy = qy >= 0 ? -10 : 12;
      ol.set('Q', 'Q', 'c3', mx(qx) + qDx, my(qy) + qDy, w, h, { ax: 1, ay: qy >= 0 ? 1 : 0, zoomX: zx, zoomY: zy });
      // T always sits on the OPPOSITE vertical side of the x-axis from P so T and P never collide!
      if (Math.abs(tx) <= rngX - 0.25) {
        var tBelow = py >= 0;
        var tOffY = tBelow ? 16 : -14;
        var tLbl = compact ? 'T' : 'T(\\sec t,0)';
        ol.set('T', tLbl, 'c3', mx(tx) + (tx >= 0 ? 6 : -6), my(0) + tOffY, w, h, { ax: tx >= 0 ? 0.25 : 0.75, ay: tBelow ? 0 : 1, zoomX: zx, zoomY: zy });
      } else ol.hide('T');
      // S sits just outside x=1 (right side, slightly vertically offset away from P when close)
      if (Math.abs(sy) <= rngY - 0.25) {
        var sLbl = compact ? 'S' : 'S(1,\\tan t)';
        var sOffY = (px > 0 && Math.abs(py - sy) < 0.3) ? (py >= 0 ? 14 : -14) : 0;
        ol.set('S', sLbl, 'c2', mx(1) + 10, my(sy) + sOffY, w, h, { ax: 0, ay: 0.5, zoomX: zx, zoomY: zy });
      } else ol.hide('S');
      // P pushed outward away from circle & T
      if (Math.abs(px) <= rngX - 0.15 && Math.abs(py) <= rngY - 0.15) {
        var pOffX = px >= 0 ? 10 : -11;
        var pOffY = py >= 0 ? -12 : 12;
        ol.set('P', 'P', 'c1', mx(px) + pOffX, my(py) + pOffY, w, h, { ax: px >= 0 ? 0 : 1, ay: py >= 0 ? 1 : 0, zoomX: zx, zoomY: zy });
      } else ol.hide('P');

      return { x: px, y: py, deg: deg };
    }

    return { draw: draw, canvas: canvas };
  }

  function createWavePanel(host, scope, opts) {
    opts = opts || {};
    var canvas = host.querySelector('canvas');
    var ol = createOverlay(host);

    function draw(degRaw) {
      var degNow = clampSafeDeg(degRaw);
      var p = prepCanvas(canvas);
      var ctx = p.ctx, w = p.w, h = p.h, zx = p.zoomX, zy = p.zoomY;
      var C = readColors(scope);
      var padL = opts.padL != null ? opts.padL : 40;
      var padR = opts.padR != null ? opts.padR : 14;
      var padT = opts.padT != null ? opts.padT : 24;
      var padB = opts.padB != null ? opts.padB : 28;
      var xMin = -90, xMax = 270, yMin = -4.2, yMax = 4.2;
      var mx = function (d) { return padL + ((d - xMin) / (xMax - xMin)) * (w - padL - padR); };
      var my = function (y) { return padT + ((yMax - y) / (yMax - yMin)) * (h - padT - padB); };

      // Grid
      ctx.strokeStyle = C.grid;
      ctx.lineWidth = 1;
      [-4, -2, -1, 1, 2, 4].forEach(function (yv) {
        ctx.beginPath(); ctx.moveTo(padL, my(yv)); ctx.lineTo(w - padR, my(yv)); ctx.stroke();
      });

      // Discontinuity walls at -90, 90, 270
      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = C.mut;
      ctx.globalAlpha = 0.65;
      ctx.lineWidth = 1.2;
      [-90, 90, 270].forEach(function (d) {
        ctx.beginPath(); ctx.moveTo(mx(d), padT); ctx.lineTo(mx(d), h - padB); ctx.stroke();
      });
      ctx.restore();

      // Highlight active branch strip softly
      ctx.save();
      ctx.fillStyle = C.tanSoft;
      ctx.globalAlpha = 0.42;
      if (degNow < 90) ctx.fillRect(mx(-90), padT, mx(90) - mx(-90), h - padT - padB);
      else ctx.fillRect(mx(90), padT, mx(270) - mx(90), h - padT - padB);
      ctx.restore();

      // Axes
      ctx.strokeStyle = C.axis;
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(padL, my(0)); ctx.lineTo(w - padR, my(0)); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(mx(0), padT); ctx.lineTo(mx(0), h - padB); ctx.stroke();

      function plotFn(fn, color) {
        ctx.save();
        ctx.strokeStyle = color;
        ctx.lineWidth = 2.2;
        [[-89, 89], [91, 269]].forEach(function (seg) {
          ctx.beginPath();
          var st = false;
          for (var d = seg[0]; d <= seg[1]; d += 1) {
            var y = fn((d * Math.PI) / 180);
            if (!isFinite(y) || Math.abs(y) > yMax + 0.1) { st = false; continue; }
            if (!st) { ctx.moveTo(mx(d), my(y)); st = true; } else ctx.lineTo(mx(d), my(y));
          }
          ctx.stroke();
        });
        ctx.restore();
      }
      plotFn(function (r) { return 1 / Math.cos(r); }, C.cSec);
      plotFn(Math.tan, C.cTan);

      // Sync vertical cursor
      var cx = mx(degNow);
      ctx.save();
      ctx.strokeStyle = C.cHyp;
      ctx.globalAlpha = 0.65;
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(cx, padT); ctx.lineTo(cx, h - padB); ctx.stroke();
      ctx.restore();

      var rad = (degNow * Math.PI) / 180;
      var xv = 1 / Math.cos(rad), yv = Math.tan(rad);
      if (Math.abs(xv) <= yMax) drawDot(ctx, cx, my(xv), 4.6, C.cSec, C.rim, 1.8);
      if (Math.abs(yv) <= yMax) drawDot(ctx, cx, my(yv), 4.6, C.cTan, C.rim, 1.8);

      // Labels via KaTeX overlay
      ol.set('xt1', '-\\tfrac{\\pi}{2}', 'mono', mx(-90), h - padB + 6, w, h, { ax: 0.2, ay: 0, zoomX: zx, zoomY: zy });
      ol.set('xt2', '0', 'mono', mx(0), h - padB + 6, w, h, { ax: 0.5, ay: 0, zoomX: zx, zoomY: zy });
      ol.set('xt3', '\\tfrac{\\pi}{2}', 'mono', mx(90), h - padB + 6, w, h, { ax: 0.5, ay: 0, zoomX: zx, zoomY: zy });
      ol.set('xt4', '\\pi', 'mono', mx(180), h - padB + 6, w, h, { ax: 0.5, ay: 0, zoomX: zx, zoomY: zy });
      ol.set('xt5', '\\tfrac{3\\pi}{2}', 'mono', mx(270), h - padB + 6, w, h, { ax: 0.85, ay: 0, zoomX: zx, zoomY: zy });

      ol.set('yt1', '4', 'mono', padL - 7, my(4), w, h, { ax: 1, ay: 0.5, zoomX: zx, zoomY: zy });
      ol.set('yt2', '0', 'mono', padL - 7, my(0), w, h, { ax: 1, ay: 0.5, zoomX: zx, zoomY: zy });
      ol.set('yt3', '-4', 'mono', padL - 7, my(-4), w, h, { ax: 1, ay: 0.5, zoomX: zx, zoomY: zy });

      ol.set('lgSec', 'x=\\sec t', 'c3', (mx(-90) + mx(270)) / 2 - 48, 3, w, h, { ax: 0.5, ay: 0, zoomX: zx, zoomY: zy });
      ol.set('lgTan', 'y=\\tan t', 'c2', (mx(-90) + mx(270)) / 2 + 48, 3, w, h, { ax: 0.5, ay: 0, zoomX: zx, zoomY: zy });
    }

    return { draw: draw, canvas: canvas };
  }

  function mountWidget() {
    var root = document.getElementById('w591root');
    if (!root || root._wMounted) return;
    root._wMounted = 1;
    var scope = document.getElementById('kq591p7') || document.documentElement;
    var geoHost = root.querySelector('#w591geoHost');
    var waveHost = root.querySelector('#w591waveHost');
    var playBtn = root.querySelector('#w591play');
    var slider = root.querySelector('#w591deg');
    var degOut = root.querySelector('#w591degOut');
    var readP = root.querySelector('#w591readP');
    var readM = root.querySelector('#w591readM');
    var branchEl = root.querySelector('#w591branch');
    var geo = createGeoPanel(geoHost, scope, { pad: 22 });
    var wave = createWavePanel(waveHost, scope, { padL: 42, padR: 16, padT: 32, padB: 32 });

    var playing = !(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    var deg = 45;
    var lastTs = 0;
    var dragging = false;

    function syncPlay() {
      playBtn.setAttribute('aria-pressed', String(playing));
      playBtn.textContent = playing ? '❚❚ 暂停' : '▶ 播放';
    }

    function paint() {
      var pt = geo.draw(deg);
      wave.draw(deg);
      slider.value = String(deg);
      degOut.textContent = Math.round(deg) + '°';
      var rad = (deg * Math.PI) / 180;
      var sn = Math.sin(rad);
      renderMath(readP, 'P=(' + pt.x.toFixed(2) + ',\\,' + pt.y.toFixed(2) + ')', false);
      renderMath(readM, Math.abs(sn) < 0.05 ? 'dy/dx\\to\\infty' : 'dy/dx=' + (1 / sn).toFixed(2), false);
      branchEl.textContent = branchName(deg);
    }

    function tick(ts) {
      if (playing && !dragging && !document.hidden) {
        if (lastTs) {
          deg += Math.min((ts - lastTs) / 1000, 0.06) * 32;
          if (deg > GAP_LO && deg < GAP_HI) deg = GAP_HI;
          if (deg > MAX_DEG) deg = MIN_DEG;
        }
        lastTs = ts;
        paint();
        requestAnimationFrame(tick);
      } else {
        lastTs = 0;
      }
    }

    playBtn.addEventListener('click', function () {
      playing = !playing;
      syncPlay();
      if (playing) { lastTs = 0; requestAnimationFrame(tick); }
    });
    slider.addEventListener('input', function () {
      deg = clampSafeDeg(parseFloat(slider.value));
      paint();
    });
    root.querySelectorAll('[data-jump]').forEach(function (b) {
      b.addEventListener('click', function () {
        deg = clampSafeDeg(parseFloat(b.getAttribute('data-jump')));
        paint();
      });
    });

    function ptrToDeg(e) {
      var r = geo.canvas.getBoundingClientRect();
      var dx = e.clientX - (r.left + r.width / 2);
      var dy = (r.top + r.height / 2) - e.clientY;
      var a = (Math.atan2(dy, dx) * 180) / Math.PI;
      if (a < -90) a += 360;
      deg = clampSafeDeg(a);
      paint();
    }
    geo.canvas.addEventListener('pointerdown', function (e) {
      dragging = true;
      geo.canvas.setPointerCapture(e.pointerId);
      ptrToDeg(e);
    });
    geo.canvas.addEventListener('pointermove', function (e) {
      if (dragging) ptrToDeg(e);
    });
    geo.canvas.addEventListener('pointerup', function () {
      dragging = false;
      if (playing) { lastTs = 0; requestAnimationFrame(tick); }
    });

    new MutationObserver(paint).observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'theme'] });
    window.addEventListener('resize', paint);
    syncPlay();
    paint();
    if (playing) requestAnimationFrame(tick);
  }

  window.p591P7Engine = {
    clampSafeDeg: clampSafeDeg,
    frameToDeg: frameToDeg,
    branchName: branchName,
    renderMath: renderMath,
    createGeoPanel: createGeoPanel,
    createWavePanel: createWavePanel,
    mountWidget: mountWidget
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mountWidget);
  else mountWidget();
})();

});
