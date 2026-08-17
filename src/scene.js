import * as THREE from "three";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

const TEAL = 0x0d9488;
const TEAL_LIGHT = 0x5eead4;
const GOLD = 0xc9922f;
const BG = 0xeaf3f9;

export function initScene() {
  const canvas = document.getElementById("scene");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(BG, 0.045);

  const camera = new THREE.PerspectiveCamera(
    45,
    window.innerWidth / window.innerHeight,
    0.1,
    100
  );
  camera.position.set(0, 0, 9);

  // ---- Lighting ----
  const ambient = new THREE.AmbientLight(0xffffff, 1.6);
  scene.add(ambient);

  const keyLight = new THREE.PointLight(TEAL_LIGHT, 26, 40);
  keyLight.position.set(4, 3, 6);
  scene.add(keyLight);

  const rimLight = new THREE.PointLight(GOLD, 18, 40);
  rimLight.position.set(-5, -2, -4);
  scene.add(rimLight);

  // ---- Central "gem" — stylised abstraction of a smile / tooth facet ----
  const coreGeo = new THREE.IcosahedronGeometry(2.1, 1);
  const coreMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    metalness: 0.05,
    roughness: 0.18,
    transmission: 0.75,
    thickness: 1.6,
    ior: 1.3,
    clearcoat: 1,
    clearcoatRoughness: 0.1,
    emissive: 0x8fd8cd,
    emissiveIntensity: 0.25,
  });
  const core = new THREE.Mesh(coreGeo, coreMat);
  scene.add(core);

  const wireGeo = new THREE.IcosahedronGeometry(2.16, 1);
  const wireMat = new THREE.MeshBasicMaterial({
    color: TEAL,
    wireframe: true,
    transparent: true,
    opacity: 0.32,
  });
  const wire = new THREE.Mesh(wireGeo, wireMat);
  scene.add(wire);

  // ---- Orbiting ring particles (suggests tools / molecules orbiting the smile) ----
  const ringGroup = new THREE.Group();
  const ringCount = 3;
  for (let r = 0; r < ringCount; r++) {
    const ring = new THREE.Group();
    const radius = 3.2 + r * 0.9;
    const dotCount = 10 + r * 4;
    const dotGeo = new THREE.SphereGeometry(0.045 + r * 0.01, 8, 8);
    const dotMat = new THREE.MeshBasicMaterial({
      color: r % 2 === 0 ? TEAL : GOLD,
      transparent: true,
      opacity: 0.9,
    });
    for (let i = 0; i < dotCount; i++) {
      const dot = new THREE.Mesh(dotGeo, dotMat);
      const angle = (i / dotCount) * Math.PI * 2;
      dot.position.set(Math.cos(angle) * radius, Math.sin(angle) * radius * 0.35, Math.sin(angle) * radius * 0.6);
      ring.add(dot);
    }
    ring.rotation.x = Math.PI / 3 + r * 0.4;
    ring.rotation.z = r * 0.6;
    ring.userData.speed = 0.04 + r * 0.015;
    ringGroup.add(ring);
  }
  scene.add(ringGroup);

  // ---- Background starfield / particulate depth ----
  const starGeo = new THREE.BufferGeometry();
  const starCount = 500;
  const positions = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 60;
    positions[i * 3 + 1] = (Math.random() - 0.5) * 60;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 60 - 10;
  }
  starGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  const starMat = new THREE.PointsMaterial({
    color: 0x2a6f7d,
    size: 0.035,
    transparent: true,
    opacity: 0.35,
  });
  const stars = new THREE.Points(starGeo, starMat);
  scene.add(stars);

  // ---- Mouse parallax ----
  const mouse = { x: 0, y: 0 };
  window.addEventListener("pointermove", (e) => {
    mouse.x = (e.clientX / window.innerWidth - 0.5) * 2;
    mouse.y = (e.clientY / window.innerHeight - 0.5) * 2;
  });

  // ---- Scroll-driven camera path across the whole page ----
  const waypoints = [
    { z: 9, x: 0, y: 0, rx: 0, ry: 0 }, // hero
    { z: 7, x: -2.4, y: 0.4, rx: 0.15, ry: -0.4 }, // about
    { z: 6.4, x: 2.2, y: -0.3, rx: -0.1, ry: 0.5 }, // services
    { z: 8.5, x: -1.6, y: 0.6, rx: 0.05, ry: -0.6 }, // gallery
    { z: 10, x: 1.8, y: -0.2, rx: -0.05, ry: 0.35 }, // reviews
    { z: 12.5, x: 0, y: 0.2, rx: 0, ry: 0 }, // contact
  ];

  const scrollState = { p: 0 };
  if (!reduceMotion) {
    ScrollTrigger.create({
      trigger: document.body,
      start: "top top",
      end: "bottom bottom",
      scrub: 1.2,
      onUpdate: (self) => {
        scrollState.p = self.progress;
      },
    });
  }

  function sampleWaypoints(p) {
    const segs = waypoints.length - 1;
    const scaled = Math.min(p, 0.9999) * segs;
    const i = Math.floor(scaled);
    const t = scaled - i;
    const a = waypoints[i];
    const b = waypoints[Math.min(i + 1, segs)];
    return {
      x: THREE.MathUtils.lerp(a.x, b.x, t),
      y: THREE.MathUtils.lerp(a.y, b.y, t),
      z: THREE.MathUtils.lerp(a.z, b.z, t),
      rx: THREE.MathUtils.lerp(a.rx, b.rx, t),
      ry: THREE.MathUtils.lerp(a.ry, b.ry, t),
    };
  }

  function onResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  }
  window.addEventListener("resize", onResize);

  const clock = new THREE.Clock();

  function tick() {
    const dt = clock.getDelta();
    const t = clock.elapsedTime;

    core.rotation.y += dt * 0.12;
    core.rotation.x += dt * 0.04;
    wire.rotation.copy(core.rotation);

    ringGroup.children.forEach((ring) => {
      ring.rotation.z += dt * ring.userData.speed;
    });

    stars.rotation.y += dt * 0.005;

    const target = sampleWaypoints(scrollState.p);
    camera.position.x += (target.x + mouse.x * 0.4 - camera.position.x) * 0.04;
    camera.position.y += (target.y - mouse.y * 0.3 - camera.position.y) * 0.04;
    camera.position.z += (target.z - camera.position.z) * 0.04;
    core.rotation.y += target.ry * 0.002;
    core.rotation.x += target.rx * 0.002;
    camera.lookAt(0, 0, 0);

    const pulse = 0.35 + Math.sin(t * 0.8) * 0.08;
    coreMat.emissiveIntensity = pulse;

    renderer.render(scene, camera);
    requestAnimationFrame(tick);
  }

  tick();

  return { renderer, scene, camera };
}
