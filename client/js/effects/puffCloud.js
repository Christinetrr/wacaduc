import * as THREE from 'three';

// [side, height, front, size] of each ball, arranged to cover a duck
const BALLS = [
  [0, 1.1, .2, 1], [-.75, .8, .3, .72], [.75, .85, .25, .75], [-.5, 1.7, .1, .7], [.55, 1.75, 0, .66],
  [0, 2.2, 0, .6], [-.1, .5, .6, .62], [-.6, 1.1, -.6, .7], [.6, 1.2, -.6, .7],
];
const BALL = new THREE.SphereGeometry(1, 24, 18);
const WHITE = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x8a857c, roughness: 1 });

// A cloud that puffs up around a duck, then drifts into the air and shrinks away
export function createPuffCloud() {
  const group = new THREE.Group(), balls = BALLS.map(() => new THREE.Mesh(BALL, WHITE));
  group.add(...balls);

  // t goes from 0 to 1 through the puff
  function show(t) {
    group.visible = t > 0 && t < 1;
    if (!group.visible) return;
    const grow = 1 - (1 - Math.min(1, t*6))**3, drift = Math.max(0, t - .15)/.85;
    balls.forEach((ball, i) => {
      const [x, y, z, size] = BALLS[i], spread = grow*(1 + drift*.5);
      const shrink = Math.max(0, 1 - drift*(1 + i%3*.25));      // some balls vanish sooner
      ball.position.set(x*spread, y + drift*2.2, z*spread);
      ball.scale.setScalar(size*grow*shrink);
    });
  }

  return { group, show };
}
