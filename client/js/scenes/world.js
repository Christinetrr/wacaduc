import * as THREE from 'three';
import { ease } from '../utils/math.js';
import { createMeadow } from './meadow.js';
import { createSkyPlatform } from './skyPlatform.js';

const CAMERA = new THREE.Vector3(0, 9, 10);     // raise y for a steeper top-down view
const SUN = new THREE.Vector3(-5, 11, 6);
const FOLLOW = 5;                               // how quickly the camera catches up

// Draws everything, from a camera that follows the player around one of the places
export function createWorld() {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  document.body.append(renderer.domElement);

  const places = { meadow: createMeadow(), sky: createSkyPlatform() };
  const scene = new THREE.Scene(), sun = createSun();
  scene.add(sun, sun.target, places.meadow.group, places.sky.group);

  const camera = new THREE.PerspectiveCamera(32, 1, .1, 100);
  function resize() {
    renderer.setSize(innerWidth, innerHeight);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
  }
  addEventListener('resize', resize);
  resize();

  let place, justArrived;
  function goTo(name) {
    place = places[name];
    justArrived = true;
    for (const { group } of Object.values(places)) group.visible = group === place.group;
    scene.background = new THREE.Color(place.sky);
    scene.fog = new THREE.Fog(place.sky, 17, 34);
  }
  goTo('meadow');

  const focus = new THREE.Vector3();            // the spot the camera is following
  function follow(player, dt) {
    const amount = justArrived ? 1 : ease(FOLLOW, dt);
    justArrived = false;
    focus.x += (player.x - focus.x) * amount;
    focus.z += (player.z - focus.z) * amount;
    camera.position.copy(focus).add(CAMERA);
    camera.lookAt(focus.x, .9, focus.z);
    sun.target.position.copy(focus);
    sun.position.copy(focus).add(SUN);
    place.update?.(dt);
    renderer.render(scene, camera);
  }

  // The point under a spot on the screen, at a given height
  const ray = new THREE.Raycaster();
  function pick(x, y, height = 0) {
    ray.setFromCamera(new THREE.Vector2(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2), camera);
    return ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -height), new THREE.Vector3());
  }

  // How far from the middle a duck can walk
  const edge = () => place.edge;

  return { scene, goTo, follow, pick, edge };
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
