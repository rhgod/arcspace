import type * as THREE from 'three';

/** Parçanın yüzeyi: ışığı nasıl yansıttığı ve üstündeki ince doku. */
export interface Finish {
  roughness: number;
  metalness: number;
  /** 0: düz, 1: ahşap damarı ve saç teli, 2: kumaş örgüsü. */
  pattern: 0 | 1 | 2;
}

const VERTEX_VARYINGS = /* glsl */ `
#include <common>
attribute vec3 finish;
attribute vec3 grain;
varying vec3 vFinish;
varying vec3 vGrain;`;

const FRAGMENT_HELPERS = /* glsl */ `
#include <common>
varying vec3 vFinish;
varying vec3 vGrain;
float grainHash(vec3 p) {
  p = fract(p * 0.3183 + 0.1) * 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}
float grainNoise(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  vec2 e = vec2(0.0, 1.0);
  return mix(
    mix(mix(grainHash(i), grainHash(i + e.yxx), f.x), mix(grainHash(i + e.xyx), grainHash(i + e.yyx), f.x), f.y),
    mix(mix(grainHash(i + e.xxy), grainHash(i + e.yxy), f.x), mix(grainHash(i + e.xyy), grainHash(i + 1.0), f.x), f.y),
    f.z);
}
/** Pikselden ince kalan dokuyu siler; yoksa uzakta titrer. */
float visibleDetail(vec3 p) {
  vec3 size = fwidth(p);
  return 1.0 - smoothstep(0.35, 1.0, max(size.x, max(size.y, size.z)));
}`;

const PATTERN = /* glsl */ `
#include <color_fragment>
float woodTone = 0.0;
if (vFinish.z > 0.5 && vFinish.z < 1.5) {
  vec3 broad = vGrain * vec3(1.6, 13.0, 13.0);
  vec3 fine = vGrain * vec3(7.0, 150.0, 150.0);
  float bend = grainNoise(broad);
  woodTone = (bend - 0.5) * 0.2 + (grainNoise(fine + bend * 5.0) - 0.5) * 0.24 * visibleDetail(fine);
  diffuseColor.rgb *= 1.0 + woodTone;
} else if (vFinish.z > 1.5) {
  vec3 yarn = vGrain * 420.0;
  diffuseColor.rgb *= 1.0 + (grainNoise(yarn) - 0.5) * 0.3 * visibleDetail(yarn);
}`;

/** Kumaşın kenarında ışığı tutan ince tüy. */
const FUZZ = /* glsl */ `
#include <normal_fragment_maps>
if (vFinish.z > 1.5) {
  float rim = 1.0 - abs(dot(normal, normalize(vViewPosition)));
  diffuseColor.rgb *= 1.0 + 0.35 * rim * rim * rim;
}`;

/** Malzemeye `Kit` parçalarının köşe noktalarında taşıdığı `Finish` değerlerini okutur. */
export function finished(material: THREE.MeshStandardMaterial): THREE.MeshStandardMaterial {
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', VERTEX_VARYINGS)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvFinish = finish;\nvGrain = grain;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', FRAGMENT_HELPERS)
      .replace('#include <color_fragment>', PATTERN)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vFinish.x - woodTone * 0.5;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vFinish.y;')
      .replace('#include <normal_fragment_maps>', FUZZ);
  };
  return material;
}
