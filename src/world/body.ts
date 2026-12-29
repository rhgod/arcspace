import * as THREE from 'three';
import { COLOR, Kit, type Ring } from './kit';
import type { Look } from './people';
import { SHOES } from './shoes';

/** Kol ve bacak parçaları üst eklemden (y=0) aşağı uzanır; gövde ayak tabanından ölçülür. */
export const THIGH = 0.4;
export const UPPER_ARM = 0.28;

const LEG_SKIN: Ring[] = [
  [-0.41, 0.034, 0.042, 0.004],
  [-0.35, 0.036, 0.042, 0.006],
  [-0.26, 0.043, 0.051, 0.012],
  [-0.15, 0.052, 0.062, 0.013],
  [-0.05, 0.049, 0.053, 0.002],
  [0, 0.052, 0.056],
  [0.035, 0.04, 0.045],
  [0.05, 0, 0],
];
const SOCK: Ring[] = [
  [-0.42, 0.038, 0.046, 0.004],
  [-0.36, 0.0385, 0.0445, 0.006],
  [-0.3, 0.043, 0.05, 0.009],
  [-0.292, 0.04, 0.047, 0.01],
];

export function thigh({ skin, bottom }: Look): Kit {
  if (bottom.kind === 'jeans')
    return new Kit().loft(
      [
        [-THIGH - 0.03, 0.055, 0.058],
        [-0.2, 0.068, 0.076],
        [-0.02, 0.08, 0.092],
        [0.07, 0.066, 0.08],
      ],
      [0, 0, 0],
      bottom.color,
    );
  return new Kit()
    .loft(
      [
        [-THIGH - 0.03, 0.05, 0.055],
        [-0.3, 0.059, 0.067],
        [-0.15, 0.066, 0.076],
      ],
      [0, 0, 0],
      skin,
    )
    .loft(
      [
        [-0.318, 0.084, 0.094],
        [-0.322, 0.092, 0.102],
        [-0.3, 0.0925, 0.1025],
        [-0.295, 0.0905, 0.1005], // etek dikişi
        [-0.15, 0.088, 0.1],
        [-0.02, 0.083, 0.097],
        [0.07, 0.068, 0.084],
      ],
      [0, 0, 0],
      bottom.color,
    );
}

export function shin({ skin, bottom, shoes }: Look, side: number): Kit {
  const kit = new Kit();
  if (bottom.kind === 'jeans')
    kit.loft(
      [
        [-0.395, 0.052, 0.062, 0.004],
        [-0.3, 0.05, 0.058, 0.006],
        [-0.12, 0.056, 0.065, 0.006],
        [0, 0.056, 0.06],
        [0.035, 0.04, 0.045],
        [0.05, 0, 0],
      ],
      [0, 0, 0],
      bottom.color,
    );
  else kit.loft(LEG_SKIN, [0, 0, 0], skin).loft(SOCK, [0, 0, 0], COLOR.tee);
  SHOES[shoes](kit, side);
  return kit;
}

export function upperArm({ skin, top }: Look): Kit {
  if (top.kind === 'sweater')
    return new Kit().loft(
      [
        [-UPPER_ARM - 0.02, 0.043, 0.045],
        [-0.14, 0.05, 0.054],
        [-0.03, 0.055, 0.063],
        [0.02, 0.045, 0.058],
        [0.045, 0.024, 0.038],
        [0.052, 0, 0],
      ],
      [0, 0, 0],
      top.color,
    );
  return new Kit()
    .loft(
      [
        [-UPPER_ARM - 0.02, 0.038, 0.041],
        [-0.15, 0.044, 0.049],
        [-0.05, 0.046, 0.05],
      ],
      [0, 0, 0],
      skin,
    )
    .loft(
      [
        [-0.182, 0.056, 0.063],
        [-0.186, 0.063, 0.071],
        [-0.1, 0.06, 0.069],
        [-0.03, 0.057, 0.066],
        [0.02, 0.046, 0.06],
        [0.045, 0.024, 0.038],
        [0.052, 0, 0],
      ],
      [0, 0, 0],
      top.color,
    );
}

