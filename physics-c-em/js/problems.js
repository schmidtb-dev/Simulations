/* problems.js — Unit 8: Electric Charges, Fields, and Gauss's Law; Unit 9: Electric Potential Energy, Electric Potential, and Conservation of Energy; Unit 10: Conductors and Capacitors; Unit 11: Electric Circuits; Unit 12: Magnetic Fields and Electromagnetism; Unit 13: Electromagnetic Induction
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

  /* #####################################################################
   * UNIT 9: Electric potential energy, electric potential, conservation of energy
   * ##################################################################### */
  var ME = C.ME, MP = C.MP, QE = C.E;
  function signed(x) { return (x < 0 ? '-' : '+') + g(abs(x)); }          // given value with an explicit sign
  function speed(K, m) { return Math.sqrt(2 * Math.max(K, 0) / m); }
  function an(word) { return (/^[aeiou]/i.test(word) ? 'an ' : 'a ') + word; }

  /* =====================================================================
   * 9.1 Assembling three charges   (pairwise U, superposition of V, W = qΔV)
   * ===================================================================== */
  problems.push({
    id: 'u9-assemble',
    title: 'Three charges on a right triangle',
    topic: 'Potential energy of a system; potential at a point',
    difficulty: 3,
    minutes: 12,

    generate: function (rng) {
      var a = rng.step(20, 50, 5), b = rng.step(20, 50, 5);
      while (b === a) b = rng.step(20, 50, 5);
      for (;;) {
        var q = [rng.step(1, 6, 0.5) * rng.sign(), rng.step(1, 6, 0.5) * rng.sign(), rng.step(1, 6, 0.5) * rng.sign()];
        var mags = q.map(abs), c = Math.hypot(a, b);
        var t = [q[0] * q[1] / a, q[0] * q[2] / b, q[1] * q[2] / c], U = t[0] + t[1] + t[2];
        var mixed = q.some(function (x) { return x > 0; }) && q.some(function (x) { return x < 0; });
        var distinct = mags[0] !== mags[1] && mags[0] !== mags[2] && mags[1] !== mags[2];
        if (mixed && distinct && abs(q[0] + q[1] + q[2]) >= 1 && abs(U) > 0.2 * (abs(t[0]) + abs(t[1]) + abs(t[2])))
          return { acm: a, bcm: b, q1: q[0], q2: q[1], q3: q[2], q4: rng.step(1, 5, 0.5) * rng.sign() };
      }
    },

    calc: function (p) {
      var a = p.acm / 100, b = p.bcm / 100, c = Math.hypot(a, b);
      var q1 = p.q1 * 1e-6, q2 = p.q2 * 1e-6, q3 = p.q3 * 1e-6, q4 = p.q4 * 1e-6;
      var U12 = K * q1 * q2 / a, U13 = K * q1 * q3 / b, U23 = K * q2 * q3 / c;
      var VM = K * (q1 + q2 + q3) / (c / 2);
      return { a: a, b: b, c: c, q1: q1, q2: q2, q3: q3, q4: q4, U12: U12, U13: U13, U23: U23, U: U12 + U13 + U23, VM: VM, W: q4 * VM };
    },
    /** U for the same three charges placed on the corners in another order (used by part d and the tests) */
    Uperm: function (p, order) {
      var c = this.calc(p), q = [c.q1, c.q2, c.q3].map(function (x, i, arr) { return arr[order[i]]; });
      return K * (q[0] * q[1] / c.a + q[0] * q[2] / c.b + q[1] * q[2] / c.c);
    },

    statement: function (p) {
      return R`<p>Three small charged spheres are fixed at the corners of a right triangle. Charge \(q_1=${signed(p.q1)}\ \mu\text{C}\) sits at the right angle.
        Charge \(q_2=${signed(p.q2)}\ \mu\text{C}\) is \(a=${g(p.acm)}\ \text{cm}\) from \(q_1\) along one leg, and \(q_3=${signed(p.q3)}\ \mu\text{C}\) is \(b=${g(p.bcm)}\ \text{cm}\) from \(q_1\) along the other leg.
        Point M is the midpoint of the hypotenuse. Take \(V=0\) infinitely far away.</p>`;
    },

    parts: [
      { id: 'a', label: 'a',
        prompt: function () { return R`The three charges started very far apart and were brought to these corners one at a time. Find the electric potential energy \(U\) of the three-charge system (the total work an external agent did to assemble it).`; },
        unit: R`\text{J}`, scale: 1,
        answer: function (p) { return this.__p.calc(p).U; },
        traps: function (p) {
          var c = this.__p.calc(p);
          return [
            { value: abs(c.U12) + abs(c.U13) + abs(c.U23), msg: 'Keep the signs. Each pair contributes k q<sub>i</sub>q<sub>j</sub>/r with the charges’ signs, so a pair of opposite charges lowers the energy.' },
            { value: 2 * c.U, msg: 'That counts each pair twice. Sum k q<sub>i</sub>q<sub>j</sub>/r once over the three pairs.' },
            { value: c.U12 + c.U13 + K * c.q2 * c.q3 / (c.a + c.b), msg: 'q₂ and q₃ are separated by the hypotenuse, √(a² + b²), not a + b.' },
            { value: K * c.q1 * c.q2 / (c.a * c.a) + K * c.q1 * c.q3 / (c.b * c.b) + K * c.q2 * c.q3 / (c.c * c.c), msg: 'Potential energy goes as 1/r, not 1/r². Those are force-like terms.' },
            { value: c.U12 + c.U13, msg: 'There are three pairs. You left out the q₂q₃ pair across the hypotenuse.' }
          ];
        } },
      { id: 'b', label: 'b', type: 'expr', vars: ['q1', 'q2', 'q3', 'a', 'b', 'eps0'],
        prompt: function () { return R`Find the electric potential \(V_M\) at point M, in terms of \(q_1\), \(q_2\), \(q_3\), \(a\), \(b\) and \(\varepsilon_0\) (you may also use \(k\)).`; },
        answer: function () { return '(q1+q2+q3)/(2*pi*eps0*sqrt(a^2+b^2))'; },
        traps: function () { return [
          { expr: '(q1+q2+q3)/(4*pi*eps0*sqrt(a^2+b^2))', msg: 'M is the midpoint of the hypotenuse, so it is half the hypotenuse from q₂ and from q₃. How far is it from q₁?' },
          { expr: '(q1+q2+q3)/(pi*eps0*(a^2+b^2))', msg: 'Potential goes as 1/r, not 1/r². That expression has the form of a field.' },
          { expr: 'q2/(2*pi*eps0*sqrt(a^2+b^2))+q3/(2*pi*eps0*sqrt(a^2+b^2))', msg: 'Include q₁ too. Every charge contributes to the potential at M.' }
        ]; } },
      { id: 'c', label: 'c',
        prompt: function (p) { return R`A fourth charge \(q_4=${signed(p.q4)}\ \mu\text{C}\) is carried slowly from very far away and placed at M, while the other three stay fixed. How much work does the external agent do?`; },
        unit: R`\text{J}`, scale: 1,
        answer: function (p) { return this.__p.calc(p).W; },
        traps: function (p) {
          var c = this.__p.calc(p);
          return [
            { value: c.U + c.W, msg: 'That is the potential energy of the whole four-charge system. The first three charges were already assembled; only q₄ is being moved now.' },
            { value: c.W / 2, msg: 'Check the distance from M to the charges. M is half the hypotenuse from each of q₂ and q₃.' },
            { value: c.q4 * K * (c.q2 + c.q3) / (c.c / 2), msg: 'Include q₁’s contribution to the potential at M.' }
          ];
        } },
      { id: 'd', label: 'd', type: 'choice',
        prompt: function () { return R`The three charges are shuffled so that each one sits on a different corner of the same triangle. Which of these quantities is certain to keep its value?`; },
        options: function () {
          var why = 'The three sides of this triangle have different lengths, so each pair’s energy k q<sub>i</sub>q<sub>j</sub>/r can change. What does M’s position guarantee about its distance to each corner?';
          return [
            { id: 'v', text: 'Only the potential at M.' },
            { id: 'u', text: 'Only the potential energy of the three charges.', why: why },
            { id: 'both', text: 'Both the potential at M and the potential energy.', why: why },
            { id: 'neither', text: 'Neither of them.', why: 'Measure the distance from M to each corner. Is it the same for all three?' }
          ];
        },
        answer: function () { return 'v'; } }
    ],

    solution: function (p) {
      var c = this.calc(p);
      return R`
<p><b>(a)</b> The energy of a system of point charges is a sum over pairs, each counted once, with signs. The hypotenuse is \(c=\sqrt{a^2+b^2}=${tex(c.c * 100)}\ \text{cm}\).</p>
\[U=k\Big(\frac{q_1q_2}{a}+\frac{q_1q_3}{b}+\frac{q_2q_3}{c}\Big)=(${tex(c.U12)})+(${tex(c.U13)})+(${tex(c.U23)})=${tex(c.U)}\ \text{J}\]
<p>${c.U < 0 ? 'The energy is negative: the attractive pairs win, so the agent had to hold the charges back as they came together.' : 'The energy is positive: the repulsive pairs win, so the agent had to push the charges together.'}</p>
<p><b>(b)</b> The midpoint of the hypotenuse of a right triangle is the center of the circle through all three corners, so M is the same distance \(c/2\) from every charge. Potentials add as scalars:</p>
\[V_M=\frac{k(q_1+q_2+q_3)}{c/2}=\frac{q_1+q_2+q_3}{2\pi\varepsilon_0\sqrt{a^2+b^2}}=${tex(c.VM / 1e3)}\ \text{kV}\]
<p><b>(c)</b> Moving \(q_4\) slowly from \(V=0\) to \(V_M\), the agent's work equals the change in potential energy:</p>
\[W=q_4\,(V_M-0)=(${tex(c.q4)}\ \text{C})(${tex(c.VM)}\ \text{V})=${tex(c.W)}\ \text{J}\]
<p><b>(d)</b> Shuffling keeps \(q_1+q_2+q_3\), and every corner is still \(c/2\) from M, so <b>\(V_M\) cannot change</b>. The energy \(U\) depends on which pair sits across which side, and the sides \(a\), \(b\) and \(c\) all differ; for example, swapping \(q_1\) and \(q_2\) gives \(U=${tex(this.Uperm(p, [1, 0, 2]))}\ \text{J}\).</p>`;
    }
  });

  /* =====================================================================
   * 9.2 Ring of charge on its axis   (V by integration, E = -dV/dz, energy)
   * ===================================================================== */
  problems.push({
    id: 'u9-ring-axis',
    title: 'A charged ring and two particles',
    topic: 'Potential of a ring; E from V; energy conservation',
    difficulty: 4,
    minutes: 15,

    generate: function (rng) {
      var Rcm = rng.step(5, 12, 1), z0cm = rng.step(4, 24, 1);
      // keep z0 away from sqrt(3) R, where V(z0) is half of V(0) and two different mistakes give the right number
      // and keep it at least 0.75 R out, so V(z0) is clearly different from V(0)
      while (abs(Math.hypot(z0cm, Rcm) - 2 * Rcm) < 0.12 * Rcm || z0cm < 0.75 * Rcm) z0cm = rng.step(4, 24, 1);
      return { Rcm: Rcm, Q: rng.step(2, 9, 0.5), sgn: rng.sign(), z0cm: z0cm };
    },

    calc: function (p) {
      var Rr = p.Rcm / 100, z0 = p.z0cm / 100, Q = p.sgn * p.Q * 1e-9;
      var V = function (z) { return K * Q / Math.sqrt(z * z + Rr * Rr); };
      var Ez = function (z) { return K * Q * z / Math.pow(z * z + Rr * Rr, 1.5); };
      var att = Q > 0 ? { name: 'electron', q: -QE, m: ME } : { name: 'proton', q: QE, m: MP };
      var rep = Q > 0 ? { name: 'proton', q: QE, m: MP } : { name: 'electron', q: -QE, m: ME };
      var K1 = att.q * (V(z0) - V(0));                    // kinetic energy gained by the attracted particle, z0 -> 0
      var K2 = rep.q * V(0);                              // kinetic energy a repelled particle must bring from infinity
      return { R: Rr, z0: z0, Q: Q, V: V, Ez: Ez, V0: V(0), Vz0: V(z0), att: att, rep: rep, K1: K1, K2: K2,
               v1: speed(K1, att.m), v2: speed(K2, rep.m) };
    },

    statement: function (p) {
      var c = this.calc(p);
      return R`<p>A thin ring of radius \(R=${g(p.Rcm)}\ \text{cm}\) carries a charge \(Q=${sgnStr(c.Q)}${g(p.Q)}\ \text{nC}\) spread uniformly around it. The ring lies in the <i>xy</i>-plane, centered on the origin, so the <i>z</i>-axis passes through its center. Take \(V=0\) infinitely far away.</p>
        <p>${an(c.att.name).replace(/^a/, 'A')} is released from rest on the axis at \(z_0=${g(p.z0cm)}\ \text{cm}\). In parts (a) and (b), \(Q\) stands for the ring's charge, including its sign.</p>`;
    },

    parts: [
      { id: 'a', label: 'a', type: 'expr', vars: ['Q', 'R', 'z', 'eps0'],
        prompt: function () { return R`Find the electric potential \(V(z)\) at a point on the axis a distance \(z\) from the center, in terms of \(Q\), \(R\), \(z\) and \(\varepsilon_0\) (you may also use \(k\)).`; },
        answer: function () { return 'Q/(4*pi*eps0*sqrt(z^2+R^2))'; },
        traps: function () { return [
          { expr: 'Q/(4*pi*eps0*z)', msg: 'Every piece of the ring is the same distance √(z² + R²) from the point, not z.' },
          { expr: 'Q/(4*pi*eps0*(z^2+R^2))', msg: 'Potential goes as 1/r, not 1/r².' },
          { expr: 'Q*z/(4*pi*eps0*(z^2+R^2)^(3/2))', msg: 'That is the field. Potential is a scalar: add up k dq/r, with no components to take.' },
          { expr: 'Q/(4*pi*eps0*R)', msg: 'That is the potential at the center only. Each piece of the ring is √(z² + R²) from a point on the axis.' }
        ]; } },
      { id: 'b', label: 'b', type: 'expr', vars: ['Q', 'R', 'z', 'eps0'],
        prompt: function () { return R`Use your answer to (a) to find the field component \(E_z(z)\) on the axis, in terms of \(Q\), \(R\), \(z\) and \(\varepsilon_0\).`; },
        answer: function () { return 'Q*z/(4*pi*eps0*(z^2+R^2)^(3/2))'; },
        traps: function () { return [
          { expr: '-Q*z/(4*pi*eps0*(z^2+R^2)^(3/2))', msg: 'E<sub>z</sub> = −dV/dz. Recheck the sign after you differentiate.' },
          { expr: 'Q/(4*pi*eps0*(z^2+R^2))', msg: 'That is kQ/r² for the whole ring, as if every piece pushed along the axis. Differentiate V(z) instead; it takes care of the components.' },
          { expr: 'Q*z/(4*pi*eps0*(z^2+R^2))', msg: 'Differentiate (z² + R²)<sup>−1/2</sup> with the chain rule: the power becomes −3/2.' }
        ]; } },
      { id: 'c', label: 'c',
        prompt: function (p) { var c = this.__p.calc(p); return R`The ${c.att.name} released at \(z_0\) is pulled toward the ring. How fast is it moving as it passes through the center of the ring?`; },
        unit: R`\text{km/s}`, scale: 1e3, signless: true,
        answer: function (p) { return this.__p.calc(p).v1; },
        traps: function (p) {
          var c = this.__p.calc(p), dV = abs(c.V0 - c.Vz0);
          return [
            { value: speed(QE * abs(c.V0), c.att.m), msg: 'The ' + c.att.name + ' does not start where V = 0. Use the change in potential from z₀ to the center.' },
            { value: speed(QE * abs(c.Vz0), c.att.m), msg: 'You need the change in potential from z₀ to the center, not the potential at z₀ alone.' },
            { value: speed(QE * dV, c.rep.m), msg: 'Check which particle this is, and use its mass.' },
            { value: speed(QE * abs(c.Ez(c.z0)) * c.z0, c.att.m), msg: 'The field is not uniform (it is zero at the center), so the starting field times the distance is not the work. Use the potential.' }
          ];
        } },
      { id: 'd', label: 'd',
        prompt: function (p) { var c = this.__p.calc(p); return R`Now ${an(c.rep.name)} is fired along the axis toward the ring from very far away. What is the smallest launch speed that lets it pass through the center of the ring?`; },
        unit: R`\text{km/s}`, scale: 1e3, signless: true,
        answer: function (p) { return this.__p.calc(p).v2; },
        traps: function (p) {
          var c = this.__p.calc(p);
          return [
            { value: speed(QE * abs(c.V0), c.att.m), msg: 'Check which particle this is, and use its mass.' },
            { value: speed(QE * abs(c.Vz0), c.rep.m), msg: 'The particle has to get all the way to the center, where the potential is largest in size. Use V at z = 0.' },
            { value: speed(QE * abs(c.V0) / 2, c.rep.m), msg: 'Kinetic energy is ½mv²; check the factor of 2 when you solve for v.' }
          ];
        } },
      { id: 'e', label: 'e', type: 'choice',
        prompt: function (p) { var c = this.__p.calc(p); return R`Where on the axis is the ${c.att.name} from part (c) moving fastest?`; },
        options: function () {
          var why = 'Speed is greatest where kinetic energy is greatest, which is where the potential energy qV is lowest. Where on the axis is that for this particle?';
          return [
            { id: 'center', text: 'At the center of the ring.' },
            { id: 'peak', text: 'Where the field is strongest, at |z| = R/√2.', why: 'The force is largest there, but the particle keeps speeding up as long as the force points the way it moves. ' + why },
            { id: 'start', text: 'Just after it is released.', why: why },
            { id: 'same', text: 'Nowhere in particular: its speed stays the same once it starts moving.', why: 'There is a net force on it all the way in. ' + why }
          ];
        },
        answer: function () { return 'center'; } }
    ],

    solution: function (p) {
      var c = this.calc(p), lam = c.att.name;
      return R`
<p><b>(a)</b> Every piece \(dq\) of the ring is the same distance \(\sqrt{z^2+R^2}\) from the point, so no integral over angles is even needed:</p>
\[V(z)=\int\frac{k\,dq}{\sqrt{z^2+R^2}}=\frac{Q}{4\pi\varepsilon_0\sqrt{z^2+R^2}}\]
<p><b>(b)</b> On the axis, by symmetry, the field points along <i>z</i>:</p>
\[E_z=-\frac{dV}{dz}=-\frac{Q}{4\pi\varepsilon_0}\Big(-\tfrac12\Big)(z^2+R^2)^{-3/2}(2z)=\frac{Qz}{4\pi\varepsilon_0(z^2+R^2)^{3/2}}\]
<p><b>(c)</b> With your numbers, \(V(z_0)=${tex(c.Vz0)}\ \text{V}\) and \(V(0)=kQ/R=${tex(c.V0)}\ \text{V}\). Energy is conserved, \(K_f=-q\,\Delta V\):</p>
\[\tfrac12 m v^2=-q\big(V(0)-V(z_0)\big)=-(${tex(c.att.q)})(${tex(c.V0 - c.Vz0)})=${tex(c.K1)}\ \text{J}\]
\[v=\sqrt{\frac{2(${tex(c.K1)})}{${tex(c.att.m)}}}=${tex(c.v1)}\ \text{m/s}=${tex(c.v1 / 1e3)}\ \text{km/s}\]
<p><b>(d)</b> The ${c.rep.name} is repelled, so it slows down as it approaches; the potential is largest in size at the center. Starting from \(V=0\), it just makes it if its kinetic energy covers \(qV(0)\):</p>
\[\tfrac12 m v_{min}^2=q\,V(0)=${tex(c.K2)}\ \text{J}\ \Rightarrow\ v_{min}=${tex(c.v2 / 1e3)}\ \text{km/s}\]
<p><b>(e)</b> For the ${lam}, \(U=qV(z)\) is lowest at the center (the graph below shows \(V(z)\)). It speeds up all the way in, passes through the center at its top speed, then slows down on the far side: it oscillates through the ring. So it is fastest <b>at the center</b>, where the field, and so the force, is zero.</p>`;
    },
    solutionFigure: true
  });

  /* =====================================================================
   * 9.3 Potential of a non-uniform rod   (integration, scalar superposition)
   * ===================================================================== */
  problems.push({
    id: 'u9-rod-potential',
    title: 'Potential beyond the thin end of a rod',
    topic: 'Potential of a continuous distribution by integration',
    difficulty: 4,
    minutes: 15,

    generate: function (rng) {
      // keep L/d >= 3: for a short rod far away, the point-charge shortcut lands within a few percent of the answer
      var Lcm = rng.step(30, 80, 5), dcm = rng.step(5, Math.min(25, Lcm / 3), 2.5);
      return { Lcm: Lcm, dcm: dcm, Q: rng.step(2, 9, 0.5), sgn: rng.sign(), q: rng.step(1, 5, 0.5) * rng.sign() };
    },

    calc: function (p) {
      var L = p.Lcm / 100, d = p.dcm / 100, Q = p.sgn * p.Q * 1e-6, q = p.q * 1e-9;
      var alpha = 2 * Q / (L * L), u = L / d;
      var V = K * alpha * (L - d * Math.log(1 + u));
      var Vuni = K * Q / L * Math.log(1 + u);
      return { L: L, d: d, Q: Q, q: q, alpha: alpha, u: u, V: V, Vuni: Vuni, Wfield: -q * V,
               Vcent: K * Q / (d + 2 * L / 3), Vend: K * Q / d };
    },

    statement: function (p) {
      var c = this.calc(p);
      return R`<p>A thin rod of length \(L=${g(p.Lcm)}\ \text{cm}\) lies on the <i>x</i>-axis from \(x=0\) to \(x=L\). Its linear charge density grows from zero at the left end,
        \[\lambda(x)=\alpha x,\]
        and the rod's total charge is \(Q=${sgnStr(c.Q)}${g(p.Q)}\ \mu\text{C}\). Point P is on the <i>x</i>-axis a distance \(d=${g(p.dcm)}\ \text{cm}\) to the <em>left</em> of the rod, at \(x=-d\). Take \(V=0\) infinitely far away.</p>`;
    },

    parts: [
      { id: 'a', label: 'a', type: 'expr', vars: ['alpha', 'L', 'd', 'eps0'],
        prompt: function () { return R`Find the electric potential at P in terms of \(\alpha\), \(L\), \(d\) and \(\varepsilon_0\) (you may also use \(k\)).`; },
        answer: function () { return 'alpha*(L-d*ln(1+L/d))/(4*pi*eps0)'; },
        traps: function () { return [
          { expr: 'alpha*L^2/(8*pi*eps0*d)', msg: 'That puts all of the charge αL²/2 at the end of the rod nearest P. Each slice is a different distance from P: integrate.' },
          { expr: 'alpha*L*ln(1+L/d)/(8*pi*eps0)', msg: 'That is the potential of a <em>uniform</em> rod with the same total charge. Here dq = αx dx, which changes the integrand.' },
          { expr: 'alpha*(L+d*ln(1+L/d))/(4*pi*eps0)', msg: 'Check the sign when you split x/(x + d) into 1 − d/(x + d).' },
          { expr: 'alpha*d*ln(1+L/d)/(4*pi*eps0)', msg: 'Your integral is missing a term. Write x/(x + d) = 1 − d/(x + d) and integrate both pieces.' },
          { expr: 'alpha*L/(4*pi*eps0)', msg: 'Your integral is missing the logarithm term. Write x/(x + d) = 1 − d/(x + d) and integrate both pieces.' }
        ]; } },
      { id: 'b', label: 'b',
        prompt: function () { return R`Use your numbers to find the potential at P.`; },
        unit: R`\text{kV}`, scale: 1e3,
        answer: function (p) { return this.__p.calc(p).V; },
        traps: function (p) {
          var c = this.__p.calc(p);
          return [
            { value: c.Vcent, msg: 'Treating the rod as a point charge at its centroid (2L/3 from the left end) is only an approximation, because 1/r is not linear in position. Integrate instead.' },
            { value: c.Vuni, msg: 'That is the potential of a <em>uniform</em> rod with the same charge. This rod’s charge is concentrated at its far end.' },
            { value: c.Vend, msg: 'That puts all the charge at the end nearest P.' },
            { value: K * (c.Q / (c.L * c.L)) * (c.L - c.d * Math.log(1 + c.u)), msg: 'Find α from Q = ∫αx dx = αL²/2, so α = 2Q/L².' }
          ];
        } },
      { id: 'c', label: 'c',
        prompt: function (p) { return R`A small charge \(q=${signed(p.q)}\ \text{nC}\) moves from very far away to P. How much work does the rod's electric field do on it?`; },
        unit: R`\mu\text{J}`, scale: 1e-6,
        answer: function (p) { return this.__p.calc(p).Wfield; },
        traps: function (p) {
          var c = this.__p.calc(p);
          return [
            { value: -c.q * c.Vuni, msg: 'That uses a uniform rod’s potential. Use the potential you found in (b).' },
            { value: -c.q * c.Vcent, msg: 'That uses the point-charge estimate of the potential. Use the potential you found in (b).' }
          ];
        } },
      { id: 'd', label: 'd', type: 'choice',
        prompt: function () { return R`Compare a second rod with the same length and the same total charge \(Q\), but with the charge spread <em>uniformly</em>. How does the potential it makes at P compare with this rod's?`; },
        options: function () {
          return [
            { id: 'less', text: 'This rod’s potential at P is smaller in size, because more of its charge is far from P.' },
            { id: 'more', text: 'This rod’s potential at P is larger in size, because its charge density reaches a higher peak.', why: 'The potential adds up k dq/r. Where along this rod is most of its charge, relative to P?' },
            { id: 'sameQ', text: 'They are equal, because both rods carry the same total charge.', why: 'The total charge is the same, but each piece contributes k dq/r, so how far the charge sits from P matters.' },
            { id: 'scalar', text: 'They are equal, because potential is a scalar and does not depend on direction.', why: 'Being a scalar means there are no components to cancel, but each piece still contributes k dq/r. Where does each rod keep its charge?' }
          ];
        },
        answer: function () { return 'less'; } }
    ],

    solution: function (p) {
      var c = this.calc(p);
      return R`
<p><b>(a)</b> A slice \(dq=\alpha x\,dx\) at position \(x\) is a distance \(x+d\) from P. Potentials add as scalars:</p>
\[V_P=k\alpha\int_0^L\frac{x\,dx}{x+d}=k\alpha\int_0^L\Big(1-\frac{d}{x+d}\Big)dx=k\alpha\Big[L-d\ln\Big(1+\frac Ld\Big)\Big]=\frac{\alpha}{4\pi\varepsilon_0}\Big[L-d\ln\Big(1+\frac Ld\Big)\Big]\]
<p><b>(b)</b> From \(Q=\int_0^L\alpha x\,dx=\alpha L^2/2\), \(\alpha=2Q/L^2=${tex(c.alpha)}\ \text{C/m}^2\). With \(L/d=${tex(c.u)}\):</p>
\[V_P=(8.99\times10^9)(${tex(c.alpha)})\big[${tex(c.L)}-${tex(c.d)}\ln(${tex(1 + c.u)})\big]=${tex(c.V)}\ \text{V}=${tex(c.V / 1e3)}\ \text{kV}\]
<p><b>(c)</b> The field's work is the negative of the change in potential energy, from \(U=0\) far away to \(U=qV_P\):</p>
\[W_{field}=-q\,(V_P-0)=-(${tex(c.q)})(${tex(c.V)})=${tex(c.Wfield)}\ \text{J}=${tex(c.Wfield * 1e6)}\ \mu\text{J}\]
<p><b>(d)</b> The uniform rod gives \(V=\dfrac{kQ}{L}\ln\Big(1+\dfrac Ld\Big)=${tex(c.Vuni / 1e3)}\ \text{kV}\). This rod's charge is piled up at its far end, away from P, so each coulomb contributes less: \(|V_P|\) is <b>smaller</b> for this rod.</p>`;
    }
  });

  /* =====================================================================
   * 9.4 Reading a graph of V(x)   (E = -dV/dx, W = -qΔV, energy)
   * ===================================================================== */
  problems.push({
    id: 'u9-v-graph',
    title: 'Reading a graph of the potential',
    topic: 'E from the slope of V; work and energy',
    difficulty: 3,
    minutes: 12,

    generate: function (rng) {
      var s = rng.step(2, 5, 1), u = rng.pick([10, 20, 25, 40, 50]);
      for (;;) {
        var m = [rng.int(-3, 3), rng.int(-3, 3), rng.int(-3, 3), rng.int(-3, 3)], k0 = rng.int(-2, 3);
        var knots = [k0]; m.forEach(function (x) { knots.push(knots[knots.length - 1] + x); });
        var span = Math.max.apply(null, knots) - Math.min.apply(null, knots);
        var mags = {}; m.forEach(function (x) { mags[abs(x)] = 1; });
        var kA = k0 + m[0] / 2, kD = knots[3] + m[3] / 2;
        var vOverX = abs(knots[1] + m[1] / 2) / (1.5 * abs(m[1]));          // |V_B / x_B| over |slope at B|: keep V/x from matching E by luck
        if (m[1] !== 0 && Object.keys(mags).length >= 3 && span >= 3 && span <= 7 && abs(kA - kD) >= 1 && abs(vOverX - 1) > 0.15) break;
      }
      // a proton passes A heading in +x; pick its speed so it clears the highest potential between A and D
      // and big enough that its starting kinetic energy is a real part of the answer
      var top = Math.max(kA, knots[1], knots[2], knots[3], kD), need = Math.sqrt(2 * QE * Math.max(top - kA, 0.5) * u * 1.5 / MP) / 1e3;
      var need2 = Math.sqrt(2 * QE * 0.35 * abs(kA - kD) * u / MP) / 1e3;
      var v0 = Math.max(100, Math.ceil(Math.max(need, need2) / 10) * 10) + rng.step(0, 150, 10);
      return { s: s, u: u, k0: k0, m: m, q: rng.step(1, 5, 0.5) * rng.sign(), v0: v0 };
    },

    calc: function (p) {
      var s = p.s / 100, knots = [p.k0];
      p.m.forEach(function (x) { knots.push(knots[knots.length - 1] + x); });
      var Vk = knots.map(function (k) { return k * p.u; });                    // volts at x = 0, s, 2s, 3s, 4s
      var pts = ['A', 'B', 'C', 'D'], xs = {}, Vs = {}, Es = {};
      pts.forEach(function (n, i) { xs[n] = (i + 0.5) * s; Vs[n] = (Vk[i] + Vk[i + 1]) / 2; Es[n] = -(Vk[i + 1] - Vk[i]) / s; });
      var V = function (x) { var i = Math.min(3, Math.max(0, Math.floor(x / s))); return Vk[i] + (Vk[i + 1] - Vk[i]) * (x / s - i); };
      var q = p.q * 1e-6, v0 = p.v0 * 1e3;
      var KD = 0.5 * MP * v0 * v0 + QE * (Vs.A - Vs.D);
      var pathAbs = 0, xsAll = [xs.A, s, 2 * s, 3 * s, xs.D];
      for (var i = 1; i < xsAll.length; i++) pathAbs += abs(V(xsAll[i]) - V(xsAll[i - 1]));
      return { s: s, Vk: Vk, xs: xs, Vs: Vs, Es: Es, V: V, q: q, v0: v0, W: q * (Vs.A - Vs.D), pathAbs: pathAbs, KD: KD, vD: speed(KD, MP) };
    },

    statement: function (p) {
      return R`<p>The graph shows the electric potential \(V\) along the <i>x</i>-axis in a region where the field points along the axis. The potential changes linearly between the marked positions, which are \(${g(p.s)}\ \text{cm}\) apart; each horizontal grid line is \(${g(p.u)}\ \text{V}\).
        Points A, B, C and D are each halfway between two marked positions.</p>`;
    },

    parts: [
      { id: 'a', label: 'a',
        prompt: function () { return R`Find the <i>x</i>-component of the electric field, \(E_x\), at point B.`; },
        unit: R`\text{V/m}`, scale: 1,
        answer: function (p) { return this.__p.calc(p).Es.B; },
        traps: function (p) {
          var c = this.__p.calc(p);
          return [
            { value: c.Es.B / 100, msg: 'Convert the spacing to meters before you take the slope: 1 cm = 0.01 m.' },
            { value: -c.Vs.B / c.xs.B, msg: 'The field is set by the slope of V(x), not by V divided by x.' },
            { value: c.Vs.B / c.xs.B, msg: 'The field is set by the slope of V(x), not by V divided by x.' }
          ];
        } },
      { id: 'b', label: 'b', type: 'rank', items: ['A', 'B', 'C', 'D'],
        prompt: function () { return R`Rank the <b>magnitude</b> of the electric field at A, B, C and D, greatest first. Use = for a tie.`; },
        values: function (p) { var c = this.__p.calc(p); return { A: abs(c.Es.A), B: abs(c.Es.B), C: abs(c.Es.C), D: abs(c.Es.D) }; },
        traps: function (p) {
          var c = this.__p.calc(p);
          var txt = function (gr) { return gr.map(function (x) { return x.slice().sort().join('='); }).join('>'); };
          var byV = Engine.rankAnswer({ items: ['A', 'B', 'C', 'D'], values: function () { return c.Vs; } }, p);
          var byAbsV = Engine.rankAnswer({ items: ['A', 'B', 'C', 'D'], values: function () { return { A: abs(c.Vs.A), B: abs(c.Vs.B), C: abs(c.Vs.C), D: abs(c.Vs.D) }; } }, p);
          var bySigned = Engine.rankAnswer({ items: ['A', 'B', 'C', 'D'], values: function () { return c.Es; } }, p);
          var want = txt(Engine.rankAnswer(this, p));
          return [
            { test: function (gr) { var t = txt(gr); return t !== want && (t === txt(byV) || t === txt(byAbsV)); }, msg: 'That ranks the potential itself. The field depends on how steeply V changes: |E| = |dV/dx|.' },
            { test: function (gr) { return txt(gr) !== want && txt(gr) === txt(bySigned); }, msg: 'That ranks E<sub>x</sub> with its sign. The question asks for the magnitude: a steep downhill counts as much as a steep uphill.' }
          ];
        } },
      { id: 'c', label: 'c',
        prompt: function (p) { return R`A particle with charge \(q=${signed(p.q)}\ \mu\text{C}\) moves from A to D. How much work does the electric field do on it?`; },
        unit: R`\mu\text{J}`, scale: 1e-6,
        answer: function (p) { return this.__p.calc(p).W; },
        traps: function (p) {
          var c = this.__p.calc(p), out = [];
          if (abs(c.pathAbs - abs(c.Vs.A - c.Vs.D)) > 0.05 * abs(c.Vs.A - c.Vs.D)) {
            out.push({ value: abs(c.q) * c.pathAbs, msg: 'The work the field does depends only on the endpoints: W = −qΔV = q(V<sub>A</sub> − V<sub>D</sub>). The ups and downs in between cancel.' });
            out.push({ value: -abs(c.q) * c.pathAbs, msg: 'The work the field does depends only on the endpoints: W = −qΔV = q(V<sub>A</sub> − V<sub>D</sub>). The ups and downs in between cancel.' });
          }
          return out;
        } },
      { id: 'd', label: 'd',
        prompt: function (p) { return R`A proton passes point A moving in the \(+x\) direction at \(${g(p.v0)}\ \text{km/s}\). No other forces act on it. How fast is it moving when it reaches D?`; },
        unit: R`\text{km/s}`, scale: 1e3, signless: true,
        answer: function (p) { return this.__p.calc(p).vD; },
        traps: function (p) {
          var c = this.__p.calc(p), K0 = 0.5 * MP * c.v0 * c.v0;
          return [
            { value: speed(K0 - QE * (c.Vs.A - c.Vs.D), MP), msg: 'Check the sign of the energy change. A positive charge gains kinetic energy when it moves to lower potential: ΔK = −qΔV.' },
            { value: speed(QE * abs(c.Vs.A - c.Vs.D), MP), msg: 'The proton was already moving at A. Add the change in kinetic energy to its starting kinetic energy.' },
            { value: c.v0 + speed(QE * abs(c.Vs.A - c.Vs.D), MP), msg: 'Kinetic energies add, not speeds. Find K<sub>D</sub> = K<sub>A</sub> − qΔV first, then the speed.' }
          ];
        } },
      { id: 'e', label: 'e', type: 'choice',
        prompt: function () { return R`An electron is placed at point C. Which way does the electric force on it point?`; },
        options: function () {
          var why = 'The field is E<sub>x</sub> = −dV/dx, and the force on the electron is (−e)E. Which way does V(x) slope at C?';
          return [
            { id: '+x', text: 'Toward +x.', why: why },
            { id: '-x', text: 'Toward −x.', why: why },
            { id: 'none', text: 'There is no electric force on it.', why: why },
            { id: 'cannot', text: 'It cannot be found from a graph of V alone.', why: 'The graph is enough: its slope gives the field. ' + why }
          ];
        },
        answer: function (p) { var m = p.m[2]; return m > 0 ? '+x' : m < 0 ? '-x' : 'none'; } }
    ],

    solution: function (p) {
      var c = this.calc(p), rk = Engine.rankText(Engine.rankAnswer(this.parts[1], p));
      var Fdir = p.m[2] > 0 ? 'toward +x' : p.m[2] < 0 ? 'toward −x' : 'zero';
      return R`
<p><b>(a)</b> At B the potential changes by \(${g(p.m[1] * p.u)}\ \text{V}\) over \(${g(p.s)}\ \text{cm}\), so</p>
\[E_x=-\frac{dV}{dx}=-\frac{${g(p.m[1] * p.u)}\ \text{V}}{${tex(c.s)}\ \text{m}}=${tex(c.Es.B)}\ \text{V/m}\]
<p><b>(b)</b> The magnitudes of the slopes give \(|E_A|=${tex(abs(c.Es.A))}\), \(|E_B|=${tex(abs(c.Es.B))}\), \(|E_C|=${tex(abs(c.Es.C))}\) and \(|E_D|=${tex(abs(c.Es.D))}\ \text{V/m}\), so the ranking is <b>${rk}</b>. The graph below shows \(E_x(x)\). The height of V does not matter; only how steeply it changes.</p>
<p><b>(c)</b> Reading the graph, \(V_A=${g(c.Vs.A)}\ \text{V}\) and \(V_D=${g(c.Vs.D)}\ \text{V}\). The field's work depends only on the endpoints:</p>
\[W=-q\,\Delta V=q\,(V_A-V_D)=(${tex(c.q)}\ \text{C})(${g(c.Vs.A - c.Vs.D)}\ \text{V})=${tex(c.W)}\ \text{J}=${tex(c.W * 1e6)}\ \mu\text{J}\]
<p><b>(d)</b> Energy is conserved: \(K_D=K_A+e\,(V_A-V_D)\).</p>
\[K_D=\tfrac12(1.67\times10^{-27})(${tex(c.v0)})^2+(1.60\times10^{-19})(${g(c.Vs.A - c.Vs.D)})=${tex(c.KD)}\ \text{J}\ \Rightarrow\ v_D=${tex(c.vD / 1e3)}\ \text{km/s}\]
<p>The proton is fast enough to clear the highest potential between A and D, so it does get there.</p>
<p><b>(e)</b> The force on an electron is \(F_x=-eE_x=e\,\dfrac{dV}{dx}\): it points toward <em>higher</em> potential. At C the potential ${p.m[2] > 0 ? 'rises toward +x' : p.m[2] < 0 ? 'falls toward +x' : 'is flat'}, so the force is <b>${Fdir}</b>.</p>`;
    },
    solutionFigure: true
  });

  /* =====================================================================
   * 9.5 Two charged spheres fly apart   (energy + momentum)
   * ===================================================================== */
  problems.push({
    id: 'u9-two-spheres',
    title: 'Two charged spheres fly apart',
    topic: 'Conservation of energy and momentum',
    difficulty: 4,
    minutes: 12,

    generate: function (rng) {
      var m1 = rng.step(2, 20, 1), m2 = rng.step(2, 20, 1);
      while (Math.max(m1, m2) < 1.4 * Math.min(m1, m2)) m2 = rng.step(2, 20, 1);      // unequal enough that "equal shares" is clearly wrong
      var sg = rng.sign();
      return { m1: m1, m2: m2, q1: rng.step(1, 5, 0.5) * sg, q2: rng.step(1, 5, 0.5) * sg, dcm: rng.step(4, 16, 1) };
    },

    calc: function (p) {
      var m1 = p.m1 / 1000, m2 = p.m2 / 1000, q1 = p.q1 * 1e-6, q2 = p.q2 * 1e-6, d = p.dcm / 100;
      var U = K * q1 * q2 / d, M = m1 + m2;
      var v1 = Math.sqrt(2 * U * m2 / (m1 * M)), v2 = m1 * v1 / m2;
      return { m1: m1, m2: m2, q1: q1, q2: q2, d: d, U: U, v1: v1, v2: v2, K1: 0.5 * m1 * v1 * v1, K2: 0.5 * m2 * v2 * v2 };
    },

    statement: function (p) {
      return R`<p>Two small charged spheres are held a distance \(d=${g(p.dcm)}\ \text{cm}\) apart, far from everything else. Sphere 1 has mass \(m_1=${g(p.m1)}\ \text{g}\) and charge \(q_1=${signed(p.q1)}\ \mu\text{C}\);
        sphere 2 has mass \(m_2=${g(p.m2)}\ \text{g}\) and charge \(q_2=${signed(p.q2)}\ \mu\text{C}\). Both are released from rest at the same moment, and only their electric forces on each other act.</p>`;
    },

    parts: [
      { id: 'a', label: 'a',
        prompt: function () { return R`Find the electric potential energy of the pair just before release.`; },
        unit: R`\text{J}`, scale: 1,
        answer: function (p) { return this.__p.calc(p).U; },
        traps: function (p) { var c = this.__p.calc(p); return [
          { value: c.U / c.d, msg: 'Potential energy goes as 1/r, not 1/r². That is the size of the force between them.' },
          { value: 2 * c.U, msg: 'A pair has one potential energy, kq₁q₂/d. It belongs to the pair, not to each sphere.' }
        ]; } },
      { id: 'b', label: 'b', type: 'expr', vars: ['q1', 'q2', 'm1', 'm2', 'd', 'eps0'],
        prompt: function () { return R`Find the speed \(v_1\) of sphere 1 once the spheres are very far apart, in terms of \(q_1\), \(q_2\), \(m_1\), \(m_2\), \(d\) and \(\varepsilon_0\) (you may also use \(k\)).`; },
        answer: function () { return 'sqrt(q1*q2*m2/(2*pi*eps0*d*m1*(m1+m2)))'; },
        traps: function () { return [
          { expr: 'sqrt(q1*q2/(2*pi*eps0*d*m1))', msg: 'That gives all of the energy to sphere 1. Both spheres move, and momentum is conserved, so they share it.' },
          { expr: 'sqrt(q1*q2/(4*pi*eps0*d*m1))', msg: 'Equal shares of the kinetic energy would be right only for equal masses. Use momentum conservation, m₁v₁ = m₂v₂, to split it.' },
          { expr: 'sqrt(q1*q2*m1/(2*pi*eps0*d*m2*(m1+m2)))', msg: 'The masses are swapped. The lighter sphere ends up moving faster.' },
          { expr: 'sqrt(q1*q2*m2/(4*pi*eps0*d*m1*(m1+m2)))', msg: 'Check the factor of 2 from ½mv² as you solve for v₁.' }
        ]; } },
      { id: 'c', label: 'c',
        prompt: function () { return R`Use your numbers to find \(v_1\).`; },
        unit: R`\text{m/s}`, scale: 1, signless: true,
        answer: function (p) { return this.__p.calc(p).v1; },
        traps: function (p) { var c = this.__p.calc(p); return [
          { value: Math.sqrt(2 * c.U / c.m1), msg: 'That gives all of the energy to sphere 1. Momentum is conserved, so sphere 2 takes its share.' },
          { value: Math.sqrt(c.U / c.m1), msg: 'Equal shares of the energy would be right only for equal masses. Use m₁v₁ = m₂v₂.' },
          { value: c.v2, msg: 'That is sphere 2’s speed. The heavier sphere moves more slowly.' },
          { value: c.v1 / Math.sqrt(1000), msg: 'Convert the masses from grams to kilograms.' }
        ]; } },
      { id: 'd', label: 'd',
        prompt: function () { return R`Find the speed \(v_2\) of sphere 2 once the spheres are very far apart.`; },
        unit: R`\text{m/s}`, scale: 1, signless: true,
        answer: function (p) { return this.__p.calc(p).v2; },
        traps: function (p) { var c = this.__p.calc(p); return [
          { value: Math.sqrt(2 * c.U / c.m2), msg: 'That gives all of the energy to sphere 2. Momentum is conserved, so sphere 1 takes its share.' },
          { value: c.v1, msg: 'That is sphere 1’s speed. Use momentum conservation: m₁v₁ = m₂v₂.' },
          { value: c.m2 * c.v1 / c.m1, msg: 'Momentum conservation gives v₂ = m₁v₁/m₂. Check which mass goes on top.' }
        ]; } },
      { id: 'e', label: 'e', type: 'choice',
        prompt: function () { return R`At the instant the separation has grown to \(2d\), what fraction of its final kinetic energy does sphere 1 have?`; },
        options: function () {
          var why = 'At separation 2d the potential energy kq₁q₂/r is half of its starting value. How much energy has been released, and does the way it is shared change as the spheres move apart?';
          return [
            { id: 'half', text: 'One half.' },
            { id: 'quarter', text: 'One quarter, because the force falls off as 1/r².', why: why },
            { id: 'three', text: 'Three quarters.', why: why },
            { id: 'depends', text: 'It depends on the two masses.', why: 'The masses set how the energy is split, but the total momentum stays zero, so the split is the same fraction at every instant. ' + why }
          ];
        },
        answer: function () { return 'half'; } }
    ],

    solution: function (p) {
      var c = this.calc(p);
      return R`
<p><b>(a)</b> \(U_0=\dfrac{kq_1q_2}{d}=\dfrac{(8.99\times10^9)(${tex(c.q1)})(${tex(c.q2)})}{${tex(c.d)}}=${tex(c.U)}\ \text{J}\). The charges have the same sign, so it is positive: the pair has energy to give.</p>
<p><b>(b)</b> No outside forces act, so momentum stays zero and energy is conserved. Far apart, \(U\to0\):</p>
\[m_1v_1=m_2v_2,\qquad \tfrac12m_1v_1^2+\tfrac12m_2v_2^2=\frac{q_1q_2}{4\pi\varepsilon_0d}\]
<p>Substituting \(v_2=m_1v_1/m_2\) gives \(\tfrac12m_1v_1^2\big(1+\tfrac{m_1}{m_2}\big)=U_0\), so</p>
\[v_1=\sqrt{\frac{2U_0\,m_2}{m_1(m_1+m_2)}}=\sqrt{\frac{q_1q_2\,m_2}{2\pi\varepsilon_0\,d\,m_1(m_1+m_2)}}\]
<p><b>(c)</b> \(v_1=\sqrt{\dfrac{2(${tex(c.U)})(${tex(c.m2)})}{(${tex(c.m1)})(${tex(c.m1 + c.m2)})}}=${tex(c.v1)}\ \text{m/s}\)</p>
<p><b>(d)</b> \(v_2=\dfrac{m_1}{m_2}v_1=${tex(c.v2)}\ \text{m/s}\). Check: \(K_1+K_2=${tex(c.K1)}+${tex(c.K2)}=${tex(c.K1 + c.K2)}\ \text{J}=U_0\).</p>
<p><b>(e)</b> At separation \(2d\) the potential energy is \(U_0/2\), so half of \(U_0\) has become kinetic energy. Because \(m_1v_1=m_2v_2\) at every instant, the ratio \(K_1/K_2=m_2/m_1\) never changes: each sphere always holds the same fraction of the released energy. So sphere 1 has <b>one half</b> of its final kinetic energy.</p>`;
    }
  });

  /* =====================================================================
   * 9.6 Proton fired at a charged sphere   (V inside and outside an insulator)
   * ===================================================================== */
  problems.push({
    id: 'u9-sphere-probe',
    title: 'A proton fired at a charged sphere',
    topic: 'Potential inside an insulator; turning points',
    difficulty: 4,
    minutes: 15,

    generate: function (rng) {
      var Rcm = rng.step(4, 12, 1), Q = rng.step(5, 40, 5), f = rng.step(0.5, 0.85, 0.05);
      var vs = Math.sqrt(2 * QE * K * Q * 1e-9 / (MP * Rcm / 100)) / 1e3;          // km/s needed to reach the surface
      return { Rcm: Rcm, Q: Q, v0: Number((f * vs).toPrecision(3)) };
    },

    calc: function (p) {
      var Rr = p.Rcm / 100, Q = p.Q * 1e-9, v0 = p.v0 * 1e3, K0 = 0.5 * MP * v0 * v0;
      var Vout = function (r) { return K * Q / r; }, Vin = function (r) { return K * Q * (3 * Rr * Rr - r * r) / (2 * Rr * Rr * Rr); };
      var V = function (r) { return r >= Rr ? Vout(r) : Vin(r); };
      var rmin = K * Q * QE / K0;
      return { R: Rr, Q: Q, v0: v0, K0: K0, V: V, VR: Vout(Rr), Vc: Vin(0), rmin: rmin,
               vs: speed(QE * Vout(Rr), MP), vc: speed(QE * Vin(0), MP), amin: QE * K * Q / (rmin * rmin) / MP };
    },

    statement: function (p) {
      return R`<p>An insulating sphere of radius \(R=${g(p.Rcm)}\ \text{cm}\) carries a charge \(Q=+${g(p.Q)}\ \text{nC}\) spread uniformly through its volume, and it is held fixed. A very narrow tunnel is drilled straight through it along a diameter; the tunnel removes a negligible amount of charge.
        A proton starts very far away and is fired straight at the sphere's center with speed \(v_0=${g(p.v0)}\ \text{km/s}\). Take \(V=0\) infinitely far away.</p>`;
    },

    parts: [
      { id: 'a', label: 'a',
        prompt: function () { return R`How close to the center of the sphere does the proton get before it turns around?`; },
        unit: R`\text{cm}`, scale: 0.01,
        answer: function (p) { return this.__p.calc(p).rmin; },
        traps: function (p) { var c = this.__p.calc(p); return [
          { value: c.rmin - c.R, msg: 'That is the distance from the surface. The question asks for the distance from the center.' },
          { value: c.rmin / 2, msg: 'Kinetic energy is ½mv². Check the factor of ½.' },
          { value: c.rmin * MP / ME, msg: 'Use the proton’s mass.' }
        ]; } },
      { id: 'b', label: 'b',
        prompt: function () { return R`What is the smallest launch speed (from very far away) that would let the proton just reach the sphere's surface?`; },
        unit: R`\text{km/s}`, scale: 1e3, signless: true,
        answer: function (p) { return this.__p.calc(p).vs; },
        traps: function (p) { var c = this.__p.calc(p); return [
          { value: c.vs / Math.SQRT2, msg: 'Kinetic energy is ½mv². Check the factor of 2 as you solve for v.' },
          { value: c.vs * Math.sqrt(MP / ME), msg: 'Use the proton’s mass.' }
        ]; } },
      { id: 'c', label: 'c', type: 'expr', vars: ['Q', 'R', 'r', 'eps0'],
        prompt: function () { return R`Find the electric potential \(V(r)\) at a distance \(r\lt R\) from the center (inside the sphere), in terms of \(Q\), \(R\), \(r\) and \(\varepsilon_0\).`; },
        answer: function () { return 'Q*(3*R^2-r^2)/(8*pi*eps0*R^3)'; },
        traps: function () { return [
          { expr: 'Q/(4*pi*eps0*R)', msg: 'A constant potential inside is true for a conductor, where E = 0. Inside this insulator the field is not zero, so V keeps rising as you go in.' },
          { expr: 'Q*r^2/(8*pi*eps0*R^3)', msg: 'You integrated the field from the center, which sets V(0) = 0. With V = 0 at infinity, start from V(R) = kQ/R and integrate inward: V(r) = V(R) − ∫<sub>R</sub><sup>r</sup> E dr.' },
          { expr: '-Q*r^2/(8*pi*eps0*R^3)', msg: 'You integrated the field from the center, which sets V(0) = 0. With V = 0 at infinity, start from V(R) = kQ/R and integrate inward: V(r) = V(R) − ∫<sub>R</sub><sup>r</sup> E dr.' },
          { expr: 'Q*(3*R^2+r^2)/(8*pi*eps0*R^3)', msg: 'Check the sign of the integral. V must decrease as r grows toward the surface, because the field points outward.' },
          { expr: 'Q/(4*pi*eps0*r)', msg: 'That is the potential outside the sphere. Inside, a Gaussian sphere of radius r encloses only part of the charge.' }
        ]; } },
      { id: 'd', label: 'd',
        prompt: function () { return R`What is the smallest launch speed (from very far away) that would let the proton reach the center of the sphere, through the tunnel?`; },
        unit: R`\text{km/s}`, scale: 1e3, signless: true,
        answer: function (p) { return this.__p.calc(p).vc; },
        traps: function (p) { var c = this.__p.calc(p); return [
          { value: c.vs, msg: 'That is enough to reach the surface. Inside the insulator the field still pushes the proton back, so the potential keeps rising toward the center.' },
          { value: speed(QE * (c.Vc - c.VR), MP), msg: 'The proton starts very far away, where V = 0, not at the surface.' },
          { value: speed(QE * 2 * c.VR, MP), msg: 'Check V(0) from part (c): at r = 0 it is 3kQ/(2R).' }
        ]; } },
      { id: 'e', label: 'e', type: 'choice',
        prompt: function () { return R`At the instant the proton in part (a) is closest to the sphere, what is its acceleration?`; },
        options: function () {
          return [
            { id: 'away', text: 'It points away from the sphere and is not zero.' },
            { id: 'zero', text: 'It is zero, because the proton is momentarily at rest.', why: 'Being at rest for an instant does not remove the force. What electric force acts on the proton at that point?' },
            { id: 'toward', text: 'It points toward the sphere.', why: 'Both the sphere and the proton are positive. Which way does the force between them point?' },
            { id: 'cancel', text: 'It is zero, because the forces from different parts of the sphere cancel there.', why: 'Outside the sphere the field is that of a point charge Q at the center, which is not zero.' }
          ];
        },
        answer: function () { return 'away'; } }
    ],

    solution: function (p) {
      var c = this.calc(p);
      return R`
<p><b>(a)</b> The proton starts where \(V=0\) with \(K_0=\tfrac12m_pv_0^2=${tex(c.K0)}\ \text{J}\). At the turning point all of it has become potential energy. Outside the sphere \(V=kQ/r\), so</p>
\[K_0=\frac{kQe}{r_{min}}\ \Rightarrow\ r_{min}=\frac{kQe}{K_0}=\frac{(8.99\times10^9)(${tex(c.Q)})(1.60\times10^{-19})}{${tex(c.K0)}}=${tex(c.rmin * 100)}\ \text{cm}\]
<p>This is larger than \(R\), so the proton turns around outside the sphere, as the formula assumed.</p>
<p><b>(b)</b> To just reach the surface: \(\tfrac12m_pv^2=e\,\dfrac{kQ}{R}=e\,(${tex(c.VR)}\ \text{V})\), so \(v=${tex(c.vs / 1e3)}\ \text{km/s}\).</p>
<p><b>(c)</b> Inside, Gauss's law gives \(E=\dfrac{kQr}{R^3}\). Start from \(V(R)=kQ/R\) and move inward:</p>
\[V(r)=V(R)-\int_R^r\frac{kQr'}{R^3}\,dr'=\frac{kQ}{R}+\frac{kQ}{2R^3}(R^2-r^2)=\frac{Q\,(3R^2-r^2)}{8\pi\varepsilon_0R^3}\]
<p><b>(d)</b> At the center \(V(0)=\dfrac{3kQ}{2R}=${tex(c.Vc)}\ \text{V}\), half again as large as at the surface (see the graph). So \(\tfrac12m_pv^2=eV(0)\) gives \(v=${tex(c.vc / 1e3)}\ \text{km/s}\), which is \(\sqrt{3/2}\) times the answer to (b).</p>
<p><b>(e)</b> At the turning point the proton is at rest for an instant, but the electric force \(kQe/r_{min}^2\) still acts on it, pointing away from the sphere. Its acceleration is <b>away from the sphere</b>, with size \(${tex(c.amin)}\ \text{m/s}^2\). That is why it turns around.</p>`;
    },
    solutionFigure: true
  });

  /* #####################################################################
   * UNIT 10: Conductors and capacitors
   * ##################################################################### */
  function pF(x) { return x * 1e12; }

  /* =====================================================================
   * 10.1 Two distant spheres joined by a wire   (redistribution of charge)
   * ===================================================================== */
  problems.push({
    id: 'u10-two-spheres',
    title: 'Two conducting spheres joined by a wire',
    topic: 'Redistribution of charge between conductors',
    difficulty: 3,
    minutes: 12,

    generate: function (rng) {
      for (;;) {
        var R1 = rng.step(2, 15, 1), R2 = rng.step(2, 15, 1);
        var Q1 = rng.step(2, 20, 1) * rng.sign(), Q2 = rng.step(2, 20, 1) * rng.sign();
        var v1 = Q1 / R1, v2 = Q2 / R2;
        if (Math.max(R1, R2) < 1.5 * Math.min(R1, R2) || abs(Q1 + Q2) < 3) continue;
        if (abs(v1 - v2) < 0.3 * Math.max(abs(v1), abs(v2))) continue;
        // keep "energy before" and "energy after" clearly different from "energy lost"
        var Ui = Q1 * Q1 / R1 + Q2 * Q2 / R2, Uf = (Q1 + Q2) * (Q1 + Q2) / (R1 + R2), lost = Ui - Uf;
        if (Uf < 0.15 * lost || abs(Uf - lost) < 0.15 * lost) continue;
        return { R1: R1, R2: R2, Q1: Q1, Q2: Q2 };
      }
    },

    calc: function (p) {
      var R1 = p.R1 / 100, R2 = p.R2 / 100, Q1 = p.Q1 * 1e-9, Q2 = p.Q2 * 1e-9, Q = Q1 + Q2;
      var Q1f = Q * R1 / (R1 + R2), Q2f = Q * R2 / (R1 + R2);
      var Ui = K * Q1 * Q1 / (2 * R1) + K * Q2 * Q2 / (2 * R2), Uf = K * Q * Q / (2 * (R1 + R2));
      return { R1: R1, R2: R2, Q1: Q1, Q2: Q2, Q: Q, Q1f: Q1f, Q2f: Q2f, V: K * Q / (R1 + R2), V1: K * Q1 / R1, V2: K * Q2 / R2,
               ratio: R2 / R1, Ui: Ui, Uf: Uf, dU: Ui - Uf, E1: K * Q1f / (R1 * R1), E2: K * Q2f / (R2 * R2) };
    },

    statement: function (p) {
      return R`<p>Two conducting spheres are very far apart. Sphere 1 has radius \(R_1=${g(p.R1)}\ \text{cm}\) and charge \(Q_1=${signed(p.Q1)}\ \text{nC}\); sphere 2 has radius \(R_2=${g(p.R2)}\ \text{cm}\) and charge \(Q_2=${signed(p.Q2)}\ \text{nC}\).
        They are then connected by a long, thin conducting wire, and charge flows until nothing more changes. Treat each sphere as isolated (the other is too far away to affect it), ignore the charge on the wire, and take \(V=0\) infinitely far away.</p>`;
    },

    parts: [
      { id: 'a', label: 'a',
        prompt: function () { return R`What is the final charge on sphere 1?`; },
        unit: R`\text{nC}`, scale: 1e-9,
        answer: function (p) { return this.__p.calc(p).Q1f; },
        traps: function (p) { var c = this.__p.calc(p); return [
          { value: c.Q / 2, msg: 'The charge does not split evenly. Charge flows until the two spheres are at the same <em>potential</em>, kQ₁/R₁ = kQ₂/R₂.' },
          { value: c.Q2f, msg: 'That is sphere 2’s share. The larger sphere ends up with more of the charge: Q ∝ R at equal potential.' },
          { value: c.Q1, msg: 'Charge flows through the wire until both spheres are at the same potential, so sphere 1’s charge changes.' }
        ]; } },
      { id: 'b', label: 'b',
        prompt: function () { return R`What is the final potential of the two spheres?`; },
        unit: R`\text{V}`, scale: 1,
        answer: function (p) { return this.__p.calc(p).V; },
        traps: function (p) { var c = this.__p.calc(p); return [
          { value: (c.V1 + c.V2) / 2, msg: 'Averaging the two starting potentials only works for equal spheres. Use conservation of charge together with equal final potentials.' },
          { value: K * c.Q / c.R1, msg: 'The total charge is shared between both spheres, not all on sphere 1. Use either sphere’s own final charge and radius.' },
          { value: K * c.Q / c.R2, msg: 'The total charge is shared between both spheres, not all on sphere 2. Use either sphere’s own final charge and radius.' }
        ]; } },
      { id: 'c', label: 'c',
        prompt: function () { return R`Find the ratio \(\sigma_1/\sigma_2\) of the final surface charge densities on the two spheres.`; },
        unit: R`\text{(no unit)}`, scale: 1,
        answer: function (p) { return this.__p.calc(p).ratio; },
        traps: function (p) { var c = this.__p.calc(p); return [
          { value: 1 / c.ratio, msg: 'That is upside down. σ = Q/(4πR²) and Q ∝ R, so σ ∝ 1/R: the smaller sphere has the larger density.' },
          { value: 1, msg: 'The spheres share a potential, not a charge density. σ = Q/(4πR²) with Q ∝ R gives σ ∝ 1/R.' },
          { value: c.ratio * c.ratio, msg: 'Q itself grows with R, so σ = Q/(4πR²) goes as 1/R, not 1/R².' }
        ]; } },
      { id: 'd', label: 'd',
        prompt: function () { return R`How much electrostatic energy is converted to other forms (heat in the wire, radiation) while the charge redistributes?`; },
        unit: R`\mu\text{J}`, scale: 1e-6,
        answer: function (p) { return this.__p.calc(p).dU; },
        traps: function (p) { var c = this.__p.calc(p); return [
          { value: c.Ui, msg: 'That is the energy before the connection. Some energy is still stored afterward; find the difference.' },
          { value: c.Uf, msg: 'That is the energy stored afterward. Find how much was lost: U<sub>before</sub> − U<sub>after</sub>.' },
          { value: 2 * c.dU, msg: 'The energy of a charged sphere is ½QV = kQ²/(2R). Check the factor of ½.' }
        ]; } },
      { id: 'e', label: 'e', type: 'choice',
        prompt: function () { return R`After the charge has redistributed, where is the electric field strongest: just outside the surface of sphere 1 or of sphere 2?`; },
        options: function () {
          var why = 'Just outside a conductor E = σ/ε₀. Which sphere ended with the larger surface charge density?';
          return [
            { id: 's1', text: 'Just outside sphere 1.', why: why },
            { id: 's2', text: 'Just outside sphere 2.', why: why },
            { id: 'same', text: 'It is the same at both, because they are at the same potential.', why: 'Equal potentials do not mean equal fields. ' + why },
            { id: 'zero', text: 'It is zero just outside both, because they are conductors.', why: 'The field is zero <em>inside</em> a conductor in equilibrium. Just outside, it is σ/ε₀.' }
          ];
        },
        answer: function (p) { return p.R1 < p.R2 ? 's1' : 's2'; } }
    ],

    solution: function (p) {
      var c = this.calc(p), small = p.R1 < p.R2 ? 1 : 2;
      return R`
<p><b>(a)</b> Charge is conserved, \(Q_1'+Q_2'=Q_1+Q_2=${tex(c.Q * 1e9)}\ \text{nC}\), and in equilibrium the connected spheres are one conductor, at one potential: \(kQ_1'/R_1=kQ_2'/R_2\). So each sphere's share is proportional to its radius:</p>
\[Q_1'=(Q_1+Q_2)\frac{R_1}{R_1+R_2}=${tex(c.Q1f * 1e9)}\ \text{nC},\qquad Q_2'=${tex(c.Q2f * 1e9)}\ \text{nC}\]
<p><b>(b)</b> \(V=\dfrac{kQ_1'}{R_1}=\dfrac{k(Q_1+Q_2)}{R_1+R_2}=${tex(c.V)}\ \text{V}\). Before the connection the spheres were at \(${tex(c.V1)}\ \text{V}\) and \(${tex(c.V2)}\ \text{V}\).</p>
<p><b>(c)</b> \(\sigma=Q/(4\pi R^2)\) and \(Q\propto R\), so \(\sigma\propto1/R\):</p>
\[\frac{\sigma_1}{\sigma_2}=\frac{Q_1'/R_1^2}{Q_2'/R_2^2}=\frac{R_2}{R_1}=${tex(c.ratio)}\]
<p><b>(d)</b> An isolated sphere stores \(U=\tfrac12QV=kQ^2/(2R)\).</p>
\[U_{before}=\frac{kQ_1^2}{2R_1}+\frac{kQ_2^2}{2R_2}=${tex(c.Ui * 1e6)}\ \mu\text{J},\qquad U_{after}=\frac{k(Q_1+Q_2)^2}{2(R_1+R_2)}=${tex(c.Uf * 1e6)}\ \mu\text{J}\]
<p>so \(${tex(c.dU * 1e6)}\ \mu\text{J}\) is converted. It is always positive: charge only flows downhill in potential energy.</p>
<p><b>(e)</b> Just outside a conductor \(E=\sigma/\varepsilon_0\), and the smaller sphere has the larger \(\sigma\). The field is strongest <b>just outside sphere ${small}</b>: \(${tex(c.E1 / 1e3)}\) versus \(${tex(c.E2 / 1e3)}\ \text{kN/C}\) for spheres 1 and 2. This is why charge crowds onto sharp points of a conductor.</p>`;
    }
  });

  /* =====================================================================
   * 10.2 Sphere inside a conducting shell   (induced charge, potential, capacitance)
   * ===================================================================== */
  problems.push({
    id: 'u10-sphere-shell',
    title: 'A metal sphere inside a metal shell',
    topic: 'Induced charge; potential of conductors; spherical capacitor',
    difficulty: 4,
    minutes: 15,

    generate: function (rng) {
      var a = rng.step(2, 6, 0.5), b = a + rng.step(2, 6, 0.5), c = b + rng.step(1, 4, 0.5);
      for (;;) {
        var q = rng.step(2, 12, 1) * rng.sign(), Qs = rng.step(2, 15, 1) * rng.sign();
        if (abs(q + Qs) >= 2 && Qs !== q) return { acm: a, bcm: b, ccm: c, q: q, Qs: Qs };
      }
    },

    calc: function (p) {
      var a = p.acm / 100, b = p.bcm / 100, cc = p.ccm / 100, q = p.q * 1e-9, Qs = p.Qs * 1e-9, qOut = q + Qs;
      var Vshell = K * qOut / cc, dV = K * q * (1 / a - 1 / b);
      var V = function (r) { return r >= cc ? K * qOut / r : r >= b ? Vshell : r >= a ? Vshell + K * q * (1 / r - 1 / b) : Vshell + dV; };
      return { a: a, b: b, c: cc, q: q, Qs: Qs, qIn: -q, qOut: qOut, Vshell: Vshell, dV: dV, Va: Vshell + dV, V: V,
               C: 4 * PI * EPS0 * a * b / (b - a), Vwire: Vshell };
    },

    statement: function (p) {
      return R`<p>A solid metal sphere of radius \(a=${g(p.acm)}\ \text{cm}\) carries a charge \(q=${signed(p.q)}\ \text{nC}\). It sits at the center of a thick, concentric metal shell with inner radius \(b=${g(p.bcm)}\ \text{cm}\) and outer radius \(c=${g(p.ccm)}\ \text{cm}\).
        The shell carries a net charge \(Q_s=${signed(p.Qs)}\ \text{nC}\). Everything is in electrostatic equilibrium, and \(V=0\) infinitely far away.</p>`;
    },

    parts: [
      { id: 'a', label: 'a',
        prompt: function () { return R`What is the charge on the <i>outer</i> surface of the shell (at \(r=c\))?`; },
        unit: R`\text{nC}`, scale: 1e-9,
        answer: function (p) { return this.__p.calc(p).qOut; },
        traps: function (p) { var c = this.__p.calc(p); return [
          { value: c.Qs, msg: 'Not all of the shell’s charge is on its outer surface. The inner surface holds −q (so E = 0 inside the metal); the outer surface holds the rest.' },
          { value: c.Qs - c.q, msg: 'Check the sign: the inner surface holds −q, so the outer surface holds Q<sub>s</sub> − (−q).' },
          { value: -c.q, msg: 'That is the charge on the <em>inner</em> surface. The outer surface holds the rest of the shell’s net charge.' }
        ]; } },
      { id: 'b', label: 'b',
        prompt: function () { return R`What is the potential of the inner sphere?`; },
        unit: R`\text{V}`, scale: 1,
        answer: function (p) { return this.__p.calc(p).Va; },
        traps: function (p) { var c = this.__p.calc(p); return [
          { value: K * c.q / c.a, msg: 'The shell’s surface charges also contribute to the potential at the sphere. Add k q<sub>surface</sub>/R for each surface (inside a uniform shell of charge, its potential is constant).' },
          { value: c.Vshell, msg: 'That is the potential of the shell. Between the sphere and the shell the field is not zero, so the sphere is at a different potential.' },
          { value: K * c.q / c.a + K * c.Qs / c.c, msg: 'Include the induced charges: −q on the inner surface (at r = b) and q + Q<sub>s</sub> on the outer surface (at r = c).' },
          { value: c.dV, msg: 'That is the potential difference between the sphere and the shell. The shell itself is not at V = 0.' }
        ]; } },
      { id: 'c', label: 'c',
        prompt: function () { return R`What is the potential difference \(V_{sphere}-V_{shell}\)?`; },
        unit: R`\text{V}`, scale: 1,
        answer: function (p) { return this.__p.calc(p).dV; },
        traps: function (p) { var c = this.__p.calc(p); return [
          { value: K * c.q * (1 / c.a - 1 / c.c), msg: 'The field is zero inside the metal of the shell, so integrate E only from a to b, not out to c.' },
          { value: K * (c.q + c.Qs) * (1 / c.a - 1 / c.b), msg: 'Between a and b the field comes only from the charge enclosed, q. The shell’s charge does not contribute there.' }
        ]; } },
      { id: 'd', label: 'd', type: 'expr', vars: ['a', 'b', 'eps0'],
        prompt: function () { return R`The sphere and the inner surface of the shell form a capacitor. Find its capacitance in terms of \(a\), \(b\) and \(\varepsilon_0\).`; },
        answer: function () { return '4*pi*eps0*a*b/(b-a)'; },
        traps: function () { return [
          { expr: '4*pi*eps0*a', msg: 'That is the capacitance of an isolated sphere. Here the other “plate” is the shell’s inner surface at r = b.' },
          { expr: '4*pi*eps0*(b-a)/(a*b)', msg: 'You have it upside down. C = q/ΔV, and ΔV = kq(1/a − 1/b).' },
          { expr: '4*pi*eps0*a*b/(a-b)', msg: 'Check the sign: C must be positive, and b > a.' },
          { expr: 'eps0*4*pi*a^2/(b-a)', msg: 'That treats the gap like a parallel-plate capacitor with the sphere’s area. The field falls off as 1/r², so integrate it from a to b.' }
        ]; } },
      { id: 'e', label: 'e',
        prompt: function () { return R`A thin wire is now passed through a tiny hole in the shell to connect the sphere to the shell. When equilibrium returns, what is the potential of the sphere?`; },
        unit: R`\text{V}`, scale: 1,
        answer: function (p) { return this.__p.calc(p).Vwire; },
        traps: function (p) { var c = this.__p.calc(p); return [
          { value: c.Va, msg: 'Connecting the sphere to the shell makes them one conductor. All of the charge moves to the outer surface; what is the potential there?' },
          { value: K * c.Qs / c.c, msg: 'The sphere’s charge does not vanish: it joins the shell’s, and all of it, q + Q<sub>s</sub>, ends up on the outer surface.' },
          { value: 0, msg: 'Only a connection to the ground brings a conductor to V = 0. Here the charge q + Q<sub>s</sub> stays on the system.' }
        ]; } },
      { id: 'f', label: 'f', type: 'choice',
        prompt: function () { return R`Go back to the original arrangement (no wire). If instead the shell is connected to the ground, what happens to the charge on the shell's outer surface?`; },
        options: function () {
          return [
            { id: 'zero', text: 'It becomes zero.' },
            { id: 'same', text: 'It does not change.', why: 'Grounding holds the shell at V = 0. With charge left on the outer surface, the shell would be at kq<sub>outer</sub>/c, not zero.' },
            { id: 'negq', text: 'It becomes −q.', why: 'The −q sits on the <em>inner</em> surface, held there by the sphere. What does V = 0 for the shell require of the outer surface?' },
            { id: 'all', text: 'All of the shell’s charge, including the inner surface’s, drains away.', why: 'The inner surface’s −q is held by the sphere’s field; a Gaussian surface inside the metal must still enclose zero charge.' }
          ];
        },
        answer: function () { return 'zero'; } }
    ],

    solution: function (p) {
      var c = this.calc(p);
      return R`
<p><b>(a)</b> Inside the metal of the shell \(E=0\), so a Gaussian sphere drawn there encloses zero charge: the inner surface holds \(-q=${tex(-c.q * 1e9)}\ \text{nC}\). The rest of the shell's charge is on its outer surface:</p>
\[q_{outer}=Q_s-(-q)=q+Q_s=${tex(c.qOut * 1e9)}\ \text{nC}\]
<p><b>(b)</b> Add the potentials of the three spherical layers of charge. Inside a uniform spherical layer, its potential is the constant \(kq/R\):</p>
\[V_{sphere}=\frac{kq}{a}+\Big(-\frac{kq}{b}\Big)+\frac{k(q+Q_s)}{c}=(${tex(K * c.q / c.a)})+(${tex(-K * c.q / c.b)})+(${tex(c.Vshell)})=${tex(c.Va)}\ \text{V}\]
<p><b>(c)</b> Between \(a\) and \(b\), \(E=kq/r^2\), so</p>
\[V_{sphere}-V_{shell}=\int_a^b\frac{kq}{r^2}\,dr=kq\Big(\frac1a-\frac1b\Big)=${tex(c.dV)}\ \text{V}\]
<p>(The shell itself is at \(k(q+Q_s)/c=${tex(c.Vshell)}\ \text{V}\).)</p>
<p><b>(d)</b> \(C=\dfrac{q}{\Delta V}=\dfrac{q}{kq(1/a-1/b)}=\dfrac{4\pi\varepsilon_0ab}{b-a}=${tex(pF(c.C))}\ \text{pF}\). It depends only on the geometry.</p>
<p><b>(e)</b> Joined, the sphere and shell are one conductor, and all excess charge of a conductor lives on its outer surface. The total \(q+Q_s\) sits at \(r=c\), so \(V=\dfrac{k(q+Q_s)}{c}=${tex(c.Vwire)}\ \text{V}\). Nothing outside changed, so the shell's potential is the same as before; the sphere's potential dropped by the \(${tex(c.dV)}\ \text{V}\) found in (c).</p>
<p><b>(f)</b> Grounding fixes the shell at \(V=0\). The inner surface keeps \(-q\) (the sphere still holds \(q\)), and the shell can be at zero potential only if its outer surface carries <b>no charge</b>; charge flows to or from the ground until it does. The graph below shows \(V(r)\) before any connection.</p>`;
    },
    solutionFigure: true
  });

  /* =====================================================================
   * 10.3 Slab in an isolated capacitor   (C with a slab, fixed Q, energy, bound charge)
   * ===================================================================== */
  problems.push({
    id: 'u10-slab',
    title: 'A dielectric slab in a charged capacitor',
    topic: 'Dielectrics; isolated capacitor (fixed charge)',
    difficulty: 4,
    minutes: 15,

    generate: function (rng) {
      var dmm = rng.step(2, 6, 0.5), f = rng.pick([0.25, 0.4, 0.5, 0.6, 0.75]);
      return { A: rng.step(100, 400, 25), dmm: dmm, tmm: +(dmm * f).toFixed(2), kappa: rng.pick([2.1, 2.6, 3.2, 3.7, 4.5, 5.6]), V0: rng.step(50, 300, 10) };
    },

    calc: function (p) {
      var A = p.A * 1e-4, d = p.dmm / 1000, t = p.tmm / 1000, k = p.kappa;
      var C0 = EPS0 * A / d, Q = C0 * p.V0, C = EPS0 * A / (d - t + t / k), V = Q / C;
      return { A: A, d: d, t: t, k: k, C0: C0, Q: Q, C: C, V: V, U0: 0.5 * Q * p.V0, U: 0.5 * Q * V, dU: 0.5 * Q * (V - p.V0),
               Qb: Q * (1 - 1 / k), Eair: Q / (EPS0 * A), Ediel: Q / (EPS0 * A * k) };
    },

    statement: function (p) {
      return R`<p>A parallel-plate capacitor has plates of area \(A=${g(p.A)}\ \text{cm}^2\) separated by \(d=${g(p.dmm)}\ \text{mm}\) of air. It is charged by a \(${g(p.V0)}\ \text{V}\) battery, and then the battery is <b>disconnected</b>.
        A slab of dielectric with \(\kappa=${g(p.kappa)}\) and thickness \(t=${g(p.tmm)}\ \text{mm}\), with the same area as the plates, is then slid into the gap parallel to the plates. Ignore edge effects.</p>`;
    },

    parts: [
      { id: 'a', label: 'a',
        prompt: function () { return R`How much charge is on the positive plate?`; },
        unit: R`\text{nC}`, scale: 1e-9,
        answer: function (p) { return this.__p.calc(p).Q; },
        traps: function (p) { var c = this.__p.calc(p); return [
          { value: c.Q * 1e4, msg: 'Convert the area to square meters: 1 cm² = 10⁻⁴ m².' },
          { value: c.Q / 1e3, msg: 'Convert the separation to meters: 1 mm = 10⁻³ m.' },
          { value: c.Q * 10, msg: 'Convert both the area (1 cm² = 10⁻⁴ m²) and the separation (1 mm = 10⁻³ m) to SI units.' }
        ]; } },
      { id: 'b', label: 'b', type: 'expr', vars: ['A', 'd', 't', 'kappa', 'eps0'],
        prompt: function () { return R`Find the capacitance with the slab in place, in terms of \(A\), \(d\), \(t\), \(\kappa\) and \(\varepsilon_0\).`; },
        answer: function () { return 'eps0*A/(d-t+t/kappa)'; },
        traps: function () { return [
          { expr: 'kappa*eps0*A/d', msg: 'That would be true if the dielectric filled the whole gap. Here an air layer of thickness d − t remains.' },
          { expr: 'eps0*A/(d-t)', msg: 'That treats the slab as a metal (E = 0 inside). A dielectric only reduces the field, to E/κ.' },
          { expr: 'eps0*A/(d-t+kappa*t)', msg: 'Inside the dielectric the field is smaller, E/κ, so the slab contributes t/κ to the effective gap, not κt.' },
          { expr: 'eps0*A/d+kappa*eps0*A/t', msg: 'The air layer and the slab are stacked between the plates, so they act in <em>series</em>: add 1/C’s, or add up E·(thickness) for the voltage.' }
        ]; } },
      { id: 'c', label: 'c',
        prompt: function () { return R`What is the potential difference between the plates with the slab in place?`; },
        unit: R`\text{V}`, scale: 1,
        answer: function (p) { return this.__p.calc(p).V; },
        traps: function (p) { var c = this.__p.calc(p); return [
          { value: p.V0, msg: 'The battery was disconnected, so the voltage is not held fixed; the charge is. V = Q/C with the new C.' },
          { value: p.V0 / c.k, msg: 'Dividing by κ would be right only if the dielectric filled the whole gap.' },
          { value: p.V0 * c.C / c.C0, msg: 'With Q fixed, V = Q/C goes <em>down</em> when C goes up. You have the ratio upside down.' }
        ]; } },
      { id: 'd', label: 'd',
        prompt: function () { return R`By how much does the energy stored in the capacitor change as the slab goes in? (A decrease is negative.)`; },
        unit: R`\text{nJ}`, scale: 1e-9,
        answer: function (p) { return this.__p.calc(p).dU; },
        traps: function (p) { var c = this.__p.calc(p); return [
          { value: c.U, msg: 'That is the energy stored afterward. The question asks for the change, U<sub>after</sub> − U<sub>before</sub>.' },
          { value: 0.5 * (c.C - c.C0) * p.V0 * p.V0, msg: 'That would be the change with the battery still connected (V fixed). Here Q is fixed: use U = Q²/(2C).' },
          { value: c.Q * (c.V - p.V0), msg: 'The stored energy is ½QV, not QV.' }
        ]; } },
      { id: 'e', label: 'e',
        prompt: function () { return R`What is the magnitude of the bound (induced) charge on the face of the slab nearest the positive plate?`; },
        unit: R`\text{nC}`, scale: 1e-9, signless: true,
        answer: function (p) { return this.__p.calc(p).Qb; },
        traps: function (p) { var c = this.__p.calc(p); return [
          { value: c.Q / c.k, msg: 'Q/κ is the <em>net</em> charge (free plus bound) that sets the field inside the slab. The bound charge is the part that cancels the rest: Q − Q/κ.' },
          { value: c.Q, msg: 'The bound charge only partly cancels the plate’s charge; otherwise the field inside the slab would be zero, as in a metal.' },
          { value: c.Q * (c.k - 1), msg: 'The bound charge cannot be larger than the free charge. The field in the slab is E₀/κ, so the bound charge is Q(1 − 1/κ).' }
        ]; } },
      { id: 'f', label: 'f', type: 'choice',
        prompt: function () { return R`As the slab is slid into the gap (the battery still disconnected), what does the electric field of the plates do to the slab?`; },
        options: function () {
          var why = 'With Q fixed, the stored energy Q²/(2C) drops as the slab goes in. A system’s forces push it toward lower energy.';
          return [
            { id: 'in', text: 'It pulls the slab into the gap.' },
            { id: 'out', text: 'It pushes the slab back out of the gap.', why: why },
            { id: 'none', text: 'Nothing, because the field between the plates is uniform.', why: 'Near the edge of the plates the field is not uniform, and it acts on the slab’s bound charges. ' + why },
            { id: 'sign', text: 'It depends on which plate is positive.', why: 'Reversing the plates reverses the bound charges too, so the force does not change. ' + why }
          ];
        },
        answer: function () { return 'in'; } }
    ],

    solution: function (p) {
      var c = this.calc(p);
      return R`
<p><b>(a)</b> \(C_0=\dfrac{\varepsilon_0A}{d}=\dfrac{(8.85\times10^{-12})(${tex(c.A)})}{${tex(c.d)}}=${tex(pF(c.C0))}\ \text{pF}\), so \(Q=C_0V_0=${tex(c.Q * 1e9)}\ \text{nC}\). With the battery gone, this charge stays.</p>
<p><b>(b)</b> With charge \(Q\) the field is \(E_0=Q/(\varepsilon_0A)\) in the air and \(E_0/\kappa\) in the slab. Add up field × thickness:</p>
\[V=E_0(d-t)+\frac{E_0}{\kappa}t\ \Rightarrow\ C=\frac{Q}{V}=\frac{\varepsilon_0A}{d-t+t/\kappa}=${tex(pF(c.C))}\ \text{pF}\]
<p>(Equivalently, an air capacitor and a dielectric capacitor in series.)</p>
<p><b>(c)</b> \(V=Q/C=${tex(c.V)}\ \text{V}\), down from \(${g(p.V0)}\ \text{V}\).</p>
<p><b>(d)</b> \(U=\tfrac12QV\): \(U_{before}=${tex(c.U0 * 1e9)}\ \text{nJ}\), \(U_{after}=${tex(c.U * 1e9)}\ \text{nJ}\), so \(\Delta U=${tex(c.dU * 1e9)}\ \text{nJ}\).</p>
<p><b>(e)</b> Inside the slab the field is \(E_0/\kappa\), as if only \(Q/\kappa\) were on the plates. The slab's surface carries the opposite charge that makes up the difference:</p>
\[|Q_b|=Q\Big(1-\frac1\kappa\Big)=${tex(c.Qb * 1e9)}\ \text{nC}\]
<p><b>(f)</b> The stored energy falls as the slab enters, so the field does positive work on it: it is <b>pulled in</b>. The fringing field at the plate edges acts on the slab's bound charges, and that is where the pull comes from.</p>`;
    }
  });

  /* =====================================================================
   * 10.4 Coaxial capacitor with a dielectric layer   (integration, field at interfaces)
   * ===================================================================== */
  problems.push({
    id: 'u10-coax',
    title: 'A coaxial cable with a dielectric layer',
    topic: 'Cylindrical capacitor; dielectric layers; maximum field',
    difficulty: 5,
    minutes: 18,

    generate: function (rng) {
      for (;;) {
        var a = rng.step(0.5, 2, 0.25), c = +(a * rng.step(1.5, 3, 0.25)).toFixed(3), b = +(c * rng.step(1.5, 3, 0.25)).toFixed(3);
        var k = rng.pick([2.1, 2.3, 3.0, 4.0, 5.0, 6.0]);
        if (abs(k * a / c - 1) > 0.15) return { amm: a, cmm: c, bmm: b, kappa: k, L: rng.step(1, 20, 1), V0: rng.step(100, 1000, 50) };
      }
    },

    calc: function (p) {
      var a = p.amm / 1000, b = p.bmm / 1000, cc = p.cmm / 1000, k = p.kappa, L = p.L;
      var S = Math.log(cc / a) / k + Math.log(b / cc), C = 2 * PI * EPS0 * L / S, lam = C * p.V0 / L;
      var E = function (r) { return r < cc ? lam / (2 * PI * EPS0 * k * r) : lam / (2 * PI * EPS0 * r); };
      return { a: a, b: b, c: cc, k: k, L: L, C: C, lam: lam, E: E, Ea: E(a), Ec: lam / (2 * PI * EPS0 * cc), EcIn: lam / (2 * PI * EPS0 * k * cc),
               where: k * a > cc ? 'edge' : 'inner' };
    },

    statement: function (p) {
      return R`<p>A coaxial cable of length \(L=${g(p.L)}\ \text{m}\) has a solid inner conductor of radius \(a=${g(p.amm)}\ \text{mm}\) and a thin outer conducting sheath of radius \(b=${g(p.bmm)}\ \text{mm}\).
        From \(r=a\) out to \(r=c=${g(p.cmm)}\ \text{mm}\) the space is filled with a dielectric of constant \(\kappa=${g(p.kappa)}\); from \(c\) to \(b\) it is air. A potential difference \(V_0=${g(p.V0)}\ \text{V}\) is applied between the conductors. Ignore end effects.</p>`;
    },

    parts: [
      { id: 'a', label: 'a', type: 'expr', vars: ['L', 'a', 'b', 'c', 'kappa', 'eps0'],
        prompt: function () { return R`Find the capacitance of the cable in terms of \(L\), \(a\), \(b\), \(c\), \(\kappa\) and \(\varepsilon_0\).`; },
        answer: function () { return '2*pi*eps0*L/(ln(c/a)/kappa+ln(b/c))'; },
        traps: function () { return [
          { expr: '2*pi*eps0*kappa*L/ln(b/a)', msg: 'That would be true if the dielectric filled the whole gap. It only fills a < r < c; the rest is air.' },
          { expr: '2*pi*eps0*L/ln(b/a)', msg: 'That ignores the dielectric. In a < r < c the field is reduced by κ.' },
          { expr: '2*pi*eps0*L/(kappa*ln(c/a)+ln(b/c))', msg: 'In the dielectric the field is E/κ, so that layer contributes ln(c/a)/κ to the voltage integral, not κ·ln(c/a).' },
          { expr: '2*pi*eps0*L*(kappa/ln(c/a)+1/ln(b/c))', msg: 'The two layers are nested one inside the other, so the same charge sits on each: they are in <em>series</em>. Add the voltages (or 1/C’s), not the capacitances.' }
        ]; } },
      { id: 'b', label: 'b',
        prompt: function () { return R`Use your numbers to find the capacitance.`; },
        unit: R`\text{pF}`, scale: 1e-12,
        answer: function (p) { return this.__p.calc(p).C; },
        traps: function (p) { var c = this.__p.calc(p); return [
          { value: 2 * PI * EPS0 * c.k * c.L / Math.log(c.b / c.a), msg: 'That fills the whole gap with dielectric. Only a < r < c is filled.' },
          { value: 2 * PI * EPS0 * c.L / Math.log(c.b / c.a), msg: 'That ignores the dielectric layer.' },
          { value: 2 * PI * EPS0 * c.L * (c.k / Math.log(c.c / c.a) + 1 / Math.log(c.b / c.c)), msg: 'The layers are in series (one inside the other), not in parallel.' }
        ]; } },
      { id: 'c', label: 'c',
        prompt: function () { return R`What is the magnitude of the electric field just outside the inner conductor (at \(r=a\), in the dielectric)?`; },
        unit: R`\text{kV/m}`, scale: 1e3,
        answer: function (p) { return this.__p.calc(p).Ea; },
        traps: function (p) { var c = this.__p.calc(p); return [
          { value: c.Ea * c.k, msg: 'Inside the dielectric the field is reduced by κ: E = λ/(2πε₀κr).' },
          { value: p.V0 / (c.b - c.a), msg: 'The field in a coaxial cable is not uniform; it falls off as 1/r. Find λ from C, then use Gauss’s law.' },
          { value: p.V0 / (c.a * Math.log(c.b / c.a)), msg: 'That is the field for a cable with no dielectric. Find the charge per length from your capacitance first.' }
        ]; } },
      { id: 'd', label: 'd',
        prompt: function () { return R`What is the magnitude of the electric field just outside the dielectric, in the air at \(r=c\)?`; },
        unit: R`\text{kV/m}`, scale: 1e3,
        answer: function (p) { return this.__p.calc(p).Ec; },
        traps: function (p) { var c = this.__p.calc(p); return [
          { value: c.EcIn, msg: 'That is the field just <em>inside</em> the dielectric at r = c. Just outside, in the air, there is no factor of κ.' },
          { value: p.V0 / (c.b - c.a), msg: 'The field is not uniform; it falls off as 1/r. Use E = λ/(2πε₀r).' }
        ]; } },
      { id: 'e', label: 'e', type: 'choice',
        prompt: function () { return R`If the voltage is raised until something breaks down, where between the conductors is the field strongest?`; },
        options: function () {
          var why = 'Compare the field at r = a, λ/(2πε₀κa), with the field just outside the dielectric, λ/(2πε₀c). Which is larger for your κ, a and c?';
          return [
            { id: 'inner', text: 'At the surface of the inner conductor, in the dielectric.', why: why },
            { id: 'edge', text: 'Just outside the dielectric, in the air at r = c.', why: why },
            { id: 'outer', text: 'At the outer sheath.', why: 'The field falls off as 1/r, so it is weakest at the outer sheath. ' + why },
            { id: 'same', text: 'Nowhere in particular: the field is the same everywhere between the conductors.', why: 'The field falls off as 1/r and jumps by a factor of κ at r = c. ' + why }
          ];
        },
        answer: function (p) { return this.__p.calc(p).where; } }
    ],

    solution: function (p) {
      var c = this.calc(p);
      return R`
<p><b>(a)</b> Give the inner conductor charge \(\lambda\) per length. Gauss's law (with the field reduced by \(\kappa\) in the dielectric) gives \(E=\dfrac{\lambda}{2\pi\varepsilon_0\kappa r}\) for \(a\lt r\lt c\) and \(E=\dfrac{\lambda}{2\pi\varepsilon_0r}\) for \(c\lt r\lt b\). Integrate across both layers:</p>
\[V_0=\frac{\lambda}{2\pi\varepsilon_0}\Big[\frac1\kappa\ln\frac ca+\ln\frac bc\Big]\ \Rightarrow\ C=\frac{\lambda L}{V_0}=\frac{2\pi\varepsilon_0L}{\frac1\kappa\ln(c/a)+\ln(b/c)}\]
<p>The layers act like two capacitors in series.</p>
<p><b>(b)</b> \(\tfrac1\kappa\ln(c/a)+\ln(b/c)=${tex(Math.log(c.c / c.a) / c.k)}+${tex(Math.log(c.b / c.c))}\), so \(C=${tex(pF(c.C))}\ \text{pF}\).</p>
<p><b>(c)</b> \(\lambda=CV_0/L=${tex(c.lam)}\ \text{C/m}\), and at \(r=a\): \(E=\dfrac{\lambda}{2\pi\varepsilon_0\kappa a}=${tex(c.Ea / 1e3)}\ \text{kV/m}\).</p>
<p><b>(d)</b> Just outside the dielectric: \(E=\dfrac{\lambda}{2\pi\varepsilon_0c}=${tex(c.Ec / 1e3)}\ \text{kV/m}\). The field jumps up by a factor of \(\kappa\) as it leaves the dielectric (just inside it is \(${tex(c.EcIn / 1e3)}\ \text{kV/m}\)).</p>
<p><b>(e)</b> The ratio is \(\dfrac{E(c^+)}{E(a)}=\dfrac{\kappa a}{c}=${tex(c.k * c.a / c.c)}\). So the field is strongest <b>${c.where === 'inner' ? 'at the surface of the inner conductor, in the dielectric' : 'just outside the dielectric, in the air at r = c'}</b>. A dielectric layer that is too thin can move the weak spot into the air, which is why cable designers choose \(c\) with care.</p>`;
    },
    solutionFigure: true
  });

  /* =====================================================================
   * 10.5 Battery stays connected; slab fills part of the area   (fixed V, energy bookkeeping)
   * ===================================================================== */
  problems.push({
    id: 'u10-battery-slab',
    title: 'Sliding a dielectric in with the battery connected',
    topic: 'Dielectrics; connected capacitor (fixed voltage); energy',
    difficulty: 4,
    minutes: 12,

    generate: function (rng) {
      return { A: rng.step(100, 400, 25), dmm: rng.step(1, 5, 0.5), kappa: rng.pick([2.1, 2.6, 3.2, 3.7, 4.5, 5.6]),
               f: rng.pick([0.25, 0.4, 0.5, 0.6, 0.75]), V0: rng.step(50, 300, 10) };
    },

    calc: function (p) {
      var A = p.A * 1e-4, d = p.dmm / 1000, k = p.kappa, C0 = EPS0 * A / d, C = C0 * (1 + (k - 1) * p.f);
      var dQ = (C - C0) * p.V0;
      return { A: A, d: d, k: k, C0: C0, C: C, Q0: C0 * p.V0, Q: C * p.V0, dQ: dQ, Wb: p.V0 * dQ, dU: 0.5 * p.V0 * dQ, E: p.V0 / d,
               sigAir: EPS0 * p.V0 / d, sigDiel: k * EPS0 * p.V0 / d };
    },

    statement: function (p) {
      return R`<p>A parallel-plate capacitor with plate area \(A=${g(p.A)}\ \text{cm}^2\) and separation \(d=${g(p.dmm)}\ \text{mm}\) stays connected to a \(${g(p.V0)}\ \text{V}\) battery.
        A slab of dielectric with \(\kappa=${g(p.kappa)}\), exactly as thick as the gap, is slid in until it covers a fraction \(f=${g(p.f)}\) of the plate area; the rest of the gap is still air. Ignore edge effects.</p>`;
    },

    parts: [
      { id: 'a', label: 'a',
        prompt: function () { return R`What is the capacitance with the slab in place?`; },
        unit: R`\text{pF}`, scale: 1e-12,
        answer: function (p) { return this.__p.calc(p).C; },
        traps: function (p) { var c = this.__p.calc(p); return [
          { value: c.k * c.C0, msg: 'The slab covers only part of the area. The covered and uncovered parts are side by side: two capacitors in parallel.' },
          { value: c.C0 / (1 - p.f + p.f / c.k), msg: 'That stacks the slab and the air in layers (series). Here the slab fills the full gap over part of the area, so the parts are in parallel: C = κε₀fA/d + ε₀(1 − f)A/d.' },
          { value: c.C0, msg: 'That is the capacitance without the slab.' }
        ]; } },
      { id: 'b', label: 'b',
        prompt: function () { return R`How much charge flows from the battery onto the positive plate while the slab is slid in?`; },
        unit: R`\text{nC}`, scale: 1e-9,
        answer: function (p) { return this.__p.calc(p).dQ; },
        traps: function (p) { var c = this.__p.calc(p); return [
          { value: c.Q, msg: 'That is the total charge with the slab in. The question asks how much is <em>added</em> during insertion.' },
          { value: (c.k - 1) * c.Q0, msg: 'That would be right if the slab filled the whole area. It covers only the fraction f.' },
          { value: 0, msg: 'With the battery connected, V is fixed; C grows, so Q = CV grows too.' }
        ]; } },
      { id: 'c', label: 'c',
        prompt: function () { return R`How much work does the battery do during the insertion?`; },
        unit: R`\text{nJ}`, scale: 1e-9,
        answer: function (p) { return this.__p.calc(p).Wb; },
        traps: function (p) { var c = this.__p.calc(p); return [
          { value: c.dU, msg: 'That is the change in stored energy. The battery pushes ΔQ through its full voltage: W = V₀ΔQ.' },
          { value: p.V0 * c.Q, msg: 'Only the charge that moves during the insertion counts: W = V₀ΔQ.' }
        ]; } },
      { id: 'd', label: 'd',
        prompt: function () { return R`By how much does the energy stored in the capacitor change?`; },
        unit: R`\text{nJ}`, scale: 1e-9,
        answer: function (p) { return this.__p.calc(p).dU; },
        traps: function (p) { var c = this.__p.calc(p); return [
          { value: c.Wb, msg: 'Not all of the battery’s work ends up stored. With V fixed, U = ½CV², so ΔU = ½V₀²ΔC = ½V₀ΔQ.' },
          { value: 0.5 * c.C * p.V0 * p.V0, msg: 'That is the energy stored afterward. Find the change.' },
          { value: 0.5 * c.Q0 * c.Q0 * (1 / c.C - 1 / c.C0), msg: 'That holds Q fixed. Here the battery holds V fixed, so use ½CV².' }
        ]; } },
      { id: 'e', label: 'e', type: 'choice',
        prompt: function () { return R`The battery's work is larger than the increase in stored energy. Where does the rest go?`; },
        options: function () {
          return [
            { id: 'slab', text: 'Into work done on the slab: the field pulls it in, so whoever holds the slab back absorbs it (or the slab speeds up).' },
            { id: 'heat', text: 'Into heat in the wires, even if they have no resistance.', why: 'With the slab moved slowly, no current flows fast enough to heat anything. Think about the force the field exerts on the slab as it enters.' },
            { id: 'nowhere', text: 'Nowhere: energy is not conserved when a dielectric is inserted.', why: 'Energy is always conserved. Is anything besides the battery and the capacitor exchanging energy here?' },
            { id: 'bound', text: 'Into the bound charges, which store it permanently in the slab.', why: 'The bound charges are part of the capacitor’s stored energy already. Think about the force the field exerts on the slab as it enters.' }
          ];
        },
        answer: function () { return 'slab'; } },
      { id: 'f', label: 'f', type: 'choice',
        prompt: function () { return R`Compare the electric field in the part of the gap with the slab to the field in the air part.`; },
        options: function () {
          return [
            { id: 'same', text: 'They are equal; the plates hold more free charge where the slab is.' },
            { id: 'less', text: 'The field is smaller in the slab, by a factor of κ.', why: 'That holds when the free charge is the same. Here both regions span the same plates, so they share the same voltage across the same distance d.' },
            { id: 'more', text: 'The field is larger in the slab, by a factor of κ.', why: 'Both regions span the same plates at the same voltage V₀ across the same distance d. What does that say about E?' },
            { id: 'zero', text: 'The field is zero in the slab.', why: 'That would be true for a metal, not a dielectric. Both regions have the same voltage across the same distance d.' }
          ];
        },
        answer: function () { return 'same'; } }
    ],

    solution: function (p) {
      var c = this.calc(p);
      return R`
<p><b>(a)</b> The covered and uncovered regions sit side by side between the same plates, so they are in parallel:</p>
\[C=\frac{\kappa\varepsilon_0(fA)}{d}+\frac{\varepsilon_0(1-f)A}{d}=C_0\big[1+(\kappa-1)f\big]=${tex(pF(c.C0))}\ \text{pF}\times${tex(1 + (c.k - 1) * p.f)}=${tex(pF(c.C))}\ \text{pF}\]
<p><b>(b)</b> The battery holds \(V_0\) fixed: \(\Delta Q=(C-C_0)V_0=${tex(c.dQ * 1e9)}\ \text{nC}\).</p>
<p><b>(c)</b> The battery moves \(\Delta Q\) through \(V_0\): \(W_{batt}=V_0\Delta Q=${tex(c.Wb * 1e9)}\ \text{nJ}\).</p>
<p><b>(d)</b> \(\Delta U=\tfrac12(C-C_0)V_0^2=\tfrac12V_0\Delta Q=${tex(c.dU * 1e9)}\ \text{nJ}\): exactly half of the battery's work.</p>
<p><b>(e)</b> The other half, \(${tex((c.Wb - c.dU) * 1e9)}\ \text{nJ}\), is work done by the electric field <b>on the slab</b>, which is pulled into the gap. If the slab is eased in slowly, the hand holding it back absorbs that energy.</p>
<p><b>(f)</b> Both regions have \(V_0\) across the same gap \(d\), so \(E=V_0/d=${tex(c.E / 1e3)}\ \text{kV/m}\) in both: the fields are <b>equal</b>. What differs is the free charge on the plates: \(\sigma=\varepsilon_0E=${tex(c.sigAir * 1e6)}\ \mu\text{C/m}^2\) over the air and \(\kappa\varepsilon_0E=${tex(c.sigDiel * 1e6)}\ \mu\text{C/m}^2\) over the slab.</p>`;
    }
  });

  /* =====================================================================
   * 10.6 Graded dielectric   (integration of dx/kappa)
   * ===================================================================== */
  problems.push({
    id: 'u10-graded',
    title: 'A capacitor with a graded dielectric',
    topic: 'Non-uniform dielectric by integration',
    difficulty: 5,
    minutes: 15,

    generate: function (rng) {
      var lo = rng.pick([1.5, 2, 2.5]), hi = rng.pick([6, 7, 8, 9, 10]), flip = rng.sign() > 0;
      return { A: rng.step(50, 300, 25), dmm: rng.step(1, 5, 0.5), k1: flip ? hi : lo, k2: flip ? lo : hi, V0: rng.step(20, 200, 10) };
    },

    calc: function (p) {
      var A = p.A * 1e-4, d = p.dmm / 1000, k1 = p.k1, k2 = p.k2;
      var C = EPS0 * A * (k2 - k1) / (d * Math.log(k2 / k1)), Q = C * p.V0, sig = Q / A;
      var kap = function (x) { return k1 + (k2 - k1) * x / d; };
      var Vhalf = sig * d / (EPS0 * (k2 - k1)) * Math.log(((k1 + k2) / 2) / k1);
      return { A: A, d: d, k1: k1, k2: k2, kap: kap, C: C, Q: Q, sig: sig, E1: sig / (EPS0 * k1), E2: sig / (EPS0 * k2), Vhalf: Vhalf,
               Cavg: EPS0 * A * (k1 + k2) / (2 * d), strong: k1 < k2 ? 'p1' : 'p2' };
    },

    statement: function (p) {
      return R`<p>The gap of a parallel-plate capacitor (plate area \(A=${g(p.A)}\ \text{cm}^2\), separation \(d=${g(p.dmm)}\ \text{mm}\)) is filled with a dielectric whose constant changes steadily across the gap.
        Measuring \(x\) from plate 1 toward plate 2,
        \[\kappa(x)=\kappa_1+(\kappa_2-\kappa_1)\frac xd,\qquad \kappa_1=${g(p.k1)},\ \ \kappa_2=${g(p.k2)}.\]
        The capacitor is connected to a \(${g(p.V0)}\ \text{V}\) battery. Ignore edge effects.</p>`;
    },

    parts: [
      { id: 'a', label: 'a', type: 'expr', vars: ['A', 'd', 'kappa1', 'kappa2', 'eps0'],
        prompt: function () { return R`Find the capacitance in terms of \(A\), \(d\), \(\kappa_1\), \(\kappa_2\) and \(\varepsilon_0\).`; },
        answer: function () { return 'eps0*A*(kappa2-kappa1)/(d*ln(kappa2/kappa1))'; },
        traps: function () { return [
          { expr: 'eps0*A*(kappa1+kappa2)/(2*d)', msg: 'Using the average κ is only an approximation. The thin layers are stacked in series: add up dx/κ across the gap.' },
          { expr: 'eps0*A*ln(kappa2/kappa1)/(d*(kappa2-kappa1))', msg: 'You have it upside down. V = (σ/ε₀)∫dx/κ, and C = σA/V.' },
          { expr: 'eps0*A*(kappa2-kappa1)/d', msg: 'Your integral is missing the logarithm. ∫dx/(κ₁ + βx) = (1/β) ln(κ₁ + βx).' },
          { expr: '2*eps0*A*kappa1*kappa2/(d*(kappa1+kappa2))', msg: 'That treats the gap as two halves with κ₁ and κ₂. κ changes continuously, so integrate dx/κ(x).' }
        ]; } },
      { id: 'b', label: 'b',
        prompt: function () { return R`Use your numbers to find the capacitance.`; },
        unit: R`\text{pF}`, scale: 1e-12,
        answer: function (p) { return this.__p.calc(p).C; },
        traps: function (p) { var c = this.__p.calc(p); return [
          { value: c.Cavg, msg: 'Using the average κ overestimates C: the low-κ layers count for more, because they hold more of the voltage. Integrate dx/κ.' },
          { value: 2 * EPS0 * c.A * c.k1 * c.k2 / (c.d * (c.k1 + c.k2)), msg: 'That treats the gap as two uniform halves. κ changes continuously, so integrate dx/κ(x).' },
          { value: c.C * 1e4, msg: 'Convert the area to square meters: 1 cm² = 10⁻⁴ m².' }
        ]; } },
      { id: 'c', label: 'c',
        prompt: function () { return R`What is the magnitude of the electric field in the dielectric right next to plate 1?`; },
        unit: R`\text{kV/m}`, scale: 1e3,
        answer: function (p) { return this.__p.calc(p).E1; },
        traps: function (p) { var c = this.__p.calc(p); return [
          { value: p.V0 / c.d, msg: 'The field is not uniform here: E = σ/(ε₀κ) changes as κ changes. Find σ = Q/A first.' },
          { value: c.sig / EPS0, msg: 'That is the field without the dielectric. In the dielectric it is reduced by the local κ.' },
          { value: c.E2, msg: 'That is the field next to plate 2, where κ = κ₂.' },
          { value: p.V0 / (c.d * c.k1), msg: 'V/d is the average field without a dielectric; it is not the field anywhere in particular here. Use E = σ/(ε₀κ₁) with σ = Q/A.' }
        ]; } },
      { id: 'd', label: 'd',
        prompt: function () { return R`What is the potential difference across the half of the gap next to plate 1 (from \(x=0\) to \(x=d/2\))?`; },
        unit: R`\text{V}`, scale: 1,
        answer: function (p) { return this.__p.calc(p).Vhalf; },
        traps: function (p) { var c = this.__p.calc(p); return [
          { value: p.V0 / 2, msg: 'The field is not uniform, so the voltage does not split evenly. Integrate E = σ/(ε₀κ(x)) from 0 to d/2.' },
          { value: p.V0 - c.Vhalf, msg: 'That is the voltage across the <em>other</em> half, next to plate 2.' }
        ]; } },
      { id: 'e', label: 'e', type: 'choice',
        prompt: function () { return R`Where in the gap is the electric field strongest?`; },
        options: function () {
          var why = 'With the free charge σ the same across the gap, E = σ/(ε₀κ). Where is κ smallest?';
          return [
            { id: 'p1', text: 'Next to plate 1.', why: why },
            { id: 'p2', text: 'Next to plate 2.', why: why },
            { id: 'same', text: 'Nowhere in particular: it is V/d everywhere.', why: 'V/d is only the average field. ' + why },
            { id: 'mid', text: 'In the middle of the gap.', why: 'κ changes steadily from one plate to the other, so the field does too. ' + why }
          ];
        },
        answer: function (p) { return this.__p.calc(p).strong; } }
    ],

    solution: function (p) {
      var c = this.calc(p);
      return R`
<p><b>(a)</b> The free charge density \(\sigma\) on the plates sets \(D\), so in the dielectric \(E(x)=\dfrac{\sigma}{\varepsilon_0\kappa(x)}\). Stack thin layers in series by adding up \(E\,dx\):</p>
\[V=\frac{\sigma}{\varepsilon_0}\int_0^d\frac{dx}{\kappa_1+(\kappa_2-\kappa_1)x/d}=\frac{\sigma d}{\varepsilon_0(\kappa_2-\kappa_1)}\ln\frac{\kappa_2}{\kappa_1}\ \Rightarrow\ C=\frac{\sigma A}{V}=\frac{\varepsilon_0A(\kappa_2-\kappa_1)}{d\ln(\kappa_2/\kappa_1)}\]
<p><b>(b)</b> \(C=${tex(pF(c.C))}\ \text{pF}\). Using the average \(\kappa\) would give \(${tex(pF(c.Cavg))}\ \text{pF}\), too large: the low-\(\kappa\) layers hold more of the voltage.</p>
<p><b>(c)</b> \(Q=CV_0=${tex(c.Q * 1e9)}\ \text{nC}\), \(\sigma=Q/A=${tex(c.sig * 1e6)}\ \mu\text{C/m}^2\), so next to plate 1</p>
\[E=\frac{\sigma}{\varepsilon_0\kappa_1}=${tex(c.E1 / 1e3)}\ \text{kV/m}\qquad(\text{next to plate 2: }${tex(c.E2 / 1e3)}\ \text{kV/m})\]
<p><b>(d)</b> Integrate the same way from 0 to \(d/2\), where \(\kappa=(\kappa_1+\kappa_2)/2\):</p>
\[V_{half}=\frac{\sigma d}{\varepsilon_0(\kappa_2-\kappa_1)}\ln\frac{(\kappa_1+\kappa_2)/2}{\kappa_1}=${tex(c.Vhalf)}\ \text{V}\]
<p>out of \(${g(p.V0)}\ \text{V}\) in all.</p>
<p><b>(e)</b> \(E=\sigma/(\varepsilon_0\kappa)\) is largest where \(\kappa\) is smallest: <b>next to plate ${c.strong === 'p1' ? 1 : 2}</b>. The graph below shows \(E(x)\) across the gap.</p>`;
    },
    solutionFigure: true
  });

  /* #####################################################################
   * UNIT 11: Electric circuits
   * ##################################################################### */
  function par(a, b) { return a * b / (a + b); }
  function distinctOrEqual(vals, gap) {               // every pair is either exactly equal or at least `gap` apart (ratio)
    for (var i = 0; i < vals.length; i++) for (var j = i + 1; j < vals.length; j++) {
      var hi = Math.max(vals[i], vals[j]), lo = Math.min(vals[i], vals[j]);
      if (hi !== lo && hi < lo * gap) return false;
    }
    return true;
  }

  /* =====================================================================
   * 11.1 A tapered resistor   (resistivity by integration, power, field, drift)
   * ===================================================================== */
  problems.push({
    id: 'u11-tapered',
    title: 'A resistor shaped like a cone',
    topic: 'Resistivity by integration; power; field in a conductor',
    difficulty: 4,
    minutes: 12,

    generate: function (rng) {
      var a = rng.step(0.5, 2, 0.25);
      return { rho: rng.pick([1.5, 2.5, 4, 6]), Lcm: rng.step(5, 20, 1), amm: a, bmm: +(a * rng.step(1.5, 4, 0.5)).toFixed(3), V0: rng.step(1.5, 12, 0.5) };
    },

    calc: function (p) {
      var rho = p.rho * 1e-4, L = p.Lcm / 100, a = p.amm / 1000, b = p.bmm / 1000;
      var R = rho * L / (PI * a * b), I = p.V0 / R;
      return { rho: rho, L: L, a: a, b: b, R: R, I: I, P: p.V0 * I, Ea: rho * I / (PI * a * a), Eb: rho * I / (PI * b * b),
               r: function (x) { return a + (b - a) * x / L; } };
    },

    statement: function (p) {
      return R`<p>A solid rod of carbon-filled plastic, with resistivity \(\rho=${g(p.rho)}\times10^{-4}\ \Omega\cdot\text{m}\), is shaped like a cone with its tip cut off: its radius grows steadily from \(a=${g(p.amm)}\ \text{mm}\) at one end to \(b=${g(p.bmm)}\ \text{mm}\) at the other, over a length \(L=${g(p.Lcm)}\ \text{cm}\).
        Each flat end is coated with metal, and a \(${g(p.V0)}\ \text{V}\) battery (no internal resistance) is connected across the ends. Assume the current is spread evenly over each cross-section.</p>`;
    },

    parts: [
      { id: 'a', label: 'a', type: 'expr', vars: ['rho', 'L', 'a', 'b'],
        prompt: function () { return R`Find the resistance of the rod in terms of \(\rho\), \(L\), \(a\) and \(b\).`; },
        answer: function () { return 'rho*L/(pi*a*b)'; },
        traps: function () { return [
          { expr: 'rho*L/(pi*((a+b)/2)^2)', msg: 'Using the average radius is only an approximation. Slice the rod into thin disks, dR = ρ dx/(πr²), and integrate with r changing along x.' },
          { expr: 'rho*L/(pi*a^2)', msg: 'That uses the narrow end’s area for the whole rod. The area changes along the length, so integrate dR = ρ dx/(πr²).' },
          { expr: 'rho*L/(pi*b^2)', msg: 'That uses the wide end’s area for the whole rod. The area changes along the length, so integrate dR = ρ dx/(πr²).' },
          { expr: 'rho*L*pi*a*b', msg: 'Resistance grows with length and shrinks with area: R = ρL/A for a uniform rod. Check where the area goes.' }
        ]; } },
      { id: 'b', label: 'b',
        prompt: function () { return R`Use your numbers to find the resistance.`; },
        unit: R`\Omega`, scale: 1,
        answer: function (p) { return this.__p.calc(p).R; },
        traps: function (p) { var c = this.__p.calc(p); return [
          { value: c.rho * c.L / (PI * Math.pow((c.a + c.b) / 2, 2)), msg: 'The average radius is only an approximation. Integrate dR = ρ dx/(πr²).' },
          { value: c.rho * c.L / (PI * c.a * c.a), msg: 'That uses the narrow end’s area for the whole rod.' },
          { value: c.R * 100, msg: 'Convert the length to meters: 1 cm = 0.01 m.' }
        ]; } },
      { id: 'c', label: 'c',
        prompt: function () { return R`At what rate is electrical energy turned into thermal energy in the rod?`; },
        unit: R`\text{W}`, scale: 1,
        answer: function (p) { return this.__p.calc(p).P; },
        traps: function (p) { var c = this.__p.calc(p); return [
          { value: p.V0 * p.V0 * c.R, msg: 'Power is V²/R (or I²R, or IV), not V²R.' },
          { value: p.V0 / c.R, msg: 'That is the current. The power is P = IV = V²/R.' }
        ]; } },
      { id: 'd', label: 'd',
        prompt: function () { return R`What is the magnitude of the electric field inside the rod at its narrow end?`; },
        unit: R`\text{V/m}`, scale: 1,
        answer: function (p) { return this.__p.calc(p).Ea; },
        traps: function (p) { var c = this.__p.calc(p); return [
          { value: p.V0 / c.L, msg: 'V/L is the average field. The field is not uniform here: E = ρJ, and the current density is largest where the rod is narrowest.' },
          { value: c.Eb, msg: 'That is the field at the wide end. At the narrow end the same current crowds through a smaller area.' },
          { value: c.I / (PI * c.a * c.a), msg: 'That is the current density J. The field is E = ρJ.' }
        ]; } },
      { id: 'e', label: 'e', type: 'choice',
        prompt: function () { return R`Where in the rod do the charge carriers drift fastest?`; },
        options: function () {
          var why = 'The same current I passes every cross-section, and I = nqAv<sub>d</sub>. Where is A smallest?';
          return [
            { id: 'narrow', text: 'At the narrow end.' },
            { id: 'wide', text: 'At the wide end.', why: why },
            { id: 'same', text: 'Everywhere the same, because the current is the same everywhere.', why: 'The current is the same, but the area is not. ' + why },
            { id: 'middle', text: 'In the middle of the rod.', why: why }
          ];
        },
        answer: function () { return 'narrow'; } }
    ],

    solution: function (p) {
      var c = this.calc(p);
      return R`
<p><b>(a)</b> Slice the rod into thin disks of thickness \(dx\). A disk at distance \(x\) from the narrow end has radius \(r=a+(b-a)x/L\), so \(dR=\dfrac{\rho\,dx}{\pi r^2}\). With \(dr=\dfrac{b-a}{L}dx\):</p>
\[R=\frac{\rho L}{\pi(b-a)}\int_a^b\frac{dr}{r^2}=\frac{\rho L}{\pi(b-a)}\Big(\frac1a-\frac1b\Big)=\frac{\rho L}{\pi ab}\]
<p>If \(a=b\) this becomes the familiar \(\rho L/A\).</p>
<p><b>(b)</b> \(R=\dfrac{(${tex(c.rho)})(${tex(c.L)})}{\pi(${tex(c.a)})(${tex(c.b)})}=${tex(c.R)}\ \Omega\)</p>
<p><b>(c)</b> \(I=V/R=${tex(c.I)}\ \text{A}\), and \(P=IV=V^2/R=${tex(c.P)}\ \text{W}\).</p>
<p><b>(d)</b> The current density at the narrow end is \(J=I/(\pi a^2)\), so</p>
\[E=\rho J=\frac{\rho I}{\pi a^2}=${tex(c.Ea)}\ \text{V/m}\]
<p>At the wide end it is only \(${tex(c.Eb)}\ \text{V/m}\); the average, \(V/L\), is \(${tex(p.V0 / c.L)}\ \text{V/m}\).</p>
<p><b>(e)</b> Every cross-section carries the same current, \(I=nqAv_d\), so \(v_d\propto1/A\): the carriers drift fastest <b>at the narrow end</b>, \((b/a)^2=${tex(Math.pow(c.b / c.a, 2))}\) times faster than at the wide end.</p>`;
    }
  });

  /* =====================================================================
   * 11.2 Compound circuit with a real battery   (series/parallel, terminal voltage, power)
   * ===================================================================== */
  problems.push({
    id: 'u11-network',
    title: 'A real battery driving a resistor network',
    topic: 'Compound circuits; internal resistance; power',
    difficulty: 3,
    minutes: 12,

    generate: function (rng) {
      for (;;) {
        var o = { emf: rng.step(6, 24, 1.5), r: rng.step(1, 4, 0.5), RA: rng.step(2, 15, 1), RB: rng.step(2, 15, 1), RC: rng.step(2, 15, 1), RD: rng.step(2, 15, 1) };
        var c = this.calc(o), P = [c.PA, c.PB, c.PC, c.PD];
        if (distinctOrEqual(P, 1.12) && o.r >= 0.1 * c.Rext) return o;      // internal resistance large enough to matter
      }
    },

    calc: function (p) {
      var RCD = p.RC + p.RD, Rp = par(p.RB, RCD), Rext = p.RA + Rp, I = p.emf / (Rext + p.r);
      var Vp = I * Rp, IB = Vp / p.RB, IC = Vp / RCD;
      return { RCD: RCD, Rp: Rp, Rext: Rext, I: I, Vt: p.emf - I * p.r, Vp: Vp, IB: IB, IC: IC,
               PA: I * I * p.RA, PB: IB * IB * p.RB, PC: IC * IC * p.RC, PD: IC * IC * p.RD, Pr: I * I * p.r };
    },

    statement: function (p) {
      return R`<p>A battery with emf \(\varepsilon=${g(p.emf)}\ \text{V}\) and internal resistance \(r=${g(p.r)}\ \Omega\) drives the network shown. Resistor A (\(${g(p.RA)}\ \Omega\)) carries the full current; it is followed by two branches in parallel, one with resistor B (\(${g(p.RB)}\ \Omega\)) and the other with resistors C (\(${g(p.RC)}\ \Omega\)) and D (\(${g(p.RD)}\ \Omega\)) in series.</p>`;
    },

    parts: [
      { id: 'a', label: 'a',
        prompt: function () { return R`What is the equivalent resistance of the network connected to the battery's terminals (not counting \(r\))?`; },
        unit: R`\Omega`, scale: 1,
        answer: function (p) { return this.__p.calc(p).Rext; },
        traps: function (p) { var c = this.__p.calc(p); return [
          { value: c.Rext + p.r, msg: 'That includes the internal resistance. The question asks for the network outside the battery.' },
          { value: p.RA + p.RB + p.RC + p.RD, msg: 'B is in parallel with the C–D branch, not in series with it.' },
          { value: p.RA + par(p.RB, p.RC) + p.RD, msg: 'C and D are in series with each other, and that pair is in parallel with B.' },
          { value: par(p.RA + p.RB, c.RCD), msg: 'A carries the full current, so it is in series with the parallel combination.' }
        ]; } },
      { id: 'b', label: 'b',
        prompt: function () { return R`What is the terminal voltage of the battery?`; },
        unit: R`\text{V}`, scale: 1,
        answer: function (p) { return this.__p.calc(p).Vt; },
        traps: function (p) { var c = this.__p.calc(p); return [
          { value: p.emf, msg: 'Some of the emf is used up driving current through the internal resistance: V = ε − Ir.' },
          { value: c.I * p.r, msg: 'That is the drop across the internal resistance. The terminal voltage is what is left: ε − Ir.' },
          { value: p.emf + c.I * p.r, msg: 'When the battery delivers current, its terminal voltage is <em>less</em> than ε: V = ε − Ir.' }
        ]; } },
      { id: 'c', label: 'c',
        prompt: function () { return R`What is the current through resistor C?`; },
        unit: R`\text{A}`, scale: 1, signless: true,
        answer: function (p) { return this.__p.calc(p).IC; },
        traps: function (p) { var c = this.__p.calc(p); return [
          { value: c.I, msg: 'That is the total current. It splits between the two parallel branches.' },
          { value: c.Vp / p.RC, msg: 'The branch voltage is across C and D together, so I = V/(R<sub>C</sub> + R<sub>D</sub>).' },
          { value: c.IB, msg: 'That is the current through B. The C–D branch has a different resistance.' },
          { value: c.I / 2, msg: 'The current splits evenly only if the branches have equal resistance.' }
        ]; } },
      { id: 'd', label: 'd',
        prompt: function () { return R`At what rate is energy dissipated in resistor B?`; },
        unit: R`\text{W}`, scale: 1,
        answer: function (p) { return this.__p.calc(p).PB; },
        traps: function (p) { var c = this.__p.calc(p); return [
          { value: c.I * c.I * p.RB, msg: 'Only part of the total current goes through B. Use B’s own current, or V²/R with the branch voltage.' },
          { value: p.emf * p.emf / p.RB, msg: 'The full emf is not across B. Find the voltage across the parallel branches first.' },
          { value: c.Vt * c.Vt / p.RB, msg: 'The terminal voltage is across the whole network, not across B alone. Subtract the drop across A.' }
        ]; } },
      { id: 'e', label: 'e', type: 'rank', items: ['A', 'B', 'C', 'D'],
        prompt: function () { return R`Rank the power dissipated in resistors A, B, C and D, greatest first. Use = for a tie.`; },
        values: function (p) { var c = this.__p.calc(p); return { A: c.PA, B: c.PB, C: c.PC, D: c.PD }; },
        traps: function (p) {
          var txt = function (gr) { return gr.map(function (x) { return x.slice().sort().join('='); }).join('>'); };
          var byR = Engine.rankAnswer({ items: ['A', 'B', 'C', 'D'], values: function () { return { A: p.RA, B: p.RB, C: p.RC, D: p.RD }; } }, p);
          var want = txt(Engine.rankAnswer(this, p));
          return [{ test: function (gr) { return txt(gr) !== want && txt(gr) === txt(byR); }, msg: 'That ranks the resistances. Power depends on the current through each one too: P = I²R.' }];
        } }
    ],

    solution: function (p) {
      var c = this.calc(p), rk = Engine.rankText(Engine.rankAnswer(this.parts[4], p));
      return R`
<p><b>(a)</b> C and D in series: \(${g(c.RCD)}\ \Omega\). In parallel with B: \(\Big(\dfrac1{${g(p.RB)}}+\dfrac1{${g(c.RCD)}}\Big)^{-1}=${tex(c.Rp)}\ \Omega\). Add A in series: \(R_{eq}=${tex(c.Rext)}\ \Omega\).</p>
<p><b>(b)</b> The current from the battery is \(I=\dfrac{\varepsilon}{R_{eq}+r}=\dfrac{${g(p.emf)}}{${tex(c.Rext + p.r)}}=${tex(c.I)}\ \text{A}\), so \(V_{terminal}=\varepsilon-Ir=${tex(c.Vt)}\ \text{V}\).</p>
<p><b>(c)</b> The parallel branches share \(V_p=IR_p=${tex(c.Vp)}\ \text{V}\). Through C (and D): \(I_C=\dfrac{V_p}{R_C+R_D}=${tex(c.IC)}\ \text{A}\).</p>
<p><b>(d)</b> \(I_B=V_p/R_B=${tex(c.IB)}\ \text{A}\), so \(P_B=V_p^2/R_B=${tex(c.PB)}\ \text{W}\).</p>
<p><b>(e)</b> \(P=I^2R\): \(P_A=${tex(c.PA)}\), \(P_B=${tex(c.PB)}\), \(P_C=${tex(c.PC)}\), \(P_D=${tex(c.PD)}\ \text{W}\), so the ranking is <b>${rk}</b>. Check: these add to \(${tex(c.PA + c.PB + c.PC + c.PD)}\ \text{W}\), which with \(I^2r=${tex(c.Pr)}\ \text{W}\) inside the battery equals \(\varepsilon I=${tex(p.emf * c.I)}\ \text{W}\).</p>`;
    }
  });

  /* =====================================================================
   * 11.3 Two batteries, three branches   (Kirchhoff's rules)
   * ===================================================================== */
  problems.push({
    id: 'u11-kirchhoff',
    title: 'Two batteries, three branches',
    topic: 'Kirchhoff’s loop and junction rules',
    difficulty: 4,
    minutes: 15,

    generate: function (rng) {
      for (;;) {
        var o = { e1: rng.step(3, 24, 1.5), e2: rng.step(3, 24, 1.5), s1: rng.sign(), s2: rng.sign(), R1: rng.step(2, 20, 1), R2: rng.step(2, 20, 1), R3: rng.step(2, 20, 1) };
        var c = this.calc(o), m = Math.max(abs(c.I1), abs(c.I2), abs(c.I3));
        if (Math.min(abs(c.I1), abs(c.I2), abs(c.I3)) > 0.12 * m && m > 0.05) return o;
      }
    },

    calc: function (p) {
      var E1 = p.s1 * p.e1, E2 = p.s2 * p.e2;               // emf counted positive when the + terminal faces node a (the top)
      var Va = (E1 / p.R1 + E2 / p.R3) / (1 / p.R1 + 1 / p.R2 + 1 / p.R3);
      var I1 = (E1 - Va) / p.R1, I3 = (E2 - Va) / p.R3, I2 = Va / p.R2;   // I1, I3 upward; I2 downward (a to b)
      return { E1: E1, E2: E2, Va: Va, I1: I1, I2: I2, I3: I3, P2: E2 * I3, P1: E1 * I1 };
    },

    statement: function (p) {
      return R`<p>In the circuit shown, the left branch has a battery of emf \(\varepsilon_1=${g(p.e1)}\ \text{V}\) and a resistor \(R_1=${g(p.R1)}\ \Omega\); the middle branch has only \(R_2=${g(p.R2)}\ \Omega\); the right branch has a battery of emf \(\varepsilon_2=${g(p.e2)}\ \text{V}\) and \(R_3=${g(p.R3)}\ \Omega\).
        The batteries are oriented as drawn, and their internal resistance is negligible. Points a and b are the top and bottom junctions.</p>`;
    },

    parts: [
      { id: 'a', label: 'a',
        prompt: function () { return R`Find the current in \(R_2\). Take it as positive if it flows down, from a to b.`; },
        unit: R`\text{A}`, scale: 1,
        answer: function (p) { return this.__p.calc(p).I2; },
        traps: function (p) { var c = this.__p.calc(p); return [
          { value: (p.e1 + p.e2) / p.R2, msg: 'The batteries’ emfs do not simply add across R₂: each has its own resistor in series, and their currents must satisfy the junction rule.' },
          { value: (p.s1 * p.e1 - p.s2 * p.e2) / (p.R1 + p.R3), msg: 'That is the current around the outer loop if R₂ were missing. Write the junction rule at a and a loop equation for each of two loops.' }
        ]; } },
      { id: 'b', label: 'b',
        prompt: function () { return R`Find the current in the left branch (through \(\varepsilon_1\) and \(R_1\)). Take it as positive if it flows up, toward a.`; },
        unit: R`\text{A}`, scale: 1,
        answer: function (p) { return this.__p.calc(p).I1; },
        traps: function (p) { var c = this.__p.calc(p); return [
          { value: c.E1 / p.R1, msg: 'R₁ does not have the full emf across it: point a is not at the same potential as b. Use the loop rule with V<sub>a</sub> − V<sub>b</sub>.' },
          { value: c.E1 / (p.R1 + p.R2), msg: 'That ignores the right branch. Its current also passes through R₂, so all three branches are coupled.' }
        ]; } },
      { id: 'c', label: 'c',
        prompt: function () { return R`What is the potential difference \(V_a-V_b\)?`; },
        unit: R`\text{V}`, scale: 1,
        answer: function (p) { return this.__p.calc(p).Va; },
        traps: function (p) { var c = this.__p.calc(p); return [
          { value: c.E1, msg: 'Part of ε₁ is used up across R₁, so the junctions are not at ε₁ apart.' },
          { value: (c.E1 + c.E2) / 2, msg: 'Averaging the emfs only works if R₁ and R₃ are equal and R₂ is missing. Use V<sub>a</sub> − V<sub>b</sub> = I₂R₂.' }
        ]; } },
      { id: 'd', label: 'd',
        prompt: function () { return R`At what rate does battery 2 deliver energy to the circuit? (If it is absorbing energy, give a negative answer.)`; },
        unit: R`\text{W}`, scale: 1,
        answer: function (p) { return this.__p.calc(p).P2; },
        traps: function (p) { var c = this.__p.calc(p); return [
          { value: c.I3 * c.I3 * p.R3, msg: 'That is the power dissipated in R₃. A battery delivers εI, positive when current leaves its + terminal.' },
          { value: p.e2 * p.e2 / p.R3, msg: 'The full emf is not across R₃. Find the current in the right branch first, then P = εI.' }
        ]; } },
      { id: 'e', label: 'e', type: 'choice',
        prompt: function () { return R`What is battery 2 doing?`; },
        options: function () {
          var why = 'Look at the sign of the current through battery 2 compared with its orientation: does current leave or enter its + terminal?';
          return [
            { id: 'delivering', text: 'Delivering energy: current leaves its positive terminal.', why: why },
            { id: 'charging', text: 'Being charged: current enters its positive terminal.', why: why },
            { id: 'idle', text: 'Neither: no current flows through it.', why: 'Every branch carries current here. ' + why },
            { id: 'bigger', text: 'Whichever battery has the larger emf must be delivering; the other is charged.', why: 'The resistors matter too, not just the emfs. ' + why }
          ];
        },
        answer: function (p) { return this.__p.calc(p).P2 > 0 ? 'delivering' : 'charging'; } }
    ],

    solution: function (p) {
      var c = this.calc(p);
      var e1 = c.E1 >= 0 ? R`+\varepsilon_1` : R`-\varepsilon_1`, e2 = c.E2 >= 0 ? R`+\varepsilon_2` : R`-\varepsilon_2`;
      return R`
<p>Take b as \(V=0\) and call the potential of a \(V_a\). Going up each branch from b to a, the battery adds ${c.E1 >= 0 ? R`\(\varepsilon_1\)` : R`\(-\varepsilon_1\)`} (left) or ${c.E2 >= 0 ? R`\(\varepsilon_2\)` : R`\(-\varepsilon_2\)`} (right) and the resistor drops \(IR\) in the direction of the current. So the upward currents are</p>
\[I_1=\frac{${e1}-V_a}{R_1},\qquad I_3=\frac{${e2}-V_a}{R_3},\qquad\text{and down the middle } I_2=\frac{V_a}{R_2}.\]
<p>The junction rule at a, \(I_1+I_3=I_2\), gives</p>
\[V_a=\frac{(${e1})/R_1+(${e2})/R_3}{1/R_1+1/R_2+1/R_3}=${tex(c.Va)}\ \text{V}\]
<p><b>(a)</b> \(I_2=V_a/R_2=${tex(c.I2)}\ \text{A}\) ${c.I2 > 0 ? '(downward, from a to b)' : '(the minus sign means it actually flows up)'}.</p>
<p><b>(b)</b> \(I_1=${tex(c.I1)}\ \text{A}\) ${c.I1 > 0 ? '(upward)' : '(the minus sign means it flows down)'}.</p>
<p><b>(c)</b> \(V_a-V_b=${tex(c.Va)}\ \text{V}\). Check the junction rule: \(I_1+I_3=${tex(c.I1)}+(${tex(c.I3)})=${tex(c.I1 + c.I3)}\ \text{A}=I_2\).</p>
<p><b>(d)</b> The right-branch current is \(I_3=${tex(c.I3)}\ \text{A}\) upward. Battery 2's + terminal faces ${p.s2 > 0 ? 'up' : 'down'}, so the power it delivers is \(P=${p.s2 > 0 ? '' : '-'}\varepsilon_2I_3=${tex(c.P2)}\ \text{W}\).</p>
<p><b>(e)</b> ${c.P2 > 0 ? 'The power is positive: current leaves battery 2’s + terminal, so it is <b>delivering energy</b>.' : 'The power is negative: current is forced <em>into</em> battery 2’s + terminal, so it is <b>being charged</b>.'} Energy check: the batteries deliver \(${tex(c.P1)}+(${tex(c.P2)})=${tex(c.P1 + c.P2)}\ \text{W}\), and the resistors dissipate \(I_1^2R_1+I_2^2R_2+I_3^2R_3=${tex(c.I1 * c.I1 * p.R1 + c.I2 * c.I2 * p.R2 + c.I3 * c.I3 * p.R3)}\ \text{W}\).</p>`;
    }
  });

  /* =====================================================================
   * 11.4 Charging a capacitor   (RC time dependence, energy)
   * ===================================================================== */
  problems.push({
    id: 'u11-rc-charge',
    title: 'Charging a capacitor through a resistor',
    topic: 'RC circuits: charging, time constant, energy',
    difficulty: 3,
    minutes: 12,

    generate: function (rng) {
      var R = rng.step(1, 20, 1), C = rng.pick([10, 22, 33, 47, 68, 100, 220]), tau = R * C;      // kΩ × µF = ms
      return { V0: rng.step(3, 24, 1.5), Rk: R, CuF: C, t1: Number((tau * rng.pick([0.3, 0.5, 0.8, 1.2, 1.5, 2])).toPrecision(2)),
               f: rng.pick([0.6, 0.75, 0.8, 0.9, 0.95, 0.99]) };   // not 0.5: there, solving e^(-t/RC) = f by mistake gives the right answer
    },

    calc: function (p) {
      var R = p.Rk * 1e3, C = p.CuF * 1e-6, tau = R * C, t1 = p.t1 / 1000;
      return { R: R, C: C, tau: tau, t1: t1, i1: p.V0 / R * Math.exp(-t1 / tau), tf: -tau * Math.log(1 - p.f), Q: C * p.V0,
               Uheat: 0.5 * C * p.V0 * p.V0, Wbatt: C * p.V0 * p.V0, Vc: function (t) { return p.V0 * (1 - Math.exp(-t / tau)); } };
    },

    statement: function (p) {
      return R`<p>An uncharged \(${g(p.CuF)}\ \mu\text{F}\) capacitor, a \(${g(p.Rk)}\ \text{k}\Omega\) resistor, a \(${g(p.V0)}\ \text{V}\) battery (no internal resistance) and an open switch are connected in series. The switch is closed at \(t=0\).</p>`;
    },

    parts: [
      { id: 'a', label: 'a',
        prompt: function () { return R`What is the time constant of the circuit?`; },
        unit: R`\text{ms}`, scale: 1e-3,
        answer: function (p) { return this.__p.calc(p).tau; },
        traps: function (p) { var c = this.__p.calc(p); return [
          { value: c.R / c.C, msg: 'The time constant is the product RC, not R/C.' },
          { value: c.tau * 1e-3, msg: 'Convert both: 1 kΩ = 10³ Ω and 1 µF = 10⁻⁶ F.' }
        ]; } },
      { id: 'b', label: 'b',
        prompt: function (p) { return R`What is the current in the circuit at \(t=${g(p.t1)}\ \text{ms}\)?`; },
        unit: R`\text{mA}`, scale: 1e-3,
        answer: function (p) { return this.__p.calc(p).i1; },
        traps: function (p) { var c = this.__p.calc(p); return [
          { value: p.V0 / c.R, msg: 'That is the current just after the switch closes. As the capacitor charges, its voltage opposes the battery and the current dies away: i = (ε/R)e<sup>−t/RC</sup>.' },
          { value: p.V0 / c.R * (1 - Math.exp(-c.t1 / c.tau)), msg: 'The current <em>decreases</em> as the capacitor charges: i = (ε/R)e<sup>−t/RC</sup>. The 1 − e<sup>−t/RC</sup> form is for the capacitor’s charge or voltage.' }
        ]; } },
      { id: 'c', label: 'c',
        prompt: function (p) { return R`At what time does the capacitor's charge reach \(${g(Math.round(p.f * 100))}\%\) of its final value?`; },
        unit: R`\text{ms}`, scale: 1e-3,
        answer: function (p) { return this.__p.calc(p).tf; },
        traps: function (p) { var c = this.__p.calc(p); return [
          { value: -c.tau * Math.log(p.f), msg: 'Charging follows q = Q(1 − e<sup>−t/RC</sup>). Solve 1 − e<sup>−t/RC</sup> = f, so e<sup>−t/RC</sup> = 1 − f.' },
          { value: p.f * c.tau, msg: 'Charging is not linear in time. Solve Q(1 − e<sup>−t/RC</sup>) = fQ for t.' }
        ]; } },
      { id: 'd', label: 'd',
        prompt: function () { return R`From the moment the switch closes until the capacitor is fully charged, how much energy is turned into thermal energy in the resistor?`; },
        unit: R`\text{mJ}`, scale: 1e-3,
        answer: function (p) { return this.__p.calc(p).Uheat; },
        traps: function (p) { var c = this.__p.calc(p); return [
          { value: c.Wbatt, msg: 'That is the total work done by the battery, QV. Some of it is stored in the capacitor; the rest heats the resistor.' },
          { value: 0.5 * c.C * p.V0 * p.V0 / c.R, msg: 'Integrate i²R over time, or use energy conservation: battery work QV minus stored energy ½QV.' }
        ]; } },
      { id: 'e', label: 'e', type: 'expr', vars: ['V0', 'R', 'C', 't'],
        prompt: function () { return R`Write the capacitor's voltage \(V_C(t)\) during charging, in terms of the battery voltage \(V_0\), \(R\), \(C\) and \(t\).`; },
        answer: function () { return 'V0*(1-exp(-t/(R*C)))'; },
        traps: function () { return [
          { expr: 'V0*exp(-t/(R*C))', msg: 'That starts at V₀ and dies away, which is how the resistor’s voltage (and the current) behave. The capacitor starts at zero and rises toward V₀.' },
          { expr: 'V0*(1-exp(-R*C*t))', msg: 'The exponent must have no units: −t/(RC), not −RCt.' },
          { expr: 'V0*(1-exp(-t*R/C))', msg: 'The exponent is −t/(RC): the time constant is the product RC.' },
          { expr: 'V0*(1-exp(-t/(R*C)))/R', msg: 'That is a current, not a voltage. Drop the 1/R.' }
        ]; } },
      { id: 'f', label: 'f', type: 'choice',
        prompt: function () { return R`The experiment is repeated with a resistor of twice the resistance. How does that change the charging?`; },
        options: function () {
          var why = 'The time constant is RC. And the heat in the resistor is battery work QV minus stored ½QV: does that depend on R?';
          return [
            { id: 'slower', text: 'It takes twice as long, but the same total energy ends up as heat in the resistor.' },
            { id: 'both', text: 'It takes twice as long, and twice as much energy ends up as heat.', why: why },
            { id: 'less', text: 'It takes twice as long, and half as much energy ends up as heat, because the current is smaller.', why: 'The current is smaller, but it flows for longer. ' + why },
            { id: 'none', text: 'Nothing changes, because the final charge is still CV₀.', why: 'The final charge is the same, but how fast it gets there is not. ' + why }
          ];
        },
        answer: function () { return 'slower'; } }
    ],

    solution: function (p) {
      var c = this.calc(p);
      return R`
<p><b>(a)</b> \(\tau=RC=(${g(p.Rk)}\times10^3\ \Omega)(${g(p.CuF)}\times10^{-6}\ \text{F})=${tex(c.tau * 1000)}\ \text{ms}\).</p>
<p><b>(b)</b> The loop rule, \(V_0-iR-q/C=0\), gives \(q=CV_0(1-e^{-t/\tau})\) and \(i=dq/dt=\dfrac{V_0}{R}e^{-t/\tau}\). At \(t=${g(p.t1)}\ \text{ms}\):</p>
\[i=\frac{${g(p.V0)}}{${g(c.R)}}\,e^{-${tex(c.t1 / c.tau)}}=${tex(c.i1 * 1000)}\ \text{mA}\]
<p><b>(c)</b> \(1-e^{-t/\tau}=${g(p.f)}\Rightarrow t=-\tau\ln(${tex(1 - p.f)})=${tex(c.tf * 1000)}\ \text{ms}\), which is \(${tex(c.tf / c.tau)}\,\tau\).</p>
<p><b>(d)</b> The battery moves \(Q=CV_0=${tex(c.Q * 1e6)}\ \mu\text{C}\) through \(V_0\), doing work \(QV_0=${tex(c.Wbatt * 1000)}\ \text{mJ}\). The capacitor stores \(\tfrac12QV_0\), so the resistor gets the other half: \(${tex(c.Uheat * 1000)}\ \text{mJ}\). (Integrating \(i^2R\) from 0 to \(\infty\) gives the same.)</p>
<p><b>(e)</b> \(V_C=q/C=V_0\big(1-e^{-t/RC}\big)\); the graph below shows it with your numbers.</p>
<p><b>(f)</b> Doubling \(R\) doubles \(\tau\), so charging <b>takes twice as long</b>, but the heat is still \(QV_0-\tfrac12QV_0=\tfrac12CV_0^2\), independent of \(R\): <b>the same energy</b>.</p>`;
    },
    solutionFigure: true
  });

  /* =====================================================================
   * 11.5 Capacitor across a resistor   (initial/final behavior, two time constants)
   * ===================================================================== */
  problems.push({
    id: 'u11-rc-network',
    title: 'A capacitor in parallel with a resistor',
    topic: 'RC circuits: steady state, charging and discharging paths',
    difficulty: 4,
    minutes: 15,

    generate: function (rng) {
      var R1 = rng.step(1, 20, 1), R2 = rng.step(1, 20, 1);
      while (R2 === R1) R2 = rng.step(1, 20, 1);
      return { V0: rng.step(6, 24, 1), R1: R1, R2: R2, CuF: rng.pick([10, 22, 33, 47, 68, 100]), g: rng.pick([0.5, 0.25, 0.2, 0.1]) };
    },

    calc: function (p) {
      var R1 = p.R1 * 1e3, R2 = p.R2 * 1e3, C = p.CuF * 1e-6, Vss = p.V0 * R2 / (R1 + R2);
      return { R1: R1, R2: R2, C: C, i0: p.V0 / R1, Vss: Vss, Q: C * Vss, tauCh: par(R1, R2) * C, tauDis: R2 * C, tg: R2 * C * Math.log(1 / p.g), I2ss: Vss / R2 };
    },

    statement: function (p) {
      return R`<p>In the circuit shown, a \(${g(p.V0)}\ \text{V}\) battery, a switch and \(R_1=${g(p.R1)}\ \text{k}\Omega\) are in series with a parallel pair: \(R_2=${g(p.R2)}\ \text{k}\Omega\) and an initially uncharged \(${g(p.CuF)}\ \mu\text{F}\) capacitor. The battery has no internal resistance.</p>`;
    },

    parts: [
      { id: 'a', label: 'a',
        prompt: function () { return R`What is the current through the battery just after the switch is closed?`; },
        unit: R`\text{mA}`, scale: 1e-3,
        answer: function (p) { return this.__p.calc(p).i0; },
        traps: function (p) { var c = this.__p.calc(p); return [
          { value: p.V0 / (c.R1 + c.R2), msg: 'That is the current long after closing. An uncharged capacitor has no voltage across it, so at first it acts like a wire and shorts out R₂.' },
          { value: 0, msg: 'An uncharged capacitor does not block current at first; it has no voltage across it, so it acts like a wire.' }
        ]; } },
      { id: 'b', label: 'b',
        prompt: function () { return R`Long after the switch is closed, what is the voltage across the capacitor?`; },
        unit: R`\text{V}`, scale: 1,
        answer: function (p) { return this.__p.calc(p).Vss; },
        traps: function (p) { var c = this.__p.calc(p); return [
          { value: p.V0, msg: 'Current still flows through R₁ and R₂ in steady state, so part of the battery voltage drops across R₁. The capacitor shares R₂’s voltage.' },
          { value: p.V0 * c.R1 / (c.R1 + c.R2), msg: 'That is the voltage across R₁. The capacitor is in parallel with R₂.' }
        ]; } },
      { id: 'c', label: 'c',
        prompt: function () { return R`How much charge is then on the capacitor?`; },
        unit: R`\mu\text{C}`, scale: 1e-6,
        answer: function (p) { return this.__p.calc(p).Q; },
        traps: function (p) { var c = this.__p.calc(p); return [
          { value: c.C * p.V0, msg: 'The capacitor’s voltage is not the full battery voltage; use your answer to (b).' }
        ]; } },
      { id: 'd', label: 'd', type: 'expr', vars: ['R1', 'R2', 'C'],
        prompt: function () { return R`While it charges, the capacitor's voltage approaches its final value with a time constant \(\tau\). Find \(\tau\) in terms of \(R_1\), \(R_2\) and \(C\).`; },
        answer: function () { return 'R1*R2*C/(R1+R2)'; },
        traps: function () { return [
          { expr: '(R1+R2)*C', msg: 'As seen by the capacitor, R₁ (through the battery) and R₂ both connect across it: they are in parallel, not series. Write the junction rule at the top of C to see it.' },
          { expr: 'R1*C', msg: 'R₂ also drains charge from the capacitor while it charges. Write the junction rule at the top of C: (V₀ − V)/R₁ = V/R₂ + C dV/dt.' },
          { expr: 'R2*C', msg: 'That is the discharge time constant, with the battery gone. While charging, R₁ also connects across C (through the battery).' }
        ]; } },
      { id: 'e', label: 'e',
        prompt: function (p) { return R`After a long time the switch is opened. How long after that does the capacitor's voltage fall to \(${g(Math.round(p.g * 100))}\%\) of its value just before opening?`; },
        unit: R`\text{ms}`, scale: 1e-3,
        answer: function (p) { return this.__p.calc(p).tg; },
        traps: function (p) { var c = this.__p.calc(p); return [
          { value: c.tauCh * Math.log(1 / p.g), msg: 'With the switch open, no current can flow through R₁ or the battery. The capacitor discharges through R₂ alone: τ = R₂C.' },
          { value: (c.R1 + c.R2) * c.C * Math.log(1 / p.g), msg: 'With the switch open, R₁ is cut off. The capacitor discharges through R₂ alone.' },
          { value: c.tauDis * (1 - p.g), msg: 'The voltage decays exponentially: V = V<sub>i</sub>e<sup>−t/R₂C</sup>. Solve e<sup>−t/τ</sup> = fraction.' },
          { value: c.tauDis, msg: 'One time constant brings it to 1/e (37%). Solve e<sup>−t/τ</sup> = ' + p.g + '.' }
        ]; } },
      { id: 'f', label: 'f', type: 'choice',
        prompt: function () { return R`Just after the switch is opened, compare the current through \(R_2\) with what it was just before.`; },
        options: function () {
          var why = 'A capacitor’s voltage cannot change instantly. Right after opening, what voltage is across R₂, and which way does the capacitor push current through it?';
          return [
            { id: 'same', text: 'Same size and same direction.' },
            { id: 'reverse', text: 'Same size, but in the opposite direction.', why: why },
            { id: 'zero', text: 'It drops to zero.', why: 'The battery is disconnected, but the capacitor is still charged. ' + why },
            { id: 'bigger', text: 'It is larger, because the capacitor dumps its charge all at once.', why: why }
          ];
        },
        answer: function () { return 'same'; } }
    ],

    solution: function (p) {
      var c = this.calc(p);
      return R`
<p><b>(a)</b> At first the capacitor is uncharged, so \(V_C=0\): it acts like a wire and shorts out \(R_2\). The battery sees only \(R_1\): \(i=V_0/R_1=${tex(c.i0 * 1000)}\ \text{mA}\).</p>
<p><b>(b)</b> Long after, no current flows into the capacitor; \(R_1\) and \(R_2\) are in series and the capacitor has \(R_2\)'s voltage:</p>
\[V_C=V_0\frac{R_2}{R_1+R_2}=${tex(c.Vss)}\ \text{V}\]
<p><b>(c)</b> \(Q=CV_C=${tex(c.Q * 1e6)}\ \mu\text{C}\).</p>
<p><b>(d)</b> Junction rule at the top of the capacitor: \(\dfrac{V_0-V}{R_1}=\dfrac{V}{R_2}+C\dfrac{dV}{dt}\), so</p>
\[C\frac{dV}{dt}=\frac{V_0}{R_1}-V\Big(\frac1{R_1}+\frac1{R_2}\Big)\ \Rightarrow\ \tau=\frac{R_1R_2}{R_1+R_2}C=${tex(c.tauCh * 1000)}\ \text{ms}\]
<p>The capacitor charges through \(R_1\) and \(R_2\) in parallel.</p>
<p><b>(e)</b> With the switch open, the only path is \(R_2\): \(V=V_C\,e^{-t/R_2C}\) with \(R_2C=${tex(c.tauDis * 1000)}\ \text{ms}\). Setting \(e^{-t/R_2C}=${g(p.g)}\):</p>
\[t=R_2C\ln\frac1{${g(p.g)}}=${tex(c.tg * 1000)}\ \text{ms}\]
<p><b>(f)</b> Just before opening, \(R_2\) carries \(V_C/R_2=${tex(c.I2ss * 1000)}\ \text{mA}\) downward. The capacitor's voltage cannot jump, so just after opening \(R_2\) still has \(V_C\) across it, with the capacitor's top plate positive: <b>the same current in the same direction</b>. It then dies away with \(\tau=R_2C\). The graph below shows \(V_C\) through both stages.</p>`;
    },
    solutionFigure: true
  });

  /* =====================================================================
   * 11.6 Getting the most power from a battery   (internal resistance, P(R))
   * ===================================================================== */
  problems.push({
    id: 'u11-power',
    title: 'Getting the most power out of a battery',
    topic: 'Electric power; internal resistance; maximum power transfer',
    difficulty: 3,
    minutes: 12,

    generate: function (rng) {
      var r = rng.step(0.5, 4, 0.5);
      return { V0: rng.step(6, 24, 1.5), r: r, R0: +(r * rng.pick([0.2, 0.3, 0.4, 2.5, 3, 4, 5])).toFixed(2) };
    },

    calc: function (p) {
      var P = function (R) { return p.V0 * p.V0 * R / Math.pow(R + p.r, 2); };
      return { P: P, P0: P(p.R0), Pmax: p.V0 * p.V0 / (4 * p.r), Rtwin: p.r * p.r / p.R0, eff: p.R0 / (p.R0 + p.r) };
    },

    statement: function (p) {
      return R`<p>A battery has emf \(\varepsilon=${g(p.V0)}\ \text{V}\) and internal resistance \(r=${g(p.r)}\ \Omega\). It is connected to an adjustable load resistor \(R\).</p>`;
    },

    parts: [
      { id: 'a', label: 'a',
        prompt: function (p) { return R`With \(R=${g(p.R0)}\ \Omega\), at what rate is energy delivered to the load?`; },
        unit: R`\text{W}`, scale: 1,
        answer: function (p) { return this.__p.calc(p).P0; },
        traps: function (p) { var c = this.__p.calc(p); return [
          { value: p.V0 * p.V0 / p.R0, msg: 'The load does not get the full emf: part of it drops across the internal resistance. Find I = ε/(R + r) first.' },
          { value: p.V0 * p.V0 / (p.R0 + p.r), msg: 'That is the total power from the emf, εI, including what is wasted inside the battery. The load gets I²R.' },
          { value: p.V0 * p.V0 * p.r / Math.pow(p.R0 + p.r, 2), msg: 'That is the power wasted inside the battery, I²r. The load gets I²R.' }
        ]; } },
      { id: 'b', label: 'b', type: 'expr', vars: ['V0', 'r', 'R'],
        prompt: function () { return R`Write the power delivered to the load, \(P(R)\), in terms of the emf (call it \(V_0\)), \(r\) and \(R\).`; },
        answer: function () { return 'V0^2*R/(R+r)^2'; },
        traps: function () { return [
          { expr: 'V0^2/R', msg: 'That ignores the internal resistance. The current is ε/(R + r).' },
          { expr: 'V0^2/(R+r)', msg: 'That is the total power εI. The load gets I²R with I = ε/(R + r).' },
          { expr: 'V0^2*r/(R+r)^2', msg: 'That is the power wasted inside the battery. The load gets I²R.' }
        ]; } },
      { id: 'c', label: 'c',
        prompt: function () { return R`What is the greatest power this battery can deliver to any load?`; },
        unit: R`\text{W}`, scale: 1,
        answer: function (p) { return this.__p.calc(p).Pmax; },
        traps: function (p) { var c = this.__p.calc(p); return [
          { value: p.V0 * p.V0 / p.r, msg: 'That would need R = 0, but then no power reaches the load at all. Set dP/dR = 0.' },
          { value: p.V0 * p.V0 / (2 * p.r), msg: 'That is the total power from the emf when R = r. Only half of it reaches the load.' }
        ]; } },
      { id: 'd', label: 'd',
        prompt: function (p) { return R`There is a second load resistance that receives exactly the same power as \(R=${g(p.R0)}\ \Omega\). What is it?`; },
        unit: R`\Omega`, scale: 1,
        answer: function (p) { return this.__p.calc(p).Rtwin; },
        traps: function (p) { var c = this.__p.calc(p); return [
          { value: p.r, msg: 'R = r gives the <em>maximum</em> power, which is more than P(' + p.R0 + ' Ω). Set P(R) = P(' + p.R0 + ' Ω) and solve the quadratic.' },
          { value: 2 * p.r - p.R0, msg: 'P(R) is not symmetric about R = r on a linear scale. Set P(R) equal to the power from (a) and solve the quadratic; the product of the two roots is r².' }
        ]; } },
      { id: 'e', label: 'e',
        prompt: function (p) { return R`With \(R=${g(p.R0)}\ \Omega\), what percentage of the power produced by the emf reaches the load?`; },
        unit: R`\%`, scale: 0.01,
        answer: function (p) { return this.__p.calc(p).eff; },
        traps: function (p) { var c = this.__p.calc(p); return [
          { value: 1 - c.eff, msg: 'That is the fraction wasted inside the battery. The load gets I²R out of I²(R + r).' },
          { value: c.P0 / c.Pmax, msg: 'That compares with the maximum possible power, not with the power the emf actually produces, εI.' }
        ]; } },
      { id: 'f', label: 'f', type: 'choice',
        prompt: function () { return R`When the load is adjusted for maximum power (\(R=r\)), what fraction of the power produced by the emf reaches the load?`; },
        options: function () {
          var why = 'With R = r the same current flows through both, so I²R and I²r are equal.';
          return [
            { id: 'half', text: 'One half.' },
            { id: 'all', text: 'All of it.', why: 'Some is always wasted in the internal resistance while current flows. ' + why },
            { id: 'quarter', text: 'One quarter.', why: why },
            { id: 'most', text: 'Most of it; maximum power also means maximum efficiency.', why: 'Efficiency R/(R + r) keeps growing as R grows, while the power peaks at R = r. ' + why }
          ];
        },
        answer: function () { return 'half'; } }
    ],

    solution: function (p) {
      var c = this.calc(p);
      return R`
<p><b>(a)</b> \(I=\dfrac{\varepsilon}{R+r}=\dfrac{${g(p.V0)}}{${tex(p.R0 + p.r)}}=${tex(p.V0 / (p.R0 + p.r))}\ \text{A}\), so the load gets \(P=I^2R=${tex(c.P0)}\ \text{W}\).</p>
<p><b>(b)</b> \(P(R)=I^2R=\dfrac{V_0^2R}{(R+r)^2}\).</p>
<p><b>(c)</b> \(\dfrac{dP}{dR}=V_0^2\dfrac{(R+r)^2-2R(R+r)}{(R+r)^4}=0\Rightarrow R=r\), and then \(P_{max}=\dfrac{V_0^2}{4r}=${tex(c.Pmax)}\ \text{W}\).</p>
<p><b>(d)</b> Setting \(\dfrac{V_0^2R}{(R+r)^2}=P\) gives the quadratic \(PR^2+(2Pr-V_0^2)R+Pr^2=0\). The product of its two roots is \(r^2\), so the other load is</p>
\[R'=\frac{r^2}{R}=\frac{(${g(p.r)})^2}{${g(p.R0)}}=${tex(c.Rtwin)}\ \Omega\]
<p><b>(e)</b> The load gets \(I^2R\) out of \(I^2(R+r)\): \(\dfrac{R}{R+r}=${tex(c.eff * 100)}\%\).</p>
<p><b>(f)</b> At \(R=r\), the load and the internal resistance carry the same current and have equal resistance, so they get equal power: <b>one half</b>. Maximum power is not maximum efficiency. The graph below shows \(P(R)\).</p>`;
    },
    solutionFigure: true
  });

  /* #####################################################################
   * UNIT 12: Magnetic fields and electromagnetism
   * ##################################################################### */
  var MU0 = C.MU0, AMU = C.U;
  function deg(x) { return x * PI / 180; }

  /* =====================================================================
   * 12.1 Mass spectrometer   (velocity selector, circular motion in B)
   * ===================================================================== */
  var ISOTOPES = [
    { el: 'lithium', sym: 'Li', m: [6, 7] }, { el: 'boron', sym: 'B', m: [10, 11] }, { el: 'carbon', sym: 'C', m: [12, 13] },
    { el: 'neon', sym: 'Ne', m: [20, 22] }, { el: 'magnesium', sym: 'Mg', m: [24, 26] }, { el: 'chlorine', sym: 'Cl', m: [35, 37] },
    { el: 'potassium', sym: 'K', m: [39, 41] }
  ];
  problems.push({
    id: 'u12-mass-spec',
    title: 'Separating isotopes with a magnetic field',
    topic: 'Forces on moving charges; velocity selector; circular motion',
    difficulty: 3,
    minutes: 12,

    generate: function (rng) {
      return { iso: rng.int(0, ISOTOPES.length - 1), z: rng.pick([1, 2]), E: rng.step(20, 200, 10), B1: rng.step(0.1, 0.6, 0.05), B2: rng.step(0.2, 1.0, 0.05),
               s1: rng.sign(), s2: rng.sign() };                 // s = +1: field into the page
    },

    calc: function (p) {
      var I = ISOTOPES[p.iso], q = p.z * C.E, v = p.E * 1e3 / p.B1, m1 = I.m[0] * AMU, m2 = I.m[1] * AMU;
      var r1 = m1 * v / (q * p.B2), r2 = m2 * v / (q * p.B2);
      return { iso: I, q: q, v: v, m1: m1, m2: m2, r1: r1, r2: r2, dx: 2 * (r2 - r1), t1: PI * m1 / (q * p.B2),
               curve: p.s2 > 0 ? 'up' : 'down', Edir: p.s1 > 0 ? 'down' : 'up' };
    },

    statement: function (p) {
      var I = ISOTOPES[p.iso], ch = p.z === 1 ? 'singly' : 'doubly';
      return R`<p>A beam of ${ch} charged positive ${I.el} ions contains two isotopes, \({}^{${I.m[0]}}\text{${I.sym}}\) and \({}^{${I.m[1]}}\text{${I.sym}}\) (masses \(${I.m[0]}\,u\) and \(${I.m[1]}\,u\)). The ions move to the right through a velocity selector, where a magnetic field \(B_1=${g(p.B1)}\ \text{T}\) (${p.s1 > 0 ? 'into' : 'out of'} the page) and an electric field of magnitude \(E=${g(p.E)}\ \text{kV/m}\) are perpendicular to each other and to the beam.
        Ions that pass straight through enter a region with a uniform field \(B_2=${g(p.B2)}\ \text{T}\) (${p.s2 > 0 ? 'into' : 'out of'} the page), travel half a circle, and hit a detector plate. Ignore gravity.</p>`;
    },

    parts: [
      { id: 'a', label: 'a',
        prompt: function () { return R`How fast are the ions that pass straight through the velocity selector?`; },
        unit: R`\text{km/s}`, scale: 1e3, signless: true,
        answer: function (p) { return this.__p.calc(p).v; },
        traps: function (p) { var c = this.__p.calc(p); return [
          { value: p.E * 1e3 * p.B1, msg: 'The forces balance when qE = qvB, so v = E/B, not EB.' },
          { value: p.B1 / (p.E * 1e3), msg: 'You have it upside down: qE = qvB gives v = E/B.' },
          { value: p.E / p.B1, msg: 'Convert the field to V/m: 1 kV/m = 1000 V/m.' }
        ]; } },
      { id: 'b', label: 'b', type: 'choice',
        prompt: function () { return R`Which way must the electric field in the velocity selector point?`; },
        options: function () {
          var why = 'For ions to pass straight through, the electric force must cancel the magnetic force qv × B₁. Find the direction of v × B₁ for a positive ion moving right.';
          return [
            { id: 'up', text: 'Toward the top of the page.', why: why },
            { id: 'down', text: 'Toward the bottom of the page.', why: why },
            { id: 'right', text: 'Along the beam, to the right.', why: 'An electric field along the beam would only speed the ions up or slow them down. ' + why },
            { id: 'into', text: 'Parallel to B₁.', why: 'Then E and B₁ would not be perpendicular, and the forces could not cancel. ' + why }
          ];
        },
        answer: function (p) { return this.__p.calc(p).Edir; } },
      { id: 'c', label: 'c',
        prompt: function (p) { return R`What is the radius of the path of the \({}^{${ISOTOPES[p.iso].m[0]}}\text{${ISOTOPES[p.iso].sym}}\) ions in \(B_2\)?`; },
        unit: R`\text{cm}`, scale: 0.01,
        answer: function (p) { return this.__p.calc(p).r1; },
        traps: function (p) { var c = this.__p.calc(p); return [
          { value: c.m1 * c.v / (c.q * p.B1), msg: 'In the second region the field is B₂, not B₁.' },
          { value: 2 * c.r1, msg: p.z === 2 ? 'That is twice the radius. These ions are doubly charged, so q = 2e; and r = mv/(qB) is a radius, not a diameter.' : 'That is the diameter. The radius is r = mv/(qB).' },
          { value: c.r1 / ISOTOPES[p.iso].m[0], msg: 'The ion’s mass is its mass number times u = 1.66 × 10⁻²⁷ kg.' }
        ]; } },
      { id: 'd', label: 'd',
        prompt: function () { return R`How far apart are the spots where the two isotopes hit the detector?`; },
        unit: R`\text{mm}`, scale: 1e-3,
        answer: function (p) { return this.__p.calc(p).dx; },
        traps: function (p) { var c = this.__p.calc(p); return [
          { value: c.dx / 2, msg: 'That is the difference in radii. Each ion lands a full diameter from the entry slit, so the spots are 2Δr apart.' },
          { value: 2 * c.r2, msg: 'That is where the heavier ions land, measured from the slit. Find the distance between the two spots.' }
        ]; } },
      { id: 'e', label: 'e',
        prompt: function (p) { return R`How long does a \({}^{${ISOTOPES[p.iso].m[0]}}\text{${ISOTOPES[p.iso].sym}}\) ion spend in \(B_2\) before it hits the detector?`; },
        unit: R`\mu\text{s}`, scale: 1e-6,
        answer: function (p) { return this.__p.calc(p).t1; },
        traps: function (p) { var c = this.__p.calc(p); return [
          { value: 2 * c.t1, msg: 'That is a full period. The ion travels only half a circle.' },
          { value: c.r1 / c.v, msg: 'The ion travels half a circumference, πr, at speed v.' }
        ]; } },
      { id: 'f', label: 'f', type: 'choice',
        prompt: function () { return R`After the ions enter \(B_2\) moving to the right, which way do they curve?`; },
        options: function () {
          var why = 'The force on a positive charge is qv × B. Use the right-hand rule with v to the right and B₂ in its direction.';
          return [
            { id: 'up', text: 'Toward the top of the page.', why: why },
            { id: 'down', text: 'Toward the bottom of the page.', why: why },
            { id: 'into', text: 'Into the page, along B₂.', why: 'The magnetic force is perpendicular to B. ' + why },
            { id: 'none', text: 'They do not curve; the field is parallel to their motion.', why: 'B₂ is perpendicular to the page and the ions move in the page. ' + why }
          ];
        },
        answer: function (p) { return this.__p.calc(p).curve; } }
    ],

    solution: function (p) {
      var c = this.calc(p), I = c.iso;
      return R`
<p><b>(a)</b> In the selector the electric and magnetic forces cancel: \(qE=qvB_1\), so \(v=\dfrac{E}{B_1}=\dfrac{${g(p.E * 1000)}}{${g(p.B1)}}=${tex(c.v)}\ \text{m/s}\). The charge and mass drop out, so both isotopes come through at this speed.</p>
<p><b>(b)</b> For a positive ion moving right with \(\vec B_1\) ${p.s1 > 0 ? 'into' : 'out of'} the page, \(q\vec v\times\vec B_1\) points ${p.s1 > 0 ? 'up' : 'down'}. The electric force must point the other way, so \(\vec E\) points <b>${c.Edir === 'up' ? 'toward the top of the page' : 'toward the bottom of the page'}</b>.</p>
<p><b>(c)</b> In \(B_2\) the magnetic force supplies the centripetal force, \(qvB_2=mv^2/r\):</p>
\[r=\frac{mv}{qB_2}=\frac{(${I.m[0]})(1.66\times10^{-27})(${tex(c.v)})}{(${tex(c.q)})(${g(p.B2)})}=${tex(c.r1 * 100)}\ \text{cm}\]
<p><b>(d)</b> The heavier ions have \(r_2=${tex(c.r2 * 100)}\ \text{cm}\). Each lands one diameter from the slit, so the spots are \(2(r_2-r_1)=${tex(c.dx * 1000)}\ \text{mm}\) apart.</p>
<p><b>(e)</b> Half a circle at speed \(v\): \(t=\dfrac{\pi r}{v}=\dfrac{\pi m}{qB_2}=${tex(c.t1 * 1e6)}\ \mu\text{s}\). It does not depend on the speed.</p>
<p><b>(f)</b> \(q\vec v\times\vec B_2\) with \(\vec v\) to the right and \(\vec B_2\) ${p.s2 > 0 ? 'into' : 'out of'} the page points ${c.curve}, so the ions curve <b>toward the ${c.curve === 'up' ? 'top' : 'bottom'} of the page</b>.</p>`;
    },
    solutionFigure: true
  });

  /* =====================================================================
   * 12.2 A charged particle spirals along a field   (helix: radius, pitch)
   * ===================================================================== */
  problems.push({
    id: 'u12-helix',
    title: 'A charged particle spirals along a field',
    topic: 'Motion of a charge with velocity at an angle to B',
    difficulty: 4,
    minutes: 12,

    generate: function (rng) {
      var el = rng.sign() > 0, th = rng.step(20, 70, 5);
      var o = el ? { el: 1, v: rng.step(1, 8, 0.5), B: rng.step(2, 20, 1) } : { el: 0, v: rng.step(1, 9, 0.5), B: rng.step(50, 500, 25) };
      o.th = th;
      var c = this.calc(o), n = rng.step(3, 40, 0.5);
      o.Dcm = Number((n * c.pitch * 100).toPrecision(2));
      return o;
    },

    calc: function (p) {
      var m = p.el ? C.ME : C.MP, q = C.E, v = p.v * (p.el ? 1e6 : 1e5), B = p.B / 1000, th = deg(p.th);
      var r = m * v * Math.sin(th) / (q * B), T = 2 * PI * m / (q * B), pitch = v * Math.cos(th) * T;
      return { m: m, q: q, v: v, B: B, th: th, r: r, T: T, pitch: pitch, n: (p.Dcm || 0) / 100 / pitch, name: p.el ? 'electron' : 'proton' };
    },

    statement: function (p) {
      var c = this.calc(p);
      return R`<p>A${p.el ? 'n electron' : ' proton'} moving at \(${g(p.v)}\times10^{${p.el ? 6 : 5}}\ \text{m/s}\) enters a region with a uniform magnetic field \(B=${g(p.B)}\ \text{mT}\). Its velocity makes an angle \(\theta=${g(p.th)}^\circ\) with the field. The field is the only force that matters.</p>`;
    },

    parts: [
      { id: 'a', label: 'a', type: 'expr', vars: ['m', 'v', 'q', 'B', 'theta'],
        prompt: function () { return R`The particle moves along a helix. Find the radius of the helix in terms of its mass \(m\), speed \(v\), charge magnitude \(q\), \(B\) and \(\theta\).`; },
        answer: function () { return 'm*v*sin(theta)/(q*B)'; },
        traps: function () { return [
          { expr: 'm*v/(q*B)', msg: 'Only the velocity component perpendicular to B, v sin θ, goes around the circle.' },
          { expr: 'm*v*cos(theta)/(q*B)', msg: 'θ is measured from the field, so the perpendicular component is v sin θ. v cos θ is the part along B.' },
          { expr: 'q*B/(m*v*sin(theta))', msg: 'Upside down: qv⊥B = mv⊥²/r gives r = mv⊥/(qB).' }
        ]; } },
      { id: 'b', label: 'b',
        prompt: function () { return R`Use your numbers to find the radius of the helix.`; },
        unit: R`\text{mm}`, scale: 1e-3,
        answer: function (p) { return this.__p.calc(p).r; },
        traps: function (p) { var c = this.__p.calc(p); return [
          { value: c.m * c.v / (c.q * c.B), msg: 'Use only the perpendicular component of the velocity, v sin θ.' },
          { value: c.m * c.v * Math.cos(c.th) / (c.q * c.B), msg: 'θ is measured from the field, so the perpendicular component is v sin θ.' },
          { value: c.r * (p.el ? C.MP / C.ME : C.ME / C.MP), msg: 'Check which particle this is, and use its mass.' }
        ]; } },
      { id: 'c', label: 'c',
        prompt: function () { return R`What is the pitch of the helix (the distance it moves along the field during one turn)?`; },
        unit: R`\text{mm}`, scale: 1e-3,
        answer: function (p) { return this.__p.calc(p).pitch; },
        traps: function (p) { var c = this.__p.calc(p); return [
          { value: 2 * PI * c.r, msg: 'That is the circumference of the circle. The pitch is how far the particle moves <em>along</em> B in one period: v cos θ · T.' },
          { value: c.v * Math.sin(c.th) * c.T, msg: 'The motion along the field uses the parallel component, v cos θ.' },
          { value: c.v * c.T, msg: 'Only the component along the field, v cos θ, carries the particle along the axis.' }
        ]; } },
      { id: 'd', label: 'd',
        prompt: function (p) { return R`How many full turns does the particle make while it moves \(${g(p.Dcm)}\ \text{cm}\) along the field?`; },
        unit: R`\text{turns}`, scale: 1,
        answer: function (p) { return this.__p.calc(p).n; },
        traps: function (p) { var c = this.__p.calc(p); return [
          { value: (p.Dcm / 100) / (2 * PI * c.r), msg: 'Divide by the pitch (distance along B per turn), not by the circumference.' }
        ]; } },
      { id: 'e', label: 'e', type: 'choice',
        prompt: function () { return R`What happens to the particle's speed as it spirals?`; },
        options: function () {
          return [
            { id: 'same', text: 'It stays the same, because the magnetic force is always perpendicular to the velocity.' },
            { id: 'up', text: 'It increases, because the magnetic force keeps acting on it.', why: 'A force does work only when it has a component along the motion. The magnetic force qv × B is always perpendicular to v.' },
            { id: 'down', text: 'It decreases as the particle loses energy turning.', why: 'Turning takes a force, but not energy, when the force is perpendicular to the motion.' },
            { id: 'perp', text: 'Its component along the field changes, but the circular part stays the same.', why: 'The force is perpendicular to B, so it cannot change the velocity component along B.' }
          ];
        },
        answer: function () { return 'same'; } }
    ],

    solution: function (p) {
      var c = this.calc(p);
      return R`
<p>Split the velocity: \(v_\perp=v\sin\theta=${tex(c.v * Math.sin(c.th))}\ \text{m/s}\) and \(v_\parallel=v\cos\theta=${tex(c.v * Math.cos(c.th))}\ \text{m/s}\). The field turns \(v_\perp\) in a circle and leaves \(v_\parallel\) alone, so the path is a helix.</p>
<p><b>(a)</b> \(qv_\perp B=\dfrac{mv_\perp^2}{r}\Rightarrow r=\dfrac{mv\sin\theta}{qB}\).</p>
<p><b>(b)</b> \(r=\dfrac{(${tex(c.m)})(${tex(c.v * Math.sin(c.th))})}{(1.60\times10^{-19})(${tex(c.B)})}=${tex(c.r * 1000)}\ \text{mm}\).</p>
<p><b>(c)</b> The period \(T=\dfrac{2\pi m}{qB}=${tex(c.T)}\ \text{s}\) does not depend on speed. The pitch is \(v_\parallel T=${tex(c.pitch * 1000)}\ \text{mm}\).</p>
<p><b>(d)</b> \(\dfrac{${g(p.Dcm)}\ \text{cm}}{${tex(c.pitch * 100)}\ \text{cm}}=${tex(c.n)}\) turns.</p>
<p><b>(e)</b> \(\vec F=q\vec v\times\vec B\) is always perpendicular to \(\vec v\), so it does no work: the <b>speed stays the same</b>. Both components keep their sizes; only the direction of \(\vec v_\perp\) changes.</p>`;
    }
  });

  /* =====================================================================
   * 12.3 Field at the center of a sector-shaped loop   (Biot-Savart; dipole moment; torque)
   * ===================================================================== */
  problems.push({
    id: 'u12-sector',
    title: 'The field at the center of a sector-shaped loop',
    topic: 'Biot–Savart law; magnetic moment; torque on a loop',
    difficulty: 4,
    minutes: 15,

    generate: function (rng) {
      var a = rng.step(2, 8, 0.5);
      return { a: a, b: a + rng.step(2, 8, 0.5), th: rng.pick([60, 90, 120, 135, 150, 180, 240, 270]), I: rng.step(1, 10, 0.5),
               ccw: rng.sign() > 0 ? 1 : 0, Bx: rng.step(20, 500, 20) };
    },

    calc: function (p) {
      var a = p.a / 100, b = p.b / 100, th = deg(p.th);
      var B = MU0 * p.I * th / (4 * PI) * (1 / a - 1 / b), mu = p.I * th / 2 * (b * b - a * a);
      return { a: a, b: b, th: th, B: B, Bin: MU0 * p.I * th / (4 * PI * a), Bout: MU0 * p.I * th / (4 * PI * b), mu: mu, tau: mu * p.Bx / 1000,
               dir: p.ccw ? 'into' : 'out' };
    },

    statement: function (p) {
      return R`<p>A wire loop has the shape of a sector of a ring: an inner arc of radius \(a=${g(p.a)}\ \text{cm}\) and an outer arc of radius \(b=${g(p.b)}\ \text{cm}\), both centered on point P and spanning the angle \(\theta=${g(p.th)}^\circ\), joined by two straight radial segments.
        A current \(I=${g(p.I)}\ \text{A}\) flows ${p.ccw ? 'counterclockwise' : 'clockwise'} around the loop, as seen in the figure.</p>`;
    },

    parts: [
      { id: 'a', label: 'a', type: 'expr', vars: ['mu0', 'I', 'theta', 'a', 'b'],
        prompt: function () { return R`Find the magnitude of the magnetic field at P in terms of \(\mu_0\), \(I\), \(\theta\) (in radians), \(a\) and \(b\).`; },
        answer: function () { return 'mu0*I*theta*(1/a-1/b)/(4*pi)'; },
        traps: function () { return [
          { expr: 'mu0*I*theta*(1/a+1/b)/(4*pi)', msg: 'The current goes around the two arcs in opposite senses as seen from P, so their fields at P point in opposite directions: subtract.' },
          { expr: 'mu0*I*theta*(1/a^2-1/b^2)/(4*pi)', msg: 'Each arc gives ∫μ₀I ds/(4πR²) with ds = R dφ, so one factor of R cancels: B = μ₀Iθ/(4πR).' },
          { expr: 'mu0*I*(1/a-1/b)/4', msg: 'That is for a half circle (θ = π). Keep θ general: each arc gives μ₀Iθ/(4πR).' },
          { expr: 'mu0*I*theta*(1/a-1/b)/(2*pi)', msg: 'A full circle gives μ₀I/(2R); an arc of angle θ gives θ/(2π) of that: μ₀Iθ/(4πR).' }
        ]; } },
      { id: 'b', label: 'b',
        prompt: function () { return R`Use your numbers to find the magnitude of the field at P.`; },
        unit: R`\mu\text{T}`, scale: 1e-6,
        answer: function (p) { return this.__p.calc(p).B; },
        traps: function (p) { var c = this.__p.calc(p); return [
          { value: c.Bin + c.Bout, msg: 'The two arcs carry current in opposite senses around P. Their fields at P subtract.' },
          { value: c.B * 180 / PI, msg: 'Use θ in radians: ' + p.th + '° = ' + (p.th * PI / 180).toFixed(3) + ' rad.' },
          { value: c.Bin, msg: 'That is the inner arc alone. The outer arc’s field at P points the other way.' }
        ]; } },
      { id: 'c', label: 'c', type: 'choice',
        prompt: function () { return R`Which way does the magnetic field at P point?`; },
        options: function () {
          var why = 'Each arc’s field at its center follows the right-hand rule, and the arc nearer P wins. Which way does the current go around P along the inner arc?';
          return [
            { id: 'into', text: 'Into the page.', why: why },
            { id: 'out', text: 'Out of the page.', why: why },
            { id: 'zero', text: 'There is no field at P; the arcs cancel.', why: 'The arcs are at different distances from P, so they cannot cancel. ' + why },
            { id: 'radial', text: 'Along the page, parallel to the straight segments.', why: 'Every current element here lies in the page, so dl × r̂ points out of or into the page. ' + why }
          ];
        },
        answer: function (p) { return this.__p.calc(p).dir; } },
      { id: 'd', label: 'd',
        prompt: function () { return R`What is the magnitude of the loop's magnetic dipole moment?`; },
        unit: R`\text{mA}\cdot\text{m}^2`, scale: 1e-3,
        answer: function (p) { return this.__p.calc(p).mu; },
        traps: function (p) { var c = this.__p.calc(p); return [
          { value: p.I * PI * (c.b * c.b - c.a * c.a), msg: 'The loop is only a sector of the ring: area = (θ/2)(b² − a²), with θ in radians.' },
          { value: p.I * c.th / 2 * c.b * c.b, msg: 'Subtract the inner part: the loop encloses only the area between the arcs.' },
          { value: c.mu * 1e4, msg: 'Convert the radii to meters before squaring: 1 cm² = 10⁻⁴ m².' }
        ]; } },
      { id: 'e', label: 'e',
        prompt: function (p) { return R`The loop is placed in a uniform field of \(${g(p.Bx)}\ \text{mT}\) that lies in the plane of the loop. What is the magnitude of the torque on it?`; },
        unit: R`\text{mN}\cdot\text{m}`, scale: 1e-3,
        answer: function (p) { return this.__p.calc(p).tau; },
        traps: function (p) { var c = this.__p.calc(p); return [
          { value: 0, msg: 'The torque is zero when B is perpendicular to the plane (along μ). With B in the plane, μ ⊥ B and the torque is largest: τ = μB.' },
          { value: c.mu * p.Bx, msg: 'Convert the field to tesla: 1 mT = 10⁻³ T.' }
        ]; } }
    ],

    solution: function (p) {
      var c = this.calc(p);
      return R`
<p><b>(a)</b> For the straight segments, every \(d\vec l\) points along the line to P, so \(d\vec l\times\hat r=0\): they contribute nothing. For an arc of radius \(R\), every element is perpendicular to \(\hat r\) and the same distance from P:</p>
\[B_{arc}=\frac{\mu_0I}{4\pi}\int\frac{ds}{R^2}=\frac{\mu_0I}{4\pi R^2}(R\theta)=\frac{\mu_0I\theta}{4\pi R}\]
<p>Going around the loop, the current circles P one way along the outer arc and the other way along the inner arc, so the fields subtract:</p>
\[B_P=\frac{\mu_0I\theta}{4\pi}\Big(\frac1a-\frac1b\Big)\]
<p><b>(b)</b> With \(\theta=${tex(c.th)}\ \text{rad}\): inner arc \(${tex(c.Bin * 1e6)}\ \mu\text{T}\), outer arc \(${tex(c.Bout * 1e6)}\ \mu\text{T}\), so \(B_P=${tex(c.B * 1e6)}\ \mu\text{T}\).</p>
<p><b>(c)</b> The inner arc is closer and wins. Going ${p.ccw ? 'counterclockwise' : 'clockwise'} around the loop, the current runs along the inner arc ${p.ccw ? 'clockwise' : 'counterclockwise'} as seen from P, so by the right-hand rule the field at P points <b>${c.dir === 'into' ? 'into' : 'out of'} the page</b>.</p>
<p><b>(d)</b> The enclosed area is a sector of the ring, \(A=\tfrac{\theta}{2}(b^2-a^2)=${tex(c.mu / p.I)}\ \text{m}^2\), so \(\mu=IA=${tex(c.mu)}\ \text{A}\cdot\text{m}^2\).</p>
<p><b>(e)</b> With the field in the loop's plane, \(\vec\mu\perp\vec B\), so \(\tau=\mu B=(${tex(c.mu)})(${g(p.Bx / 1000)})=${tex(c.tau * 1000)}\ \text{mN}\cdot\text{m}\).</p>`;
    }
  });

  /* =====================================================================
   * 12.4 Two long parallel wires   (superposition of B; force between wires)
   * ===================================================================== */
  problems.push({
    id: 'u12-two-wires',
    title: 'Two long parallel wires',
    topic: 'Field of a long wire; superposition; force between currents',
    difficulty: 4,
    minutes: 15,

    generate: function (rng) {
      for (;;) {
        var o = { d: rng.step(2, 10, 1), h: rng.step(2, 10, 1), I1: rng.step(2, 20, 1), I2: rng.step(2, 20, 1), s1: rng.sign(), s2: rng.sign() };
        if (o.I1 === o.I2) continue;
        var c = this.calc(o), m = Math.hypot(c.Bx, c.By);
        if (abs(c.Bx) > 0.1 * m && abs(c.By) > 0.1 * m && abs(c.x0) < 4 * o.d) return o;
      }
    },

    calc: function (p) {
      var d = p.d / 100, h = p.h / 100, k = MU0 / (2 * PI);
      // field of a wire along z at (x0, 0) with current s I (s = +1 out of the page): B = k s I (−ry, rx)/r²
      function wireB(x0, sI, x, y) { var rx = x - x0, ry = y, r2 = rx * rx + ry * ry; return [-k * sI * ry / r2, k * sI * rx / r2]; }
      var B1 = wireB(0, p.s1 * p.I1, 0, h), B2 = wireB(d, p.s2 * p.I2, 0, h);
      var same = p.s1 === p.s2, x0 = same ? d * p.I1 / (p.I1 + p.I2) : d * p.I1 / (p.I1 - p.I2);
      return { d: d, h: h, B1: B1, B2: B2, Bx: B1[0] + B2[0], By: B1[1] + B2[1], F: k * p.I1 * p.I2 / d, same: same, x0: x0, wireB: wireB };
    },

    statement: function (p) {
      return R`<p>Two long, straight, parallel wires run perpendicular to the page. Wire 1 is at the origin and carries \(I_1=${g(p.I1)}\ \text{A}\) ${p.s1 > 0 ? 'out of' : 'into'} the page; wire 2 is at \(x=d=${g(p.d)}\ \text{cm}\) on the <i>x</i>-axis and carries \(I_2=${g(p.I2)}\ \text{A}\) ${p.s2 > 0 ? 'out of' : 'into'} the page.
        Point P is directly above wire 1, at \(y=h=${g(p.h)}\ \text{cm}\).</p>`;
    },

    parts: [
      { id: 'a', label: 'a',
        prompt: function () { return R`What is the <i>x</i>-component of the magnetic field at P?`; },
        unit: R`\mu\text{T}`, scale: 1e-6,
        answer: function (p) { return this.__p.calc(p).Bx; },
        traps: function (p) { var c = this.__p.calc(p); return [
          { value: c.B1[0], msg: 'Add wire 2’s contribution too. Its field at P is perpendicular to the line from wire 2 to P, so it has both x and y components.' },
          { value: c.B1[0] + Math.hypot(c.B2[0], c.B2[1]) * Math.sign(c.B2[0]), msg: 'Only the x-component of wire 2’s field adds here. Its field is tilted, perpendicular to the line from wire 2 to P.' },
          { value: c.B1[0] - c.B2[0], msg: 'Check the direction of each wire’s field with the right-hand rule, then add components.' }
        ]; } },
      { id: 'b', label: 'b',
        prompt: function () { return R`What is the <i>y</i>-component of the magnetic field at P?`; },
        unit: R`\mu\text{T}`, scale: 1e-6,
        answer: function (p) { return this.__p.calc(p).By; },
        traps: function (p) { var c = this.__p.calc(p); return [
          { value: 0, msg: 'Wire 1’s field at P is horizontal, but wire 2’s field is tilted and has a y-component.' },
          { value: Math.hypot(c.B2[0], c.B2[1]) * Math.sign(c.B2[1]), msg: 'Only part of wire 2’s field is along y. Its field is perpendicular to the line from wire 2 to P.' }
        ]; } },
      { id: 'c', label: 'c',
        prompt: function () { return R`What is the magnitude of the force per unit length that wire 1 exerts on wire 2?`; },
        unit: R`\mu\text{N/m}`, scale: 1e-6,
        answer: function (p) { return this.__p.calc(p).F; },
        traps: function (p) { var c = this.__p.calc(p); return [
          { value: c.F * 2, msg: 'The field of wire 1 at wire 2 is μ₀I₁/(2πd), and the force per length is I₂ times that.' },
          { value: c.F * c.d / Math.hypot(c.d, c.h), msg: 'The force between the wires depends on their separation d, not on point P.' }
        ]; } },
      { id: 'd', label: 'd', type: 'choice',
        prompt: function () { return R`Do the wires attract or repel each other?`; },
        options: function () {
          var why = 'Parallel currents attract; antiparallel currents repel. Check with the right-hand rule: the field of wire 1 at wire 2, then I₂L × B.';
          return [
            { id: 'attract', text: 'They attract.', why: why },
            { id: 'repel', text: 'They repel.', why: why },
            { id: 'neither', text: 'Neither: magnetic fields only push on moving charges, not on wires.', why: 'A current is moving charge, so a wire in a field feels F = IL × B. ' + why },
            { id: 'bigger', text: 'The wire with the larger current pulls the other one in, whatever the directions.', why: 'Newton’s third law: the forces are equal and opposite, and the directions of the currents decide attraction or repulsion. ' + why }
          ];
        },
        answer: function (p) { return this.__p.calc(p).same ? 'attract' : 'repel'; } },
      { id: 'e', label: 'e',
        prompt: function () { return R`Somewhere on the <i>x</i>-axis (not at a wire) the total field is zero. At what <i>x</i> is that? (It may be negative.)`; },
        unit: R`\text{cm}`, scale: 0.01,
        answer: function (p) { return this.__p.calc(p).x0; },
        traps: function (p) { var c = this.__p.calc(p); return [
          { value: c.same ? c.d * p.I1 / (p.I1 - p.I2) : c.d * p.I1 / (p.I1 + p.I2), msg: c.same ? 'With the currents in the same direction, the fields cancel <em>between</em> the wires.' : 'With opposite currents, the fields point the same way between the wires; they cancel outside, on the side of the smaller current.' },
          { value: c.d / 2, msg: 'The midpoint works only for equal currents. Set μ₀I₁/(2πr₁) = μ₀I₂/(2πr₂).' },
          { value: c.same ? c.d * p.I2 / (p.I1 + p.I2) : c.d * p.I2 / (p.I2 - p.I1), msg: 'The zero point is closer to the wire with the <em>smaller</em> current.' }
        ]; } }
    ],

    solution: function (p) {
      var c = this.calc(p), r2 = Math.hypot(c.d, c.h);
      return R`
<p>A long wire's field is \(B=\dfrac{\mu_0I}{2\pi r}\), circling the wire by the right-hand rule, so it is perpendicular to the line from the wire to the point.</p>
<p><b>(a), (b)</b> Wire 1 is \(h=${tex(c.h)}\ \text{m}\) below P: \(B_1=${tex(Math.hypot(c.B1[0], c.B1[1]) * 1e6)}\ \mu\text{T}\), horizontal: \(\vec B_1=(${tex(c.B1[0] * 1e6)},\ 0)\ \mu\text{T}\).</p>
<p>Wire 2 is \(\sqrt{d^2+h^2}=${tex(r2)}\ \text{m}\) away: \(B_2=${tex(Math.hypot(c.B2[0], c.B2[1]) * 1e6)}\ \mu\text{T}\), perpendicular to the line from wire 2 to P, which makes the components \(B_{2x}=${tex(c.B2[0] * 1e6)}\) and \(B_{2y}=${tex(c.B2[1] * 1e6)}\ \mu\text{T}\) (the factors \(h/r\) and \(d/r\)).</p>
\[B_x=${tex(c.Bx * 1e6)}\ \mu\text{T},\qquad B_y=${tex(c.By * 1e6)}\ \mu\text{T}\]
<p><b>(c)</b> Wire 1's field at wire 2 is \(\mu_0I_1/(2\pi d)\), so \(\dfrac FL=\dfrac{\mu_0I_1I_2}{2\pi d}=${tex(c.F * 1e6)}\ \mu\text{N/m}\).</p>
<p><b>(d)</b> The currents are ${c.same ? 'parallel, so the wires <b>attract</b>' : 'antiparallel, so the wires <b>repel</b>'}.</p>
<p><b>(e)</b> On the axis the fields are vertical. ${c.same ? 'With parallel currents they point opposite ways <em>between</em> the wires' : 'With opposite currents they point the same way between the wires and opposite ways outside, on the side of the smaller current'}. Setting \(\dfrac{I_1}{|x|}=\dfrac{I_2}{|x-d|}\) there gives \(x=${c.same ? R`\dfrac{I_1d}{I_1+I_2}` : R`\dfrac{I_1d}{I_1-I_2}`}=${tex(c.x0 * 100)}\ \text{cm}\).</p>`;
    }
  });

  /* =====================================================================
   * 12.5 Coaxial cable with non-uniform current   (Ampère's law, enclosed current)
   * ===================================================================== */
  problems.push({
    id: 'u12-coax',
    title: 'Ampère’s law in a coaxial cable',
    topic: 'Ampère’s law with non-uniform current density',
    difficulty: 5,
    minutes: 15,

    generate: function (rng) {
      var a = rng.step(1, 4, 0.5), b = a + rng.step(1, 4, 0.5), c = b + rng.step(1, 3, 0.5);
      return { a: a, b: b, c: c, I: rng.step(2, 20, 1), r1: +(a * rng.pick([0.3, 0.5, 0.7])).toFixed(2), r2: +((a + b) / 2).toFixed(2), r3: +((b + c) / 2).toFixed(2) };
    },

    calc: function (p) {
      var a = p.a / 1000, b = p.b / 1000, cc = p.c / 1000, k = MU0 * p.I / (2 * PI);
      var B = function (r) { return r < a ? k * r * r / (a * a * a) : r < b ? k / r : r < cc ? k / r * (cc * cc - r * r) / (cc * cc - b * b) : 0; };
      return { a: a, b: b, c: cc, B: B, B1: B(p.r1 / 1000), B2: B(p.r2 / 1000), B3: B(p.r3 / 1000), Ba: k / a };
    },

    statement: function (p) {
      return R`<p>A long coaxial cable has a solid inner conductor of radius \(a=${g(p.a)}\ \text{mm}\) and an outer conducting shell with inner radius \(b=${g(p.b)}\ \text{mm}\) and outer radius \(c=${g(p.c)}\ \text{mm}\).
        The inner conductor carries a current \(I=${g(p.I)}\ \text{A}\) out of the page, with a current density that grows with distance from the axis, \(J=J_0\,r/a\). The shell carries the same current back into the page, spread uniformly over its cross-section.</p>`;
    },

    parts: [
      { id: 'a', label: 'a', type: 'expr', vars: ['mu0', 'I', 'r', 'a'],
        prompt: function () { return R`Find the magnitude of the magnetic field inside the inner conductor (\(r\lt a\)) in terms of \(\mu_0\), \(I\), \(r\) and \(a\).`; },
        answer: function () { return 'mu0*I*r^2/(2*pi*a^3)'; },
        traps: function () { return [
          { expr: 'mu0*I*r/(2*pi*a^2)', msg: 'That is for a <em>uniform</em> current density. Here J = J₀r/a, so the enclosed current is I(r/a)³.' },
          { expr: 'mu0*I/(2*pi*r)', msg: 'Inside the conductor, an Ampèrian loop of radius r encloses only part of I.' },
          { expr: 'mu0*I*r^3/(2*pi*a^3)', msg: 'The enclosed current goes as r³, but you still divide by the loop’s length 2πr: B = μ₀I<sub>enc</sub>/(2πr).' }
        ]; } },
      { id: 'b', label: 'b',
        prompt: function (p) { return R`What is the magnitude of the field at \(r=${g(p.r1)}\ \text{mm}\)?`; },
        unit: R`\mu\text{T}`, scale: 1e-6,
        answer: function (p) { return this.__p.calc(p).B1; },
        traps: function (p) { var c = this.__p.calc(p), r = p.r1 / 1000; return [
          { value: MU0 * p.I * r / (2 * PI * c.a * c.a), msg: 'That assumes a uniform current density. With J ∝ r, I<sub>enc</sub> = I(r/a)³.' },
          { value: MU0 * p.I / (2 * PI * r), msg: 'This point is inside the inner conductor, so only part of the current is enclosed.' }
        ]; } },
      { id: 'c', label: 'c',
        prompt: function (p) { return R`What is the magnitude of the field at \(r=${g(p.r2)}\ \text{mm}\), between the conductors?`; },
        unit: R`\mu\text{T}`, scale: 1e-6,
        answer: function (p) { return this.__p.calc(p).B2; },
        traps: function (p) { var c = this.__p.calc(p); return [
          { value: 0, msg: 'Between the conductors, the loop encloses all of the inner conductor’s current.' },
          { value: MU0 * p.I / (2 * PI * (p.r2 / 1000)) * 2, msg: 'Check the factor: B = μ₀I/(2πr).' }
        ]; } },
      { id: 'd', label: 'd',
        prompt: function (p) { return R`What is the magnitude of the field at \(r=${g(p.r3)}\ \text{mm}\), inside the outer shell?`; },
        unit: R`\mu\text{T}`, scale: 1e-6,
        answer: function (p) { return this.__p.calc(p).B3; },
        traps: function (p) { var c = this.__p.calc(p), r = p.r3 / 1000; return [
          { value: MU0 * p.I / (2 * PI * r), msg: 'Part of the shell’s return current is inside this loop and cancels some of I.' },
          { value: 0, msg: 'Only part of the return current is enclosed at this radius, so the cancellation is not complete.' },
          { value: MU0 * p.I / (2 * PI * r) * (r * r - c.b * c.b) / (c.c * c.c - c.b * c.b), msg: 'That is the shell’s enclosed current alone. Subtract it from I: I<sub>enc</sub> = I − I(r² − b²)/(c² − b²).' }
        ]; } },
      { id: 'e', label: 'e', type: 'choice',
        prompt: function () { return R`What is the magnetic field outside the cable (\(r\gt c\))?`; },
        options: function () {
          return [
            { id: 'zero', text: 'Zero, because a loop around the whole cable encloses no net current.' },
            { id: 'wire', text: 'μ₀I/(2πr), the same as a single wire.', why: 'A loop outside encloses both I out of the page and I back into it.' },
            { id: 'double', text: 'μ₀(2I)/(2πr), from both conductors.', why: 'The currents go in opposite directions, so they subtract inside the loop.' },
            { id: 'nonzero', text: 'Not zero, but too complicated to find with Ampère’s law.', why: 'The cable is symmetric, so Ampère’s law works. What net current does a loop around the whole cable enclose?' }
          ];
        },
        answer: function () { return 'zero'; } }
    ],

    solution: function (p) {
      var c = this.calc(p);
      return R`
<p>By symmetry \(\vec B\) circles the axis and has the same size all around a circle of radius \(r\), so Ampère's law gives \(B(2\pi r)=\mu_0I_{enc}\).</p>
<p><b>(a)</b> The total current fixes \(J_0\): \(I=\int_0^aJ_0\frac{r'}{a}\,2\pi r'\,dr'=\frac{2\pi J_0a^2}{3}\). Inside radius \(r\):</p>
\[I_{enc}=\int_0^r\frac{J_0r'}{a}2\pi r'\,dr'=I\Big(\frac ra\Big)^3\ \Rightarrow\ B=\frac{\mu_0I_{enc}}{2\pi r}=\frac{\mu_0Ir^2}{2\pi a^3}\]
<p><b>(b)</b> \(B(${g(p.r1)}\ \text{mm})=${tex(c.B1 * 1e6)}\ \mu\text{T}\). (A uniform current would give more: \(${tex(MU0 * p.I * (p.r1 / 1000) / (2 * PI * c.a * c.a) * 1e6)}\ \mu\text{T}\).)</p>
<p><b>(c)</b> Between the conductors \(I_{enc}=I\): \(B=\dfrac{\mu_0I}{2\pi r}=${tex(c.B2 * 1e6)}\ \mu\text{T}\).</p>
<p><b>(d)</b> The shell carries \(-I\) spread over its area, so a loop of radius \(r\) inside it encloses \(I\Big[1-\dfrac{r^2-b^2}{c^2-b^2}\Big]=I\dfrac{c^2-r^2}{c^2-b^2}\):</p>
\[B=\frac{\mu_0I}{2\pi r}\cdot\frac{c^2-r^2}{c^2-b^2}=${tex(c.B3 * 1e6)}\ \mu\text{T}\]
<p><b>(e)</b> Outside, \(I_{enc}=I-I=0\), so <b>\(B=0\)</b>: a coaxial cable keeps its field inside. The graph below shows \(B(r)\).</p>`;
    },
    solutionFigure: true
  });

  /* =====================================================================
   * 12.6 Toroid   (Ampère's law; flux by integration)
   * ===================================================================== */
  problems.push({
    id: 'u12-toroid',
    title: 'The field inside a toroid',
    topic: 'Ampère’s law for a toroid; integrating a non-uniform field',
    difficulty: 4,
    minutes: 12,

    generate: function (rng) {
      var a = rng.step(2, 6, 0.5);
      return { N: rng.step(200, 2000, 100), I: rng.step(0.5, 5, 0.5), a: a, b: +(a * rng.step(2.5, 4, 0.5)).toFixed(2), h: rng.step(1, 5, 0.5) };
    },

    calc: function (p) {
      var a = p.a / 100, b = p.b / 100, h = p.h / 100, k = MU0 * p.N * p.I / (2 * PI);
      return { a: a, b: b, h: h, Ba: k / a, Bb: k / b, Phi: k * h * Math.log(b / a), PhiMean: k / ((a + b) / 2) * h * (b - a), B: function (r) { return k / r; } };
    },

    statement: function (p) {
      return R`<p>A toroid is wound with \(N=${g(p.N)}\) closely spaced turns carrying a current \(I=${g(p.I)}\ \text{A}\). Its core has a rectangular cross-section: inner radius \(a=${g(p.a)}\ \text{cm}\), outer radius \(b=${g(p.b)}\ \text{cm}\) and height \(h=${g(p.h)}\ \text{cm}\). The core is not magnetic.</p>`;
    },

    parts: [
      { id: 'a', label: 'a',
        prompt: function () { return R`What is the magnitude of the field inside the core at its inner edge, \(r=a\)?`; },
        unit: R`\text{mT}`, scale: 1e-3,
        answer: function (p) { return this.__p.calc(p).Ba; },
        traps: function (p) { var c = this.__p.calc(p); return [
          { value: MU0 * p.N * p.I / (c.b - c.a), msg: 'That treats it like a solenoid of length b − a. Use a circular Ampèrian loop of radius r inside the core: B(2πr) = μ₀NI.' },
          { value: MU0 * p.I / (2 * PI * c.a), msg: 'The loop links all N turns, so the enclosed current is NI.' },
          { value: c.Bb, msg: 'That is the field at the outer edge. At r = a the loop is shortest and the field strongest.' }
        ]; } },
      { id: 'b', label: 'b',
        prompt: function () { return R`What is the magnitude of the field inside the core at its outer edge, \(r=b\)?`; },
        unit: R`\text{mT}`, scale: 1e-3,
        answer: function (p) { return this.__p.calc(p).Bb; },
        traps: function (p) { var c = this.__p.calc(p); return [
          { value: c.Ba, msg: 'The field in a toroid is not uniform: B = μ₀NI/(2πr) is weaker farther out.' }
        ]; } },
      { id: 'c', label: 'c', type: 'expr', vars: ['mu0', 'N', 'I', 'h', 'a', 'b'],
        prompt: function () { return R`The magnetic flux through one cross-section of the core is \(\Phi=\int\vec B\cdot d\vec A\). Find it in terms of \(\mu_0\), \(N\), \(I\), \(h\), \(a\) and \(b\).`; },
        answer: function () { return 'mu0*N*I*h*ln(b/a)/(2*pi)'; },
        traps: function () { return [
          { expr: 'mu0*N*I*h*(b-a)/(pi*(a+b))', msg: 'That uses the field at the middle radius times the area. The field changes across the section, so integrate: dA = h dr.' },
          { expr: 'mu0*N*I*h*(b-a)/(2*pi*a)', msg: 'That uses the field at the inner edge everywhere. Integrate B(r) h dr from a to b.' },
          { expr: 'mu0*N*I*h*ln(b/a)/(2*pi*a)', msg: 'After integrating, ∫dr/r = ln(b/a); no extra 1/a remains.' }
        ]; } },
      { id: 'd', label: 'd',
        prompt: function () { return R`Use your numbers to find the flux through one cross-section.`; },
        unit: R`\mu\text{Wb}`, scale: 1e-6,
        answer: function (p) { return this.__p.calc(p).Phi; },
        traps: function (p) { var c = this.__p.calc(p); return [
          { value: c.PhiMean, msg: 'The field at the middle radius times the area is only an estimate here, because B ∝ 1/r changes a lot across the section. Integrate.' },
          { value: c.Ba * c.h * (c.b - c.a), msg: 'The field is not uniform across the section. Integrate B(r) h dr.' },
          { value: c.Phi * p.N, msg: 'That is the flux linkage NΦ. The question asks for the flux through one cross-section.' }
        ]; } },
      { id: 'e', label: 'e', type: 'choice',
        prompt: function () { return R`What is the magnetic field in the hole of the toroid (\(r\lt a\)), on its axis or anywhere inside the hole?`; },
        options: function () {
          return [
            { id: 'zero', text: 'Zero: an Ampèrian loop there encloses no current.' },
            { id: 'strong', text: 'Stronger than inside the core, since r is smaller.', why: 'B = μ₀NI/(2πr) holds only for a loop that links the windings. A loop inside the hole encloses no current.' },
            { id: 'same', text: 'The same as at r = a.', why: 'The field inside the core comes from loops that link all N turns. A loop inside the hole links none.' },
            { id: 'axis', text: 'Along the axis of the toroid, like a solenoid’s.', why: 'An ideal toroid keeps its field inside the core. A circular loop inside the hole encloses no current.' }
          ];
        },
        answer: function () { return 'zero'; } }
    ],

    solution: function (p) {
      var c = this.calc(p);
      return R`
<p><b>(a)</b> Take a circular Ampèrian loop of radius \(r\) inside the core. By symmetry \(B\) is the same all around it, and the loop links all \(N\) turns: \(B(2\pi r)=\mu_0NI\), so</p>
\[B(r)=\frac{\mu_0NI}{2\pi r},\qquad B(a)=${tex(c.Ba * 1000)}\ \text{mT}\]
<p><b>(b)</b> \(B(b)=${tex(c.Bb * 1000)}\ \text{mT}\): weaker by \(a/b\).</p>
<p><b>(c)</b> Slice the cross-section into strips of width \(dr\) and height \(h\):</p>
\[\Phi=\int_a^b\frac{\mu_0NI}{2\pi r}\,h\,dr=\frac{\mu_0NIh}{2\pi}\ln\frac ba\]
<p><b>(d)</b> \(\Phi=${tex(c.Phi * 1e6)}\ \mu\text{Wb}\). The middle-radius estimate would give \(${tex(c.PhiMean * 1e6)}\ \mu\text{Wb}\).</p>
<p><b>(e)</b> A loop in the hole encloses no current, and in an ideal toroid \(B\) circles the axis, so <b>\(B=0\)</b> there (and outside the toroid too).</p>`;
    }
  });

  /* #####################################################################
   * UNIT 13: Electromagnetic induction
   * ##################################################################### */

  /* =====================================================================
   * 13.1 A loop pulled away from a long wire   (flux by integration; motional emf; force)
   * ===================================================================== */
  problems.push({
    id: 'u13-loop-wire',
    title: 'A loop pulled away from a long wire',
    topic: 'Magnetic flux of a non-uniform field; Faraday’s law; induced currents and forces',
    difficulty: 4,
    minutes: 15,

    generate: function (rng) {
      return { I: rng.step(20, 100, 5), sI: rng.sign(), a: rng.step(5, 20, 1), b: rng.step(4, 15, 1), d: rng.step(1, 8, 0.5), v: rng.step(1, 10, 0.5), Rm: rng.step(2, 20, 1) };
    },

    calc: function (p) {
      var a = p.a / 100, b = p.b / 100, d = p.d / 100, k = MU0 * p.I / (2 * PI), R = p.Rm / 1000;
      var Phi = k * a * Math.log((d + b) / d), emf = k * a * p.v * (1 / d - 1 / (d + b)), i = emf / R;
      return { a: a, b: b, d: d, k: k, R: R, Phi: Phi, emf: emf, i: i, F: i * a * k * (1 / d - 1 / (d + b)), Bnear: k / d, Bfar: k / (d + b),
               dir: p.sI > 0 ? 'cw' : 'ccw', Bdir: p.sI > 0 ? 'into' : 'out of' };
    },

    statement: function (p) {
      return R`<p>A long straight wire carries a steady current \(I=${g(p.I)}\ \text{A}\) to the ${p.sI > 0 ? 'right' : 'left'}. A rectangular loop lies in the same plane, below the wire. Its sides of length \(a=${g(p.a)}\ \text{cm}\) are parallel to the wire and its other sides have length \(b=${g(p.b)}\ \text{cm}\). The loop has resistance \(R=${g(p.Rm)}\ \text{m}\Omega\).</p>
<p>The loop is pulled straight away from the wire at a constant speed \(v=${g(p.v)}\ \text{m/s}\). At the instant shown, its near side is \(d=${g(p.d)}\ \text{cm}\) from the wire. Ignore the loop’s self-inductance.</p>`;
    },

    parts: [
      { id: 'a', label: 'a', type: 'expr', vars: ['mu0', 'I', 'a', 'b', 'd'],
        prompt: function () { return R`Find the magnetic flux through the loop when its near side is a distance \(d\) from the wire, in terms of \(\mu_0\), \(I\), \(a\), \(b\) and \(d\).`; },
        answer: function () { return 'mu0*I*a*ln((d+b)/d)/(2*pi)'; },
        traps: function () { return [
          { expr: 'mu0*I*a*b/(2*pi*d)', msg: 'That uses the field at the near side over the whole loop. The field falls off as 1/r across the loop, so integrate: dA = a dr.' },
          { expr: 'mu0*I*a*b/(2*pi*(d+b/2))', msg: 'The field at the middle of the loop times the area is only an estimate. Integrate B(r) a dr from d to d + b.' },
          { expr: 'mu0*I*b*ln((d+a)/d)/(2*pi)', msg: 'The strips of equal field run parallel to the wire, so each strip has length a and width dr, and r runs from d to d + b.' },
          { expr: 'mu0*I*a*ln((d+b)/d)/(2*pi*d)', msg: 'After integrating, ∫dr/r = ln((d + b)/d); no extra 1/d remains.' }
        ]; } },
      { id: 'b', label: 'b',
        prompt: function () { return R`Use your numbers to find the flux through the loop at the instant shown.`; },
        unit: R`\mu\text{Wb}`, scale: 1e-6,
        answer: function (p) { return this.__p.calc(p).Phi; },
        traps: function (p) { var c = this.__p.calc(p); return [
          { value: c.Bnear * c.a * c.b, msg: 'The field is not uniform over the loop. Integrate B(r) a dr from d to d + b.' },
          { value: c.k / (c.d + c.b / 2) * c.a * c.b, msg: 'The field at the middle of the loop times the area is only an estimate here. Integrate.' }
        ]; } },
      { id: 'c', label: 'c',
        prompt: function () { return R`What is the emf induced in the loop at this instant?`; },
        unit: R`\mu\text{V}`, scale: 1e-6,
        answer: function (p) { return this.__p.calc(p).emf; },
        traps: function (p) { var c = this.__p.calc(p); return [
          { value: c.Bnear * c.a * p.v, msg: 'That is the motional emf of the near side alone. The far side also moves through a field and pushes the other way; subtract.' },
          { value: c.Bfar * c.a * p.v, msg: 'That is the far side alone. Both long sides cut field lines, in opposite senses around the loop.' },
          { value: (c.Bnear + c.Bfar) * c.a * p.v, msg: 'The two long sides push current in opposite senses around the loop, so their emfs subtract. Or differentiate your flux: dΦ/dt = (dΦ/dd)(dd/dt).' }
        ]; } },
      { id: 'd', label: 'd',
        prompt: function () { return R`What current flows in the loop at this instant?`; },
        unit: R`\text{mA}`, scale: 1e-3,
        answer: function (p) { return this.__p.calc(p).i; },
        traps: function (p) { var c = this.__p.calc(p); return [
          { value: c.Bnear * c.a * p.v / c.R, msg: 'Use the net emf around the loop: both long sides contribute, in opposite senses.' },
          { value: c.emf / p.Rm, msg: 'Convert the resistance to ohms: 1 mΩ = 0.001 Ω.' }
        ]; } },
      { id: 'e', label: 'e', type: 'choice',
        prompt: function () { return R`Which way does the induced current circulate around the loop, as seen in the figure?`; },
        options: function (p) {
          var why = 'Below the wire its field points ' + (p.sI > 0 ? 'into' : 'out of') + ' the page. As the loop moves away, that flux decreases. Lenz’s law: the induced current makes a field that tries to keep the flux from changing.';
          return [
            { id: 'cw', text: 'Clockwise.', why: why },
            { id: 'ccw', text: 'Counterclockwise.', why: why },
            { id: 'none', text: 'There is no induced current, because the wire’s current is steady.', why: 'The current is steady, but the loop moves into weaker field, so the flux through it changes. ' + why }
          ];
        },
        answer: function (p) { return this.__p.calc(p).dir; } },
      { id: 'f', label: 'f',
        prompt: function () { return R`The wire’s field pushes on the induced current. What force must you apply to keep the loop moving at constant speed?`; },
        unit: R`\mu\text{N}`, scale: 1e-6,
        answer: function (p) { return this.__p.calc(p).F; },
        traps: function (p) { var c = this.__p.calc(p); return [
          { value: c.i * c.a * c.Bnear, msg: 'That is the force on the near side only. The far side carries the same current the other way in a weaker field, so its force partly cancels.' },
          { value: c.i * c.a * (c.Bnear + c.Bfar), msg: 'The two long sides carry current in opposite directions, so their forces point opposite ways. Subtract.' },
          { value: c.i * c.b * c.Bnear, msg: 'The forces on the two short sides cancel each other. The net force comes from the two long sides, of length a.' }
        ]; } }
    ],

    solution: function (p) {
      var c = this.calc(p);
      return R`
<p><b>(a)</b> Below the wire the field is \(B=\dfrac{\mu_0I}{2\pi r}\), ${c.Bdir} the page. Cut the loop into strips parallel to the wire, each of length \(a\) and width \(dr\):</p>
\[\Phi=\int_d^{d+b}\frac{\mu_0I}{2\pi r}\,a\,dr=\frac{\mu_0Ia}{2\pi}\ln\frac{d+b}{d}\]
<p><b>(b)</b> \(\Phi=(${tex(c.k)})(${tex(c.a)})\ln\dfrac{${tex(c.d + c.b)}}{${tex(c.d)}}=${tex(c.Phi * 1e6)}\ \mu\text{Wb}\).</p>
<p><b>(c)</b> Only \(d\) changes, with \(\dfrac{dd}{dt}=v\):</p>
\[\varepsilon=\Big|\frac{d\Phi}{dt}\Big|=\frac{\mu_0Ia}{2\pi}\Big(\frac1d-\frac1{d+b}\Big)v=${tex(c.emf * 1e6)}\ \mu\text{V}\]
<p>That is the same as \((B_\text{near}-B_\text{far})av\): each long side is a moving rod with emf \(Bav\), and the two push current in opposite senses.</p>
<p><b>(d)</b> \(i=\varepsilon/R=${tex(c.i * 1000)}\ \text{mA}\).</p>
<p><b>(e)</b> The flux ${c.Bdir} the page is decreasing. The induced current tries to replace it, so inside the loop it makes field ${c.Bdir} the page: the current runs <b>${c.dir === 'cw' ? 'clockwise' : 'counterclockwise'}</b>.</p>
<p><b>(f)</b> The forces on the short sides cancel. The near side is in the stronger field, so the net force on the loop points toward the wire, opposing the motion (Lenz’s law again):</p>
\[F=ia(B_\text{near}-B_\text{far})=${tex(c.F * 1e6)}\ \mu\text{N}\]
<p>You must pull away from the wire with this force. Check: your power \(Fv=${tex(c.F * p.v * 1e6)}\ \mu\text{W}\) equals the heating \(\varepsilon^2/R=${tex(c.emf * c.emf / c.R * 1e6)}\ \mu\text{W}\).</p>`;
    }
  });

  /* =====================================================================
   * 13.2 A sliding bar slowed by magnetic braking   (motional emf; exponential decay; energy)
   * ===================================================================== */
  problems.push({
    id: 'u13-rail',
    title: 'Magnetic braking of a sliding bar',
    topic: 'Motional emf; induced currents and magnetic forces; energy',
    difficulty: 4,
    minutes: 15,

    generate: function (rng) {
      var o;
      for (var k = 0; k < 400; k++) {
        o = { B: rng.step(0.2, 1.5, 0.1), L: rng.step(10, 50, 5), R: rng.step(0.5, 5, 0.5), m: rng.step(20, 200, 10), v0: rng.step(1, 8, 0.5) };
        if (o.R !== 1 && this.calc(o).tau >= 0.3 && this.calc(o).tau <= 8) break;
      }
      o.t1 = Number((this.calc(o).tau * rng.pick([0.4, 0.5, 1, 1.2])).toPrecision(2));
      return o;
    },

    calc: function (p) {
      var m = p.m / 1000, L = p.L / 100, tau = m * p.R / (p.B * p.B * L * L), t1 = p.t1 || 0;
      var KE = 0.5 * m * p.v0 * p.v0;
      return { m: m, L: L, tau: tau, i0: p.B * L * p.v0 / p.R, F0: p.B * p.B * L * L * p.v0 / p.R, v1: p.v0 * Math.exp(-t1 / tau), x: p.v0 * tau,
               KE: KE, Q1: KE * (1 - Math.exp(-2 * t1 / tau)) };
    },

    statement: function (p) {
      return R`<p>A metal bar of mass \(m=${g(p.m)}\ \text{g}\) rests across two long horizontal rails \(L=${g(p.L)}\ \text{cm}\) apart. The rails are joined at the left end by a resistor \(R=${g(p.R)}\ \Omega\); the bar and rails have negligible resistance and there is no friction. A uniform vertical magnetic field \(B=${g(p.B)}\ \text{T}\) fills the region.</p>
<p>At \(t=0\) the bar is given a push to the right, so that it starts with speed \(v_0=${g(p.v0)}\ \text{m/s}\). After that nothing pushes it.</p>`;
    },

    parts: [
      { id: 'a', label: 'a',
        prompt: function () { return R`What is the current in the resistor just after the push?`; },
        unit: R`\text{A}`, scale: 1,
        answer: function (p) { return this.__p.calc(p).i0; },
        traps: function (p) { var c = this.__p.calc(p); return [
          { value: p.B * c.L * p.v0, msg: 'That is the emf, BLv₀, in volts. Divide by the resistance.' },
          { value: p.B * p.L * p.v0 / p.R, msg: 'Convert L to meters.' }
        ]; } },
      { id: 'b', label: 'b',
        prompt: function () { return R`What is the magnitude of the magnetic force on the bar just after the push?`; },
        unit: R`\text{N}`, scale: 1,
        answer: function (p) { return this.__p.calc(p).F0; },
        traps: function (p) { var c = this.__p.calc(p); return [
          { value: p.B * c.L * p.v0, msg: 'That is the emf. The force on the bar is F = iLB, with i from part (a).' },
          { value: c.i0 * p.B, msg: 'The force on a current-carrying rod is F = iLB; include its length L.' }
        ]; } },
      { id: 'c', label: 'c', type: 'expr', vars: ['m', 'R', 'B', 'L'],
        prompt: function () { return R`The bar’s speed decays as \(v=v_0e^{-t/\tau}\). Find the time constant \(\tau\) in terms of \(m\), \(R\), \(B\) and \(L\).`; },
        answer: function () { return 'm*R/(B^2*L^2)'; },
        traps: function () { return [
          { expr: 'B^2*L^2/(m*R)', msg: 'Upside down. From m dv/dt = −B²L²v/R, the constant in e<sup>−t/τ</sup> is τ = mR/(B²L²).' },
          { expr: 'm*R/(B*L)', msg: 'B and L each appear twice: once in the emf BLv and once in the force iLB.' },
          { expr: 'm/(B^2*L^2*R)', msg: 'A larger resistance means a smaller current and a weaker brake, so τ grows with R.' }
        ]; } },
      { id: 'd', label: 'd',
        prompt: function (p) { return R`What is the bar’s speed at \(t=${g(p.t1)}\ \text{s}\)?`; },
        unit: R`\text{m/s}`, scale: 1,
        answer: function (p) { return this.__p.calc(p).v1; },
        traps: function (p) { var c = this.__p.calc(p), lin = p.v0 - c.F0 / c.m * p.t1; return [
          { value: p.v0 * Math.exp(-2 * p.t1 / c.tau), msg: 'The speed decays with τ = mR/(B²L²). It is the kinetic energy, ∝ v², that decays twice as fast.' },
          { value: p.v0 * (1 - Math.exp(-p.t1 / c.tau)), msg: 'The bar is slowing down from v₀, so v = v₀e<sup>−t/τ</sup>, not v₀(1 − e<sup>−t/τ</sup>).' }
        ].concat(lin > 0 ? [{ value: lin, msg: 'The braking force is not constant: it is proportional to the speed, so the bar slows exponentially.' }] : []); } },
      { id: 'e', label: 'e',
        prompt: function () { return R`How far does the bar slide in total before it stops?`; },
        unit: R`\text{m}`, scale: 1,
        answer: function (p) { return this.__p.calc(p).x; },
        traps: function (p) { var c = this.__p.calc(p); return [
          { value: p.v0 * c.tau / 2, msg: 'That assumes a constant deceleration F₀/m. The force fades with the speed, so integrate: x = ∫v₀e<sup>−t/τ</sup> dt = v₀τ.' },
          { value: p.v0 * c.tau * (1 - Math.exp(-p.t1 / c.tau)), msg: 'That is how far it has gone by t = ' + p.t1 + ' s. It keeps sliding after that; integrate to t → ∞.' },
          { value: p.v0 * p.v0 / (2 * c.F0 / c.m), msg: 'That treats the force as constant. It weakens as the bar slows, so integrate v(t).' }
        ]; } },
      { id: 'f', label: 'f',
        prompt: function (p) { return R`How much energy has been turned into heat in the resistor by \(t=${g(p.t1)}\ \text{s}\)?`; },
        unit: R`\text{mJ}`, scale: 1e-3,
        answer: function (p) { return this.__p.calc(p).Q1; },
        traps: function (p) { var c = this.__p.calc(p); return [
          { value: c.KE, msg: 'That is all of the starting kinetic energy, which is the heat after the bar stops. By this time some kinetic energy is left.' },
          { value: 0.5 * c.m * c.v1 * c.v1, msg: 'That is the kinetic energy left at this time. The heat is what has been lost: ½mv₀² − ½mv².' },
          { value: c.KE * (1 - Math.exp(-p.t1 / c.tau)), msg: 'The kinetic energy goes as v², so it decays as e<sup>−2t/τ</sup>.' }
        ]; } }
    ],

    solution: function (p) {
      var c = this.calc(p);
      return R`
<p><b>(a)</b> The moving bar has emf \(\varepsilon=BLv_0=(${g(p.B)})(${tex(c.L)})(${g(p.v0)})=${tex(p.B * c.L * p.v0)}\ \text{V}\), so \(i=\varepsilon/R=${tex(c.i0)}\ \text{A}\).</p>
<p><b>(b)</b> \(F=iLB=\dfrac{B^2L^2v_0}{R}=${tex(c.F0)}\ \text{N}\). By Lenz’s law it opposes the motion.</p>
<p><b>(c)</b> Newton’s second law for the bar:</p>
\[m\frac{dv}{dt}=-\frac{B^2L^2}{R}v\quad\Rightarrow\quad v=v_0e^{-t/\tau},\qquad \tau=\frac{mR}{B^2L^2}=${tex(c.tau)}\ \text{s}\]
<p><b>(d)</b> \(v=${g(p.v0)}\,e^{-${g(p.t1)}/${tex(c.tau)}}=${tex(c.v1)}\ \text{m/s}\).</p>
<p><b>(e)</b> \(x=\displaystyle\int_0^\infty v_0e^{-t/\tau}\,dt=v_0\tau=${tex(c.x)}\ \text{m}\). The bar never quite stops, but it travels only a finite distance.</p>
<p><b>(f)</b> Every joule of kinetic energy the bar loses goes into the resistor:</p>
\[Q=\tfrac12mv_0^2-\tfrac12mv^2=\tfrac12mv_0^2\big(1-e^{-2t/\tau}\big)=${tex(c.Q1 * 1000)}\ \text{mJ}\]
<p>You can check it by integrating \(i^2R=\dfrac{B^2L^2v_0^2}{R}e^{-2t/\tau}\) from 0 to \(t\). The graph below shows \(v(t)\).</p>`;
    },
    solutionFigure: true
  });

  /* =====================================================================
   * 13.3 An AC generator   (flux through a rotating coil; power and torque)
   * ===================================================================== */
  problems.push({
    id: 'u13-generator',
    title: 'A coil turning in a magnetic field',
    topic: 'Faraday’s law for a rotating coil; power and the torque needed to turn it',
    difficulty: 3,
    minutes: 12,

    generate: function (rng) {
      var o;
      for (var k = 0; k < 400; k++) {
        o = { N: rng.step(50, 500, 50), a: rng.step(5, 20, 1), b: rng.step(5, 20, 1), B: rng.step(0.05, 0.5, 0.05), f: rng.step(10, 60, 5), R: rng.step(5, 50, 5) };
        var e0 = this.calc(o).e0; if (e0 >= 10 && e0 <= 300) break;
      }
      return o;
    },

    calc: function (p) {
      var A = p.a * p.b / 1e4, w = 2 * PI * p.f, e0 = p.N * p.B * A * w, I0 = e0 / p.R;
      return { A: A, w: w, e0: e0, I0: I0, P: e0 * e0 / (2 * p.R), tmax: p.N * I0 * A * p.B, th: 1 / (12 * p.f), T: 1 / p.f };
    },

    statement: function (p) {
      return R`<p>A rectangular coil of \(N=${g(p.N)}\) turns, \(a=${g(p.a)}\ \text{cm}\) by \(b=${g(p.b)}\ \text{cm}\), turns at a steady \(${g(p.f)}\) revolutions per second about an axis perpendicular to a uniform field \(B=${g(p.B)}\ \text{T}\). Through slip rings it drives a load; the total resistance of the coil and load is \(R=${g(p.R)}\ \Omega\). At \(t=0\) the plane of the coil is perpendicular to the field. Ignore the coil’s self-inductance.</p>`;
    },

    parts: [
      { id: 'a', label: 'a', type: 'expr', vars: ['N', 'B', 'a', 'b', 'omega', 't'],
        prompt: function () { return R`The coil turns with angular speed \(\omega\). Find the emf \(\varepsilon(t)\) in terms of \(N\), \(B\), \(a\), \(b\), \(\omega\) and \(t\). (Take it positive just after \(t=0\).)`; },
        answer: function () { return 'N*B*a*b*omega*sin(omega*t)'; },
        traps: function () { return [
          { expr: 'N*B*a*b*omega*cos(omega*t)', msg: 'At t = 0 the coil faces the field, so the flux NBab cos ωt is at its maximum and changing least: the emf starts at zero. Differentiate cos ωt.' },
          { expr: 'N*B*a*b*cos(omega*t)', msg: 'That is the flux linkage, NΦ. The emf is minus its rate of change.' },
          { expr: 'B*a*b*omega*sin(omega*t)', msg: 'Each of the N turns has this emf, and they add in series.' },
          { expr: 'N*B*a*b*sin(omega*t)', msg: 'Differentiating cos ωt brings out a factor ω.' }
        ]; } },
      { id: 'b', label: 'b',
        prompt: function () { return R`What is the peak emf?`; },
        unit: R`\text{V}`, scale: 1,
        answer: function (p) { return this.__p.calc(p).e0; },
        traps: function (p) { var c = this.__p.calc(p); return [
          { value: p.N * p.B * c.A * p.f, msg: 'Use the angular speed: ω = 2πf, in rad/s.' },
          { value: p.B * c.A * c.w, msg: 'Multiply by the number of turns.' },
          { value: c.e0 / Math.SQRT2, msg: 'That is the rms value. The peak emf is NBAω.' },
          { value: p.N * p.B * p.a * p.b * c.w, msg: 'Convert the area to square meters.' }
        ]; } },
      { id: 'c', label: 'c',
        prompt: function () { return R`What is the average power delivered to the circuit?`; },
        unit: R`\text{W}`, scale: 1,
        answer: function (p) { return this.__p.calc(p).P; },
        traps: function (p) { var c = this.__p.calc(p); return [
          { value: c.e0 * c.e0 / p.R, msg: 'That is the peak power. The power goes as sin²ωt, which averages to ½ over a cycle.' },
          { value: c.e0 * c.e0 / (4 * p.R), msg: 'The average of sin²ωt is ½, so P̄ = ε₀²/(2R).' },
          { value: 0, msg: 'The emf averages to zero, but the power ε²/R is never negative.' }
        ]; } },
      { id: 'd', label: 'd',
        prompt: function () { return R`The field exerts a torque on the current-carrying coil that opposes its rotation. What is the maximum torque that must be applied to keep the coil turning steadily?`; },
        unit: R`\text{N}\cdot\text{m}`, scale: 1,
        answer: function (p) { return this.__p.calc(p).tmax; },
        traps: function (p) { var c = this.__p.calc(p); return [
          { value: c.tmax / 2, msg: 'That is the average torque. The torque NiAB sin ωt peaks at NI₀AB.' },
          { value: c.I0 * c.A * p.B, msg: 'The coil’s magnetic moment is NIA: include the number of turns.' },
          { value: c.P / c.w, msg: 'P̄/ω gives the average torque. The maximum is twice that, NI₀AB.' }
        ]; } },
      { id: 'e', label: 'e',
        prompt: function () { return R`How long after \(t=0\) does the emf first reach half its peak value?`; },
        unit: R`\text{ms}`, scale: 1e-3,
        answer: function (p) { return this.__p.calc(p).th; },
        traps: function (p) { var c = this.__p.calc(p); return [
          { value: 1 / (6 * p.f), msg: 'That solves cos ωt = ½. The emf here goes as sin ωt, which reaches ½ at ωt = π/6.' },
          { value: 1 / (8 * p.f), msg: 'The emf is not linear in time, so half the peak is not halfway to the peak. Solve sin ωt = ½.' },
          { value: PI / 6 / p.f, msg: 'Convert with ω = 2πf: t = (π/6)/ω.' }
        ]; } },
      { id: 'f', label: 'f', type: 'choice',
        prompt: function () { return R`At the instant the emf is largest, how is the coil oriented?`; },
        options: function () {
          var why = 'The emf is the rate of change of flux, not the flux. The flux changes fastest as it passes through zero.';
          return [
            { id: 'par', text: 'Its plane is parallel to the field, so no field lines pass through it.' },
            { id: 'perp', text: 'Its plane is perpendicular to the field, so the flux through it is largest.', why: why },
            { id: '45', text: 'Its plane is at 45° to the field, halfway between.', why: why },
            { id: 'any', text: 'The emf is the same at every angle, because the coil turns steadily.', why: 'A steady rotation makes a steady ω, but the flux NBA cos ωt changes at a rate that varies with the angle.' }
          ];
        },
        answer: function () { return 'par'; } }
    ],

    solution: function (p) {
      var c = this.calc(p);
      return R`
<p><b>(a)</b> The flux through one turn is \(\Phi=Bab\cos\omega t\), largest at \(t=0\) when the coil faces the field. With \(N\) turns in series,</p>
\[\varepsilon=-N\frac{d\Phi}{dt}=NBab\,\omega\sin\omega t\]
<p><b>(b)</b> \(\omega=2\pi(${g(p.f)})=${tex(c.w)}\ \text{rad/s}\) and \(A=${tex(c.A)}\ \text{m}^2\), so \(\varepsilon_0=NBA\omega=${tex(c.e0)}\ \text{V}\).</p>
<p><b>(c)</b> \(P=\dfrac{\varepsilon^2}{R}=\dfrac{\varepsilon_0^2}{R}\sin^2\omega t\), and \(\sin^2\) averages to \(\tfrac12\): \(\bar P=\dfrac{\varepsilon_0^2}{2R}=${tex(c.P)}\ \text{W}\).</p>
<p><b>(d)</b> The current is \(i=I_0\sin\omega t\) with \(I_0=\varepsilon_0/R=${tex(c.I0)}\ \text{A}\). The torque on the coil is \(\tau=NiAB\sin\omega t=NI_0AB\sin^2\omega t\), so</p>
\[\tau_\text{max}=NI_0AB=${tex(c.tmax)}\ \text{N}\cdot\text{m}\]
<p>Check: the average torque, \(\tfrac12\tau_\text{max}\), times \(\omega\) is \(${tex(c.tmax / 2 * c.w)}\ \text{W}\), the average power.</p>
<p><b>(e)</b> \(\sin\omega t=\tfrac12\Rightarrow\omega t=\dfrac{\pi}{6}\), so \(t=\dfrac{\pi}{6\omega}=\dfrac{1}{12f}=${tex(c.th * 1000)}\ \text{ms}\).</p>
<p><b>(f)</b> The emf is largest when \(\sin\omega t=\pm1\): the plane of the coil is <b>parallel to the field</b> and the flux is zero, but changing fastest.</p>`;
    }
  });

  /* =====================================================================
   * 13.4 The induced electric field of a solenoid   (Faraday’s law in integral form; mutual inductance)
   * ===================================================================== */
  problems.push({
    id: 'u13-solenoid',
    title: 'The electric field around a changing solenoid',
    topic: 'Induced electric fields; mutual inductance',
    difficulty: 4,
    minutes: 15,

    generate: function (rng) {
      var R = rng.step(1, 4, 0.5);
      return { R: R, n: rng.step(500, 3000, 100), beta: rng.step(20, 500, 10), N2: rng.step(10, 200, 10), rc: +(R + rng.step(1, 4, 0.5)).toFixed(2),
               r1: +(R * rng.pick([0.3, 0.5, 0.6, 0.8])).toFixed(2), r3: +(R * rng.pick([1.5, 2, 2.5, 3])).toFixed(2), sd: rng.sign() };
    },

    calc: function (p) {
      var R = p.R / 100, r1 = p.r1 / 100, r3 = p.r3 / 100, rc = p.rc / 100, dB = MU0 * p.n * p.beta;
      return { R: R, r1: r1, r3: r3, rc: rc, dB: dB, E1: dB * r1 / 2, E3: dB * R * R / (2 * r3), emf2: p.N2 * dB * PI * R * R, M: MU0 * p.n * p.N2 * PI * R * R,
               dir: p.sd > 0 ? 'cw' : 'ccw', E: function (r) { return r < R ? dB * r / 2 : dB * R * R / (2 * r); } };
    },

    statement: function (p) {
      return R`<p>A long solenoid of radius \(R=${g(p.R)}\ \text{cm}\) has \(n=${g(p.n)}\) turns per meter. Seen from above, its current runs ${p.sd > 0 ? 'counterclockwise' : 'clockwise'} and is increasing at a steady rate \(\dfrac{dI}{dt}=\beta=${g(p.beta)}\ \text{A/s}\). A coil of \(N_2=${g(p.N2)}\) turns and radius \(${g(p.rc)}\ \text{cm}\) is wrapped loosely around the middle of the solenoid. Distances are measured from the solenoid’s axis.</p>`;
    },

    parts: [
      { id: 'a', label: 'a', type: 'expr', vars: ['mu0', 'n', 'beta', 'r'],
        prompt: function () { return R`Find the magnitude of the induced electric field inside the solenoid, a distance \(r\lt R\) from its axis, in terms of \(\mu_0\), \(n\), \(\beta\) and \(r\).`; },
        answer: function () { return 'mu0*n*beta*r/2'; },
        traps: function () { return [
          { expr: 'mu0*n*beta*r', msg: 'Faraday’s law: E(2πr) = πr² dB/dt. The 2π and π leave a factor ½.' },
          { expr: 'mu0*n*beta*pi*r^2', msg: 'That is the emf around a circle of radius r. The field is that emf spread over the circle’s length, 2πr.' },
          { expr: 'mu0*n*beta/(2*pi*r)', msg: 'The enclosed flux grows as r², so the field grows with r inside: E(2πr) = πr² μ₀nβ.' }
        ]; } },
      { id: 'b', label: 'b',
        prompt: function (p) { return R`What is the magnitude of the induced electric field at \(r=${g(p.r1)}\ \text{cm}\)?`; },
        unit: R`\text{mV/m}`, scale: 1e-3,
        answer: function (p) { return this.__p.calc(p).E1; },
        traps: function (p) { var c = this.__p.calc(p); return [
          { value: c.dB * c.r1, msg: 'E(2πr) = πr² dB/dt leaves a factor ½.' },
          { value: c.dB * PI * c.r1 * c.r1, msg: 'That is the emf around the circle, in volts. Divide by its length, 2πr.' },
          { value: c.dB * c.R / 2, msg: 'That is the field at the solenoid’s edge. Inside, only the flux within radius r counts.' }
        ]; } },
      { id: 'c', label: 'c',
        prompt: function (p) { return R`What is the magnitude of the induced electric field at \(r=${g(p.r3)}\ \text{cm}\), outside the solenoid?`; },
        unit: R`\text{mV/m}`, scale: 1e-3,
        answer: function (p) { return this.__p.calc(p).E3; },
        traps: function (p) { var c = this.__p.calc(p); return [
          { value: 0, msg: 'B is zero out here, but E is not: a circle of this radius still encloses the solenoid’s changing flux.' },
          { value: c.dB * c.r3 / 2, msg: 'The inside formula does not apply here. Outside, all the flux is within radius R: E(2πr) = πR² dB/dt.' },
          { value: c.dB * c.R * c.R / c.r3, msg: 'E(2πr) = πR² dB/dt leaves a factor ½.' }
        ]; } },
      { id: 'd', label: 'd',
        prompt: function () { return R`What emf is induced in the outer coil?`; },
        unit: R`\text{mV}`, scale: 1e-3,
        answer: function (p) { return this.__p.calc(p).emf2; },
        traps: function (p) { var c = this.__p.calc(p); return [
          { value: p.N2 * c.dB * PI * c.rc * c.rc, msg: 'The field is (nearly) zero outside the solenoid, so only its own area, πR², carries flux.' },
          { value: c.dB * PI * c.R * c.R, msg: 'That is the emf of one turn. The N₂ turns add in series.' },
          { value: p.N2 * c.E3 * 2 * PI * c.rc, msg: 'Close: use the field at the coil’s own radius, not at r = ' + p.r3 + ' cm. Or more simply, N₂πR² dB/dt.' }
        ]; } },
      { id: 'e', label: 'e',
        prompt: function () { return R`What is the mutual inductance of the solenoid and the outer coil?`; },
        unit: R`\mu\text{H}`, scale: 1e-6,
        answer: function (p) { return this.__p.calc(p).M; },
        traps: function (p) { var c = this.__p.calc(p); return [
          { value: MU0 * p.n * p.N2 * PI * c.rc * c.rc, msg: 'Use the area that carries flux, πR², not the outer coil’s area.' },
          { value: MU0 * p.n * PI * c.R * c.R, msg: 'M = N₂Φ/I: include the outer coil’s number of turns.' },
          { value: c.emf2, msg: 'That is the emf. M is the emf per unit rate of change of current: M = ε₂/(dI/dt).' }
        ]; } },
      { id: 'f', label: 'f', type: 'choice',
        prompt: function () { return R`Seen from above, which way does the induced emf drive current around the outer coil?`; },
        options: function (p) {
          var why = 'The solenoid’s field points ' + (p.sd > 0 ? 'up' : 'down') + ' (right-hand rule) and is growing. Lenz’s law: the induced current makes a field that opposes the increase.';
          return [
            { id: 'cw', text: 'Clockwise.', why: why },
            { id: 'ccw', text: 'Counterclockwise.', why: why },
            { id: 'none', text: 'No current: the outer coil is where B is zero.', why: 'The field at the coil’s wire is zero, but the flux through the coil is not, and it is changing. ' + why }
          ];
        },
        answer: function (p) { return this.__p.calc(p).dir; } }
    ],

    solution: function (p) {
      var c = this.calc(p);
      return R`
<p>Inside the solenoid \(B=\mu_0nI\), so \(\dfrac{dB}{dt}=\mu_0n\beta=${tex(c.dB)}\ \text{T/s}\). By symmetry the induced \(\vec E\) circles the axis, with the same size all the way around a circle of radius \(r\). Faraday’s law around that circle:</p>
\[\oint\vec E\cdot d\vec\ell=E(2\pi r)=\frac{d\Phi_\text{enc}}{dt}\]
<p><b>(a)</b> Inside, \(\Phi_\text{enc}=\pi r^2B\): \(E(2\pi r)=\pi r^2\mu_0n\beta\), so \(E=\dfrac{\mu_0n\beta r}{2}\).</p>
<p><b>(b)</b> \(E=\tfrac12(${tex(c.dB)})(${tex(c.r1)})=${tex(c.E1 * 1000)}\ \text{mV/m}\).</p>
<p><b>(c)</b> Outside, all the flux is inside radius \(R\): \(E(2\pi r)=\pi R^2\mu_0n\beta\), so</p>
\[E=\frac{\mu_0n\beta R^2}{2r}=${tex(c.E3 * 1000)}\ \text{mV/m}\]
<p>There is an electric field where there is no magnetic field. The graph below shows \(E(r)\).</p>
<p><b>(d)</b> Each turn of the outer coil encloses flux \(\pi R^2B\): \(\varepsilon_2=N_2\pi R^2\mu_0n\beta=${tex(c.emf2 * 1000)}\ \text{mV}\). (Equivalently, \(N_2E(2\pi r_c)\) with \(E\) at the coil’s radius.)</p>
<p><b>(e)</b> \(M=\dfrac{N_2\Phi}{I}=\mu_0nN_2\pi R^2=${tex(c.M * 1e6)}\ \mu\text{H}\), so that \(\varepsilon_2=M\beta\).</p>
<p><b>(f)</b> The solenoid’s field points ${p.sd > 0 ? 'up' : 'down'} and is increasing, so the induced current makes field pointing ${p.sd > 0 ? 'down' : 'up'} inside the coil: it runs <b>${c.dir === 'cw' ? 'clockwise' : 'counterclockwise'}</b> seen from above, opposite to the solenoid’s current.</p>`;
    },
    solutionFigure: true
  });

  /* =====================================================================
   * 13.5 An inductor in parallel with a resistor   (LR circuit: switch closed, then opened)
   * ===================================================================== */
  problems.push({
    id: 'u13-lr',
    title: 'An inductor in parallel with a resistor',
    topic: 'LR circuits: instants, steady state, growth and decay',
    difficulty: 4,
    minutes: 15,

    generate: function (rng) {
      var R1 = rng.step(2, 40, 1), R2 = rng.step(2, 40, 1);
      while (Math.abs(R2 / R1 - 1) < 0.25) R2 = rng.step(2, 40, 1);
      return { V0: rng.step(6, 24, 1), R1: R1, R2: R2, LmH: rng.pick([10, 22, 47, 100, 150, 220, 330, 470]), g: rng.pick([0.5, 0.25, 0.2, 0.1]) };
    },

    calc: function (p) {
      var L = p.LmH / 1000, iL = p.V0 / p.R1;
      return { L: L, i0: p.V0 / (p.R1 + p.R2), iL: iL, tauCl: L * (p.R1 + p.R2) / (p.R1 * p.R2), U: 0.5 * L * iL * iL, V2: iL * p.R2, tauOp: L / p.R2,
               tg: L / p.R2 * Math.log(1 / p.g) };
    },

    statement: function (p) {
      return R`<p>In the circuit shown, a \(${g(p.V0)}\ \text{V}\) battery, a switch and \(R_1=${g(p.R1)}\ \Omega\) are in series with a parallel pair: \(R_2=${g(p.R2)}\ \Omega\) and an ideal inductor \(L=${g(p.LmH)}\ \text{mH}\). The battery has no internal resistance. The switch has been open for a long time.</p>`;
    },

    parts: [
      { id: 'a', label: 'a',
        prompt: function () { return R`What is the current through the battery just after the switch is closed?`; },
        unit: R`\text{A}`, scale: 1,
        answer: function (p) { return this.__p.calc(p).i0; },
        traps: function (p) { var c = this.__p.calc(p); return [
          { value: c.iL, msg: 'That is the current long after closing. An inductor’s current cannot jump, so just after closing it is still zero: the current must go through R₂.' },
          { value: 0, msg: 'The inductor blocks current at first, but R₂ gives the current another path.' },
          { value: p.V0 / p.R2, msg: 'R₁ is in series with the battery, so it carries this current too.' }
        ]; } },
      { id: 'b', label: 'b',
        prompt: function () { return R`What is the current through the inductor long after the switch is closed?`; },
        unit: R`\text{A}`, scale: 1,
        answer: function (p) { return this.__p.calc(p).iL; },
        traps: function (p) { var c = this.__p.calc(p); return [
          { value: c.i0, msg: 'Once the current is steady, an ideal inductor has no voltage across it: it acts like a wire and shorts out R₂.' },
          { value: p.V0 / p.R2, msg: 'In steady state the inductor shorts R₂, so R₂ carries no current. The battery sees only R₁.' },
          { value: 0, msg: 'An inductor opposes changes in current, not steady current. Long after closing, it acts like a wire.' }
        ]; } },
      { id: 'c', label: 'c', type: 'expr', vars: ['L', 'R1', 'R2'],
        prompt: function () { return R`While the switch is closed, the inductor’s current approaches its final value with a time constant \(\tau\). Find \(\tau\) in terms of \(L\), \(R_1\) and \(R_2\).`; },
        answer: function () { return 'L*(R1+R2)/(R1*R2)'; },
        traps: function () { return [
          { expr: 'L/(R1+R2)', msg: 'As seen by the inductor, R₁ (through the battery) and R₂ both connect across it: they are in parallel, not series.' },
          { expr: 'L/R1', msg: 'R₂ also connects across the inductor. Write the junction rule at the top of L: (V₀ − V)/R₁ = V/R₂ + i<sub>L</sub>, with V = L di<sub>L</sub>/dt.' },
          { expr: 'L/R2', msg: 'That is the time constant after the switch is opened. While it is closed, R₁ also connects across L (through the battery).' },
          { expr: 'L*R1*R2/(R1+R2)', msg: 'For an inductor τ = L/R, with R the resistance it sees: here R₁R₂/(R₁ + R₂).' }
        ]; } },
      { id: 'd', label: 'd',
        prompt: function () { return R`Long after the switch is closed, how much energy is stored in the inductor?`; },
        unit: R`\text{mJ}`, scale: 1e-3,
        answer: function (p) { return this.__p.calc(p).U; },
        traps: function (p) { var c = this.__p.calc(p); return [
          { value: 0.5 * c.L * c.i0 * c.i0, msg: 'Use the inductor’s steady current from (b).' },
          { value: c.L * c.iL * c.iL, msg: 'U = ½Li².' },
          { value: 0.5 * c.L * c.iL, msg: 'Square the current: U = ½Li².' }
        ]; } },
      { id: 'e', label: 'e',
        prompt: function () { return R`After a long time the switch is opened. What is the magnitude of the voltage across \(R_2\) just after it opens?`; },
        unit: R`\text{V}`, scale: 1,
        answer: function (p) { return this.__p.calc(p).V2; },
        traps: function (p) { var c = this.__p.calc(p); return [
          { value: p.V0, msg: 'The battery is disconnected. The inductor keeps its current, ' + Number(c.iL.toPrecision(3)) + ' A, flowing, and the only path is through R₂: V = i<sub>L</sub>R₂.' },
          { value: 0, msg: 'Before opening, R₂ had no voltage. But the inductor’s current cannot stop at once, and now it must go through R₂.' },
          { value: p.V0 * p.R2 / (p.R1 + p.R2), msg: 'The inductor’s current just after opening equals its steady current, V₀/R₁, and all of it goes through R₂.' }
        ]; } },
      { id: 'f', label: 'f',
        prompt: function (p) { return R`How long after the switch is opened does the inductor’s current fall to \(${g(Math.round(p.g * 100))}\%\) of its value just before opening?`; },
        unit: R`\text{ms}`, scale: 1e-3,
        answer: function (p) { return this.__p.calc(p).tg; },
        traps: function (p) { var c = this.__p.calc(p); return [
          { value: c.tauCl * Math.log(1 / p.g), msg: 'With the switch open, no current flows through R₁. The inductor discharges through R₂ alone: τ = L/R₂.' },
          { value: c.L / (p.R1 + p.R2) * Math.log(1 / p.g), msg: 'With the switch open, R₁ is cut off. The current circulates through L and R₂ only.' },
          { value: c.tauOp * (1 - p.g), msg: 'The current decays exponentially: i = i<sub>0</sub>e<sup>−t/τ</sup>. Solve e<sup>−t/τ</sup> = fraction.' },
          { value: c.tauOp, msg: 'One time constant brings it to 1/e (37%). Solve e<sup>−t/τ</sup> = ' + p.g + '.' }
        ]; } }
    ],

    solution: function (p) {
      var c = this.calc(p);
      return R`
<p><b>(a)</b> Before closing, the inductor carries no current, and its current cannot jump. Just after closing it acts like a break in the wire, so \(R_1\) and \(R_2\) are in series: \(i=\dfrac{V_0}{R_1+R_2}=${tex(c.i0)}\ \text{A}\).</p>
<p><b>(b)</b> Long after, the current is steady, so \(L\,di/dt=0\): the inductor acts like a wire and shorts out \(R_2\). Then \(i_L=V_0/R_1=${tex(c.iL)}\ \text{A}\).</p>
<p><b>(c)</b> Let \(V\) be the voltage across the parallel pair. The junction rule gives \(\dfrac{V_0-V}{R_1}=\dfrac{V}{R_2}+i_L\) with \(V=L\dfrac{di_L}{dt}\), so</p>
\[L\frac{di_L}{dt}\Big(\frac1{R_1}+\frac1{R_2}\Big)=\frac{V_0}{R_1}-i_L\ \Rightarrow\ \tau=\frac{L}{R_1R_2/(R_1+R_2)}=${tex(c.tauCl * 1000)}\ \text{ms}\]
<p>The inductor sees \(R_1\) and \(R_2\) in parallel.</p>
<p><b>(d)</b> \(U=\tfrac12Li_L^2=\tfrac12(${tex(c.L)})(${tex(c.iL)})^2=${tex(c.U * 1000)}\ \text{mJ}\).</p>
<p><b>(e)</b> Opening the switch cuts off the battery and \(R_1\). The inductor’s current, \(${tex(c.iL)}\ \text{A}\), continues, and its only path is around the loop through \(R_2\):</p>
\[V_{R_2}=i_LR_2=\frac{V_0R_2}{R_1}=${tex(c.V2)}\ \text{V}\]
<p>The current through \(R_2\) now flows upward, opposite to its direction while the switch was closed.${c.V2 > p.V0 ? ' The voltage is larger than the battery’s: an inductor can briefly drive a bigger voltage than the source that charged it.' : ''}</p>
<p><b>(f)</b> In the loop of \(L\) and \(R_2\), \(i=i_Le^{-t/\tau'}\) with \(\tau'=L/R_2=${tex(c.tauOp * 1000)}\ \text{ms}\). Setting \(e^{-t/\tau'}=${g(p.g)}\):</p>
\[t=\frac{L}{R_2}\ln\frac1{${g(p.g)}}=${tex(c.tg * 1000)}\ \text{ms}\]
<p>The graph below shows the inductor’s current through both stages.</p>`;
    },
    solutionFigure: true
  });

  /* =====================================================================
   * 13.6 An LC circuit   (oscillation; energy sharing)
   * ===================================================================== */
  problems.push({
    id: 'u13-lc',
    title: 'Energy sloshing in an LC circuit',
    topic: 'LC oscillations: frequency, maximum current, energy',
    difficulty: 3,
    minutes: 12,

    generate: function (rng) {
      return { CuF: rng.pick([1, 2.2, 4.7, 10, 22, 47]), LmH: rng.step(5, 200, 5), V0: rng.step(5, 50, 1) };
    },

    calc: function (p) {
      var C = p.CuF * 1e-6, L = p.LmH / 1000, w = 1 / Math.sqrt(L * C), f = w / (2 * PI), T = 1 / f, Q0 = C * p.V0;
      return { C: C, L: L, w: w, f: f, T: T, Q0: Q0, Imax: p.V0 * Math.sqrt(C / L), qe: Q0 / Math.SQRT2, te: T / 8, U0: 0.5 * C * p.V0 * p.V0 };
    },

    statement: function (p) {
      return R`<p>A \(${g(p.CuF)}\ \mu\text{F}\) capacitor is charged to \(V_0=${g(p.V0)}\ \text{V}\) and disconnected from its battery. At \(t=0\) a switch connects it across an ideal \(${g(p.LmH)}\ \text{mH}\) inductor. The circuit has no resistance.</p>`;
    },

    parts: [
      { id: 'a', label: 'a',
        prompt: function () { return R`At what frequency does the charge on the capacitor oscillate?`; },
        unit: R`\text{Hz}`, scale: 1,
        answer: function (p) { return this.__p.calc(p).f; },
        traps: function (p) { var c = this.__p.calc(p); return [
          { value: c.w, msg: 'That is the angular frequency ω = 1/√(LC), in rad/s. The frequency is f = ω/2π.' },
          { value: c.T, msg: 'That is the period, 2π√(LC). The frequency is its reciprocal.' },
          { value: 1 / (2 * PI * Math.sqrt(p.LmH * p.CuF)), msg: 'Convert to SI first: henries and farads.' }
        ]; } },
      { id: 'b', label: 'b', type: 'expr', vars: ['V0', 'L', 'C'],
        prompt: function () { return R`Find the maximum current in the circuit in terms of \(V_0\), \(L\) and \(C\).`; },
        answer: function () { return 'V0*sqrt(C/L)'; },
        traps: function () { return [
          { expr: 'V0*sqrt(L/C)', msg: 'Upside down. ½CV₀² = ½LI²<sub>max</sub> gives I<sub>max</sub> = V₀√(C/L).' },
          { expr: 'V0*sqrt(2*C/L)', msg: 'Both energies carry a ½: ½CV₀² = ½LI²<sub>max</sub>.' },
          { expr: 'V0/sqrt(L*C)', msg: 'That is V₀ω, which has units of volts per second. The current peaks at Q₀ω = CV₀/√(LC).' }
        ]; } },
      { id: 'c', label: 'c',
        prompt: function () { return R`Use your numbers to find the maximum current.`; },
        unit: R`\text{mA}`, scale: 1e-3,
        answer: function (p) { return this.__p.calc(p).Imax; },
        traps: function (p) { var c = this.__p.calc(p); return [
          { value: p.V0 * Math.sqrt(c.L / c.C), msg: 'Upside down: ½CV₀² = ½LI²<sub>max</sub> gives I<sub>max</sub> = V₀√(C/L).' },
          { value: p.V0 * Math.sqrt(2 * c.C / c.L), msg: 'Both energies carry a ½.' },
          { value: c.Q0 * c.f, msg: 'The charge is Q₀cos ωt, so the current peaks at Q₀ω, with ω = 2πf.' }
        ]; } },
      { id: 'd', label: 'd',
        prompt: function () { return R`What is the charge on the capacitor at the moment the energy is shared equally between the capacitor and the inductor?`; },
        unit: R`\mu\text{C}`, scale: 1e-6,
        answer: function (p) { return this.__p.calc(p).qe; },
        traps: function (p) { var c = this.__p.calc(p); return [
          { value: c.Q0 / 2, msg: 'The capacitor’s energy goes as q², not q. Half the energy needs q²/2C = ½·Q₀²/2C, so q = Q₀/√2.' },
          { value: c.Q0, msg: 'At t = 0 all the energy is in the capacitor. Find q when q²/2C is half of Q₀²/2C.' },
          { value: c.Q0 * Math.sqrt(3) / 2, msg: 'Set the capacitor’s energy, q²/2C, equal to half the total, Q₀²/4C.' }
        ]; } },
      { id: 'e', label: 'e',
        prompt: function () { return R`When does that first happen, after the switch is closed?`; },
        unit: R`\text{ms}`, scale: 1e-3,
        answer: function (p) { return this.__p.calc(p).te; },
        traps: function (p) { var c = this.__p.calc(p); return [
          { value: c.T / 4, msg: 'At a quarter period the charge is zero and all the energy is in the inductor. Equal sharing comes earlier: cos ωt = 1/√2.' },
          { value: c.T / 6, msg: 'That solves cos ωt = ½ (half the charge). Half the energy needs cos ωt = 1/√2, so ωt = π/4.' },
          { value: 1 / (8 * c.w), msg: 'ωt = π/4, so t = π/(4ω), with ω = 1/√(LC).' }
        ]; } },
      { id: 'f', label: 'f', type: 'choice',
        prompt: function () { return R`A quarter of a period after the switch is closed, where is the energy?`; },
        options: function () {
          return [
            { id: 'L', text: 'All in the inductor’s magnetic field; the capacitor is uncharged and the current is largest.' },
            { id: 'C', text: 'All back in the capacitor, with the opposite polarity.', why: 'That happens after half a period. At a quarter period the capacitor has just finished discharging.' },
            { id: 'half', text: 'Half in each.', why: 'That happens at an eighth of a period, part (e).' },
            { id: 'gone', text: 'None remains; with no resistance the energy has been radiated away.', why: 'An ideal LC circuit keeps its energy; it moves back and forth between C and L.' }
          ];
        },
        answer: function () { return 'L'; } }
    ],

    solution: function (p) {
      var c = this.calc(p);
      return R`
<p>The loop rule gives \(\dfrac qC+L\dfrac{d^2q}{dt^2}=0\), so \(q=Q_0\cos\omega t\) with \(\omega=\dfrac1{\sqrt{LC}}\) and \(Q_0=CV_0=${tex(c.Q0 * 1e6)}\ \mu\text{C}\).</p>
<p><b>(a)</b> \(\omega=\dfrac1{\sqrt{(${tex(c.L)})(${tex(c.C)})}}=${tex(c.w)}\ \text{rad/s}\), so \(f=\dfrac{\omega}{2\pi}=${tex(c.f)}\ \text{Hz}\).</p>
<p><b>(b)</b> When the capacitor is empty, all the energy is in the inductor: \(\tfrac12CV_0^2=\tfrac12LI_\text{max}^2\), so \(I_\text{max}=V_0\sqrt{C/L}\). (The same as \(Q_0\omega\).)</p>
<p><b>(c)</b> \(I_\text{max}=${g(p.V0)}\sqrt{\dfrac{${tex(c.C)}}{${tex(c.L)}}}=${tex(c.Imax * 1000)}\ \text{mA}\).</p>
<p><b>(d)</b> \(\dfrac{q^2}{2C}=\dfrac12\cdot\dfrac{Q_0^2}{2C}\Rightarrow q=\dfrac{Q_0}{\sqrt2}=${tex(c.qe * 1e6)}\ \mu\text{C}\).</p>
<p><b>(e)</b> \(\cos\omega t=\dfrac1{\sqrt2}\Rightarrow\omega t=\dfrac\pi4\), so \(t=\dfrac{\pi}{4\omega}=\dfrac T8=${tex(c.te * 1000)}\ \text{ms}\).</p>
<p><b>(f)</b> At \(t=T/4\), \(q=Q_0\cos\frac\pi2=0\): <b>all the energy is in the inductor</b>, and the current is at its maximum. The graph below shows both energies.</p>`;
    },
    solutionFigure: true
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
    /** The problems in one problem set: an explicit list (in that order), or every problem whose id starts with the unit prefix. */
    forAssignment: function (cfg) {
      cfg = cfg || {};
      if (cfg.problems) return cfg.problems.map(function (id) { return problems.filter(function (p) { return p.id === id; })[0]; }).filter(Boolean);
      return problems.filter(function (p) { return !cfg.unit || p.id.indexOf(cfg.unit + '-') === 0; });
    },
    byId: function (id) { for (var i = 0; i < problems.length; i++) if (problems[i].id === id) return problems[i]; return null; },
    instantiate: instantiate
  };
});
