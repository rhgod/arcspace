import * as THREE from 'three';
import './style.css';
import { Desktop } from './desktop/desktop';
import { find } from './dom';
import { Hud } from './hud';
import { Input } from './input';
import { Interactions } from './interactions';
import { SPAWN, STAGE, seats } from './layout';
import { TILE_COLORS, buildPicker } from './picker';
import { Picture } from './picture';
import { Player, type Pose } from './player';
import { AutoQuality, PHONE_LEVEL } from './quality';
import { Speech } from './speech';
import { load, save } from './storage';
import { TouchControls } from './touch';
import { View } from './view';
import { Voice } from './voice';
import { Television } from './world/appliances';
import { Cast } from './world/cast';
import { buildFurniture, type Workstation } from './world/furniture';
import { Lights } from './world/lights';
import { PEOPLE } from './world/people';
import { buildRoom } from './world/room';

const MAX_PIXEL_RATIO = 2;
const ON_STAGE: Pose = { position: STAGE, facing: STAGE.yaw, speed: 0 };
/** Kısa kenarı bundan küçük ekranda masaüstü monitöre sığmaz, bütün ekranı kaplar (px). */
const PHONE_SIDE = 560;
const MAX_FRAME_SECONDS = 0.05; // sekme arkadan dönünce oyuncu sıçramasın

const canvas = find<HTMLCanvasElement>('#scene');
const lead = find('#lead');
const startButton = find<HTMLButtonElement>('#start');

