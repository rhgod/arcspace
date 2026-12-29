import * as THREE from 'three';
import type { Player } from '../player';
import { COLOR, Kit } from './kit';

/** Low-poly karakter; -z yönüne bakar, ayakları y=0'da. */
export class Character {
  readonly root = new THREE.Group();
  private legs: THREE.Object3D[] = [];
  private arms: THREE.Object3D[] = [];
  private body = new THREE.Group();
  private phase = 0;
  private swing = 0;

  constructor() {
    const torso = new Kit()
      .soft([0.42, 0.56, 0.24], 0.07, [0, 1.12, 0], COLOR.green)
      .soft([0.36, 0.14, 0.22], 0.05, [0, 0.84, 0], COLOR.denim)
      .cyl(0.055, 0.06, 0.1, 8, [0, 1.43, 0], COLOR.skin)
      .soft([0.23, 0.26, 0.23], 0.07, [0, 1.58, 0], COLOR.skin)
      .soft([0.25, 0.12, 0.25], 0.05, [0, 1.69, 0.01], '#3b2a20')
      .soft([0.25, 0.2, 0.09], 0.04, [0, 1.61, 0.09], '#3b2a20')
      .box([0.028, 0.035, 0.01], [-0.05, 1.59, -0.117], COLOR.black)
      .box([0.028, 0.035, 0.01], [0.05, 1.59, -0.117], COLOR.black)
      .mesh();
    this.body.add(torso);
    this.root.add(this.body);
    for (const s of [-1, 1]) {
      const leg = new Kit()
        .soft([0.15, 0.74, 0.17], 0.05, [0, -0.38, 0], COLOR.denim)
        .soft([0.15, 0.09, 0.27], 0.03, [0, -0.775, -0.04], COLOR.white)
        .mesh();
      leg.position.set(s * 0.1, 0.82, 0);
      this.legs.push(leg);
      const arm = new Kit()
        .soft([0.11, 0.34, 0.13], 0.04, [0, -0.14, 0], COLOR.green)
        .soft([0.09, 0.28, 0.1], 0.035, [0, -0.42, 0], COLOR.skin)
        .mesh();
      arm.position.set(s * 0.265, 1.34, 0);
      arm.rotation.z = s * 0.07;
      this.arms.push(arm);
      this.body.add(arm);
      this.root.add(leg);
    }
  }

  update(dt: number, { position, facing, speed }: Player): void {
    this.root.position.set(position.x, 0, position.z);
    this.root.rotation.y = facing;

    this.phase += dt * speed * 3.6;
    this.swing += (Math.min(0.75, speed * 0.24) - this.swing) * Math.min(1, dt * 10);
    const s = Math.sin(this.phase) * this.swing;
    this.legs[0].rotation.x = s;
    this.legs[1].rotation.x = -s;
    this.arms[0].rotation.x = -s * 0.8;
    this.arms[1].rotation.x = s * 0.8;
    this.body.position.y = Math.abs(Math.cos(this.phase)) * this.swing * 0.04;
  }
}
