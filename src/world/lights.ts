import * as THREE from 'three';
import { DESK, DESK_LAMPS, ROOM, STUB, WINDOW, WINDOW_BAYS, seats } from '../layout';

const { width: W, depth: D } = ROOM;
const SUN = new THREE.Vector3(W / 2 + 5, 6.2, -6);
const SUN_TARGET = new THREE.Vector3(W / 2, 0, 8);
/** Çevre ışığı dolguyu üstlenince düz dolgudan geriye kalan pay. */
const AMBIENT_AFTER_CAPTURE = 0.38;

/** Pencerelerden giren alçak akşam güneşi, tavandan yumuşak dolgu ve masa lambaları. */
export class Lights {
  readonly root = new THREE.Group();
  private readonly ambient = new THREE.HemisphereLight('#fff9f1', '#efe4d6', 2.5);
  private readonly shadows: THREE.DirectionalLightShadow[];
  private next = 0;

  constructor() {
    const sun = shadowLight('#ffd3a0', 4.4, 2048);
    // Gölge alanı cam bölmenin arkasındaki koridoru da kaplar; dışında kalan yüzey güneş alırdı.
    sun.position.copy(SUN);
    sun.target.position.copy(SUN_TARGET);
    sun.shadow.camera.far = 30;

    const fill = shadowLight('#fff3e2', 0.8, 1024);
    fill.position.set(W / 2 - 1.5, 11, D / 2 + 3);
    fill.target.position.set(W / 2, 0, D / 2);
    fill.shadow.camera.far = 16;

    this.root.add(this.ambient, sun, sun.target, sunShade(), fill, fill.target, ...lampLights());
    this.shadows = [sun.shadow, fill.shadow];
  }

  /**
   * Odanın kendisini çevre ışığına çevirir: duvar ve zeminin rengi eşyaya yansır, parlak yüzeyler
   * gerçek pencereleri ve lambaları gösterir. Oda durağan olduğu için bir kez yapılır.
   */
  captureRoom(renderer: THREE.WebGLRenderer, scene: THREE.Scene): void {
    const generator = new THREE.PMREMGenerator(renderer);
    const position = new THREE.Vector3(W / 2, 1.5, D / 2);
    scene.environment = generator.fromScene(scene, 0, 0.05, 40, { position }).texture;
    generator.dispose();
    this.ambient.intensity *= AMBIENT_AFTER_CAPTURE;
  }

  /** Oda durağan; gölgeler yalnızca karakter için, her karede bir ışık sırayla yenilenir. */
  update(): void {
    this.shadows[this.next].needsUpdate = true;
    this.next = (this.next + 1) % this.shadows.length;
  }

  /** Bütün gölgeleri bir sonraki karede yeniler. */
  refresh(): void {
    for (const shadow of this.shadows) shadow.needsUpdate = true;
  }
}

function shadowLight(color: string, intensity: number, resolution: number): THREE.DirectionalLight {
  const light = new THREE.DirectionalLight(color, intensity);
  light.castShadow = true;
  light.shadow.autoUpdate = false;
  light.shadow.needsUpdate = true;
  light.shadow.mapSize.set(resolution, resolution);
  light.shadow.normalBias = 0.03;
  light.shadow.radius = 4;
  Object.assign(light.shadow.camera, { left: -12, right: 12, top: 9, bottom: -9, near: 1 });
  return light;
}

/** Güneşi yalnızca pencere açıklıklarından geçiren görünmez perde. */
function sunShade(): THREE.Mesh {
  const wall = rectangle(new THREE.Shape(), -20, -2, W + 20, 14);
  for (const { x0, x1 } of WINDOW_BAYS) {
    wall.holes.push(rectangle(new THREE.Path(), x0, WINDOW.sill, x1, WINDOW.head));
  }
  const column = new THREE.PlaneGeometry(STUB.maxZ, ROOM.height)
    .rotateY(Math.PI / 2)
    .translate((STUB.minX + STUB.maxX) / 2, ROOM.height / 2, STUB.maxZ / 2);
  const material = new THREE.MeshBasicMaterial({
    colorWrite: false,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const shade = new THREE.Mesh(new THREE.ShapeGeometry(wall).translate(0, 0, -0.12), material);
  shade.add(new THREE.Mesh(column, material));
  shade.traverse((part) => (part.castShadow = true));
  return shade;
}

function rectangle<T extends THREE.Path>(path: T, x0: number, y0: number, x1: number, y1: number): T {
  path.moveTo(x0, y0).lineTo(x1, y0).lineTo(x1, y1).lineTo(x0, y1).closePath();
  return path;
}

function lampLights(): THREE.PointLight[] {
  return seats()
    .filter(({ id }) => DESK_LAMPS.includes(id))
    .map(({ x, z }) => {
      const light = new THREE.PointLight('#ffc27a', 1, 2.8);
      light.position.set(x, DESK.height + 0.5, z);
      return light;
    });
}
