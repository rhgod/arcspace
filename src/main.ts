import * as THREE from 'three';
import './style.css';
import { Input } from './input';
import { SPAWN, STAGE } from './layout';
import { TILE_COLORS, buildPicker } from './picker';
import { Picture } from './picture';
import { Player, type Pose } from './player';
import { AutoQuality } from './quality';
import { View } from './view';
import { Cast } from './world/cast';
import { buildFurniture } from './world/furniture';
import { Lights } from './world/lights';
import { buildRoom } from './world/room';

const MAX_PIXEL_RATIO = 2;
const ON_STAGE: Pose = { position: STAGE, facing: STAGE.yaw, speed: 0 };
const MAX_FRAME_SECONDS = 0.05; // sekme arkadan dönünce oyuncu sıçramasın

const canvas = document.querySelector<HTMLCanvasElement>('#scene')!;
const lead = document.querySelector<HTMLElement>('#lead')!;
const startButton = document.querySelector<HTMLButtonElement>('#start')!;
const viewLabel = document.querySelector<HTMLElement>('#view')!;

function createRenderer(): THREE.WebGLRenderer | null {
  try {
    const renderer = new THREE.WebGLRenderer({ canvas });
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.VSMShadowMap; // kumlanmayan, yumuşak kenarlı gölge
    return renderer;
  } catch {
    return null;
  }
}

function run(renderer: THREE.WebGLRenderer): void {
  const player = new Player();
  const view = new View();
  const cast = new Cast();
  const lights = new Lights();

  const input = new Input(canvas);
  input.yaw = SPAWN.yaw;
  input.pitch = -0.16; // tavan değil oda görünsün
  input.onActiveChange = (active) => document.body.classList.toggle('playing', active);
  input.onToggleView = () => {
    view.toggle();
    player.facing = input.yaw;
    viewLabel.textContent = view.thirdPerson ? '3. şahıs' : 'POV';
  };
  startButton.addEventListener('click', () => {
    startButton.blur();
    input.start();
  });

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#ffe9cc');
  scene.add(buildRoom(), buildFurniture(), lights.root);
  lights.captureRoom(renderer, scene);
  scene.add(cast.root);

  const picture = new Picture(renderer);
  buildPicker(cast.portraits(renderer, scene.environment, TILE_COLORS), (index) => {
    cast.select(index);
    lights.refresh();
  });
  const quality = new AutoQuality();
  const resize = () => {
    picture.resize(innerWidth, innerHeight, Math.min(devicePixelRatio, MAX_PIXEL_RATIO), quality.current);
    view.resize(innerWidth, innerHeight);
  };
  addEventListener('resize', resize);
  resize();

  const timer = new THREE.Timer();
  renderer.setAnimationLoop((now) => {
    timer.update(now);
    if (quality.record(timer.getDelta())) resize();
    const dt = Math.min(timer.getDelta(), MAX_FRAME_SECONDS);
    player.update(dt, input);
    if (input.active) view.update(dt, input, player.position);
    else view.showcase(ON_STAGE);
    cast.update(dt, input.active ? player : ON_STAGE);
    const { root } = cast.player;
    const visible = !input.active || view.showsCharacter;
    if (root.visible !== visible) {
      root.visible = visible;
      lights.refresh();
    } else if (visible) {
      lights.update();
    }
    picture.render(scene, view.camera);
  });

  // Tarayıcı konsolundan belirli bir noktaya gidip bakmak için.
  if (import.meta.env.DEV)
    Object.assign(window, {
      arcspace: { player, view, input, cast, scene, renderer, picture, quality, lights },
    });
}

const renderer = createRenderer();
if (renderer) {
  run(renderer);
} else {
  lead.textContent =
    'Tarayıcın WebGL 2 desteklemiyor veya donanım hızlandırma kapalı. Ofisi görmek için ikisini de açman gerekiyor.';
  startButton.remove();
}
