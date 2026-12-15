/* problems.js — Unit 8: Electric Charges, Fields, and Gauss's Law
 *
 * Each problem:
 *   generate(rng)  -> small object of the random choices (this is what gets logged to the Sheet)
 *   calc(p)        -> every derived quantity, in SI
 *   statement(p)   -> HTML with TeX in \( \) and \[ \]
 *   parts[]        -> { id, label, prompt(p), unit (TeX), scale, answer(p), traps(p) }
 *   solution(p)    -> worked solution, with this student's numbers
 *
 * IMPORTANT: once students have started, do not change a generate() function.
 * Changing it changes everyone's numbers. Use a new problem id (or a new seedSalt in config.js) instead.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./engine.js'));
  else root.Problems = factory(root.Engine);
})(typeof self !== 'undefined' ? self : this, function (Engine) {
  'use strict';

  var C = Engine.CONST, K = C.K, EPS0 = C.EPS0, PI = Math.PI;
  var tex = Engine.sigTeX;                       // derived values: 3 s.f.
  function g(x) { return String(x); }            // given values: exactly as generated
  function sgnStr(q) { return q < 0 ? '-' : '+'; }
  function abs(x) { return Math.abs(x); }

  var R = String.raw;
  var problems = [];

  /* =====================================================================
   * 1. Where does the field vanish?   (superposition, vector components)
   * ===================================================================== */
  problems.push({
    id: 'u8-zero-field',
    title: 'Where the field vanishes',
    topic: 'Superposition of point charges',
    difficulty: 3,
    minutes: 12,

    generate: function (rng) {
      var Qs = rng.step(1.0, 4.0, 0.5);
      var Qb = +(Qs * rng.pick([2.0, 2.5, 3.0, 3.5, 4.5, 5.0])).toFixed(1);
      var leftBigger = rng.sign() > 0;
      return {
        dcm: rng.step(24, 44, 2),
        hcm: rng.step(10, 24, 2),
        QL: leftBigger ? Qb : Qs,     // magnitudes, in microcoulombs
        QR: leftBigger ? Qs : Qb,
        sgn: rng.sign()               // sign of the LEFT charge; the right one is opposite
      };
    },

    calc: function (p) {
      var d = p.dcm / 100, h = p.hcm / 100;
      var qL = p.sgn * p.QL * 1e-6, qR = -p.sgn * p.QR * 1e-6;
      var sigma = Math.sqrt(p.QL / p.QR);
      var x0 = (d / 2) * (sigma + 1) / (sigma - 1);
      var r = Math.sqrt(d * d / 4 + h * h);
      var Ex = K * p.sgn * (p.QL + p.QR) * 1e-6 * (d / 2) / Math.pow(r, 3);
      var Ey = K * p.sgn * (p.QL - p.QR) * 1e-6 * h / Math.pow(r, 3);
      var Emag = Math.hypot(Ex, Ey);
      return { d: d, h: h, qL: qL, qR: qR, sigma: sigma, x0: x0, r: r, Ex: Ex, Ey: Ey, Emag: Emag,
               a: C.E * Emag / C.ME };
    },

    statement: function (p) {
      var c = this.calc(p);
      return R`<p>Two point charges lie on the <i>x</i>-axis a distance \(d=${g(p.dcm)}\ \text{cm}\) apart, with the origin exactly midway between them.
        The left charge is \(q_L=${sgnStr(c.qL)}${g(p.QL)}\ \mu\text{C}\) and the right charge is \(q_R=${sgnStr(c.qR)}${g(p.QR)}\ \mu\text{C}\).
        Point P is on the <i>y</i>-axis at \(y=${g(p.hcm)}\ \text{cm}\). Take +<i>x</i> to the right and +<i>y</i> upward.</p>`;
    },

    parts: [
      { id: 'a', label: 'a',
        prompt: function () { return R`On the <i>x</i>-axis there is exactly one point where the net electric field is zero. Find its <i>x</i>-coordinate (positive to the right of the origin).`; },
        unit: R`\text{cm}`, scale: 0.01,
        answer: function (p) { return this.__p.calc(p).x0; },
        traps: function (p) {
          var c = this.__p.calc(p), d = c.d, s = c.sigma;
          var lin = p.QL / p.QR;
          var between = (d / 2) * (s - 1) / (s + 1);
          var fromNear = c.x0 - Math.sign(c.x0) * d / 2;
          return [
            { value: (d / 2) * (lin + 1) / (lin - 1), msg: 'The field of a point charge falls off as 1/r², not 1/r. Recheck the equation you set up for equal magnitudes.' },
            { value: between, msg: 'Between two opposite charges the two fields point the same way, so they cannot cancel there. Look outside the pair.' },
            { value: fromNear, msg: 'That is the distance from the nearer charge. The question asks for the coordinate measured from the origin.' }
          ];
        } },
      { id: 'b', label: 'b',
        prompt: function () { return R`Find the <i>x</i>-component \(E_x\) of the net field at P.`; },
        unit: R`\text{kN/C}`, scale: 1e3,
        answer: function (p) { return this.__p.calc(p).Ex; },
        traps: function (p) {
          var c = this.__p.calc(p);
          return [{ value: K * p.sgn * (p.QL - p.QR) * 1e-6 * (c.d / 2) / Math.pow(c.r, 3),
                    msg: 'The charges have opposite signs, so their <i>x</i>-components point the same way. Add them; do not subtract.' }];
        } },
      { id: 'c', label: 'c',
        prompt: function () { return R`Find the <i>y</i>-component \(E_y\) of the net field at P.`; },
        unit: R`\text{kN/C}`, scale: 1e3,
        answer: function (p) { return this.__p.calc(p).Ey; },
        traps: function (p) {
          var c = this.__p.calc(p);
          return [{ value: K * p.sgn * (p.QL + p.QR) * 1e-6 * c.h / Math.pow(c.r, 3),
                    msg: 'One field points toward its charge and the other points away, so the <i>y</i>-components oppose each other. Subtract them.' }];
        } },
      { id: 'd', label: 'd',
        prompt: function () { return R`An electron is released from rest at P. Find the magnitude of its initial acceleration.`; },
        unit: R`\times10^{16}\ \text{m/s}^2`, scale: 1e16,
        answer: function (p) { return this.__p.calc(p).a; },
        traps: function (p) {
          var c = this.__p.calc(p);
          return [
            { value: C.E * abs(c.Ex) / C.ME, msg: 'That uses only the <i>x</i>-component of the field. The force depends on the magnitude of the full field vector.' },
            { value: C.E * abs(c.Ey) / C.ME, msg: 'That uses only the <i>y</i>-component of the field. The force depends on the magnitude of the full field vector.' }
          ];
        } }
    ],

    solution: function (p) {
      var c = this.calc(p);
      var big = p.QL > p.QR ? 'left' : 'right';
      return R`
<p><b>(a)</b> Between the charges the fields point the same way (opposite signs), so E = 0 is impossible there. Outside the pair the fields oppose, and they can cancel only on the side of the <em>smaller</em> charge, where the larger charge is farther away. Equating magnitudes at \(x_0\):</p>
\[\frac{k|q_L|}{(x_0+d/2)^2}=\frac{k|q_R|}{(x_0-d/2)^2}\ \Rightarrow\ \frac{|x_0+d/2|}{|x_0-d/2|}=\sqrt{\frac{|q_L|}{|q_R|}}\equiv\sigma=${tex(c.sigma)}\]
<p>Here the ${big} charge is larger, so the zero lies beyond the ${big === 'left' ? 'right' : 'left'} charge. Solving the linear equation for \(x_0\):</p>
\[x_0=\frac d2\,\frac{\sigma+1}{\sigma-1}=\frac{${tex(c.d * 100 / 2)}\ \text{cm}\,(${tex(c.sigma + 1)})}{${tex(c.sigma - 1)}}=${tex(c.x0 * 100)}\ \text{cm}\]
<p><b>(b, c)</b> Distance from each charge to P: \(r=\sqrt{(d/2)^2+h^2}=${tex(c.r * 100)}\ \text{cm}\). Each field has magnitude \(k|q|/r^2\) and points along the line joining the charge to P, so a component picks up the factor \((d/2)/r\) or \(h/r\):</p>
\[E_x=\frac{k\,(q_L-q_R)}{r^3}\frac d2=${tex(c.Ex)}\ \text{N/C},\qquad E_y=\frac{k\,(q_L+q_R)}{r^3}\,h=${tex(c.Ey)}\ \text{N/C}\]
<p>With opposite charges the <i>x</i>-components add and the <i>y</i>-components partly cancel.</p>
<p><b>(d)</b> \(|\vec E|=\sqrt{E_x^2+E_y^2}=${tex(c.Emag)}\ \text{N/C}\), so</p>
\[a=\frac{e|\vec E|}{m_e}=\frac{(1.60\times10^{-19})(${tex(c.Emag)})}{9.11\times10^{-31}}=${tex(c.a)}\ \text{m/s}^2\]`;
    }
  });

  /* =====================================================================
   * 2. Non-uniform rod   (integration, centroid of charge)
   * ===================================================================== */
  problems.push({
    id: 'u8-rod',
    title: 'A rod that is charged more at one end',
    topic: 'Continuous charge distribution by integration',
    difficulty: 4,
    minutes: 15,

    generate: function (rng) {
      return {
        Lcm: rng.step(40, 80, 5),
        dcm: rng.step(10, 40, 2.5),
        Q: rng.step(2.0, 9.0, 0.5),        // microcoulombs (magnitude)
        sgn: rng.sign()
      };
    },

    calc: function (p) {
      var L = p.Lcm / 100, d = p.dcm / 100, Q = p.sgn * p.Q * 1e-6;
      var alpha = 2 * Q / (L * L);
      var xbar = 2 * L / 3;
      var u = L / d;
      var E = K * alpha * (u - Math.log(1 + u));
      var Ept = K * Q / Math.pow(d + L - xbar, 2);
      return { L: L, d: d, Q: Q, alpha: alpha, xbar: xbar, u: u, E: E, Ept: Ept, ratio: E / Ept };
    },

    statement: function (p) {
      var c = this.calc(p);
      return R`<p>A thin rod of length \(L=${g(p.Lcm)}\ \text{cm}\) lies along the <i>x</i>-axis from \(x=0\) to \(x=L\). Its linear charge density grows linearly from the left end,
        \[\lambda(x)=\alpha x,\]
        where \(\alpha\) is a constant. The rod carries a total charge \(Q=${sgnStr(c.Q)}${g(p.Q)}\ \mu\text{C}\).
        Point P lies on the <i>x</i>-axis a distance \(d=${g(p.dcm)}\ \text{cm}\) beyond the right end of the rod. Take +<i>x</i> to the right.</p>`;
    },

    parts: [
      { id: 'a', label: 'a',
        prompt: function () { return R`Find the constant \(\alpha\) (include its sign).`; },
        unit: R`\mu\text{C/m}^2`, scale: 1e-6,
        answer: function (p) { return this.__p.calc(p).alpha; },
        traps: function (p) { var c = this.__p.calc(p); return [{ value: c.Q / (c.L * c.L), msg: 'Integrate λ(x) over the rod, ∫αx dx from 0 to L, and set it equal to Q. The integral is not αL².' }]; } },
      { id: 'b', label: 'b',
        prompt: function () { return R`Find the position \(\bar x\) of the centroid of the charge (the charge-weighted average position), measured from the left end.`; },
        unit: R`\text{cm}`, scale: 0.01,
        answer: function (p) { return this.__p.calc(p).xbar; },
        traps: function (p) { var c = this.__p.calc(p); return [{ value: c.L / 2, msg: 'That is the center of a <em>uniformly</em> charged rod. Weight each position by the charge there: ∫xλ dx / Q.' }]; } },
      { id: 'c', label: 'c',
        prompt: function () { return R`Find the electric field \(E_x\) at P.`; },
        unit: R`\text{kN/C}`, scale: 1e3,
        answer: function (p) { return this.__p.calc(p).E; },
        traps: function (p) {
          var c = this.__p.calc(p);
          return [
            { value: K * c.Q / (c.d * (c.d + c.L)), msg: 'That is the result for a <em>uniform</em> rod. Here each slice carries dq = αx dx, which changes the integrand.' },
            { value: K * c.Q / Math.pow(c.d + c.L / 3, 2), msg: 'Placing all the charge at the centroid is an approximation: 1/r² is not linear in position. Integrate over the slices instead.' },
            { value: K * c.alpha * c.u, msg: 'Your integral is missing a term. Rewrite the numerator x in terms of the distance u from P (x = L + d − u) before integrating.' },
            { value: K * c.Q / (c.d * c.d), msg: 'That puts all the charge at the nearest end. Each slice is at a different distance from P.' }
          ];
        } },
      { id: 'd', label: 'd',
        prompt: function () { return R`Let \(E_{pt}\) be the field at P if all the charge \(Q\) were a point charge at the centroid. Find the ratio \(E_x/E_{pt}\).`; },
        unit: R`\text{(no unit)}`, scale: 1,
        answer: function (p) { return this.__p.calc(p).ratio; },
        traps: function (p) { var c = this.__p.calc(p); return [{ value: 1 / c.ratio, msg: 'You have the ratio upside down. Divide the true field by the point-charge estimate.' }]; } }
    ],

    solution: function (p) {
      var c = this.calc(p);
      return R`
<p><b>(a)</b> The total charge is the integral of \(\lambda\):</p>
\[Q=\int_0^L\alpha x\,dx=\frac{\alpha L^2}{2}\ \Rightarrow\ \alpha=\frac{2Q}{L^2}=\frac{2(${tex(c.Q)}\ \text{C})}{(${tex(c.L)}\ \text{m})^2}=${tex(c.alpha)}\ \text{C/m}^2\]
<p><b>(b)</b></p>
\[\bar x=\frac1Q\int_0^L x\,\lambda\,dx=\frac{\alpha L^3/3}{\alpha L^2/2}=\frac{2L}{3}=${tex(c.xbar * 100)}\ \text{cm}\]
<p><b>(c)</b> A slice \(dq=\alpha x\,dx\) at position \(x\) is a distance \(u=L+d-x\) from P and contributes \(dE=k\,dq/u^2\) along +<i>x</i> (for positive \(\alpha\)). Substituting \(x=L+d-u\), with \(u\) running from \(d\) to \(L+d\):</p>
\[E=k\alpha\int_{d}^{L+d}\frac{(L+d)-u}{u^2}\,du=k\alpha\Big[(L+d)\Big(\tfrac1d-\tfrac1{L+d}\Big)-\ln\tfrac{L+d}{d}\Big]=k\alpha\Big[\frac Ld-\ln\Big(1+\frac Ld\Big)\Big]\]
<p>With \(L/d=${tex(c.u)}\):</p>
\[E=(8.99\times10^{9})(${tex(c.alpha)})\big[${tex(c.u)}-\ln(${tex(1 + c.u)})\big]=${tex(c.E)}\ \text{N/C}\]
<p><b>(d)</b> A point charge \(Q\) at the centroid is a distance \(d+L/3\) from P:</p>
\[E_{pt}=\frac{kQ}{(d+L/3)^2}=${tex(c.Ept)}\ \text{N/C}\ \Rightarrow\ \frac{E_x}{E_{pt}}=${tex(c.ratio)}\]
<p>The ratio exceeds 1 because \(1/r^2\) is convex: the charge near P contributes more than the far charge gives up.</p>`;
    }
  });

  /* =====================================================================
   * 3. Non-uniform charged sphere   (Gauss, spherical symmetry)
   * ===================================================================== */
  problems.push({
    id: 'u8-sphere',
    title: 'A sphere that thins out toward the surface',
    topic: "Gauss's law, spherical symmetry",
    difficulty: 4,
    minutes: 15,

    generate: function (rng) {
      return {
        Rcm: rng.step(6, 12, 1),
        rho0: rng.step(10, 60, 5),         // microcoulombs per cubic meter (magnitude)
        sgn: rng.sign(),
        f1: rng.step(0.30, 0.85, 0.05),    // inside point, as a fraction of R
        f2: rng.step(1.4, 3.0, 0.2),       // outside point, as a multiple of R
        dotSeed: rng.int(1, 1e9)           // only used to scatter the dots in the figure
      };
    },

    calc: function (p) {
      var Rr = p.Rcm / 100, rho0 = p.sgn * p.rho0 * 1e-6;
      var r1 = p.f1 * Rr, r2 = p.f2 * Rr;
      var Q = PI * rho0 * Math.pow(Rr, 3) / 3;
      var Ein = function (r) { return (rho0 / EPS0) * (r / 3 - r * r / (4 * Rr)); };
      return {
        R: Rr, rho0: rho0, r1: r1, r2: r2, Q: Q,
        E1: Ein(r1), E2: Q / (4 * PI * EPS0 * r2 * r2),
        rstar: 2 * Rr / 3, Emax: rho0 * Rr / (9 * EPS0), Ein: Ein
      };
    },

    statement: function (p) {
      var c = this.calc(p);
      return R`<p>An insulating sphere of radius \(R=${g(p.Rcm)}\ \text{cm}\) carries a charge density that decreases linearly from the center to the surface:
        \[\rho(r)=\rho_0\Big(1-\frac rR\Big)\quad(r\le R),\qquad \rho_0=${sgnStr(c.rho0)}${g(p.rho0)}\ \mu\text{C/m}^3.\]
        There is no charge outside the sphere. Treat the radial direction outward as positive.</p>`;
    },

    parts: [
      { id: 'a', label: 'a',
        prompt: function () { return R`Find the total charge \(Q\) on the sphere.`; },
        unit: R`\text{nC}`, scale: 1e-9,
        answer: function (p) { return this.__p.calc(p).Q; },
        traps: function (p) { var c = this.__p.calc(p); return [{ value: 4 * PI * c.rho0 * Math.pow(c.R, 3) / 3, msg: 'ρ₀ is the density only at the very center. Integrate ρ(r)· 4πr² dr from 0 to R.' }]; } },
      { id: 'b', label: 'b',
        prompt: function (p) { return R`Find the radial component of the electric field at \(r=${g(+(p.f1 * p.Rcm).toFixed(2))}\ \text{cm}\) (inside the sphere).`; },
        unit: R`\text{kN/C}`, scale: 1e3,
        answer: function (p) { return this.__p.calc(p).E1; },
        traps: function (p) {
          var c = this.__p.calc(p);
          return [
            { value: c.rho0 * c.r1 / (3 * EPS0), msg: 'That treats the density as uniform. Here the enclosed charge must come from integrating ρ(r′) over radius up to r.' },
            { value: c.Q / (4 * PI * EPS0 * c.r1 * c.r1), msg: 'At r < R the Gaussian surface does not enclose the whole sphere. Use only the charge inside radius r.' }
          ];
        } },
      { id: 'c', label: 'c',
        prompt: function (p) { return R`Find the radial component of the electric field at \(r=${g(+(p.f2 * p.Rcm).toFixed(2))}\ \text{cm}\) (outside the sphere).`; },
        unit: R`\text{kN/C}`, scale: 1e3,
        answer: function (p) { return this.__p.calc(p).E2; },
        traps: function (p) { var c = this.__p.calc(p); return [{ value: (4 * PI * c.rho0 * Math.pow(c.R, 3) / 3) / (4 * PI * EPS0 * c.r2 * c.r2), msg: 'Check the total charge you used. The density is not uniform, so Q ≠ (4/3)πR³ρ₀.' }]; } },
      { id: 'd', label: 'd',
        prompt: function () { return R`Inside the sphere the field magnitude has a maximum. At what radius \(r^*\) does it occur?`; },
        unit: R`\text{cm}`, scale: 0.01,
        answer: function (p) { return this.__p.calc(p).rstar; },
        traps: function (p) { var c = this.__p.calc(p); return [
          { value: c.R, msg: 'The field is not largest at the surface. Set dE/dr = 0 for your expression inside the sphere.' },
          { value: c.R / 2, msg: 'Set dE/dr = 0 using E(r) = (ρ₀/ε₀)(r/3 − r²/4R), not the charge density itself.' }
        ]; } },
      { id: 'e', label: 'e',
        prompt: function () { return R`Find the magnitude of the field at that radius, \(|E(r^*)|\).`; },
        unit: R`\text{kN/C}`, scale: 1e3,
        signless: true,
        answer: function (p) { return abs(this.__p.calc(p).Emax); },
        traps: function (p) { var c = this.__p.calc(p); return [{ value: abs(c.rho0 * c.R / (12 * EPS0)), msg: 'That is the field at the surface, not the maximum. Evaluate E(r) at the radius where dE/dr = 0.' }]; } }
    ],

    solution: function (p) {
      var c = this.calc(p);
      return R`
<p><b>(a)</b> Use thin shells of volume \(4\pi r^2dr\):</p>
\[Q=\int_0^R\rho_0\Big(1-\frac rR\Big)4\pi r^2dr=4\pi\rho_0\Big(\frac{R^3}{3}-\frac{R^3}{4}\Big)=\frac{\pi\rho_0R^3}{3}=${tex(c.Q * 1e9)}\ \text{nC}\]
<p><b>(b)</b> For \(r\lt R\), take a spherical Gaussian surface of radius \(r\). The enclosed charge is</p>
\[Q_{enc}(r)=4\pi\rho_0\Big(\frac{r^3}{3}-\frac{r^4}{4R}\Big),\qquad E\,(4\pi r^2)=\frac{Q_{enc}}{\varepsilon_0}\ \Rightarrow\ E(r)=\frac{\rho_0}{\varepsilon_0}\Big(\frac r3-\frac{r^2}{4R}\Big)\]
\[E(${tex(c.r1 * 100)}\ \text{cm})=${tex(c.E1)}\ \text{N/C}\]
<p><b>(c)</b> Outside, the Gaussian surface encloses all of \(Q\):</p>
\[E=\frac{Q}{4\pi\varepsilon_0r^2}=${tex(c.E2)}\ \text{N/C}\]
<p><b>(d, e)</b> Set the derivative of the inside field to zero:</p>
\[\frac{dE}{dr}=\frac{\rho_0}{\varepsilon_0}\Big(\frac13-\frac{r}{2R}\Big)=0\ \Rightarrow\ r^*=\frac{2R}{3}=${tex(c.rstar * 100)}\ \text{cm}\]
\[E(r^*)=\frac{\rho_0}{\varepsilon_0}\Big(\frac{2R}{9}-\frac{R}{9}\Big)=\frac{\rho_0R}{9\varepsilon_0}=${tex(c.Emax)}\ \text{N/C}\]
<p>The graph shows why: the enclosed charge stops growing quickly once the density has thinned out, so the field peaks inside the sphere and then falls as \(1/r^2\).</p>`;
    },
    solutionFigure: true
  });

  /* =====================================================================
   * 4. Insulating cylinder inside a conducting shell   (cylindrical Gauss + conductors)
   * ===================================================================== */
  problems.push({
    id: 'u8-coax',
    title: 'A charged cylinder inside a conducting shell',
    topic: "Gauss's law, cylindrical symmetry, conductors",
    difficulty: 5,
    minutes: 20,

    generate: function (rng) {
      var a = rng.pick([1.5, 2.0, 2.5]);
      var b = +(a + rng.step(1.5, 3.0, 0.5)).toFixed(1);
      var c = +(b + rng.step(0.5, 1.5, 0.5)).toFixed(1);
      var rho = rng.step(5, 12, 1) * rng.sign();           // microcoulombs / m^3
      var f = rng.pick([0.3, 0.5, 0.6, 1.5, 1.8, 2.2]);
      var lamIn = rho * 1e-6 * PI * Math.pow(a / 100, 2);   // C/m
      return {
        acm: a, bcm: b, ccm: c, rho: rho,
        lamShell: +(-f * lamIn * 1e9).toFixed(1),           // nC/m, exactly as printed
        r1cm: +(rng.step(0.3, 0.8, 0.1) * a).toFixed(2),
        r2cm: rng.step(a + 0.5, b - 0.5, 0.5),
        r3cm: +(c + rng.step(1.5, 4.0, 0.5)).toFixed(1)
      };
    },

    calc: function (p) {
      var a = p.acm / 100, b = p.bcm / 100, c = p.ccm / 100;
      var rho = p.rho * 1e-6, lamS = p.lamShell * 1e-9;
      var r1 = +(p.r1cm).toFixed(2) / 100, r2 = p.r2cm / 100, r3 = p.r3cm / 100;
      var lamIn = rho * PI * a * a;
      var lamOut = lamIn + lamS;
      return {
        a: a, b: b, c: c, rho: rho, lamS: lamS, r1: r1, r2: r2, r3: r3,
        lamIn: lamIn, lamOut: lamOut,
        E1: rho * r1 / (2 * EPS0),
        E2: lamIn / (2 * PI * EPS0 * r2),
        sigB: -lamIn / (2 * PI * b),
        sigC: lamOut / (2 * PI * c),
        E3: lamOut / (2 * PI * EPS0 * r3)
      };
    },

    statement: function (p) {
      var c = this.calc(p);
      return R`<p>A very long solid insulating cylinder of radius \(a=${g(p.acm)}\ \text{cm}\) carries a uniform volume charge density \(\rho=${sgnStr(c.rho)}${g(Math.abs(p.rho))}\ \mu\text{C/m}^3\).
        It is surrounded by a coaxial, conducting cylindrical shell with inner radius \(b=${g(p.bcm)}\ \text{cm}\) and outer radius \(c=${g(p.ccm)}\ \text{cm}\).
        The shell carries a net charge per unit length \(\lambda_s=${g(p.lamShell)}\ \text{nC/m}\).
        Treat both cylinders as infinitely long, and take the radial direction (away from the axis) as positive.</p>`;
    },

    parts: [
      { id: 'a', label: 'a',
        prompt: function () { return R`Find the charge per unit length \(\lambda_{in}\) on the inner cylinder.`; },
        unit: R`\text{nC/m}`, scale: 1e-9,
        answer: function (p) { return this.__p.calc(p).lamIn; } },
      { id: 'b', label: 'b',
        prompt: function (p) { return R`Find the radial electric field at \(r=${g(+(p.r1cm).toFixed(2))}\ \text{cm}\), inside the inner cylinder.`; },
        unit: R`\text{kN/C}`, scale: 1e3,
        answer: function (p) { return this.__p.calc(p).E1; },
        traps: function (p) { var c = this.__p.calc(p); return [{ value: c.lamIn / (2 * PI * EPS0 * c.r1), msg: 'At r < a the Gaussian cylinder encloses only part of the inner cylinder: charge ρπr² per unit length, not the full λ.' }]; } },
      { id: 'c', label: 'c',
        prompt: function (p) { return R`Find the radial electric field at \(r=${g(p.r2cm)}\ \text{cm}\), in the gap between the inner cylinder and the shell.`; },
        unit: R`\text{kN/C}`, scale: 1e3,
        answer: function (p) { return this.__p.calc(p).E2; },
        traps: function (p) { var c = this.__p.calc(p); return [{ value: c.rho * c.r2 / (2 * EPS0), msg: 'That is the formula for inside the charged cylinder. In the gap, the Gaussian surface encloses the whole inner cylinder.' }]; } },
      { id: 'd', label: 'd',
        prompt: function () { return R`Find the surface charge density \(\sigma_b\) on the <em>inner</em> surface of the shell (at radius \(b\)).`; },
        unit: R`\text{nC/m}^2`, scale: 1e-9,
        answer: function (p) { return this.__p.calc(p).sigB; },
        traps: function (p) { var c = this.__p.calc(p); return [
          { value: -c.lamIn / (2 * PI * c.c), msg: 'The inner surface of the shell is at radius b, not c. Divide by the circumference of that surface.' },
          { value: c.lamS / (2 * PI * c.b), msg: 'Inside a conductor E = 0, so a Gaussian cylinder inside the metal must enclose zero net charge. What does that say about the inner surface?' }
        ]; } },
      { id: 'e', label: 'e',
        prompt: function () { return R`Find the surface charge density \(\sigma_c\) on the <em>outer</em> surface of the shell (at radius \(c\)).`; },
        unit: R`\text{nC/m}^2`, scale: 1e-9,
        answer: function (p) { return this.__p.calc(p).sigC; },
        traps: function (p) { var c = this.__p.calc(p); return [
          { value: c.lamS / (2 * PI * c.c), msg: 'The shell’s net charge is split between its two surfaces. The inner surface already holds −λ_in, so the outer surface holds the rest.' },
          { value: (c.lamS - c.lamIn) / (2 * PI * c.c), msg: 'Charge conservation on the shell: λ_s = λ(inner surface) + λ(outer surface). Check the sign when you solve for the outer one.' }
        ]; } },
      { id: 'f', label: 'f',
        prompt: function (p) { return R`Find the radial electric field at \(r=${g(p.r3cm)}\ \text{cm}\), outside the shell.`; },
        unit: R`\text{kN/C}`, scale: 1e3,
        answer: function (p) { return this.__p.calc(p).E3; },
        traps: function (p) { var c = this.__p.calc(p); return [
          { value: c.lamS / (2 * PI * EPS0 * c.r3), msg: 'A Gaussian cylinder outside the shell encloses the inner cylinder <em>and</em> the shell. Add both charges per unit length.' },
          { value: c.lamIn / (2 * PI * EPS0 * c.r3), msg: 'A Gaussian cylinder outside the shell encloses the inner cylinder <em>and</em> the shell. Add both charges per unit length.' }
        ]; } }
    ],

    solution: function (p) {
      var c = this.calc(p);
      return R`
<p><b>(a)</b> \(\lambda_{in}=\rho\,\pi a^2=(${tex(c.rho)})\pi(${tex(c.a)})^2=${tex(c.lamIn * 1e9)}\ \text{nC/m}\).</p>
<p><b>(b)</b> Gaussian cylinder of radius \(r\lt a\) and length \(\ell\): \(E(2\pi r\ell)=\rho\pi r^2\ell/\varepsilon_0\), so</p>
\[E=\frac{\rho r}{2\varepsilon_0}=${tex(c.E1)}\ \text{N/C}\]
<p><b>(c)</b> For \(a\lt r\lt b\) the surface encloses all of \(\lambda_{in}\):</p>
\[E=\frac{\lambda_{in}}{2\pi\varepsilon_0r}=${tex(c.E2)}\ \text{N/C}\]
<p><b>(d)</b> In the metal, \(E=0\). A Gaussian cylinder inside the shell (\(b\lt r\lt c\)) must therefore enclose zero net charge, so the inner surface carries \(-\lambda_{in}\):</p>
\[\sigma_b=\frac{-\lambda_{in}}{2\pi b}=${tex(c.sigB * 1e9)}\ \text{nC/m}^2\]
<p><b>(e)</b> The shell's net charge is \(\lambda_s=-\lambda_{in}+\lambda_{outer}\), so \(\lambda_{outer}=\lambda_s+\lambda_{in}=${tex(c.lamOut * 1e9)}\ \text{nC/m}\):</p>
\[\sigma_c=\frac{\lambda_s+\lambda_{in}}{2\pi c}=${tex(c.sigC * 1e9)}\ \text{nC/m}^2\]
<p><b>(f)</b> Outside everything the Gaussian surface encloses \(\lambda_{in}+\lambda_s\):</p>
\[E=\frac{\lambda_{in}+\lambda_s}{2\pi\varepsilon_0r}=${tex(c.E3)}\ \text{N/C}\]
<p>The graph shows the field jumping where surface charge sits, and dropping to zero inside the metal.</p>`;
    },
    solutionFigure: true
  });

  /* =====================================================================
   * 5. Flux through a disk   (integrating E . dA)
   * ===================================================================== */
  problems.push({
    id: 'u8-flux-disk',
    title: 'Flux through a disk that is not a closed surface',
    topic: "Electric flux by integration; Gauss's law as a shortcut",
    difficulty: 4,
    minutes: 12,

    generate: function (rng) {
      return {
        Rcm: rng.step(8, 20, 2),
        dcm: rng.step(5, 20, 1),
        q: rng.step(2.0, 12.0, 0.5),       // nanocoulombs (magnitude)
        sgn: rng.sign(),
        ft: rng.pick([0.10, 0.15, 0.20, 0.30, 0.35])
      };
    },

    calc: function (p) {
      var Rr = p.Rcm / 100, d = p.dcm / 100, q = p.sgn * p.q * 1e-9;
      var cosT = d / Math.sqrt(d * d + Rr * Rr);
      var frac = 0.5 * (1 - cosT);
      var c2 = 1 - 2 * p.ft;
      return {
        R: Rr, d: d, q: q, cosT: cosT, theta: Math.acos(cosT) * 180 / PI,
        Phi: q / (2 * EPS0) * (1 - cosT),
        frac: frac,
        dnew: Rr * c2 / Math.sqrt(1 - c2 * c2)
      };
    },

    statement: function (p) {
      var c = this.calc(p);
      return R`<p>A point charge \(q=${sgnStr(c.q)}${g(p.q)}\ \text{nC}\) sits on the axis of a flat circular disk of radius \(R=${g(p.Rcm)}\ \text{cm}\), a distance \(d=${g(p.dcm)}\ \text{cm}\) from the disk's center.
        The disk is only an imaginary surface; nothing physical is there. Choose its area vector to point away from the charge.</p>`;
    },

    parts: [
      { id: 'a', label: 'a',
        prompt: function () { return R`Find the electric flux \(\Phi_E\) through the disk. (Hint: the field is not uniform and not perpendicular to the disk. Integrate over rings of radius \(s\) and width \(ds\).)`; },
        unit: R`\text{N\,m}^2/\text{C}`, scale: 1,
        answer: function (p) { return this.__p.calc(p).Phi; },
        traps: function (p) { var c = this.__p.calc(p); return [
          { value: K * c.q / (c.d * c.d) * PI * c.R * c.R, msg: 'That multiplies the field at the disk’s center by the full area. The field weakens and tilts away from the axis, so E·dA must be integrated ring by ring.' },
          { value: c.q / (2 * EPS0), msg: 'That is the flux through an infinite plane (the limit as R → ∞). Your disk has finite radius.' },
          { value: c.q / EPS0, msg: 'q/ε₀ is the flux through a closed surface around the charge. This disk is open and catches only part of it.' }
        ]; } },
      { id: 'b', label: 'b',
        prompt: function () { return R`What fraction of the total flux \(q/\varepsilon_0\) (through a closed surface around the charge) passes through the disk? Enter \(\Phi_E\,/\,(q/\varepsilon_0)\).`; },
        unit: R`\text{(no unit)}`, scale: 1,
        answer: function (p) { return this.__p.calc(p).frac; } },
      { id: 'c', label: 'c',
        prompt: function (p) { return R`The charge is now moved along the axis to a new distance \(d'\) from the disk, chosen so the disk intercepts exactly ${g(Math.round(p.ft * 100))}% of \(q/\varepsilon_0\). Find \(d'\).`; },
        unit: R`\text{cm}`, scale: 0.01,
        answer: function (p) { return this.__p.calc(p).dnew; },
        traps: function (p) { var c = this.__p.calc(p); return [{ value: c.R * p.ft / Math.sqrt(1 - p.ft * p.ft), msg: 'Your fraction should equal ½(1 − cosθ). Solve for cosθ first; it is not simply the fraction itself.' }]; } }
    ],

    solution: function (p) {
      var c = this.calc(p);
      return R`
<p><b>(a)</b> A ring of radius \(s\), width \(ds\) is a distance \(r=\sqrt{d^2+s^2}\) from the charge. The field there has magnitude \(kq/r^2\), and the component along the axis (the disk's normal) is \(E\cos\theta=E\,d/r\):</p>
\[\Phi_E=\int E\cos\theta\,dA=\int_0^R\frac{kq}{d^2+s^2}\frac{d}{\sqrt{d^2+s^2}}\,2\pi s\,ds=2\pi kqd\int_0^R\frac{s\,ds}{(d^2+s^2)^{3/2}}\]
\[=2\pi kqd\Big[\frac1d-\frac1{\sqrt{d^2+R^2}}\Big]=\frac{q}{2\varepsilon_0}\Big(1-\frac{d}{\sqrt{d^2+R^2}}\Big)\]
\[\Phi_E=\frac{${tex(c.q)}}{2(8.85\times10^{-12})}\big(1-${tex(c.cosT)}\big)=${tex(c.Phi)}\ \text{N\,m}^2/\text{C}\]
<p><b>(b)</b> \(\Phi_E/(q/\varepsilon_0)=\tfrac12(1-\cos\theta)=${tex(c.frac)}\), where \(\theta=${tex(c.theta)}^\circ\) is the half-angle the disk subtends at the charge. This is also the fraction of the full solid angle \(4\pi\) that the disk covers; Gauss's law is why the two agree.</p>
<p><b>(c)</b> Set \(\tfrac12(1-\cos\theta')=${g(p.ft)}\), so \(\cos\theta'=${tex(1 - 2 * p.ft)}\). Since \(\tan\theta'=R/d'\):</p>
\[d'=\frac{R}{\tan\theta'}=R\,\frac{\cos\theta'}{\sqrt{1-\cos^2\theta'}}=${tex(c.dnew * 100)}\ \text{cm}\]`;
    }
  });

  /* =====================================================================
   * 6. Sphere inside a conducting shell   (symbolic answers, ranking, concepts)
   * ===================================================================== */
  function multQ(n) { return n === 1 ? 'Q' : n === -1 ? '-Q' : n + 'Q'; }      // "−2Q" as TeX-ready text
  problems.push({
    id: 'u8-shell',
    title: 'A charged sphere inside a conducting shell',
    topic: "Gauss's law, conductors (symbolic and conceptual)",
    difficulty: 4,
    minutes: 18,

    generate: function (rng) {
      var out = null;
      for (var t = 0; t < 400; t++) {
        var a = rng.step(2.0, 4.0, 0.5), b = +(a + rng.step(1.5, 3.0, 0.5)).toFixed(1), c = +(b + rng.step(1.0, 2.0, 0.5)).toFixed(1);
        var n = rng.pick([-3, -2, -1, 1, 2]);
        out = {
          acm: a, bcm: b, ccm: c,
          Q: rng.step(2.0, 8.0, 0.5),          // nC, magnitude
          sgn: rng.sign(),
          n: n,                                 // the shell's net charge is n·Q
          rAcm: +(a * rng.step(0.4, 0.9, 0.1)).toFixed(2),
          rBcm: rng.step(a + 0.5, b - 0.5, 0.5),
          rCcm: +((b + c) / 2).toFixed(2),
          rDcm: +(c + rng.step(1.0, 6.0, 0.5)).toFixed(1)
        };
        // keep the ranking clear-cut: different magnitudes differ by at least 15%
        var v = [out.rAcm / (a * a * a), 1 / (out.rBcm * out.rBcm)];
        if (n !== -1) v.push(Math.abs(1 + n) / (out.rDcm * out.rDcm));
        var ok = true;
        for (var i = 0; i < v.length; i++) for (var j = i + 1; j < v.length; j++) if (Math.min(v[i], v[j]) / Math.max(v[i], v[j]) > 0.85) ok = false;
        if (ok) return out;
      }
      return out;
    },

    calc: function (p) {
      var a = p.acm / 100, b = p.bcm / 100, c = p.ccm / 100, Q = p.sgn * p.Q * 1e-9;
      var rA = p.rAcm / 100, rB = p.rBcm / 100, rC = p.rCcm / 100, rD = p.rDcm / 100;
      var EA = K * Q * rA / (a * a * a), EB = K * Q / (rB * rB), ED = K * (1 + p.n) * Q / (rD * rD);
      return { a: a, b: b, c: c, Q: Q, rA: rA, rB: rB, rC: rC, rD: rD, EA: EA, EB: EB, EC: 0, ED: ED,
               qShell: p.n * Q, qInner: -Q, qOuter: (1 + p.n) * Q,
               sigB: -Q / (4 * PI * b * b), sigC: (1 + p.n) * Q / (4 * PI * c * c) };
    },

    statement: function (p) {
      var c = this.calc(p);
      return R`<p>A solid insulating sphere of radius \(a=${g(p.acm)}\ \text{cm}\) has charge \(Q\) spread uniformly through its volume. For your sphere, \(Q=${sgnStr(c.Q)}${g(p.Q)}\ \text{nC}\).
        It sits at the center of a thick conducting spherical shell with inner radius \(b=${g(p.bcm)}\ \text{cm}\) and outer radius \(c=${g(p.ccm)}\ \text{cm}\).
        The shell carries net charge \(${multQ(p.n)}\) (that is, \(${tex(c.qShell * 1e9)}\ \text{nC}\)). Everything is in electrostatic equilibrium.</p>
        <p>Points A, B, C and D are at distances \(r_A=${g(p.rAcm)}\), \(r_B=${g(p.rBcm)}\), \(r_C=${g(p.rCcm)}\) and \(r_D=${g(p.rDcm)}\ \text{cm}\) from the center.
        Parts (a) to (c) ask for <b>expressions</b>: type them using the symbols listed under each box.</p>`;
    },

    parts: [
      { id: 'a', label: 'a', type: 'expr', vars: ['Q', 'a', 'r', 'eps0'],
        prompt: function () { return R`Find the radial component of the electric field \(E(r)\) inside the insulating sphere \((r\lt a)\), in terms of \(Q\), \(a\), \(r\) and \(\varepsilon_0\).`; },
        answer: function () { return 'Q*r/(4*pi*eps0*a^3)'; },
        traps: function () { return [
          { expr: 'Q/(4*pi*eps0*r^2)', msg: 'A Gaussian sphere of radius r &lt; a encloses only part of the charge. What fraction of the volume is inside r?' },
          { expr: 'Q/(4*pi*eps0*a^2)', msg: 'That is the field at the surface of the sphere. Inside, the enclosed charge (and so the field) depends on r.' },
          { expr: '3*Q*r/(4*pi*eps0*a^3)', msg: 'Check the enclosed charge: Q times (volume inside r) ÷ (whole volume) = Q r³/a³.' }
        ]; } },
      { id: 'b', label: 'b', type: 'expr', vars: ['Q', 'b', 'c'],
        prompt: function () { return R`Find the surface charge density \(\sigma_b\) on the <i>inner</i> surface of the shell, in terms of \(Q\), \(b\) and \(c\) (you may not need all three).`; },
        answer: function () { return '-Q/(4*pi*b^2)'; },
        traps: function (p) { return [
          { expr: '(' + p.n + ')*Q/(4*pi*b^2)', msg: 'The inner surface’s charge is set by what is inside it, not by the shell’s net charge. The field inside the metal is zero, so a Gaussian sphere drawn inside the metal must enclose zero net charge.' },
          { expr: '-Q/(4*pi*c^2)', msg: 'That spreads the charge over the outer surface. σ_b sits on the inner surface, at r = b.' }
        ]; } },
      { id: 'c', label: 'c', type: 'expr', vars: ['Q', 'b', 'c'],
        prompt: function () { return R`Find the surface charge density \(\sigma_c\) on the <i>outer</i> surface of the shell, in terms of \(Q\), \(b\) and \(c\) (you may not need all three).`; },
        answer: function (p) { return p.n + 1 === 0 ? '0' : '(' + (p.n + 1) + ')*Q/(4*pi*c^2)'; },
        traps: function (p) { return [
          { expr: '(' + p.n + ')*Q/(4*pi*c^2)', msg: 'Not all of the shell’s net charge sits on its outer surface. The inner surface already holds some of it; the outer surface holds the rest.' },
          { expr: '(' + (p.n - 1) + ')*Q/(4*pi*c^2)', msg: 'Check the sign when you split the charge: (shell’s net charge) = (inner surface) + (outer surface).' },
          { expr: '(' + (p.n + 1) + ')*Q/(4*pi*b^2)', msg: 'σ_c sits on the outer surface, at r = c.' }
        ]; } },
      { id: 'd', label: 'd', type: 'rank', items: ['A', 'B', 'C', 'D'],
        prompt: function () { return R`Rank the <b>magnitude</b> of the electric field at points A, B, C and D, greatest first. Use = for a tie.`; },
        values: function (p) { var c = this.__p.calc(p); return { A: abs(c.EA), B: abs(c.EB), C: 0, D: abs(c.ED) }; },
        traps: function (p) { return [
          { test: function (gr) { return gr[gr.length - 1].indexOf('C') < 0; }, msg: 'Point C is inside the metal of the shell. What is the field inside a conductor in electrostatic equilibrium?' },
          { test: function (gr) { return p.n === -1 && gr[gr.length - 1].indexOf('D') < 0; }, msg: 'Add up all the charge a Gaussian sphere through D encloses: the sphere’s charge plus the shell’s net charge.' }
        ]; } },
      { id: 'e', label: 'e', type: 'choice',
        prompt: function () { return R`Which describes the direction of the electric field at B and at D?`; },
        options: function (p) {
          var ans = this.answer(p).split('|'), out = [];
          [['out', 'outward'], ['in', 'inward']].forEach(function (B) {
            [['out', 'outward'], ['in', 'inward'], ['zero', 'zero']].forEach(function (D) {
              var why = B[0] !== ans[0]
                ? 'Between the sphere and the shell, a Gaussian sphere encloses only the insulating sphere’s charge. What does its sign tell you about the field at B?'
                : 'A Gaussian sphere through D encloses the sphere’s charge plus all of the shell’s net charge. What is that total, and what is its sign?';
              out.push({ id: B[0] + '|' + D[0], text: 'At B: ' + B[1] + '. At D: ' + (D[0] === 'zero' ? 'no field.' : D[1] + '.'), why: why });
            });
          });
          return out;
        },
        answer: function (p) { var c = this.__p.calc(p); return (c.Q > 0 ? 'out' : 'in') + '|' + (p.n === -1 ? 'zero' : c.qOuter > 0 ? 'out' : 'in'); } },
      { id: 'f', label: 'f', type: 'choice',
        prompt: function () { return R`The shell is now connected to the ground by a long, thin wire. What happens to the electric field at point B?`; },
        options: function () {
          var why = 'Think about which charges a Gaussian sphere through B encloses, and whether connecting the shell to the ground changes any of them.';
          return [
            { id: 'same', text: 'It does not change.' },
            { id: 'zero', text: 'It becomes zero, because the shell’s charge drains to the ground.', why: 'Only charge that is free to leave can drain away, and the field at B does not depend on the shell’s charge at all. ' + why },
            { id: 'weaker', text: 'It gets weaker, but is not zero.', why: why },
            { id: 'reverse', text: 'It reverses direction.', why: why }
          ];
        },
        answer: function () { return 'same'; } }
    ],

    solution: function (p) {
      var c = this.calc(p), nq = multQ(p.n), out = multQ(p.n + 1);
      var rk = Engine.rankText(Engine.rankAnswer(this.parts[3], p));
      return R`
<p><b>(a)</b> A Gaussian sphere of radius \(r\lt a\) encloses the fraction \(r^3/a^3\) of the volume, so \(q_{enc}=Q\,r^3/a^3\):</p>
\[E\,(4\pi r^2)=\frac{Q r^3}{\varepsilon_0 a^3}\quad\Rightarrow\quad E(r)=\frac{Q\,r}{4\pi\varepsilon_0 a^3}\]
<p>At A this gives \(E_A=${tex(c.EA / 1e3)}\ \text{kN/C}\).</p>
<p><b>(b)</b> In equilibrium \(E=0\) inside the metal, so a Gaussian sphere with \(b\lt r\lt c\) encloses zero net charge. The inner surface must carry \(-Q\):</p>
\[\sigma_b=\frac{-Q}{4\pi b^2}\qquad\big(=${tex(c.sigB * 1e9)}\ \text{nC/m}^2\big)\]
<p><b>(c)</b> The shell's net charge \(${nq}\) is shared between its surfaces: \(${nq}=(-Q)+q_{outer}\), so \(q_{outer}=${p.n + 1 === 0 ? '0' : out}\):</p>
\[\sigma_c=${p.n + 1 === 0 ? '0' : R`\frac{${out}}{4\pi c^2}\qquad\big(=${tex(c.sigC * 1e9)}\ \text{nC/m}^2\big)`}\]
<p><b>(d)</b> Using Gauss's law at each point:
\(|E_A|=${tex(abs(c.EA) / 1e3)}\), \(|E_B|=\dfrac{|Q|}{4\pi\varepsilon_0 r_B^2}=${tex(abs(c.EB) / 1e3)}\), \(E_C=0\) (inside the metal), and \(|E_D|=\dfrac{|${out}|}{4\pi\varepsilon_0 r_D^2}=${p.n === -1 ? '0' : tex(abs(c.ED) / 1e3)}\), all in kN/C. So the ranking is <b>${rk}</b>.</p>
<p><b>(e)</b> At B only \(Q\) is enclosed, so the field points ${c.Q > 0 ? 'outward' : 'inward'}. At D the enclosed charge is \(Q+${nq.replace(/^-/, '(-') + (p.n < 0 ? ')' : '')}=${p.n + 1 === 0 ? '0' : out}\), ${p.n === -1 ? 'so there is no field there' : 'so the field points ' + (c.qOuter > 0 ? 'outward' : 'inward')}.</p>
<p><b>(f)</b> Grounding lets the outer surface's charge flow away, so the field outside the shell becomes zero. The inner surface keeps its \(-Q\), held there by the sphere's field. A Gaussian sphere through B still encloses only \(Q\), so the field at B <b>does not change</b>.</p>`;
    },
    solutionFigure: true
  });

  /* =====================================================================
   * 7. Field at the center of a charged arc   (symbolic answers, integration)
   * ===================================================================== */
  // half-angle in degrees -> exact forms used in keys and checked numerically by the tests
  var ARC = {
    30:  { th: R`\tfrac{\pi}{6}`,  lam: '3*Q/(pi*R)',   E: '3*Q/(4*pi^2*eps0*R^2)' },
    45:  { th: R`\tfrac{\pi}{4}`,  lam: '2*Q/(pi*R)',   E: 'sqrt(2)*Q/(2*pi^2*eps0*R^2)' },
    60:  { th: R`\tfrac{\pi}{3}`,  lam: '3*Q/(2*pi*R)', E: '3*sqrt(3)*Q/(8*pi^2*eps0*R^2)' },
    90:  { th: R`\tfrac{\pi}{2}`,  lam: 'Q/(pi*R)',     E: 'Q/(2*pi^2*eps0*R^2)' },
    120: { th: R`\tfrac{2\pi}{3}`, lam: '3*Q/(4*pi*R)', E: '3*sqrt(3)*Q/(16*pi^2*eps0*R^2)' },
    135: { th: R`\tfrac{3\pi}{4}`, lam: '2*Q/(3*pi*R)', E: 'sqrt(2)*Q/(6*pi^2*eps0*R^2)' }
  };
  var OPP = { '+x': '-x', '-x': '+x', '+y': '-y', '-y': '+y' };
  problems.push({
    id: 'u8-arc',
    title: 'The field at the center of a charged arc',
    topic: 'Continuous charge, symmetry (symbolic)',
    difficulty: 4,
    minutes: 15,
    ARC: ARC,

    generate: function (rng) {
      return { Rcm: rng.step(8, 20, 1), Q: rng.step(2.0, 9.0, 0.5), sgn: rng.sign(),
               deg: rng.pick([30, 45, 60, 90, 120, 135]), side: rng.pick(['+x', '-x', '+y', '-y']) };
    },

    calc: function (p) {
      var Rr = p.Rcm / 100, th = p.deg * PI / 180, Q = p.sgn * p.Q * 1e-9;
      var lam = abs(Q) / (2 * th * Rr);
      return { R: Rr, th: th, Q: Q, lam: lam, E: 2 * K * lam * Math.sin(th) / Rr,
               dir: Q > 0 ? OPP[p.side] : p.side, Ept: K * abs(Q) / (Rr * Rr) };
    },

    statement: function (p) {
      var ax = p.side.charAt(1), sideWord = (p.side.charAt(0) === '+' ? 'positive' : 'negative') + ' <i>' + ax + '</i>-axis';
      return R`<p>A thin plastic rod is bent into a circular arc of radius \(R=${g(p.Rcm)}\ \text{cm}\) centered on point O, the origin.
        The arc subtends a total angle \(2\theta_0=${g(2 * p.deg)}^\circ\) at O and is placed symmetrically about the ${sideWord}: its midpoint lies on that axis.
        A charge of magnitude \(Q=${g(p.Q)}\ \text{nC}\) is spread uniformly along the rod, and the charge is <b>${p.sgn > 0 ? 'positive' : 'negative'}</b>.</p>
        <p>In parts (a) and (b), \(Q\) stands for the magnitude of the charge.</p>`;
    },

    parts: [
      { id: 'a', label: 'a', type: 'expr', vars: ['Q', 'R'],
        prompt: function () { return R`Find the linear charge density \(\lambda\) on the rod, in terms of \(Q\) and \(R\).`; },
        answer: function (p) { return ARC[p.deg].lam; },
        traps: function (p) { return [
          { expr: 'Q/(2*pi*R)', msg: 'The charge is spread only along the arc, whose length is R·2θ₀ (θ₀ in radians), not around a whole circle.' },
          { expr: 'Q/(' + (2 * p.deg) + '*R)', msg: 'Use radians when you find the arc length s = Rθ.' }
        ]; } },
      { id: 'b', label: 'b', type: 'expr', vars: ['Q', 'R', 'eps0'],
        prompt: function () { return R`Find the magnitude of the electric field at O, in terms of \(Q\), \(R\) and \(\varepsilon_0\) (you may also use \(k\)).`; },
        answer: function (p) { return ARC[p.deg].E; },
        traps: function (p) { return [
          { expr: 'Q/(4*pi*eps0*R^2)', msg: 'That treats the arc like a point charge, or adds up the magnitudes of dE. The pieces pull in different directions: integrate only the component along the arc’s line of symmetry.' },
          { expr: '2*(' + ARC[p.deg].lam + ')*(1-cos(' + p.deg + '*pi/180))/(4*pi*eps0*R)', msg: 'You integrated the component that cancels. By symmetry, only the component along the arc’s line of symmetry survives.' }
        ]; } },
      { id: 'c', label: 'c', type: 'choice', fixedOrder: true,
        prompt: function () { return R`In which direction does the electric field at O point?`; },
        options: function (p) {
          var ans = this.answer(p), axis = p.side.charAt(1);
          return ['+x', '-x', '+y', '-y'].map(function (d) {
            var why = d === OPP[ans] ? 'That would be right if the charge had the opposite sign. Does the field of this charge point toward the arc or away from it?'
              : 'The arc is symmetric about the ' + axis + '-axis, so the field components perpendicular to that axis cancel.';
            return { id: d, text: 'Toward ' + d.replace('-', '−'), why: why };
          });
        },
        answer: function (p) { return this.__p.calc(p).dir; } },
      { id: 'd', label: 'd', type: 'numeric',
        prompt: function () { return R`Now use your numbers: find the magnitude of the field at O.`; },
        unit: R`\text{kN/C}`, scale: 1e3, signless: true,
        answer: function (p) { return this.__p.calc(p).E; },
        traps: function (p) { var c = this.__p.calc(p); return [
          { value: c.Ept, msg: 'That is the field of a point charge Q at distance R. Only the component of each dE along the line of symmetry adds up.' },
          { value: K * abs(c.Q) * Math.sin(c.th) / (p.deg * c.R * c.R), msg: 'θ₀ must be in radians in λ = Q/(2θ₀R).' }
        ]; } },
      { id: 'e', label: 'e', type: 'choice',
        prompt: function () { return R`Keep the same charge \(Q\) and radius \(R\), but bend the rod into a <i>shorter</i> arc (a smaller \(\theta_0\)). What happens to the magnitude of the field at O?`; },
        options: function () {
          var why = 'Look at how your answer to (b) depends on θ₀ through the factor sin θ₀ / θ₀, or picture the limit of a very short arc.';
          return [
            { id: 'up', text: 'It increases.' },
            { id: 'down', text: 'It decreases.', why: why },
            { id: 'same', text: 'It stays the same, because Q and R did not change.', why: 'Q and R are the same, but the directions of the pieces’ fields are not. ' + why },
            { id: 'zero', text: 'It drops to zero.', why: 'The fields cancel completely only when the charge surrounds O evenly on all sides. ' + why }
          ];
        },
        answer: function () { return 'up'; } }
    ],

    solution: function (p) {
      var c = this.calc(p), A = ARC[p.deg], key = function (s) { return Engine.toTeX(Engine.parseExpr(s, ['Q', 'R', 'eps0']).tree); };
      var axis = p.side.charAt(1);
      return R`
<p><b>(a)</b> The arc's length is \(s=R\,(2\theta_0)\) with \(\theta_0=${A.th}\) in radians, so</p>
\[\lambda=\frac{Q}{2\theta_0R}=${key(A.lam)}\qquad\big(=${tex(c.lam * 1e9)}\ \text{nC/m}\big)\]
<p><b>(b)</b> Measure \(\theta\) from the arc's line of symmetry. A piece \(dq=\lambda R\,d\theta\) is a distance \(R\) from O, so \(dE=k\lambda\,d\theta/R\).
The components perpendicular to the ${axis}-axis cancel in pairs; only \(dE\cos\theta\) adds:</p>
\[E=\int_{-\theta_0}^{\theta_0}\frac{k\lambda}{R}\cos\theta\,d\theta=\frac{2k\lambda\sin\theta_0}{R}=\frac{kQ}{R^2}\cdot\frac{\sin\theta_0}{\theta_0}=${key(A.E)}\]
<p><b>(c)</b> Every piece of a ${p.sgn > 0 ? 'positive' : 'negative'} charge makes a field pointing ${p.sgn > 0 ? 'away from' : 'toward'} it, so the net field points <b>toward ${c.dir.replace('-', '−')}</b>.</p>
<p><b>(d)</b> \(E=\dfrac{kQ}{R^2}\cdot\dfrac{\sin\theta_0}{\theta_0}=\dfrac{(8.99\times10^9)(${tex(abs(c.Q))})}{(${tex(c.R)})^2}\cdot ${tex(Math.sin(c.th) / c.th)}=${tex(c.E / 1e3)}\ \text{kN/C}\).</p>
<p><b>(e)</b> The factor \(\sin\theta_0/\theta_0\) grows toward 1 as \(\theta_0\) shrinks: the pieces point in more nearly the same direction, so less cancels. The field <b>increases</b>, approaching the point-charge value \(kQ/R^2=${tex(c.Ept / 1e3)}\ \text{kN/C}\).</p>`;
    }
  });

  /* Give every part a back-reference so part.answer(p) can call its problem's calc(). */
  problems.forEach(function (pr) {
    pr.parts.forEach(function (pt) { pt.__p = pr; pt.__key = pr.id + '.' + pt.id; });
  });

  /** Build one student's copy of a problem: the params, plus helpers bound to them. */
  function instantiate(problem, studentKey, salt) {
    var rng = Engine.makeRng(Engine.seedFor(studentKey, problem.id, salt));
    return problem.generate(rng);
  }

  return {
    list: problems,
    byId: function (id) { for (var i = 0; i < problems.length; i++) if (problems[i].id === id) return problems[i]; return null; },
    instantiate: instantiate
  };
});
