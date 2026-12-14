/*
 * The hero's mini excavator, PC20MR-class, built in three.js.
 * It swings toward the pointer and reaches its bucket out to the ground there; a click digs.
 * Night: moonlight from above, two work lamps that switch on when the page opens, visible beams and dust drifting through them.
 * Units are metres, the machine faces +X, its left side (the cab) is -Z.
 */
import * as THREE from 'three';
import { RoomEnvironment } from './vendor/three/RoomEnvironment.js';
import { RoundedBoxGeometry } from './vendor/three/RoundedBoxGeometry.js';

const stage = document.getElementById('excStage');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* Without WebGL the hero shows the photo that sits in the stage. */
function fallback() { stage?.classList.add('failed'); }

let renderer;
try {
  if (!stage) throw new Error('no stage');
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
} catch (e) { fallback(); }

if (renderer) build();

function build() {
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.1;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.setAttribute('aria-hidden', 'true');
  stage.prepend(renderer.domElement);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.16;

  const camera = new THREE.PerspectiveCamera(24.5, 5 / 4, 0.1, 60);
  const LOOK = new THREE.Vector3(1.2, 0.85, 0.2);
  camera.position.set(4.6, 3.4, -8.6);
  camera.lookAt(LOOK);

  /* ---------- light ---------- */
  scene.add(new THREE.HemisphereLight(0x8ea4cc, 0x17120a, 0.32));
  const sun = new THREE.DirectionalLight(0xa9bde0, 0.75);
  sun.position.set(1.5, 7, -5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -4; sun.shadow.camera.right = 4;
  sun.shadow.camera.top = 4; sun.shadow.camera.bottom = -4;
  sun.shadow.camera.near = 1; sun.shadow.camera.far = 20;
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02;
  sun.shadow.radius = 4;
  scene.add(sun);
  const rim = new THREE.DirectionalLight(0xc2d2f0, 1.1);
  rim.position.set(-5, 3, 4);
  scene.add(rim);

  /* ---------- materials ---------- */
  const paint = new THREE.MeshPhysicalMaterial({ color: '#f7cf00', roughness: 0.38, metalness: 0.04, clearcoat: 0.55, clearcoatRoughness: 0.2 });
  const dark = new THREE.MeshPhysicalMaterial({ color: '#26282b', roughness: 0.62, metalness: 0.2, clearcoat: 0.12, clearcoatRoughness: 0.5 });
  const iron = new THREE.MeshStandardMaterial({ color: '#3a3d41', roughness: 0.62, metalness: 0.55 });
  const rubber = new THREE.MeshStandardMaterial({ color: '#17181a', roughness: 0.92, metalness: 0 });
  const chrome = new THREE.MeshStandardMaterial({ color: '#f2f2f2', roughness: 0.08, metalness: 1 });
  const glass = new THREE.MeshPhysicalMaterial({ color: '#1c2b35', roughness: 0.03, metalness: 0.15, clearcoat: 1, clearcoatRoughness: 0.02, transparent: true, opacity: 0.62, depthWrite: false });
  const hoseM = new THREE.MeshStandardMaterial({ color: '#101012', roughness: 0.65 });
  const lamp = new THREE.MeshStandardMaterial({ color: '#fffbe6', emissive: '#ffe7a0', emissiveIntensity: 0.1, roughness: 0.1 });

  const mesh = (geo, mat, parent) => {
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = true; m.receiveShadow = true;
    if (parent) parent.add(m);
    return m;
  };
  const rbox = (w, h, d, r, mat, parent, x = 0, y = 0, z = 0) => {
    const m = mesh(new RoundedBoxGeometry(w, h, d, 4, Math.min(r, w / 2, h / 2, d / 2)), mat, parent);
    m.position.set(x, y, z);
    return m;
  };
  /** A shape drawn in plan (sx = x, sy = -z), stood up between y0 and y1. */
  const plan = (shape, y0, y1, mat, parent, bevel = 0.025) => {
    const g = new THREE.ExtrudeGeometry(shape, { depth: y1 - y0 - bevel * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3, curveSegments: 40 });
    g.rotateX(-Math.PI / 2);
    g.translate(0, y0 + bevel, 0);
    return mesh(g, mat, parent);
  };
  /** A shape drawn in side view (x, y), given depth d centred on z. */
  const side = (shape, d, mat, parent, bevel = 0.012) => {
    const g = new THREE.ExtrudeGeometry(shape, { depth: d - bevel * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 24 });
    g.translate(0, 0, -d / 2 + bevel);
    return mesh(g, mat, parent);
  };
  const cyl = (r, len, mat, parent, seg = 28) => mesh(new THREE.CylinderGeometry(r, r, len, seg), mat, parent);

  const machine = new THREE.Group();
  scene.add(machine);

  /* ---------- ground: a shadow catcher and a soft contact shade ---------- */
  const radial = (stops) => {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const x = c.getContext('2d'), g = x.createRadialGradient(128, 128, 0, 128, 128, 128);
    for (const [o, col] of stops) g.addColorStop(o, col);
    x.fillStyle = g; x.fillRect(0, 0, 256, 256);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  const ground = new THREE.Mesh(new THREE.CircleGeometry(3.3, 64), new THREE.MeshStandardMaterial({ color: '#4a3c2a', roughness: 0.95, metalness: 0, transparent: true, alphaMap: radial([[0, '#fff'], [0.35, '#bbb'], [0.75, '#333'], [1, '#000']]), depthWrite: false }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(1.4, 0, 0.1);
  ground.receiveShadow = true;
  scene.add(ground);
  const contact = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 2.6), new THREE.MeshBasicMaterial({ map: radial([[0, 'rgba(20,16,0,0.55)'], [0.55, 'rgba(20,16,0,0.22)'], [1, 'rgba(20,16,0,0)']]), transparent: true, depthWrite: false }));
  contact.rotation.x = -Math.PI / 2; contact.position.y = 0.002;
  scene.add(contact);
  const soil = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9), new THREE.MeshBasicMaterial({ map: radial([[0, 'rgba(92,64,28,0.75)'], [0.45, 'rgba(110,80,36,0.45)'], [1, 'rgba(110,80,36,0)']]), transparent: true, depthWrite: false, opacity: 0 }));
  soil.rotation.x = -Math.PI / 2; soil.position.y = 0.004;
  scene.add(soil);

  /* ---------- undercarriage ---------- */
  const under = new THREE.Group();
  machine.add(under);
  const TR = 0.21, TX = 0.74, TW = 0.25, GAUGE = 0.57;
  const stadium = (r, path = new THREE.Shape()) => {
    path.moveTo(-TX, TR - r);
    path.lineTo(TX, TR - r);
    path.absarc(TX, TR, r, -Math.PI / 2, Math.PI / 2, false);
    path.lineTo(-TX, TR + r);
    path.absarc(-TX, TR, r, Math.PI / 2, Math.PI * 1.5, false);
    return path;
  };
  const trackRing = stadium(TR);
  trackRing.holes.push(stadium(TR - 0.045, new THREE.Path()));
  // lugs: cross bars along the outside of the belt
  const perim = 4 * TX + 2 * Math.PI * TR, LUGS = Math.round(perim / 0.082);
  const at = (s) => {
    s = ((s % perim) + perim) % perim;
    if (s < 2 * TX) return [TX - s, TR + TR, Math.PI];
    s -= 2 * TX;
    if (s < Math.PI * TR) { const a = Math.PI / 2 + s / TR; return [-TX + Math.cos(a) * TR, TR + Math.sin(a) * TR, a + Math.PI / 2]; }
    s -= Math.PI * TR;
    if (s < 2 * TX) return [-TX + s, 0, 0];
    s -= 2 * TX;
    const a = -Math.PI / 2 + s / TR; return [TX + Math.cos(a) * TR, TR + Math.sin(a) * TR, a + Math.PI / 2];
  };
  const lugGeo = new RoundedBoxGeometry(0.042, 0.022, TW - 0.02, 2, 0.008);
  for (const sz of [-1, 1]) {
    const t = new THREE.Group(); t.position.z = sz * GAUGE; under.add(t);
    side(trackRing, TW, rubber, t, 0.01);
    const lugs = new THREE.InstancedMesh(lugGeo, rubber, LUGS);
    lugs.castShadow = true; lugs.receiveShadow = true;
    const o = new THREE.Object3D();
    for (let i = 0; i < LUGS; i++) {
      const [x, y, a] = at((i / LUGS) * perim);
      const nx = Math.cos(a - Math.PI / 2), ny = Math.sin(a - Math.PI / 2);
      o.position.set(x + nx * 0.008, y + ny * 0.008, 0);
      o.rotation.set(0, 0, a);
      o.updateMatrix(); lugs.setMatrixAt(i, o.matrix);
    }
    t.add(lugs);
    rbox(1.42, 0.2, 0.16, 0.03, dark, t, 0, 0.23, 0);
    for (const x of [-TX, TX]) {
      const w = cyl(0.158, 0.17, iron, t, 36); w.rotation.x = Math.PI / 2; w.position.set(x, TR, 0);
      const hub = cyl(0.07, 0.2, dark, t); hub.rotation.x = Math.PI / 2; hub.position.set(x, TR, 0);
    }
    for (const x of [-0.36, 0, 0.36]) { const r = cyl(0.055, 0.17, iron, t); r.rotation.x = Math.PI / 2; r.position.set(x, 0.1, 0); }
  }
  rbox(1.0, 0.18, 2 * GAUGE - 0.1, 0.03, dark, under, 0, 0.3, 0);
  const ring = cyl(0.46, 0.08, iron, under, 48); ring.position.y = 0.43;
  // blade, with its arms and ram
  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(0, 0); bladeShape.quadraticCurveTo(-0.1, 0.15, -0.01, 0.31); bladeShape.lineTo(0.035, 0.31); bladeShape.quadraticCurveTo(-0.05, 0.15, 0.04, 0); bladeShape.closePath();
  const blade = side(bladeShape, 1.39, dark, under, 0.008); blade.position.set(1.08, 0.02, 0);
  for (const z of [-0.42, 0.42]) rbox(0.5, 0.09, 0.08, 0.02, dark, under, 0.83, 0.2, z).rotation.z = -0.12;
  const bRam = cyl(0.028, 0.34, chrome, under); bRam.rotation.z = Math.PI / 2 - 0.5; bRam.position.set(0.86, 0.34, 0);

  /* ---------- upper structure ---------- */
  const upper = new THREE.Group();
  machine.add(upper);
  const R = 0.72, HALF = 0.69, xs = -Math.sqrt(R * R - HALF * HALF);
  const a1 = Math.atan2(HALF, xs), a2 = Math.atan2(-HALF, xs) + Math.PI * 2;
  const deckShape = new THREE.Shape();
  deckShape.moveTo(xs, -HALF); deckShape.lineTo(0.56, -HALF); deckShape.quadraticCurveTo(0.64, -HALF, 0.64, -HALF + 0.08);
  deckShape.lineTo(0.64, HALF - 0.08); deckShape.quadraticCurveTo(0.64, HALF, 0.56, HALF); deckShape.lineTo(xs, HALF);
  deckShape.absarc(0, 0, R, a1, a2, false);
  plan(deckShape, 0.47, 0.8, paint, upper);
  const tail = (r, x0) => {
    const s = new THREE.Shape(), h = Math.sqrt(r * r - x0 * x0);
    s.moveTo(x0, h); s.absarc(0, 0, r, Math.atan2(h, x0), Math.atan2(-h, x0) + Math.PI * 2, false); s.lineTo(x0, h);
    return s;
  };
  plan(tail(R + 0.012, -0.2), 0.46, 0.66, dark, upper, 0.02);
  plan(tail(R - 0.01, -0.3), 0.78, 1.12, paint, upper, 0.05);
  rbox(0.62, 0.34, 0.46, 0.06, paint, upper, 0.18, 0.95, 0.43);
  // engine grille on the right flank of the hood
  for (let i = 0; i < 5; i++) rbox(0.3, 0.018, 0.014, 0.006, dark, upper, -0.38, 0.88 + i * 0.048, -0.61).rotation.y = 0.62;
  // cab: dark frame, wide glass, a roof that overhangs
  const CAB = { x: 0.16, z: -0.25, w: 0.98, d: 0.86, y0: 0.8, h: 1.46 };
  const cab = new THREE.Group(); cab.position.set(CAB.x, CAB.y0, CAB.z); upper.add(cab);
  rbox(CAB.w, CAB.h, CAB.d, 0.07, dark, cab, 0, CAB.h / 2, 0);
  rbox(CAB.w + 0.06, 0.07, CAB.d + 0.06, 0.03, dark, cab, 0.0, CAB.h + 0.02, 0);
  const pane = (w, h, x, y, z, ry) => { const p = mesh(new RoundedBoxGeometry(w, h, 0.012, 2, 0.006), glass, cab); p.position.set(x, y, z); p.rotation.y = ry; p.castShadow = false; return p; };
  pane(CAB.d - 0.14, CAB.h * 0.72, CAB.w / 2 + 0.004, CAB.h * 0.56, 0, Math.PI / 2);          // front
  pane(CAB.w * 0.56, CAB.h * 0.78, 0.12, CAB.h * 0.52, -CAB.d / 2 - 0.004, 0);               // door
  pane(CAB.w * 0.28, CAB.h * 0.45, -0.34, CAB.h * 0.7, -CAB.d / 2 - 0.004, 0);               // rear quarter
  pane(CAB.w * 0.78, CAB.h * 0.5, 0.04, CAB.h * 0.68, CAB.d / 2 + 0.004, 0);                 // right side
  pane(CAB.d - 0.2, CAB.h * 0.42, -CAB.w / 2 - 0.004, CAB.h * 0.7, 0, Math.PI / 2);         // rear
  rbox(0.02, CAB.h * 0.8, 0.02, 0.008, dark, cab, CAB.w * 0.42, CAB.h * 0.52, -CAB.d / 2 - 0.012); // door post
  rbox(0.1, 0.022, 0.03, 0.01, chrome, cab, 0.33, CAB.h * 0.48, -CAB.d / 2 - 0.022);         // handle
  // seat and controls, seen through the glass
  rbox(0.36, 0.46, 0.42, 0.06, iron, cab, -0.15, 0.5, 0);
  rbox(0.32, 0.1, 0.46, 0.04, iron, cab, -0.02, 0.32, 0);
  // mirror and lamp
  const stalk = cyl(0.01, 0.34, dark, cab); stalk.rotation.z = Math.PI / 2; stalk.position.set(CAB.w / 2 + 0.15, CAB.h * 0.82, -CAB.d / 2 + 0.03);
  rbox(0.02, 0.17, 0.12, 0.01, dark, cab, CAB.w / 2 + 0.31, CAB.h * 0.78, -CAB.d / 2 + 0.03);
  const lampG = new THREE.Group(); lampG.position.set(CAB.w / 2 + 0.02, CAB.h - 0.04, CAB.d / 2 - 0.12); cab.add(lampG);
  rbox(0.08, 0.09, 0.12, 0.02, dark, lampG);
  rbox(0.012, 0.07, 0.1, 0.005, lamp, lampG, 0.042, 0, 0);

  /* ---------- the front: swing bracket, boom, arm, bucket ---------- */
  const BX = 0.78, BY = 0.84, Z0 = 0.22;
  rbox(0.34, 0.42, 0.3, 0.04, paint, upper, 0.66, 0.68, Z0);
  const front = new THREE.Group(); front.position.set(BX, BY, Z0); upper.add(front);
  const pin = (r, len, parent, x = 0, y = 0) => { const p = cyl(r, len, chrome, parent, 20); p.rotation.x = Math.PI / 2; p.position.set(x, y, 0); return p; };
  pin(0.045, 0.32, front);

  const L1 = 1.72, L2 = 1.04;
  const boom = new THREE.Group(); front.add(boom);
  const boomShape = new THREE.Shape();
  boomShape.moveTo(-0.07, -0.08); boomShape.quadraticCurveTo(-0.13, 0.06, 0.0, 0.1);
  boomShape.lineTo(0.66, 0.36); boomShape.quadraticCurveTo(0.78, 0.4, 0.86, 0.33);
  boomShape.lineTo(L1 + 0.02, 0.08); boomShape.quadraticCurveTo(L1 + 0.1, 0.0, L1 + 0.02, -0.07);
  boomShape.lineTo(0.82, 0.16); boomShape.quadraticCurveTo(0.72, 0.2, 0.62, 0.16); boomShape.lineTo(0.08, -0.1); boomShape.quadraticCurveTo(0.0, -0.13, -0.07, -0.08);
  side(boomShape, 0.15, paint, boom, 0.018);
  pin(0.04, 0.2, boom, L1, 0);
  pin(0.032, 0.2, boom, 0.52, 0.11);
  pin(0.03, 0.2, boom, 0.72, 0.38);
  // hoses along the top of the boom
  for (const dz of [-0.045, 0.045]) {
    const c = new THREE.CatmullRomCurve3([new THREE.Vector3(-0.05, 0.14, dz), new THREE.Vector3(0.4, 0.33, dz), new THREE.Vector3(0.8, 0.44, dz), new THREE.Vector3(1.2, 0.3, dz), new THREE.Vector3(L1 - 0.12, 0.14, dz)]);
    mesh(new THREE.TubeGeometry(c, 48, 0.014, 10), hoseM, boom);
  }
  const workLamp = new THREE.Group(); workLamp.position.set(0.86, 0.42, -0.08); boom.add(workLamp);
  rbox(0.07, 0.08, 0.1, 0.02, dark, workLamp);
  rbox(0.01, 0.06, 0.08, 0.004, lamp, workLamp, 0.036, 0, 0);

  const arm = new THREE.Group(); arm.position.set(L1, 0, 0); boom.add(arm);
  const armShape = new THREE.Shape();
  armShape.moveTo(-0.26, 0.2); armShape.quadraticCurveTo(-0.3, 0.26, -0.22, 0.27); armShape.lineTo(-0.12, 0.22);
  armShape.lineTo(0.2, 0.1); armShape.lineTo(L2 - 0.02, 0.05); armShape.quadraticCurveTo(L2 + 0.07, 0.0, L2 - 0.02, -0.05);
  armShape.lineTo(0.16, -0.1); armShape.quadraticCurveTo(-0.06, -0.12, -0.12, -0.04); armShape.lineTo(-0.26, 0.2);
  side(armShape, 0.12, paint, arm, 0.016);
  pin(0.036, 0.18, arm, L2, 0);
  pin(0.028, 0.16, arm, -0.22, 0.22);
  pin(0.026, 0.16, arm, 0.1, 0.12);

  const bucket = new THREE.Group(); bucket.position.set(L2, 0, 0); arm.add(bucket);
  const BW = 0.42;
  const shell = new THREE.Shape();
  shell.moveTo(0.02, 0.06); shell.quadraticCurveTo(-0.24, -0.2, 0.34, -0.44); shell.lineTo(0.36, -0.4);
  shell.quadraticCurveTo(-0.15, -0.2, 0.1, 0.05); shell.closePath();
  side(shell, BW, iron, bucket, 0.008);
  const plate = new THREE.Shape();
  plate.moveTo(0.02, 0.06); plate.quadraticCurveTo(-0.24, -0.2, 0.34, -0.44); plate.lineTo(0.2, -0.12); plate.lineTo(0.14, 0.08); plate.closePath();
  for (const z of [-BW / 2 + 0.006, BW / 2 - 0.006]) { const p = side(plate, 0.014, iron, bucket, 0.003); p.position.z = z; }
  rbox(0.12, 0.08, 0.1, 0.02, iron, bucket, 0.07, 0.07, 0);
  const tip = new THREE.Vector3(0.35, -0.43, 0);
  for (let i = 0; i < 4; i++) {
    const t = mesh(new THREE.ConeGeometry(0.022, 0.09, 4), dark, bucket);
    t.position.set(tip.x + 0.03, tip.y - 0.025, -BW / 2 + 0.06 + i * ((BW - 0.12) / 3));
    t.rotation.z = -Math.PI / 2 - 0.85; t.rotation.y = Math.PI / 4;
  }

  /* ---------- hydraulic rams ---------- */
  const rams = [];
  const ram = (rB, rR, barrelMat) => {
    const g = new THREE.Group(); front.add(g);
    const barrel = cyl(rB, 1, barrelMat, g); barrel.geometry.translate(0, 0.5, 0);
    const rod = cyl(rR, 1, chrome, g); rod.geometry.translate(0, 0.5, 0);
    const r = { g, barrel, rod };
    rams.push(r);
    return r;
  };
  const boomRam = ram(0.05, 0.028, paint), armRam = ram(0.045, 0.026, paint), bucketRam = ram(0.038, 0.022, paint);
  const up = new THREE.Vector3(0, 1, 0), tmp = new THREE.Vector3();
  const setRam = (r, A, B, barrelLen) => {
    tmp.subVectors(B, A); const len = tmp.length();
    r.g.position.copy(A);
    r.g.quaternion.setFromUnitVectors(up, tmp.normalize());
    const bl = Math.min(barrelLen, len - 0.06);
    r.barrel.scale.set(1, bl, 1);
    r.rod.position.y = bl - 0.02; r.rod.scale.set(1, Math.max(0.02, len - bl + 0.02), 1);
  };
  const inFront = (obj, x, y) => { const v = new THREE.Vector3(x, y, 0); obj.localToWorld(v); return front.worldToLocal(v); };

  /* ---------- night: work lamps, beams, glow and dust ---------- */
  const glowTex = radial([[0, 'rgba(255,236,170,1)'], [0.25, 'rgba(255,214,110,0.55)'], [1, 'rgba(255,200,80,0)']]);
  const beamMat = new THREE.ShaderMaterial({
    uniforms: { uOn: { value: 0 }, uColor: { value: new THREE.Color('#ffd98a') } },
    vertexShader: `varying float vT; varying vec3 vN; varying vec3 vV;
      void main(){ vT = uv.y; vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform float uOn; uniform vec3 uColor; varying float vT; varying vec3 vN; varying vec3 vV;
      void main(){ float edge = pow(abs(dot(normalize(vN), normalize(vV))), 2.2); float a = pow(vT, 2.0) * edge * 0.42 * uOn; gl_FragColor = vec4(uColor * a, a); }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  });
  const lamps = [];
  const workLight = (group, aimAt, power, len, spread, shadow) => {
    const L = new THREE.SpotLight(0xffd88a, 0, 10, spread, 0.6, 1.4);
    L.position.set(0.05, 0, 0);
    L.target.position.copy(aimAt);
    group.add(L, L.target);
    if (shadow) { L.castShadow = true; L.shadow.mapSize.set(1024, 1024); L.shadow.bias = -0.0006; L.shadow.normalBias = 0.02; }
    const dir = aimAt.clone().normalize();
    const g = new THREE.CylinderGeometry(0.035, Math.tan(spread) * len, len, 40, 1, true);
    g.translate(0, -len / 2, 0); g.rotateZ(Math.PI / 2);
    const beam = new THREE.Mesh(g, beamMat);
    beam.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), dir);
    beam.position.x = 0.05; beam.renderOrder = 2;
    group.add(beam);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }));
    glow.scale.setScalar(0.42); glow.position.x = 0.06; glow.renderOrder = 3;
    group.add(glow);
    lamps.push({ group, L, glow, power, dir, wp: new THREE.Vector3(), wd: new THREE.Vector3() });
  };
  workLight(workLamp, new THREE.Vector3(2.2, -1.35, 0.1), 70, 3.0, 0.38, true);
  workLight(lampG, new THREE.Vector3(2.6, -1.9, 0.6), 55, 3.4, 0.42, false);

  const DUST = 340;
  const dPos = new Float32Array(DUST * 3), dSeed = new Float32Array(DUST);
  for (let i = 0; i < DUST; i++) {
    dPos[i * 3] = -0.4 + Math.random() * 4.4; dPos[i * 3 + 1] = Math.random() * 2.6; dPos[i * 3 + 2] = -2.2 + Math.random() * 3.8;
    dSeed[i] = Math.random();
  }
  const dGeo = new THREE.BufferGeometry();
  dGeo.setAttribute('position', new THREE.BufferAttribute(dPos, 3));
  dGeo.setAttribute('aSeed', new THREE.BufferAttribute(dSeed, 1));
  const dustMat = new THREE.ShaderMaterial({
    uniforms: { uOn: { value: 0 }, uTime: { value: 0 }, uSize: { value: 40 }, uL0: { value: new THREE.Vector3() }, uD0: { value: new THREE.Vector3(1, 0, 0) }, uL1: { value: new THREE.Vector3() }, uD1: { value: new THREE.Vector3(1, 0, 0) } },
    vertexShader: `uniform float uOn, uTime, uSize; uniform vec3 uL0, uD0, uL1, uD1; attribute float aSeed; varying float vB;
      float lit(vec3 p, vec3 L, vec3 D){ vec3 v = p - L; float d = max(length(v), 0.001); return smoothstep(0.9, 0.975, dot(v / d, D)) * clamp(1.0 - d / 4.2, 0.0, 1.0); }
      void main(){
        vec3 p = position;
        p.y = mod(p.y + uTime * (0.03 + 0.05 * aSeed), 2.6);
        p.x += sin(uTime * 0.21 + aSeed * 40.0) * 0.18; p.z += cos(uTime * 0.17 + aSeed * 31.0) * 0.18;
        vec4 wp = modelMatrix * vec4(p, 1.0);
        vB = (lit(wp.xyz, uL0, uD0) + lit(wp.xyz, uL1, uD1)) * uOn * (0.55 + 0.45 * sin(uTime * 1.3 + aSeed * 6.283));
        vec4 mv = viewMatrix * wp;
        gl_PointSize = uSize * (0.45 + aSeed) / -mv.z;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `varying float vB; void main(){ float r = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.05, r) * vB * 0.9; gl_FragColor = vec4(vec3(1.0, 0.88, 0.62) * a, a); }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const dust = new THREE.Points(dGeo, dustMat);
  dust.frustumCulled = false; dust.renderOrder = 4;
  scene.add(dust);

  // the lamps switch on: a short flicker, then steady
  const t0 = performance.now();
  const ON = [[0, 0], [0.55, 0], [0.6, 1], [0.68, 0.15], [0.76, 0.9], [0.82, 0.35], [0.95, 1]];
  const onAt = (s) => { if (reduce) return 1; for (let i = 1; i < ON.length; i++) if (s < ON[i][0]) { const [a, va] = ON[i - 1], [b, vb] = ON[i]; return va + (vb - va) * ((s - a) / (b - a)); } return 1; };
  const tmpV = new THREE.Vector3();
  function night(now) {
    const s = (now - t0) / 1000, on = onAt(s - 0.4);
    for (const l of lamps) {
      l.L.intensity = l.power * on;
      l.glow.material.opacity = on;
      l.group.localToWorld(l.wp.set(0.05, 0, 0));
      l.group.localToWorld(tmpV.copy(l.dir).add(new THREE.Vector3(0.05, 0, 0)));
      l.wd.subVectors(tmpV, l.wp).normalize();
    }
    lamp.emissiveIntensity = 0.1 + 5 * on;
    beamMat.uniforms.uOn.value = on;
    const u = dustMat.uniforms;
    u.uOn.value = on; u.uTime.value = reduce ? 0 : s;
    u.uL0.value.copy(lamps[0].wp); u.uD0.value.copy(lamps[0].wd);
    u.uL1.value.copy(lamps[1].wp); u.uD1.value.copy(lamps[1].wd);
    return s < 2;
  }

  /* ---------- pose ---------- */
  const S = {
    yaw: { x: 0, v: 0, t: 0 }, px: { x: 0, v: 0, t: 0 }, py: { x: 0, v: 0, t: 0 }, bk: { x: 0, v: 0, t: 0 }, soil: { x: 0, v: 0, t: 0 },
  };
  const REST = { yaw: 0.28, px: 1.5, py: -0.05, bk: -0.35 };
  const setRest = () => { S.yaw.t = REST.yaw; S.px.t = REST.px; S.py.t = REST.py; S.bk.t = REST.bk; S.soil.t = 0; };
  setRest();
  for (const k in S) S[k].x = S[k].t;

  function pose() {
    upper.rotation.y = S.yaw.x;
    // two-link reach for the arm's tip, elbow up
    let px = S.px.x, py = S.py.x, D = Math.hypot(px, py);
    const Dmax = L1 + L2 - 0.03, Dmin = Math.abs(L1 - L2) + 0.12;
    if (D > Dmax) { px *= Dmax / D; py *= Dmax / D; D = Dmax; }
    if (D < Dmin) { px *= Dmin / D; py *= Dmin / D; D = Dmin; }
    const a = Math.atan2(py, px), c = (L1 * L1 + D * D - L2 * L2) / (2 * L1 * D);
    const q1 = a + Math.acos(Math.max(-1, Math.min(1, c)));
    const jx = Math.cos(q1) * L1, jy = Math.sin(q1) * L1;
    const q2 = Math.atan2(py - jy, px - jx);
    boom.rotation.z = q1;
    arm.rotation.z = q2 - q1;
    bucket.rotation.z = S.bk.x - q2;
    front.updateMatrixWorld(true);
    setRam(boomRam, new THREE.Vector3(0.02, -0.3, 0), inFront(boom, 0.52, 0.11), 0.46);
    setRam(armRam, inFront(boom, 0.72, 0.38), inFront(arm, -0.22, 0.22), 0.5);
    setRam(bucketRam, inFront(arm, 0.1, 0.12), inFront(bucket, 0.08, 0.08), 0.42);
    // soil patch under the teeth
    const w = new THREE.Vector3(tip.x, tip.y, 0); bucket.localToWorld(w);
    soil.position.x = w.x; soil.position.z = w.z;
    soil.material.opacity = S.soil.x;
  }

  /* ---------- springs and the render loop ---------- */
  const K = 34, C = 2 * Math.sqrt(K) * 0.95;
  let raf = 0, last = 0, visible = true;
  const step = (dt) => {
    let moving = false;
    for (const k in S) {
      const s = S[k];
      if (reduce) { s.x = s.t; s.v = 0; continue; }
      const a = K * (s.t - s.x) - C * s.v;
      s.v += a * dt; s.x += s.v * dt;
      if (Math.abs(s.t - s.x) > 1e-4 || Math.abs(s.v) > 1e-4) moving = true; else { s.x = s.t; s.v = 0; }
    }
    return moving;
  };
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    const moving = step(dt);
    pose();
    const warming = night(now);
    renderer.render(scene, camera);
    raf = (moving || warming || !reduce) && visible ? requestAnimationFrame(frame) : 0;
  };
  const wake = () => { if (!raf && visible) { last = performance.now(); raf = requestAnimationFrame(frame); } };

  /* ---------- size ---------- */
  const resize = () => {
    const r = stage.getBoundingClientRect();
    if (!r.width || !r.height) return;
    renderer.setSize(r.width, r.height, false);
    camera.aspect = r.width / r.height;
    camera.updateProjectionMatrix();
    dustMat.uniforms.uSize.value = 0.035 * renderer.domElement.height / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2));
    wake();
    if (!raf) { pose(); night(performance.now()); renderer.render(scene, camera); }
  };
  new ResizeObserver(resize).observe(stage);
  new IntersectionObserver((es) => { visible = es[0].isIntersecting; if (visible) wake(); }).observe(stage);

  /* ---------- pointer ---------- */
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit = new THREE.Vector3();
  const aim = (wx, wz) => {
    const h = Math.max(Math.hypot(wx, wz), Math.abs(Z0) + 0.05);
    const d = Math.sqrt(h * h - Z0 * Z0);
    const phi = Math.atan2(-wz, wx), alpha = Math.atan2(-Z0, d);
    let yaw = phi - alpha;
    const cur = S.yaw.t;
    yaw = cur + Math.atan2(Math.sin(yaw - cur), Math.cos(yaw - cur));
    S.yaw.t = yaw;
    const reach = Math.min(Math.max(d, 1.35), 3.35);
    S.px.t = reach - BX - 0.26;
    S.py.t = 0.5 - BY;
    S.bk.t = -0.55;
    S.soil.t = d > 1.3 && d < 3.5 ? 1 : 0;
    wake();
  };
  const toGround = (cx, cy) => {
    const r = stage.getBoundingClientRect();
    ndc.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    return ray.ray.intersectPlane(plane, hit);
  };
  let touring = null, digT = 0;
  const stopTour = () => { if (touring) { clearTimeout(touring); touring = null; } };
  stage.addEventListener('pointermove', (e) => { stopTour(); if (e.pointerType !== 'mouse') return; const p = toGround(e.clientX, e.clientY); if (p) aim(p.x, p.z); });
  stage.addEventListener('pointerdown', (e) => {
    stopTour();
    const p = toGround(e.clientX, e.clientY);
    if (!p) return;
    aim(p.x, p.z);
    clearTimeout(digT);
    S.py.t = 0.36 - BY; S.bk.t = -0.95;
    digT = setTimeout(() => { S.py.t = 0.75 - BY; S.bk.t = 0.35; wake(); digT = setTimeout(() => { S.py.t = 0.5 - BY; S.bk.t = -0.55; wake(); }, 650); }, 420);
    wake();
  });
  stage.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') { clearTimeout(digT); setRest(); wake(); } });

  /* ---------- a short lap when the page opens ---------- */
  if (!reduce) {
    const lap = [[2.6, 0.9], [1.9, -1.9], [3.0, 0.2], null];
    let i = 0;
    const next = () => {
      const p = lap[i++];
      if (!p) { setRest(); wake(); touring = null; return; }
      aim(p[0], p[1]);
      touring = setTimeout(next, 1500);
    };
    const seen = new IntersectionObserver((es) => { if (es[0].isIntersecting) { seen.disconnect(); touring = setTimeout(next, 900); } });
    seen.observe(stage);
  }

  resize();
  stage.classList.add('ready');
}
