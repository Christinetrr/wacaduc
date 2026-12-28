import * as THREE from 'three';
import { ease } from '../utils/math.js';

const CAMERA = new THREE.Vector3(0, 9, 10);     // raise y for a steeper top-down view
const SUN = new THREE.Vector3(-5, 11, 6);
const FOLLOW = 5;                               // how quickly the camera catches up
const SKY = 0xcfe6bd, GRASS = 0xbfdda6;
const STONE = 0xe4ddd0, YOLK = 0xf8d27a, PETALS = [0xfff6ee, 0xf9c9cf, 0xd9cdf2];

export function createWorld() {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  document.body.append(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(SKY);
  scene.fog = new THREE.Fog(SKY, 17, 34);
  const sun = createSun();
  scene.add(new THREE.HemisphereLight(0xfffbf0, 0xc3d9a4, 2), sun, sun.target, createGrass(), createScatter());

  const camera = new THREE.PerspectiveCamera(32, 1, .1, 100);
  function resize() {
    renderer.setSize(innerWidth, innerHeight);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
  }
  addEventListener('resize', resize);
  resize();

  const focus = new THREE.Vector3();            // the spot the camera is following
  function follow(player, dt) {
    focus.x += (player.x - focus.x) * ease(FOLLOW, dt);
    focus.z += (player.z - focus.z) * ease(FOLLOW, dt);
    camera.position.copy(focus).add(CAMERA);
    camera.lookAt(focus.x, .9, focus.z);
    sun.target.position.copy(focus);
    sun.position.copy(focus).add(SUN);
    renderer.render(scene, camera);
  }

  // The point in the meadow under a spot on the screen, at a given height
  const ray = new THREE.Raycaster();
  function pick(x, y, height = 0) {
    ray.setFromCamera(new THREE.Vector2(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2), camera);
    return ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -height), new THREE.Vector3());
  }

  return { scene, follow, pick };
}

function createSun() {
  const sun = new THREE.DirectionalLight(0xffe9c9, 2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.radius = 7;
  sun.shadow.normalBias = .03;
  Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, far: 40 });
  return sun;
}

function createGrass() {
  const grass = new THREE.Mesh(new THREE.CircleGeometry(60, 64), new THREE.MeshStandardMaterial({ color: GRASS, roughness: 1 }));
  grass.rotation.x = -Math.PI / 2;
  grass.receiveShadow = true;
  return grass;
}

// Pebbles and flowers. They're all squashed balls, so one instanced mesh draws the lot.
function createScatter() {
  const balls = [];         // [color, x, y, z, width, height, depth]
  const random = createRandom(7);
  for (let i = 0; i < 75; i++) {
    const x = (random() - .5) * 32, z = (random() - .5) * 32, size = .1 + random() * .16;
    if (Math.hypot(x, z) < 1.8) continue;       // keep the starting spot clear
    if (i % 3 === 0) balls.push([STONE, x, size * .3, z, size * 1.4, size * .8, size * 1.1]);
    else {
      for (let k = 0; k < 5; k++) {
        const angle = k * Math.PI * 2 / 5;
        balls.push([PETALS[i % 3], x + Math.cos(angle) * .1, .06, z + Math.sin(angle) * .1, .075, .035, .075]);
      }
      balls.push([YOLK, x, .08, z, .055, .045, .055]);
    }
  }

  const mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 20, 14), new THREE.MeshStandardMaterial({ roughness: 1 }), balls.length);
  mesh.castShadow = mesh.receiveShadow = true;
  const matrix = new THREE.Matrix4();
  balls.forEach(([color, x, y, z, width, height, depth], i) => {
    mesh.setMatrixAt(i, matrix.makeScale(width, height, depth).setPosition(x, y, z));
    mesh.setColorAt(i, new THREE.Color(color));
  });
  return mesh;
}

// Random numbers that come out the same every time, so everyone sees the same meadow
function createRandom(seed) {
  return () => {
    seed = seed * 16807 % 2147483647;
    return seed / 2147483647;
  };
}
