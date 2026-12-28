import * as THREE from 'three';

export function clay(color, extra) {
  return new THREE.MeshPhysicalMaterial({ color, roughness: .85, sheen: .5, sheenRoughness: .6, sheenColor: 0xfff1d0, ...extra });
}

export function pivot(parent, x = 0, y = 0, z = 0) {
  const group = new THREE.Group();
  group.position.set(x, y, z);
  parent.add(group);
  return group;
}

export function mesh(parent, geometry, material, position = [0,0,0], scale = [1,1,1]) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(...position);
  mesh.scale.set(...scale);
  mesh.castShadow = mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

export function curve(points) {
  return new THREE.CatmullRomCurve3(points.map(([x, y]) => new THREE.Vector3(x, y, 0)));
}

export function lathe(outline, segments) {
  return new THREE.LatheGeometry(outline.map(({ x, y }) => new THREE.Vector2(Math.max(0, x), y)), segments);
}

// Lots of squashed balls drawn as one mesh. Each piece is [color, x, y, z, width, height, depth].
export function balls(pieces) {
  const mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 14, 10), new THREE.MeshStandardMaterial({ roughness: 1 }), pieces.length);
  mesh.castShadow = mesh.receiveShadow = true;
  const matrix = new THREE.Matrix4();
  pieces.forEach(([color, x, y, z, width, height, depth], i) => {
    mesh.setMatrixAt(i, matrix.makeScale(width, height, depth).setPosition(x, y, z));
    mesh.setColorAt(i, new THREE.Color(color));
  });
  return mesh;
}
