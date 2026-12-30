import * as THREE from 'three';
import { mergeGeometries, mergeVertices, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { finished, type Finish } from './surface';

/** Gerçek ofisin renkleri, hafif sıcak. Yüzeyin parlaklığı ve dokusu da renge bağlıdır (`finishOf`). */
export const COLOR = {
  wall: '#e9e1d3',
  wallGrey: '#8f8a83',
  ceiling: '#f1ede5',
  frame: '#57504a',
  dark: '#2f3134',
  black: '#1d1e20',
  mesh: '#4a5056',
  metal: '#b4b5b6',
  white: '#f0ede6',
  cream: '#e6dcc8',
  desk: '#c39662',
  walnut: '#5e402b',
  oak: '#a87a4e',
  brass: '#c09752',
  green: '#7f9a3b',
  lime: '#a9b954',
  blue: '#2f7090',
  teal: '#3d6f69',
  magenta: '#a5364a',
  orange: '#d97a3a',
  panelGrey: '#9b9ca1',
  marble: '#8b5a48',
  leaf: '#2f6a3c',
  leafLight: '#588c46',
  terracotta: '#b0623f',
  wood: '#74492e',
  red: '#a9343a',
  skin: '#e2ae8b',
  lips: '#ad665c',
  skinLight: '#e8bda2',
  hair: '#3d281b',
  hairDark: '#33241b',
  stubble: '#3d2a20',
  sweater: '#66803f',
  navy: '#2d3f58',
  denim: '#3b5371',
  screen: '#131518',
  tee: '#212225',
  charcoal: '#5b5853',
  clog: '#d2231f',
  clogDark: '#8e1614',
  yellow: '#f3b51f',
  iris: '#4a2f1c',
} as const;

const PLAIN: Finish = { roughness: 0.55, metalness: 0, pattern: 0 };
const FINISHES: [Finish, string[]][] = [
  [{ roughness: 0.48, metalness: 0, pattern: 1 }, [COLOR.desk, COLOR.walnut, COLOR.oak, COLOR.wood]],
  [{ roughness: 0.6, metalness: 0, pattern: 1 }, [COLOR.hair, COLOR.hairDark]],
  [{ roughness: 0.32, metalness: 0.9, pattern: 0 }, [COLOR.metal, COLOR.brass]],
  [{ roughness: 0.9, metalness: 0, pattern: 0 }, [COLOR.wall, COLOR.wallGrey, COLOR.ceiling]],
  [{ roughness: 0.16, metalness: 0, pattern: 0 }, [COLOR.screen, COLOR.marble]],
  [
    { roughness: 0.95, metalness: 0, pattern: 2 },
    [
      COLOR.mesh,
      COLOR.green,
      COLOR.lime,
      COLOR.blue,
      COLOR.teal,
      COLOR.magenta,
      COLOR.orange,
      COLOR.panelGrey,
      COLOR.red,
      COLOR.cream,
      COLOR.sweater,
      COLOR.navy,
      COLOR.denim,
      COLOR.tee,
      COLOR.charcoal,
    ],
  ],
];
const finishOf = (color: string): Finish =>
  FINISHES.find(([, colors]) => colors.includes(color))?.[0] ?? PLAIN;

/** Kutu kenarlarının varsayılan yumuşaklığı. */
const EDGE = 0.018;
/** Bundan küçük yuvarlaklar ekranda da küçük kalır; daha az üçgenle çizilir. */
const SMALL = 0.036;

/** Bütün `Kit` parçalarının paylaştığı tek malzeme; renk ve yüzey köşe noktalarında. */
export const surface = finished(
  new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide }),
);

export type Triple = [number, number, number];

/** `loft` kesiti: yükseklik, yarı genişlik, yarı derinlik ve isteğe bağlı ileri-geri kayma. */
export type Ring = [y: number, halfWidth: number, halfDepth: number, shift?: number];

/** Renkli ilkel parçaları tek geometride birleştirir: her eşya tek çizim çağrısı olur. */
export class Kit {
  private parts: THREE.BufferGeometry[] = [];