/** Kaydırıcıyı saklanan değerle başlatır; her değişikliği uygular ve saklar. */
function bindSlider(selector: string, key: string, apply: (value: number) => void): void {
  const slider = find<HTMLInputElement>(selector);
  slider.valueAsNumber = load(key, 1);
  apply(slider.valueAsNumber);
  slider.addEventListener('input', () => {
    apply(slider.valueAsNumber);
    save(key, slider.valueAsNumber);
  });
}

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
  const hud = new Hud();
  const voice = new Voice();
  const speech = new Speech(voice);
  const furniture = buildFurniture();
  const television = new Television();

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#ffe9cc');
  scene.add(buildRoom(), furniture.root, television, lights.root);
  lights.captureRoom(renderer, scene);
  scene.add(cast.root);

  const input = new Input(canvas);
  input.yaw = SPAWN.yaw;
  input.pitch = -0.16; // tavan değil oda görünsün

  /** Ekranına bakılan bilgisayar. */
  let computer: Workstation | null = null;
  const interactions = new Interactions(scene, furniture, television, cast, player, {
    onChange: () => lights.refresh(),
    onSit: ({ seat }) => {
      view.glide();
      input.yaw = seat.yaw;
      input.pitch = -0.12;
      hud.setSeated(true);
    },
    onStand: () => {
      view.glide();
      hud.setSeated(false);
    },
    onUseComputer: (workstation) => {
      computer = workstation;
      setWallpaper(desktop.wallpaperIndex);
      view.glide();
      input.suspend();
      document.body.classList.add('computing');
    },
    onSay: (speaker, text) => speech.say(speaker, text),
  });

  const portraits = cast.portraits(renderer, scene.environment, TILE_COLORS);
  const wallpaperUrls = furniture.wallpapers.map(({ map }) =>
    (map!.image as HTMLCanvasElement).toDataURL('image/jpeg', 0.92),
  );
  const desktop = new Desktop(find('#desktop'), wallpaperUrls, {
    onWallpaper: (index) => setWallpaper(index),
    onLeave: () => {
      desktop.hide();
      computer = null;
      view.glide();
      input.resume();
      document.body.classList.remove('computing');
    },
  });
  /** Masaüstü açıkken arkasındaki oda durağandır; yalnızca değişince yeniden çizilir. */
  let roomStale = true;
  /** Bilgisayarın odadaki ekranı masaüstüyle aynı resmi gösterir. */
  const setWallpaper = (index: number) => {
    if (!computer) return;
    computer.display.material = furniture.wallpapers[index];
    computer.display.visible = true;
    roomStale = true;
  };
  const desktopFrame = (display: THREE.Mesh) => {
    if (Math.min(innerWidth, innerHeight) >= PHONE_SIDE) return view.frameOf(display, innerHeight);
    // Klavye açılınca görünen alan daralır; masaüstü üstünde kalır.
    const { width, height, offsetTop: top } = visualViewport!;
    return { width, height, top };
  };
  const showDesktop = ({ seat, display }: Workstation) => {
    const colleagues = seats().flatMap(({ id }): [string, string][] => {
      const colleague = cast.occupant(id);
      return colleague ? [[id, colleague.name]] : [];
    });
    desktop.show(
      {
        user: { name: PEOPLE[cast.playerIndex].name, portrait: portraits[cast.playerIndex] },
        seatId: seat.id,
        colleagues: new Map(colleagues),
      },
      desktopFrame(display),
    );
  };

  buildPicker(portraits, (index) => {
    speech.stop();
    interactions.stand(); // yeni karakter eskisinin koltuğunda kalmasın
    cast.select(index);
    lights.refresh();
  });

  input.onActiveChange = (active) => {
    document.body.classList.toggle('playing', active);
    if (active) return;
    lead.textContent = 'Mola verdin. Kaldığın yerden devam edebilirsin.';
    startButton.textContent = 'Devam et';
    startButton.focus();
  };
  input.onLockChange = (locked) => document.body.classList.toggle('unlocked', !locked);
  input.onInteract = () => interactions.current?.run();
  input.onToggleHelp = () => hud.toggleHelp();
  new TouchControls(canvas, input, (x, y) => {
    if (view.gliding) return;
    interactions.update(view.ray((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2));
    interactions.current?.run();
  });
  find('#prompt').addEventListener('click', () => interactions.current?.run());
  find('#menu-button').addEventListener('click', () => input.pause());
  find('#view-button').addEventListener('click', () => input.onToggleView());
  find('#stand-button').addEventListener('click', () => interactions.stand());
  input.onToggleView = () => {
    view.toggle();
    if (!player.seat) player.facing = input.yaw;
    hud.setView(view.thirdPerson);
  };
  bindSlider('#speed', 'sensitivity', (value) => (input.sensitivity = value));
  bindSlider('#volume', 'volume', (value) => (voice.volume = value));
  startButton.addEventListener('click', () => {
    startButton.blur();
    voice.wake();
    input.start();
    hud.showHelp();
  });

  const picture = new Picture(renderer);
  const quality = new AutoQuality(input.touch ? PHONE_LEVEL : 0);
  const resize = () => {
    picture.resize(innerWidth, innerHeight, Math.min(devicePixelRatio, MAX_PIXEL_RATIO), quality.current);
    view.resize(innerWidth, innerHeight);
    placeDesktop();
    roomStale = true;
  };
  const placeDesktop = () => {
    if (computer) desktop.place(desktopFrame(computer.display));
  };
  addEventListener('resize', resize);
  visualViewport?.addEventListener('resize', placeDesktop);
  visualViewport?.addEventListener('scroll', placeDesktop);
  resize();

  const play = (dt: number) => {
    const { forward, right } = input.move;
    if (player.seat && (forward || right)) interactions.stand();
    player.update(dt, input);
    if (computer) {
      view.focus(dt, computer.display);
      if (!view.gliding && !desktop.visible) showDesktop(computer);
    } else {
      view.update(dt, input, player.eye);
      if (view.gliding) interactions.pause();
      else interactions.update(view.ray());
    }
    const { carrying, current } = interactions;
    hud.setPrompt(current?.label ?? null);
    hud.setCarrying(carrying.item !== null);
    cast.player.carrying = carrying.item !== null;
    cast.update(dt, player, player.chair);
    carrying.hold(view.camera, player, view.thirdPerson);
    speech.update(dt, view.camera);
  };

  const timer = new THREE.Timer();
  renderer.setAnimationLoop((now) => {
    timer.update(now);
    if (quality.record(timer.getDelta())) resize();
    const dt = Math.min(timer.getDelta(), MAX_FRAME_SECONDS);
    if (input.active) {
      play(dt);
    } else {
      view.showcase(ON_STAGE);
      cast.update(dt, ON_STAGE);
    }
    const { root } = cast.player;
    const visible = !input.active || (view.showsCharacter && !computer);
    if (root.visible !== visible) {
      root.visible = visible;
      lights.refresh();
    } else if (visible && cast.player.moving) {
      lights.update(quality.current.shadowInterval);
    }
    if (desktop.visible && !roomStale) return;
    roomStale = !desktop.visible;
    picture.render(scene, view.camera);
  });

  document.body.classList.remove('loading');
  lead.textContent = 'Karakterini seç, ofiste dolaş, bir masaya otur.';
  // Telefon arka plandaki sayfanın ekran kartı belleğini boşaltabilir; oda baştan kurulur.
  canvas.addEventListener('webglcontextrestored', () => location.reload());
  startButton.disabled = false;
  startButton.focus();

  // Tarayıcı konsolundan belirli bir noktaya gidip bakmak için.
  if (import.meta.env.DEV)
    Object.assign(window, {
      arcspace: {
        player,
        view,
        input,
        cast,
        scene,
        renderer,
        picture,
        quality,
        lights,
        interactions,
        speech,
      },
    });
}

const renderer = createRenderer();
if (renderer) {
  // Oda kurulurken sayfa donar; önce hazırlık yazısı ekrana gelsin.
  setTimeout(() => run(renderer), 50);
} else {
  lead.textContent =
    'Tarayıcın WebGL 2 desteklemiyor veya donanım hızlandırma kapalı. Ofisi görmek için ikisini de açman gerekiyor.';
  startButton.remove();
}
