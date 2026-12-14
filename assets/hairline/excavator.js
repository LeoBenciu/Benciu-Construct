/**
 * Excavator: a mini excavator, PC20MR-class, on a plot of ground. The pointer
 * is projected onto the ground; the house swings toward it and boom, arm and
 * bucket reach out until the bucket's lip bites the ground there, curling
 * more close in and lying flatter far out. At rest the boom is raised and the
 * bucket curled under it, bright. The slider is how far the house may swing.
 *
 * The pattern: a continuous field read as one reach. Springs on reach, swing
 * and lift, a hit test on the ground plane, two-link reach solved each frame.
 */
const {
  Cam, clamp, facing, fillet, fit, hull, lerp, open, poly, proj, rad, ringAt, rings, rrect, run, prism, unproj,
  spring, stepS, flatDot, mk, place, pointer, put, register, disposer, solid,
} = HL;

const RMIN = 30, RMAX = 66, L1 = 34, L2 = 27, BK = 12, SD = 14, SZ = 21, W0 = -5;
const OX = 14, OY = -14, H = 152, REST = { r: 46, a: -14 };
const deg = (r) => (r * 180) / Math.PI;

/** A straight bar in the (d, z) plane from A to B, widths wa to wb, ends fully round; inset by b for its crease. */
function capsule(A, B, wa, wb, b = 0) {
  const dx = B[0] - A[0], dz = B[1] - A[1], L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L;
  const a = [A[0] + ux * b, A[1] + uz * b], e = [B[0] - ux * b, B[1] - uz * b], ha = wa / 2 - b, hb = wb / 2 - b;
  return fillet([[a[0] - uz * ha, a[1] + ux * ha], [e[0] - uz * hb, e[1] + ux * hb], [e[0] + uz * hb, e[1] - ux * hb], [a[0] + uz * ha, a[1] - ux * ha]], [ha, hb, hb, ha]);
}
/** A closed outline pulled toward its middle: the crease of a small part. */
const shrink = (pts, k) => {
  const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length, cz = pts.reduce((s, p) => s + p[1], 0) / pts.length;
  return pts.map(([x, z]) => [cx + (x - cx) * k, cz + (z - cz) * k]);
};
/** A ring in the machine's own frame, turned by its heading and moved to where it stands. */
const turn = (ring, c, s) => ring.map((q) => ({ u: OX + q.u * c - q.v * s, v: OY + q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
/** (d, w, z) in the machine's frame at angle th, on the screen. */
const frame = (P, th) => { const c = Math.cos(rad(th)), s = Math.sin(rad(th)); return (d, w, z) => P(OX + d * c - w * s, OY + d * s + w * c, z); };

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.0);
  fit(C, [[-58, -40, -6], [40, 58, -6], [40, -40, -6], [-58, 58, -6], [OX, OY, 50], [-6, 6, 46]], 200, 168);
  const P = proj(C), front = facing(C), base = frame(P, H);
  const bc = Math.cos(rad(H)), bs = Math.sin(rad(H)), baseNear = bc - bs;
  let swingMax = value, over = null;

  /** Fills a solid with a profile in (d, z) stood across w = w0 ± T/2; M maps (d, w, z) to the screen, near says which face we see. */
  const slab = (el, outline, inner, w0, T, M, near) => {
    const f = (w, pts) => pts.map(([d, z]) => M(d, w, z));
    put(el, { sil: poly(hull(f(w0 - T / 2, outline).concat(f(w0 + T / 2, outline)))), crease: poly(f(w0 + (near > 0 ? T / 2 : -T / 2), inner)) });
  };

  const g = mk("g", {}, svg);
  const [pr, pi] = rings(-58, -40, 40, 58, 12, 2.2);
  put(solid(g), prism(P, front, pr, pi, -6, 0));
  const dotsG = mk("g", {}, g), dots = [0, 1, 2].map((k) => flatDot(dotsG, C, k === 1 ? 0.9 : 0.6, "dot off"));
  const trackOut = capsule([-25, 5], [25, 5], 10, 10), trackIn = capsule([-25, 5], [25, 5], 10, 10, 1.6);
  const tw = baseNear > 0 ? 16.5 : -16.5;
  slab(solid(g), trackOut, trackIn, -tw, 11, base, baseNear);
  const [fr, fi] = rings(-15, -11, 15, 11, 5, 1.2);
  put(solid(g), prism(P, front, turn(fr, bc, bs), turn(fi, bc, bs), 3, 12));
  slab(solid(g), trackOut, trackIn, tw, 11, base, baseNear);
  const blade = solid(g), bladeP = fillet([[27.5, 0], [32, 0.5], [32, 8.5], [28.5, 7.5]], [0.8, 1, 1.4, 1]);
  put(blade, { sil: poly(hull(bladeP.map(([d, z]) => base(d, -22, z)).concat(bladeP.map(([d, z]) => base(d, 22, z))))), crease: open([base(31.1, -20.5, 7.9), base(31.1, 20.5, 7.9)]) });

  const house = solid(g), cyl = solid(g), boom = solid(g), arm = solid(g), bucket = solid(g), cab = solid(g);
  const win = mk("path", { class: "nf lo" }, cab.g);
  bucket.sil.classList.add("hi");
  const [hr, hi] = rings(-22, -19, 14, 19, 9, 1.8);
  const foot = rrect(-8, 3, 12, 19, 3), top = rrect(-6, 5, 8, 17, 3), inner = rrect(-4.8, 6.2, 6.8, 15.8, 1.8);

  const R = spring(REST.r, { eps: 0.02 }), A = spring(REST.a, { eps: 0.02 }), LF = spring(1, { eps: 0.002 });
  let drawn = "", cabNear = null;

  function draw() {
    const key = `${R.x.toFixed(2)} ${A.x.toFixed(2)} ${LF.x.toFixed(3)}`;
    if (key === drawn) return;
    drawn = key;
    const th = H + A.x, c = Math.cos(rad(th)), s = Math.sin(rad(th)), near = c - s, M = frame(P, th);
    put(house, prism(P, front, turn(hr, c, s), turn(hi, c, s), 12, 24));
    // the cab: a foot wider than its top, a crease round the roof, a window on the side we see
    put(cab, {
      sil: poly(hull(ringAt(P, turn(foot, c, s), 23).concat(ringAt(P, turn(top, c, s), 49)))),
      crease: open(ringAt(P, run(turn(inner, c, s), front), 49)),
    });
    const side = (t) => (near > 0 ? lerp(19, 17, t) : lerp(3, 5, t)), tb = 6 / 26, tt = 22 / 26;
    win.setAttribute("d", poly(fillet([
      M(lerp(-8, -6, tb) + 3, side(tb), 29), M(lerp(12, 8, tb) - 3, side(tb), 29),
      M(lerp(12, 8, tt) - 3, side(tt), 45), M(lerp(-8, -6, tt) + 3, side(tt), 45),
    ], [2, 2, 2, 2])));
    // the boom side is farther than the cab while the house faces us; past that, the cab goes behind
    const wantNear = near >= 0;
    if (wantNear !== cabNear) { cabNear = wantNear; (wantNear ? bucket.g : house.g).after(cab.g); }

    // reach: where the lip bites, how curled the bucket is, then the two links
    const t = (R.x - RMIN) / (RMAX - RMIN), lift = LF.x;
    const beta = rad(lerp(lerp(-110, -60, t), -150, lift));
    const Ez = 0.5 - BK * Math.sin(beta) + 14 * lift, Ed = R.x - BK * Math.cos(beta);
    const dx = Ed - SD, dz = Ez - SZ, D = clamp(Math.hypot(dx, dz), Math.abs(L1 - L2) + 1, L1 + L2 - 0.5);
    const phi = Math.atan2(dz, dx), up = phi + Math.acos(clamp((L1 * L1 + D * D - L2 * L2) / (2 * L1 * D), -1, 1));
    const K = [SD + L1 * Math.cos(up), SZ + L1 * Math.sin(up)], E = [SD + D * Math.cos(phi), SZ + D * Math.sin(phi)];
    const mid = [lerp(SD, K[0], 0.45), lerp(SZ, K[1], 0.45)];
    slab(cyl, capsule([SD - 1, 13], mid, 3.2, 2.6), capsule([SD - 1, 13], mid, 3.2, 2.6, 0.7), W0, 3, M, near);
    slab(boom, capsule([SD, SZ], K, 7.5, 5.5), capsule([SD, SZ], K, 7.5, 5.5, 1.4), W0, 5, M, near);
    slab(arm, capsule(K, E, 5.5, 4), capsule(K, E, 5.5, 4, 1.1), W0, 4.5, M, near);
    const u = [Math.cos(beta), Math.sin(beta)], n = [-u[1], u[0]];
    const at = (a, b) => [E[0] + u[0] * a + n[0] * b, E[1] + u[1] * a + n[1] * b];
    const scoop = fillet([at(0, 2.5), at(5, 5), at(BK, 0), at(4, -2), at(0, -2)], [2, 4, 0.6, 1, 1.5]);
    slab(bucket, scoop, shrink(scoop, 0.62), W0, 9, M, near);
    const tip = at(BK, 0);
    dots.forEach((el, k) => place(el, M(tip[0], W0 + (k - 1) * 3.4, 0)));
  }

  const B = register(stage, (dt) => {
    let m = false;
    for (const sp of [R, A, LF]) if (stepS(sp, dt)) m = true;
    draw();
    return m;
  });
  bag.add(B.unregister);

  function retarget() {
    if (over) {
      const x = over[0] - OX, y = over[1] - OY, h = Math.max(Math.hypot(x, y), 12), d = Math.sqrt(h * h - W0 * W0);
      let a = deg(Math.atan2(y, x) - Math.atan2(W0, d)) - H;
      a = ((a + 540) % 360) - 180;
      A.t = clamp(a, -swingMax, swingMax);
      R.t = clamp(d, RMIN, RMAX);
      LF.t = 0;
      read.textContent = `reach ${Math.round(((R.t - RMIN) / (RMAX - RMIN)) * 100)}%`;
    } else {
      A.t = clamp(REST.a, -swingMax, swingMax); R.t = REST.r; LF.t = 1;
      read.textContent = "rest";
    }
    dots.forEach((el, k) => el.setAttribute("class", over ? (k === 1 ? "dot" : "dot m") : "dot off"));
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => { over = unproj(C, p[0], p[1], 0); retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();

  return {
    set: (v) => { swingMax = v; retarget(); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "excavator",
  means: "A mini excavator swings toward the pointer and reaches its bucket out to bite the ground there.",
  rules: [1, 3, 5, 9],
  range: [12, 30, 50],
  tour: [[206, 172], [121, 153], [152, 190], null],
  mount,
});
