/* engine.js — seeded randomness, number parsing, and grading.
 * Pure JavaScript with no DOM access, so the same file runs in the browser,
 * in Node (tests), and could later run inside Apps Script for server-side grading.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Engine = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /* ---------- Physical constants (SI) ---------- */
  var CONST = {
    EPS0: 8.8541878128e-12,        // C^2 / (N m^2)
    K: 8.9875517923e9,             // N m^2 / C^2  (= 1 / 4 pi eps0)
    E: 1.602176634e-19,            // C
    ME: 9.1093837015e-31,          // kg
    MP: 1.67262192369e-27,         // kg
    MU0: 1.25663706212e-6,         // T m / A
    U: 1.66053906660e-27           // kg (atomic mass unit)
  };

  /* ---------- Seeded RNG (cyrb128 hash -> sfc32) ---------- */
  function cyrb128(str) {
    var h1 = 1779033703, h2 = 3144134277, h3 = 1013904242, h4 = 2773480762;
    for (var i = 0, k; i < str.length; i++) {
      k = str.charCodeAt(i);
      h1 = h2 ^ Math.imul(h1 ^ k, 597399067);
      h2 = h3 ^ Math.imul(h2 ^ k, 2869860233);
      h3 = h4 ^ Math.imul(h3 ^ k, 951274213);
      h4 = h1 ^ Math.imul(h4 ^ k, 2716044179);
    }
    h1 = Math.imul(h3 ^ (h1 >>> 18), 597399067);
    h2 = Math.imul(h4 ^ (h2 >>> 22), 2869860233);
    h3 = Math.imul(h1 ^ (h3 >>> 17), 951274213);
    h4 = Math.imul(h2 ^ (h4 >>> 19), 2716044179);
    return [(h1 ^ h2 ^ h3 ^ h4) >>> 0, (h2 ^ h1) >>> 0, (h3 ^ h1) >>> 0, (h4 ^ h1) >>> 0];
  }

  function sfc32(a, b, c, d) {
    return function () {
      a >>>= 0; b >>>= 0; c >>>= 0; d >>>= 0;
      var t = (a + b) | 0;
      a = b ^ (b >>> 9);
      b = (c + (c << 3)) | 0;
      c = (c << 21) | (c >>> 11);
      d = (d + 1) | 0;
      t = (t + d) | 0;
      c = (c + t) | 0;
      return (t >>> 0) / 4294967296;
    };
  }

  function decimalsOf(step) {
    var s = String(step);
    if (s.indexOf('e-') > -1) return parseInt(s.split('e-')[1], 10);
    var i = s.indexOf('.');
    return i < 0 ? 0 : s.length - i - 1;
  }

  /** Make a reproducible random generator from any string seed. */
  function makeRng(seed) {
    var h = cyrb128(String(seed));
    var next = sfc32(h[0], h[1], h[2], h[3]);
    for (var i = 0; i < 12; i++) next(); // warm up
    var rng = {
      next: next,
      /** continuous uniform in [a, b) */
      range: function (a, b) { return a + (b - a) * next(); },
      /** integer in [a, b] inclusive */
      int: function (a, b) { return a + Math.floor(next() * (b - a + 1)); },
      /** value on a grid: min, min+step, ..., max (keeps numbers "clean", e.g. 4.5 uC) */
      step: function (min, max, step) {
        var n = Math.round((max - min) / step);
        var v = min + step * rng.int(0, n);
        return +v.toFixed(decimalsOf(step) + 1);
      },
      pick: function (arr) { return arr[Math.floor(next() * arr.length)]; },
      sign: function () { return next() < 0.5 ? -1 : 1; },
      shuffle: function (arr) {
        var a = arr.slice();
        for (var i = a.length - 1; i > 0; i--) {
          var j = Math.floor(next() * (i + 1));
          var t = a[i]; a[i] = a[j]; a[j] = t;
        }
        return a;
      }
    };
    return rng;
  }

  /** One student, one problem -> one reproducible seed. */
  function seedFor(studentKey, problemId, salt) {
    return [String(studentKey).trim().toLowerCase(), problemId, salt || ''].join('|');
  }

  /* ---------- Parsing what a student types ---------- */
  /** Returns a number, or NaN. Accepts 3.2e-6, 3.2x10^-6, 3.2 × 10^(-6), -4.5, .5, 1,234.5 */
  function parseNumber(raw) {
    if (raw === null || raw === undefined) return NaN;
    var s = String(raw).trim();
    if (!s) return NaN;
    s = s.replace(/[−–—]/g, '-')       // unicode minus / dashes
         .replace(/[·⋅×]/g, 'x')       // dot / times
         .replace(/⁻/g, '-')                     // superscript minus
         .replace(/[⁰¹²³⁴-⁹]/g, function (c) {
           return '0123456789'['⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(c)];
         });
    if (/^[+-]?\d{1,3}(,\d{3})+(\.\d+)?$/.test(s)) s = s.replace(/,/g, '');
    // a x 10^b  (also "a*10^b", "a 10^b", "a x 10**b")
    var m = s.match(/^([+-]?(?:\d+\.?\d*|\.\d+))\s*(?:[xX*]\s*)?10\s*(?:\^|\*\*)?\s*\(?\s*([+-]?\d+)\s*\)?$/);
    if (m && /[xX*]|10\s*(\^|\*\*)/.test(s)) return parseFloat(m[1]) * Math.pow(10, parseInt(m[2], 10));
    if (/^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/.test(s)) return parseFloat(s);
    return NaN;
  }

  /* ---------- Grading ---------- */
  var DEFAULTS = { tolerance: 0.02 };

  function close(a, b, tol, absTol) {
    var d = Math.abs(a - b);
    return d <= Math.max(Math.abs(b) * tol, absTol || 0);
  }

  /**
   * Grade one part.
   * part.answer(params) returns the SI answer; part.scale converts SI -> the unit shown in the box.
   * Optional: part.tol (relative), part.absTol (in box units), part.traps(params) -> [{value, msg}] (SI values)
   * Returns { status: 'correct' | 'wrong' | 'invalid', msg, value, expected }
   */
  function gradeNumeric(part, params, raw, opts) {
    opts = opts || {};
    var tol = part.tol != null ? part.tol : (opts.tolerance != null ? opts.tolerance : DEFAULTS.tolerance);
    var scale = part.scale || 1;
    var v = parseNumber(raw);
    var expSI = part.answer(params);
    var expected = expSI / scale;
    if (!isFinite(v)) {
      return { status: 'invalid', value: NaN, expected: expected,
        msg: 'Enter a number only. Scientific notation such as 3.2e-6 or 3.2x10^-6 is fine; the unit is printed next to the box.' };
    }
    var absTol = part.absTol || 0;
    if (close(v, expected, tol, absTol)) {
      return { status: 'correct', value: v, expected: expected, msg: 'Correct.' };
    }

    // 1. problem-specific common mistakes
    var traps = part.traps ? part.traps(params) : [];
    for (var i = 0; i < traps.length; i++) {
      var tv = traps[i].value / scale;
      if (!isFinite(tv) || close(tv, expected, 2.5 * Math.max(tol, 0.02), absTol)) continue;   // for these numbers the mistake lands on the answer: say nothing
      if (close(v, tv, Math.max(tol, 0.02), absTol)) {
        return { status: 'wrong', value: v, expected: expected, msg: traps[i].msg };
      }
    }

    // 2. generic diagnostics (never reveal the number itself)
    if (expected !== 0 && close(v, -expected, tol, absTol) && !part.signless) {
      return { status: 'wrong', value: v, expected: expected,
        msg: 'The size is right but the sign is not. Recheck your direction or sign convention.' };
    }
    if (scale !== 1 && close(v, expSI, tol, absTol)) {
      return { status: 'wrong', value: v, expected: expected,
        msg: 'It looks like you answered in base SI units. This box expects the unit shown beside it, so convert before entering.' };
    }
    var ratio = Math.abs(v / expected);
    for (var p = 1; p <= 9; p++) {
      if (close(ratio, Math.pow(10, p), 0.03) || close(ratio, Math.pow(10, -p), 0.03)) {
        return { status: 'wrong', value: v, expected: expected,
          msg: 'Your answer is off by a power of ten. Check unit prefixes (c, m, µ, n) and any exponent you entered.' };
      }
    }
    if (close(ratio, 2, 0.02) || close(ratio, 0.5, 0.02)) {
      return { status: 'wrong', value: v, expected: expected, msg: 'Off by a factor of 2. Check how you handled a radius or diameter, or a symmetry argument.' };
    }
    if (close(ratio, Math.PI, 0.02) || close(ratio, 1 / Math.PI, 0.02) ||
        close(ratio, 4 * Math.PI, 0.02) || close(ratio, 1 / (4 * Math.PI), 0.02) ||
        close(ratio, 2 * Math.PI, 0.02) || close(ratio, 1 / (2 * Math.PI), 0.02)) {
      return { status: 'wrong', value: v, expected: expected, msg: 'Off by a factor of π, 2π, or 4π. Check whether you used k or ε₀, and the symmetry of your Gaussian surface or integral.' };
    }
    if (close(v, expected, 0.1, absTol)) {
      return { status: 'wrong', value: v, expected: expected,
        msg: 'Close. Your approach is probably right, but rounding or a constant is pulling you outside the tolerance. Carry extra digits until the last step.' };
    }
    return { status: 'wrong', value: v, expected: expected, msg: 'Not yet. Recheck your setup before the arithmetic.' };
  }


  /* =====================================================================
   * Symbolic answers ("in terms of Q, a, r and ε₀")
   * A small, safe parser (no eval). Two expressions are judged equal if they
   * agree at many random values of the variables.
   * ===================================================================== */
  var FUNCS = { sqrt: Math.sqrt, ln: Math.log, log: function (x) { return Math.log(x) / Math.LN10; }, exp: Math.exp,
    sin: Math.sin, cos: Math.cos, tan: Math.tan, asin: Math.asin, acos: Math.acos, atan: Math.atan, abs: Math.abs };
  var FUNC_ALIASES = { arcsin: 'asin', arccos: 'acos', arctan: 'atan' };
  var VAR_TEX = { eps0: '\\varepsilon_0', pi: '\\pi', lambda: '\\lambda', rho0: '\\rho_0', rho: '\\rho', sigma: '\\sigma',
    theta: '\\theta', theta0: '\\theta_0', alpha: '\\alpha', beta: '\\beta', mu0: '\\mu_0', omega: '\\omega',
    kappa: '\\kappa', kappa1: '\\kappa_1', kappa2: '\\kappa_2' };
  var VAR_NICE = { eps0: 'ε₀', pi: 'π', lambda: 'λ', rho0: 'ρ₀', rho: 'ρ', sigma: 'σ', theta: 'θ', theta0: 'θ₀', alpha: 'α', beta: 'β', mu0: 'μ₀', omega: 'ω', kappa: 'κ', kappa1: 'κ₁', kappa2: 'κ₂' };
  var VAR_TYPE = { eps0: 'eps0', pi: 'pi', lambda: 'lambda', rho0: 'rho0', sigma: 'sigma', theta: 'theta', theta0: 'theta0', alpha: 'alpha', beta: 'beta', mu0: 'mu0', kappa: 'kappa', kappa1: 'kappa1', kappa2: 'kappa2' };
  function varTeX(n) { return VAR_TEX[n] || n.replace(/^([A-Za-z]+)(\d+)$/, '$1_{$2}'); }
  function varNice(n) { return VAR_NICE[n] || n; }
  /** How to type a variable, for the help line under the box. */
  function varTyped(n) { return VAR_TYPE[n] || n; }

  /** Turn what a student typed into plain ASCII the tokenizer understands. */
  function normalizeExpr(raw) {
    var SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹', SUB = '₀₁₂₃₄₅₆₇₈₉';
    var s = String(raw == null ? '' : raw);
    s = s.replace(/[−–—]/g, '-').replace(/[·⋅×∙]/g, '*').replace(/÷/g, '/')
         .replace(/\*\*/g, '^').replace(/[\[{]/g, '(').replace(/[\]}]/g, ')')
         .replace(/[εϵ]\s*[₀0o]/g, 'eps0').replace(/[εϵ]/g, 'eps').replace(/π/g, 'pi').replace(/λ/g, 'lambda')
         .replace(/ρ/g, 'rho').replace(/σ/g, 'sigma').replace(/θ/g, 'theta').replace(/α/g, 'alpha').replace(/β/g, 'beta').replace(/[µμ]/g, 'mu').replace(/ω/g, 'omega').replace(/[κϰ]/g, 'kappa')
         .replace(/√/g, 'sqrt');
    s = s.replace(/[\u2080-\u2089]/g, function (c) { return String(SUB.indexOf(c)); });
    s = s.replace(/\u207b?[\u2070\u00b9\u00b2\u00b3\u2074-\u2079]+/g, function (m) {
      var neg = m.charAt(0) === '⁻', d = (neg ? m.slice(1) : m).split('').map(function (c) { return SUP.indexOf(c); }).join('');
      return '^' + (neg ? '(-' + d + ')' : d);
    });
    s = s.replace(/([A-Za-z])_\(([A-Za-z0-9]+)\)/g, '$1$2').replace(/([A-Za-z])_([A-Za-z0-9]+)/g, '$1$2');   // eps_0, rho_(0), r_1
    return s.trim();
  }

  /** k means 1/(4πε₀), except where it would be read as kappa (a dielectric constant) */
  function coulombK(vars) { return vars.indexOf('eps0') >= 0 && vars.indexOf('k') < 0 && !vars.some(function (v) { return /^kappa/.test(v); }); }
  /** Names a student may type for a part, longest first, mapped to the canonical variable. */
  function nameTable(vars) {
    var t = {}; vars.forEach(function (v) { t[v] = v; });
    t.pi = 'pi';
    if (vars.indexOf('eps0') >= 0) {
      ['epsilon0', 'epsilono', 'epsilonnaught', 'epsnaught', 'epso', 'eps', 'epsilon', 'e0'].forEach(function (a) { if (!t[a] && vars.indexOf(a) < 0) t[a] = 'eps0'; });
      if (coulombK(vars)) t.k = 'k';
    }
    if (vars.indexOf('rho0') >= 0) ['rhoo', 'rhonaught'].forEach(function (a) { t[a] = 'rho0'; });
    Object.keys(FUNCS).forEach(function (f) { t[f] = '#' + f; });
    Object.keys(FUNC_ALIASES).forEach(function (f) { t[f] = '#' + FUNC_ALIASES[f]; });
    return t;
  }

  function ExprError(msg) { this.msg = msg; }

  function tokenize(s, vars) {
    var table = nameTable(vars), names = Object.keys(table).sort(function (a, b) { return b.length - a.length; });
    var eIsVar = vars.indexOf('e') >= 0, toks = [], i = 0;
    if (s.indexOf('=') >= 0) throw new ExprError('Enter only the expression, without “E =” or anything else in front of it.');
    while (i < s.length) {
      var ch = s.charAt(i);
      if (/\s/.test(ch)) { i++; continue; }
      if (/[0-9.]/.test(ch)) {
        var m = s.slice(i).match(eIsVar ? /^(\d+\.?\d*|\.\d+)/ : /^(\d+\.?\d*|\.\d+)([eE][+-]?\d+(?![A-Za-z0-9]))?/);
        if (!m) throw new ExprError('I could not read the number near “' + s.slice(i, i + 6) + '”.');
        toks.push({ t: 'num', v: parseFloat(m[0]), s: m[0] }); i += m[0].length; continue;
      }
      if (/[A-Za-z]/.test(ch)) {
        var run = s.slice(i).match(/^[A-Za-z][A-Za-z0-9]*/)[0], j = 0;
        while (j < run.length) {
          var rest = run.slice(j), hit = null;
          for (var k = 0; k < names.length; k++) { if (rest.indexOf(names[k]) === 0) { hit = names[k]; break; } }
          if (!hit && rest.length) {                    // a longer name in the wrong case: v0 for V0, when that is unambiguous
            var low = rest.toLowerCase(), cands = names.filter(function (nm) { return nm.length > 1 && low.indexOf(nm.toLowerCase()) === 0; });
            if (cands.length && cands.filter(function (nm) { return nm.length === cands[0].length; }).length === 1) { hit = rest.slice(0, cands[0].length); table[hit] = table[cands[0]]; }
          }
          if (!hit && rest.length) {                    // a lone letter in the wrong case: Q for q, when that is unambiguous
            var c0 = rest.charAt(0), other = c0 === c0.toUpperCase() ? c0.toLowerCase() : c0.toUpperCase();
            if (table[other] && !table[c0] && /[A-Za-z]/.test(c0)) hit = c0, table[c0] = table[other];
          }
          if (!hit) {
            var bad = rest.match(/^[A-Za-z]+/);
            throw new ExprError('“' + (bad ? bad[0] : rest) + '” is not one of the symbols for this part. ' + symbolHelp(vars));
          }
          var target = table[hit];
          j += hit.length;
          if (target.charAt(0) !== '#' && /^[0-9]/.test(run.slice(j))) {
            throw new ExprError('Write powers with ^, for example ' + hit + '^' + run.slice(j).match(/^[0-9]+/)[0] + '. If you meant multiplication, put a * or a space between them.');
          }
          toks.push(target.charAt(0) === '#' ? { t: 'fn', n: target.slice(1), s: hit } : { t: 'id', n: target, s: hit });
        }
        i += run.length; continue;
      }
      if ('+-*/^()'.indexOf(ch) >= 0) { toks.push({ t: ch === '(' || ch === ')' ? ch : 'op', v: ch }); i++; continue; }
      if (ch === ',') throw new ExprError('Leave out commas. Use * or a space between factors.');
      if (ch === '=') throw new ExprError('Enter only the expression, without “E =” in front.');
      throw new ExprError('The character “' + ch.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;') + '” is not allowed here.');
    }
    if (!toks.length) throw new ExprError('Enter an expression.');
    return toks;
  }

  /** Recursive-descent parser. tight=true makes implied multiplication bind before * and / (a/bc = a/(bc)). */
  function parseTokens(toks, tight) {
    var i = 0;
    function peek() { return toks[i]; }
    function isOp(v) { var t = toks[i]; return t && t.t === 'op' && t.v === v; }
    function startsPrimary() { var t = toks[i]; return t && (t.t === 'num' || t.t === 'id' || t.t === 'fn' || t.t === '('); }
    function expr() {
      var a = term();
      while (isOp('+') || isOp('-')) { var o = toks[i++].v; var b = term(); a = { k: o === '+' ? 'add' : 'sub', a: a, b: b }; }
      return a;
    }
    function term() {
      var a = tight ? implicitChain() : unary();
      for (;;) {
        if (isOp('*')) { i++; a = { k: 'mul', a: a, b: tight ? implicitChain() : unary() }; }
        else if (isOp('/')) { i++; a = { k: 'div', a: a, b: tight ? implicitChain() : unary() }; }
        else if (!tight && startsPrimary()) { a = { k: 'mul', a: a, b: power(), imp: true }; }
        else return a;
      }
    }
    function implicitChain() {
      var a = unary();
      while (startsPrimary()) a = { k: 'mul', a: a, b: power(), imp: true };
      return a;
    }
    function unary() {
      if (isOp('-')) { i++; return { k: 'neg', a: unary() }; }
      if (isOp('+')) { i++; return unary(); }
      return power();
    }
    function power() {
      var base = primary();
      if (isOp('^')) { i++; return { k: 'pow', a: base, b: unary() }; }
      return base;
    }
    function primary() {
      var t = peek();
      if (!t) throw new ExprError('The expression ends too soon.');
      if (t.t === 'num') { i++; return { k: 'num', v: t.v, s: t.s }; }
      if (t.t === 'id') { i++; return { k: 'var', n: t.n }; }
      if (t.t === 'fn') {
        i++;
        if (!peek() || peek().t !== '(') throw new ExprError('Put the input of ' + t.n + ' in parentheses, for example ' + t.n + '(2).');
        i++; var arg = expr();
        if (!peek() || peek().t !== ')') throw new ExprError('A closing parenthesis is missing.');
        i++; return { k: 'fn', n: t.n, a: arg };
      }
      if (t.t === '(') {
        i++; var e = expr();
        if (!peek() || peek().t !== ')') throw new ExprError('A closing parenthesis is missing.');
        i++; return e;
      }
      if (t.t === ')') throw new ExprError('There is an extra closing parenthesis, or something is missing before it.');
      throw new ExprError('Something is missing before “' + t.v + '”.');
    }
    var tree = expr();
    if (i < toks.length) throw new ExprError(toks[i].t === ')' ? 'There is an extra closing parenthesis.' : 'I could not read the end of the expression.');
    return tree;
  }

  function parseExpr(raw, vars, tight) {
    try { return { ok: true, tree: parseTokens(tokenize(normalizeExpr(raw), vars), !!tight) }; }
    catch (e) { if (e instanceof ExprError) return { ok: false, msg: e.msg }; throw e; }
  }

  function evalTree(n, env) {
    switch (n.k) {
      case 'num': return n.v;
      case 'var': return n.n === 'pi' ? Math.PI : n.n === 'k' ? 1 / (4 * Math.PI * env.eps0) : env[n.n];
      case 'neg': return -evalTree(n.a, env);
      case 'add': return evalTree(n.a, env) + evalTree(n.b, env);
      case 'sub': return evalTree(n.a, env) - evalTree(n.b, env);
      case 'mul': return evalTree(n.a, env) * evalTree(n.b, env);
      case 'div': return evalTree(n.a, env) / evalTree(n.b, env);
      case 'pow': return Math.pow(evalTree(n.a, env), evalTree(n.b, env));
      case 'fn': return FUNCS[n.n](evalTree(n.a, env));
    }
    return NaN;
  }
  function usesVars(n, out) {
    out = out || {};
    if (n.k === 'var') out[n.n] = true;
    if (n.a) usesVars(n.a, out); if (n.b) usesVars(n.b, out);
    return out;
  }

  /* ---------- TeX preview of how an entry was read ---------- */
  var PREC = { add: 1, sub: 1, mul: 2, neg: 2, div: 4, pow: 3, num: 5, var: 5, fn: 5 };
  function numTeX(s) {
    var m = String(s).match(/^(\d+\.?\d*|\.\d+)[eE]([+-]?\d+)$/);
    return m ? m[1] + '\\times10^{' + parseInt(m[2], 10) + '}' : String(s);
  }
  function toTeX(n) {
    function wrap(c, min) { var t = toTeX(c); return PREC[c.k] < min ? '\\left(' + t + '\\right)' : t; }
    switch (n.k) {
      case 'num': return numTeX(n.s != null ? n.s : n.v);
      case 'var': return varTeX(n.n);
      case 'add': return toTeX(n.a) + '+' + wrap(n.b, 1);
      case 'sub': return toTeX(n.a) + '-' + wrap(n.b, 2);
      case 'neg': return '-' + wrap(n.a, 2);
      case 'mul': {
        var A = wrap(n.a, 2), B = wrap(n.b, 2);
        var needDot = n.b.k === 'num' || n.b.k === 'neg' || /^[0-9.]/.test(B);
        return A + (needDot ? '\\cdot ' : n.a.k === 'num' ? '' : '\\,') + B;
      }
      case 'div': return '\\dfrac{' + toTeX(n.a) + '}{' + toTeX(n.b) + '}';
      case 'pow': {
        var base = (n.a.k === 'num' && !/[eE]/.test(n.a.s || '') && n.a.v >= 0) || n.a.k === 'var' ? toTeX(n.a) : '\\left(' + toTeX(n.a) + '\\right)';
        return base + '^{' + toTeX(n.b) + '}';
      }
      case 'fn':
        if (n.n === 'sqrt') return '\\sqrt{' + toTeX(n.a) + '}';
        if (n.n === 'abs') return '\\left|' + toTeX(n.a) + '\\right|';
        return (/^(ln|log|exp|sin|cos|tan)$/.test(n.n) ? '\\' + n.n : '\\operatorname{' + n.n + '}') + '\\left(' + toTeX(n.a) + '\\right)';
    }
    return '';
  }
  /** Plain-text form of a tree, with every grouping explicit; used in the Sheet. */
  function toText(n) {
    function wrap(c, min) { var t = toText(c); return PREC[c.k] < min || c.k === 'div' ? '(' + t + ')' : t; }
    switch (n.k) {
      case 'num': return String(n.s != null ? n.s : n.v);
      case 'var': return n.n;
      case 'add': return toText(n.a) + ' + ' + wrap(n.b, 1);
      case 'sub': return toText(n.a) + ' - ' + wrap(n.b, 2);
      case 'neg': return '-' + wrap(n.a, 2);
      case 'mul': return wrap(n.a, 2) + '*' + wrap(n.b, 2);
      case 'div': return wrap(n.a, 2) + '/' + (PREC[n.b.k] >= 5 || n.b.k === 'pow' ? toText(n.b) : '(' + toText(n.b) + ')');
      case 'pow': return (n.a.k === 'var' || (n.a.k === 'num' && n.a.v >= 0) ? toText(n.a) : '(' + toText(n.a) + ')') + '^' + (n.b.k === 'num' || n.b.k === 'var' ? toText(n.b) : '(' + toText(n.b) + ')');
      case 'fn': return n.n + '(' + toText(n.a) + ')';
    }
    return '';
  }

  function symbolHelp(vars) {
    var list = vars.map(function (v) { return VAR_TYPE[v] ? varNice(v) + ' (type ' + varTyped(v) + ')' : v; });
    if (coulombK(vars)) list.push('k');
    list.push('π (type pi)');
    return 'Use: ' + list.join(', ') + '.';
  }

  /** Preview for the page: { ok, tex } or { ok:false, msg }. */
  function previewExpr(raw, vars) {
    if (!String(raw || '').trim()) return { ok: true, tex: '' };
    var r = parseExpr(raw, vars, false);
    return r.ok ? { ok: true, tex: toTeX(r.tree) } : r;
  }

  /* ---------- comparing two expressions ---------- */
  function sampleEnvs(vars, n, seed) {
    var rng = makeRng('expr|' + seed + '|' + vars.join(',')), out = [];
    for (var i = 0; i < n; i++) {
      var env = {};
      vars.forEach(function (v) { env[v] = Math.exp(rng.range(Math.log(0.55), Math.log(2.6))); });
      out.push(env);
    }
    return out;
  }
  function closeRel(a, b, tol) { return Math.abs(a - b) <= tol * Math.max(Math.abs(a), Math.abs(b), 1e-300); }
  /** 'equal' | 'zero-mismatch' | {ratios} ; refTree and stuTree are parsed trees */
  function compareTrees(refTree, stuTree, envs) {
    var rv = [], sv = [];
    for (var i = 0; i < envs.length; i++) {
      var r = evalTree(refTree, envs[i]), s = evalTree(stuTree, envs[i]);
      if (!isFinite(r)) continue;
      rv.push(r); sv.push(s);
    }
    var refZero = rv.every(function (x) { return Math.abs(x) < 1e-12; });
    if (refZero) return sv.every(function (x) { return isFinite(x) && Math.abs(x) < 1e-9; }) ? { equal: true } : { equal: false, refZero: true };
    var equal = true, bad = false;
    for (var j = 0; j < rv.length; j++) { if (!isFinite(sv[j])) bad = true; if (!(isFinite(sv[j]) && closeRel(rv[j], sv[j], 1e-7))) equal = false; }
    return { equal: equal, undefinedAt: bad, ref: rv, stu: sv };
  }
  function sameExpr(refTree, stuTree, envs) { return compareTrees(refTree, stuTree, envs).equal; }

  var FACTORS = [[2, '2'], [3, '3'], [4, '4'], [Math.PI, 'π'], [2 * Math.PI, '2π'], [4 * Math.PI, '4π'], [8 * Math.PI, '8π'],
    [Math.PI * Math.PI, 'π²'], [4 * Math.PI * Math.PI, '4π²'], [1.5, '3/2'], [4 / 3, '4/3'], [Math.SQRT2, '√2'], [Math.sqrt(3), '√3'], [16 * Math.PI * Math.PI, '16π²']];

  function powerWords_unused(v, e) {
    var nm = varNice(v), a = Math.abs(e), what;
    if (Math.abs(a - 1) < 1e-6) what = 'one factor of ' + nm;
    else if (Math.abs(a - 0.5) < 1e-6) what = 'a factor of √' + nm;
    else what = 'a factor of ' + nm + (Math.abs(a - Math.round(a)) < 1e-6 ? '^' + Math.round(a) : '^' + (+a.toFixed(2)));
    return e > 0 ? 'has ' + what + ' too many' : 'is missing ' + what;
  }

  /** Diagnose a wrong symbolic answer: which variable, or which constant factor, is off. */
  function diagnoseExpr(refTree, stuTree, vars, envs) {
    var cmp = compareTrees(refTree, stuTree, envs);
    if (cmp.refZero) return 'Not yet. Recheck your setup.';
    if (cmp.undefinedAt) return 'Your expression cannot be evaluated for some values of the variables (dividing by zero, or the square root of a negative number). Check your parentheses.';
    if (cmp.stu.every(function (x) { return Math.abs(x) < 1e-12; })) return 'Your expression works out to zero, but this quantity is not zero.';
    var ratios = cmp.ref.map(function (r, i) { return cmp.stu[i] / r; });
    var constant = ratios.every(function (x) { return closeRel(x, ratios[0], 1e-6); });
    if (constant) {
      var rho = ratios[0];
      if (closeRel(rho, -1, 1e-6)) return 'The size is right but the sign is not. Recheck the sign of the charge, or the direction you took as positive.';
      for (var f = 0; f < FACTORS.length; f++) {
        var F = FACTORS[f][0];
        if (closeRel(Math.abs(rho), F, 1e-6) || closeRel(Math.abs(rho), 1 / F, 1e-6)) {
          var extra = (FACTORS[f][1].indexOf('π') >= 0 && vars.indexOf('eps0') >= 0) ? ' Check how you converted between k and 1/(4πε₀).' : '';
          return 'Every variable appears with the right power, but the answer is off by a constant factor of ' + FACTORS[f][1] + (rho < 0 ? ', and the sign is wrong' : '') + '.' + extra;
        }
      }
      return 'Every variable appears with the right power, but the numerical factor is off' + (rho < 0 ? ', and so is the sign' : '') + '.';
    }
    // per-variable check, around one base point
    var base = envs[0], r0 = evalTree(stuTree, base) / evalTree(refTree, base), wrong = [], notes = [];
    function scaled(v, f) { var e = {}; Object.keys(base).forEach(function (k) { e[k] = base[k]; }); e[v] = base[v] * f; return e; }
    function powerIn(tree, v) {
      var f0 = evalTree(tree, base), f2 = evalTree(tree, scaled(v, 2)), f3 = evalTree(tree, scaled(v, 3));
      if (!(f0 && f2 / f0 > 0 && f3 / f0 > 0)) return null;
      var p2 = Math.log(f2 / f0) / Math.LN2, p3 = Math.log(f3 / f0) / Math.log(3);
      return Math.abs(p2 - p3) < 1e-6 ? p2 : null;
    }
    vars.forEach(function (v) {
      var r2 = evalTree(stuTree, scaled(v, 2)) / evalTree(refTree, scaled(v, 2)), r3 = evalTree(stuTree, scaled(v, 3)) / evalTree(refTree, scaled(v, 3));
      if (closeRel(r2, r0, 1e-7) && closeRel(r3, r0, 1e-7)) return;          // depends on v correctly
      wrong.push(v);
      var ps = powerIn(stuTree, v), pr = powerIn(refTree, v), nm = varNice(v);
      if (ps === null || pr === null) return;
      if (Math.abs(ps) < 1e-9) notes.push('Your answer does not depend on ' + nm + ', but it should.' + (v === 'eps0' ? ' Keep ε₀ (or k) as a symbol.' : ''));
      else if (Math.abs(pr) < 1e-9) notes.push('The answer does not depend on ' + nm + '. Recheck where ' + nm + ' came into your work.');
      else {
        var d = Math.abs(ps - pr), words = Math.abs(d - 1) < 1e-6 ? 'one' : Math.abs(d - 2) < 1e-6 ? 'two' : Math.abs(d - 0.5) < 1e-6 ? 'one half' : String(+d.toFixed(2));
        notes.push('Check how your answer depends on ' + nm + ': the power of ' + nm + ' is off by ' + words + '.');
      }
    });
    if (wrong.length === 1 && notes.length === 1) return notes[0];
    if (wrong.length) return 'Check how your answer depends on ' + wrong.map(varNice).join(' and ').replace(/ and (?=[^ ]+ and )/g, ', ') + '.';
    return 'Not yet. Recheck your setup.';
  }

  function hasBigNumber(n) {
    if (n.k === 'num') return n.v !== 0 && (Math.abs(n.v) >= 1e5 || Math.abs(n.v) <= 1e-5);
    return !!((n.a && hasBigNumber(n.a)) || (n.b && hasBigNumber(n.b)));
  }

  /** Grade a symbolic part. part.vars: ['Q','a','r','eps0'], part.answer(p) -> reference expression string. */
  function gradeExpr(part, params, raw, opts) {
    var vars = part.vars, refStr = part.answer(params);
    var ref = parseExpr(refStr, vars, false);
    if (!ref.ok) throw new Error('Bad reference expression for part ' + part.id + ': ' + refStr + ' (' + ref.msg + ')');
    var envs = sampleEnvs(vars, 8, part.id);
    var expected = toText(ref.tree);
    if (!String(raw || '').trim()) return { status: 'invalid', msg: 'Enter an expression. ' + symbolHelp(vars), value: '', expected: expected };
    var stu = parseExpr(raw, vars, false);
    if (!stu.ok) return { status: 'invalid', msg: stu.msg, value: '', expected: expected };
    var value = toText(stu.tree);
    var refUses = usesVars(ref.tree), stuUses = usesVars(stu.tree);
    var refNeeds = vars.filter(function (v) { return refUses[v]; });
    if (refNeeds.length && !Object.keys(stuUses).some(function (v) { return v !== 'pi'; })) {
      return { status: 'invalid', value: value, expected: expected, msg: 'Give an expression in terms of the symbols, not a number. ' + symbolHelp(vars) };
    }
    if (sameExpr(ref.tree, stu.tree, envs)) return { status: 'correct', msg: 'Correct.', value: value, expected: expected };
    if (hasBigNumber(stu.tree)) return { status: 'invalid', value: value, expected: expected,
      msg: 'Keep constants as symbols: write k or ε₀ (type eps0) rather than their numerical values.' };

    // a/bc typed without parentheses: right answer if implied multiplication bound first
    var tight = parseExpr(raw, vars, true);
    if (tight.ok && sameExpr(ref.tree, tight.tree, envs)) {
      return { status: 'invalid', value: value, expected: expected,
        msg: 'Almost: add parentheses around the whole denominator. As typed, everything after the / is multiplied on top, as the preview shows. Write a/(b c), not a/b c.' };
    }
    var traps = part.traps ? part.traps(params) : [];
    for (var i = 0; i < traps.length; i++) {
      var tp = parseExpr(traps[i].expr, vars, false);
      if (!tp.ok) throw new Error('Bad trap expression for part ' + part.id + ': ' + traps[i].expr);
      if (sameExpr(ref.tree, tp.tree, envs)) continue;                          // never let a "mistake" equal the answer
      if (sameExpr(tp.tree, stu.tree, envs)) return { status: 'wrong', value: value, expected: expected, msg: traps[i].msg };
    }
    return { status: 'wrong', value: value, expected: expected, msg: diagnoseExpr(ref.tree, stu.tree, vars, envs) };
  }

  /* =====================================================================
   * Multiple choice (one answer). part.options(p) -> [{id, text, why}], part.answer(p) -> id
   * ===================================================================== */
  function choiceOptions(part, params) {
    var opts = part.options(params);
    if (part.fixedOrder) return opts;
    return makeRng('order|' + part.__key + '|' + JSON.stringify(params)).shuffle(opts);
  }
  function gradeChoice(part, params, raw) {
    var opts = part.options(params), ans = part.answer(params), pick = null, right = null;
    opts.forEach(function (o) { if (o.id === raw) pick = o; if (o.id === ans) right = o; });
    if (!pick) return { status: 'invalid', msg: 'Choose one of the options first.', value: '', expected: right ? right.text : ans };
    if (pick.id === ans) return { status: 'correct', msg: 'Correct.', value: pick.text, expected: right.text };
    return { status: 'wrong', msg: pick.why || 'Not that one.', value: pick.text, expected: right.text };
  }

  /* =====================================================================
   * Ranking. part.items: ['A','B','C','D'], part.values(p) -> {A: number, ...}
   * Entered as "B > A = C > D", greatest first.
   * ===================================================================== */
  function rankAnswer(part, params) {
    var vals = part.values(params), items = part.items.slice();
    items.sort(function (x, y) { return vals[y] - vals[x]; });
    var groups = [];
    items.forEach(function (it) {
      var g = groups[groups.length - 1];
      if (g && closeRel(vals[g[0]], vals[it], 1e-9) || (g && Math.abs(vals[g[0]]) < 1e-300 && Math.abs(vals[it]) < 1e-300)) g.push(it); else groups.push([it]);
    });
    groups.forEach(function (g) { g.sort(); });
    return groups;
  }
  function rankText(groups) { return groups.map(function (g) { return g.join(' = '); }).join(' > '); }
  function parseRank(raw, items) {
    var s = String(raw || '').toUpperCase().replace(/\s+/g, '').replace(/[≥]/g, '>').replace(/==/g, '=');
    if (!s) return { ok: false, msg: 'Enter a ranking such as ' + items.slice(0, 2).join(' > ') + ' = ' + items.slice(2).join(' > ') + '.' };
    if (/[<≤]/.test(s)) return { ok: false, msg: 'Rank from greatest to least using >, not <.' };
    if (/,/.test(s)) return { ok: false, msg: 'Use > and = between the letters, not commas. For example: ' + items[1] + ' > ' + items[0] + ' = ' + items.slice(2).join(' > ') + '.' };
    if (!/^[A-Z](?:[>=][A-Z])*$/.test(s)) return { ok: false, msg: 'Write the letters separated by > or =, for example ' + items[1] + ' > ' + items[0] + ' = ' + items.slice(2).join(' > ') + '.' };
    var groups = [[]], seen = {};
    for (var i = 0; i < s.length; i++) {
      var c = s.charAt(i);
      if (c === '>') groups.push([]); else if (c === '=') continue;
      else {
        if (items.indexOf(c) < 0) return { ok: false, msg: '“' + c + '” is not one of the points. Use ' + items.join(', ') + '.' };
        if (seen[c]) return { ok: false, msg: 'Use each letter exactly once.' };
        seen[c] = true; groups[groups.length - 1].push(c);
      }
    }
    var missing = items.filter(function (it) { return !seen[it]; });
    if (missing.length) return { ok: false, msg: 'Include every point: ' + missing.join(', ') + ' ' + (missing.length > 1 ? 'are' : 'is') + ' missing.' };
    groups.forEach(function (g) { g.sort(); });
    return { ok: true, groups: groups };
  }
  function rankOf(groups) { var r = {}; groups.forEach(function (g, i) { g.forEach(function (it) { r[it] = i; }); }); return r; }
  function gradeRank(part, params, raw) {
    var ans = rankAnswer(part, params), expected = rankText(ans);
    var st = parseRank(raw, part.items);
    if (!st.ok) return { status: 'invalid', msg: st.msg, value: '', expected: expected };
    var value = rankText(st.groups);
    if (value === expected) return { status: 'correct', msg: 'Correct.', value: value, expected: expected };
    var traps = part.traps ? part.traps(params) : [];
    for (var i = 0; i < traps.length; i++) if (traps[i].test(st.groups, ans)) return { status: 'wrong', msg: traps[i].msg, value: value, expected: expected };
    var ra = rankOf(ans), rs = rankOf(st.groups), it = part.items, total = 0, right = 0, reversed = 0;
    for (var a = 0; a < it.length; a++) for (var b = a + 1; b < it.length; b++) {
      total++;
      var sa = Math.sign(ra[it[a]] - ra[it[b]]), ss = Math.sign(rs[it[a]] - rs[it[b]]);
      if (sa === ss) right++; else if (sa === -ss && sa !== 0) reversed++;
    }
    if (reversed === total) return { status: 'wrong', msg: 'It looks like you ranked from least to greatest. List the greatest first.', value: value, expected: expected };
    return { status: 'wrong', value: value, expected: expected,
      msg: right + ' of the ' + total + ' pairwise comparisons are right. Recheck the ones you are least sure of' + (ans.some(function (g) { return g.length > 1; }) ? ', and look for any ties.' : '.') };
  }

  /* ---------- dispatch ---------- */
  function grade(part, params, raw, opts) {
    if (part.type === 'expr') return gradeExpr(part, params, raw, opts);
    if (part.type === 'choice') return gradeChoice(part, params, raw, opts);
    if (part.type === 'rank') return gradeRank(part, params, raw, opts);
    return gradeNumeric(part, params, raw, opts);
  }
  /** Tries allowed on a part: choice and ranking get fewer, since guessing is easier. */
  function triesFor(part, params, max) {
    if (part.tries) return part.tries;
    if (part.type === 'choice') return part.options(params).length <= 3 ? 1 : 2;
    if (part.type === 'rank') return Math.min(3, max);
    return max;
  }
  /** Answer key, for teacher preview: { text } or { tex }. */
  function keyFor(part, params) {
    if (part.type === 'expr') { var r = parseExpr(part.answer(params), part.vars, false); return { tex: toTeX(r.tree) }; }
    if (part.type === 'choice') { var ans = part.answer(params), o = part.options(params).filter(function (x) { return x.id === ans; })[0]; return { text: o ? o.text : ans }; }
    if (part.type === 'rank') return { text: rankText(rankAnswer(part, params)) };
    return null;
  }

  /* ---------- Formatting helpers ---------- */
  /** Format to n significant figures, using sci notation for very large/small values. */
  function sig(x, n) {
    n = n || 3;
    if (x === 0 || !isFinite(x)) return String(x);
    var a = Math.abs(x);
    if (a >= 1e5 || a < 1e-2) {
      var e = Math.floor(Math.log10(a));
      var m = x / Math.pow(10, e);
      var ms = m.toFixed(n - 1);
      if (Math.abs(parseFloat(ms)) >= 10) { ms = (m / 10).toFixed(n - 1); e += 1; }
      return ms + '×10^{' + e + '}';
    }
    return String(parseFloat(x.toPrecision(n)));
  }

  /** Same as sig(), but returns TeX (\times) for use in KaTeX. */
  function sigTeX(x, n) {
    return sig(x, n).replace('×', '\\times ');
  }

  return {
    CONST: CONST, DEFAULTS: DEFAULTS,
    makeRng: makeRng, seedFor: seedFor,
    parseNumber: parseNumber, grade: grade, gradeNumeric: gradeNumeric,
    parseExpr: parseExpr, previewExpr: previewExpr, evalTree: evalTree, toTeX: toTeX, toText: toText, normalizeExpr: normalizeExpr,
    symbolHelp: symbolHelp, varNice: varNice, varTeX: varTeX, varTyped: varTyped, sampleEnvs: sampleEnvs, sameExpr: sameExpr,
    choiceOptions: choiceOptions, rankAnswer: rankAnswer, rankText: rankText, parseRank: parseRank,
    triesFor: triesFor, keyFor: keyFor,
    sig: sig, sigTeX: sigTeX
  };
});
