import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { Occlusion, screenVertexShader } from './occlusion';
import type { Quality } from './quality';

const fragmentShader = /* glsl */ `
uniform sampler2D image;
uniform sampler2D occlusion;
varying vec2 vUv;
void main() {
  vec3 color = textureLod(image, vUv, 0.0).rgb;
  // Işık yayan yüzey köşede de olsa kararmaz.
  float lit = smoothstep(0.9, 1.8, max(color.r, max(color.g, color.b)));
  float shade = mix(1.0, textureLod(occlusion, vUv, 0.0).r, 1.0 - lit);
  // Gölge siyaha değil, odadan yansıyan sıcak renge kapanır.
  color *= mix(vec3(shade), vec3(1.0), vec3(0.14, 0.07, 0.03));
  vec2 edge = vUv - 0.5;
  color *= 1.0 - dot(edge, edge) * 0.2;
  gl_FragColor = vec4(color, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  // Bir renk basamağından küçük gürültü: geniş duvarlarda tonlar şerit şerit ayrılmaz.
  gl_FragColor.rgb += (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5) / 255.0;
}`;

/** Sahneyi kenarları yumuşatılmış ara tuvale çizer; köşe gölgesi ve ton eşlemeyle ekrana aktarır. */
export class Picture {
  private readonly target = new THREE.WebGLRenderTarget(1, 1, {
    type: THREE.HalfFloatType,
    depthTexture: new THREE.DepthTexture(1, 1),
  });
  private readonly occlusion = new Occlusion(this.target.depthTexture!);
  private readonly quad = new FullScreenQuad(
    new THREE.ShaderMaterial({
      vertexShader: screenVertexShader,
      fragmentShader,
      uniforms: {
        image: { value: this.target.texture },
        occlusion: { value: this.occlusion.texture },
      },
      depthTest: false,
      depthWrite: false,
    }),
  );

  constructor(private readonly renderer: THREE.WebGLRenderer) {
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
  }

  resize(width: number, height: number, pixelRatio: number, { scale, samples }: Quality): void {
    this.renderer.setPixelRatio(pixelRatio);
    this.renderer.setSize(width, height, false);
    const [w, h] = [width, height].map((side) => Math.max(1, Math.round(side * pixelRatio * scale)));
    if (this.target.samples !== samples) {
      this.target.samples = samples;
      this.target.dispose(); // örnek sayısı ancak hedef yeniden kurulunca değişir
    }
    this.target.setSize(w, h);
    this.occlusion.resize(w, h);
  }

  render(scene: THREE.Scene, camera: THREE.PerspectiveCamera): void {
    this.renderer.setRenderTarget(this.target);
    this.renderer.render(scene, camera);
    this.occlusion.render(this.renderer, camera);
    this.renderer.setRenderTarget(null);
    this.quad.render(this.renderer);
  }
}
