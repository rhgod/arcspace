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

/** Elle boyanmış ahşap zemin: değişik tonlarda, şaşırtmalı tahtalar. */
export function plankTexture(): THREE.Texture {
  const size = 1024;
  const rows = 16;
  const height = size / rows;
  const tones = ['#c08a58', '#b58052', '#ca9562', '#ad774b', '#bd8659'];
  const t = canvasTexture(size, size, (c) => {
    for (let row = 0; row < rows; row++) {
      const offset = rand(row + 60) * size;
      for (let part = 0; part < 2; part++) {
        const x = offset + (part * size) / 2;
        const seed = row * 2 + part;
        // Kenardan taşan tahta desenin öbür ucunda devam eder.
        for (const left of [x, x - size]) {
          c.fillStyle = tones[Math.floor(rand(seed) * tones.length)];
          c.fillRect(left, row * height, size / 2, height);
          for (let i = 0; i < 9; i++) {
            c.fillStyle = rand(seed * 17 + i) > 0.5 ? 'rgba(255,205,140,.13)' : 'rgba(80,35,20,.12)';
            const from = rand(seed * 29 + i) * 300;
            c.fillRect(
              left + from,
              row * height + rand(seed * 41 + i) * height,
              60 + rand(i + seed) * 150,
              4,
            );
          }
          c.fillStyle = 'rgba(70,32,18,.55)';
          c.fillRect(left, row * height, 3, height);
        }
      }
      c.fillStyle = 'rgba(70,32,18,.5)';
      c.fillRect(0, row * height, size, 3);
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/** Delikli akustik tavan karosu. */
export function ceilingTileTexture(): THREE.Texture {
  const s = 256;
  const t = canvasTexture(s, s, (c) => {
    c.fillStyle = '#f3e3c4';
    c.fillRect(0, 0, s, s);
    c.fillStyle = '#e4cda5';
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
    c.strokeStyle = '#d9c09a';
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
    c.fillStyle = '#f5e4c0';
    c.fillRect(0, 0, w, h);
    const wave = (color: string, width: number, y: number, amp: number, len: number, phase: number) => {
      c.strokeStyle = color;
      c.lineWidth = width;
      c.beginPath();
      for (let x = 0; x <= w; x += 8) c.lineTo(x, y + Math.sin(x / len + phase) * amp);
      c.stroke();
    };
    for (let i = 0; i < 14; i++) wave('rgba(122,74,43,.4)', 2, 60 + i * 11, 80 - i * 9, 150, i * 0.14);
    wave('#c8313f', 7, 110, 60, 170, 0.4);
    wave('#3d849b', 9, 140, 48, 210, 2.2);
    wave('#ea6b35', 5, 150, 42, 190, 3.4);
    wave('#7f9f45', 9, 130, 85, 240, 4.3);
  });
}

/** Stor perde: yatay katlar ve aşağı doğru ısınan güneş rengi. */
export function blindTexture(): THREE.Texture {
  return canvasTexture(64, 512, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 512);
    g.addColorStop(0, '#f1d3a0');
    g.addColorStop(1, '#ffc873');
    c.fillStyle = g;
    c.fillRect(0, 0, 64, 512);
    for (let y = 0; y < 512; y += 32) {
      c.fillStyle = 'rgba(150,80,40,.28)';
      c.fillRect(0, y, 64, 5);
      c.fillStyle = 'rgba(255,246,215,.4)';
      c.fillRect(0, y + 5, 64, 6);
    }
  });
}

/** Gökyüzünün üstü ve altı, ardından uzaktan yakına tepeler. */
const WALLPAPERS = [
  ['#f29a5c', '#ffe0a3', '#b87a78', '#8a9a55', '#4f7a4b'],
  ['#7fb6bd', '#f6e3b4', '#86a99a', '#c9a04f', '#a5693c'],
  ['#5b5f8f', '#e9a08a', '#8a6b94', '#5f6f8c', '#3d5068'],
];
export const WALLPAPER_COUNT = WALLPAPERS.length;

/** Ekranlar için soyut manzara duvar kâğıdı. */
export function wallpaperTexture(index = 0): THREE.Texture {
  const [skyTop, skyBottom, ...hills] = WALLPAPERS[index];
  return canvasTexture(256, 144, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 144);
    g.addColorStop(0, skyTop);
    g.addColorStop(0.6, skyBottom);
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
    hill(hills[0], [90, 55, 82, 40, 70, 88]);
    hill(hills[1], [110, 95, 104, 88, 100, 84]);
    hill(hills[2], [126, 118, 130, 112, 122, 116]);
  });
}
