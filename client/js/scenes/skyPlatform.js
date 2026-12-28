import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { curve, lathe } from '../utils/geometry.js';
import { createRandom } from '../utils/math.js';

const SKY = 0xa8d8f0, STONE = 0xf3e9da, TRIM = 0xf2bfae, CLOUD = 0xffffff;
const RADIUS = 8;
const CLOUD_OPACITY = .7;       // 0 invisible, 1 solid
const BOB = .25;                // how far clouds float up and down
const BOB_SPEED = .9;

// The platform's outline, from the middle of its underside to the rim of its flat top
const SIDE = curve([[0,-2.8],[RADIUS*.4,-2.5],[RADIUS*.8,-1.7],[RADIUS-.1,-.9],[RADIUS,-.4],[RADIUS-.08,-.1],[RADIUS-.35,0]]).getPoints(50);

// A round platform floating among the clouds
export function createSkyPlatform() {
  const group = new THREE.Group(), clouds = createClouds();
  group.add(new THREE.HemisphereLight(0xffffff, 0xbfdcf0, 2), createPlatform(), clouds.group);
  return { group, sky: SKY, edge: RADIUS - .35, cliff: true, update: clouds.update };
}

function createPlatform() {
  const platform = new THREE.Group(), stone = new THREE.MeshStandardMaterial({ color: STONE, roughness: 1 });
  const trim = new THREE.Mesh(new THREE.RingGeometry(RADIUS - .95, RADIUS - .6, 96), new THREE.MeshStandardMaterial({ color: TRIM, roughness: 1 }));
  const top = new THREE.Mesh(new THREE.CircleGeometry(RADIUS - .35, 96), stone);
  const side = new THREE.Mesh(lathe(SIDE, 96), stone);
  top.rotation.x = trim.rotation.x = -Math.PI / 2;
  trim.position.y = .01;
  for (const part of [top, trim, side]) part.receiveShadow = true;
  platform.add(side, top, trim);
  return platform;
}

// Puffy clouds all around, lower than the platform
function createClouds() {
  const group = new THREE.Group(), random = createRandom(3);
  const shapes = Array.from({ length: 5 }, () => createCloudShape(random));
  const white = new THREE.MeshStandardMaterial({ color: CLOUD, roughness: 1, transparent: true, opacity: CLOUD_OPACITY });
  const unseen = new THREE.MeshBasicMaterial({ colorWrite: false });       // hides the overlaps inside a cloud

  const clouds = Array.from({ length: 34 }, (_, i) => {
    const angle = i * 2.4, distance = 10.5 + random() * 15, y = -3 - random() * 4;
    const cloud = new THREE.Group(), shape = shapes[i % shapes.length];
    cloud.add(new THREE.Mesh(shape, unseen), new THREE.Mesh(shape, white));
    cloud.position.set(Math.cos(angle) * distance, y, Math.sin(angle) * distance);
    cloud.scale.setScalar(.9 + random() * 1.1);
    group.add(cloud);
    return { cloud, y, offset: random() * 6 };
  });

  let time = 0;
  function update(dt) {
    time += dt;
    for (const { cloud, y, offset } of clouds) cloud.position.y = y + Math.sin(time * BOB_SPEED + offset) * BOB;
  }

  return { group, update };
}

// A row of balls, biggest in the middle
function createCloudShape(random) {
  const shape = mergeGeometries([-2, -1, 0, 1, 2].map(i => {
    const size = 1 - Math.abs(i) * (.16 + random() * .12);
    return new THREE.SphereGeometry(1, 28, 20).scale(size, size * .8, size).translate(i * .8, size * .35, (random() - .5) * .8);
  }));

  // Shade it mostly like one big ball, so there are no lines where the small ones meet
  const { position, normal } = shape.attributes, own = new THREE.Vector3(), whole = new THREE.Vector3();
  for (let i = 0; i < position.count; i++) {
    whole.set(position.getX(i) / 4, position.getY(i) + .3, position.getZ(i)).normalize();
    own.fromBufferAttribute(normal, i).lerp(whole, .85).normalize();
    normal.setXYZ(i, own.x, own.y, own.z);
  }
  return shape;
}