export function forearm({ skin, top, watch }: Look, side: number): Kit {
  const kit = new Kit();
  if (top.kind === 'sweater')
    kit
      .loft(
        [
          [-0.2, 0.035, 0.037],
          [-0.1, 0.041, 0.044],
          [0, 0.044, 0.046],
          [0.03, 0.03, 0.032],
          [0.042, 0, 0],
        ],
        [0, 0, 0],
        top.color,
      )
      .loft(
        [
          [-0.235, 0.032, 0.034],
          [-0.215, 0.036, 0.038],
          [-0.19, 0.035, 0.037],
        ],
        [0, 0, 0],
        top.color,
      );
  else
    kit.loft(
      [
        [-0.23, 0.021, 0.026],
        [-0.17, 0.028, 0.032],
        [-0.07, 0.039, 0.043],
        [0, 0.038, 0.041],
        [0.03, 0.028, 0.03],
        [0.042, 0, 0],
      ],
      [0, 0, 0],
      skin,
    );
  if (watch && side < 0)
    kit
      .add(
        new THREE.TorusGeometry(0.0275, 0.0045, 10, 28).scale(1, 1.12, 2),
        COLOR.metal,
        [0, -0.196, 0],
        [Math.PI / 2, 0, 0],
      )
      .cyl(0.015, 0.015, 0.008, [-0.029, -0.196, 0], COLOR.metal, [0, 0, Math.PI / 2])
      .cyl(0.0125, 0.0125, 0.009, [-0.0295, -0.196, 0], COLOR.screen, [0, 0, Math.PI / 2]);
  return hand(kit, skin);
}

function hand(kit: Kit, skin: string): Kit {
  kit
    .loft(
      [
        [-0.325, 0.012, 0.034],
        [-0.29, 0.015, 0.038],
        [-0.25, 0.017, 0.028],
        [-0.21, 0.02, 0.023],
      ],
      [0, 0, 0],
      skin,
    )
    .pill(0.0105, 0.07, [0, -0.292, -0.042], skin, [0.5, 0, 0]);
  [0.066, 0.074, 0.078, 0.07].forEach((length, i) =>
    kit.pill(0.0094, length, [0, -0.318 - length / 2 + 0.008, 0.026 - i * 0.018], skin, [0.08, 0, 0]),
  );
  return kit;
}

export function torso({ skin, top, bottom }: Look): THREE.Mesh {
  const kit = new Kit()
    .loft(
      [
        [0.775, 0, 0],
        [0.79, 0.09, 0.07],
        [0.85, 0.15, 0.1],
        [0.94, 0.15, 0.1],
      ],
      [0, 0, 0],
      bottom.color,
    )
    .cyl(0.049, 0.054, 0.14, [0, 1.44, 0.006], skin);
  if (top.kind === 'sweater')
    kit
      .loft(
        [
          [0.885, 0.156, 0.108],
          [0.93, 0.163, 0.114],
          [1.04, 0.158, 0.11],
          [1.17, 0.174, 0.118, -0.004],
          [1.29, 0.192, 0.112],
          [1.345, 0.186, 0.096, 0.004],
          [1.385, 0.13, 0.08, 0.008],
          [1.413, 0.075, 0.064, 0.008],
          [1.43, 0.056, 0.056, 0.006],
        ],
        [0, 0, 0],
        top.color,
      )
      // Örgü bel lastiği
      .loft(
        [
          [0.872, 0.152, 0.104],
          [0.885, 0.159, 0.111],
          [0.915, 0.159, 0.111],
          [0.925, 0.152, 0.104],
        ],
        [0, 0, 0],
        top.color,
      )
      .add(collar(), COLOR.cream, [0, 1.432, 0.004], [Math.PI / 2 - 0.12, 0, 0]);
  else
    kit
      .loft(
        [
          [0.848, 0.158, 0.108],
          [0.845, 0.17, 0.12],
          [0.88, 0.173, 0.124],
          [0.97, 0.166, 0.118],
          [1.09, 0.168, 0.118],
          [1.2, 0.182, 0.121, -0.004],
          [1.29, 0.195, 0.115],
          [1.345, 0.188, 0.098, 0.004],
          [1.385, 0.13, 0.08, 0.008],
          [1.41, 0.078, 0.066, 0.008],
          [1.422, 0.06, 0.058, 0.006],
        ],
        [0, 0, 0],
        top.color,
      )
      .add(collar(), top.color, [0, 1.42, 0.002], [Math.PI / 2 - 0.2, 0, 0]);
  return kit.mesh();
}

const collar = () => new THREE.TorusGeometry(0.058, 0.0085, 12, 36);
