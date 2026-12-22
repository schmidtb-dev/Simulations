/* figures.js — every diagram is drawn from the student's own numbers.
 * Pure string builders (no DOM), so they can be tested in Node.
 * Colors come from CSS classes (see styles.css) so figures follow light/dark themes.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./engine.js'));
  else root.Figures = factory(root.Engine);
})(typeof self !== 'undefined' ? self : this, function (Engine) {
  'use strict';

  var PI = Math.PI, uid = 0;
  function f1(x) { return (Math.round(x * 10) / 10).toFixed(1); }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'); }
  function num(x) { return String(+(+x).toFixed(2)); }

  /* ---------- text helpers ---------- */
  function sym(base, sub, rest) {
    return '<tspan class="it">' + base + '</tspan>' +
      (sub ? '<tspan class="sub" dy="4">' + sub + '</tspan><tspan dy="-4">' + (rest || '') + '</tspan>' : (rest || ''));
  }
  function T(x, y, content, cls, anchor, extra) {
    return '<text x="' + f1(x) + '" y="' + f1(y) + '" class="' + (cls || 'fg-txt') + '"' +
      (anchor ? ' text-anchor="' + anchor + '"' : '') + (extra || '') + '>' + content + '</text>';
  }

  /* ---------- shared defs ---------- */
  function defs(id, w, h) {
    return '<defs>' +
      '<pattern id="' + id + '-grid" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" class="fg-gridline"/></pattern>' +
      '<marker id="' + id + '-ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" class="fg-ink-fill"/></marker>' +
      '<marker id="' + id + '-tick" viewBox="0 0 2 12" refX="1" refY="6" markerWidth="2" markerHeight="12" orient="auto"><path d="M1 0V12" class="fg-ink"/></marker>' +
      '<radialGradient id="' + id + '-gpos" cx="35%" cy="30%" r="75%"><stop offset="0" class="stop-pos-hi"/><stop offset="1" class="stop-pos-lo"/></radialGradient>' +
      '<radialGradient id="' + id + '-gneg" cx="35%" cy="30%" r="75%"><stop offset="0" class="stop-neg-hi"/><stop offset="1" class="stop-neg-lo"/></radialGradient>' +
      '<linearGradient id="' + id + '-metal" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="stop-metal-a"/><stop offset=".45" class="stop-metal-b"/><stop offset="1" class="stop-metal-c"/></linearGradient>' +
      '<linearGradient id="' + id + '-metalx" x1="0" y1="0" x2="1" y2="0"><stop offset="0" class="stop-metal-c"/><stop offset=".5" class="stop-metal-a"/><stop offset="1" class="stop-metal-c"/></linearGradient>' +
      '<clipPath id="' + id + '-clip"><rect width="' + w + '" height="' + h + '"/></clipPath>' +
      '</defs>';
  }
  function frame(id, w, h, inner, label) {
    return '<svg class="fig" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="' + esc(label) + '" xmlns="http://www.w3.org/2000/svg">' +
      defs(id, w, h) +
      '<rect width="' + w + '" height="' + h + '" class="fg-paper"/>' +
      '<rect width="' + w + '" height="' + h + '" fill="url(#' + id + '-grid)"/>' +
      '<g clip-path="url(#' + id + '-clip)">' + inner + '</g></svg>';
  }
  function dim(id, x1, y1, x2, y2) {
    return '<line x1="' + f1(x1) + '" y1="' + f1(y1) + '" x2="' + f1(x2) + '" y2="' + f1(y2) + '" class="fg-dim" marker-start="url(#' + id + '-ah)" marker-end="url(#' + id + '-ah)"/>';
  }
  function charge(id, x, y, q, r) {
    r = r || 15;
    var pos = q > 0;
    var glyph = pos
      ? '<path d="M' + f1(x - 6) + ' ' + f1(y) + 'H' + f1(x + 6) + 'M' + f1(x) + ' ' + f1(y - 6) + 'V' + f1(y + 6) + '" class="fg-glyph"/>'
      : '<path d="M' + f1(x - 6) + ' ' + f1(y) + 'H' + f1(x + 6) + '" class="fg-glyph"/>';
    return '<circle cx="' + f1(x) + '" cy="' + f1(y) + '" r="' + r + '" fill="url(#' + id + (pos ? '-gpos' : '-gneg') + ')" class="fg-charge ' + (pos ? 'is-pos' : 'is-neg') + '"/>' + glyph;
  }
  function dot(x, y, r) { return '<circle cx="' + f1(x) + '" cy="' + f1(y) + '" r="' + (r || 5) + '" class="fg-point"/>'; }
  function pm(x, y, positive, size, op) {
    var s = size || 4;
    return '<path d="M' + f1(x - s) + ' ' + f1(y) + 'H' + f1(x + s) + (positive ? 'M' + f1(x) + ' ' + f1(y - s) + 'V' + f1(y + s) : '') +
      '" class="fg-pm ' + (positive ? 'is-pos' : 'is-neg') + '"' + (op != null ? ' opacity="' + op.toFixed(2) + '"' : '') + '/>';
  }

  /* ---------- field lines ---------- */
  function fieldAt(charges, x, y) {
    var ex = 0, ey = 0;
    for (var i = 0; i < charges.length; i++) {
      var dx = x - charges[i].x, dy = y - charges[i].y, r2 = dx * dx + dy * dy, r3 = r2 * Math.sqrt(r2);
      ex += charges[i].q * dx / r3; ey += charges[i].q * dy / r3;
    }
    return [ex, ey];
  }
  /** Returns lines as arrays of [x, y] (physical units), each ordered in the direction of E. */
  function traceFieldLines(charges, box, step, startR, maxPerQ) {
    var qmax = 0; charges.forEach(function (c) { qmax = Math.max(qmax, Math.abs(c.q)); });
    var lines = [];
    charges.forEach(function (c, ci) {
      var n = Math.max(4, Math.round(maxPerQ * Math.abs(c.q) / qmax));
      var sgn = c.q > 0 ? 1 : -1;
      for (var k = 0; k < n; k++) {
        var th = 2 * PI * (k + 0.5) / n + (ci ? 0.0 : 0.13);
        var x = c.x + startR * Math.cos(th), y = c.y + startR * Math.sin(th), pts = [[x, y]], hitOther = -1;
        for (var it = 0; it < 1400; it++) {
          var e = fieldAt(charges, x, y), m = Math.hypot(e[0], e[1]);
          var ux = sgn * e[0] / m, uy = sgn * e[1] / m;
          var e2 = fieldAt(charges, x + ux * step / 2, y + uy * step / 2), m2 = Math.hypot(e2[0], e2[1]);
          x += sgn * e2[0] / m2 * step; y += sgn * e2[1] / m2 * step;
          pts.push([x, y]);
          if (x < box.xmin || x > box.xmax || y < box.ymin || y > box.ymax) break;
          for (var j = 0; j < charges.length; j++) {
            if (j !== ci && Math.hypot(x - charges[j].x, y - charges[j].y) < startR * 0.9) hitOther = j;
          }
          if (hitOther >= 0) break;
        }
        if (sgn < 0) { if (hitOther >= 0 && charges[hitOther].q > 0) continue; pts.reverse(); }   // already drawn from the + charge
        lines.push(pts);
      }
    });
    return lines;
  }
  function lineMarkup(id, lines, X, Y) {
    var defsStr = '', useStr = '', arrows = '';
    lines.forEach(function (pts, i) {
      var d = '';
      for (var k = 0; k < pts.length; k += 1) d += (k ? 'L' : 'M') + f1(X(pts[k][0])) + ' ' + f1(Y(pts[k][1]));
      defsStr += '<path id="' + id + '-l' + i + '" d="' + d + '"/>';
      useStr += '<use href="#' + id + '-l' + i + '" class="fg-fl"/><use href="#' + id + '-l' + i + '" class="fg-flow"/>';
      var kk = Math.floor(pts.length * 0.5), a = pts[Math.max(0, kk - 1)], b = pts[Math.min(pts.length - 1, kk + 1)];
      var ang = Math.atan2(-(b[1] - a[1]), b[0] - a[0]) * 180 / PI;   // screen y is flipped
      arrows += '<path d="M-5 -3.4L4.5 0L-5 3.4z" class="fg-arrow" transform="translate(' + f1(X(pts[kk][0])) + ' ' + f1(Y(pts[kk][1])) + ') rotate(' + f1(ang) + ')"/>';
    });
    return '<defs>' + defsStr + '</defs>' + useStr + arrows;
  }

  /* =====================================================================
   * 1. two point charges
   * ===================================================================== */
  function figZeroField(p, c, idp) {
    var id = idp || ('f' + (++uid)), W = 760, H = 440, ox = 380, oy = 300;
    var s = Math.min(230 / (p.dcm / 2), 210 / p.hcm, 9);
    var X = function (x) { return ox + x * s; }, Y = function (y) { return oy - y * s; };
    var qs = [{ x: -p.dcm / 2, y: 0, q: c.qL * 1e6 }, { x: p.dcm / 2, y: 0, q: c.qR * 1e6 }];
    var box = { xmin: -(ox + 30) / s, xmax: (W - ox + 30) / s, ymin: -(H - oy + 30) / s, ymax: (oy + 30) / s };
    var lines = traceFieldLines(qs, box, 6 / s, 17 / s, 15);
    var g = lineMarkup(id, lines, X, Y);
    // axes
    g += '<line x1="24" y1="' + oy + '" x2="' + (W - 24) + '" y2="' + oy + '" class="fg-axis" marker-end="url(#' + id + '-ah)"/>';
    g += '<line x1="' + ox + '" y1="' + oy + '" x2="' + ox + '" y2="34" class="fg-axis" marker-end="url(#' + id + '-ah)"/>';
    g += T(W - 30, oy + 22, sym('x'), 'fg-txt lg', 'end') + T(ox + 12, 44, sym('y'), 'fg-txt lg');
    g += T(ox - 9, oy + 19, 'O', 'fg-txt sm', 'end');
    // charges and labels
    qs.forEach(function (ch, i) {
      g += charge(id, X(ch.x), Y(0), ch.q);
      var nm = i ? 'R' : 'L', val = (ch.q > 0 ? '+' : '−') + num(Math.abs(ch.q)) + ' µC';
      g += T(X(ch.x), oy + 42, sym('q', nm, ' = ' + val), 'fg-txt', 'middle');
    });
    // d dimension
    var yd = oy + 76;
    g += dim(id, X(-p.dcm / 2), yd, X(p.dcm / 2), yd);
    g += '<path d="M' + f1(X(-p.dcm / 2)) + ' ' + (oy + 52) + 'V' + (yd + 7) + 'M' + f1(X(p.dcm / 2)) + ' ' + (oy + 52) + 'V' + (yd + 7) + '" class="fg-ext"/>';
    g += T(ox, yd - 8, sym('d', '', ' = ' + p.dcm + ' cm'), 'fg-txt', 'middle');
    // h dimension and P
    var xh = ox - 30;
    g += dim(id, xh, oy, xh, Y(p.hcm));
    g += '<path d="M' + (xh - 6) + ' ' + f1(Y(p.hcm)) + 'H' + (ox - 8) + '" class="fg-ext"/>';
    g += T(xh - 8, (oy + Y(p.hcm)) / 2 + 5, sym('h', '', ' = ' + p.hcm + ' cm'), 'fg-txt', 'end');
    g += dot(ox, Y(p.hcm), 6) + T(ox + 14, Y(p.hcm) - 8, 'P', 'fg-txt lg bold');
    return frame(id, W, H, g, 'Point charges q_L = ' + qs[0].q + ' and q_R = ' + qs[1].q + ' microcoulombs on the x-axis, a distance ' + p.dcm + ' cm apart, with field lines. Point P is at y = ' + p.hcm + ' cm.');
  }

  /* =====================================================================
   * 2. non-uniform rod
   * ===================================================================== */
  function figRod(p, c, idp) {
    var id = idp || ('f' + (++uid)), W = 760, H = 330;
    var s = Math.min(600 / (p.Lcm + p.dcm), 11), total = (p.Lcm + p.dcm) * s, x0 = (W - total) / 2 + 10, y0 = 200;
    var xL = x0 + p.Lcm * s, xP = x0 + (p.Lcm + p.dcm) * s, pos = c.Q > 0, cls = pos ? 'pos' : 'neg';
    var g = '';
    g += '<defs><linearGradient id="' + id + '-rod" x1="0" y1="0" x2="1" y2="0"><stop offset="0" class="rod-' + cls + '" stop-opacity=".08"/><stop offset="1" class="rod-' + cls + '" stop-opacity="1"/></linearGradient></defs>';
    // axis
    g += '<line x1="' + f1(x0 - 40) + '" y1="' + y0 + '" x2="' + f1(W - 20) + '" y2="' + y0 + '" class="fg-axis" marker-end="url(#' + id + '-ah)"/>' + T(W - 26, y0 + 24, sym('x'), 'fg-txt lg', 'end');
    // rod body
    g += '<rect x="' + f1(x0) + '" y="' + (y0 - 15) + '" width="' + f1(p.Lcm * s) + '" height="30" rx="4" fill="url(#' + id + '-rod)" class="fg-rod ' + cls + '"/>';
    var N = 44;                                           // charge markers: inverse-CDF sampling of lambda ~ x
    for (var k = 0; k < N; k++) {
      var u = (k + 0.5) / N, xm = x0 + p.Lcm * s * Math.sqrt(u), row = k % 2 ? -5.5 : 5.5;
      g += pm(xm, y0 + row, pos, 3.4, 0.35 + 0.65 * Math.sqrt(u));
    }
    // highlighted slice dq at 0.6 L
    var xs = x0 + 0.6 * p.Lcm * s;
    g += '<rect x="' + f1(xs - 4) + '" y="' + (y0 - 19) + '" width="8" height="38" rx="2" class="fg-slice"/>';
    g += '<path d="M' + f1(xs) + ' ' + (y0 - 22) + 'L' + f1(xs) + ' ' + (y0 - 52) + '" class="fg-ext"/>';
    g += T(xs, y0 - 60, sym('dq', '', ' = ') + '<tspan class="it">λ dx</tspan>', 'fg-txt', 'middle');
    g += '<path d="M' + f1(xs + 5) + ' ' + (y0 - 24) + 'Q' + f1((xs + xP) / 2) + ' ' + (y0 - 62) + ' ' + f1(xP - 5) + ' ' + (y0 - 14) + '" class="fg-ray" marker-end="url(#' + id + '-ah)"/>';
    g += T((xs + xP) / 2 + 6, y0 - 50, sym('r'), 'fg-txt', 'middle');
    // P
    g += dot(xP, y0, 6) + T(xP, y0 - 20, 'P', 'fg-txt lg bold', 'middle');
    // origin tick
    g += '<path d="M' + f1(x0) + ' ' + (y0 + 18) + 'V' + (y0 + 34) + '" class="fg-ext"/>' + T(x0, y0 + 50, '<tspan class="it">x</tspan> = 0', 'fg-txt sm', 'middle');
    // dimensions
    var yd = y0 + 84;
    g += dim(id, x0, yd, xL, yd) + '<path d="M' + f1(x0) + ' ' + (y0 + 36) + 'V' + (yd + 6) + 'M' + f1(xL) + ' ' + (y0 + 20) + 'V' + (yd + 6) + '" class="fg-ext"/>';
    g += T((x0 + xL) / 2, yd + 22, sym('L', '', ' = ' + p.Lcm + ' cm'), 'fg-txt', 'middle');
    g += dim(id, xL, yd, xP, yd) + '<path d="M' + f1(xP) + ' ' + (y0 + 12) + 'V' + (yd + 6) + '" class="fg-ext"/>';
    g += T((xL + xP) / 2, yd + 22, sym('d', '', ' = ' + p.dcm + ' cm'), 'fg-txt', 'middle');
    // inset: lambda(x)
    var ix = 40, iy = 28, iw = 170, ih = 78;
    g += '<g transform="translate(' + ix + ' ' + iy + ')">' +
      '<line x1="0" y1="' + ih + '" x2="' + iw + '" y2="' + ih + '" class="fg-axis" marker-end="url(#' + id + '-ah)"/><line x1="0" y1="' + ih + '" x2="0" y2="-6" class="fg-axis" marker-end="url(#' + id + '-ah)"/>' +
      '<path d="M0 ' + ih + 'L' + (iw - 20) + ' 6" class="fg-fn"/><path d="M' + (iw - 20) + ' 6V' + ih + '" class="fg-ext dash"/>' +
      T(iw + 4, ih + 16, sym('x'), 'fg-txt sm', 'end') + T(8, -2, 'λ', 'fg-txt sm it') +
      T(iw - 20, ih + 16, sym('L'), 'fg-txt sm', 'middle') + T(iw - 4, ih - 14, 'λ(x) = αx', 'fg-txt sm', 'end') + '</g>';
    return frame(id, W, H, g, 'A rod of length ' + p.Lcm + ' cm along the x-axis with charge density increasing linearly from left to right, total charge ' + (c.Q * 1e6).toFixed(1) + ' microcoulombs. Point P is on the axis ' + p.dcm + ' cm beyond the right end.');
  }

  /* =====================================================================
   * 3. non-uniform sphere
   * ===================================================================== */
  function figSphere(p, c, idp) {
    var id = idp || ('f' + (++uid)), W = 760, H = 380, cx = 235, cy = 190;
    var Rpx = Math.min(150, 255 / p.f2), pos = c.rho0 > 0, cls = pos ? 'pos' : 'neg';
    var rng = Engine.makeRng('dots' + p.dotSeed), g = '';
    g += '<defs><radialGradient id="' + id + '-body" cx="50%" cy="50%" r="50%"><stop offset="0" class="rod-' + cls + '" stop-opacity=".80"/><stop offset=".5" class="rod-' + cls + '" stop-opacity=".30"/><stop offset="1" class="rod-' + cls + '" stop-opacity=".03"/></radialGradient></defs>';
    // outer Gaussian surface (dashed, right half) and inner one
    var r2px = p.f2 * Rpx, r1px = p.f1 * Rpx;
    function arc(r, a0, a1) {
      var x0 = cx + r * Math.cos(a0), y0 = cy - r * Math.sin(a0), x1 = cx + r * Math.cos(a1), y1 = cy - r * Math.sin(a1);
      return 'M' + f1(x0) + ' ' + f1(y0) + 'A' + f1(r) + ' ' + f1(r) + ' 0 0 1 ' + f1(x1) + ' ' + f1(y1);
    }
    g += '<path d="' + arc(r2px, 70 * PI / 180, -70 * PI / 180) + '" class="fg-gauss"/>';
    g += '<circle cx="' + cx + '" cy="' + cy + '" r="' + f1(Rpx) + '" fill="url(#' + id + '-body)" class="fg-sphere ' + cls + '"/>';
    // dots: sample position with pdf ~ rho(r) r^2, random direction, orthographic projection
    var pts = [], tries = 0;
    while (pts.length < 170 && tries < 20000) {
      tries++;
      var t = rng.next(); if (rng.next() * (4 / 27) > (1 - t) * t * t) continue;
      var z = 2 * rng.next() - 1, ph = 2 * PI * rng.next(), sq = Math.sqrt(1 - z * z);
      pts.push({ x: t * sq * Math.cos(ph), y: t * sq * Math.sin(ph), z: t * z });
    }
    pts.sort(function (a, b) { return a.z - b.z; });
    pts.forEach(function (q) { g += pm(cx + q.x * Rpx, cy - q.y * Rpx, pos, 3.1, 0.30 + 0.60 * (q.z + 1) / 2); });
    g += '<circle cx="' + cx + '" cy="' + cy + '" r="' + r1px.toFixed(1) + '" class="fg-gauss"/>';
    // radial markers
    var a1 = 140 * PI / 180, a2 = 12 * PI / 180, a3 = -38 * PI / 180;
    g += '<line x1="' + cx + '" y1="' + cy + '" x2="' + f1(cx + Rpx * Math.cos(a3)) + '" y2="' + f1(cy - Rpx * Math.sin(a3)) + '" class="fg-dim" marker-end="url(#' + id + '-ah)"/>';
    g += T(cx + Rpx * Math.cos(a3) + 8, cy - Rpx * Math.sin(a3) + 20, sym('R', '', ' = ' + p.Rcm + ' cm'), 'fg-txt', 'start');
    g += dot(cx, cy, 3);
    var P1 = [cx + r1px * Math.cos(a1), cy - r1px * Math.sin(a1)];
    g += '<line x1="' + cx + '" y1="' + cy + '" x2="' + f1(P1[0]) + '" y2="' + f1(P1[1]) + '" class="fg-ray"/>' + dot(P1[0], P1[1], 4.5);
    g += T(P1[0] - 8, P1[1] - 9, sym('r', '', ' = ' + num(p.f1 * p.Rcm) + ' cm'), 'fg-txt sm', 'end');
    var P2 = [cx + r2px * Math.cos(a2), cy - r2px * Math.sin(a2)];
    g += '<line x1="' + cx + '" y1="' + cy + '" x2="' + f1(P2[0]) + '" y2="' + f1(P2[1]) + '" class="fg-ray"/>' + dot(P2[0], P2[1], 4.5);
    g += T(P2[0] - 4, P2[1] - 12, sym('r', '', ' = ' + num(p.f2 * p.Rcm) + ' cm'), 'fg-txt sm', 'end');
    // inset plot of rho(r)
    var ix = 548, iy = 96, iw = 160, ih = 120;
    g += '<g transform="translate(' + ix + ' ' + iy + ')">' +
      '<line x1="0" y1="' + ih + '" x2="' + (iw + 14) + '" y2="' + ih + '" class="fg-axis" marker-end="url(#' + id + '-ah)"/><line x1="0" y1="' + ih + '" x2="0" y2="-12" class="fg-axis" marker-end="url(#' + id + '-ah)"/>' +
      '<path d="M0 8L' + iw + ' ' + ih + '" class="fg-fn"/>' +
      T(-8, 12, 'ρ₀', 'fg-txt', 'end') + T(0, -20, 'ρ', 'fg-txt it', 'middle') + T(iw + 24, ih + 5, sym('r'), 'fg-txt', 'start') + T(iw, ih + 24, sym('R'), 'fg-txt', 'middle') +
      T(iw / 2 + 24, 44, 'ρ(r) = ρ₀(1 − r/R)', 'fg-txt sm', 'start') + '</g>';
    g += T(ix, iy + ih + 52, 'ρ₀ = ' + (pos ? '+' : '−') + p.rho0 + ' µC/m³', 'fg-txt', 'start');
    g += T(ix - 14, iy - 40, 'Dashed: Gaussian spheres', 'fg-txt sm muted', 'start');
    return frame(id, W, H, g, 'A sphere of radius ' + p.Rcm + ' cm whose charge density is greatest at the center and falls linearly to zero at the surface. Two dashed Gaussian spheres are drawn, one inside and one outside.');
  }

  /* =====================================================================
   * 4. cylinder + conducting shell
   * ===================================================================== */
  function figCoax(p, c, idp) {
    var id = idp || ('f' + (++uid)), W = 760, H = 380, cx = 215, cy = 190;
    var s = Math.min(165 / p.r3cm, 36), pos = c.rho > 0, cls = pos ? 'pos' : 'neg';
    var a = p.acm * s, b = p.bcm * s, cc = p.ccm * s, g = '';
    var rng = Engine.makeRng('coax' + p.acm + p.bcm + p.ccm + p.rho);
    g += '<defs><radialGradient id="' + id + '-ring" cx="50%" cy="50%" r="50%"><stop offset="' + f1(b / cc * 100 - 0.5) + '%" class="stop-metal-a"/><stop offset="100%" class="stop-metal-c"/></radialGradient></defs>';
    // shell annulus (even-odd)
    g += '<path fill-rule="evenodd" d="M' + (cx - cc) + ' ' + cy + 'a' + cc + ' ' + cc + ' 0 1 0 ' + (2 * cc) + ' 0a' + cc + ' ' + cc + ' 0 1 0 ' + (-2 * cc) + ' 0zM' + (cx - b) + ' ' + cy + 'a' + b + ' ' + b + ' 0 1 0 ' + (2 * b) + ' 0a' + b + ' ' + b + ' 0 1 0 ' + (-2 * b) + ' 0z" fill="url(#' + id + '-ring)" class="fg-shell"/>';
    g += '<circle cx="' + cx + '" cy="' + cy + '" r="' + f1(a) + '" class="fg-core ' + cls + '"/>';
    var n = Math.round(PI * a * a / 520) + 14;
    for (var k = 0; k < n; k++) { var r = a * 0.9 * Math.sqrt(rng.next()), th = 2 * PI * rng.next(); g += pm(cx + r * Math.cos(th), cy - r * Math.sin(th), pos, 3.3, 0.8); }
    g += '<line x1="' + (cx - cc - 22) + '" y1="' + cy + '" x2="' + (cx + cc + 26) + '" y2="' + cy + '" class="fg-axis faint"/>';
    // radius callouts: ray to the radius, then a leader out past the outer ring to the label
    function callout(r, ang, label) {
      var th = ang * PI / 180, cs = Math.cos(th), sn = Math.sin(th);
      var x1 = cx + r * cs, y1 = cy - r * sn, x2 = cx + (cc + 20) * cs, y2 = cy - (cc + 20) * sn;
      return '<line x1="' + cx + '" y1="' + cy + '" x2="' + f1(x1) + '" y2="' + f1(y1) + '" class="fg-dim" marker-end="url(#' + id + '-ah)"/>' +
        '<line x1="' + f1(x1) + '" y1="' + f1(y1) + '" x2="' + f1(x2) + '" y2="' + f1(y2) + '" class="fg-ext"/>' +
        T(x2 + (cs < 0 ? -6 : 6), y2 + 4, label, 'fg-txt sm', cs < 0 ? 'end' : 'start');
    }
    g += callout(a, 112, sym('a', '', ' = ' + p.acm + ' cm'));
    g += callout(b, 150, sym('b', '', ' = ' + p.bcm + ' cm'));
    g += callout(cc, 205, sym('c', '', ' = ' + p.ccm + ' cm'));
    // sample radii r1, r2, r3 along the +x axis
    [[p.r1cm, 'r₁'], [p.r2cm, 'r₂'], [p.r3cm, 'r₃']].forEach(function (rr, i) {
      var xx = cx + rr[0] * s;
      g += dot(xx, cy, 4.5) + T(xx, cy - 12 - (i === 1 ? 0 : 0), '<tspan class="it">' + rr[1] + '</tspan>', 'fg-txt sm', 'middle');
    });
    g += T(cx, cy + cc + 38, 'End-on view', 'fg-txt sm muted', 'middle');
    // side cut-away
    var sx = 484, sw = 176, sy = 104, sh = 150, ry = 17, my = sy + sh / 2, ir = 28, ext = 46;
    g += '<g class="fg-side">' +
      '<rect x="' + sx + '" y="' + sy + '" width="' + sw + '" height="' + sh + '" fill="url(#' + id + '-metal)" class="fg-shell"/>' +
      '<ellipse cx="' + (sx + sw) + '" cy="' + my + '" rx="' + ry + '" ry="' + sh / 2 + '" fill="url(#' + id + '-metal)" class="fg-shell"/>' +
      '<ellipse cx="' + sx + '" cy="' + my + '" rx="' + ry + '" ry="' + sh / 2 + '" class="fg-hollow"/>' +
      '<rect x="' + (sx - ext) + '" y="' + (my - ir) + '" width="' + (sw + 2 * ext) + '" height="' + 2 * ir + '" class="fg-core ' + cls + '"/>' +
      '<ellipse cx="' + (sx - ext) + '" cy="' + my + '" rx="8" ry="' + ir + '" class="fg-core cap ' + cls + '"/>' +
      '<ellipse cx="' + (sx + sw + ext) + '" cy="' + my + '" rx="8" ry="' + ir + '" class="fg-core cap ' + cls + '"/></g>';
    for (var i = 0; i < 20; i++) g += pm(sx - ext + 6 + (sw + 2 * ext - 12) * (i + 0.5) / 20, my + (i % 3 - 1) * 13, pos, 3, 0.8);
    var ly = sy + sh + 40;
    g += '<rect x="' + (sx - ext) + '" y="' + (ly - 13) + '" width="16" height="16" rx="3" class="fg-core ' + cls + '"/>' +
         T(sx - ext + 24, ly, 'Insulating cylinder, \u03c1 = ' + (pos ? '+' : '\u2212') + Math.abs(p.rho) + ' \u00b5C/m\u00b3', 'fg-txt sm', 'start');
    g += '<rect x="' + (sx - ext) + '" y="' + (ly + 14) + '" width="16" height="16" rx="3" fill="url(#' + id + '-metal)" class="fg-shell"/>' +
         T(sx - ext + 24, ly + 27, 'Conducting shell, \u03bb\u209b = ' + (p.lamShell > 0 ? '+' : '\u2212') + Math.abs(p.lamShell) + ' nC/m', 'fg-txt sm', 'start');
    return frame(id, W, H, g, 'End-on view and cut-away of a solid insulating cylinder of radius ' + p.acm + ' cm inside a conducting cylindrical shell with inner radius ' + p.bcm + ' cm and outer radius ' + p.ccm + ' cm.');
  }

  /* =====================================================================
   * 5. disk and point charge
   * ===================================================================== */
  function figFluxDisk(p, c, idp) {
    var id = idp || ('f' + (++uid)), W = 760, H = 360, oy = 165, rx = 14, tail = 210;
    var s = Math.min(130 / p.Rcm, 300 / p.dcm), Rpx = p.Rcm * s, dpx = Math.max(p.dcm * s, 46), pos = c.q > 0, g = '';
    var xq = Math.max(70, (W - dpx - tail) / 2), xd = xq + dpx, qr = Math.max(9, Math.min(15, dpx / 2.8));
    g += '<line x1="30" y1="' + oy + '" x2="' + (W - 30) + '" y2="' + oy + '" class="fg-axis faint"/>';
    // flux rays continue past the disk
    [-0.85, -0.5, -0.17, 0.17, 0.5, 0.85].forEach(function (fr) {
      var slope = (-fr * Rpx) / dpx, xe = xd + tail, ye = oy + slope * (xe - xq);
      g += '<line x1="' + f1(xq + qr) + '" y1="' + f1(oy + slope * qr) + '" x2="' + f1(xe) + '" y2="' + f1(ye) + '" class="fg-fl"/>';
      var mx = xq + dpx * 0.5; g += '<path d="M-5 -3.4L4.5 0L-5 3.4z" class="fg-arrow" transform="translate(' + f1(mx) + ' ' + f1(oy + slope * (mx - xq)) + ') rotate(' + f1(Math.atan(slope) * 180 / PI) + ')"/>';
    });
    // cone to the rim
    g += '<line x1="' + f1(xq) + '" y1="' + oy + '" x2="' + f1(xd) + '" y2="' + f1(oy - Rpx) + '" class="fg-ray"/><line x1="' + f1(xq) + '" y1="' + oy + '" x2="' + f1(xd) + '" y2="' + f1(oy + Rpx) + '" class="fg-ray"/>';
    // disk, with a sample ring
    g += '<ellipse cx="' + f1(xd) + '" cy="' + oy + '" rx="' + rx + '" ry="' + f1(Rpx) + '" fill="url(#' + id + '-metalx)" class="fg-disk"/>';
    var sr = 0.55 * Rpx;
    g += '<ellipse cx="' + f1(xd) + '" cy="' + oy + '" rx="' + f1(rx * 0.55) + '" ry="' + f1(sr) + '" class="fg-ring"/>';
    g += '<path d="M' + f1(xd + 5) + ' ' + f1(oy + sr * 0.6) + 'L' + f1(xd + 52) + ' ' + f1(oy + sr * 0.6 + 38) + '" class="fg-ext"/>';
    g += T(xd + 56, oy + sr * 0.6 + 44, 'ring: radius <tspan class="it">s</tspan>, width <tspan class="it">ds</tspan>', 'fg-txt sm', 'start');
    // R, drawn in the plane of the disk
    g += '<line x1="' + f1(xd) + '" y1="' + oy + '" x2="' + f1(xd) + '" y2="' + f1(oy - Rpx) + '" class="fg-dim" marker-end="url(#' + id + '-ah)"/>';
    g += T(xd + 14, oy - Rpx * 0.62, sym('R', '', ' = ' + p.Rcm + ' cm'), 'fg-txt', 'start');
    // area vector
    g += '<line x1="' + f1(xd) + '" y1="' + oy + '" x2="' + f1(xd + 78) + '" y2="' + oy + '" class="fg-vec" marker-end="url(#' + id + '-ah)"/>' + T(xd + 86, oy - 9, '<tspan class="it">n̂</tspan>', 'fg-txt lg', 'start');
    // charge and its label, below-left where nothing else lives
    g += charge(id, xq, oy, pos ? 1 : -1, qr) + T(xq - 4, oy + qr + 26, sym('q', '', ' = ' + (pos ? '+' : '−') + p.q + ' nC'), 'fg-txt', 'end');
    // d
    var yd = oy + Rpx + 36;
    g += dim(id, xq, yd, xd, yd) + '<path d="M' + f1(xq) + ' ' + f1(oy + qr + 4) + 'V' + (yd + 6) + 'M' + f1(xd) + ' ' + f1(oy + Rpx + 4) + 'V' + (yd + 6) + '" class="fg-ext"/>';
    g += T((xq + xd) / 2, yd + 22, sym('d', '', ' = ' + p.dcm + ' cm'), 'fg-txt', 'middle');
    // theta, labelled on its bisector
    var th = Math.atan(Rpx / dpx), ar = Math.min(54, dpx * 0.55 + 6), bis = th / 2;
    g += '<path d="M' + f1(xq + ar) + ' ' + oy + 'A' + f1(ar) + ' ' + f1(ar) + ' 0 0 0 ' + f1(xq + ar * Math.cos(th)) + ' ' + f1(oy - ar * Math.sin(th)) + '" class="fg-ray"/>';
    g += T(xq + (ar + 14) * Math.cos(bis), oy - (ar + 14) * Math.sin(bis) + 5, 'θ', 'fg-txt it', 'middle');
    return frame(id, W, H, g, 'A point charge of ' + p.q + ' nanocoulombs on the axis of a flat circular disk of radius ' + p.Rcm + ' cm, ' + p.dcm + ' cm from its center, with field lines passing through the disk.');
  }

  /* =====================================================================
   * Plots for worked solutions
   * ===================================================================== */
  function niceTicks(lo, hi, n) {
    var span = hi - lo, raw = span / n, mag = Math.pow(10, Math.floor(Math.log10(raw))), m = raw / mag;
    var step = (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * mag, t = [], v = Math.ceil(lo / step - 1e-9) * step;
    for (; v <= hi + 1e-9; v += step) t.push(+v.toPrecision(12));
    return t;
  }
  function fmtTick(v) { return String(+v.toPrecision(3)); }

  function plot(id, o) {
    var W = 760, H = o.H || 320, L = 76, Rm = 28, Tm = 24, B = 54, w = W - L - Rm, h = H - Tm - B;
    var X = function (x) { return L + (x - o.xmin) / (o.xmax - o.xmin) * w; };
    var Y = function (y) { return Tm + (o.ymax - y) / (o.ymax - o.ymin) * h; };
    var g = '';
    (o.yticks || niceTicks(o.ymin, o.ymax, 5)).forEach(function (t) {
      g += '<line x1="' + L + '" y1="' + f1(Y(t)) + '" x2="' + (L + w) + '" y2="' + f1(Y(t)) + '" class="fg-tickgrid' + (t === 0 ? ' zero' : '') + '"/>' + T(L - 10, Y(t) + 5, fmtTick(t), 'fg-txt sm', 'end');
    });
    (o.xticks || niceTicks(o.xmin, o.xmax, 7)).forEach(function (t) {
      g += '<path d="M' + f1(X(t)) + ' ' + (Tm + h) + 'v6" class="fg-ink"/>' + T(X(t), Tm + h + 24, fmtTick(t), 'fg-txt sm', 'middle');
    });
    g += '<path d="M' + L + ' ' + Tm + 'V' + (Tm + h) + 'H' + (L + w) + '" class="fg-axis"/>';
    g += T(L + w, H - 8, o.xlabel, 'fg-txt', 'end') + '<text transform="translate(18 ' + (Tm + h / 2) + ') rotate(-90)" class="fg-txt" text-anchor="middle">' + o.ylabel + '</text>';
    (o.regions || []).forEach(function (r) { g += '<rect x="' + f1(X(r[0])) + '" y="' + Tm + '" width="' + f1(X(r[1]) - X(r[0])) + '" height="' + h + '" class="fg-region"/>'; });
    (o.series || []).forEach(function (sr) {
      var pts = sr.pts || sr, d = ''; pts.forEach(function (pt, i) { d += (i ? 'L' : 'M') + f1(X(pt[0])) + ' ' + f1(Y(pt[1])); });
      g += '<path d="' + d + '" class="fg-fn' + (sr.cls ? ' ' + sr.cls : '') + '"/>';
    });
    (o.hlines || []).forEach(function (hl) {
      g += '<path d="M' + L + ' ' + f1(Y(hl.y)) + 'H' + (L + w) + '" class="fg-ray"/>' + (hl.left ? T(L + 8, Y(hl.y) + (hl.dy || -8), hl.label, 'fg-txt sm', 'start') : T(L + w - 6, Y(hl.y) + (hl.dy || -8), hl.label, 'fg-txt sm', 'end'));
    });
    (o.connectors || []).forEach(function (cn) { g += '<path d="M' + f1(X(cn[0])) + ' ' + f1(Y(cn[1])) + 'L' + f1(X(cn[0])) + ' ' + f1(Y(cn[2])) + '" class="fg-ext dash"/>'; });
    (o.marks || []).forEach(function (m) {
      g += dot(X(m.x), Y(m.y), 5.5) + T(X(m.x) + (m.dx || 9), Y(m.y) + (m.dy || -10), m.label, 'fg-txt sm', m.anchor || 'start');
    });
    (o.vlabels || []).forEach(function (v) { g += '<path d="M' + f1(X(v.x)) + ' ' + Tm + 'V' + (Tm + h) + '" class="fg-ext dash"/>' + T(X(v.x), Tm + 14, v.label, 'fg-txt sm', 'middle'); });
    return frame(id, W, H, g, o.aria);
  }

  function solSphere(p, c, idp) {
    var id = idp || ('f' + (++uid)), Rr = c.R, rmax = Math.max(3.1 * Rr, c.r2 * 1.12), ser1 = [], ser2 = [], kN = 1e3;
    var Ein = function (r) { return c.Ein(r); }, Eout = function (r) { return c.Q / (4 * PI * 8.8541878128e-12 * r * r); };
    var i, vals = [];
    for (i = 0; i <= 120; i++) { var r = Rr * i / 120; ser1.push([r * 100, Ein(r) / kN]); vals.push(Ein(r) / kN); }
    for (i = 0; i <= 120; i++) { var r2 = Rr * (1 + (rmax / Rr - 1) * i / 120); ser2.push([r2 * 100, Eout(r2) / kN]); vals.push(Eout(r2) / kN); }
    var lo = Math.min(0, Math.min.apply(null, vals)), hi = Math.max(0, Math.max.apply(null, vals)), pad = (hi - lo) * 0.12;
    return plot(id, {
      xmin: 0, xmax: rmax * 100, ymin: lo - (lo < 0 ? pad : 0), ymax: hi + (hi > 0 ? pad : 0), xlabel: 'r (cm)', ylabel: 'Eᵣ (kN/C)',
      series: [ser1, ser2],
      marks: [{ x: c.rstar * 100, y: Ein(c.rstar) / kN, label: 'r* = ' + num(c.rstar * 100) + ' cm', dy: c.rho0 > 0 ? -12 : 20 },
              { x: c.r1 * 100, y: c.E1 / kN, label: 'r = ' + num(c.r1 * 100), dx: -8, dy: c.rho0 > 0 ? 22 : -14, anchor: 'end' },
              { x: c.r2 * 100, y: c.E2 / kN, label: 'r = ' + num(c.r2 * 100), dy: c.rho0 > 0 ? -12 : 22 }],
      vlabels: [{ x: Rr * 100, label: 'surface' }],
      aria: 'Graph of the radial electric field versus radius for the charged sphere: rising inside, peaking at two thirds of the radius, then falling as one over r squared.'
    });
  }

  function solCoax(p, c, idp) {
    var id = idp || ('f' + (++uid)), rmax = p.r3cm * 1.1, e = 8.8541878128e-12, kN = 1e3, i, vals = [], segs = [[], [], []];
    for (i = 0; i <= 60; i++) { var r = c.a * i / 60; segs[0].push([r * 100, c.rho * r / (2 * e) / kN]); vals.push(segs[0][i][1]); }
    for (i = 0; i <= 60; i++) { var r2 = c.a + (c.b - c.a) * i / 60; if (i === 0) r2 = c.a; segs[1].push([r2 * 100, c.lamIn / (2 * PI * e * r2) / kN]); vals.push(segs[1][i][1]); }
    var seg3 = [[c.b * 100, 0], [c.c * 100, 0]];
    for (i = 0; i <= 60; i++) { var r3 = c.c + (rmax / 100 - c.c) * i / 60; segs[2].push([r3 * 100, c.lamOut / (2 * PI * e * r3) / kN]); vals.push(segs[2][i][1]); }
    var lo = Math.min(0, Math.min.apply(null, vals)), hi = Math.max(0, Math.max.apply(null, vals)), pad = (hi - lo) * 0.14;
    return plot(id, {
      xmin: 0, xmax: rmax, ymin: lo - (lo < 0 ? pad : 0), ymax: hi + (hi > 0 ? pad : 0), xlabel: 'r (cm)', ylabel: 'Eᵣ (kN/C)',
      regions: [[c.b * 100, c.c * 100]],
      series: [segs[0], segs[1], seg3, segs[2]],
      connectors: [[c.a * 100, segs[0][60][1], segs[1][0][1]], [c.b * 100, segs[1][60][1], 0], [c.c * 100, 0, segs[2][0][1]]],
      marks: [{ x: c.r1 * 100, y: c.E1 / kN, label: 'r₁', dy: c.rho > 0 ? -12 : 22 }, { x: c.r2 * 100, y: c.E2 / kN, label: 'r₂', dy: c.rho > 0 ? -12 : 22 }, { x: c.r3 * 100, y: c.E3 / kN, label: 'r₃', dy: c.lamOut > 0 ? -12 : 22 }],
      vlabels: [{ x: c.a * 100, label: 'a' }, { x: c.b * 100, label: 'b' }, { x: c.c * 100, label: 'c' }],
      aria: 'Graph of the radial electric field versus radius: linear inside the inner cylinder, one over r in the gap, zero inside the metal shell, one over r outside.'
    });
  }

  /* =====================================================================
   * 6. sphere inside a conducting shell
   * ===================================================================== */
  function figShell(p, c, idp) {
    var id = idp || ('f' + (++uid)), W = 760, H = 400, cx = 232, cy = 200;
    var s = 168 / Math.max(p.rDcm, p.ccm * 1.2), pos = c.Q > 0, cls = pos ? 'pos' : 'neg', g = '';
    var a = p.acm * s, b = p.bcm * s, cc = p.ccm * s;
    var rng = Engine.makeRng('shell' + p.acm + p.bcm + p.ccm + p.Q + p.n);
    g += '<defs><radialGradient id="' + id + '-ring" cx="50%" cy="50%" r="50%"><stop offset="' + f1(b / cc * 100 - 0.5) + '%" class="stop-metal-a"/><stop offset="100%" class="stop-metal-c"/></radialGradient></defs>';
    g += '<path fill-rule="evenodd" d="M' + f1(cx - cc) + ' ' + cy + 'a' + f1(cc) + ' ' + f1(cc) + ' 0 1 0 ' + f1(2 * cc) + ' 0a' + f1(cc) + ' ' + f1(cc) + ' 0 1 0 ' + f1(-2 * cc) + ' 0zM' + f1(cx - b) + ' ' + cy + 'a' + f1(b) + ' ' + f1(b) + ' 0 1 0 ' + f1(2 * b) + ' 0a' + f1(b) + ' ' + f1(b) + ' 0 1 0 ' + f1(-2 * b) + ' 0z" fill="url(#' + id + '-ring)" class="fg-shell"/>';
    g += '<circle cx="' + cx + '" cy="' + cy + '" r="' + f1(a) + '" class="fg-core ' + cls + '"/>';
    var nGlyph = Math.round(PI * a * a / 300) + 8;
    for (var k = 0; k < nGlyph; k++) { var rr = a * 0.86 * Math.sqrt(rng.next()), th = 2 * PI * rng.next(); g += pm(cx + rr * Math.cos(th), cy - rr * Math.sin(th), pos, 3.1, 0.8); }
    // radius callouts on the left
    function callout(r, ang, label) {
      var t = ang * PI / 180, cs = Math.cos(t), sn = Math.sin(t), x1 = cx + r * cs, y1 = cy - r * sn, x2 = cx + (cc + 22) * cs, y2 = cy - (cc + 22) * sn;
      return '<line x1="' + cx + '" y1="' + cy + '" x2="' + f1(x1) + '" y2="' + f1(y1) + '" class="fg-dim" marker-end="url(#' + id + '-ah)"/>' +
        '<line x1="' + f1(x1) + '" y1="' + f1(y1) + '" x2="' + f1(x2) + '" y2="' + f1(y2) + '" class="fg-ext"/>' +
        T(x2 + (cs < 0 ? -6 : 6), y2 + 5, label, 'fg-txt sm', cs < 0 ? 'end' : 'start');
    }
    g += callout(a, 105, sym('a', '', ' = ' + p.acm + ' cm'));
    g += callout(b, 145, sym('b', '', ' = ' + p.bcm + ' cm'));
    g += callout(cc, 190, sym('c', '', ' = ' + p.ccm + ' cm'));
    // the four points
    [['A', p.rAcm, -62], ['B', p.rBcm, 38], ['C', p.rCcm, -24], ['D', p.rDcm, 10]].forEach(function (q) {
      var t = q[2] * PI / 180, r = q[1] * s, x = cx + r * Math.cos(t), y = cy - r * Math.sin(t);
      g += '<line x1="' + cx + '" y1="' + cy + '" x2="' + f1(x) + '" y2="' + f1(y) + '" class="fg-ray"/>' + dot(x, y, 4.8);
      g += T(x + 11 * Math.cos(t) + 4, y - 11 * Math.sin(t) + (q[2] < 0 ? 12 : -2), q[0], 'fg-txt bold', 'start');
    });
    g += dot(cx, cy, 3);
    // legend
    var lx = 492, ly = 96;
    g += '<rect x="' + lx + '" y="' + (ly - 13) + '" width="16" height="16" rx="8" class="fg-core ' + cls + '"/>' +
         T(lx + 26, ly, 'Insulating sphere, ' + sym('Q', '', ' = ' + (pos ? '+' : '−') + p.Q + ' nC'), 'fg-txt sm', 'start');
    var shellQ = p.n === 1 ? 'Q' : p.n === -1 ? '−Q' : (p.n < 0 ? '−' : '') + Math.abs(p.n) + 'Q';
    g += '<rect x="' + lx + '" y="' + (ly + 15) + '" width="16" height="16" rx="3" fill="url(#' + id + '-metal)" class="fg-shell"/>' +
         T(lx + 26, ly + 28, 'Conducting shell, net charge ' + shellQ, 'fg-txt sm', 'start');
    var ty = ly + 80;
    g += T(lx, ty, 'Distances from the center', 'fg-txt sm muted', 'start');
    [['A', p.rAcm], ['B', p.rBcm], ['C', p.rCcm], ['D', p.rDcm]].forEach(function (q, i) {
      g += T(lx, ty + 26 + i * 24, sym('r', q[0], ' = ' + num(q[1]) + ' cm'), 'fg-txt', 'start');
    });
    return frame(id, W, H, g, 'A uniformly charged insulating sphere of radius ' + p.acm + ' cm at the center of a conducting shell with inner radius ' + p.bcm + ' cm and outer radius ' + p.ccm + ' cm. Points A, B, C and D are inside the sphere, in the gap, inside the metal, and outside the shell.');
  }

  function solShell(p, c, idp) {
    var id = idp || ('f' + (++uid)), e = 8.8541878128e-12, kN = 1e3, rmax = c.rD * 1.15, segs = [[], [], []], vals = [], i;
    var k = 1 / (4 * PI * e);
    for (i = 0; i <= 60; i++) { var r = c.a * i / 60; segs[0].push([r * 100, k * c.Q * r / Math.pow(c.a, 3) / kN]); }
    for (i = 0; i <= 60; i++) { var r2 = c.a + (c.b - c.a) * i / 60; segs[1].push([r2 * 100, k * c.Q / (r2 * r2) / kN]); }
    for (i = 0; i <= 60; i++) { var r3 = c.c + (rmax - c.c) * i / 60; segs[2].push([r3 * 100, k * c.qOuter / (r3 * r3) / kN]); }
    segs.forEach(function (sg) { sg.forEach(function (pt) { vals.push(pt[1]); }); });
    var lo = Math.min(0, Math.min.apply(null, vals)), hi = Math.max(0, Math.max.apply(null, vals)), pad = (hi - lo) * 0.14;
    var up = function (v) { return v >= 0 ? -12 : 22; };
    return plot(id, {
      xmin: 0, xmax: rmax * 100, ymin: lo - (lo < 0 ? pad : 0), ymax: hi + (hi > 0 ? pad : 0), xlabel: 'r (cm)', ylabel: 'Eᵣ (kN/C)',
      regions: [[c.b * 100, c.c * 100]],
      series: [segs[0], segs[1], [[c.b * 100, 0], [c.c * 100, 0]], segs[2]],
      connectors: [[c.b * 100, segs[1][60][1], 0], [c.c * 100, 0, segs[2][0][1]]],
      marks: [{ x: c.rA * 100, y: c.EA / kN, label: 'A', dy: up(c.EA) }, { x: c.rB * 100, y: c.EB / kN, label: 'B', dy: up(c.EB) },
              { x: c.rC * 100, y: 0, label: 'C', dy: c.Q > 0 ? 22 : -12 }, { x: c.rD * 100, y: c.ED / kN, label: 'D', dy: up(c.ED) || -12 }],
      vlabels: [{ x: c.a * 100, label: 'a' }, { x: c.b * 100, label: 'b' }, { x: c.c * 100, label: 'c' }],
      aria: 'Graph of the radial field versus radius: rising linearly inside the sphere, falling as one over r squared in the gap, zero in the metal, and one over r squared outside.'
    });
  }

  /* =====================================================================
   * 7. charged arc
   * ===================================================================== */
  function figArc(p, c, idp) {
    var id = idp || ('f' + (++uid)), W = 760, H = 400, ox = 300, oy = 200, Rpx = 142, pos = c.Q > 0, cls = pos ? 'pos' : 'neg', g = '';
    var mid = { '+x': 0, '+y': 90, '-x': 180, '-y': 270 }[p.side] * PI / 180, th0 = p.deg * PI / 180;
    function P(r, ang) { return [ox + r * Math.cos(ang), oy - r * Math.sin(ang)]; }
    // axes
    g += '<line x1="' + (ox - 200) + '" y1="' + oy + '" x2="' + (ox + 205) + '" y2="' + oy + '" class="fg-axis faint"/><line x1="' + ox + '" y1="' + (oy + 180) + '" x2="' + ox + '" y2="' + (oy - 182) + '" class="fg-axis faint"/>';
    g += T(ox + 210, oy + 5, sym('x'), 'fg-txt', 'start') + T(ox + 8, oy - 174, sym('y'), 'fg-txt', 'start');
    // arc body: thick band with ± glyphs
    var A0 = mid - th0, A1 = mid + th0, p0 = P(Rpx, A0), p1 = P(Rpx, A1), big = 2 * th0 > PI ? 1 : 0;
    var band = 'M' + f1(p0[0]) + ' ' + f1(p0[1]) + 'A' + Rpx + ' ' + Rpx + ' 0 ' + big + ' 0 ' + f1(p1[0]) + ' ' + f1(p1[1]);
    g += '<path d="' + band + '" class="fg-arcband ' + cls + '"/><path d="' + band + '" class="fg-arcline ' + cls + '"/>';
    var nG = Math.max(5, Math.round(2 * th0 * Rpx / 24));
    for (var i = 0; i < nG; i++) { var q = P(Rpx, A0 + (A1 - A0) * (i + 0.5) / nG); g += pm(q[0], q[1], pos, 3.6, 1); }
    // end rays and the symmetry line
    g += '<line x1="' + ox + '" y1="' + oy + '" x2="' + f1(p0[0]) + '" y2="' + f1(p0[1]) + '" class="fg-ray"/><line x1="' + ox + '" y1="' + oy + '" x2="' + f1(p1[0]) + '" y2="' + f1(p1[1]) + '" class="fg-ray"/>';
    // theta0 angle, between the symmetry axis and one end
    var ar = 44, s0 = P(ar, mid), s1 = P(ar, A1);
    g += '<path d="M' + f1(s0[0]) + ' ' + f1(s0[1]) + 'A' + ar + ' ' + ar + ' 0 0 0 ' + f1(s1[0]) + ' ' + f1(s1[1]) + '" class="fg-dim"/>';
    var lb = P(ar + 18, mid + th0 / 2);
    g += T(lb[0], lb[1] + 5, 'θ<tspan class="sub" dy="4">0</tspan>', 'fg-txt it', 'middle');
    // R: from O to a point a little past the midpoint, so it does not sit on the axis
    var rAng = mid - th0 * 0.55, rp = P(Rpx - 3, rAng), rl = P(Rpx * 0.55, rAng);
    g += '<line x1="' + ox + '" y1="' + oy + '" x2="' + f1(rp[0]) + '" y2="' + f1(rp[1]) + '" class="fg-dim" marker-end="url(#' + id + '-ah)"/>';
    var nx = -Math.sin(rAng), ny = -Math.cos(rAng);       // screen-space normal to the ray
    g += T(rl[0] + nx * 16, rl[1] + ny * 16 + 5, sym('R'), 'fg-txt', 'middle');
    // a piece dq
    var dA = mid + th0 * 0.6, dq0 = P(Rpx, dA - 0.06), dq1 = P(Rpx, dA + 0.06), dl = P(Rpx + 26, dA);
    g += '<path d="M' + f1(dq0[0]) + ' ' + f1(dq0[1]) + 'A' + Rpx + ' ' + Rpx + ' 0 0 0 ' + f1(dq1[0]) + ' ' + f1(dq1[1]) + '" class="fg-arcpiece"/>';
    g += T(dl[0], dl[1] + 5, sym('dq'), 'fg-txt', 'middle');
    g += dot(ox, oy, 4.5) + T(ox - 10, oy + 20, 'O', 'fg-txt bold', 'end');
    // legend
    var lx = 548, ly = 150;
    g += T(lx, ly, sym('R', '', ' = ' + p.Rcm + ' cm'), 'fg-txt', 'start');
    g += T(lx, ly + 28, '2θ<tspan class="sub" dy="4">0</tspan><tspan dy="-4"> = ' + 2 * p.deg + '°</tspan>', 'fg-txt', 'start');
    g += T(lx, ly + 56, (pos ? '+' : '−') + p.Q + ' nC, uniform', 'fg-txt', 'start');
    return frame(id, W, H, g, 'A charged circular arc of radius ' + p.Rcm + ' cm subtending ' + 2 * p.deg + ' degrees, centered on the origin O and symmetric about the ' + p.side + ' axis.');
  }

  /* #####################################################################
   * UNIT 9 figures
   * ##################################################################### */
  function qtxt(x, unit) { return (x < 0 ? '−' : '+') + num(Math.abs(x)) + ' ' + unit; }
  function scatterBall(rng, n) {                     // uniform points in a unit ball, back to front
    var pts = [];
    while (pts.length < n) {
      var x = 2 * rng.next() - 1, y = 2 * rng.next() - 1, z = 2 * rng.next() - 1;
      if (x * x + y * y + z * z <= 1) pts.push({ x: x, y: y, z: z });
    }
    return pts.sort(function (a, b) { return a.z - b.z; });
  }

  /* 9.1 three charges on a right triangle */
  function figAssemble(p, c, idp) {
    var id = idp || ('f' + (++uid)), W = 760, H = 400, x0 = 170, y0 = 300, g = '';
    var s = Math.min(430 / p.acm, 230 / p.bcm), x2 = x0 + p.acm * s, y3 = y0 - p.bcm * s;
    var M = [(x0 + x2) / 2, (y0 + y3) / 2];
    // legs and hypotenuse
    g += '<path d="M' + f1(x0) + ' ' + f1(y3) + 'L' + f1(x0) + ' ' + y0 + 'L' + f1(x2) + ' ' + y0 + 'Z" class="fg-ink" stroke-width="1.6"/>';
    g += '<path d="M' + (x0 + 16) + ' ' + y0 + 'V' + (y0 - 16) + 'H' + x0 + '" class="fg-ink"/>';
    // M and its lines to the corners
    [[x0, y0], [x2, y0], [x0, y3]].forEach(function (q) { g += '<line x1="' + f1(M[0]) + '" y1="' + f1(M[1]) + '" x2="' + f1(q[0]) + '" y2="' + f1(q[1]) + '" class="fg-ray"/>'; });
    var n = [p.bcm / Math.hypot(p.acm, p.bcm), -p.acm / Math.hypot(p.acm, p.bcm)];          // outward normal of the hypotenuse (screen)
    g += dot(M[0], M[1], 5.5) + T(M[0] + n[0] * 22, M[1] + n[1] * 22 + 6, 'M', 'fg-txt lg bold', 'middle');
    // charges
    g += charge(id, x0, y0, p.q1, 15) + T(x0, y0 + 40, sym('q', '1'), 'fg-txt', 'middle');
    g += charge(id, x2, y0, p.q2, 15) + T(x2, y0 + 40, sym('q', '2'), 'fg-txt', 'middle');
    g += charge(id, x0, y3, p.q3, 15) + T(x0, y3 - 24, sym('q', '3'), 'fg-txt', 'middle');
    // dimensions
    var yd = y0 + 62;
    g += dim(id, x0, yd, x2, yd) + '<path d="M' + x0 + ' ' + (y0 + 48) + 'V' + (yd + 6) + 'M' + f1(x2) + ' ' + (y0 + 48) + 'V' + (yd + 6) + '" class="fg-ext"/>';
    g += T((x0 + x2) / 2, yd + 22, sym('a', '', ' = ' + p.acm + ' cm'), 'fg-txt', 'middle');
    var xd = x0 - 46;
    g += dim(id, xd, y3, xd, y0) + '<path d="M' + (x0 - 18) + ' ' + f1(y3) + 'H' + (xd - 6) + 'M' + (x0 - 18) + ' ' + y0 + 'H' + (xd - 6) + '" class="fg-ext"/>';
    g += T(xd - 10, (y3 + y0) / 2 + 6, sym('b', '', ' = ' + p.bcm + ' cm'), 'fg-txt', 'end');
    // legend, in the empty corner beyond the hypotenuse
    var lx = Math.max(x2 - 170, 470), ly = 64;
    g += T(lx, ly, sym('q', '1', ' = ' + qtxt(p.q1, 'µC')), 'fg-txt', 'start') + T(lx, ly + 28, sym('q', '2', ' = ' + qtxt(p.q2, 'µC')), 'fg-txt', 'start') +
         T(lx, ly + 56, sym('q', '3', ' = ' + qtxt(p.q3, 'µC')), 'fg-txt', 'start');
    return frame(id, W, H, g, 'A right triangle with legs ' + p.acm + ' cm and ' + p.bcm + ' cm. Charge q1 is at the right angle, q2 at the end of the ' + p.acm + ' cm leg, q3 at the end of the ' + p.bcm + ' cm leg. Point M is the midpoint of the hypotenuse, with dashed lines to all three corners.');
  }

  /* 9.2 ring of charge and a particle on its axis */
  function figRingAxis(p, c, idp) {
    var id = idp || ('f' + (++uid)), W = 760, H = 360, cx = 250, cy = 170, g = '';
    var s = Math.min(118 / p.Rcm, 420 / p.z0cm), Rpx = p.Rcm * s, rx = Math.max(14, Rpx * 0.22), zpx = p.z0cm * s, pos = c.Q > 0, cls = pos ? 'pos' : 'neg';
    function E(t) { return [cx + rx * Math.cos(t), cy - Rpx * Math.sin(t)]; }
    function arcPath(t0, t1) { var d = '', N = 40; for (var i = 0; i <= N; i++) { var q = E(t0 + (t1 - t0) * i / N); d += (i ? 'L' : 'M') + f1(q[0]) + ' ' + f1(q[1]); } return d; }
    // axis behind the ring
    g += '<line x1="40" y1="' + cy + '" x2="' + f1(cx) + '" y2="' + cy + '" class="fg-axis faint"/>';
    // back half of the ring (left side, t from 90 to 270 deg), faint
    g += '<path d="' + arcPath(PI / 2, 3 * PI / 2) + '" class="fg-arcband ' + cls + '" opacity=".55"/><path d="' + arcPath(PI / 2, 3 * PI / 2) + '" class="fg-arcline ' + cls + '" opacity=".55"/>';
    var N = 18, i, t;
    for (i = 0; i < N; i++) { t = 2 * PI * (i + 0.5) / N; if (Math.cos(t) < 0) { var b = E(t); g += pm(b[0], b[1], pos, 3.4, 0.5); } }
    // axis in front, then the front half of the ring
    g += '<line x1="' + f1(cx) + '" y1="' + cy + '" x2="' + (W - 40) + '" y2="' + cy + '" class="fg-axis" marker-end="url(#' + id + '-ah)"/>' + T(W - 44, cy + 26, sym('z'), 'fg-txt lg', 'end');
    g += '<path d="' + arcPath(-PI / 2, PI / 2) + '" class="fg-arcband ' + cls + '"/><path d="' + arcPath(-PI / 2, PI / 2) + '" class="fg-arcline ' + cls + '"/>';
    for (i = 0; i < N; i++) { t = 2 * PI * (i + 0.5) / N; if (Math.cos(t) >= 0) { var f = E(t); g += pm(f[0], f[1], pos, 3.6, 1); } }
    // center and R
    g += dot(cx, cy, 4) + T(cx + 7, cy + 20, 'O', 'fg-txt bold', 'start');
    var xr = cx - rx - 30;
    g += dim(id, xr, cy, xr, cy - Rpx) + '<path d="M' + (cx - 6) + ' ' + f1(cy - Rpx) + 'H' + (xr - 6) + 'M' + (cx - 8) + ' ' + cy + 'H' + (xr - 6) + '" class="fg-ext"/>';
    g += T(xr - 10, cy - Rpx / 2 + 6, sym('R'), 'fg-txt', 'end');
    // the released particle
    var xp = cx + zpx, partQ = c.att.q > 0 ? 1 : -1;
    g += charge(id, xp, cy, partQ, 10) + T(xp, cy - 22, c.att.name, 'fg-txt sm', 'middle') + T(xp, cy + 30, 'at rest', 'fg-txt sm muted', 'middle');
    // z0 dimension below the ring
    var yd = cy + Rpx + 34;
    g += dim(id, cx, yd, xp, yd) + '<path d="M' + cx + ' ' + (cy + 8) + 'V' + (yd + 6) + 'M' + f1(xp) + ' ' + (cy + 40) + 'V' + (yd + 6) + '" class="fg-ext"/>';
    g += T((cx + xp) / 2, yd + 22, sym('z', '0', ' = ' + p.z0cm + ' cm'), 'fg-txt', 'middle');
    // legend
    var lx = Math.min(W - 220, Math.max(xp + 40, 520)), ly = 60;
    g += T(lx, ly, sym('R', '', ' = ' + p.Rcm + ' cm'), 'fg-txt', 'start') + T(lx, ly + 28, sym('Q', '', ' = ' + qtxt(c.Q * 1e9, 'nC')), 'fg-txt', 'start');
    return frame(id, W, H, g, 'A ring of radius ' + p.Rcm + ' cm with charge ' + (c.Q * 1e9).toFixed(1) + ' nanocoulombs, seen at an angle. The z-axis passes through its center. A ' + c.att.name + ' sits at rest on the axis ' + p.z0cm + ' cm from the center.');
  }

  /* 9.3 rod with lambda = alpha x, point P to its left */
  function figRodV(p, c, idp) {
    var id = idp || ('f' + (++uid)), W = 760, H = 330, y0 = 200;
    var s = Math.min(600 / (p.Lcm + p.dcm), 11), total = (p.Lcm + p.dcm) * s, xP = (W - total) / 2 - 10, xa = xP + p.dcm * s, xb = xa + p.Lcm * s;
    var pos = c.Q > 0, cls = pos ? 'pos' : 'neg', g = '';
    g += '<defs><linearGradient id="' + id + '-rod" x1="0" y1="0" x2="1" y2="0"><stop offset="0" class="rod-' + cls + '" stop-opacity=".08"/><stop offset="1" class="rod-' + cls + '" stop-opacity="1"/></linearGradient></defs>';
    g += '<line x1="20" y1="' + y0 + '" x2="' + (W - 20) + '" y2="' + y0 + '" class="fg-axis" marker-end="url(#' + id + '-ah)"/>' + T(W - 26, y0 + 24, sym('x'), 'fg-txt lg', 'end');
    g += '<rect x="' + f1(xa) + '" y="' + (y0 - 15) + '" width="' + f1(p.Lcm * s) + '" height="30" rx="4" fill="url(#' + id + '-rod)" class="fg-rod ' + cls + '"/>';
    for (var k = 0; k < 44; k++) { var u = (k + 0.5) / 44; g += pm(xa + p.Lcm * s * Math.sqrt(u), y0 + (k % 2 ? -5.5 : 5.5), pos, 3.4, 0.35 + 0.65 * Math.sqrt(u)); }
    // a slice and its distance to P
    var xs = xa + 0.62 * p.Lcm * s;
    g += '<rect x="' + f1(xs - 4) + '" y="' + (y0 - 19) + '" width="8" height="38" rx="2" class="fg-slice"/>';
    g += '<path d="M' + f1(xs) + ' ' + (y0 - 22) + 'L' + f1(xs) + ' ' + (y0 - 50) + '" class="fg-ext"/>' + T(xs, y0 - 58, sym('dq', '', ' = ') + '<tspan class="it">αx dx</tspan>', 'fg-txt', 'middle');
    g += '<path d="M' + f1(xs - 5) + ' ' + (y0 - 24) + 'Q' + f1((xs + xP) / 2) + ' ' + (y0 - 74) + ' ' + f1(xP + 5) + ' ' + (y0 - 12) + '" class="fg-ray" marker-end="url(#' + id + '-ah)"/>';
    g += T((xs + xP) / 2, y0 - 56, sym('r', '', ' = ') + '<tspan class="it">x + d</tspan>', 'fg-txt', 'middle');
    g += dot(xP, y0, 6) + T(xP, y0 - 20, 'P', 'fg-txt lg bold', 'middle');
    g += '<path d="M' + f1(xa) + ' ' + (y0 + 18) + 'V' + (y0 + 34) + '" class="fg-ext"/>' + T(xa, y0 + 50, '<tspan class="it">x</tspan> = 0', 'fg-txt sm', 'middle');
    var yd = y0 + 84;
    g += dim(id, xP, yd, xa, yd) + '<path d="M' + f1(xP) + ' ' + (y0 + 12) + 'V' + (yd + 6) + 'M' + f1(xa) + ' ' + (y0 + 56) + 'V' + (yd + 6) + '" class="fg-ext"/>';
    g += T((xP + xa) / 2, yd + 22, sym('d', '', ' = ' + p.dcm + ' cm'), 'fg-txt', 'middle');
    g += dim(id, xa, yd, xb, yd) + '<path d="M' + f1(xb) + ' ' + (y0 + 20) + 'V' + (yd + 6) + '" class="fg-ext"/>';
    g += T((xa + xb) / 2, yd + 22, sym('L', '', ' = ' + p.Lcm + ' cm'), 'fg-txt', 'middle');
    var ix = W - 230, iy = 28, iw = 170, ih = 78;
    g += '<g transform="translate(' + ix + ' ' + iy + ')">' +
      '<line x1="0" y1="' + ih + '" x2="' + iw + '" y2="' + ih + '" class="fg-axis" marker-end="url(#' + id + '-ah)"/><line x1="0" y1="' + ih + '" x2="0" y2="-6" class="fg-axis" marker-end="url(#' + id + '-ah)"/>' +
      '<path d="M0 ' + ih + 'L' + (iw - 20) + ' 6" class="fg-fn"/><path d="M' + (iw - 20) + ' 6V' + ih + '" class="fg-ext dash"/>' +
      T(iw + 4, ih + 16, sym('x'), 'fg-txt sm', 'end') + T(8, -2, 'λ', 'fg-txt sm it') +
      T(iw - 20, ih + 16, sym('L'), 'fg-txt sm', 'middle') + T(iw - 4, ih - 14, 'λ(x) = αx', 'fg-txt sm', 'end') + '</g>';
    return frame(id, W, H, g, 'A rod of length ' + p.Lcm + ' cm along the x-axis from x = 0, with charge density growing linearly to the right. Point P is on the axis ' + p.dcm + ' cm to the left of the rod.');
  }

  /* 9.4 the potential graph students read */
  function vGraphTicks(c, p) {
    var lo = Math.min.apply(null, c.Vk) - p.u, hi = Math.max.apply(null, c.Vk) + p.u, ys = [];
    for (var v = lo; v <= hi + 1e-9; v += p.u) ys.push(v);
    return { lo: lo, hi: hi, ys: ys, xs: [0, 1, 2, 3, 4].map(function (i) { return i * p.s; }) };
  }
  function figVGraph(p, c, idp) {
    var id = idp || ('f' + (++uid)), t = vGraphTicks(c, p);
    var series = [t.xs.map(function (x, i) { return [x, c.Vk[i]]; })];
    var marks = ['A', 'B', 'C', 'D'].map(function (n, i) {
      var slope = p.m[i];
      return { x: c.xs[n] * 100, y: c.Vs[n], label: n, dx: slope > 0 ? -10 : 10, dy: -12, anchor: slope > 0 ? 'end' : 'start' };
    });
    return plot(id, {
      H: 380, xmin: 0, xmax: 4 * p.s, ymin: t.lo, ymax: t.hi, xticks: t.xs, yticks: t.ys, xlabel: 'x (cm)', ylabel: 'V (V)',
      series: series, marks: marks,
      aria: 'Graph of electric potential versus position: straight segments joining the values ' + c.Vk.join(', ') + ' volts at x = ' + t.xs.join(', ') + ' cm. Points A to D sit at the middle of each segment.'
    });
  }

  /* 9.5 two spheres about to be released */
  function figTwoSpheres(p, c, idp) {
    var id = idp || ('f' + (++uid)), W = 760, H = 300, cy = 140, g = '';
    var r1 = 12 + 16 * Math.cbrt(p.m1 / 20), r2 = 12 + 16 * Math.cbrt(p.m2 / 20), dpx = Math.min(300, Math.max(150, p.dcm * 20));
    var x1 = W / 2 - dpx / 2, x2 = W / 2 + dpx / 2;
    // where they will be later: faint outlines with velocity arrows (lengths not to scale)
    var g1 = Math.max(x1 - 150, 84 + r1), g2 = Math.min(x2 + 150, W - 84 - r2);
    g += '<circle cx="' + f1(g1) + '" cy="' + cy + '" r="' + f1(r1) + '" class="fg-ghost"/><circle cx="' + f1(g2) + '" cy="' + cy + '" r="' + f1(r2) + '" class="fg-ghost"/>';
    g += '<line x1="' + f1(g1 - r1 - 4) + '" y1="' + cy + '" x2="' + f1(g1 - r1 - 54) + '" y2="' + cy + '" class="fg-vec" marker-end="url(#' + id + '-ah)"/>' + T(g1 - r1 - 30, cy - 12, sym('v', '1'), 'fg-txt', 'middle');
    g += '<line x1="' + f1(g2 + r2 + 4) + '" y1="' + cy + '" x2="' + f1(g2 + r2 + 54) + '" y2="' + cy + '" class="fg-vec" marker-end="url(#' + id + '-ah)"/>' + T(g2 + r2 + 30, cy - 12, sym('v', '2'), 'fg-txt', 'middle');
    g += T(g1, cy + r1 + 24, 'later', 'fg-txt sm muted', 'middle') + T(g2, cy + r2 + 24, 'later', 'fg-txt sm muted', 'middle');
    g += '<line x1="' + f1(x1) + '" y1="' + cy + '" x2="' + f1(x2) + '" y2="' + cy + '" class="fg-ray"/>';
    g += charge(id, x1, cy, p.q1, r1) + charge(id, x2, cy, p.q2, r2);
    g += T(x1, cy - r1 - 34, sym('m', '1', ' = ' + p.m1 + ' g'), 'fg-txt', 'middle') + T(x1, cy - r1 - 12, sym('q', '1', ' = ' + qtxt(p.q1, 'µC')), 'fg-txt', 'middle');
    g += T(x2, cy - r2 - 34, sym('m', '2', ' = ' + p.m2 + ' g'), 'fg-txt', 'middle') + T(x2, cy - r2 - 12, sym('q', '2', ' = ' + qtxt(p.q2, 'µC')), 'fg-txt', 'middle');
    var yd = cy + Math.max(r1, r2) + 54;
    g += dim(id, x1, yd, x2, yd) + '<path d="M' + f1(x1) + ' ' + f1(cy + r1 + 4) + 'V' + (yd + 6) + 'M' + f1(x2) + ' ' + f1(cy + r2 + 4) + 'V' + (yd + 6) + '" class="fg-ext"/>';
    g += T(W / 2, yd + 22, sym('d', '', ' = ' + p.dcm + ' cm'), 'fg-txt', 'middle');
    return frame(id, W, H, g, 'Two charged spheres, ' + p.m1 + ' g and ' + p.m2 + ' g, held ' + p.dcm + ' cm apart. Faint outlines show them later, moving apart.');
  }

  /* 9.6 a proton heading for a charged sphere with a tunnel */
  function figSphereProbe(p, c, idp) {
    var id = idp || ('f' + (++uid)), W = 760, H = 340, cx = 500, cy = 170, Rpx = 112, g = '';
    var rng = Engine.makeRng('probe' + p.Rcm + '|' + p.Q);
    g += '<defs><radialGradient id="' + id + '-body" cx="40%" cy="35%" r="70%"><stop offset="0" class="rod-pos" stop-opacity=".34"/><stop offset="1" class="rod-pos" stop-opacity=".12"/></radialGradient></defs>';
    g += '<line x1="30" y1="' + cy + '" x2="' + (W - 30) + '" y2="' + cy + '" class="fg-axis faint"/>';
    g += '<circle cx="' + cx + '" cy="' + cy + '" r="' + Rpx + '" fill="url(#' + id + '-body)" class="fg-sphere pos"/>';
    scatterBall(rng, 150).forEach(function (q) {
      if (Math.abs(q.y * Rpx) < 9) return;                                 // keep the tunnel clear
      g += pm(cx + q.x * Rpx, cy - q.y * Rpx, true, 3.1, 0.3 + 0.6 * (q.z + 1) / 2);
    });
    g += '<rect x="' + (cx - Rpx) + '" y="' + (cy - 5) + '" width="' + 2 * Rpx + '" height="10" class="fg-tunnel"/>';
    g += dot(cx, cy, 3);
    var a = -40 * PI / 180;
    g += '<line x1="' + cx + '" y1="' + cy + '" x2="' + f1(cx + (Rpx - 3) * Math.cos(a)) + '" y2="' + f1(cy - (Rpx - 3) * Math.sin(a)) + '" class="fg-dim" marker-end="url(#' + id + '-ah)"/>';
    g += T(cx + Rpx * 0.55 * Math.cos(a) + 12, cy - Rpx * 0.55 * Math.sin(a) + 4, sym('R'), 'fg-txt', 'start');
    g += T(cx, cy - Rpx - 16, sym('Q', '', ' = +' + p.Q + ' nC, uniform'), 'fg-txt', 'middle');
    g += T(cx + Rpx + 16, cy + Rpx - 10, sym('R', '', ' = ' + p.Rcm + ' cm'), 'fg-txt', 'start');
    // the proton, far away (not to scale)
    var xp = 96;
    g += charge(id, xp, cy, 1, 10) + T(xp, cy + 32, 'proton', 'fg-txt sm', 'middle');
    g += '<line x1="' + (xp + 14) + '" y1="' + (cy - 26) + '" x2="' + (xp + 84) + '" y2="' + (cy - 26) + '" class="fg-vec" marker-end="url(#' + id + '-ah)"/>' + T(xp + 50, cy - 38, sym('v', '0', ' = ' + p.v0 + ' km/s'), 'fg-txt', 'middle');
    g += '<path d="M' + (xp + 150) + ' ' + (cy - 12) + 'l10 24M' + (xp + 160) + ' ' + (cy - 12) + 'l10 24" class="fg-ink"/>';
    g += T(xp + 160, cy + 44, 'very far away', 'fg-txt sm muted', 'middle');
    return frame(id, W, H, g, 'A uniformly charged sphere of radius ' + p.Rcm + ' cm with a narrow tunnel along a diameter. A proton far to the left moves straight toward its center at ' + p.v0 + ' km/s.');
  }

  /* ---------- unit 9 worked-solution graphs ---------- */
  function solRingAxis(p, c, idp) {
    var id = idp || ('f' + (++uid)), zmax = Math.max(1.35 * p.z0cm, 2.5 * p.Rcm), ser = [];
    for (var i = 0; i <= 160; i++) { var z = -zmax + 2 * zmax * i / 160; ser.push([z, c.V(z / 100)]); }
    var lo = Math.min(0, c.V0), hi = Math.max(0, c.V0), pad = (hi - lo) * 0.14;
    return plot(id, {
      xmin: -zmax, xmax: zmax, ymin: lo - (lo < 0 ? pad : 0), ymax: hi + (hi > 0 ? pad : 0), xlabel: 'z (cm)', ylabel: 'V (V)',
      series: [ser],
      marks: [{ x: 0, y: c.V0, label: 'center', dy: c.Q > 0 ? -12 : 22 }, { x: p.z0cm, y: c.Vz0, label: 'released at z₀', dx: -10, anchor: 'end', dy: c.Q > 0 ? 22 : -12 }],
      aria: 'Graph of the potential on the ring’s axis versus z: largest in size at the center and falling off on both sides.'
    });
  }
  function solVGraph(p, c, idp) {
    var id = idp || ('f' + (++uid)), t = vGraphTicks(c, p), segs = [], conn = [], vals = [0];
    for (var i = 0; i < 4; i++) { segs.push([[t.xs[i], c.Es[['A', 'B', 'C', 'D'][i]]], [t.xs[i + 1], c.Es[['A', 'B', 'C', 'D'][i]]]]); vals.push(c.Es[['A', 'B', 'C', 'D'][i]]); }
    for (i = 1; i < 4; i++) conn.push([t.xs[i], segs[i - 1][0][1], segs[i][0][1]]);
    var lo = Math.min.apply(null, vals), hi = Math.max.apply(null, vals), pad = Math.max(hi - lo, 1) * 0.16;
    return plot(id, {
      xmin: 0, xmax: 4 * p.s, ymin: lo - pad, ymax: hi + pad, xticks: t.xs, xlabel: 'x (cm)', ylabel: 'Eₓ (V/m)',
      series: segs, connectors: conn,
      marks: ['A', 'B', 'C', 'D'].map(function (n) { return { x: c.xs[n] * 100, y: c.Es[n], label: n, dy: c.Es[n] >= 0 ? -12 : 22 }; }),
      aria: 'Graph of the x-component of the field versus position: a constant value in each region, equal to minus the slope of V there.'
    });
  }
  function solSphereProbe(p, c, idp) {
    var id = idp || ('f' + (++uid)), rmax = Math.max(1.35 * c.rmin, 3 * c.R) * 100, ser = [];
    for (var i = 0; i <= 200; i++) { var r = rmax * i / 200; ser.push([r, c.V(Math.max(r, 1e-6) / 100) / 1e3]); }
    var top = c.Vc / 1e3;
    return plot(id, {
      xmin: 0, xmax: rmax, ymin: 0, ymax: top * 1.14, xlabel: 'r (cm)', ylabel: 'V (kV)',
      series: [ser], hlines: [{ y: c.K0 / QE_ / 1e3, label: 'proton’s starting kinetic energy ÷ e', left: true }],
      marks: [{ x: c.rmin * 100, y: c.K0 / QE_ / 1e3, label: 'turns around', dy: -12 }, { x: 0, y: top, label: 'center: 3kQ/2R', dx: 12, dy: -8 },
              { x: c.R * 100, y: c.VR / 1e3, label: 'surface: kQ/R', dy: -12 }],
      vlabels: [{ x: c.R * 100, label: 'R' }],
      aria: 'Graph of the potential versus distance from the center: a downward parabola inside the sphere, then kQ over r outside. A horizontal line at the proton’s energy meets the curve where it turns around.'
    });
  }
  var QE_ = Engine.CONST.E;

  /* #####################################################################
   * UNIT 10 figures
   * ##################################################################### */
  function ring(cx, cy, r, inner, fill, cls) {          // annulus between inner and r
    function circ(R) { return 'M' + f1(cx - R) + ' ' + f1(cy) + 'a' + f1(R) + ' ' + f1(R) + ' 0 1 0 ' + f1(2 * R) + ' 0a' + f1(R) + ' ' + f1(R) + ' 0 1 0 ' + f1(-2 * R) + ' 0z'; }
    return '<path fill-rule="evenodd" d="' + circ(r) + circ(inner) + '"' + (fill ? ' fill="' + fill + '"' : '') + ' class="' + cls + '"/>';
  }
  function radial(id, cx, cy, r, ang, reach, label) {   // a radius arrow with a label beyond the drawing
    var t = ang * PI / 180, cs = Math.cos(t), sn = Math.sin(t), x1 = cx + r * cs, y1 = cy - r * sn, x2 = cx + reach * cs, y2 = cy - reach * sn;
    return '<line x1="' + f1(cx) + '" y1="' + f1(cy) + '" x2="' + f1(x1) + '" y2="' + f1(y1) + '" class="fg-dim" marker-end="url(#' + id + '-ah)"/>' +
      '<line x1="' + f1(x1) + '" y1="' + f1(y1) + '" x2="' + f1(x2) + '" y2="' + f1(y2) + '" class="fg-ext"/>' +
      T(x2 + (cs < 0 ? -6 : 6), y2 + 5, label, 'fg-txt sm', cs < 0 ? 'end' : 'start');
  }
  function battery(x, ytop, ybot, label) {             // vertical battery between two wires, long plate = +
    var ym = (ytop + ybot) / 2;
    return '<path d="M' + f1(x) + ' ' + f1(ytop) + 'V' + f1(ym - 7) + 'M' + f1(x) + ' ' + f1(ym + 7) + 'V' + f1(ybot) + '" class="fg-wire"/>' +
      '<path d="M' + f1(x - 18) + ' ' + f1(ym - 7) + 'H' + f1(x + 18) + '" class="fg-wire"/><path d="M' + f1(x - 9) + ' ' + f1(ym + 7) + 'H' + f1(x + 9) + '" class="fg-wire thick"/>' +
      T(x + 26, ym - 8, '+', 'fg-txt sm', 'start') + T(x + 26, ym + 18, '−', 'fg-txt sm', 'start') + T(x + 40, ym + 6, label, 'fg-txt', 'start');
  }
  function plates(id, x0, x1, ytop, ybot) {             // two horizontal plates, + on top
    var g = '<rect x="' + f1(x0) + '" y="' + f1(ytop - 10) + '" width="' + f1(x1 - x0) + '" height="10" rx="2" fill="url(#' + id + '-metal)" class="fg-plate"/>' +
            '<rect x="' + f1(x0) + '" y="' + f1(ybot) + '" width="' + f1(x1 - x0) + '" height="10" rx="2" fill="url(#' + id + '-metal)" class="fg-plate"/>';
    for (var x = x0 + 16; x < x1 - 8; x += 28) g += pm(x, ytop - 17, true, 3.6, 1) + pm(x, ybot + 18, false, 3.6, 1);
    return g;
  }

  /* 10.1 two spheres joined by a long wire */
  function figTwoSpheresWire(p, c, idp) {
    var id = idp || ('f' + (++uid)), W = 760, H = 340, cy = 172, g = '';
    var s = 78 / Math.max(p.R1, p.R2), r1 = Math.max(14, p.R1 * s), r2 = Math.max(14, p.R2 * s), x1 = 180, x2 = 580;
    // the wire, with a break to show it is long
    g += '<path d="M' + x1 + ' ' + f1(cy - r1) + 'V70H' + (W / 2 - 18) + 'M' + (W / 2 + 18) + ' 70H' + x2 + 'V' + f1(cy - r2) + '" class="fg-wire"/>';
    g += '<path d="M' + (W / 2 - 22) + ' 82l10 -24M' + (W / 2 + 12) + ' 82l10 -24" class="fg-ink"/>' + T(W / 2, 50, 'long thin wire', 'fg-txt sm muted', 'middle');
    [[x1, r1, p.Q1, p.R1, '1'], [x2, r2, p.Q2, p.R2, '2']].forEach(function (S) {
      var x = S[0], r = S[1], q = S[2], n = Math.min(22, Math.round(Math.abs(q) / 1.5) + 4);
      g += '<circle cx="' + x + '" cy="' + cy + '" r="' + f1(r) + '" fill="url(#' + id + '-metal)" class="fg-plate"/>';
      for (var k = 0; k < n; k++) { var t = 2 * PI * (k + 0.5) / n; g += pm(x + (r + 9) * Math.cos(t), cy - (r + 9) * Math.sin(t), q > 0, 3.2, 1); }
      g += T(x, cy + Math.max(r1, r2) + 44, sym('R', S[4], ' = ' + S[3] + ' cm'), 'fg-txt', 'middle') +
           T(x, cy + Math.max(r1, r2) + 70, sym('Q', S[4], ' = ' + qtxt(q, 'nC') + ' at first'), 'fg-txt sm', 'middle');
    });
    g += T(W / 2, cy + 6, 'far apart (not to scale)', 'fg-txt sm muted', 'middle');
    return frame(id, W, H, g, 'Two conducting spheres, radii ' + p.R1 + ' cm and ' + p.R2 + ' cm, far apart and joined by a long thin wire. Sphere 1 starts with ' + p.Q1 + ' nC and sphere 2 with ' + p.Q2 + ' nC.');
  }

  /* 10.2 metal sphere in a thick metal shell */
  function figSphereShell(p, c, idp) {
    var id = idp || ('f' + (++uid)), W = 760, H = 400, cx = 240, cy = 200, g = '';
    var s = 165 / p.ccm, a = p.acm * s, b = p.bcm * s, cc = p.ccm * s;
    g += ring(cx, cy, cc, b, 'url(#' + id + '-metal)', 'fg-plate');
    g += '<circle cx="' + cx + '" cy="' + cy + '" r="' + f1(a) + '" fill="url(#' + id + '-metal)" class="fg-plate"/>';
    var n = Math.min(16, Math.abs(p.q) + 4);
    for (var k = 0; k < n; k++) { var t = 2 * PI * (k + 0.5) / n; g += pm(cx + (a - 7) * Math.cos(t), cy - (a - 7) * Math.sin(t), p.q > 0, 3, 1); }
    g += dot(cx, cy, 3);
    g += radial(id, cx, cy, a, 300, cc + 26, sym('a'));
    g += radial(id, cx, cy, b, 150, cc + 26, sym('b'));
    g += radial(id, cx, cy, cc, 205, cc + 26, sym('c'));
    var lx = 500, ly = 110;
    g += T(lx, ly, sym('a', '', ' = ' + p.acm + ' cm'), 'fg-txt', 'start') + T(lx, ly + 28, sym('b', '', ' = ' + p.bcm + ' cm'), 'fg-txt', 'start') +
         T(lx, ly + 56, sym('c', '', ' = ' + p.ccm + ' cm'), 'fg-txt', 'start');
    g += T(lx, ly + 100, 'sphere: ' + sym('q', '', ' = ' + qtxt(p.q, 'nC')), 'fg-txt', 'start') + T(lx, ly + 128, 'shell: ' + sym('Q', 's', ' = ' + qtxt(p.Qs, 'nC')), 'fg-txt', 'start');
    g += T(lx, ly + 170, 'Both are metal.', 'fg-txt sm muted', 'start');
    return frame(id, W, H, g, 'A metal sphere of radius ' + p.acm + ' cm at the center of a thick metal shell with inner radius ' + p.bcm + ' cm and outer radius ' + p.ccm + ' cm.');
  }

  /* 10.3 slab entering an isolated capacitor */
  function figSlab(p, c, idp) {
    var id = idp || ('f' + (++uid)), W = 760, H = 340, x0 = 150, x1 = 560, ytop = 90, dpx = 170, ybot = ytop + dpx, g = '';
    var tpx = dpx * p.tmm / p.dmm, sx = x0 + 70;
    g += plates(id, x0, x1, ytop, ybot);
    g += '<rect x="' + sx + '" y="' + f1(ybot - tpx) + '" width="' + (x1 - x0) + '" height="' + f1(tpx) + '" class="fg-diel"/>';
    g += T(sx + 120, ybot - tpx / 2 + 6, 'κ = ' + p.kappa, 'fg-txt', 'middle');
    g += '<line x1="' + (x1 + 90) + '" y1="' + f1(ybot - tpx / 2) + '" x2="' + (x1 + 40) + '" y2="' + f1(ybot - tpx / 2) + '" class="fg-vec" marker-end="url(#' + id + '-ah)"/>' +
         T(x1 + 112, ybot - tpx / 2 - 14, 'slides in', 'fg-txt sm muted', 'middle');
    // dimensions: d on the left, t on the right edge of the slab's leading face
    var xd = x0 - 34;
    g += dim(id, xd, ytop, xd, ybot) + '<path d="M' + (x0 - 4) + ' ' + ytop + 'H' + (xd - 6) + 'M' + (x0 - 4) + ' ' + ybot + 'H' + (xd - 6) + '" class="fg-ext"/>' + T(xd - 10, (ytop + ybot) / 2 + 6, sym('d'), 'fg-txt', 'end');
    var xt = sx - 22;
    g += dim(id, xt, ybot - tpx, xt, ybot) + '<path d="M' + (sx - 2) + ' ' + f1(ybot - tpx) + 'H' + (xt - 6) + '" class="fg-ext"/>' + T(xt - 8, ybot - tpx / 2 + 6, sym('t'), 'fg-txt', 'end');
    g += T(W / 2 - 40, H - 22, sym('A', '', ' = ' + p.A + ' cm²') + '&#160;&#160;&#160;&#160;' + sym('d', '', ' = ' + p.dmm + ' mm') + '&#160;&#160;&#160;&#160;' + sym('t', '', ' = ' + p.tmm + ' mm') + '&#160;&#160;&#160;&#160;' + 'battery disconnected', 'fg-txt sm', 'middle');
    return frame(id, W, H, g, 'A charged parallel-plate capacitor, disconnected from its battery, with a dielectric slab of thickness ' + p.tmm + ' mm sliding in against the lower plate. The gap is ' + p.dmm + ' mm.');
  }

  /* 10.4 coaxial cable cross-section */
  function figCoax10(p, c, idp) {
    var id = idp || ('f' + (++uid)), W = 760, H = 400, cx = 240, cy = 200, g = '';
    var s = 160 / p.bmm, a = Math.max(7, p.amm * s), cc = p.cmm * s, b = p.bmm * s;
    g += '<circle cx="' + cx + '" cy="' + cy + '" r="' + f1(b) + '" class="fg-airgap"/>';
    g += ring(cx, cy, cc, a, null, 'fg-diel');
    g += ring(cx, cy, b + 7, b, 'url(#' + id + '-metal)', 'fg-plate');
    g += '<circle cx="' + cx + '" cy="' + cy + '" r="' + f1(a) + '" fill="url(#' + id + '-metal)" class="fg-plate"/>';
    g += radial(id, cx, cy, a, 35, b + 34, sym('a'));
    g += radial(id, cx, cy, cc, 145, b + 34, sym('c'));
    g += radial(id, cx, cy, b, 250, b + 34, sym('b'));
    g += T(cx + (a + cc) / 2 * Math.cos(-0.5), cy - (a + cc) / 2 * Math.sin(-0.5) + 5, 'κ', 'fg-txt it', 'middle');
    g += T(cx + (cc + b) / 2 * Math.cos(-0.9), cy - (cc + b) / 2 * Math.sin(-0.9) + 5, 'air', 'fg-txt sm muted', 'middle');
    var lx = 500, ly = 100;
    g += T(lx, ly, 'Cross-section', 'fg-txt sm muted', 'start');
    g += T(lx, ly + 30, sym('a', '', ' = ' + p.amm + ' mm'), 'fg-txt', 'start') + T(lx, ly + 58, sym('c', '', ' = ' + p.cmm + ' mm'), 'fg-txt', 'start') +
         T(lx, ly + 86, sym('b', '', ' = ' + p.bmm + ' mm'), 'fg-txt', 'start') + T(lx, ly + 126, 'κ = ' + p.kappa + ' for a < r < c', 'fg-txt', 'start') +
         T(lx, ly + 154, sym('L', '', ' = ' + p.L + ' m'), 'fg-txt', 'start') + T(lx, ly + 182, sym('V', '0', ' = ' + p.V0 + ' V'), 'fg-txt', 'start');
    return frame(id, W, H, g, 'Cross-section of a coaxial cable: inner conductor of radius ' + p.amm + ' mm, a dielectric layer out to ' + p.cmm + ' mm, then air out to the outer conductor at ' + p.bmm + ' mm.');
  }

  /* 10.5 slab sliding in, battery connected */
  function figBatterySlab(p, c, idp) {
    var id = idp || ('f' + (++uid)), W = 760, H = 330, x0 = 170, x1 = 520, ytop = 90, ybot = 250, xb = 610, g = '';
    var xs = x0 + (x1 - x0) * p.f;
    g += '<path d="M' + x1 + ' ' + (ytop - 5) + 'H' + xb + 'V' + ytop + 'M' + xb + ' ' + ybot + 'V' + (ybot + 5) + 'H' + x1 + '" class="fg-wire"/>';
    g += battery(xb, ytop, ybot, sym('V', '0', ' = ' + p.V0 + ' V'));
    g += plates(id, x0, x1, ytop, ybot);
    g += '<rect x="' + (x0 - 70) + '" y="' + ytop + '" width="' + f1(xs - x0 + 70) + '" height="' + (ybot - ytop) + '" class="fg-diel"/>';
    g += T((x0 + xs) / 2, (ytop + ybot) / 2 + 6, 'κ = ' + p.kappa, 'fg-txt', 'middle');
    var ym = (ytop + ybot) / 2;
    g += '<line x1="' + (x0 - 150) + '" y1="' + ym + '" x2="' + (x0 - 78) + '" y2="' + ym + '" class="fg-vec" marker-end="url(#' + id + '-ah)"/>' + T(x0 - 114, ym - 14, 'slides in', 'fg-txt sm muted', 'middle');
    g += dim(id, x0, ybot + 40, xs, ybot + 40) + '<path d="M' + f1(xs) + ' ' + (ybot + 14) + 'V' + (ybot + 46) + '" class="fg-ext"/>' + T((x0 + xs) / 2, ybot + 62, 'covers ' + Math.round(p.f * 100) + '% of the area', 'fg-txt sm', 'middle');
    g += T((xs + x1) / 2, (ytop + ybot) / 2 + 6, 'air', 'fg-txt sm muted', 'middle');
    g += T((x0 + x1) / 2, 34, sym('A', '', ' = ' + p.A + ' cm²') + '&#160;&#160;&#160;&#160;' + sym('d', '', ' = ' + p.dmm + ' mm'), 'fg-txt sm', 'middle');
    return frame(id, W, H, g, 'A parallel-plate capacitor connected to a ' + p.V0 + ' V battery, with a dielectric slab as thick as the gap slid in to cover ' + Math.round(p.f * 100) + ' percent of the plate area.');
  }

  /* 10.6 graded dielectric */
  function figGraded(p, c, idp) {
    var id = idp || ('f' + (++uid)), W = 760, H = 360, x0 = 200, x1 = 480, ytop = 60, ybot = 270, g = '';
    var op = function (k) { return (0.1 + 0.085 * k).toFixed(2); };
    g += '<defs><linearGradient id="' + id + '-kap" x1="0" y1="0" x2="1" y2="0"><stop offset="0" class="stop-diel" stop-opacity="' + op(p.k1) + '"/><stop offset="1" class="stop-diel" stop-opacity="' + op(p.k2) + '"/></linearGradient></defs>';
    g += '<rect x="' + x0 + '" y="' + ytop + '" width="' + (x1 - x0) + '" height="' + (ybot - ytop) + '" fill="url(#' + id + '-kap)"/>';
    g += '<rect x="' + (x0 - 12) + '" y="' + (ytop - 10) + '" width="12" height="' + (ybot - ytop + 20) + '" rx="2" fill="url(#' + id + '-metalx)" class="fg-plate"/>';
    g += '<rect x="' + x1 + '" y="' + (ytop - 10) + '" width="12" height="' + (ybot - ytop + 20) + '" rx="2" fill="url(#' + id + '-metalx)" class="fg-plate"/>';
    g += T(x0 - 6, ytop - 22, 'plate 1', 'fg-txt sm', 'middle') + T(x1 + 6, ytop - 22, 'plate 2', 'fg-txt sm', 'middle');
    g += T(x0, ybot + 30, 'κ₁ = ' + p.k1, 'fg-txt', 'middle') + T(x1, ybot + 30, 'κ₂ = ' + p.k2, 'fg-txt', 'middle');
    var ya = ybot + 52;
    g += '<line x1="' + x0 + '" y1="' + ya + '" x2="' + (x1 + 40) + '" y2="' + ya + '" class="fg-axis" marker-end="url(#' + id + '-ah)"/>' + T(x1 + 46, ya + 6, sym('x'), 'fg-txt', 'start');
    g += '<path d="M' + x0 + ' ' + (ya - 6) + 'v12M' + x1 + ' ' + (ya - 6) + 'v12" class="fg-ink"/>' + T(x0, ya + 24, '0', 'fg-txt sm', 'middle') + T(x1, ya + 24, sym('d', '', ' = ' + p.dmm + ' mm'), 'fg-txt sm', 'middle');
    // inset: kappa(x)
    var ix = 560, iy = 90, iw = 150, ih = 110, km = Math.max(p.k1, p.k2) * 1.1, Y = function (k) { return ih - ih * k / km; };
    g += '<g transform="translate(' + ix + ' ' + iy + ')"><line x1="0" y1="' + ih + '" x2="' + (iw + 12) + '" y2="' + ih + '" class="fg-axis" marker-end="url(#' + id + '-ah)"/>' +
         '<line x1="0" y1="' + ih + '" x2="0" y2="-10" class="fg-axis" marker-end="url(#' + id + '-ah)"/>' +
         '<path d="M0 ' + f1(Y(p.k1)) + 'L' + iw + ' ' + f1(Y(p.k2)) + '" class="fg-fn"/>' +
         T(-6, Y(p.k1) + 5, 'κ₁', 'fg-txt sm', 'end') + T(iw + 6, Y(p.k2) - 6, 'κ₂', 'fg-txt sm', 'start') + T(8, -4, 'κ(x)', 'fg-txt sm', 'start') +
         T(iw, ih + 18, sym('d'), 'fg-txt sm', 'middle') + '</g>';
    g += T(ix, iy + ih + 60, sym('A', '', ' = ' + p.A + ' cm²'), 'fg-txt sm', 'start') + T(ix, iy + ih + 84, sym('V', '0', ' = ' + p.V0 + ' V'), 'fg-txt sm', 'start');
    return frame(id, W, H, g, 'A parallel-plate capacitor whose dielectric constant rises or falls linearly from ' + p.k1 + ' at plate 1 to ' + p.k2 + ' at plate 2; darker shading means larger kappa.');
  }

  /* ---------- unit 10 worked-solution graphs ---------- */
  function solSphereShell(p, c, idp) {
    var id = idp || ('f' + (++uid)), rmax = 1.8 * c.c, ser = [], vals = [0];
    for (var i = 0; i <= 240; i++) { var r = rmax * i / 240; ser.push([r * 100, c.V(Math.max(r, 1e-9))]); vals.push(c.V(Math.max(r, 1e-9))); }
    var lo = Math.min.apply(null, vals), hi = Math.max.apply(null, vals), pad = (hi - lo) * 0.14;
    return plot(id, {
      xmin: 0, xmax: rmax * 100, ymin: lo - (lo < 0 ? pad : 0), ymax: hi + (hi > 0 ? pad : 0), xlabel: 'r (cm)', ylabel: 'V (V)',
      regions: [[0, c.a * 100], [c.b * 100, c.c * 100]], series: [ser],
      vlabels: [{ x: c.a * 100, label: 'a' }, { x: c.b * 100, label: 'b' }, { x: c.c * 100, label: 'c' }],
      aria: 'Graph of potential versus radius: constant inside the sphere, changing between a and b, constant in the metal of the shell, then falling as one over r outside.'
    });
  }
  function solCoax10(p, c, idp) {
    var id = idp || ('f' + (++uid)), s1 = [], s2 = [], i;
    for (i = 0; i <= 80; i++) { var r = c.a + (c.c - c.a) * i / 80; s1.push([r * 1000, c.E(r) / 1e3]); }
    for (i = 0; i <= 80; i++) { var r2 = c.c + (c.b - c.c) * i / 80; s2.push([r2 * 1000, c.lam / (2 * PI * 8.8541878128e-12 * r2) / 1e3]); }
    var hi = Math.max(c.Ea, c.Ec) / 1e3;
    return plot(id, {
      xmin: 0, xmax: c.b * 1000 * 1.05, ymin: 0, ymax: hi * 1.18, xlabel: 'r (mm)', ylabel: 'E (kV/m)',
      regions: [[c.a * 1000, c.c * 1000]], series: [s1, s2], connectors: [[c.c * 1000, c.EcIn / 1e3, c.Ec / 1e3]],
      marks: [{ x: c.a * 1000, y: c.Ea / 1e3, label: 'r = a', dy: -12 }, { x: c.c * 1000, y: c.Ec / 1e3, label: 'just outside the dielectric', dy: -12 }],
      vlabels: [{ x: c.a * 1000, label: 'a' }, { x: c.c * 1000, label: 'c' }, { x: c.b * 1000, label: 'b' }],
      aria: 'Graph of field strength versus radius in the cable: falling as one over r in the shaded dielectric, jumping up by a factor of kappa at its outer edge, then falling as one over r in the air.'
    });
  }
  function solGraded(p, c, idp) {
    var id = idp || ('f' + (++uid)), ser = [];
    for (var i = 0; i <= 120; i++) { var x = c.d * i / 120; ser.push([x * 1000, c.sig / (8.8541878128e-12 * c.kap(x)) / 1e3]); }
    var hi = Math.max(c.E1, c.E2) / 1e3;
    return plot(id, {
      xmin: 0, xmax: c.d * 1000, ymin: 0, ymax: hi * 1.18, xlabel: 'x (mm), from plate 1', ylabel: 'E (kV/m)', series: [ser],
      hlines: [{ y: p.V0 / c.d / 1e3, label: 'average field V₀/d', left: p.k1 > p.k2 }],
      marks: [{ x: 0, y: c.E1 / 1e3, label: 'plate 1', dx: 10, dy: -8 }, { x: c.d * 1000, y: c.E2 / 1e3, label: 'plate 2', dx: -10, dy: -8, anchor: 'end' }],
      aria: 'Graph of the field across the gap: largest next to the plate with the smaller dielectric constant.'
    });
  }

  /* #####################################################################
   * UNIT 11 figures: circuit schematics
   * ##################################################################### */
  function wire(pts) { return '<path d="M' + pts.map(function (q) { return f1(q[0]) + ' ' + f1(q[1]); }).join('L') + '" class="fg-wire"/>'; }
  function zig(n, len, amp) { var d = '', k; for (k = 1; k <= n; k++) d += 'L' + f1(len * (k - 0.5) / n) + ' ' + f1(k % 2 ? -amp : amp); return d + 'L' + f1(len) + ' 0'; }
  /** horizontal resistor from x1 to x2 at y, zigzag 54 px long in the middle */
  function resH(x1, x2, y, label, below) {
    var m = (x1 + x2) / 2, z = 54, s = m - z / 2;
    return '<path d="M' + f1(x1) + ' ' + f1(y) + 'H' + f1(s) + '" class="fg-wire"/><path d="M' + f1(s) + ' ' + f1(y) + zig(6, z, 9).replace(/L([-\d.]+) ([-\d.]+)/g, function (_, a, b) { return 'L' + f1(s + +a) + ' ' + f1(y + +b); }) + '" class="fg-res"/>' +
      '<path d="M' + f1(s + z) + ' ' + f1(y) + 'H' + f1(x2) + '" class="fg-wire"/>' + (label ? T(m, y + (below ? 30 : -18), label, 'fg-txt sm', 'middle') : '');
  }
  /** vertical resistor from y1 to y2 at x */
  function resV(x, y1, y2, label, left) {
    var m = (y1 + y2) / 2, z = 54, s = m - z / 2;
    return '<path d="M' + f1(x) + ' ' + f1(y1) + 'V' + f1(s) + '" class="fg-wire"/><path d="M' + f1(x) + ' ' + f1(s) + zig(6, z, 9).replace(/L([-\d.]+) ([-\d.]+)/g, function (_, a, b) { return 'L' + f1(x + +b) + ' ' + f1(s + +a); }) + '" class="fg-res"/>' +
      '<path d="M' + f1(x) + ' ' + f1(s + z) + 'V' + f1(y2) + '" class="fg-wire"/>' + (label ? T(x + (left ? -18 : 18), m + 5, label, 'fg-txt sm', left ? 'end' : 'start') : '');
  }
  /** vertical battery from y1 (top) to y2; plusUp puts the long (+) plate on top */
  function batV(x, y1, y2, plusUp, label, left) {
    var m = (y1 + y2) / 2, top = m - 6, bot = m + 6, longY = plusUp ? top : bot, shortY = plusUp ? bot : top;
    return '<path d="M' + f1(x) + ' ' + f1(y1) + 'V' + f1(top) + 'M' + f1(x) + ' ' + f1(bot) + 'V' + f1(y2) + '" class="fg-wire"/>' +
      '<path d="M' + f1(x - 18) + ' ' + f1(longY) + 'H' + f1(x + 18) + '" class="fg-wire"/><path d="M' + f1(x - 9) + ' ' + f1(shortY) + 'H' + f1(x + 9) + '" class="fg-wire thick"/>' +
      T(x + (left ? -24 : 24), longY + (plusUp ? -4 : 12), '+', 'fg-txt sm', left ? 'end' : 'start') +
      (label ? T(x + (left ? -24 : 24), m + (plusUp ? 22 : -14), label, 'fg-txt sm', left ? 'end' : 'start') : '');
  }
  /** vertical capacitor from y1 to y2 at x */
  function capV(x, y1, y2, label, left) {
    var m = (y1 + y2) / 2;
    return '<path d="M' + f1(x) + ' ' + f1(y1) + 'V' + f1(m - 6) + 'M' + f1(x) + ' ' + f1(m + 6) + 'V' + f1(y2) + '" class="fg-wire"/>' +
      '<path d="M' + f1(x - 20) + ' ' + f1(m - 6) + 'H' + f1(x + 20) + 'M' + f1(x - 20) + ' ' + f1(m + 6) + 'H' + f1(x + 20) + '" class="fg-wire thick"/>' +
      (label ? T(x + (left ? -28 : 28), m + 5, label, 'fg-txt sm', left ? 'end' : 'start') : '');
  }
  /** open switch on a horizontal wire */
  function swH(x1, x2, y, label) {
    var a = (x1 + x2) / 2 - 18, b = a + 36;
    return '<path d="M' + f1(x1) + ' ' + f1(y) + 'H' + f1(a) + 'M' + f1(b) + ' ' + f1(y) + 'H' + f1(x2) + '" class="fg-wire"/>' +
      '<path d="M' + f1(a) + ' ' + f1(y) + 'L' + f1(b - 2) + ' ' + f1(y - 18) + '" class="fg-wire"/>' + dot(a, y, 3.5) + dot(b, y, 3.5) +
      (label ? T((a + b) / 2, y - 26, label, 'fg-txt sm', 'middle') : '');
  }
  function node(x, y, label, dx, dy) { return '<circle cx="' + f1(x) + '" cy="' + f1(y) + '" r="4" class="fg-ink-fill"/>' + (label ? T(x + (dx || 0), y + (dy || -10), label, 'fg-txt bold', 'middle') : ''); }
  function arrowV(id, x, y, up, label) {
    return '<line x1="' + f1(x) + '" y1="' + f1(y + (up ? 14 : -14)) + '" x2="' + f1(x) + '" y2="' + f1(y + (up ? -14 : 14)) + '" class="fg-vec" marker-end="url(#' + id + '-ah)"/>' + T(x + 10, y + 5, label, 'fg-txt sm', 'start');
  }

  /* 11.1 truncated cone */
  function figTapered(p, c, idp) {
    var id = idp || ('f' + (++uid)), W = 760, H = 350, cy = 150, x0 = 170, x1 = 560, g = '';
    var s = 95 / p.bmm, ra = Math.max(10, p.amm * s), rb = p.bmm * s, ea = ra * 0.3, eb = rb * 0.3;
    g += '<defs><linearGradient id="' + id + '-cone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="stop-metal-a"/><stop offset=".5" class="stop-metal-b"/><stop offset="1" class="stop-metal-c"/></linearGradient></defs>';
    g += '<path d="M' + x0 + ' ' + f1(cy - ra) + 'L' + x1 + ' ' + f1(cy - rb) + 'A' + f1(eb) + ' ' + f1(rb) + ' 0 0 1 ' + x1 + ' ' + f1(cy + rb) + 'L' + x0 + ' ' + f1(cy + ra) + 'A' + f1(ea) + ' ' + f1(ra) + ' 0 0 1 ' + x0 + ' ' + f1(cy - ra) + 'Z" fill="url(#' + id + '-cone)" class="fg-plate" opacity=".9"/>';
    g += '<ellipse cx="' + x0 + '" cy="' + cy + '" rx="' + f1(ea) + '" ry="' + f1(ra) + '" class="fg-endcap"/>';
    g += '<path d="M' + f1(x1) + ' ' + f1(cy - rb) + 'A' + f1(eb) + ' ' + f1(rb) + ' 0 0 0 ' + f1(x1) + ' ' + f1(cy + rb) + '" class="fg-ext dash"/>';
    // leads to a battery below
    var yb = cy + rb + 52;
    g += wire([[x0 - ea, cy], [x0 - 60, cy], [x0 - 60, yb], [(x0 + x1) / 2 - 20, yb]]) + wire([[(x0 + x1) / 2 + 20, yb], [x1 + 60, yb], [x1 + 60, cy], [x1 + eb, cy]]);
    var bx = (x0 + x1) / 2;
    g += '<path d="M' + f1(bx - 6) + ' ' + f1(yb - 18) + 'V' + f1(yb + 18) + '" class="fg-wire"/><path d="M' + f1(bx + 6) + ' ' + f1(yb - 9) + 'V' + f1(yb + 9) + '" class="fg-wire thick"/>' +
         wire([[bx - 20, yb], [bx - 6, yb]]) + wire([[bx + 6, yb], [bx + 20, yb]]) + T(bx, yb + 34, p.V0 + ' V', 'fg-txt sm', 'middle');
    // dimensions
    g += dim(id, x0, cy - rb - 30, x1, cy - rb - 30) + '<path d="M' + x0 + ' ' + f1(cy - ra - 4) + 'V' + f1(cy - rb - 36) + 'M' + x1 + ' ' + f1(cy - rb - 4) + 'V' + f1(cy - rb - 36) + '" class="fg-ext"/>' +
         T((x0 + x1) / 2, cy - rb - 40, sym('L', '', ' = ' + p.Lcm + ' cm'), 'fg-txt sm', 'middle');
    g += T(x0 - 18, cy - ra - 8, sym('a', '', ' = ' + p.amm + ' mm'), 'fg-txt sm', 'end') + T(x1 + 18, cy - rb - 2, sym('b', '', ' = ' + p.bmm + ' mm'), 'fg-txt sm', 'start');
    g += T((x0 + x1) / 2, cy + 6, 'ρ = ' + p.rho + '×10⁻⁴ Ω·m', 'fg-txt sm', 'middle');
    return frame(id, W, H, g, 'A truncated cone of resistive material, ' + p.Lcm + ' cm long, with end radii ' + p.amm + ' mm and ' + p.bmm + ' mm (not to scale), connected across a ' + p.V0 + ' V battery.');
  }

  /* 11.2 battery with internal resistance and a resistor network */
  function figNetwork(p, c, idp) {
    var id = idp || ('f' + (++uid)), W = 760, H = 360, yt = 70, yb = 300, xb = 110, xn = 420, xr = 620, g = '';
    g += '<rect x="' + (xb - 52) + '" y="' + (yt + 40) + '" width="104" height="' + (yb - yt - 80) + '" rx="8" class="fg-ext dash" fill="none"/>' + T(xb, yt + 32, 'battery', 'fg-txt sm muted', 'middle');
    g += batV(xb, yt, (yt + yb) / 2 + 10, true, 'ε = ' + p.emf + ' V', true) + resV(xb, (yt + yb) / 2 + 10, yb, sym('r', '', ' = ' + p.r + ' Ω'), true);
    g += resH(xb, xn, yt, 'A: ' + p.RA + ' Ω');
    g += wire([[xn, yt], [xr, yt]]) + node(xn, yt) + node(xn, yb);
    g += resV(xn, yt, yb, 'B: ' + p.RB + ' Ω');
    g += resV(xr, yt, (yt + yb) / 2, 'C: ' + p.RC + ' Ω') + resV(xr, (yt + yb) / 2, yb, 'D: ' + p.RD + ' Ω');
    g += wire([[xr, yb], [xb, yb]]);
    return frame(id, W, H, g, 'Circuit: a battery of emf ' + p.emf + ' V with internal resistance ' + p.r + ' ohms, in series with resistor A, then resistor B in parallel with resistors C and D in series.');
  }

  /* 11.3 two batteries, three branches */
  function figKirchhoff(p, c, idp) {
    var id = idp || ('f' + (++uid)), W = 760, H = 380, yt = 70, yb = 320, xs = [170, 380, 590], g = '';
    g += wire([[xs[0], yt], [xs[2], yt]]) + wire([[xs[0], yb], [xs[2], yb]]);
    var ym = (yt + yb) / 2;
    g += batV(xs[0], yt, ym, p.s1 > 0, 'ε₁ = ' + p.e1 + ' V', true) + resV(xs[0], ym, yb, sym('R', '1', ' = ' + p.R1 + ' Ω'), true);
    g += resV(xs[1], yt, yb, sym('R', '2', ' = ' + p.R2 + ' Ω'));
    g += batV(xs[2], yt, ym, p.s2 > 0, 'ε₂ = ' + p.e2 + ' V') + resV(xs[2], ym, yb, sym('R', '3', ' = ' + p.R3 + ' Ω'));
    g += node(xs[1], yt, 'a', 0, -14) + node(xs[1], yb, 'b', 0, 28);
    g += arrowV(id, xs[0] + 50, ym + 70, true, sym('I', '1')) + arrowV(id, xs[1] + 50, ym - 70, false, sym('I', '2')) + arrowV(id, xs[2] - 70, ym + 70, true, sym('I', '3'));
    g += T(W - 20, H - 14, 'arrows: directions counted as positive', 'fg-txt sm muted', 'end');
    return frame(id, W, H, g, 'Three branches between junctions a (top) and b (bottom): left, a battery of ' + p.e1 + ' V and ' + p.R1 + ' ohms; middle, ' + p.R2 + ' ohms; right, a battery of ' + p.e2 + ' V and ' + p.R3 + ' ohms.');
  }

  /* 11.4 series RC with a switch */
  function figRcCharge(p, c, idp) {
    var id = idp || ('f' + (++uid)), W = 760, H = 330, xl = 200, xr = 560, yt = 80, yb = 270, g = '';
    g += batV(xl, yt, yb, true, p.V0 + ' V', true);
    g += swH(xl, xl + 150, yt, 'closes at t = 0') + resH(xl + 150, xr, yt, p.Rk + ' kΩ');
    g += capV(xr, yt, yb, p.CuF + ' µF') + wire([[xr, yb], [xl, yb]]);
    return frame(id, W, H, g, 'A ' + p.V0 + ' V battery, a switch, a ' + p.Rk + ' kilohm resistor and an uncharged ' + p.CuF + ' microfarad capacitor in series.');
  }

  /* 11.5 battery, switch, R1, then R2 parallel with C */
  function figRcNetwork(p, c, idp) {
    var id = idp || ('f' + (++uid)), W = 760, H = 340, xl = 140, xm = 450, xr = 610, yt = 80, yb = 280, g = '';
    g += batV(xl, yt, yb, true, p.V0 + ' V', true);
    g += swH(xl, xl + 120, yt, 'switch') + resH(xl + 120, xm, yt, sym('R', '1', ' = ' + p.R1 + ' kΩ'));
    g += wire([[xm, yt], [xr, yt]]) + node(xm, yt) + node(xm, yb);
    g += resV(xm, yt, yb, sym('R', '2', ' = ' + p.R2 + ' kΩ'), true) + capV(xr, yt, yb, p.CuF + ' µF');
    g += wire([[xr, yb], [xl, yb]]);
    return frame(id, W, H, g, 'A ' + p.V0 + ' V battery, a switch and resistor R1 in series with resistor R2 and a capacitor that are in parallel with each other.');
  }

  /* 11.6 battery with internal resistance and an adjustable load */
  function figPower(p, c, idp) {
    var id = idp || ('f' + (++uid)), W = 760, H = 330, xl = 200, xr = 520, yt = 80, yb = 270, g = '';
    g += '<rect x="' + (xl - 60) + '" y="' + (yt + 20) + '" width="120" height="' + (yb - yt - 40) + '" rx="8" class="fg-ext dash" fill="none"/>' + T(xl, yt + 12, 'battery', 'fg-txt sm muted', 'middle');
    g += batV(xl, yt, (yt + yb) / 2, true, 'ε = ' + p.V0 + ' V', true) + resV(xl, (yt + yb) / 2, yb, sym('r', '', ' = ' + p.r + ' Ω'), true);
    g += wire([[xl, yt], [xr, yt]]) + wire([[xl, yb], [xr, yb]]);
    g += resV(xr, yt, yb, sym('R', '', ' (adjustable)'));
    var ym = (yt + yb) / 2;
    g += '<line x1="' + (xr - 30) + '" y1="' + (ym + 34) + '" x2="' + (xr + 28) + '" y2="' + (ym - 34) + '" class="fg-vec" marker-end="url(#' + id + '-ah)"/>';
    return frame(id, W, H, g, 'A battery of emf ' + p.V0 + ' V with internal resistance ' + p.r + ' ohms, connected to an adjustable load resistor R.');
  }

  /* ---------- unit 11 worked-solution graphs ---------- */
  function solRcCharge(p, c, idp) {
    var id = idp || ('f' + (++uid)), tmax = 5 * c.tau, ser = [];
    for (var i = 0; i <= 160; i++) { var t = tmax * i / 160; ser.push([t * 1000, c.Vc(t)]); }
    return plot(id, {
      xmin: 0, xmax: tmax * 1000, ymin: 0, ymax: p.V0 * 1.15, xlabel: 't (ms)', ylabel: 'capacitor voltage (V)', series: [ser],
      hlines: [{ y: p.V0, label: 'battery voltage', left: true }],
      marks: [{ x: c.tau * 1000, y: c.Vc(c.tau), label: 't = RC: 63%', dy: 22 }, { x: c.tf * 1000, y: c.Vc(c.tf), label: Math.round(p.f * 100) + '%', dy: 22 }],
      aria: 'Graph of the capacitor voltage rising from zero toward the battery voltage, reaching 63 percent at one time constant.'
    });
  }
  function solRcNetwork(p, c, idp) {
    var id = idp || ('f' + (++uid)), t1 = 5 * c.tauCh, t2 = 4 * c.tauDis, ser = [], i;
    for (i = 0; i <= 100; i++) { var t = t1 * i / 100; ser.push([t * 1000, c.Vss * (1 - Math.exp(-t / c.tauCh))]); }
    for (i = 0; i <= 120; i++) { var s = t2 * i / 120; ser.push([(t1 + s) * 1000, ser[100][1] * Math.exp(-s / c.tauDis)]); }
    return plot(id, {
      xmin: 0, xmax: (t1 + t2) * 1000, ymin: 0, ymax: c.Vss * 1.2, xlabel: 't (ms)', ylabel: 'capacitor voltage (V)', series: [ser],
      vlabels: [{ x: t1 * 1000, label: 'switch opened' }],
      marks: [{ x: (t1 + c.tg) * 1000, y: ser[100][1] * p.g, label: Math.round(p.g * 100) + '%', dy: -12 }],
      aria: 'Graph of the capacitor voltage: rising quickly to its steady value while the switch is closed, then decaying more slowly after the switch is opened.'
    });
  }
  function solPower(p, c, idp) {
    var id = idp || ('f' + (++uid)), Rmax = Math.max(p.R0, c.Rtwin, p.r) * 2.2, ser = [];
    for (var i = 0; i <= 200; i++) { var R = Rmax * i / 200; ser.push([R, c.P(R)]); }
    return plot(id, {
      xmin: 0, xmax: Rmax, ymin: 0, ymax: c.Pmax * 1.2, xlabel: 'R (Ω)', ylabel: 'P (W)', series: [ser],
      hlines: [{ y: c.P0, label: 'P = ' + num(c.P0) + ' W' }],
      marks: [{ x: p.r, y: c.Pmax, label: 'R = r', dy: -12 }, { x: p.R0, y: c.P0, label: num(p.R0) + ' Ω', dy: 22 }, { x: c.Rtwin, y: c.P0, label: num(c.Rtwin) + ' Ω', dy: 22 }],
      aria: 'Graph of the power delivered to the load versus load resistance: rising from zero to a peak at R equal to r, then falling.'
    });
  }

  /* #####################################################################
   * UNIT 12 figures
   * ##################################################################### */
  function deg(x) { return x * PI / 180; }
  function bMark(x, y, into, r) {                       // ⊗ (into the page) or ⊙ (out of the page)
    r = r || 5;
    return into ? '<path d="M' + f1(x - r) + ' ' + f1(y - r) + 'L' + f1(x + r) + ' ' + f1(y + r) + 'M' + f1(x + r) + ' ' + f1(y - r) + 'L' + f1(x - r) + ' ' + f1(y + r) + '" class="fg-bmark"/>'
                : '<circle cx="' + f1(x) + '" cy="' + f1(y) + '" r="' + f1(r * 0.45) + '" class="fg-bmark-dot"/>';
  }
  function bGrid(x0, y0, x1, y1, step, into) { var g = ''; for (var x = x0 + step / 2; x < x1; x += step) for (var y = y0 + step / 2; y < y1; y += step) g += bMark(x, y, into, 4); return g; }
  function wireEnd(id, x, y, out, r) {                  // a wire seen end-on, current out (⊙) or in (⊗)
    r = r || 13;
    return '<circle cx="' + f1(x) + '" cy="' + f1(y) + '" r="' + r + '" fill="url(#' + id + '-metal)" class="fg-plate"/>' + (out ? '<circle cx="' + f1(x) + '" cy="' + f1(y) + '" r="3.2" class="fg-ink-fill"/>' :
      '<path d="M' + f1(x - 6) + ' ' + f1(y - 6) + 'L' + f1(x + 6) + ' ' + f1(y + 6) + 'M' + f1(x + 6) + ' ' + f1(y - 6) + 'L' + f1(x - 6) + ' ' + f1(y + 6) + '" class="fg-wire"/>');
  }

  /* 12.1 velocity selector and mass spectrometer (paths not drawn: that is a question) */
  function figMassSpec(p, c, idp) {
    var id = idp || ('f' + (++uid)), W = 760, H = 360, y0 = 180, g = '';
    // velocity selector
    g += '<rect x="90" y="' + (y0 - 60) + '" width="220" height="120" class="fg-region"/>' + bGrid(90, y0 - 60, 310, y0 + 60, 24, p.s1 > 0);
    g += '<rect x="90" y="' + (y0 - 66) + '" width="220" height="8" rx="2" fill="url(#' + id + '-metal)" class="fg-plate"/><rect x="90" y="' + (y0 + 58) + '" width="220" height="8" rx="2" fill="url(#' + id + '-metal)" class="fg-plate"/>';
    g += T(200, y0 - 80, 'velocity selector', 'fg-txt sm', 'middle') + T(200, y0 + 92, sym('B', '1', ' = ' + p.B1 + ' T, ' + (p.s1 > 0 ? 'into' : 'out of') + ' page'), 'fg-txt sm', 'middle') +
         T(200, y0 + 114, sym('E', '', ' = ' + p.E + ' kV/m (direction: part b)'), 'fg-txt sm', 'middle');
    // the beam
    g += '<line x1="30" y1="' + y0 + '" x2="400" y2="' + y0 + '" class="fg-vec" marker-end="url(#' + id + '-ah)"/>' + T(40, y0 - 10, 'ions', 'fg-txt sm', 'start');
    // spectrometer region and detector plate with a slit
    var xs = 420;
    g += '<rect x="' + xs + '" y="30" width="300" height="300" class="fg-region"/>' + bGrid(xs, 30, xs + 300, 330, 30, p.s2 > 0);
    g += '<rect x="' + (xs - 8) + '" y="30" width="8" height="' + (y0 - 38) + '" fill="url(#' + id + '-metal)" class="fg-plate"/><rect x="' + (xs - 8) + '" y="' + (y0 + 8) + '" width="8" height="' + (330 - y0 - 8) + '" fill="url(#' + id + '-metal)" class="fg-plate"/>';
    g += T(xs - 14, 46, 'detector', 'fg-txt sm', 'end') + T(xs + 150, 22, sym('B', '2', ' = ' + p.B2 + ' T, ' + (p.s2 > 0 ? 'into' : 'out of') + ' page'), 'fg-txt sm', 'middle');
    return frame(id, W, H, g, 'Ions move right through a velocity selector with magnetic field ' + (p.s1 > 0 ? 'into' : 'out of') + ' the page, then through a slit in a detector plate into a region of field ' + (p.s2 > 0 ? 'into' : 'out of') + ' the page.');
  }

  /* 12.2 helix along B */
  function figHelix(p, c, idp) {
    var id = idp || ('f' + (++uid)), W = 760, H = 320, y0 = 170, g = '';
    for (var k = -2; k <= 2; k++) g += '<line x1="40" y1="' + (y0 + k * 52) + '" x2="' + (W - 40) + '" y2="' + (y0 + k * 52) + '" class="fg-bline" marker-end="url(#' + id + '-ah)"/>';
    g += T(W - 46, y0 - 2 * 52 - 10, sym('B', '', ' = ' + p.B + ' mT'), 'fg-txt', 'end');
    // a helix in perspective: radius R px, pitch P px (only the shape, not to scale)
    var R = 46, P = 46 + 70 * Math.cos(deg(p.th)) / Math.max(0.2, Math.sin(deg(p.th))) * 0.6, x0 = 180, front = '', back = '', turns = 3.2, n = 360;
    for (var i = 0; i < n; i++) {
      var t0 = 2 * PI * turns * i / n, t1 = 2 * PI * turns * (i + 1) / n;
      var seg = 'M' + f1(x0 + P * t0 / (2 * PI)) + ' ' + f1(y0 - R * Math.cos(t0)) + 'L' + f1(x0 + P * t1 / (2 * PI)) + ' ' + f1(y0 - R * Math.cos(t1));
      if (Math.sin((t0 + t1) / 2) > 0) front += seg; else back += seg;
    }
    g += '<path d="' + back + '" class="fg-path back"/><path d="' + front + '" class="fg-path"/>';
    // entry velocity at angle theta
    var vx = Math.cos(deg(p.th)), vy = Math.sin(deg(p.th)), sx = x0, sy = y0 - R;
    g += '<line x1="' + f1(sx - 110 * vx) + '" y1="' + f1(sy - 110 * vy + 0) + '" x2="' + f1(sx) + '" y2="' + f1(sy) + '" class="fg-ray"/>';
    g += charge(id, sx, sy, p.el ? -1 : 1, 9) + '<line x1="' + f1(sx) + '" y1="' + f1(sy) + '" x2="' + f1(sx + 70 * vx) + '" y2="' + f1(sy - 70 * vy) + '" class="fg-vec" marker-end="url(#' + id + '-ah)"/>' +
         T(sx + 76 * vx + 6, sy - 76 * vy, sym('v'), 'fg-txt', 'start');
    g += '<path d="M' + f1(sx + 40) + ' ' + f1(sy) + 'A40 40 0 0 0 ' + f1(sx + 40 * vx) + ' ' + f1(sy - 40 * vy) + '" class="fg-ink"/>' + T(sx + 48, sy - 12, 'θ = ' + p.th + '°', 'fg-txt sm', 'start');
    g += T(sx - 14, sy + 30, c.name, 'fg-txt sm', 'end');
    return frame(id, W, H, g, 'A ' + c.name + ' enters a uniform field at ' + p.th + ' degrees to the field and spirals along it (not to scale).');
  }

  /* 12.3 sector loop */
  function figSector(p, c, idp) {
    var id = idp || ('f' + (++uid)), W = 760, H = 380, g = '', th = deg(p.th);
    var s = 150 / p.b, a = p.a * s, b = p.b * s, cx = 300, cy = p.th <= 180 ? 262 : 195, t0 = PI / 2 - th / 2, t1 = t0 + th;
    function P2(r, t) { return [cx + r * Math.cos(t), cy - r * Math.sin(t)]; }
    var A0 = P2(a, t0), A1 = P2(a, t1), B0 = P2(b, t0), B1 = P2(b, t1), large = th > PI ? 1 : 0;
    var d = 'M' + f1(A0[0]) + ' ' + f1(A0[1]) + 'L' + f1(B0[0]) + ' ' + f1(B0[1]) + 'A' + f1(b) + ' ' + f1(b) + ' 0 ' + large + ' 0 ' + f1(B1[0]) + ' ' + f1(B1[1]) +
            'L' + f1(A1[0]) + ' ' + f1(A1[1]) + 'A' + f1(a) + ' ' + f1(a) + ' 0 ' + large + ' 1 ' + f1(A0[0]) + ' ' + f1(A0[1]) + 'Z';
    g += '<path d="' + d + '" class="fg-loopfill"/><path d="' + d + '" class="fg-wire thickish"/>';
    // current arrows: ccw around the loop means outward along the start radius, ccw along the outer arc
    var dir = p.ccw ? 1 : -1;
    function arcArrow(r, sense) {
      var tm = (t0 + t1) / 2, dt = Math.min(0.3, th / 5) * sense, q0 = P2(r, tm - dt), q1 = P2(r, tm + dt);
      return '<path d="M' + f1(q0[0]) + ' ' + f1(q0[1]) + 'A' + f1(r) + ' ' + f1(r) + ' 0 0 ' + (sense > 0 ? 0 : 1) + ' ' + f1(q1[0]) + ' ' + f1(q1[1]) + '" class="fg-ivec" marker-end="url(#' + id + '-ah)"/>';
    }
    g += arcArrow(b, dir) + arcArrow(a, -dir) + T(P2(b + 22, (t0 + t1) / 2)[0], P2(b + 22, (t0 + t1) / 2)[1] + 5, sym('I', '', ' = ' + p.I + ' A'), 'fg-txt sm', 'middle');
    g += dot(cx, cy, 4.5) + T(cx, cy + 22, 'P', 'fg-txt bold', 'middle');
    g += '<line x1="' + cx + '" y1="' + cy + '" x2="' + f1(A0[0]) + '" y2="' + f1(A0[1]) + '" class="fg-ext dash"/><line x1="' + cx + '" y1="' + cy + '" x2="' + f1(A1[0]) + '" y2="' + f1(A1[1]) + '" class="fg-ext dash"/>';
    var ra = Math.min(a * 0.6, 34), Q0 = P2(ra, t0), Q1 = P2(ra, t1);
    g += '<path d="M' + f1(Q0[0]) + ' ' + f1(Q0[1]) + 'A' + f1(ra) + ' ' + f1(ra) + ' 0 ' + large + ' 0 ' + f1(Q1[0]) + ' ' + f1(Q1[1]) + '" class="fg-ink"/>';
    g += T(P2(ra + 16, (t0 + t1) / 2)[0], P2(ra + 16, (t0 + t1) / 2)[1] + 5, 'θ', 'fg-txt sm it', 'middle');
    var lx = 540, ly = 90;
    g += T(lx, ly, sym('a', '', ' = ' + p.a + ' cm') + ' (inner arc)', 'fg-txt', 'start') + T(lx, ly + 28, sym('b', '', ' = ' + p.b + ' cm') + ' (outer arc)', 'fg-txt', 'start') +
         T(lx, ly + 56, 'θ = ' + p.th + '°', 'fg-txt', 'start') + T(lx, ly + 84, p.ccw ? 'counterclockwise' : 'clockwise', 'fg-txt sm muted', 'start');
    return frame(id, W, H, g, 'A loop shaped like a sector of a ring, with arcs of radius ' + p.a + ' cm and ' + p.b + ' cm around point P spanning ' + p.th + ' degrees; current ' + (p.ccw ? 'counterclockwise' : 'clockwise') + '.');
  }

  /* 12.4 two wires end-on */
  function figTwoWires(p, c, idp) {
    var id = idp || ('f' + (++uid)), W = 760, H = 380, g = '';
    var s = Math.min(380 / p.d, 250 / p.h), x0 = 200, y0 = 300, x2 = x0 + p.d * s, yp = y0 - p.h * s;
    g += '<line x1="60" y1="' + y0 + '" x2="' + (W - 60) + '" y2="' + y0 + '" class="fg-axis" marker-end="url(#' + id + '-ah)"/>' + T(W - 64, y0 + 24, sym('x'), 'fg-txt', 'end');
    g += '<line x1="' + x0 + '" y1="' + (y0 + 50) + '" x2="' + x0 + '" y2="30" class="fg-axis faint" marker-end="url(#' + id + '-ah)"/>' + T(x0 + 10, 40, sym('y'), 'fg-txt', 'start');
    g += '<line x1="' + f1(x2) + '" y1="' + y0 + '" x2="' + x0 + '" y2="' + f1(yp) + '" class="fg-ray"/>';
    g += wireEnd(id, x0, y0, p.s1 > 0) + wireEnd(id, x2, y0, p.s2 > 0);
    g += T(x0 - 20, y0 + 32, 'wire 1: ' + p.I1 + ' A ' + (p.s1 > 0 ? 'out' : 'in'), 'fg-txt sm', 'end') + T(x2 + 20, y0 + 32, 'wire 2: ' + p.I2 + ' A ' + (p.s2 > 0 ? 'out' : 'in'), 'fg-txt sm', 'start');
    g += dot(x0, yp, 5) + T(x0 + 12, yp - 8, 'P', 'fg-txt bold', 'start');
    g += dim(id, x0 + 34, y0 - 16, x0 + 34, yp) + T(x0 + 44, (y0 + yp) / 2, sym('h', '', ' = ' + p.h + ' cm'), 'fg-txt sm', 'start');
    g += dim(id, x0, y0 + 56, x2, y0 + 56) + T((x0 + x2) / 2, y0 + 76, sym('d', '', ' = ' + p.d + ' cm'), 'fg-txt sm', 'middle');
    return frame(id, W, H, g, 'Two long wires seen end-on: wire 1 at the origin with ' + p.I1 + ' A ' + (p.s1 > 0 ? 'out of' : 'into') + ' the page, wire 2 at x = ' + p.d + ' cm with ' + p.I2 + ' A ' + (p.s2 > 0 ? 'out of' : 'into') + ' the page. Point P is ' + p.h + ' cm above wire 1.');
  }

  /* 12.5 coax cross-section with J growing outward */
  function figCoax12(p, c, idp) {
    var id = idp || ('f' + (++uid)), W = 760, H = 400, cx = 240, cy = 200, g = '';
    var s = 165 / p.c, a = p.a * s, b = p.b * s, cc = p.c * s;
    g += '<defs><radialGradient id="' + id + '-J"><stop offset="0" class="stop-cur" stop-opacity=".05"/><stop offset="1" class="stop-cur" stop-opacity=".75"/></radialGradient></defs>';
    g += ring(cx, cy, cc, b, 'url(#' + id + '-metal)', 'fg-plate');
    g += '<circle cx="' + cx + '" cy="' + cy + '" r="' + f1(a) + '" fill="url(#' + id + '-metal)" class="fg-plate"/><circle cx="' + cx + '" cy="' + cy + '" r="' + f1(a) + '" fill="url(#' + id + '-J)"/>';
    for (var k = 0; k < 10; k++) { var t = 2 * PI * k / 10, rr = (b + cc) / 2; g += bMark(cx + rr * Math.cos(t), cy - rr * Math.sin(t), true, 4.5); }
    g += bMark(cx + a * 0.7, cy, false, 9) + bMark(cx - a * 0.7, cy, false, 9) + bMark(cx, cy - a * 0.7, false, 9) + bMark(cx, cy + a * 0.7, false, 9);
    g += radial(id, cx, cy, a, 135, cc + 26, sym('a')) + radial(id, cx, cy, b, 215, cc + 26, sym('b')) + radial(id, cx, cy, cc, 300, cc + 26, sym('c'));
    var lx = 500, ly = 96;
    g += T(lx, ly, sym('a', '', ' = ' + p.a + ' mm'), 'fg-txt', 'start') + T(lx, ly + 28, sym('b', '', ' = ' + p.b + ' mm'), 'fg-txt', 'start') + T(lx, ly + 56, sym('c', '', ' = ' + p.c + ' mm'), 'fg-txt', 'start') +
         T(lx, ly + 100, 'inner: ' + p.I + ' A out of page,', 'fg-txt sm', 'start') + T(lx, ly + 122, sym('J', '', ' = ') + sym('J', '0') + ' r/a (darker = denser)', 'fg-txt sm', 'start') +
         T(lx, ly + 150, 'shell: ' + p.I + ' A into page, uniform', 'fg-txt sm', 'start');
    return frame(id, W, H, g, 'Cross-section of a coaxial cable: the inner conductor of radius ' + p.a + ' mm carries current out of the page, densest at its edge; the shell from ' + p.b + ' to ' + p.c + ' mm carries it back.');
  }

  /* 12.6 toroid: top view and cross-section */
  function figToroid(p, c, idp) {
    var id = idp || ('f' + (++uid)), W = 760, H = 380, cx = 220, cy = 190, g = '';
    var s = 160 / p.b, a = p.a * s, b = p.b * s;
    g += ring(cx, cy, b, a, null, 'fg-core tor');
    var n = 48;
    for (var k = 0; k < n; k++) { var t = 2 * PI * k / n, ct = Math.cos(t), st = Math.sin(t); g += '<line x1="' + f1(cx + (a - 3) * ct) + '" y1="' + f1(cy - (a - 3) * st) + '" x2="' + f1(cx + (b + 3) * ct) + '" y2="' + f1(cy - (b + 3) * st) + '" class="fg-winding"/>'; }
    g += radial(id, cx, cy, a, 200, b + 24, sym('a')) + radial(id, cx, cy, b, 330, b + 24, sym('b'));
    g += T(cx, cy - 16, 'hole', 'fg-txt sm muted', 'middle');
    // cross-section, to the right
    var x0 = 470, w = 180, hh = Math.max(24, Math.min(150, w * p.h / (p.b - p.a))), y0 = cy - hh / 2;
    g += '<rect x="' + x0 + '" y="' + f1(y0) + '" width="' + w + '" height="' + f1(hh) + '" class="fg-core tor"/>';
    g += dim(id, x0, y0 + hh + 24, x0 + w, y0 + hh + 24) + T(x0 + w / 2, y0 + hh + 46, sym('b', '', ' − ') + sym('a'), 'fg-txt sm', 'middle');
    g += dim(id, x0 + w + 20, y0, x0 + w + 20, y0 + hh) + T(x0 + w + 30, cy + 5, sym('h', '', ' = ' + p.h + ' cm'), 'fg-txt sm', 'start');
    g += T(x0 + w / 2, y0 - 14, 'cross-section of the core', 'fg-txt sm muted', 'middle');
    g += T(x0, 50, sym('N', '', ' = ' + p.N + ' turns, ') + sym('I', '', ' = ' + p.I + ' A'), 'fg-txt sm', 'start') + T(x0, 74, sym('a', '', ' = ' + p.a + ' cm, ') + sym('b', '', ' = ' + p.b + ' cm'), 'fg-txt sm', 'start');
    return frame(id, W, H, g, 'Top view of a toroid wound with ' + p.N + ' turns on a core from radius ' + p.a + ' cm to ' + p.b + ' cm, and its rectangular cross-section of height ' + p.h + ' cm.');
  }

  /* ---------- unit 12 worked-solution figures ---------- */
  function solMassSpec(p, c, idp) {
    var id = idp || ('f' + (++uid)), W = 760, H = 380, xs = 300, up = c.curve === 'up' ? -1 : 1, y0 = up < 0 ? 345 : 35, g = '';
    var s = 150 / c.r2;
    g += '<rect x="' + xs + '" y="20" width="400" height="340" class="fg-region"/>';
    g += '<line x1="' + xs + '" y1="20" x2="' + xs + '" y2="360" class="fg-wire thickish"/>';
    g += '<line x1="80" y1="' + y0 + '" x2="' + xs + '" y2="' + y0 + '" class="fg-vec" marker-end="url(#' + id + '-ah)"/>';
    [c.r1, c.r2].forEach(function (r, k) {
      var R = r * s;
      g += '<path d="M' + xs + ' ' + y0 + 'A' + f1(R) + ' ' + f1(R) + ' 0 0 ' + (up < 0 ? 0 : 1) + ' ' + xs + ' ' + f1(y0 + 2 * R * up) + '" class="fg-path"/>';
      var sep = 2 * (c.r2 - c.r1) * s < 22 ? (k ? 9 : -9) * up : 0;
      g += dot(xs, y0 + 2 * R * up, 4) + T(xs - 10, y0 + 2 * R * up + 5 + sep, (k ? c.iso.m[1] : c.iso.m[0]) + ' u', 'fg-txt sm', 'end');
    });
    g += T(xs - 60, y0 + (c.r1 + c.r2) * s * up + 5, '2Δr = ' + num(c.dx * 1000) + ' mm apart', 'fg-txt sm', 'end');
    return frame(id, W, H, g, 'The two isotopes follow half circles of radius ' + num(c.r1 * 100) + ' cm and ' + num(c.r2 * 100) + ' cm and land ' + num(c.dx * 1000) + ' mm apart.');
  }
  function solCoax12(p, c, idp) {
    var id = idp || ('f' + (++uid)), rmax = p.c * 1.3, ser = [];
    for (var i = 0; i <= 260; i++) { var r = rmax * i / 260; ser.push([r, c.B(r / 1000) * 1e6]); }
    return plot(id, {
      xmin: 0, xmax: rmax, ymin: 0, ymax: c.Ba * 1e6 * 1.18, xlabel: 'r (mm)', ylabel: 'B (µT)', series: [ser],
      regions: [[0, p.a], [p.b, p.c]], vlabels: [{ x: p.a, label: 'a' }, { x: p.b, label: 'b' }, { x: p.c, label: 'c' }],
      marks: [{ x: p.r1, y: c.B1 * 1e6, label: 'b)', dy: -12 }, { x: p.r2, y: c.B2 * 1e6, label: 'c)', dy: -12 }, { x: p.r3, y: c.B3 * 1e6, label: 'd)', dy: -12 }],
      aria: 'Graph of field magnitude versus radius: rising as r squared inside the inner conductor, falling as one over r between the conductors, dropping to zero across the shell, and zero outside.'
    });
  }

  /* #####################################################################
   * UNIT 13 figures
   * ##################################################################### */
  /** vertical inductor from y1 to y2 at x: four loops bulging to the right */
  function indV(x, y1, y2, label, left) {
    var m = (y1 + y2) / 2, n = 4, step = 17, s = m - n * step / 2, d = 'M' + f1(x) + ' ' + f1(s);
    for (var k = 1; k <= n; k++) d += 'A' + f1(step / 2 + 2) + ' ' + f1(step / 2) + ' 0 0 1 ' + f1(x) + ' ' + f1(s + k * step);
    return '<path d="M' + f1(x) + ' ' + f1(y1) + 'V' + f1(s) + 'M' + f1(x) + ' ' + f1(s + n * step) + 'V' + f1(y2) + '" class="fg-wire"/><path d="' + d + '" class="fg-coil"/>' +
      (label ? T(x + (left ? -22 : 26), m + 5, label, 'fg-txt sm', left ? 'end' : 'start') : '');
  }
  /** a field mark sized by the field strength (bigger = stronger) */
  function bMarkScaled(x, y, into, rel) { return bMark(x, y, into, Math.max(2.2, Math.min(7, 6 * rel))); }

  /* 13.1 a loop below a long wire, moving away */
  function figLoopWire(p, c, idp) {
    var id = idp || ('f' + (++uid)), W = 760, H = 390, yw = 56, g = '';
    var s = Math.min(270 / (p.d + p.b), 330 / p.a), xl = 300 - p.a * s / 2, xr = 300 + p.a * s / 2, yt = yw + p.d * s, yb = yw + (p.d + p.b) * s;
    var into = p.sI > 0;
    // field marks: one column every 40 px, rows spaced so the drawing shows B falling as 1/r
    for (var x = 40; x < W - 20; x += 40) for (var y = yw + 22; y < H - 10; y += 34) {
      if (y < yb + 54 && ((x > xl - 52 && x < xl - 10) || (x > xr + 10 && x < xr + 64) || (x > xl - 10 && x < xr + 10 && y > yt - 12))) continue;
      g += bMarkScaled(x, y, into, Math.sqrt(30 / (y - yw)));
    }
    g += '<rect x="30" y="' + (yw - 6) + '" width="' + (W - 60) + '" height="12" rx="6" fill="url(#' + id + '-metal)" class="fg-plate"/>';
    var ax0 = p.sI > 0 ? 560 : 640, ax1 = p.sI > 0 ? 640 : 560;
    g += '<line x1="' + ax0 + '" y1="' + (yw - 18) + '" x2="' + ax1 + '" y2="' + (yw - 18) + '" class="fg-ivec" marker-end="url(#' + id + '-ah)"/>' + T(600, yw - 28, sym('I', '', ' = ' + p.I + ' A'), 'fg-txt sm', 'middle');
    g += '<rect x="' + f1(xl) + '" y="' + f1(yt) + '" width="' + f1(xr - xl) + '" height="' + f1(yb - yt) + '" class="fg-loopfill"/>';
    g += '<rect x="' + f1(xl) + '" y="' + f1(yt) + '" width="' + f1(xr - xl) + '" height="' + f1(yb - yt) + '" class="fg-wire thickish" fill="none"/>';
    for (var yy = yt + 22; yy < yb - 8; yy += 30) g += bMarkScaled((xl + xr) / 2, yy, into, Math.sqrt(30 / (yy - yw)));
    // dimensions
    g += dim(id, xl - 26, yw + 8, xl - 26, yt) + T(xl - 34, (yw + yt) / 2 + 5, sym('d'), 'fg-txt sm', 'end');
    g += dim(id, xl - 26, yt, xl - 26, yb) + T(xl - 34, (yt + yb) / 2 + 5, sym('b'), 'fg-txt sm', 'end');
    g += dim(id, xl, yb + 22, xr, yb + 22) + T((xl + xr) / 2, yb + 42, sym('a'), 'fg-txt sm', 'middle');
    g += '<line x1="' + f1(xr + 34) + '" y1="' + f1((yt + yb) / 2 - 24) + '" x2="' + f1(xr + 34) + '" y2="' + f1((yt + yb) / 2 + 30) + '" class="fg-vec" marker-end="url(#' + id + '-ah)"/>' +
         T(xr + 44, (yt + yb) / 2 + 10, sym('v'), 'fg-txt', 'start');
    g += T(W - 30, H - 14, (into ? '⊗' : '⊙') + ' wire’s field (' + (into ? 'into' : 'out of') + ' page), weaker farther away', 'fg-txt sm muted', 'end');
    return frame(id, W, H, g, 'A long wire with current ' + p.I + ' A to the ' + (p.sI > 0 ? 'right' : 'left') + ', and below it a rectangular loop with sides a = ' + p.a + ' cm (parallel to the wire) and b = ' + p.b + ' cm, its near side d = ' + p.d + ' cm from the wire, moving away at speed v.');
  }

  /* 13.2 bar on rails, top view */
  function figRail(p, c, idp) {
    var id = idp || ('f' + (++uid)), W = 760, H = 360, y1 = 90, y2 = 270, xl = 120, xb = 380, g = '';
    g += '<rect x="' + xl + '" y="' + y1 + '" width="' + (W - 40 - xl) + '" height="' + (y2 - y1) + '" class="fg-region"/>';
    for (var mx = xl + 15; mx < W - 40; mx += 30) for (var my = y1 + 15; my < y2; my += 30) {
      if ((mx > xb - 120 && mx < xb - 20 && my > (y1 + y2) / 2 + 4 && my < (y1 + y2) / 2 + 48) || (mx > xb + 10 && mx < xb + 190 && Math.abs(my - (y1 + y2) / 2) < 26) || (mx > xb - 46 && mx < xb - 22)) continue;
      g += bMark(mx, my, true, 4);
    }
    g += '<rect x="' + xl + '" y="' + (y1 - 5) + '" width="' + (W - 30 - xl) + '" height="10" rx="3" fill="url(#' + id + '-metal)" class="fg-plate"/>';
    g += '<rect x="' + xl + '" y="' + (y2 - 5) + '" width="' + (W - 30 - xl) + '" height="10" rx="3" fill="url(#' + id + '-metal)" class="fg-plate"/>';
    g += resV(xl, y1, y2, sym('R', '', ' = ' + p.R + ' Ω'), true);
    g += '<rect x="' + (xb - 7) + '" y="' + (y1 - 16) + '" width="14" height="' + (y2 - y1 + 32) + '" rx="4" fill="url(#' + id + '-metalx)" class="fg-plate"/>';
    g += '<line x1="' + (xb + 12) + '" y1="' + ((y1 + y2) / 2) + '" x2="' + (xb + 92) + '" y2="' + ((y1 + y2) / 2) + '" class="fg-vec" marker-end="url(#' + id + '-ah)"/>' +
         T(xb + 98, (y1 + y2) / 2 + 6, sym('v', '0', ' = ' + p.v0 + ' m/s'), 'fg-txt sm', 'start');
    g += T(xb, y1 - 26, sym('m', '', ' = ' + p.m + ' g'), 'fg-txt sm', 'middle');
    g += dim(id, xb - 34, y1, xb - 34, y2) + T(xb - 42, (y1 + y2) / 2 + 30, sym('L', '', ' = ' + p.L + ' cm'), 'fg-txt sm', 'end');
    g += T(W - 40, y2 + 40, sym('B', '', ' = ' + p.B + ' T, vertical (top view)'), 'fg-txt sm', 'end');
    return frame(id, W, H, g, 'Top view: a bar of mass ' + p.m + ' g across two rails ' + p.L + ' cm apart, joined at the left by a ' + p.R + ' ohm resistor, in a vertical field of ' + p.B + ' T; the bar starts moving right at ' + p.v0 + ' m/s.');
  }

  /* 13.3 a coil turning between magnet poles */
  function figGenerator(p, c, idp) {
    var id = idp || ('f' + (++uid)), W = 760, H = 420, cx = 380, cy = 165, g = '';
    // poles and field
    g += '<rect x="40" y="50" width="90" height="220" rx="6" class="fg-pole n"/>' + T(85, 168, 'N', 'fg-txt big', 'middle');
    g += '<rect x="' + (W - 130) + '" y="50" width="90" height="220" rx="6" class="fg-pole s"/>' + T(W - 85, 168, 'S', 'fg-txt big', 'middle');
    for (var k = 0; k < 5; k++) { var y = 74 + k * 43; g += '<line x1="140" y1="' + y + '" x2="' + (W - 140) + '" y2="' + y + '" class="fg-bline" marker-end="url(#' + id + '-ah)"/>'; }
    g += T(150, 38, sym('B', '', ' = ' + p.B + ' T'), 'fg-txt', 'start');
    // the coil, turned 35° from facing the field: a parallelogram in perspective
    var hw = Math.max(50, Math.min(120, p.b * 6)), hh = Math.max(45, Math.min(82, p.a * 4.5)), ph = 0.6, dx = hw * Math.cos(ph), dy = hw * Math.sin(ph) * 0.35;
    var pts = [[cx - dx, cy - hh + dy], [cx + dx, cy - hh - dy], [cx + dx, cy + hh - dy], [cx - dx, cy + hh + dy]];
    for (var t = 2; t >= 1; t--) {
      var o = t * 4; g += '<path d="M' + pts.map(function (q) { return f1(q[0] + o) + ' ' + f1(q[1] - o); }).join('L') + 'Z" class="fg-wire faint" fill="none"/>';
    }
    var dc = 'M' + pts.map(function (q) { return f1(q[0]) + ' ' + f1(q[1]); }).join('L') + 'Z';
    g += '<path d="' + dc + '" class="fg-loopfill"/><path d="' + dc + '" class="fg-wire thickish" fill="none"/>';
    g += T(cx - dx - 12, cy + 28, sym('a'), 'fg-txt sm', 'end') + T(cx + dx * 0.5 + 4, cy + hh - dy * 0.5 + 20, sym('b'), 'fg-txt sm', 'start');
    // axis, rotation arrow, slip rings and load
    var yr = 318;
    g += '<line x1="' + cx + '" y1="30" x2="' + cx + '" y2="' + (yr + 22) + '" class="fg-ext dash"/>';
    g += '<path d="M' + (cx - 34) + ' 40A34 10 0 1 0 ' + (cx + 30) + ' 34" class="fg-vec" marker-end="url(#' + id + '-ah)"/>' +
         T(cx + 44, 36, sym('f', '', ' = ' + p.f + ' rev/s'), 'fg-txt sm', 'start');
    g += '<ellipse cx="' + cx + '" cy="' + yr + '" rx="16" ry="5" class="fg-wire"/><ellipse cx="' + cx + '" cy="' + (yr + 16) + '" rx="16" ry="5" class="fg-wire"/>';
    g += wire([[cx + 16, yr], [cx + 150, yr]]) + wire([[cx + 16, yr + 16], [cx + 120, yr + 16], [cx + 120, yr + 60], [cx + 280, yr + 60], [cx + 280, yr]]) + wire([[cx + 150, yr], [cx + 180, yr]]);
    g += resH(cx + 180, cx + 280, yr, 'load', false);
    g += T(60, yr + 10, sym('N', '', ' = ' + p.N + ' turns'), 'fg-txt sm', 'start') + T(60, yr + 34, sym('a', '', ' = ' + p.a + ' cm, ') + sym('b', '', ' = ' + p.b + ' cm'), 'fg-txt sm', 'start') +
         T(60, yr + 58, 'slip rings to the load', 'fg-txt sm muted', 'start');
    return frame(id, W, H, g, 'A rectangular coil of ' + p.N + ' turns, ' + p.a + ' cm by ' + p.b + ' cm, turning at ' + p.f + ' revolutions per second about a vertical axis between the poles of a magnet; slip rings connect it to a load.');
  }

  /* 13.4 solenoid seen end-on, with the outer coil */
  function figSolenoid13(p, c, idp) {
    var id = idp || ('f' + (++uid)), W = 760, H = 400, cx = 230, cy = 200, g = '';
    var s = 165 / Math.max(p.rc, p.r3), Rs = p.R * s, rc = p.rc * s, up = p.sd > 0;
    g += '<circle cx="' + cx + '" cy="' + cy + '" r="' + f1(Rs) + '" class="fg-region"/>';
    for (var x = cx - Rs; x <= cx + Rs; x += 22) for (var y = cy - Rs; y <= cy + Rs; y += 22) if (Math.hypot(x - cx, y - cy) < Rs - 6 && Math.hypot(x - (cx + p.r1 * s * Math.cos(0.55)), y - (cy - p.r1 * s * Math.sin(0.55))) > 16) g += bMark(x, y, !up, 4);
    g += '<circle cx="' + cx + '" cy="' + cy + '" r="' + f1(Rs) + '" class="fg-winding thick" fill="none"/>';
    g += '<circle cx="' + cx + '" cy="' + cy + '" r="' + f1(rc) + '" class="fg-wire" fill="none"/><circle cx="' + cx + '" cy="' + cy + '" r="' + f1(rc + 4) + '" class="fg-wire faint" fill="none"/>';
    // current arrow on the solenoid
    var a0 = 100 * PI / 180, a1 = (up ? 140 : 60) * PI / 180, rr = Rs + 12;
    g += '<path d="M' + f1(cx + rr * Math.cos(a0)) + ' ' + f1(cy - rr * Math.sin(a0)) + 'A' + f1(rr) + ' ' + f1(rr) + ' 0 0 ' + (up ? 0 : 1) + ' ' + f1(cx + rr * Math.cos(a1)) + ' ' + f1(cy - rr * Math.sin(a1)) + '" class="fg-ivec" marker-end="url(#' + id + '-ah)"/>';
    g += T(cx + rr * Math.cos(1.2) + 8, cy - rr * Math.sin(1.2) - 6, sym('I'), 'fg-txt sm', 'start');
    // points
    var t1 = 0.55, t3 = -0.45, P1 = [cx + p.r1 * s * Math.cos(t1), cy - p.r1 * s * Math.sin(t1)], P3 = [cx + p.r3 * s * Math.cos(t3), cy - p.r3 * s * Math.sin(t3)];
    g += dot(P1[0], P1[1], 4.5) + T(P1[0] + 9, P1[1] - 6, p.r1 + ' cm', 'fg-txt sm', 'start') + dot(P3[0], P3[1], 4.5) + T(P3[0] + 9, P3[1] + 16, p.r3 + ' cm', 'fg-txt sm', 'start');
    g += radial(id, cx, cy, Rs, 215, Math.max(p.rc, p.r3) * s + 18, sym('R'));
    var lx = 470, ly = 80;
    g += T(lx, ly, 'seen from above, looking down the axis', 'fg-txt sm muted', 'start') +
         T(lx, ly + 30, sym('R', '', ' = ' + p.R + ' cm, ') + sym('n', '', ' = ' + p.n + ' /m'), 'fg-txt', 'start') +
         T(lx, ly + 58, 'd' + sym('I') + '/d' + sym('t') + ' = ' + p.beta + ' A/s', 'fg-txt', 'start') +
         T(lx, ly + 86, 'outer coil: ' + p.N2 + ' turns, ' + p.rc + ' cm', 'fg-txt', 'start') +
         T(lx, ly + 124, (up ? '⊙' : '⊗') + ' solenoid’s field (growing)', 'fg-txt sm', 'start') +
         T(lx, ly + 148, 'dots: points for parts (b) and (c)', 'fg-txt sm muted', 'start');
    return frame(id, W, H, g, 'A solenoid of radius ' + p.R + ' cm seen end-on, its current ' + (up ? 'counterclockwise' : 'clockwise') + ', with an outer coil of radius ' + p.rc + ' cm around it and points at ' + p.r1 + ' cm and ' + p.r3 + ' cm from the axis.');
  }

  /* 13.5 battery, switch, R1, then R2 parallel with L */
  function figLR(p, c, idp) {
    var id = idp || ('f' + (++uid)), W = 760, H = 340, xl = 140, xm = 450, xr = 610, yt = 80, yb = 280, g = '';
    g += batV(xl, yt, yb, true, p.V0 + ' V', true);
    g += swH(xl, xl + 120, yt, 'switch') + resH(xl + 120, xm, yt, sym('R', '1', ' = ' + p.R1 + ' Ω'));
    g += wire([[xm, yt], [xr, yt]]) + node(xm, yt) + node(xm, yb);
    g += resV(xm, yt, yb, sym('R', '2', ' = ' + p.R2 + ' Ω'), true) + indV(xr, yt, yb, sym('L', '', ' = ' + p.LmH + ' mH'));
    g += wire([[xr, yb], [xl, yb]]);
    return frame(id, W, H, g, 'A ' + p.V0 + ' V battery, a switch and resistor R1 in series with resistor R2 and an inductor that are in parallel with each other.');
  }

  /* 13.6 a charged capacitor, a switch and an inductor */
  function figLC(p, c, idp) {
    var id = idp || ('f' + (++uid)), W = 760, H = 320, xl = 240, xr = 520, yt = 80, yb = 260, g = '';
    g += capV(xl, yt, yb, p.CuF + ' µF', true) + T(xl + 28, (yt + yb) / 2 - 10, '+', 'fg-txt sm', 'start') + T(xl + 28, (yt + yb) / 2 + 22, '−', 'fg-txt sm', 'start');
    g += swH(xl, xr, yt, 'closes at t = 0') + indV(xr, yt, yb, p.LmH + ' mH') + wire([[xr, yb], [xl, yb]]);
    g += T(xl - 28, (yt + yb) / 2 + 30, 'charged to ' + p.V0 + ' V', 'fg-txt sm muted', 'end');
    return frame(id, W, H, g, 'A ' + p.CuF + ' microfarad capacitor charged to ' + p.V0 + ' V, a switch, and a ' + p.LmH + ' millihenry inductor in a loop.');
  }

  /* ---------- unit 13 worked-solution graphs ---------- */
  function solRail(p, c, idp) {
    var id = idp || ('f' + (++uid)), tmax = Math.max(4 * c.tau, p.t1 * 1.4), ser = [];
    for (var i = 0; i <= 200; i++) { var t = tmax * i / 200; ser.push([t, p.v0 * Math.exp(-t / c.tau)]); }
    return plot(id, {
      xmin: 0, xmax: tmax, ymin: 0, ymax: p.v0 * 1.15, xlabel: 't (s)', ylabel: 'v (m/s)', series: [ser],
      marks: [{ x: c.tau, y: p.v0 / Math.E, label: 't = τ: 37%', dy: -12 }, { x: p.t1, y: c.v1, label: 't = ' + p.t1 + ' s', dy: 22 }],
      aria: 'Graph of the bar’s speed falling exponentially from ' + p.v0 + ' m/s toward zero.'
    });
  }
  function solSolenoid13(p, c, idp) {
    var id = idp || ('f' + (++uid)), rmax = Math.max(p.r3, p.rc) * 1.25, ser = [];
    for (var i = 1; i <= 240; i++) { var r = rmax * i / 240; ser.push([r, c.E(r / 100) * 1000]); }
    ser.unshift([0, 0]);
    return plot(id, {
      xmin: 0, xmax: rmax, ymin: 0, ymax: c.dB * c.R / 2 * 1000 * 1.2, xlabel: 'r (cm)', ylabel: 'E (mV/m)', series: [ser],
      regions: [[0, p.R]], vlabels: [{ x: p.R, label: 'R' }],
      marks: [{ x: p.r1, y: c.E1 * 1000, label: 'b)', dy: -12 }, { x: p.r3, y: c.E3 * 1000, label: 'c)', dy: -12 }],
      aria: 'Graph of the induced electric field versus distance from the axis: rising linearly inside the solenoid, peaking at its radius, and falling as one over r outside.'
    });
  }
  function solLR(p, c, idp) {
    var id = idp || ('f' + (++uid)), t1 = 5 * c.tauCl, t2 = 5 * c.tauOp, ser = [], i;
    for (i = 0; i <= 100; i++) { var t = t1 * i / 100; ser.push([t * 1000, c.iL * (1 - Math.exp(-t / c.tauCl))]); }
    var top = ser[100][1];
    for (i = 0; i <= 120; i++) { var u = t2 * i / 120; ser.push([(t1 + u) * 1000, top * Math.exp(-u / c.tauOp)]); }
    return plot(id, {
      xmin: 0, xmax: (t1 + t2) * 1000, ymin: 0, ymax: c.iL * 1.2, xlabel: 't (ms)', ylabel: 'inductor current (A)', series: [ser],
      vlabels: [{ x: t1 * 1000, label: 'switch opened' }],
      marks: [{ x: (t1 + c.tg) * 1000, y: top * p.g, label: Math.round(p.g * 100) + '%', dy: -12 }],
      aria: 'Graph of the inductor current: rising to its steady value while the switch is closed, then decaying after the switch is opened.'
    });
  }
  function solLC(p, c, idp) {
    var id = idp || ('f' + (++uid)), uC = [], uL = [], i;
    for (i = 0; i <= 240; i++) {
      var t = c.T * i / 240, q = c.Q0 * Math.cos(c.w * t), cur = c.Q0 * c.w * Math.sin(c.w * t);
      uC.push([t * 1000, q * q / (2 * c.C) * 1000]); uL.push([t * 1000, 0.5 * c.L * cur * cur * 1000]);
    }
    return plot(id, {
      xmin: 0, xmax: c.T * 1000, ymin: 0, ymax: c.U0 * 1000 * 1.2, xlabel: 't (ms)', ylabel: 'energy (mJ)', series: [uC, { pts: uL, cls: 'alt' }],
      hlines: [{ y: c.U0 * 1000, label: 'total' }],
      marks: [{ x: c.te * 1000, y: c.U0 / 2 * 1000, label: 'equal: t = T/8', dy: -12 }, { x: 0, y: c.U0 * 1000, label: 'capacitor', dx: 10, dy: 22 }, { x: c.T / 4 * 1000, y: c.U0 * 1000, label: 'inductor (dashed)', dy: 22 }],
      aria: 'Graph of the capacitor’s and the inductor’s energies over one period: they trade places twice per period, and are equal at an eighth of a period.'
    });
  }

  /* ---------- registry ---------- */
  var problem = {
    'u8-zero-field': figZeroField, 'u8-rod': figRod, 'u8-sphere': figSphere, 'u8-coax': figCoax, 'u8-flux-disk': figFluxDisk,
    'u8-shell': figShell, 'u8-arc': figArc,
    'u9-assemble': figAssemble, 'u9-ring-axis': figRingAxis, 'u9-rod-potential': figRodV, 'u9-v-graph': figVGraph,
    'u9-two-spheres': figTwoSpheres, 'u9-sphere-probe': figSphereProbe,
    'u10-two-spheres': figTwoSpheresWire, 'u10-sphere-shell': figSphereShell, 'u10-slab': figSlab, 'u10-coax': figCoax10,
    'u10-battery-slab': figBatterySlab, 'u10-graded': figGraded,
    'u11-tapered': figTapered, 'u11-network': figNetwork, 'u11-kirchhoff': figKirchhoff, 'u11-rc-charge': figRcCharge,
    'u11-rc-network': figRcNetwork, 'u11-power': figPower,
    'u12-mass-spec': figMassSpec, 'u12-helix': figHelix, 'u12-sector': figSector, 'u12-two-wires': figTwoWires,
    'u12-coax': figCoax12, 'u12-toroid': figToroid,
    'u13-loop-wire': figLoopWire, 'u13-rail': figRail, 'u13-generator': figGenerator, 'u13-solenoid': figSolenoid13,
    'u13-lr': figLR, 'u13-lc': figLC
  };
  var solution = { 'u8-sphere': solSphere, 'u8-coax': solCoax, 'u8-shell': solShell,
    'u9-ring-axis': solRingAxis, 'u9-v-graph': solVGraph, 'u9-sphere-probe': solSphereProbe,
    'u10-sphere-shell': solSphereShell, 'u10-coax': solCoax10, 'u10-graded': solGraded,
    'u11-rc-charge': solRcCharge, 'u11-rc-network': solRcNetwork, 'u11-power': solPower,
    'u12-mass-spec': solMassSpec, 'u12-coax': solCoax12,
    'u13-rail': solRail, 'u13-solenoid': solSolenoid13, 'u13-lr': solLR, 'u13-lc': solLC };

  /** Decorative figure for the sign-in screen: two charges and their field lines, nothing to solve. */
  function hero(seed) {
    var rng = Engine.makeRng('hero' + (seed || ''));
    var p = { dcm: 34, hcm: 16, QL: rng.step(3, 6, 1), QR: rng.step(1.5, 2.5, 0.5), sgn: 1 };
    var c = { qL: p.QL * 1e-6, qR: -p.QR * 1e-6 };
    return figZeroField(p, c, 'hero');
  }

  return { problem: problem, solution: solution, hero: hero };
});
