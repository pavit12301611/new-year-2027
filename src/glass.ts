/**
 * The "0" glass from the brief, rebuilt as a real 3D scene with three.js:
 * a transparent tumbler, a drink whose level falls as you scroll, ice cubes,
 * and bubbles rising through the liquid. Everything is generated in code.
 */
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { reducedMotion } from "./util";

const GLASS_BOTTOM = -1.5;
const GLASS_TOP = 1.5;
const FULL_HEIGHT = GLASS_TOP - GLASS_BOTTOM;

// Radius of the tumbler at a given height (0 at bottom, 1 at top).
const radiusAt = (t: number): number => 0.82 + 0.2 * t * t;

export function initGlass(): void {
  const canvas = document.getElementById("glass") as HTMLCanvasElement | null;
  if (!canvas) return;

  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  } catch {
    // No WebGL: the rest of the page still works without the 3D glass.
    return;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const still = reducedMotion();
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  camera.position.set(0, 0.2, 9);

  const key = new THREE.DirectionalLight(0xffe2b0, 1.4);
  key.position.set(3, 4, 5);
  scene.add(key);
  scene.add(new THREE.AmbientLight(0xfff4e0, 0.35));

  const root = new THREE.Group();
  scene.add(root);

  // ---- Tumbler -----------------------------------------------------------
  const profile: THREE.Vector2[] = [];
  for (let i = 0; i <= 24; i++) {
    const t = i / 24;
    profile.push(new THREE.Vector2(radiusAt(t), GLASS_BOTTOM + FULL_HEIGHT * t));
  }
  // Close the base so the glass has a thick bottom.
  profile.unshift(new THREE.Vector2(0, GLASS_BOTTOM));
  const glassGeo = new THREE.LatheGeometry(profile, 72);
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xf0e8d4,
    transmission: 0.92,
    thickness: 0.4,
    roughness: 0.05,
    ior: 1.45,
    clearcoat: 1,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.35,
  });
  root.add(new THREE.Mesh(glassGeo, glassMat));

  // ---- Liquid ------------------------------------------------------------
  const liquidGroup = new THREE.Group();
  root.add(liquidGroup);
  const liquidMat = new THREE.MeshPhysicalMaterial({
    color: 0xff9f3f,
    emissive: 0x3a1600,
    roughness: 0.15,
    transmission: 0.3,
    thickness: 0.8,
    transparent: true,
    opacity: 0.92,
  });
  // Body: a unit-tall tapered cylinder that we stretch to the drink level.
  const body = new THREE.Mesh(new THREE.CylinderGeometry(radiusAt(1) * 0.94, radiusAt(0) * 0.94, 1, 72, 1, true), liquidMat);
  liquidGroup.add(body);
  // Surface: a disc we ripple a little each frame.
  const surfaceGeo = new THREE.CircleGeometry(radiusAt(1) * 0.94, 72, 0);
  surfaceGeo.rotateX(-Math.PI / 2);
  const surfaceBasePos = surfaceGeo.attributes.position?.array.slice() as Float32Array;
  const surface = new THREE.Mesh(surfaceGeo, new THREE.MeshPhysicalMaterial({
    color: 0xffd08a,
    roughness: 0.05,
    transparent: true,
    opacity: 0.95,
    side: THREE.DoubleSide,
  }));
  liquidGroup.add(surface);
  const surfacePos = surfaceGeo.attributes.position;

  // ---- Ice ---------------------------------------------------------------
  const iceMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.05,
    transmission: 0.9,
    thickness: 0.3,
    transparent: true,
    opacity: 0.55,
  });
  const iceCubes: { mesh: THREE.Mesh; fy: number; x: number; z: number; rot: number }[] = [
    { fx: -0.35, fz: 0.1, fy: 0.22, rot: 0.3, s: 0.5 },
    { fx: 0.3, fz: -0.15, fy: 0.5, rot: -0.4, s: 0.46 },
    { fx: -0.05, fz: 0.25, fy: 0.78, rot: 0.15, s: 0.52 },
  ].map((c) => {
    const mesh = new THREE.Mesh(new RoundedBoxGeometry(c.s, c.s, c.s, 4, 0.06), iceMat);
    root.add(mesh);
    return { mesh, fy: c.fy, x: c.fx * 0.8, z: c.fz * 0.8, rot: c.rot };
  });

  // ---- Bubbles -----------------------------------------------------------
  const BUBBLES = 40;
  const bubbleGeo = new THREE.SphereGeometry(0.03, 8, 6);
  const bubbleMat = new THREE.MeshBasicMaterial({ color: 0xfff6e0, transparent: true, opacity: 0.6 });
  const bubbles = new THREE.InstancedMesh(bubbleGeo, bubbleMat, BUBBLES);
  const bubbleState = Array.from({ length: BUBBLES }, () => ({ x: 0, z: 0, y: 0, speed: 0 }));
  const dummy = new THREE.Object3D();
  const respawn = (b: { x: number; z: number; y: number; speed: number }, startLow: boolean): void => {
    const a = Math.random() * Math.PI * 2;
    const r = Math.sqrt(Math.random()) * 0.6;
    b.x = Math.cos(a) * r;
    b.z = Math.sin(a) * r;
    b.y = startLow ? GLASS_BOTTOM + 0.1 + Math.random() * 0.3 : GLASS_BOTTOM + Math.random() * FULL_HEIGHT;
    b.speed = 0.25 + Math.random() * 0.4;
  };
  bubbleState.forEach((b) => respawn(b, false));
  root.add(bubbles);

  // ---- Layout and animation ---------------------------------------------
  const progress = (): number => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    return max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
  };

  let shownLevel = 0.84;
  let viewW = 1;
  let viewH = 1;

  const resize = (): void => {
    viewW = window.innerWidth;
    viewH = window.innerHeight;
    renderer.setSize(viewW, viewH, false);
    camera.aspect = viewW / viewH;
    camera.updateProjectionMatrix();
    layout();
  };

  // Put the glass on the right on wide screens, centred low on phones.
  const layout = (): void => {
    const narrow = viewW < 760;
    const scale = narrow ? Math.min(viewH, viewW * 1.4) / 900 : Math.min(viewH / 900, 1.1);
    root.scale.setScalar(Math.max(0.35, scale));
    root.position.x = narrow ? 0 : Math.min(3.1, camera.aspect * 2.4);
    root.position.y = narrow ? -0.9 : -0.25;
  };

  window.addEventListener("resize", resize);
  resize();

  const start = performance.now();

  const frame = (now: number): void => {
    const t = (now - start) / 1000;
    const p = progress();
    const target = 0.84 - 0.74 * p;
    shownLevel += (target - shownLevel) * 0.06;

    const levelH = FULL_HEIGHT * shownLevel;
    const surfaceY = GLASS_BOTTOM + levelH;

    // Liquid body: stretched to the level, anchored at the bottom.
    body.scale.set(1, levelH, 1);
    body.position.y = GLASS_BOTTOM + levelH / 2;
    surface.position.y = surfaceY;
    // Ripples on the surface.
    if (!still && surfacePos) {
      const arr = surfacePos.array as Float32Array;
      for (let i = 0; i < surfacePos.count; i++) {
        const bx = surfaceBasePos[i * 3] ?? 0;
        const bz = surfaceBasePos[i * 3 + 2] ?? 0;
        arr[i * 3 + 1] = Math.sin(bx * 6 + t * 2) * 0.012 + Math.sin(bz * 7 - t * 1.7) * 0.012;
      }
      surfacePos.needsUpdate = true;
    }

    // Ice cubes sit inside the drink; they rise and sink as the level falls.
    for (const c of iceCubes) {
      const y = GLASS_BOTTOM + levelH * c.fy;
      const radius = radiusAt((y - GLASS_BOTTOM) / FULL_HEIGHT) * 0.8;
      c.mesh.visible = y < surfaceY - 0.3;
      c.mesh.position.set(c.x * radius, y, c.z * radius);
      c.mesh.rotation.set(still ? 0 : Math.sin(t * 0.6 + c.x) * 0.08, c.rot + (still ? 0 : t * 0.05), 0);
    }

    // Bubbles rise from the bottom and vanish at the surface.
    for (let i = 0; i < BUBBLES; i++) {
      const b = bubbleState[i];
      if (!b) continue;
      if (!still) b.y += b.speed * 0.012;
      if (b.y > surfaceY - 0.05) respawn(b, true);
      dummy.position.set(b.x, b.y, b.z);
      const s = 0.6 + ((i * 37) % 10) / 10;
      dummy.scale.setScalar(s);
      dummy.updateMatrix();
      bubbles.setMatrixAt(i, dummy.matrix);
    }
    bubbles.instanceMatrix.needsUpdate = true;
    bubbles.visible = surfaceY > GLASS_BOTTOM + 0.2;

    // A slow turn with scroll, plus a gentle sway.
    root.rotation.y = p * Math.PI * 0.6 + (still ? 0 : Math.sin(t * 0.3) * 0.08);

    // Keep the ruler's fill in step with the drink.
    const fill = document.querySelector<HTMLElement>(".ruler .fill");
    if (fill) fill.style.height = `${Math.round(shownLevel * 100)}%`;

    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  };

  requestAnimationFrame(frame);
}
