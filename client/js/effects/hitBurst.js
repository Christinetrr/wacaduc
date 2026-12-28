import * as THREE from 'three';

const ANGLES = [-1.1, -.55, 0, .55, 1.1];
const DROP = createDrop(), CORAL = new THREE.MeshBasicMaterial({ color: 0xff9c8c });

// Chubby little drops that pop out around a duck's head when it's hit
export function createHitBurst() {
  const group = new THREE.Group();
  const drops = ANGLES.map(angle => {
    const spoke = new THREE.Group(), drop = new THREE.Mesh(DROP, CORAL);
    spoke.rotation.z = angle;
    group.add(spoke.add(drop));
    return drop;
  });

  // t goes from 0 to 1 through the burst
  function show(t) {
    group.visible = t < 1;
    if (!group.visible) return;
    const pop = Math.sin(Math.min(1, t*1.5)*Math.PI*.7) / Math.sin(Math.PI*.7);   // overshoots, then settles
    const size = pop * Math.min(1, (1-t)*4);                                      // shrinks away at the end
    drops.forEach((drop, i) => {
      drop.position.y = 1.1 + pop*.3;
      drop.scale.set(.085*size, (i%2 ? .13 : .2)*size, .085*size);
    });
  }

  return { group, show };
}

// A ball that's slimmer toward the duck
function createDrop() {
  const geometry = new THREE.SphereGeometry(1, 20, 16), points = geometry.attributes.position;
  for (let i = 0; i < points.count; i++) {
    const slim = .7 + points.getY(i)*.3;
    points.setX(i, points.getX(i)*slim);
    points.setZ(i, points.getZ(i)*slim);
  }
  return geometry;
}
