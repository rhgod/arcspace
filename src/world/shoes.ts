import * as THREE from 'three';
import { COLOR, Kit, type Ring, type Triple } from './kit';
import type { Look } from './people';

/** Ayakkabılar ayak bileğinin altına kurulur: taban y=`SOLE`, burun -z yönünde. */
const SOLE = -0.46;
const FORWARD: Triple = [-Math.PI / 2, 0, 0];

export const SHOES: Record<Look['shoes'], (kit: Kit, side: number) => void> = {
  sneakers(kit) {
    kit
      .loft(
        [
          [-0.075, 0, 0],
          [-0.066, 0.03, 0.036, 0.004],
          [0, 0.038, 0.05, 0.012],
          [0.08, 0.043, 0.036, 0],
          [0.15, 0.042, 0.026, -0.01],
          [0.186, 0.027, 0.018, -0.016],
          [0.196, 0, 0, -0.018],
        ],
        [0, SOLE + 0.052, 0],
        COLOR.white,
        FORWARD,
      )
      .slab([0.09, 0.275, 0.024], 0.044, [0, SOLE + 0.013, -0.061], COLOR.oak, [Math.PI / 2, 0, 0]);
  },

  /** Kırmızı yarış arabası terliği: burnunda gülen yüz, dış yanında şimşek ve 95. */
  raceClogs(kit, side) {
    const center = SOLE + 0.052;
    const rings: Ring[] = [
      [-0.088, 0, 0, -0.012],
      [-0.08, 0.032, 0.026, -0.012],
      [-0.03, 0.044, 0.034, -0.006],
      [0.03, 0.048, 0.044, 0],
      [0.085, 0.054, 0.046, 0],
      [0.135, 0.056, 0.037, -0.008],
      [0.175, 0.044, 0.026, -0.018],
      [0.194, 0.022, 0.014, -0.026],
      [0.2, 0, 0, -0.028],
    ];
    /** Terliğin üst yüzeyinde, topuktan `forward` kadar önde ve ortadan `x` kadar yanda bir nokta. */
    const onTop = (x: number, forward: number): Triple => {
      const next = rings.findIndex(([f]) => f > forward);
      const [a, b] = [rings[next - 1], rings[next]];
      const t = (forward - a[0]) / (b[0] - a[0]);
      const at = (i: 1 | 2 | 3) => a[i]! + (b[i]! - a[i]!) * t;
      return [x, center + at(3) + at(2) * Math.sqrt(Math.max(0, 1 - (x / at(1)) ** 2)), -forward];
    };

    kit
      .loft(rings, [0, center, 0], COLOR.clog, FORWARD)
      .slab([0.112, 0.29, 0.022], 0.054, [0, SOLE + 0.012, -0.056], COLOR.clogDark, [Math.PI / 2, 0, 0])
      // Bileği saran bant
      .add(
        new THREE.TorusGeometry(0.047, 0.0085, 12, 36).scale(1, 1.25, 1.5),
        COLOR.clog,
        [0, center + 0.037, 0.004],
        [Math.PI / 2 + 0.12, 0, 0],
      );
    // Hava delikleri
    for (const [x, forward] of [
      [-0.026, 0.128],
      [0, 0.126],
      [0.026, 0.128],
      [-0.014, 0.143],
      [0.014, 0.143],
      [-0.028, 0.15],
      [0, 0.156],
      [0.028, 0.15],
    ])
      kit.ball([0.0042, 0.002, 0.0042], onTop(x, forward), COLOR.black, [-0.45, 0, -x * 12]);
    // Ön camdaki gözler
    for (const s of [-1, 1]) {
      const [x, y, z] = onTop(s * 0.0215, 0.104);
      kit
        .ball([0.021, 0.005, 0.0155], [x, y, z], '#f7f6f2', [-0.45, s * 0.25, -s * 0.38])
        .ball([0.0078, 0.003, 0.0078], [x - s * 0.004, y + 0.0045, z - 0.0025], '#2f7fb0', [
          -0.45,
          0,
          -s * 0.3,
        ])
        .ball([0.004, 0.002, 0.004], [x - s * 0.004, y + 0.007, z - 0.0036], COLOR.black, [
          -0.45,
          0,
          -s * 0.3,
        ]);
    }
    // Gülümseyen tampon
    kit.add(
      new THREE.TorusGeometry(0.036, 0.006, 8, 24, 1.5).rotateZ(-Math.PI / 2 - 0.75).scale(1, 0.55, 1),
      '#f7f6f2',
      [0, SOLE + 0.056, -0.171],
      [0.85, 0, 0],
    );
    decal(kit, side);
  },
};

/** Dış yana yapışık sarı şimşek ve kırmızı yarış numarası. */
function decal(kit: Kit, side: number): void {
  const x = side * 0.0465;
  const z = -0.062;
  const turn = (side * Math.PI) / 2;
  const bolt = new THREE.Shape(
    [
      [-0.062, 0.004],
      [-0.012, 0.017],
      [-0.016, 0.006],
      [0.062, 0.014],
      [0.02, -0.004],
      [0.026, -0.014],
      [-0.03, -0.012],
      [-0.024, -0.002],
    ].map(([u, v]) => new THREE.Vector2(-side * u, v)),
  );
  const geometry = new THREE.ExtrudeGeometry(bolt, { depth: 0.008, bevelEnabled: false });
  kit.add(geometry, COLOR.yellow, [x, SOLE + 0.05, z], [0, turn, 0]);

  // Yedi parçalı rakamlar: üst, sol üst, sağ üst, orta, sol alt, sağ alt, alt
  const [w, h, t] = [0.0105, 0.0095, 0.0028];
  const segments: [u: number, v: number, wide: boolean][] = [
    [0, h, true],
    [-w / 2, h / 2, false],
    [w / 2, h / 2, false],
    [0, 0, true],
    [-w / 2, -h / 2, false],
    [w / 2, -h / 2, false],
    [0, -h, true],
  ];
  ['1111011', '1101011'].forEach((digit, i) => {
    segments.forEach(([u, v, wide], j) => {
      if (digit[j] === '0') return;
      const along = u + (i - 0.5) * 0.018;
      const size: Triple = wide ? [w + t, t, 0.002] : [t, h, 0.002];
      kit.block(size, [x + side * 0.0088, SOLE + 0.051 + v, z - side * along], COLOR.clogDark, [0, turn, 0]);
    });
  });
}
