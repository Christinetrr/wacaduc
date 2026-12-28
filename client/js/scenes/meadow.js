import * as THREE from 'three';
import { balls } from '../utils/geometry.js';
import { createRandom } from '../utils/math.js';

const SKY = 0xcfe6bd, GRASS = 0xbfdda6;
const STONE = 0xe4ddd0, YOLK = 0xf8d27a, PETALS = [0xfff6ee, 0xf9c9cf, 0xd9cdf2];

// Endless grass with pebbles and flowers
export function createMeadow() {
  const group = new THREE.Group();
  group.add(new THREE.HemisphereLight(0xfffbf0, 0xc3d9a4, 2), createGrass(), createScatter());
  return { group, sky: SKY, edge: 13 };
}

function createGrass() {
  const grass = new THREE.Mesh(new THREE.CircleGeometry(60, 64), new THREE.MeshStandardMaterial({ color: GRASS, roughness: 1 }));
  grass.rotation.x = -Math.PI / 2;
  grass.receiveShadow = true;
  return grass;
}

function createScatter() {
  const pieces = [], random = createRandom(7);
  for (let i = 0; i < 75; i++) {
    const x = (random() - .5) * 32, z = (random() - .5) * 32, size = .1 + random() * .16;
    if (Math.hypot(x, z) < 1.8) continue;       // keep the starting spot clear
    if (i % 3 === 0) pieces.push([STONE, x, size * .3, z, size * 1.4, size * .8, size * 1.1]);
    else {
      for (let k = 0; k < 5; k++) {
        const angle = k * Math.PI * 2 / 5;
        pieces.push([PETALS[i % 3], x + Math.cos(angle) * .1, .06, z + Math.sin(angle) * .1, .075, .035, .075]);
      }
      pieces.push([YOLK, x, .08, z, .055, .045, .055]);
    }
  }
  return balls(pieces);
}
