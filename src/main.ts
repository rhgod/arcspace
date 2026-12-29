import * as THREE from 'three';
import './style.css';
import { PaintedCanvas } from './canvas';
import { Input } from './input';
import { SPAWN } from './layout';
import { Player } from './player';
import { View } from './view';
import { Character } from './world/character';
import { buildFurniture } from './world/furniture';
import { Lights } from './world/lights';
import { buildRoom } from './world/room';

const MAX_PIXEL_RATIO = 1.5;
/** Boya filtresinin maliyeti pikselle artar; bu sınır zayıf ekran kartlarında da akıcılığı korur. */
const MAX_PIXELS = 1.45e6;
const MAX_FRAME_SECONDS = 0.05; // sekme arkadan dönünce oyuncu sıçramasın

const canvas = document.querySelector<HTMLCanvasElement>('#scene')!;
const lead = document.querySelector<HTMLElement>('#lead')!;
const startButton = document.querySelector<HTMLButtonElement>('#start')!;
const viewLabel = document.querySelector<HTMLElement>('#view')!;

function createRenderer(): THREE.WebGLRenderer | null {
  try {
    const renderer = new THREE.WebGLRenderer({ canvas });
    renderer.shadowMap.enabled = true;
    return renderer;
  } catch {
    return null;
  }
}

function run(renderer: THREE.WebGLRenderer): void {
  const player = new Player();
  const view = new View();
  const character = new Character();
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
  scene.background = new THREE.Color('#ffd9a0');
  scene.add(buildRoom(), buildFurniture(), lights.root, character.root);

  const painting = new PaintedCanvas(renderer);
  const resize = () => {
    painting.resize(
      innerWidth,
      innerHeight,
      Math.min(devicePixelRatio, MAX_PIXEL_RATIO, Math.sqrt(MAX_PIXELS / (innerWidth * innerHeight))),
    );
    view.resize(innerWidth, innerHeight);
  };
  addEventListener('resize', resize);
  resize();

  const timer = new THREE.Timer();
  renderer.setAnimationLoop((now) => {
    timer.update(now);
    const dt = Math.min(timer.getDelta(), MAX_FRAME_SECONDS);
    player.update(dt, input);
    view.update(dt, input, player.position);
    character.update(dt, player);
    if (character.root.visible !== view.showsCharacter) {
      character.root.visible = view.showsCharacter;
      lights.refresh();
    } else if (character.root.visible) {
      lights.update();
    }
    painting.render(scene, view.camera);
  });

  // Tarayıcı konsolundan belirli bir noktaya gidip bakmak için.
  if (import.meta.env.DEV)
    Object.assign(window, { arcspace: { player, view, input, character, scene, renderer, painting } });
}

const renderer = createRenderer();
if (renderer) {
  run(renderer);
} else {
  lead.textContent =
    'Tarayıcın WebGL 2 desteklemiyor veya donanım hızlandırma kapalı. Ofisi görmek için ikisini de açman gerekiyor.';
  startButton.remove();
}
