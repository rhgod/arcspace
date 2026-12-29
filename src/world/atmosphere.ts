import * as THREE from 'three';
import { BENCHES, DESK, PLANT, STUB, WINDOW, WINDOW_BAYS, seats } from '../layout';
import { SUN_DIRECTION } from './lights';
import { canvasTexture } from './textures';

/** Işığı ve zemini yumuşatan saydam katmanlar: temas gölgeleri, ışık hüzmeleri, haleler. */

const contactMaterial = new THREE.MeshBasicMaterial({
  color: '#3a1a16',
  alphaMap: softSquareTexture(),
  transparent: true,
  opacity: 0.72,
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

/** Pencerelerden yere inen soluk ışık perdeleri; yere yaklaştıkça kaybolur. */
export function sunShafts(): THREE.Mesh {
  const slope = SUN_DIRECTION.clone().divideScalar(SUN_DIRECTION.z);
  const position: number[] = [];
  const color: number[] = [];
  for (const { x0, x1 } of WINDOW_BAYS) {
    for (let x = x0 + 0.1; x < x1; x += 0.22) {
      // Kolonun içinden geçecek hüzme çizilmez.
      if (x > STUB.minX && x + slope.x * STUB.maxZ < STUB.maxX) continue;
      const corner = (y: number, reach: number) => [x + slope.x * reach, y + slope.y * reach, 0.1];
      const [low, high] = [WINDOW.sill + 0.05, WINDOW.head];
      const far = 4.6;
      const quad = [corner(low, 0), corner(high, 0), corner(high, far), corner(low, far)];
      quad[2][2] = quad[3][2] = far;
      for (const i of [0, 1, 2, 0, 2, 3]) {
        position.push(...quad[i]);
        const glow = i < 2 ? 1 : 0;
        color.push(glow, glow, glow);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(color, 3));
  return new THREE.Mesh(
    geometry,
    additive(new THREE.MeshBasicMaterial({ color: '#ffb764', opacity: 0.075, vertexColors: true })),
  );
}

/** Lamba ve ampullerin çevresindeki ışık haleleri. */
export function halos(positions: THREE.Vector3[], size: number, opacity: number): THREE.Points {
  const material = new THREE.PointsMaterial({ color: '#ffb95e', map: haloTexture(), size, opacity });
  return new THREE.Points(new THREE.BufferGeometry().setFromPoints(positions), additive(material));
}

function additive<T extends THREE.MeshBasicMaterial | THREE.PointsMaterial>(material: T): T {
  material.transparent = true;
  material.depthWrite = false;
  material.side = THREE.DoubleSide;
  material.blending = THREE.AdditiveBlending;
  return material;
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
