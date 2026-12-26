/* The ASTMUN F-16, built from code. 1 unit = 1 metre, nose points to +x, up is +y.
   Returns one merged body (position, normal, tint) and the canopy glass. */
(function (root) {
  root.buildJet = function (T) {
    var P = [], N = [], C = [], I = [];                       // body
    var SKIN = [0, 0, 0, 0];                                  // alpha 0 = use the painted skin
    function push(geo, tint) {
      if (!geo.attributes.normal) geo.computeVertexNormals();
      var p = geo.attributes.position, n = geo.attributes.normal, base = P.length / 3, i, ix = geo.index;
      for (i = 0; i < p.count; i++) {
        P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(n.getX(i), n.getY(i), n.getZ(i)); C.push(tint[0], tint[1], tint[2], tint[3]);
      }
      if (ix) for (i = 0; i < ix.count; i++) I.push(base + ix.getX(i)); else for (i = 0; i < p.count; i++) I.push(base + i);
    }
    var DARK = [.035, .045, .07, 1], METAL = [.36, .38, .43, 1], RADOME = [.40, .45, .54, 1], WHITE = [.9, .93, .97, 1], GOLD = [.86, .62, .16, 1], RED = [.95, .1, .12, 1], GREEN = [.1, .85, .45, 1];

    function smooth(st, steps) {
      var out = [];
      for (var i = 0; i < st.length - 1; i++) {
        var p0 = st[Math.max(i - 1, 0)], p1 = st[i], p2 = st[i + 1], p3 = st[Math.min(i + 2, st.length - 1)];
        for (var s = 0; s < steps; s++) {
          var t = s / steps, q = [];
          for (var k = 0; k < p1.length; k++) {
            var v = .5 * (2 * p1[k] + (p2[k] - p0[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t * t + (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * t * t * t);
            if (k >= 1 && k <= 3) v = Math.max(v, 0);
            q.push(v);
          }
          out.push(q);
        }
      }
      out.push(st[st.length - 1]);
      return out;
    }
    /* station: [x, half width, height above, height below, centre y, squareness, centre z] */
    function loft(st, seg, arc, steps) {
      var s = smooth(st.map(function (q) { return q.length < 7 ? q.concat(0) : q; }), steps || 8), n = seg || 48, a = arc || Math.PI * 2, pos = [], idx = [];
      s.forEach(function (q) {
        for (var j = 0; j <= n; j++) {
          var th = a * j / n, c = Math.cos(th), sn = Math.sin(th), e = 2 / q[5];
          pos.push(q[0], q[4] + (sn >= 0 ? q[2] : q[3]) * Math.sign(sn) * Math.pow(Math.abs(sn), e), q[6] + q[1] * Math.sign(c) * Math.pow(Math.abs(c), e));
        }
      });
      for (var i = 0; i < s.length - 1; i++) for (var j = 0; j < n; j++) { var p = i * (n + 1) + j, r = p + n + 1; idx.push(p, p + 1, r, r, p + 1, r + 1); }
      var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
      // close the shading seam of full rings
      if (a > 6) { var no = g.attributes.normal; for (var k = 0; k < s.length; k++) { var A = k * (n + 1), B = A + n, x = no.getX(A) + no.getX(B), y = no.getY(A) + no.getY(B), z = no.getZ(A) + no.getZ(B), l = Math.hypot(x, y, z) || 1; no.setXYZ(A, x / l, y / l, z / l); no.setXYZ(B, x / l, y / l, z / l); } }
      return g;
    }
    /* wing-like surface from four corners */
    function foil(rl, rt, tl, tt, t0, t1, nrm) {
      var V = function (a) { return new T.Vector3(a[0], a[1], a[2]); }, NS = 16, NC = 24;
      rl = V(rl); rt = V(rt); tl = V(tl); tt = V(tt); nrm = V(nrm).normalize();
      [1, -1].forEach(function (side) {
        var pos = [], idx = [];
        for (var i = 0; i <= NS; i++) {
          var s = i / NS, a = rl.clone().lerp(tl, s), b = rt.clone().lerp(tt, s), th = t0 + (t1 - t0) * s;
          for (var j = 0; j <= NC; j++) { var u = j / NC, h = .5 * th * Math.min(1, Math.sqrt(u) * (1 - u) / .385), p = a.clone().lerp(b, u).addScaledVector(nrm, side * h); pos.push(p.x, p.y, p.z); }
        }
        for (i = 0; i < NS; i++) for (j = 0; j < NC; j++) { var q = i * (NC + 1) + j, r = q + NC + 1; idx.push(q, r, q + 1, r, r + 1, q + 1); }
        var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
        var m = (NS >> 1) * (NC + 1) + (NC >> 1), no = g.attributes.normal;
        if (new T.Vector3(no.getX(m), no.getY(m), no.getZ(m)).dot(nrm) * side < 0) { for (var k = 0; k < idx.length; k += 3) { var t = idx[k + 1]; idx[k + 1] = idx[k + 2]; idx[k + 2] = t; } g.setIndex(idx); g.computeVertexNormals(); }
        push(g, SKIN);
      });
    }
    var M = new T.Matrix4();
    function tube(x0, x1, r0, r1, y, z, tint, open, seg) { var g = new T.CylinderGeometry(r1, r0, x1 - x0, seg || 24, 1, !!open); g.applyMatrix4(M.makeRotationZ(-Math.PI / 2)); g.translate((x0 + x1) / 2, y, z); push(g, tint); }
    function box(w, h, d, x, y, z, tint, rx) { var g = new T.BoxGeometry(w, h, d); if (rx) g.applyMatrix4(M.makeRotationX(rx)); g.translate(x, y, z); push(g, tint); }

    /* canopy outline, nose to tail: [x, half width, height, 0, base height, squareness] */
    var CAN = [[5.15, .03, .02, 0, .44, 2], [4.6, .34, .33, 0, .5, 2], [3.9, .46, .62, 0, .54, 2], [3.2, .47, .67, 0, .55, 2], [2.5, .39, .49, 0, .56, 2], [1.7, .1, .1, 0, .65, 2]];

    /* fuselage */
    push(loft([[7.55, .012, .012, .012, -.02, 2], [7.2, .105, .1, .105, -.018, 2], [6.7, .22, .21, .22, -.01, 2], [5.9, .39, .37, .37, 0, 2]], 48), RADOME);
    var HULL = [[5.9, .39, .37, .37, 0, 2], [4.6, .54, .54, .48, 0, 2.1], [3.3, .67, .68, .55, 0, 2.2], [2, .82, .74, .6, 0, 2.3], [.5, 1.0, .70, .62, 0, 2.15], [-1.5, 1.08, .64, .62, 0, 2.1], [-3.4, .98, .61, .6, 0, 2.25], [-5.2, .76, .57, .57, 0, 2.3], [-6.8, .56, .52, .52, 0, 2]];
    push(loft(HULL, 88, 0, 9), SKIN);
    /* spine */
    push(loft([[2.5, .1, .05, .1, .64, 2], [1.4, .40, .32, .1, .57, 2], [-.6, .40, .33, .1, .53, 2], [-3, .29, .25, .1, .52, 2], [-5.6, .15, .12, .1, .5, 2]], 32), SKIN);
    /* chin intake with a real dark mouth */
    push(loft([[2.8, .56, .26, .34, -.8, 2.6], [1.6, .67, .34, .42, -.73, 2.8], [-.6, .73, .4, .4, -.58, 2.8], [-2.6, .66, .4, .32, -.4, 2.5], [-4.6, .42, .25, .16, -.32, 2]], 48), SKIN);
    var lip = [], mouth = [];
    for (var j = 0; j <= 48; j++) { var th = Math.PI * 2 * j / 48, c = Math.cos(th), s0 = Math.sin(th), z = .56 * Math.sign(c) * Math.pow(Math.abs(c), .77), y = (s0 >= 0 ? .26 : .34) * Math.sign(s0) * Math.pow(Math.abs(s0), .77); mouth.push(new T.Vector2(z * .95, y * .95)); lip.push(new T.Vector3(2.8, -.8 + y, z)); }
    var mg = new T.ShapeGeometry(new T.Shape(mouth)); mg.applyMatrix4(M.makeRotationY(Math.PI / 2)); mg.translate(2.79, -.8, 0); push(mg, DARK);
    push(new T.TubeGeometry(new T.CatmullRomCurve3(lip.slice(0, -1), true), 90, .032, 8, true), WHITE);
    box(1.0, .1, .5, 2.15, -.5, 0, SKIN);

    /* cockpit: the skin is cut open here by the shader (see OPEN in jet.js), so it needs a dark tub, a sill and a canopy frame that all sit on the skin */
    var RING = smooth(HULL, 9);
    function skinY(x, z) { for (var i = 0; i < RING.length - 1; i++) if (x <= RING[i][0] && x >= RING[i + 1][0]) { var A = RING[i], B = RING[i + 1], t = (A[0] - x) / (A[0] - B[0]), w = A[1] + (B[1] - A[1]) * t, h = A[2] + (B[2] - A[2]) * t, e = A[5] + (B[5] - A[5]) * t; return h * Math.pow(Math.max(0, 1 - Math.pow(Math.min(1, Math.abs(z) / w), e)), 1 / e); } return 0; }
    function half(x) { var q = 1 - Math.pow((x - 3.55) / 1.6, 2); return .465 * Math.sqrt(Math.max(q, 0)) - .022; }
    var CX0 = 2.93, CX1 = 4.92, tub = [], ti = [], TX = 40, TZ = 18;
    for (var a0 = 0; a0 <= TX; a0++) for (var b0 = 0; b0 <= TZ; b0++) { var xx = CX0 - .01 + (CX1 - CX0 + .02) * a0 / TX, w0 = half(xx) + .004, an = Math.PI * b0 / TZ, ends = Math.pow(Math.min(1, Math.min(a0, TX - a0) / 5), .6); tub.push(xx, skinY(xx, w0) + .004 - .46 * ends * Math.sin(an), w0 * Math.cos(an)); }
    for (a0 = 0; a0 < TX; a0++) for (b0 = 0; b0 < TZ; b0++) { var q0 = a0 * (TZ + 1) + b0; ti.push(q0, q0 + 1, q0 + TZ + 1, q0 + 1, q0 + TZ + 2, q0 + TZ + 1); }
    var tg = new T.BufferGeometry(); tg.setAttribute('position', new T.Float32BufferAttribute(tub, 3)); tg.setIndex(ti); tg.computeVertexNormals(); push(tg, [.030, .036, .048, 1]);
    var CAS = smooth(CAN, 16); function rimv(x, k) { for (var i = 0; i < CAS.length - 1; i++) if (x <= CAS[i][0] && x >= CAS[i + 1][0]) return CAS[i][k] + (CAS[i + 1][k] - CAS[i][k]) * (CAS[i][0] - x) / (CAS[i][0] - CAS[i + 1][0]); return CAS[0][k]; }
    var FRAME = [.50, .56, .65, 1];
    [1, -1].forEach(function (s) {
      var sill = [], i, x, z; for (i = 0; i <= 40; i++) { x = CX0 + (CX1 - CX0) * i / 40; z = half(x); sill.push(new T.Vector3(x, skinY(x, z) + .006, s * z)); }
      push(new T.TubeGeometry(new T.CatmullRomCurve3(sill), 110, .014, 8), [.10, .12, .16, 1]);
      /* the frame: a band from the lower edge of the glass down to the skin, with a rounded lip on top */
      var p = [], ix = [], lipc = [], NX = 90, NY = 4; for (i = 0; i <= NX; i++) { x = 5.13 - 3.38 * i / NX; z = rimv(x, 1) + .006; var y1 = rimv(x, 4) + .004, y0 = Math.min(y1 - .012, skinY(x, z + .012) - .012); for (var j2 = 0; j2 <= NY; j2++) { var u = j2 / NY; p.push(x, y1 + (y0 - y1) * u, s * (z + .012 * Math.sin(u * 1.57) + .004)); } if (i % 3 === 0) lipc.push(new T.Vector3(x, y1, s * z)); }
      for (i = 0; i < NX; i++) for (j2 = 0; j2 < NY; j2++) { var k0 = i * (NY + 1) + j2, k1 = k0 + NY + 1; if (s > 0) ix.push(k0, k0 + 1, k1, k0 + 1, k1 + 1, k1); else ix.push(k0, k1, k0 + 1, k0 + 1, k1, k1 + 1); }
      var fg = new T.BufferGeometry(); fg.setAttribute('position', new T.Float32BufferAttribute(p, 3)); fg.setIndex(ix); fg.computeVertexNormals(); push(fg, FRAME); push(new T.TubeGeometry(new T.CatmullRomCurve3(lipc), 120, .0115, 8), FRAME);
    });
    var bow = []; for (j = 0; j <= 28; j++) { th = -.10 + (Math.PI + .20) * j / 28; bow.push(new T.Vector3(2.74 - .10 * Math.sin(th), rimv(2.74, 4) + (rimv(2.68, 2) - .004) * Math.sin(th), (rimv(2.74, 1) - .004) * Math.cos(th))); }
    push(new T.TubeGeometry(new T.CatmullRomCurve3(bow), 80, .021, 10), FRAME);

    /* probes, blades, engine */
    tube(7.45, 8.45, .032, .01, -.02, 0, METAL, false, 12);
    [-.105, -.035, .035, .105].forEach(function (z) { box(.062, .030, .006, 5.44, skinY(5.44, z) + .010, z, [.40, .45, .54, 1]); });
    var cap = new T.CircleGeometry(.56, 40); cap.applyMatrix4(M.makeRotationY(-Math.PI / 2)); cap.translate(-6.8, 0, 0); push(cap, DARK);
    tube(-7.62, -6.75, .44, .555, 0, 0, METAL, true, 40); tube(-7.5, -6.8, .37, .47, 0, 0, DARK, true, 40);
    for (var i = 0; i < 18; i++) { var a = i / 18 * Math.PI * 2; box(.62, .022, .1, -7.27, Math.sin(a) * .492, Math.cos(a) * .492, DARK, -a + Math.PI / 2); }

    function mir(a, s) { return [a[0], a[1], a[2] * s]; }
    [1, -1].forEach(function (s) {
      foil(mir([1.6, .02, .85], s), mir([-2.9, .02, .85], s), mir([-1.72, .02, 4.85], s), mir([-2.78, .02, 4.85], s), .25, .07, [0, 1, 0]);
      foil(mir([5.1, .04, .42], s), mir([0, .04, .7], s), mir([1.35, .03, 1.22], s), mir([0, .03, 1.22], s), .16, .05, [0, 1, 0]);
      foil(mir([-4.45, -.06, .7], s), mir([-6.7, -.06, .7], s), mir([-6.2, -.42, 2.85], s), mir([-7.05, -.42, 2.85], s), .15, .045, [0, 1, 0]);
      foil(mir([-4, -.45, .55], s), mir([-5.4, -.45, .55], s), mir([-4.65, -1.15, .78], s), mir([-5.4, -1.15, .78], s), .08, .03, mir([0, .3, .95], s));
      push(loft([[-3.2, .02, .02, .02, -.02, 2.6, .92 * s], [-4.2, .17, .13, .12, -.02, 2.8, .84 * s], [-6.2, .15, .11, .1, -.03, 2.8, .72 * s], [-7.1, .1, .05, .05, -.04, 2.6, .66 * s]], 24), SKIN);
      /* wingtip rails carry slim display pods, not missiles */
      box(2.5, .075, .06, -1.85, .02, 4.88 * s, SKIN);
      push(loft([[-.3, .008, .008, .008, .02, 2, 5.0 * s], [-.75, .07, .07, .07, .02, 2, 5.0 * s], [-2.7, .075, .075, .075, .02, 2, 5.0 * s], [-3.35, .03, .03, .03, .02, 2, 5.0 * s]], 18), GOLD);
      var lamp = new T.SphereGeometry(.045, 10, 8); lamp.translate(-1.55, .05, 4.9 * s); push(lamp, s > 0 ? GREEN : RED);
    });
    foil([-2.5, .5, 0], [-6.25, .5, 0], [-5.65, 3.55, 0], [-6.75, 3.55, 0], .23, .055, [0, 0, 1]);
    push(loft([[-4.7, .03, .03, .1, .56, 2], [-5.3, .13, .16, .1, .6, 2.4], [-6.6, .13, .15, .1, .62, 2.4], [-7.0, .05, .05, .05, .62, 2]], 24), SKIN);
    foil([1.5, .82, 0], [1.1, .82, 0], [1.32, 1.08, 0], [1.1, 1.08, 0], .05, .02, [0, 0, 1]);

    var g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('tint', new T.Float32BufferAttribute(C, 4)); g.setIndex(I);
    var glass = loft(CAN, 60, Math.PI, 16);
    /* the head-up display's glass plate joins the canopy glass */
    var hp = [[4.085, .655, -.078], [4.085, .655, .078], [4.007, .900, -.070], [4.007, .900, .070]], gp = Array.prototype.slice.call(glass.attributes.position.array), gn = Array.prototype.slice.call(glass.attributes.normal.array), gi = Array.prototype.slice.call(glass.index.array), g0 = gp.length / 3;
    hp.forEach(function (p) { gp.push(p[0], p[1], p[2]); gn.push(.953, .303, 0); }); gi.push(g0, g0 + 1, g0 + 2, g0 + 1, g0 + 3, g0 + 2);
    glass = new T.BufferGeometry(); glass.setAttribute('position', new T.Float32BufferAttribute(gp, 3)); glass.setAttribute('normal', new T.Float32BufferAttribute(gn, 3)); glass.setIndex(gi);
    return { body: g, glass: glass };
  };
})(typeof window !== 'undefined' ? window : globalThis);
