import * as THREE from 'three';
import { COLOR, Kit, type Triple } from './kit';
import type { Look } from './people';

/** Kafa; merkezi (0,0,0), -z yönüne bakar. */
export function head({ skin, hair, beard }: Look): THREE.Mesh {
  const kit = new Kit().loft(
    [
      [-0.124, 0, 0, -0.045],
      [-0.119, 0.02, 0.022, -0.045],
      [-0.1, 0.044, 0.05, -0.034],
      [-0.065, 0.062, 0.074, -0.018],
      [-0.02, 0.073, 0.09, -0.004],
      [0.03, 0.078, 0.097],
      [0.08, 0.073, 0.092, 0.004],
      [0.115, 0.05, 0.065, 0.006],
      [0.13, 0, 0, 0.006],
    ],
    [0, 0, 0],
    skin,
  );
  if (beard) kit.tint(beard, beardDensity);
  face(kit, skin, hair.color);
  HAIR[hair.style](kit, hair.color);
  return kit.mesh();
}

const ramp = (from: number, to: number, value: number) => {
  const t = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return t * t * (3 - 2 * t);
};

/** Kirli sakal: favoriden çeneye iner, bıyıkla birleşir. */
function beardDensity(x: number, y: number, z: number): number {
  const side = Math.abs(x);
  const cheekLine = -0.062 + 0.062 * ramp(0.028, 0.072, side);
  const jaw = ramp(cheekLine + 0.02, cheekLine - 0.022, y) * ramp(0.035, 0, z);
  const moustache = ramp(1.35, 0.7, Math.hypot(x / 0.034, (y + 0.063) / 0.018));
  return 0.6 * Math.max(jaw, z < 0 ? moustache : 0);
}

function face(kit: Kit, skin: string, brow: string): void {
  kit
    // Burun tek parça: kökte ince, uçta dolgun
    .loft(
      [
        [-0.046, 0, 0, -0.088],
        [-0.042, 0.0105, 0.01, -0.092],
        [-0.034, 0.013, 0.015, -0.094],
        [-0.02, 0.0095, 0.014, -0.092],
        [0.004, 0.0065, 0.01, -0.09],
        [0.022, 0, 0, -0.088],
      ],
      [0, 0, 0],
      skin,
    )
    // Hafif gülümseyen ağız
    .add(
      new THREE.TorusGeometry(0.034, 0.0032, 10, 28, 1.25).rotateZ(-Math.PI / 2 - 0.625),
      COLOR.lips,
      [0, -0.04, -0.0752],
      [0.55, 0, 0],
    );
  for (const s of [-1, 1]) {
    kit
      .ball([0.0165, 0.0122, 0.009], [s * 0.031, 0.006, -0.0815], '#f4f1ea', [0, s * 0.25, 0])
      .ball([0.0088, 0.0094, 0.004], [s * 0.0315, 0.006, -0.0882], COLOR.iris, [0, s * 0.2, 0])
      .ball([0.0045, 0.0047, 0.003], [s * 0.0317, 0.006, -0.0902], COLOR.black)
      .ball([0.0017, 0.0017, 0.0012], [s * 0.0317 + 0.003, 0.0092, -0.0929], '#ffffff')
      .ball([0.0175, 0.0042, 0.0085], [s * 0.031, 0.0192, -0.083], skin, [0.1, s * 0.25, -s * 0.06])
      .pill(0.0015, 0.026, [s * 0.031, 0.0172, -0.0886], brow, [0, s * 0.25, Math.PI / 2 - s * 0.05])
      .ball([0.0195, 0.0044, 0.005], [s * 0.033, 0.0365, -0.0885], brow, [0, s * 0.3, -s * 0.08])
      .ball([0.009, 0.023, 0.014], [s * 0.079, -0.006, 0.006], skin, [0, s * 0.3, 0]);
  }
}

const HAIR: Record<Look['hair']['style'], (kit: Kit, color: string) => void> = {
  /** Yana taranmış kısa perçem. */
  swept(kit, color) {
    cap(kit, color);
    for (const [x, y, z, length, turn] of [
      [0.058, 0.074, -0.05, 0.034, -0.85],
      [0.036, 0.091, -0.06, 0.044, -0.5],
      [0.01, 0.098, -0.068, 0.048, -0.28],
      [-0.018, 0.098, -0.067, 0.044, 0.02],
      [-0.044, 0.088, -0.055, 0.038, 0.4],
      [-0.062, 0.069, -0.044, 0.03, 0.9],
    ])
      kit.ball([length, 0.013, 0.024], [x, y, z], color, [0.5, 0, turn]);
    for (const s of [-1, 1]) kit.ball([0.007, 0.026, 0.013], [s * 0.078, 0.022, -0.012], color); // şakak
  },
  /** Ortadan ayrılıp iki yana dökülen orta boy saç. */
  curtain(kit, color) {
    cap(kit, color);
    const locks: [radius: number, points: Triple[]][] = [
      [
        0.014,
        [
          [0.004, 0.118, -0.062],
          [0.026, 0.122, -0.09],
          [0.058, 0.088, -0.086],
          [0.078, 0.036, -0.056],
        ],
      ],
      [
        0.017,
        [
          [0.003, 0.13, -0.046],
          [0.036, 0.133, -0.07],
          [0.071, 0.094, -0.062],
          [0.085, 0.03, -0.034],
        ],
      ],
      [
        0.02,
        [
          [0.002, 0.14, -0.026],
          [0.042, 0.142, -0.036],
          [0.08, 0.092, -0.026],
          [0.087, 0.016, -0.006],
        ],
      ],
      [
        0.022,
        [
          [0.002, 0.144, 0],
          [0.044, 0.146, 0.004],
          [0.085, 0.088, 0.018],
          [0.084, -0.006, 0.034],
        ],
      ],
      [
        0.024,
        [
          [0.002, 0.142, 0.026],
          [0.038, 0.138, 0.044],
          [0.071, 0.066, 0.07],
          [0.068, -0.05, 0.07],
        ],
      ],
      [
        0.024,
        [
          [0.002, 0.138, 0.04],
          [0.016, 0.12, 0.082],
          [0.032, 0.04, 0.11],
          [0.03, -0.078, 0.088],
        ],
      ],
    ];
    for (const s of [-1, 1]) {
      for (const [radius, points] of locks)
        kit.lock(
          points.map(([x, y, z]): Triple => [s * x, y, z]),
          radius,
          color,
        );
    }
  },
};

/** Saçın gövdesi: önde alın çizgisinde biter, arkada enseye iner. */
function cap(kit: Kit, color: string): void {
  kit.loft(
    [
      [-0.092, 0, 0, 0.062],
      [-0.085, 0.045, 0.022, 0.06],
      [-0.04, 0.076, 0.052, 0.052],
      [0.015, 0.086, 0.074, 0.036],
      [0.065, 0.088, 0.096, 0.013],
      [0.11, 0.072, 0.086, 0.006],
      [0.142, 0.036, 0.046, 0.004],
      [0.15, 0, 0, 0.004],
    ],
    [0, 0, 0],
    color,
  );
}
