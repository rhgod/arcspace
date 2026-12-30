import * as THREE from 'three';
import { aimAt, canReach, type Ray } from './aim';
import type { Vec3 } from './collision';
import { ROOM, TALL_WALLS, TV } from './layout';
import type { Player } from './player';
import type { Television } from './world/appliances';
import { Carrying, footprint } from './world/carrying';
import type { Cast, Colleague } from './world/cast';
import type { Furniture, Workstation } from './world/furniture';

/** Bakılan şeyle yapılabilecek iş; `label` ekrandaki ipucudur. */
interface Action {
  label: string;
  run(): void;
}

interface Target {
  position(): Vec3;
  /** Bakışın noktayı ne kadar ıskalayabileceği (m). */
  radius: number;
  reach?: number;
  /** Şu an yapılabilecek iş; yoksa hedef yok sayılır. */
  action(): Action | null;
}

const REACH = 1.95;
/** Taşınabilen eşyalar ve ipuçları. */
const PORTABLE: Record<string, string> = {
  mug: 'Kupayı al',
  bottle: 'Şişeyi al',
  helmet: 'Kaskı al',
  bag: 'Çantayı al',
  backpack: 'Sırt çantasını al',
  sillPlant: 'Saksıyı al',
};
/** Taşınmayan ama masada yer kaplayanlar. */
const FIXED = ['monitor', 'laptop', 'keyboard', 'mouse', 'lamp'];
const GREETINGS = [
  'Selam! Hoş geldin.',
  'Kolay gelsin!',
  'Kahve molası mı, ben de geleyim mi?',
  'Az kaldı, bitiyor… Galiba.',
  'Bugün ofis ne kadar güneşli, değil mi?',
  'Bitkileri sulayan oldu mu?',
  'Bir dakika, şunu kaydedeyim. Tamam!',
  'Öğlen ne yiyoruz?',
];

interface InteractionEvents {
  /** Oda değişti; gölgeler yenilenmeli. */
  onChange(): void;
  onSit(workstation: Workstation): void;
  onStand(): void;
  onUseComputer(workstation: Workstation): void;
  onSay(speaker: Colleague, text: string): void;
}

/** Oyuncunun baktığı eşyayı bulur ve onunla yapılacak işi yürütür. */
export class Interactions {
  current: Action | null = null;
  readonly carrying: Carrying;
  private readonly targets: Target[];
  private seated: Workstation | null = null;
  private greetings = 0;

  constructor(
    scene: THREE.Scene,
    furniture: Furniture,
    television: Television,
    private readonly cast: Cast,
    private readonly player: Player,
    private readonly events: InteractionEvents,
  ) {
    const props: THREE.Mesh[] = [];
    const obstacles: THREE.Object3D[] = [];
    furniture.root.traverse((object) => {
      const { kind } = object.userData;
      if (kind in PORTABLE) props.push(object as THREE.Mesh);
      if (kind in PORTABLE || FIXED.includes(kind)) obstacles.push(object);
    });
    this.carrying = new Carrying(scene, obstacles);
    this.targets = [
      ...furniture.workstations.flatMap((workstation) => this.workstationTargets(workstation)),
      ...furniture.lamps.map((lamp) => ({
        position: worldPosition(lamp, 0.36),
        radius: 0.16,
        action: () => ({ label: lamp.on ? 'Lambayı söndür' : 'Lambayı yak', run: () => lamp.toggle() }),
      })),
      ...props.map((prop) => ({
        position: worldPosition(prop, height(prop) / 2),
        radius: Math.max(0.08, footprint(prop)),
        action: () => ({ label: PORTABLE[prop.userData.kind], run: () => this.take(prop) }),
      })),
      {
        position: () => ({ x: 0.08, y: TV.y, z: TV.z }),
        radius: TV.height * 0.6,
        reach: 4.5,
        action: () => ({ label: television.nextAction, run: () => television.press() }),
      },
    ];
  }

  /** Kamera yer değiştirirken hiçbir şey seçili değildir. */
  pause(): void {
    this.current = null;
  }

  update(ray: Ray): void {
    const { eye } = this.player;
    this.carrying.aim(ray, eye);
    if (this.carrying.item) {
      this.current = this.carrying.spot && { label: 'Buraya bırak', run: () => this.put() };
      return;
    }
    this.current = null;
    let best = Infinity;
    for (const { position, radius, reach = REACH, action } of this.targets) {
      const point = position();
      const miss = aimAt(ray, point, radius);
      if (miss === null || miss >= best || !canReach(eye, point, reach, TALL_WALLS, ROOM)) continue;
      const available = action();
      if (!available) continue;
      best = miss;
      this.current = available;
    }
  }

  stand(): void {
    if (!this.seated) return;
    const { chair, seat } = this.seated;
    chair.rotation.y = seat.chair.yaw;
    this.seated = null;
    this.player.seat = null;
    this.events.onStand();
    this.events.onChange();
  }

  private workstationTargets(workstation: Workstation): Target[] {
    const { seat, display } = workstation;
    const { x, z } = seat.chair;
    const sit = { label: 'Otur', run: () => this.sit(workstation) };
    return [
      {
        position: () => ({ x, y: this.cast.occupant(seat.id) ? 1.05 : 0.7, z }),
        radius: 0.36,
        action: () => {
          const colleague = this.cast.occupant(seat.id);
          if (colleague) return { label: `${colleague.name} ile selamlaş`, run: () => this.greet(colleague) };
          return this.seated === workstation ? null : sit;
        },
      },
      {
        position: worldPosition(display),
        radius: display.scale.x / 2,
        action: () => {
          // Karşı masanın ekranı, ayracın üstünden arkadan seçilmesin.
          const inFront = (this.player.eye.x - seat.x) * Math.sin(seat.yaw) > 0;
          if (!inFront || this.cast.occupant(seat.id)) return null;
          if (this.seated !== workstation) return sit;
          return { label: 'Bilgisayarı kullan', run: () => this.events.onUseComputer(workstation) };
        },
      },
    ];
  }

  private sit(workstation: Workstation): void {
    this.stand();
    const { seat, chair } = workstation;
    chair.rotation.y = seat.yaw; // sandalye masaya döner
    this.seated = workstation;
    this.player.seat = seat;
    this.player.facing = seat.yaw;
    this.events.onSit(workstation);
    this.events.onChange();
  }

  private greet(colleague: Colleague): void {
    colleague.character.lookAt(this.player.eye);
    this.events.onSay(colleague, GREETINGS[this.greetings++ % GREETINGS.length]);
  }

  private take(prop: THREE.Mesh): void {
    this.carrying.take(prop);
    this.events.onChange();
  }

  private put(): void {
    this.carrying.put(this.player.chair?.yaw ?? this.player.facing);
    this.events.onChange();
  }
}

/** Nesnenin tabanından `lift` kadar yukarısının dünyadaki yeri; nesne taşınınca birlikte değişir. */
function worldPosition(object: THREE.Object3D, lift = 0): () => Vec3 {
  const point = new THREE.Vector3();
  return () => {
    object.getWorldPosition(point);
    point.y += lift;
    return point;
  };
}

function height({ geometry }: THREE.Mesh): number {
  if (!geometry.boundingBox) geometry.computeBoundingBox();
  return geometry.boundingBox!.max.y;
}