  add(
    source: THREE.BufferGeometry,
    color: string,
    position: Triple = [0, 0, 0],
    rotation: Triple = [0, 0, 0],
  ): this {
    for (const name of Object.keys(source.attributes)) {
      if (name !== 'position' && name !== 'normal') source.deleteAttribute(name);
    }
    // Komşu üçgenler köşelerini paylaşır; ekran kartı her köşeyi bir kez işler.
    const part = source.index ? source : mergeVertices(source);
    part.setAttribute('grain', grainOf(part));
    part.applyMatrix4(
      new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...rotation)).setPosition(...position),
    );
    const { r, g, b } = new THREE.Color(color);
    const { roughness, metalness, pattern } = finishOf(color);
    part.setAttribute('color', constant(part, [r, g, b]));
    part.setAttribute('finish', constant(part, [roughness, metalness, pattern]));
    this.parts.push(part);
    return this;
  }

  /** Keskin kenarlı kutu: duvar gibi birbirine bitişen büyük yüzeyler için. */
  block(size: Triple, position: Triple, color: string, rotation?: Triple): this {
    return this.add(new THREE.BoxGeometry(...size), color, position, rotation);
  }

  /** Kenarları hafif yumuşak kutu; çok ince parçalar keskin kalır. */
  box(size: Triple, position: Triple, color: string, rotation?: Triple): this {
    const radius = Math.min(EDGE, Math.min(...size) * 0.45);
    if (radius < 0.004) return this.block(size, position, color, rotation);
    return this.add(new RoundedBoxGeometry(...size, 2, radius), color, position, rotation);
  }

  /** Köşeleri belirgin yuvarlatılmış kutu. */
  soft(size: Triple, radius: number, position: Triple, color: string, rotation?: Triple): this {
    const segments = radius < SMALL ? 2 : 4;
    return this.add(new RoundedBoxGeometry(...size, segments, radius), color, position, rotation);
  }

  ball(radii: Triple, position: Triple, color: string, rotation?: Triple): this {
    const [around, up] = Math.max(...radii) < SMALL ? [16, 10] : [28, 18];
    return this.add(new THREE.SphereGeometry(1, around, up).scale(...radii), color, position, rotation);
  }

  cyl(
    radiusTop: number,
    radiusBottom: number,
    height: number,
    position: Triple,
    color: string,
    rotation?: Triple,
    segments = 28,
  ): this {
    return this.add(
      new THREE.CylinderGeometry(radiusTop, radiusBottom, height, segments),
      color,
      position,
      rotation,
    );
  }

  /** Uçları yarım küre silindir; `height` uçlar dahil toplam boy. */
  pill(radius: number, height: number, position: Triple, color: string, rotation?: Triple): this {
    return this.add(new THREE.CapsuleGeometry(radius, height - radius * 2, 8, 24), color, position, rotation);
  }

  /** Ön yüzünün köşeleri `radius` kadar yuvarlatılmış ince levha. */
  slab([w, h, depth]: Triple, radius: number, position: Triple, color: string, rotation?: Triple): this {
    const bevel = Math.min(0.012, depth * 0.4);
    const [x, y, r] = [w / 2 - bevel, h / 2 - bevel, radius - bevel];
    const shape = new THREE.Shape();
    shape.absarc(x - r, y - r, r, 0, Math.PI / 2);
    shape.absarc(r - x, y - r, r, Math.PI / 2, Math.PI);
    shape.absarc(r - x, r - y, r, Math.PI, Math.PI * 1.5);
    shape.absarc(x - r, r - y, r, Math.PI * 1.5, Math.PI * 2);
    const geometry = new THREE.ExtrudeGeometry(shape, {
      depth: depth - bevel * 2,
      bevelSize: bevel,
      bevelThickness: bevel,
      bevelSegments: 2,
      curveSegments: 8,
    }).translate(0, 0, bevel - depth / 2);
    return this.add(toCreasedNormals(geometry, 0.7), color, position, rotation);
  }

  /** Yatay oval kesitlerden geçen kesintisiz, pürüzsüz gövde; kesitler aşağıdan yukarı sıralanır. */
  loft(rings: Ring[], position: Triple, color: string, rotation?: Triple): this {
    return this.add(loftGeometry(rings), color, position, rotation);
  }

  /** Noktalardan geçen, iki ucu incelen saç tutamı. */
  lock(points: Triple[], radius: number, color: string): this {
    const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
    const [along, around] = [16, 10];
    const geometry = new THREE.TubeGeometry(curve, along, radius, around);
    const { position } = geometry.attributes;
    const vertex = new THREE.Vector3();
    for (let i = 0; i < position.count; i++) {
      const t = Math.floor(i / (around + 1)) / along;
      const taper = Math.sin(Math.PI * (0.12 + 0.86 * t)) ** 0.6;
      const center = curve.getPointAt(t);
      vertex.fromBufferAttribute(position, i).sub(center).multiplyScalar(taper).add(center);
      position.setXYZ(i, vertex.x, vertex.y, vertex.z);
    }
    geometry.computeVertexNormals();
    return this.add(geometry, color);
  }

  /** Son eklenen parçaya, `amount` işlevinin verdiği oranda (0–1) başka bir renk karıştırır. */
  tint(color: string, amount: (x: number, y: number, z: number) => number): this {
    const { position, color: base } = this.parts.at(-1)!.attributes;
    const target = new THREE.Color(color);
    const mixed = new THREE.Color();
    for (let i = 0; i < position.count; i++) {
      mixed.setRGB(base.getX(i), base.getY(i), base.getZ(i));
      mixed.lerp(target, amount(position.getX(i), position.getY(i), position.getZ(i)));
      base.setXYZ(i, mixed.r, mixed.g, mixed.b);
    }
    return this;
  }

  build(): THREE.BufferGeometry {
    return mergeGeometries(this.parts);
  }

  mesh({ castShadow = true } = {}): THREE.Mesh {
    const mesh = new THREE.Mesh(this.build(), surface);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    return mesh;
  }
}

