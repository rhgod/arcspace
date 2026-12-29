import * as THREE from 'three';
import { rand } from '../layout';

export function canvasTexture(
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

/** Mat vernikli meşe parke: yakın tonlarda, şaşırtmalı tahtalar ve ince damarlar. */
export function plankTexture(): THREE.Texture {
  const size = 2048;
  const rows = 16;
  const height = size / rows;
  const length = size / 2;
  const tones = ['#b08a60', '#a98259', '#b79167', '#a27c54', '#ad865d'];
  const t = canvasTexture(size, size, (c) => {
    const plank = (left: number, top: number, seed: number) => {
      c.save();
      c.beginPath();
      c.rect(left, top, length, height);
      c.clip();
      c.fillStyle = tones[Math.floor(rand(seed) * tones.length)];
      c.fillRect(left, top, length, height);
      for (let i = 0; i < 46; i++) {
        const r = (n: number) => rand(seed * 53 + i * 7 + n);
        const y = top + r(1) * height;
        const bend = (r(2) - 0.5) * 22;
        c.strokeStyle = r(3) > 0.45 ? `rgba(84,54,30,${0.05 + r(4) * 0.13})` : 'rgba(224,190,146,.13)';
        c.lineWidth = 0.8 + r(5) * 2.4;
        c.beginPath();
        c.moveTo(left, y);
        c.bezierCurveTo(
          left + length * 0.3,
          y + bend,
          left + length * 0.7,
          y - bend,
          left + length,
          y + bend / 2,
        );
        c.stroke();
      }
      c.fillStyle = 'rgba(52,33,20,.6)';
      c.fillRect(left, top, 2, height);
      c.fillRect(left, top, length, 2);
      c.restore();
    };
    for (let row = 0; row < rows; row++) {
      for (let part = 0; part < 2; part++) {
        const x = rand(row + 60) * size + part * length;
        // Kenardan taşan tahta desenin öbür ucunda devam eder.
        for (const left of [x, x - size]) plank(left, row * height, row * 2 + part);
      }
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/** Delikli akustik tavan karosu. */
export function ceilingTileTexture(): THREE.Texture {
  const s = 512;
  const t = canvasTexture(s, s, (c) => {
    c.fillStyle = '#ebe8e1';
    c.fillRect(0, 0, s, s);
    c.fillStyle = '#cfcac0';
    for (let i = 0; i < 900; i++) {
      c.beginPath();
      c.arc(14 + rand(i) * (s - 28), 14 + rand(i + 5000) * (s - 28), 0.8 + rand(i + 9000) * 2, 0, 7);
      c.fill();
    }
    c.strokeStyle = '#c4bfb5';
    c.lineWidth = 5;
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
    c.fillStyle = '#e6e4dc';
    c.fillRect(0, 0, w, h);
    const wave = (color: string, width: number, y: number, amp: number, len: number, phase: number) => {
      c.strokeStyle = color;
      c.lineWidth = width;
      c.beginPath();
      for (let x = 0; x <= w; x += 8) c.lineTo(x, y + Math.sin(x / len + phase) * amp);
      c.stroke();
    };
    for (let i = 0; i < 14; i++) wave('rgba(90,84,78,.35)', 2, 60 + i * 11, 80 - i * 9, 150, i * 0.14);
    wave('#a5364a', 7, 110, 60, 170, 0.4);
    wave('#2f7090', 9, 140, 48, 210, 2.2);
    wave('#d97a3a', 5, 150, 42, 190, 3.4);
    wave('#7f9a3b', 9, 130, 85, 240, 4.3);
  });
}

/** Stor perde: yatay katlar ve arkasından vuran güneş. */
export function blindTexture(): THREE.Texture {
  return canvasTexture(64, 512, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 512);
    g.addColorStop(0, '#efe3cc');
    g.addColorStop(1, '#fbe6c0');
    c.fillStyle = g;
    c.fillRect(0, 0, 64, 512);
    for (let y = 0; y < 512; y += 32) {
      c.fillStyle = 'rgba(120,92,62,.2)';
      c.fillRect(0, y, 64, 5);
      c.fillStyle = 'rgba(255,252,240,.35)';
      c.fillRect(0, y + 5, 64, 6);
    }
  });
}

/** Gökyüzünün üstü ve altı, ardından uzaktan yakına sıradağlar. */
const WALLPAPERS = [
  ['#5f8fb8', '#f3d9b4', '#9aa7b5', '#6b8478', '#3c5a45'],
  ['#8fb4c4', '#eee4cf', '#a9bcbf', '#7f9a90', '#4d6a5c'],
  ['#3c4a72', '#e3a78c', '#7d7290', '#4f5674', '#2a3450'],
];
export const WALLPAPER_COUNT = WALLPAPERS.length;

/** Ekranlar ve tablolar için sisli dağ manzarası. */
export function wallpaperTexture(index = 0): THREE.Texture {
  const [skyTop, skyBottom, ...ranges] = WALLPAPERS[index];
  const [w, h] = [1024, 576];
  return canvasTexture(w, h, (c) => {
    const fill = (from: number, to: number, top: string, bottom: string) => {
      const g = c.createLinearGradient(0, from, 0, to);
      g.addColorStop(0, top);
      g.addColorStop(1, bottom);
      c.fillStyle = g;
    };
    fill(0, h * 0.6, skyTop, skyBottom);
    c.fillRect(0, 0, w, h);
    ranges.forEach((color, range) => {
      const base = h * (0.52 + range * 0.17);
      const seed = index * 10 + range;
      // Büyükten küçüğe dalgalar üst üste binince doğal bir sırt çizgisi çıkar.
      const ridge = (x: number) =>
        [1, 2, 4, 9, 19].reduce(
          (y, wave) =>
            y - (Math.sin((x / w) * wave * 5 + rand(seed + wave) * 6.3) * h * 0.085) / wave ** 0.85,
          base,
        );
      fill(base - h * 0.12, base + h * 0.22, color, skyBottom);
      c.beginPath();
      c.moveTo(0, h);
      for (let x = 0; x <= w; x += 4) c.lineTo(x, ridge(x));
      c.lineTo(w, h);
      c.fill();
    });
  });
}
