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
    var W = 760, H = 320, L = 76, Rm = 28, Tm = 24, B = 54, w = W - L - Rm, h = H - Tm - B;
    var X = function (x) { return L + (x - o.xmin) / (o.xmax - o.xmin) * w; };
    var Y = function (y) { return Tm + (o.ymax - y) / (o.ymax - o.ymin) * h; };
    var g = '';
    niceTicks(o.ymin, o.ymax, 5).forEach(function (t) {
      g += '<line x1="' + L + '" y1="' + f1(Y(t)) + '" x2="' + (L + w) + '" y2="' + f1(Y(t)) + '" class="fg-tickgrid' + (t === 0 ? ' zero' : '') + '"/>' + T(L - 10, Y(t) + 5, fmtTick(t), 'fg-txt sm', 'end');
    });
    niceTicks(o.xmin, o.xmax, 7).forEach(function (t) {
      g += '<path d="M' + f1(X(t)) + ' ' + (Tm + h) + 'v6" class="fg-ink"/>' + T(X(t), Tm + h + 24, fmtTick(t), 'fg-txt sm', 'middle');
    });
    g += '<path d="M' + L + ' ' + Tm + 'V' + (Tm + h) + 'H' + (L + w) + '" class="fg-axis"/>';
    g += T(L + w, H - 8, o.xlabel, 'fg-txt', 'end') + '<text transform="translate(18 ' + (Tm + h / 2) + ') rotate(-90)" class="fg-txt" text-anchor="middle">' + o.ylabel + '</text>';
    (o.regions || []).forEach(function (r) { g += '<rect x="' + f1(X(r[0])) + '" y="' + Tm + '" width="' + f1(X(r[1]) - X(r[0])) + '" height="' + h + '" class="fg-region"/>'; });
    (o.series || []).forEach(function (sr) {
      var d = ''; sr.forEach(function (pt, i) { d += (i ? 'L' : 'M') + f1(X(pt[0])) + ' ' + f1(Y(pt[1])); });
      g += '<path d="' + d + '" class="fg-fn"/>';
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

  /* ---------- registry ---------- */
  var problem = {
    'u8-zero-field': figZeroField, 'u8-rod': figRod, 'u8-sphere': figSphere, 'u8-coax': figCoax, 'u8-flux-disk': figFluxDisk,
    'u8-shell': figShell, 'u8-arc': figArc
  };
  var solution = { 'u8-sphere': solSphere, 'u8-coax': solCoax, 'u8-shell': solShell };

  /** Decorative figure for the sign-in screen: two charges and their field lines, nothing to solve. */
  function hero(seed) {
    var rng = Engine.makeRng('hero' + (seed || ''));
    var p = { dcm: 34, hcm: 16, QL: rng.step(3, 6, 1), QR: rng.step(1.5, 2.5, 0.5), sgn: 1 };
    var c = { qL: p.QL * 1e-6, qR: -p.QR * 1e-6 };
    return figZeroField(p, c, 'hero');
  }

  return { problem: problem, solution: solution, hero: hero };
});
