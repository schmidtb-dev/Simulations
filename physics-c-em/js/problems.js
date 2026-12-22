/* problems.js — Unit 8: Electric Charges, Fields, and Gauss's Law; Unit 9: Electric Potential Energy, Electric Potential, and Conservation of Energy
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
