import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

/** Fırça darbesinin ekran yüksekliğine oranı: her çözünürlükte aynı kalınlıkta görünür. */
const BRUSH = 1 / 190;

const vertexShader = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}`;

/**
 * Kuwahara filtresi: her piksel, çevresindeki sekiz dilimden en düzgün olanların rengini alır.
 * Kenarlar keskin kalırken yüzeyler fırça darbesi gibi düzleşir.
 */
const fragmentShader = /* glsl */ `
uniform sampler2D image;
uniform vec2 brush;
varying vec2 vUv;

vec3 pick(vec2 uv) {
  return sqrt(min(textureLod(image, uv, 0.0).rgb, vec3(1.6)));
}

vec3 toneMap(vec3 c) {
  vec3 shoulder = 0.74 + 0.26 * (1.0 - exp(-(c - 0.74) / 0.26));
  return mix(c, shoulder, step(0.74, c));
}

void main() {
  vec3 center = pick(vUv);
  vec3 total = vec3(0.0);
  float weights = 0.0;
  for (int sector = 0; sector < 8; sector++) {
    vec3 mean = center;
    vec3 squares = center * center;
    for (int ring = 1; ring <= 2; ring++) {
      for (int side = -1; side <= 1; side++) {
        float angle = float(sector) * 0.7853982 + float(side) * 0.26;
        vec3 c = pick(vUv + vec2(cos(angle), sin(angle)) * brush * float(ring) / 2.0);
        mean += c;
        squares += c * c;
      }
    }
    mean /= 7.0;
    vec3 variance = abs(squares / 7.0 - mean * mean);
    float weight = 1.0 / (1.0 + pow(420.0 * (variance.r + variance.g + variance.b), 3.0));
    total += mean * weight;
    weights += weight;
  }
  vec3 color = weights > 1e-4 ? total / weights : center;
  color = toneMap(color * color);
  vec2 edge = vUv - 0.5;
  color *= 1.0 - dot(edge, edge) * 0.4;
  gl_FragColor = vec4(color, 1.0);
  #include <colorspace_fragment>
}`;

/** Sahneyi önce ara tuvale çizer, sonra boya filtresiyle ekrana aktarır. */
export class PaintedCanvas {
  private readonly target = new THREE.WebGLRenderTarget(1, 1, {
    // Piksel başına 32 bit HDR: yarım duyarlıktan (64 bit) belirgin hızlı okunur.
    format: THREE.RGBFormat,
    type: THREE.UnsignedInt101111Type,
    samples: 4,
  });
  private readonly brush = new THREE.Vector2();
  private readonly quad = new FullScreenQuad(
    new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: { image: { value: this.target.texture }, brush: { value: this.brush } },
      depthTest: false,
      depthWrite: false,
    }),
  );

  constructor(private readonly renderer: THREE.WebGLRenderer) {}

  resize(width: number, height: number, pixelRatio: number): void {
    this.renderer.setPixelRatio(pixelRatio);
    this.renderer.setSize(width, height, false);
    this.target.setSize(Math.round(width * pixelRatio), Math.round(height * pixelRatio));
    this.brush.set((BRUSH * height) / width, BRUSH);
  }

  render(scene: THREE.Scene, camera: THREE.Camera): void {
    this.renderer.setRenderTarget(this.target);
    this.renderer.render(scene, camera);
    this.renderer.setRenderTarget(null);
    this.quad.render(this.renderer);
  }
}
