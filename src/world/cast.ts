import * as THREE from 'three';
import { seats, type Seat } from '../layout';
import type { Pose } from '../player';
import { Character } from './character';
import { PEOPLE } from './people';

interface Member {
  character: Character;
  seat: Seat;
}

const PORTRAIT_SIZE = 256;

/** Ofistekiler: seçilen kişi oyuncuyu izler, ötekiler masasında oturur. */
export class Cast {
  readonly root = new THREE.Group();
  private readonly members: Member[];
  private selected = 0;

  constructor() {
    const allSeats = seats();
    this.members = PEOPLE.map(({ look, seat }) => ({
      character: new Character(look),
      seat: allSeats.find(({ id }) => id === seat)!,
    }));
    this.root.add(...this.members.map(({ character }) => character.root));
  }

  /** Oyuncunun karakteri. */
  get player(): Character {
    return this.members[this.selected].character;
  }

  select(index: number): void {
    this.player.root.visible = true;
    this.selected = index;
  }

  update(dt: number, pose: Pose): void {
    for (const { character, seat } of this.members) {
      if (character === this.player) character.walk(dt, pose);
      else character.sit(dt, seat);
    }
  }

  /** Seçim ekranı için, verilen fon renkleri önünde vesikalıklar çeker. */
  portraits(
    renderer: THREE.WebGLRenderer,
    environment: THREE.Texture | null,
    backgrounds: string[],
  ): string[] {
    const studio = new THREE.Scene();
    studio.environment = environment;
    const key = new THREE.DirectionalLight('#fff1dd', 2.4);
    key.position.set(-1.2, 2.2, -2);
    studio.add(key, new THREE.HemisphereLight('#ffffff', '#d9cbbb', 1));
    const camera = new THREE.PerspectiveCamera(20, 1, 0.1, 10);
    camera.position.set(-0.42, 1.6, -1.35);
    camera.lookAt(0, 1.545, 0);
    renderer.setPixelRatio(1);
    renderer.setSize(PORTRAIT_SIZE, PORTRAIT_SIZE, false);

    const images = this.members.map(({ character }, i) => {
      studio.background = new THREE.Color(backgrounds[i % backgrounds.length]);
      studio.add(character.root);
      renderer.render(studio, camera);
      studio.remove(character.root);
      return renderer.domElement.toDataURL();
    });
    this.root.add(...this.members.map(({ character }) => character.root));
    return images;
  }
}
