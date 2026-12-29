import * as THREE from 'three';
import { BENCHES, DESK, PLANT, seats } from '../layout';
import { canvasTexture } from './textures';

/** Işığı ve zemini yumuşatan saydam katmanlar: temas gölgeleri ve haleler. */

const contactMaterial = new THREE.MeshBasicMaterial({
  color: '#1c1410',
  alphaMap: softSquareTexture(),
  transparent: true,
  opacity: 0.5,
  depthWrite: false,
});

/** Eşyanın yere bastığını gösteren yumuşak leke. */
export function contactShadow(width: number, depth: number): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, depth).rotateX(-Math.PI / 2), contactMaterial);
  mesh.position.y = 0.004;
  return mesh;
}

export function furnitureShadows(): THREE.InstancedMesh {
  const spots = [
    ...BENCHES.map(({ cx, z0, cols }) => {
      const length = cols * DESK.width;
      return { x: cx, z: z0 + length / 2, width: DESK.depth * 2 + 0.4, depth: length + 0.4 };
    }),
    ...seats().map(({ chair }) => ({ x: chair.x, z: chair.z, width: 0.95, depth: 0.95 })),
    { x: PLANT.x, z: PLANT.z, width: 0.95, depth: 0.95 },
  ];
  const mesh = new THREE.InstancedMesh(
    new THREE.PlaneGeometry().rotateX(-Math.PI / 2),
    contactMaterial,
    spots.length,
  );
  const matrix = new THREE.Matrix4();
  spots.forEach(({ x, z, width, depth }, i) =>
    mesh.setMatrixAt(i, matrix.makeScale(width, 1, depth).setPosition(x, 0.004, z)),
  );
  return mesh;
}

/** Lamba ve ampullerin çevresindeki ışık haleleri. */
export function halos(positions: THREE.Vector3[], size: number, opacity: number): THREE.Points {
  const material = new THREE.PointsMaterial({
    color: '#ffce8f',
    map: haloTexture(),
    size,
    opacity,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  return new THREE.Points(new THREE.BufferGeometry().setFromPoints(positions), material);
}

function haloTexture(): THREE.Texture {
  return canvasTexture(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.35, 'rgba(255,255,255,.32)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
  });
}

function softSquareTexture(): THREE.Texture {
  return canvasTexture(128, 128, (c) => {
    c.fillStyle = '#000';
    c.fillRect(0, 0, 128, 128);
    c.filter = 'blur(13px)';
    c.fillStyle = '#fff';
    c.beginPath();
    c.roundRect(28, 28, 72, 72, 24);
    c.fill();
  });
}
