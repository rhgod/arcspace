import * as THREE from 'three';
import { rand } from '../layout';

function canvasTexture(
  w: number,
  h: number,
  draw: (c: CanvasRenderingContext2D) => void,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext('2d')!);
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** İki tonlu karo halı; bir desen `n` × `n` karodur. */
export function carpetTexture(n: number): THREE.Texture {
  const px = 64;
  const t = canvasTexture(n * px, n * px, (c) => {
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) {
        const r = rand(i * 31 + j * 7 + 3);
        const base = r > 0.62 ? 104 : r > 0.3 ? 84 : 76;
        const vertical = (i + j) % 2 === 0;
        for (let k = 0; k < px; k += 2) {
          const v = base + (rand(i * 977 + j * 131 + k) - 0.5) * 12;
          c.fillStyle = `rgb(${v},${v - 1},${v + 1})`;
          if (vertical) c.fillRect(i * px + k, j * px, 2, px);
          else c.fillRect(i * px, j * px + k, px, 2);
        }
      }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/** Delikli akustik tavan karosu. */
export function ceilingTileTexture(): THREE.Texture {
  const s = 256;
  const t = canvasTexture(s, s, (c) => {
    c.fillStyle = '#dedcd8';
    c.fillRect(0, 0, s, s);
    c.fillStyle = '#8f8d8a';
    for (let i = 0; i < 13; i++)
      for (let j = 0; j < 13; j++) {
        const k = i * 13 + j;
        if (rand(k) < 0.25) continue;
        c.beginPath();
        c.arc(
          20 + i * 18 + (rand(k + 500) - 0.5) * 9,
          20 + j * 18 + (rand(k + 900) - 0.5) * 9,
          2 + rand(k + 1300) * 3,
          0,
          7,
        );
        c.fill();
      }
    c.strokeStyle = '#f7f6f3';
    c.lineWidth = 9;
    c.strokeRect(0, 0, s, s);
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/** Cam bölmenin buzlu alt yarısı: ince ağ çizgileri ve renkli dalgalar. */
export function frostedWaveTexture(): THREE.Texture {
  const w = 2048;
  const h = 256;
  return canvasTexture(w, h, (c) => {
    c.fillStyle = '#e3ece9';
    c.fillRect(0, 0, w, h);
    const wave = (color: string, width: number, y: number, amp: number, len: number, phase: number) => {
      c.strokeStyle = color;
      c.lineWidth = width;
      c.beginPath();
      for (let x = 0; x <= w; x += 8) c.lineTo(x, y + Math.sin(x / len + phase) * amp);
      c.stroke();
    };
    for (let i = 0; i < 14; i++) wave('rgba(70,72,86,.55)', 2, 60 + i * 11, 80 - i * 9, 150, i * 0.14);
    wave('#c8313f', 7, 110, 60, 170, 0.4);
    wave('#2b6fc0', 9, 140, 48, 210, 2.2);
    wave('#ea6b35', 5, 150, 42, 190, 3.4);
    wave('#39a04a', 9, 130, 85, 240, 4.3);
  });
}

/** Ekranlar için soyut manzara duvar kâğıdı. */
export function wallpaperTexture(): THREE.Texture {
  return canvasTexture(256, 144, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 144);
    g.addColorStop(0, '#2f7fd0');
    g.addColorStop(0.6, '#bfe0f2');
    c.fillStyle = g;
    c.fillRect(0, 0, 256, 144);
    const hill = (color: string, pts: number[]) => {
      c.fillStyle = color;
      c.beginPath();
      c.moveTo(0, 144);
      pts.forEach((y, i) => c.lineTo((i * 256) / (pts.length - 1), y));
      c.lineTo(256, 144);
      c.fill();
    };
    hill('#5d7f94', [90, 55, 82, 40, 70, 88]);
    hill('#4f8a4b', [110, 95, 104, 88, 100, 84]);
    hill('#2f6338', [126, 118, 130, 112, 122, 116]);
  });
}
