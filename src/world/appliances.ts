import * as THREE from 'three';
import { DESK, TV } from '../layout';
import { halos } from './atmosphere';
import { COLOR, surface } from './kit';
import { lamp, lampShade } from './models';
import { WALLPAPER_COUNT, wallpaperTexture } from './textures';

/** Açılıp kapanan aletler: masa lambası ve televizyon. */

const SHADE = { color: COLOR.cream, side: THREE.DoubleSide };
const shadeOn = new THREE.MeshStandardMaterial({ ...SHADE, emissive: '#ffb566', emissiveIntensity: 0.75 });
const shadeOff = new THREE.MeshStandardMaterial(SHADE);
const LAMP_INTENSITY = 1;

export class DeskLamp extends THREE.Mesh {
  on = true;
  private readonly shade = new THREE.Mesh(lampShade().build(), shadeOn);
  private readonly halo = halos([new THREE.Vector3(0, 0.38, 0)], 0.8, 0.16);
  private readonly light = new THREE.PointLight('#ffc27a', LAMP_INTENSITY, 2.8);

  constructor() {
    super(lamp().build(), surface);
    this.position.set(-0.56, DESK.height, -0.2);
    this.castShadow = this.receiveShadow = true;
    this.userData = { kind: 'lamp' };
    this.light.position.set(0.56, 0.5, 0.2); // masanın ortasını aydınlatır
    this.add(this.shade, this.halo, this.light);
  }

  toggle(): void {
    this.on = !this.on;
    this.shade.material = this.on ? shadeOn : shadeOff;
    this.halo.visible = this.on;
    // Işığı sahneden çıkarmak bütün malzemeleri yeniden derletirdi.
    this.light.intensity = this.on ? LAMP_INTENSITY : 0;
  }
}

/** Duvardaki televizyonun görüntüsü; her basışta sonraki manzara, sonunda kapalı. */
export class Television extends THREE.Mesh<THREE.PlaneGeometry, THREE.Material> {
  private readonly channels: THREE.Material[] = [
    ...Array.from(
      { length: WALLPAPER_COUNT },
      (_, i) => new THREE.MeshBasicMaterial({ map: wallpaperTexture(i) }),
    ),
    new THREE.MeshStandardMaterial({ color: COLOR.screen, roughness: 0.2 }),
  ];
  private channel = 0;

  constructor() {
    super(new THREE.PlaneGeometry(TV.width - 0.08, TV.height - 0.08));
    this.material = this.channels[0];
    this.position.set(0.08, TV.y, TV.z);
    this.rotation.y = Math.PI / 2;
  }

  /** Bir sonraki basışın yapacağı iş. */
  get nextAction(): string {
    if (this.channel === this.channels.length - 1) return 'Televizyonu aç';
    return this.channel === this.channels.length - 2 ? 'Televizyonu kapat' : 'Kanalı değiştir';
  }

  press(): void {
    this.channel = (this.channel + 1) % this.channels.length;
    this.material = this.channels[this.channel];
  }
}
