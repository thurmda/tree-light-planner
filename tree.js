/* Tree view: a random Douglas fir and a real length of wire that falls and catches on its branches.
   index.html loads this file, with the two in vendor/, the first time Tree is tapped.

   A tree is grown to a smaller cone, as if trimmed a year ago, then gets one untrimmed season of shoots
   that fill the cone entered in the settings. Everything here is worked out in "grown" feet: real feet
   divided by `scale`, which is 1 for ordinary trees and keeps very large ones to a drawable number of twigs. */
window.TreeView = (() => {
'use strict';

// ---------- Codes: five letters for the shape, two digits for fullness, e.g. K7QFM-70 ----------
const ABC = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
const encode = (seed, full) => { let s = ''; for (let i = 0; i < 5; i++) { s = ABC[seed & 31] + s; seed >>>= 5; } return s + '-' + String(full).padStart(2, '0'); };
const decode = t => { const m = /^([2-9A-HJ-NP-Z]{5})-?(\d\d)$/.exec(t.trim().toUpperCase()); if (!m) return null; let n = 0; for (const c of m[1]) n = n * 32 + ABC.indexOf(c); return { seed: n, full: +m[2] }; };
const rng = a => () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const lin = c => Math.pow(c / 255, 2.2);

function create(canvas) {
  let H = 7, R = 2, HI = 6.05, RI = 1.58, HO = 7, scale = 1; // outer cone, last year's trimmed cone
  const OUT = y => R * (1 - y / H);

  // ---------- Growth ----------
  function grow(seed, full) {
    const H = HI, R = RI, tips = [];
    const r = rng(seed * 7919 + 13), U = (a, b) => a + (b - a) * r(), f = full / 99;
    const sprays = [], wood = [], TAU = Math.PI * 2;
    const reach = (y, el) => R * (1 - y / H) / (Math.cos(el) + R * Math.sin(el) / H); // distance to the cone along a rising branch
    const cols = Math.max(10, Math.round(22 * R / 1.58)), rows = Math.max(6, Math.round(34 * H / 6.05)), seen = new Uint8Array(cols * rows);
    const spray = (x, y, z, dx, dy, dz, size) => {
      const l = Math.hypot(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l;
      sprays.push([x, y, z, dx, dy, dz, size, r(), 0]);
      for (let q = 0; q <= size; q += .06) { const px = x + dx * q, py = y + dy * q, pz = z + dz * q; if (py > 0 && Math.hypot(px, pz) > R * (1 - py / H) - .10) { if (q > 0 || Math.hypot(px, pz) < R * (1 - py / H) + .05) tips.push([px, py, pz, dx, dy, dz]); break; } }
      const tx = x + dx * size * .8, ty = y + dy * size * .8, tz = z + dz * size * .8;
      if (Math.hypot(tx, tz) > R * (1 - ty / H) - .3) for (const q of [-1, 0]) {
        const c = Math.floor((Math.atan2(tz, tx) / TAU + 1) % 1 * cols), w = Math.floor(ty / H * rows) + q;
        if (w >= 0 && w < rows) seen[w * cols + c] = 1;
      }
    };
    function branch(y0, az, vigor) {
      const h = y0 / H, el = -.02 + .95 * h * h + .22 * h + U(-.09, .09), L = reach(y0, el) * vigor;
      const n = Math.max(3, Math.ceil(L / .3)), pts = [];
      let x = 0, y = y0, z = 0, a = az, e = el - .16;
      pts.push([x, y, z]);
      for (let i = 0; i < n; i++) { a += U(-.05, .05); e += .3 / n + U(-.03, .03); const d = L / n; x += d * Math.cos(e) * Math.cos(a); y += d * Math.sin(e); z += d * Math.cos(e) * Math.sin(a); pts.push([x, y, z]); }
      wood.push({ pts, r0: .012 + .016 * L, r1: .006 });
      // Side shoots run forward and out from the branch, longer toward its base, giving a flat fan.
      const step = .25 - .11 * f, at = t => { const u = Math.min(n - 1e-6, t / L * n), i = u | 0, k = u - i, A = pts[i], B = pts[i + 1]; return [A[0] + (B[0] - A[0]) * k, A[1] + (B[1] - A[1]) * k, A[2] + (B[2] - A[2]) * k]; };
      let side = r() < .5 ? 1 : -1;
      for (let t = L * (.34 - .24 * f) + U(0, step); t < L; t += step * U(.75, 1.25)) {
        const P = at(t); side = -side;
        for (const s of f > .35 ? [side, -side] : [side]) {
          const ang = a + s * U(.65, 1.0), up = e + U(-.12, .22), len = Math.min(1.0, (L - t) * .6 + .15);
          const dx = Math.cos(up) * Math.cos(ang), dy = Math.sin(up), dz = Math.cos(up) * Math.sin(ang);
          for (let q = 0; q < len; q += .27) spray(P[0] + dx * q, P[1] + dy * q, P[2] + dz * q, dx + U(-.2, .2), dy + U(-.1, .2), dz + U(-.2, .2), U(.42, .62));
        }
      }
      const E = pts[n], D = pts[n - 1];
      spray(D[0], D[1], D[2], E[0] - D[0], E[1] - D[1], E[2] - D[2], U(.6, .75));
      spray(E[0] * .97, E[1], E[2] * .97, E[0] - D[0], E[1] - D[1] + .05, E[2] - D[2], U(.4, .55));
    }
    // One year of growth at a time: a soft ring of strong branches, then many weaker ones up the shoot between rings.
    let y = .12;
    while (y < H * .93) {
      const year = U(.82, 1.12) * (y > H * .75 ? .72 : 1), ring = Math.round(U(5, 7) + 1.5 * f), a0 = U(0, TAU);
      for (let i = 0; i < ring; i++) branch(y + U(-.07, .07), a0 + i * TAU / ring + U(-.22, .22), U(.93, 1.02));
      const between = Math.round((4 + 15 * f) * year * (1 - .45 * y / H));
      for (let i = 0; i < between; i++) { const yy = y + year * U(.08, .96); if (yy < H * .95) branch(yy, i * 2.39996 + a0 + U(-.3, .3), U(.72, 1)); }
      y += year;
    }
    // Fill bare patches in the outer surface; a fuller tree gets more of them filled.
    for (let w = 0; w < rows - 2; w++) for (let c = 0; c < cols; c++) if (!seen[w * cols + c] && r() < f * f * 1.6) {
      const yy = (w + .4) / rows * H, rad = R * (1 - yy / H); if (rad < .25) continue;
      const az = (c + U(.2, .8)) / cols * TAU, k = Math.max(0, rad - U(.55, .8));
      for (const s of [-.45, .3]) spray(k * Math.cos(az), yy - .08, k * Math.sin(az), Math.cos(az + s), U(0, .3), Math.sin(az + s), U(.6, .78));
    }
    // The leader.
    wood.push({ pts: [[0, 0, 0], [0, H * .5, 0], [0, H - .12, 0]], r0: .11, r1: .012 });
    for (let i = 0; i < 9; i++) { const a = i * 2.4, k = i / 9; spray(0, H - 1.05 + k * .72, 0, Math.cos(a) * (.75 - .5 * k), 1, Math.sin(a) * (.75 - .5 * k), U(.42, .6)); }
    spray(0, H - .52, 0, .02, 1, .02, .56);
    // Last season's shoots, never trimmed: uneven lengths, longer toward the top, reaching for the light.
    for (const [x, y, z, dx, dy, dz] of tips) {
      if (r() > .50 + .25 * f) continue;
      const h = Math.min(1, y / H), rad = Math.hypot(x, z) || 1, ox = x / rad, oz = z / rad, k = r();
      let vx = dx * .7 + ox * .55 + U(-.28, .28), vy = dy * .5 + .16 + .55 * h + U(-.12, .25), vz = dz * .7 + oz * .55 + U(-.28, .28); const l = Math.hypot(vx, vy, vz); vx /= l; vy /= l; vz /= l;
      let len = (.26 + .20 * h) * (.45 + 1.15 * k * k + .25 * r());
      while (len > .1 && Math.hypot(x + vx * len, z + vz * len) > OUT(y + vy * len) + .10 * k) len -= .03;
      if (len > .1) sprays.push([x - vx * .05, y - vy * .05, z - vz * .05, vx, vy, vz, len + .05, r(), k > .6 ? 2 : 1]);
    }
    const top = H - .22, lead = HO - top; // the new leader, with a few side shoots at its foot
    wood.push({ pts: [[0, top, 0], [.01, top + lead * .5, .01], [0, HO - .12, .01]], r0: .018, r1: .008 });
    for (let i = 0; i < 8; i++) sprays.push([0, top + lead * i * .092, 0, U(-.09, .09), 1, U(-.09, .09), lead * (.36 - .004 * i), r(), 1]);
    for (let i = 0; i < 6; i++) { const a = i * 1.05 + U(-.2, .2), c = U(.62, .85); sprays.push([0, top - .02 + U(0, .1), 0, c * Math.cos(a), 1, c * Math.sin(a), U(.34, .52), r(), 2]); }
    for (const q of sprays.slice(-14)) { const l = Math.hypot(q[3], q[4], q[5]); q[3] /= l; q[4] /= l; q[5] /= l; }
    return { sprays, wood };
  }

  // ---------- Meshes ----------
  const gl = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(36, 1, .05, 2000);
  const shared = { uCone: { value: [RI, HI] }, uGlow: { value: 1 }, uFull: { value: .7 }, uTime: { value: -1 } };
  const LIGHT = `
    uniform float uGlow, uFull; uniform vec2 uCone;
    vec3 shade(vec3 base, vec3 n, vec3 p){
      float depth = clamp(length(p.xz) / max(.05, uCone.x * (1. - p.y / uCone.y)), 0., 1.);
      float key = max(0., dot(n, normalize(vec3(-.45,.75,.6)))), rim = max(0., dot(n, normalize(vec3(.8,.25,-.5))));
      vec3 l = vec3(.30,.36,.44) + vec3(1.25,1.16,1.0) * key + vec3(.18,.26,.40) * rim;
      float ao = mix(.05, 1., smoothstep(.35, 1.02, depth)) * mix(.72, 1., smoothstep(0., .22, p.y / uCone.y));
      return base * (l * ao * mix(1., .40, uGlow));
    }`;
  const tex = new THREE.TextureLoader().load(window.TREE_NEEDLES, () => { api.ready = true; api.onchange(); });
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const TWINKLE = `
      uniform float uTime; // seconds, or below zero when twinkle is off
      float level(vec4 w){ // the same sums as twinkleAt() in index.html
        if (uTime < 0.) return 1.;
        float u = uTime / w.x + w.y, n = floor(u), s = (u - n) * w.x;
        float env = s < w.z ? s / w.z : pow(max(0., 1. - (s - w.z) / w.w), 2.);
        return .26 + (.5 + .8 * fract(sin(mod(n, 97.) * 127.1 + w.y * 311.7) * 43758.5453)) * env;
      }`;
  const needleMat = new THREE.ShaderMaterial({
    uniforms: { ...shared, uMap: { value: tex } }, side: THREE.DoubleSide, alphaToCoverage: true,
    vertexShader: TWINKLE + `
      attribute vec4 aPos, aDir; attribute float aKind; attribute vec3 aLit, aRest; attribute vec4 aBeat; varying vec2 vUv; varying vec3 vP, vN; varying float vJ, vNew; varying vec3 vLit;
      void main(){
        vec3 d = aDir.xyz; float size = aPos.w; vJ = aDir.w; vNew = step(.5, aKind); vLit = aLit * level(aBeat) + aRest * (uTime < 0. ? 1. : .55); // the nearest bulb's light follows its twinkle
        float across = position.x * mix(1.05, aKind > 1.5 ? .78 : .62, vNew) - .04 * vNew;
        vec3 s0 = normalize(cross(d, abs(d.y) > .95 ? vec3(1.,0.,0.) : vec3(0.,1.,0.))), u0 = cross(s0, d);
        float roll = position.z + (vJ - .5) * 1.5;               // two crossed cards, each turned a little differently
        vec3 s = s0 * cos(roll) + u0 * sin(roll), u = -s0 * sin(roll) + u0 * cos(roll);
        vec3 p = aPos.xyz + d * position.y * size + s * across * size + u * size * .16 * (position.y * position.y - abs(position.x));
        vP = p; vUv = uv; if (vJ > .5) vUv.x = 1. - vUv.x;
        if (aKind > 1.5) vUv = vec2(mix(.28, .54, vUv.x), mix(.66, 1., vUv.y)); else if (aKind > .5) vUv = vec2(mix(.335, .475, vUv.x), mix(.80, 1., vUv.y)); // single shoots are cut from the photo's tip
        vec3 o = normalize(vec3(p.x, .0, p.z) + 1e-4);
        vN = normalize(o * .8 + vec3(0.,.35,0.) + d * .35 + u * .35 * sign(u.y + .001));
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
      }`,
    fragmentShader: LIGHT + `
      uniform sampler2D uMap; varying vec2 vUv; varying vec3 vP, vN; varying float vJ, vNew; varying vec3 vLit;
      void main(){
        float edge = uCone.x * (1. - vP.y / uCone.y) - mix(.30, .11, uFull) * fract(vJ * 7.31);   // shear: fuller trees are trimmed more evenly
        if ((vNew < .5 && length(vP.xz) > edge) || vP.y < 0.) discard;
        vec4 t = texture2D(uMap, vUv, -1.3);                                     // stay sharp, so needles don't melt into leaves
        float a = smoothstep(.22, .80, t.a); if (a < .10) discard;
        float lum = dot(t.rgb, vec3(.3,.6,.1)); t.rgb *= mix(.62, 1.5, smoothstep(.02, .30, lum));
        vec3 c = mix(vec3(lum), t.rgb, .80) * vec3(.62, .92, .74) * mix(.62, 1.2, fract(vJ * 3.7));
        c *= mix(mix(.22, 1.05, smoothstep(.05, .85, vUv.y)), .80, vNew);                       // each spray is shaded by the ones above it
        c = mix(c, c * vec3(1.25,1.15,.75), mix(smoothstep(.65, 1., vUv.y) * .3, .42, vNew));     // the new season is a little lighter
        gl_FragColor = vec4(shade(c, normalize(vN), vP) * 1.12 + (c * 1.25 + (.02 + dot(c, vec3(.5))) * .75) * vLit, a);
        #include <colorspace_fragment>
      }` });
  const woodMat = new THREE.ShaderMaterial({ uniforms: shared,
    vertexShader: `varying vec3 vP, vN; void main(){ vP = position; vN = normal; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`,
    fragmentShader: LIGHT + `varying vec3 vP, vN; void main(){ if (vP.y < uCone.y - .3 && length(vP.xz) > uCone.x * (1. - vP.y / uCone.y) + .02) discard; gl_FragColor = vec4(shade(vec3(.10,.065,.04), normalize(vN), vP), 1.);
    #include <colorspace_fragment>
    }` });

  const card = new THREE.InstancedBufferGeometry();
  { // Two cards, three segments long, so each spray curves. position = (side, along, roll).
    const p = [], uv = [], ix = [];
    for (const roll of [-.7, .75]) for (let j = 0; j <= 3; j++) for (const x of [0, .5, 1]) { p.push(x - .46, j / 3, roll); uv.push(x, j / 3); }
    for (let c = 0; c < 2; c++) for (let j = 0; j < 3; j++) for (let i = 0; i < 2; i++) { const a = c * 12 + j * 3 + i; ix.push(a, a + 1, a + 3, a + 1, a + 4, a + 3); }
    card.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3)); card.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uv), 2)); card.setIndex(ix);
  }
  const needles = new THREE.Mesh(card, needleMat), woodMesh = new THREE.Mesh(new THREE.BufferGeometry(), woodMat);
  const floorGeo = new THREE.BufferGeometry(); floorGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, 1]), 3)); floorGeo.setIndex([0, 2, 1, 0, 3, 2]);
  const floorMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uR: { value: 5 }, uTree: { value: 2 }, uC: { value: new THREE.Vector3() } },
    vertexShader: `uniform float uR; varying vec2 v; void main(){ v = position.xz * uR; gl_Position = projectionMatrix * viewMatrix * vec4(position.x * uR, -.02, position.z * uR, 1.); }`,
    fragmentShader: `uniform float uR, uTree; uniform vec3 uC; varying vec2 v; void main(){ float d = length(v), a = .20 * pow(max(0., 1. - d / uR), 2.2) * smoothstep(uTree * .3, uTree * 1.1, d); gl_FragColor = vec4(uC, a); }` });
  const floor = new THREE.Mesh(floorGeo, floorMat); floor.renderOrder = -1;
  for (const o of [needles, woodMesh, floor]) o.frustumCulled = false;
  scene.add(floor, woodMesh, needles);

  let tree = [], lit = null, rest = null, beat = null;
  function build(seed, full) {
    const { sprays, wood } = grow(seed, full), n = sprays.length, A = new Float32Array(n * 4), B = new Float32Array(n * 4), D = new Float32Array(n);
    sprays.forEach((s, i) => { A.set([s[0], s[1], s[2], s[6]], i * 4); B.set([s[3], s[4], s[5], s[7]], i * 4); D[i] = s[8]; });
    tree = sprays; lit = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3); rest = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3); beat = new THREE.InstancedBufferAttribute(new Float32Array(n * 4).fill(1), 4); for (const a of [lit, rest, beat]) a.setUsage(THREE.DynamicDrawUsage);
    card.dispose(); card.setAttribute('aPos', new THREE.InstancedBufferAttribute(A, 4)); card.setAttribute('aDir', new THREE.InstancedBufferAttribute(B, 4));
    card.setAttribute('aKind', new THREE.InstancedBufferAttribute(D, 1)); card.setAttribute('aLit', lit); card.setAttribute('aRest', rest); card.setAttribute('aBeat', beat); card.instanceCount = n; shared.uFull.value = full / 99;
    const P = [], N = [], I = [], K = 5;
    for (const w of wood) { const base = P.length / 3, m = w.pts.length;
      w.pts.forEach((p, i) => { const q = w.pts[Math.min(m - 1, i + 1)], o = w.pts[Math.max(0, i - 1)], d = new THREE.Vector3(q[0] - o[0], q[1] - o[1], q[2] - o[2]).normalize();
        const s = new THREE.Vector3().crossVectors(d, Math.abs(d.y) > .9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0)).normalize(), u = new THREE.Vector3().crossVectors(s, d), rad = w.r0 + (w.r1 - w.r0) * i / (m - 1);
        for (let k = 0; k < K; k++) { const a = k / K * 6.2832, c = Math.cos(a), e = Math.sin(a), nx = s.x * c + u.x * e, ny = s.y * c + u.y * e, nz = s.z * c + u.z * e; P.push(p[0] + nx * rad, p[1] + ny * rad, p[2] + nz * rad); N.push(nx, ny, nz); }
        if (i) for (let k = 0; k < K; k++) { const a = base + (i - 1) * K + k, b = base + (i - 1) * K + (k + 1) % K; I.push(a, a + K, b, b, a + K, b + K); } }); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(N), 3)); g.setIndex(I);
    woodMesh.geometry.dispose(); woodMesh.geometry = g;
  }

  // ---------- Wire ----------
  const SLACK = 1.06, STEPS = 260, PEG = .045, CELL = .2; // slack left when laying it; steps to settle; reach of a twig; collision grid
  let m = null, L = 0, GAP = 1 / 12, NW = 0, X, O, touch, pegs = [], grid = [], GX = 0, GY = 0, half = 0, steps = STEPS, off = 0;
  const cellOf = (x, y, z) => { const i = Math.floor(x / CELL) + half, j = Math.floor(y / CELL), k = Math.floor(z / CELL) + half; return i < 0 || j < 0 || k < 0 || i >= GX || j >= GY || k >= GX ? -1 : (j * GX + k) * GX + i; };
  function hang() {
    half = Math.ceil((R + .6) / CELL); GX = half * 2; GY = Math.ceil((H + .6) / CELL);
    // Woody part of each outer spray and shoot. The soft tips bend out of the way, so they hold nothing.
    pegs = []; grid = new Array(GX * GX * GY).fill(null);
    for (const q of tree) { const l = q[6] * (q[8] ? .75 : .85); let n = l, a = 0;
      if (!q[8]) { while (n > 0 && Math.hypot(q[0] + q[3] * n, q[2] + q[5] * n) > RI * (1 - (q[1] + q[4] * n) / HI)) n -= .04; if (n < .08 || Math.hypot(q[0] + q[3] * n, q[2] + q[5] * n) < RI * (1 - (q[1] + q[4] * n) / HI) - .55) continue; }
      const id = pegs.length; pegs.push([q[0], q[1], q[2], q[3], q[4], q[5], n]); const done = new Set();
      for (a = 0; a <= n + .05; a += .08) for (const ex of [-PEG, PEG]) for (const ey of [-PEG, PEG]) for (const ez of [-PEG, PEG]) { const c = cellOf(q[0] + q[3] * a + ex, q[1] + q[4] * a + ey, q[2] + q[5] * a + ez); if (c >= 0 && !done.has(c)) { done.add(c); (grid[c] = grid[c] || []).push(id); } } }
    // Start on an even spiral tucked among the new shoots, as you would lay it by hand, with as many turns
    // as this length of wire allows. It runs the same way around as the cone's spiral.
    const y0 = HI + .02, y1 = Math.min(.55, HI * .1), rad = y => Math.max(0, RI * (1 - y / HI)) + .11 + .10 * Math.min(1, (HI - y) / 2);
    const lay = (turns, put) => {
      const Th = turns * 2 * Math.PI, dth = Math.min(.02, Th / 200), at = th => { const y = y0 + (y1 - y0) * th / Th, q = rad(y), a = Math.PI / 2 - th; return [q * Math.cos(a), y, q * Math.sin(a)]; };
      let len = 0, i = 0, p = at(0); if (put) put(p[0], p[1], p[2], i++);
      for (let th = dth; th <= Th; th += dth) { const q = at(th), d = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]); if (put) while (i < NW && i * GAP / SLACK <= len + d) { const k = (i * GAP / SLACK - len) / d; put(p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k, p[2] + (q[2] - p[2]) * k, i++); } len += d; p = q; }
      if (put) while (i < NW) put(p[0], p[1], p[2], i++); return len; };
    let lo = .01, hi = m.N * 3 + 3; for (let i = 0; i < 22; i++) { const t = (lo + hi) / 2; lay(t) < L / SLACK ? lo = t : hi = t; }
    lay(lo, (x, y, z, i) => { X[i * 3] = O[i * 3] = x; X[i * 3 + 1] = O[i * 3 + 1] = y; X[i * 3 + 2] = O[i * 3 + 2] = z; });
    touch.fill(0); touch[0] = 1; steps = 0;
  }
  function collide(i) {
    const a = i * 3, c = cellOf(X[a], X[a + 1], X[a + 2]), list = c < 0 ? null : grid[c]; if (!list) return;
    for (const id of list) { const g = pegs[id], wx = X[a] - g[0], wy = X[a + 1] - g[1], wz = X[a + 2] - g[2]; let t = wx * g[3] + wy * g[4] + wz * g[5]; t = t < 0 ? 0 : t > g[6] ? g[6] : t;
      let nx = wx - g[3] * t, ny = wy - g[4] * t, nz = wz - g[5] * t; const d = Math.hypot(nx, ny, nz); if (d >= PEG || d < 1e-6) continue; const k = (PEG - d) / d; X[a] += nx * k; X[a + 1] += ny * k; X[a + 2] += nz * k; if (steps > 2 && ny / d > .2) { touch[i] = 1; O[a] = X[a]; O[a + 1] = X[a + 1]; O[a + 2] = X[a + 2]; return; } }
  }
  function step() {
    for (let i = 1; i < NW; i++) if (!touch[i]) for (let k = 0; k < 3; k++) { const a = i * 3 + k; let v = (X[a] - O[a]) * .965; if (k === 1) v -= .0035; v = Math.max(-.045, Math.min(.045, v)); O[a] = X[a]; X[a] += v; }
    for (let q = 0; q < 22; q++) {
      for (let i = 0; i < NW - 1; i++) { const a = i * 3, b = a + 3, dx = X[b] - X[a], dy = X[b + 1] - X[a + 1], dz = X[b + 2] - X[a + 2], l = Math.hypot(dx, dy, dz) || 1e-6, p = !touch[i], n = !touch[i + 1]; if (!p && !n) continue; const f = (l - GAP) / l / (p + n); if (p) { X[a] += dx * f; X[a + 1] += dy * f; X[a + 2] += dz * f; } if (n) { X[b] -= dx * f; X[b + 1] -= dy * f; X[b + 2] -= dz * f; } }
      if (q % 4 === 0) for (let i = 0; i < NW - 2; i++) { const a = i * 3, b = a + 6, dx = X[b] - X[a], dy = X[b + 1] - X[a + 1], dz = X[b + 2] - X[a + 2], l = Math.hypot(dx, dy, dz) || 1e-6; if (l > GAP * 1.7) continue; const f = (l - GAP * 1.7) / l * .18; if (!touch[i]) { X[a] += dx * f; X[a + 1] += dy * f; X[a + 2] += dz * f; } if (!touch[i + 2]) { X[b] -= dx * f; X[b + 1] -= dy * f; X[b + 2] -= dz * f; } } // wire resists kinks
      if (q % 3 === 1) for (let i = 1; i < NW; i++) if (!touch[i]) { collide(i); if (X[i * 3 + 1] < .03) X[i * 3 + 1] = .03; }
    }
    // Where the wire is pulled tight it slips through the branch instead of stretching.
    for (let i = 1; i < NW - 1; i++) if (touch[i]) { const a = i * 3, far = b => Math.hypot(X[b] - X[a], X[b + 1] - X[a + 1], X[b + 2] - X[a + 2]) > GAP * 1.03; if (far(a - 3) || far(a + 3)) { touch[i] = 0; for (let k = 0; k < 3; k++) O[a + k] = X[a + k]; } }
    steps++;
  }

  const wireGeo = new THREE.BufferGeometry(), wire = new THREE.Line(wireGeo, new THREE.LineBasicMaterial({ vertexColors: true })), cordGeo = new THREE.BufferGeometry(), cord = new THREE.LineSegments(cordGeo, new THREE.LineBasicMaterial({ color: 0x8a8068 })); // cord: wire reserved off the tree
  const bulbs = new THREE.BufferGeometry();
  const bulbMat = new THREE.ShaderMaterial({ uniforms: { uPx: { value: 1 }, uMin: { value: 8 }, uTime: shared.uTime }, transparent: true, depthWrite: false, premultipliedAlpha: true, blending: THREE.AdditiveBlending,
    vertexShader: TWINKLE + `attribute vec4 aBeat; attribute vec3 aColor; varying vec3 vC; uniform float uPx, uMin; void main(){ float l = level(aBeat); vC = aColor * min(l, 1.15); vec4 v = viewMatrix * vec4(position, 1.); v.z += .14; gl_PointSize = max(uMin, uPx / -v.z) * (.7 + .3 * l); gl_Position = projectionMatrix * v; }`,
    fragmentShader: `varying vec3 vC; void main(){ float d = length(gl_PointCoord - .5) * 2.; if (d > 1.) discard; float core = smoothstep(.2, .1, d), glow = pow(1. - d, 3.) * .5; gl_FragColor = vec4(vC * glow * 1.2 + min(vec3(1.), vC + .42 * max(vC.r, max(vC.g, vC.b))) * core, 0.); }` });
  const points = new THREE.Points(bulbs, bulbMat); for (const o of [wire, cord, points]) { o.frustumCulled = false; scene.add(o); }
  let bulbPos, bulbCol, bulbBeat, colors = [];

  // A new length of wire: M is the planner's model, in real feet.
  function setWire(model) {
    m = model; off = m.resAt === 'apex' ? m.res : 0; L = m.usable / scale; GAP = Math.max(1 / 12, L / 2400); NW = Math.max(3, Math.round(L / GAP) + 1); GAP = L / (NW - 1);
    X = new Float32Array(NW * 3); O = new Float32Array(NW * 3); touch = new Uint8Array(NW);
    const wa = new THREE.BufferAttribute(X, 3); wa.setUsage(THREE.DynamicDrawUsage); wireGeo.dispose(); wireGeo.setAttribute('position', wa); wireGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(NW * 3), 3));
    const c = []; for (let j = 0; j + 1 < m.wire.n; j++) if (!m.wire.on[j] && !m.wire.on[j + 1]) for (const q of [j, j + 1]) c.push(m.wire.x[q] / scale, m.wire.y[q] / scale, m.wire.z[q] / scale);
    cordGeo.dispose(); cordGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(c), 3)); cord.visible = c.length > 0;
    const n = m.bulbs.length; bulbs.dispose(); bulbPos = new THREE.BufferAttribute(new Float32Array(n * 3), 3); bulbCol = new THREE.BufferAttribute(new Float32Array(n * 3), 3);
    bulbPos.setUsage(THREE.DynamicDrawUsage); bulbs.setAttribute('position', bulbPos); bulbs.setAttribute('aColor', bulbCol); bulbBeat = new THREE.BufferAttribute(new Float32Array(n * 4).fill(1), 4); bulbs.setAttribute('aBeat', bulbBeat);
    hang(); if (colors.length === n) recolor(); follow(true);
  }
  function node(u) { const t = Math.max(0, Math.min(NW - 1.001, (u - off) / scale / GAP)), i = t | 0, k = t - i; return [0, 1, 2].map(c => X[i * 3 + c] * (1 - k) + X[i * 3 + 3 + c] * k); }
  function follow(relight) { // move the bulbs with the wire; now and then, relight the needles around them
    m.bulbs.forEach((b, i) => bulbPos.array.set(b.on ? node(b.u) : [b.x / scale, b.y / scale, b.z / scale], i * 3));
    bulbPos.needsUpdate = wireGeo.attributes.position.needsUpdate = true; if (!relight || colors.length !== m.bulbs.length) return;
    const S = .5, near = new Map(), at = v => Math.floor(v / S), key = (i, j, k) => (i + 200) * 1e6 + (j + 9) * 1e3 + k + 200, p = bulbPos.array;
    for (let i = 0; i < bulbPos.count; i++) { const k = key(at(p[i * 3]), at(p[i * 3 + 1]), at(p[i * 3 + 2])); near.has(k) ? near.get(k).push(i) : near.set(k, [i]); }
    tree.forEach((q, n) => { const e = q[6] * .6, x = q[0] + q[3] * e, y = q[1] + q[4] * e, z = q[2] + q[5] * e; let r = 0, g = 0, b = 0, most = 0, who = -1;
      for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (let k = -1; k < 2; k++) { const l = near.get(key(at(x) + i, at(y) + j, at(z) + k)); if (l) for (const a of l) { const d = (p[a * 3] - x) ** 2 + (p[a * 3 + 1] - y) ** 2 + (p[a * 3 + 2] - z) ** 2; if (d < .25) { const w = (1 - d * 4) ** 2 / (1 + d * 40), c = colors[a]; if (w > most) { most = w; who = a; } r += w * c[0]; g += w * c[1]; b += w * c[2]; } } }
      const top = Math.max(r, g, b, 1.3) / 1.3, c = who < 0 ? [0, 0, 0] : colors[who].map(v => v * most);
      lit.array.set(c.map(v => v / top), n * 3); rest.array.set([(r - c[0]) / top, (g - c[1]) / top, (b - c[2]) / top], n * 3); if (who >= 0) beat.array.set(look.twinkle[who], n * 4); });
    lit.needsUpdate = rest.needsUpdate = beat.needsUpdate = true;
  }
  let look = null;
  function recolor() {
    look.bulbs.forEach((c, i) => bulbCol.array.set(c.map(v => v / 255), i * 3)); bulbCol.needsUpdate = true; look.twinkle.forEach((w, i) => bulbBeat.array.set(w, i * 4)); bulbBeat.needsUpdate = true;
    const w = wireGeo.attributes.color, per = m.Ls + m.conn;
    for (let i = 0; i < NW; i++) { const u = off + i * GAP * scale, s = Math.min(m.n - 1, Math.floor(u / per)), q = u - s * per; w.array.set(look.wire(s, q >= m.lead && q <= m.lead + m.spanPer).map(lin), i * 3); }
    w.needsUpdate = true; floorMat.uniforms.uC.value.set(...look.floor.map(v => v / 255));
  }

  const api = {
    ready: false, onchange() {},
    get settled() { return steps >= STEPS; },
    setTree(seed, full, height, radius) {
      const area = Math.PI * radius * Math.hypot(radius, height);
      scale = Math.max(Math.min(1, height / 5, radius / 1.3), Math.sqrt(area / 110));
      H = HO = height / scale; R = radius / scale; HI = H - Math.min(.95, .16 * H); RI = R - Math.min(.42, .24 * R);
      shared.uCone.value = [RI, HI]; floorMat.uniforms.uR.value = Math.max(R * 2.8, H * .65); floorMat.uniforms.uTree.value = R; build(seed, full);
    },
    setWire,
    // bulbs: a color for each bulb; twinkle: [period, offset, attack, decay] for each; wire(string, lit): the color of a stretch of wire; floor: the glow under the tree
    setLook(l) { look = l; colors = l.bulbs.map(c => c.map(lin)); if (m && colors.length === m.bulbs.length) { recolor(); follow(true); } },
    showLights(on) { wire.visible = points.visible = on; cord.visible = on && cordGeo.attributes.position && cordGeo.attributes.position.count > 0; if (!on) { lit.array.fill(0); rest.array.fill(0); lit.needsUpdate = rest.needsUpdate = true; } },
    tick(n) { for (let i = 0; i < n && steps < STEPS; i++) step(); follow(steps % 12 < n || steps >= STEPS); },
    point(u) { return node(u).map(v => v * scale); },
    // Where the settled wire passes the side facing `phi`, nearest the middle: two points one turn apart, in real feet.
    gap(phi) {
      const TAU = 2 * Math.PI, cross = []; let th = 0, last = null, start = null;
      for (let i = 0; i < NW; i += 2) { const a = Math.PI / 2 - Math.atan2(X[i * 3 + 2], X[i * 3]); if (last === null) { last = a; th = start = a; continue; } let d = (a - last) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; const n = th + d, t = Math.PI / 2 - phi, k = Math.floor((n - t) / TAU); if (k > Math.floor((th - t) / TAU) && k > (cross.length ? cross[cross.length - 1].k : -1e9)) cross.push({ k, p: [X[i * 3] * scale, X[i * 3 + 1] * scale, X[i * 3 + 2] * scale] }); th = n; last = a; }
      let best = null; for (let i = 0; i + 1 < cross.length; i++) { const y = (cross[i].p[1] + cross[i + 1].p[1]) / 2, e = Math.abs(y - H * scale * .42); if (!best || e < best.e) best = { e, a: cross[i].p, b: cross[i + 1].p }; }
      return best && Object.assign(best, { turns: (th - start) / TAU });
    },
    // Average spacing and the height where each string ends, in real feet, read off the settled wire.
    measure() {
      let th = 0, last = null; for (let i = 0; i < NW; i++) { const a = Math.atan2(X[i * 3 + 2], X[i * 3]); if (last !== null) { let d = (last - a) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; th += d; } last = a; }
      const e = NW * 3 - 3, run = Math.hypot(X[1] - X[e + 1], Math.hypot(X[e], X[e + 2]) - Math.hypot(X[0], X[2])) * scale, turns = Math.max(.1, th / 2 / Math.PI);
      let len = 0; for (let i = 0; i < NW - 1; i++) len += Math.hypot(X[i * 3 + 3] - X[i * 3], X[i * 3 + 4] - X[i * 3 + 1], X[i * 3 + 5] - X[i * 3 + 2]);
      const past = m.resAt === 'base' ? m.joints.findIndex(j => !j.on) : -1, foot = past < 0 ? m.n - 1 : past;
      return { turns, spacing: run / turns, stretch: len / L - 1, low: Math.min(...Array.from({ length: NW }, (_, i) => X[i * 3 + 1])) * scale, twigs: tree.length, scale, ends: Array.from({ length: m.n }, (_, i) => i === foot ? X[e + 1] * scale : i < m.n - 1 && m.joints[i].on ? node(m.joints[i].u)[1] * scale : null) };
    },
    resize(w, h, ratio) { gl.setPixelRatio(Math.min(2, ratio)); gl.setSize(w, h, false); },
    // C is the planner's camera, so both canvases line up exactly.
    render(C, w, h, time) { // time: seconds to twinkle by, or -1
      shared.uTime.value = time;
      cam.aspect = w / h; cam.position.set(C.px / scale, C.py / scale, C.pz / scale); cam.up.set(0, 1, 0); cam.lookAt(C.tx / scale, C.ty / scale, C.tz / scale);
      cam.setViewOffset(w, h, w / 2 - C.cx, h / 2 - C.cy, w, h); const r = gl.getPixelRatio(); bulbMat.uniforms.uPx.value = .34 / scale * C.F * r; bulbMat.uniforms.uMin.value = 9 * r * Math.min(1, Math.sqrt(700 / m.bulbs.length));
      gl.render(scene, cam);
    }
  };
  canvas.addEventListener('webglcontextrestored', () => api.onchange());
  return api;
}
return { create, encode, decode };
})();
