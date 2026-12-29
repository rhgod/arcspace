import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

export const screenVertexShader = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}`;

const VIEW_DEPTH = /* glsl */ `
#include <packing>
uniform sampler2D depth;
uniform vec2 clip;
varying vec2 vUv;
float viewDepth(vec2 uv) {
  return -perspectiveDepthToViewZ(textureLod(depth, uv, 0.0).r, clip.x, clip.y);
}`;

const occlusionShader = /* glsl */ `
${VIEW_DEPTH}
uniform vec2 texel;
uniform vec2 halfView;
const int SAMPLES = 10;
const float RADIUS = 0.42;

vec3 viewPosition(vec2 uv) {
  float z = viewDepth(uv);
  return vec3((uv * 2.0 - 1.0) * halfView * z, -z);
}
/** İki komşudan yakın olanı seçer: eşya kenarında yüzey yönü bozulmaz. */
vec3 slope(vec3 center, vec2 step) {
  vec3 ahead = viewPosition(vUv + step) - center;
  vec3 behind = center - viewPosition(vUv - step);
  return abs(ahead.z) < abs(behind.z) ? ahead : behind;
}
void main() {
  vec3 center = viewPosition(vUv);
  vec3 normal = normalize(cross(slope(center, vec2(texel.x, 0.0)), slope(center, vec2(0.0, texel.y))));
  vec2 cell = mod(floor(gl_FragCoord.xy), 4.0);
  float turn = mod(cell.x * 5.0 + cell.y * 7.0 + cell.x * cell.y * 3.0, 16.0) / 16.0;
  vec2 reach = min(vec2(0.18), RADIUS / (-center.z * halfView * 2.0));
  float blocked = 0.0;
  for (int i = 0; i < SAMPLES; i++) {
    float t = (float(i) + 0.5 + turn * 0.5) / float(SAMPLES);
    float angle = float(i) * 2.399963 + turn * 6.2831853;
    vec3 toward = viewPosition(vUv + vec2(cos(angle), sin(angle)) * t * reach) - center;
    float squared = dot(toward, toward);
    float falloff = max(0.0, 1.0 - squared / (RADIUS * RADIUS));
    blocked += falloff * max(0.0, dot(toward, normal) / sqrt(squared + 1e-5) - 0.12);
  }
  gl_FragColor = vec4(clamp(1.0 - blocked * 2.1 / float(SAMPLES), 0.0, 1.0));
}`;

/** Örnek deseni 4×4 piksellik karelerde yinelenir; aynı boyda ortalama alınca kumlanma kalmaz. */
const smoothShader = /* glsl */ `
${VIEW_DEPTH}
uniform sampler2D occlusion;
uniform vec2 texel;
void main() {
  float center = viewDepth(vUv);
  float total = 0.0;
  float weights = 1e-4;
  for (int x = 0; x < 4; x++) {
    for (int y = 0; y < 4; y++) {
      vec2 uv = vUv + (vec2(x, y) - 1.5) * texel;
      float weight = max(1e-3, 1.0 - abs(viewDepth(uv) - center) / (0.04 * center));
      total += textureLod(occlusion, uv, 0.0).r * weight;
      weights += weight;
    }
  }
  gl_FragColor = vec4(total / weights);
}`;

const singleChannel = () =>
  new THREE.WebGLRenderTarget(1, 1, { format: THREE.RedFormat, depthBuffer: false });

const screenMaterial = (fragmentShader: string, uniforms: Record<string, THREE.IUniform>) =>
  new THREE.ShaderMaterial({
    vertexShader: screenVertexShader,
    fragmentShader,
    uniforms,
    depthTest: false,
    depthWrite: false,
  });

/** Köşelerde ve eşya diplerinde ışığın azalması; yarı çözünürlükte, derinlik görüntüsünden hesaplanır. */
export class Occlusion {
  private readonly raw = singleChannel();
  private readonly smoothed = singleChannel();
  private readonly texel = { value: new THREE.Vector2() };
  private readonly clip = { value: new THREE.Vector2() };
  private readonly halfView = { value: new THREE.Vector2() };
  private readonly measure: FullScreenQuad;
  private readonly smooth: FullScreenQuad;

  constructor(depthTexture: THREE.DepthTexture) {
    const shared = { depth: { value: depthTexture }, texel: this.texel, clip: this.clip };
    this.measure = new FullScreenQuad(
      screenMaterial(occlusionShader, { ...shared, halfView: this.halfView }),
    );
    this.smooth = new FullScreenQuad(
      screenMaterial(smoothShader, { ...shared, occlusion: { value: this.raw.texture } }),
    );
  }

  get texture(): THREE.Texture {
    return this.smoothed.texture;
  }

  resize(width: number, height: number): void {
    const [w, h] = [Math.ceil(width / 2), Math.ceil(height / 2)];
    this.raw.setSize(w, h);
    this.smoothed.setSize(w, h);
    this.texel.value.set(1 / w, 1 / h);
  }

  render(renderer: THREE.WebGLRenderer, camera: THREE.PerspectiveCamera): void {
    const halfHeight = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    this.halfView.value.set(halfHeight * camera.aspect, halfHeight);
    this.clip.value.set(camera.near, camera.far);
    renderer.setRenderTarget(this.raw);
    this.measure.render(renderer);
    renderer.setRenderTarget(this.smoothed);
    this.smooth.render(renderer);
  }
}