function constant(part: THREE.BufferGeometry, value: Triple): THREE.BufferAttribute {
  const values = Array.from({ length: part.attributes.position.count }, () => value).flat();
  return new THREE.Float32BufferAttribute(values, 3);
}

/** Parçanın kendi içindeki konum; x her zaman en uzun kenar olur ki ahşap damarı boyuna aksın. */
function grainOf(part: THREE.BufferGeometry): THREE.BufferAttribute {
  part.computeBoundingBox();
  const size = part.boundingBox!.getSize(new THREE.Vector3()).toArray();
  const long = size.indexOf(Math.max(...size));
  const { array } = part.attributes.position;
  const grain = Array.from(array, (_, i) => array[i - (i % 3) + (((i % 3) + long) % 3)]);
  return new THREE.Float32BufferAttribute(grain, 3);
}

function loftGeometry(rings: Ring[]): THREE.BufferGeometry {
  const [around, up] = [36, (rings.length - 1) * 6];
  const outline = new THREE.CatmullRomCurve3(rings.map(([y, w, d]) => new THREE.Vector3(w, y, d)));
  const spine = new THREE.CatmullRomCurve3(rings.map(([y, , , shift = 0]) => new THREE.Vector3(0, y, shift)));
  const position: number[] = [];
  const index: number[] = [];
  for (let j = 0; j <= up; j++) {
    const { x: w, y, z: d } = outline.getPoint(j / up);
    const { z: shift } = spine.getPoint(j / up);
    for (let i = 0; i < around; i++) {
      const angle = (i / around) * Math.PI * 2;
      position.push(Math.cos(angle) * Math.max(0, w), y, shift - Math.sin(angle) * Math.max(0, d));
      if (j === up) continue;
      const [a, b] = [j * around + i, j * around + ((i + 1) % around)];
      index.push(a, b, b + around, a, b + around, a + around);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

/** Kendi malzemesi olan düz yüzeyler (cam, doku, ışık) için. */
export function plane(
  width: number,
  height: number,
  material: THREE.Material,
  position: Triple,
  rotation: Triple = [0, 0, 0],
): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), material);
  mesh.position.set(...position);
  mesh.rotation.set(...rotation);
  return mesh;
}

/** Işıktan etkilenmeyen, kendi rengiyle parlayan yüzey; `strength` 1'i aşınca ışık kaynağı gibi parlar. */
export const glow = (color: string, strength = 1) =>
  new THREE.MeshBasicMaterial({
    color: new THREE.Color(color).multiplyScalar(strength),
    side: THREE.DoubleSide,
  });
