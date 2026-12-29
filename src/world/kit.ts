import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const COLOR = {
  wall: '#d6d1c6',
  wallGrey: '#8d8a84',
  ceiling: '#e9e7e2',
  frame: '#5d5751',
  dark: '#25272b',
  black: '#1b1c1f',
  mesh: '#50545b',
  metal: '#9a9da2',
  white: '#f1efe9',
  brass: '#c39a4a',
  green: '#93b52e',
  lime: '#b5cf4a',
  blue: '#1f7fb5',
  magenta: '#b3264f',
  orange: '#ee7f2d',
  panelGrey: '#949aa5',
  blind: '#cdb58c',
  marble: '#8a4a3d',
  leaf: '#2f6b46',
  leafLight: '#4f8f4c',
  wood: '#7a4a2c',
  red: '#bf2433',
  skin: '#e0ac86',
  navy: '#2c3e5c',
  denim: '#3f5f85',
} as const;

/** Tüm mat düşük poligonlu parçaların paylaştığı tek malzeme; renk köşe noktalarında. */
export const matte = new THREE.MeshLambertMaterial({
  vertexColors: true,
  flatShading: true,
  side: THREE.DoubleSide,
});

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

  box(size: Triple, position: Triple, color: string, rotation?: Triple): this {
    return this.add(new THREE.BoxGeometry(...size), color, position, rotation);
  }

  /** Köşeleri yumuşatılmış kutu. */
  soft(size: Triple, radius: number, position: Triple, color: string, rotation?: Triple): this {
    return this.add(new RoundedBoxGeometry(...size, 1, radius), color, position, rotation);
  }

  cyl(
    radiusTop: number,
    radiusBottom: number,
    height: number,
    segments: number,
    position: Triple,
    color: string,
    rotation?: Triple,
  ): this {
    return this.add(
      new THREE.CylinderGeometry(radiusTop, radiusBottom, height, segments),
      color,
      position,
      rotation,
    );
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
