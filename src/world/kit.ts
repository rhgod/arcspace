import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { painted } from './paint';

/** Sıcak akşamüstü paleti: saf gri ve siyah yok, her ton biraz kahveye yatar. */
export const COLOR = {
  wall: '#f2ddb9',
  wallGrey: '#b79a7f',
  ceiling: '#f6e7cb',
  frame: '#7a4a2b',
  dark: '#463733',
  black: '#352a28',
  mesh: '#5d7a70',
  metal: '#c0a07a',
  white: '#f3e6cc',
  cream: '#f3dcae',
  desk: '#dba56b',
  walnut: '#6f452c',
  oak: '#b98250',
  brass: '#d39b45',
  green: '#7f9f45',
  lime: '#bcc24c',
  blue: '#3d849b',
  teal: '#3f7f78',
  magenta: '#bd4a42',
  orange: '#e58239',
  panelGrey: '#cdbdb0',
  marble: '#a9683f',
  leaf: '#4b8650',
  leafLight: '#76a853',
  terracotta: '#c8683f',
  wood: '#7a4a2c',
  red: '#c5453a',
  skin: '#f0bd95',
  blush: '#ea8c7c',
  sweater: '#6d9c3c',
  scarf: '#e0733a',
  navy: '#3b5570',
  denim: '#456a94',
  screen: '#474a5c',
} as const;

/** Kutu kenarlarının varsayılan yumuşaklığı. */
const EDGE = 0.018;

/** Bütün boyalı parçaların paylaştığı tek malzeme; renk köşe noktalarında. */
export const matte = painted(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));

export type Triple = [number, number, number];

/** Renkli ilkel parçaları tek geometride birleştirir: her eşya tek çizim çağrısı olur. */
export class Kit {
  private parts: THREE.BufferGeometry[] = [];

  add(
    source: THREE.BufferGeometry,
    color: string,
    position: Triple = [0, 0, 0],
    rotation: Triple = [0, 0, 0],
  ): this {
    const part = source.index ? source.toNonIndexed() : source;
    for (const name of Object.keys(part.attributes)) {
      if (name !== 'position' && name !== 'normal') part.deleteAttribute(name);
    }
    part.applyMatrix4(
      new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...rotation)).setPosition(...position),
    );
    const { r, g, b } = new THREE.Color(color);
    const colors = Array.from({ length: part.attributes.position.count }, () => [r, g, b]).flat();
    part.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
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
    return this.add(new RoundedBoxGeometry(...size, 1, radius), color, position, rotation);
  }

  /** Köşeleri belirgin yuvarlatılmış kutu. */
  soft(size: Triple, radius: number, position: Triple, color: string, rotation?: Triple): this {
    return this.add(new RoundedBoxGeometry(...size, 2, radius), color, position, rotation);
  }

  ball(radii: Triple, position: Triple, color: string, rotation?: Triple): this {
    return this.add(new THREE.SphereGeometry(1, 18, 12).scale(...radii), color, position, rotation);
  }

  cyl(
    radiusTop: number,
    radiusBottom: number,
    height: number,
    position: Triple,
    color: string,
    rotation?: Triple,
    segments = 16,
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
    return this.add(new THREE.CapsuleGeometry(radius, height - radius * 2, 6, 16), color, position, rotation);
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
      curveSegments: 6,
    }).translate(0, 0, bevel - depth / 2);
    return this.add(geometry, color, position, rotation);
  }

  build(): THREE.BufferGeometry {
    return mergeGeometries(this.parts);
  }

  mesh({ castShadow = true } = {}): THREE.Mesh {
    const mesh = new THREE.Mesh(this.build(), matte);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    return mesh;
  }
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

/** Işıktan etkilenmeyen, kendi rengiyle parlayan yüzey. */
export const glow = (color: string) => new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide });
