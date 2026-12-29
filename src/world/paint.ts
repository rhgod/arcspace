import type * as THREE from 'three';

const NOISE = /* glsl */ `
varying vec3 vPaint;
float paintHash(vec3 p) {
  p = fract(p * 0.3183 + 0.1) * 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}
float paintNoise(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  vec2 e = vec2(0.0, 1.0);
  return mix(
    mix(mix(paintHash(i), paintHash(i + e.yxx), f.x), mix(paintHash(i + e.xyx), paintHash(i + e.yyx), f.x), f.y),
    mix(mix(paintHash(i + e.xxy), paintHash(i + e.yxy), f.x), mix(paintHash(i + e.xyy), paintHash(i + 1.0), f.x), f.y),
    f.z);
}`;

/** Geniş lekeler ve dikey fırça izleri; açık tonlar sıcağa, koyu tonlar soğuğa kayar. */
const STROKES = /* glsl */ `
#include <color_fragment>
{
  float wash = paintNoise(vPaint * vec3(2.1, 2.6, 2.1));
  float stroke = paintNoise(vPaint * vec3(16.0, 5.0, 9.0) + wash * 4.0);
  float tone = wash * 0.5 + stroke * 0.5 - 0.5;
  diffuseColor.rgb *= 1.0 + tone * 0.21;
  diffuseColor.rgb *= mix(vec3(1.0), vec3(1.06, 1.0, 0.9), smoothstep(0.0, 0.35, tone));
  diffuseColor.rgb *= mix(vec3(1.0), vec3(0.96, 0.95, 1.03), smoothstep(0.0, 0.35, -tone));
}`;

/** Malzemeye elle boyanmış renk dalgalanması ekler. Desen nesneye bağlıdır, eşya hareket edince kaymaz. */
export function painted<T extends THREE.Material>(material: T): T {
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vPaint;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPaint = position;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${NOISE}`)
      .replace('#include <color_fragment>', STROKES);
  };
  return material;
}
