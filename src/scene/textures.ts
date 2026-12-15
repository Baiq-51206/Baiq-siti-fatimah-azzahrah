import * as THREE from 'three';

function applyTextureSettings(texture: THREE.CanvasTexture, anisotropy: number, isColor = true) {
  if (isColor) {
    texture.colorSpace = THREE.SRGBColorSpace;
  }
  texture.anisotropy = anisotropy;
  texture.needsUpdate = true;
  return texture;
}

export function createDioramaFloorTexture(anisotropy: number): THREE.CanvasTexture {
  const width = 2048;
  const height = 1152;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  // Base dark architectural slate
  ctx.fillStyle = '#111827';
  ctx.fillRect(0, 0, width, height);

  // Zone 1 (Left - Wired Terminal Interior): cool steel floor
  ctx.fillStyle = '#151e2e';
  ctx.fillRect(40, 40, 680, height - 80);

  // Zone 2 (Center - Core PABX Server Room): raised data-center slate
  ctx.fillStyle = '#182336';
  ctx.fillRect(740, 40, 568, height - 80);

  // Zone 3 (Right - Wireless Apron & Airside Asphalt): dark tarmac
  ctx.fillStyle = '#161b24';
  ctx.fillRect(1328, 40, 680, height - 80);

  // Architectural tile grid across Wired & Core
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
  ctx.lineWidth = 2;
  for (let x = 40; x <= 1308; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, 40);
    ctx.lineTo(x, height - 40);
    ctx.stroke();
  }
  for (let y = 40; y <= height - 40; y += 48) {
    ctx.beginPath();
    ctx.moveTo(40, y);
    ctx.lineTo(1308, y);
    ctx.stroke();
  }

  // Apron taxiway yellow lines & runway markings in Zone 3 (Right)
  ctx.strokeStyle = 'rgba(245, 158, 11, 0.55)';
  ctx.lineWidth = 6;
  ctx.setLineDash([28, 18]);
  ctx.beginPath();
  ctx.moveTo(1360, height * 0.5);
  ctx.lineTo(1980, height * 0.5);
  ctx.stroke();
  ctx.setLineDash([]);

  // Apron stand boundary lines
  ctx.strokeStyle = 'rgba(245, 158, 11, 0.32)';
  ctx.lineWidth = 4;
  ctx.strokeRect(1600, 120, 340, 320);
  ctx.strokeRect(1600, 710, 340, 320);

  // Subtle UPG Runway code paint on apron corner
  ctx.fillStyle = 'rgba(226, 232, 240, 0.16)';
  ctx.font = '700 44px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('APRON UPG · 03/21', 1660, 595);

  // Zone Divider Accent Borders
  ctx.strokeStyle = 'rgba(59, 130, 246, 0.55)';
  ctx.lineWidth = 5;
  ctx.strokeRect(40, 40, 680, height - 80);

  ctx.strokeStyle = 'rgba(99, 102, 241, 0.55)';
  ctx.strokeRect(740, 40, 568, height - 80);

  ctx.strokeStyle = 'rgba(6, 182, 212, 0.55)';
  ctx.strokeRect(1328, 40, 680, height - 80);

  // Zone Header Labels on the Front Edge of the Floor
  ctx.font = '700 32px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';

  ctx.fillStyle = 'rgba(96, 165, 250, 0.9)';
  ctx.fillText('ZONA KIRI · JALUR KABEL (WIRED)', 380, height - 72);

  ctx.fillStyle = 'rgba(165, 180, 252, 0.92)';
  ctx.fillText('ZONA TENGAH · SERVER PABX HIBRIDA', 1024, height - 72);

  ctx.fillStyle = 'rgba(34, 211, 238, 0.9)';
  ctx.fillText('ZONA KANAN · JALUR NIRKABEL (WIRELESS)', 1668, height - 72);

  // Airport watermark subtitle on back edge
  ctx.fillStyle = 'rgba(226, 232, 240, 0.48)';
  ctx.font = '600 26px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('BANDARA INTERNASIONAL SULTAN HASANUDDIN (UPG) — MAKASSAR', 1024, 88);

  const tex = new THREE.CanvasTexture(canvas);
  return applyTextureSettings(tex, anisotropy, true);
}

export function createPlaqueTexture(
  title: string,
  subtitle: string,
  accentColor: string,
  anisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 512, 160);

  // Subtle top bar accent
  ctx.fillStyle = accentColor;
  ctx.fillRect(0, 0, 512, 12);

  // Border
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 508, 156);

  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 32px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, 256, 72);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '500 24px "IBM Plex Mono", monospace';
  ctx.fillText(subtitle, 256, 118);

  const tex = new THREE.CanvasTexture(canvas);
  return applyTextureSettings(tex, anisotropy, true);
}

export function createRadarScreenTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#071324';
  ctx.fillRect(0, 0, 512, 320);

  // Radar rings
  ctx.strokeStyle = 'rgba(34, 211, 238, 0.35)';
  ctx.lineWidth = 2;
  [45, 85, 125].forEach((r) => {
    ctx.beginPath();
    ctx.arc(170, 160, r, 0, Math.PI * 2);
    ctx.stroke();
  });

  // Crosshair & sweep wedge
  ctx.beginPath();
  ctx.moveTo(40, 160);
  ctx.lineTo(300, 160);
  ctx.moveTo(170, 30);
  ctx.lineTo(170, 290);
  ctx.stroke();

  ctx.fillStyle = 'rgba(34, 211, 238, 0.16)';
  ctx.beginPath();
  ctx.moveTo(170, 160);
  ctx.arc(170, 160, 125, -0.7, -0.15);
  ctx.closePath();
  ctx.fill();

  // Aircraft blips
  ctx.fillStyle = '#38bdf8';
  [
    [130, 110],
    [225, 128],
    [195, 220],
  ].forEach(([x, y]) => {
    ctx.fillRect(x - 4, y - 4, 8, 8);
  });

  // Flight strips on right side
  ctx.fillStyle = '#0f223d';
  ctx.fillRect(320, 20, 174, 280);
  ctx.fillStyle = '#38bdf8';
  ctx.font = '600 18px "IBM Plex Mono", monospace';
  ctx.fillText('AOCC UPG RADAR', 332, 48);

  const strips = ['GA-614  RWY03', 'JT-782  GATE A2', 'ID-628  APRON', 'QG-310  TAXI'];
  strips.forEach((s, idx) => {
    ctx.fillStyle = idx === 1 ? '#1e3a5f' : '#162b47';
    ctx.fillRect(330, 68 + idx * 54, 154, 42);
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '500 16px "IBM Plex Mono", monospace';
    ctx.fillText(s, 338, 95 + idx * 54);
  });

  const tex = new THREE.CanvasTexture(canvas);
  return applyTextureSettings(tex, anisotropy, true);
}

export function createGateSignTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0c4a6e';
  ctx.fillRect(0, 0, 512, 128);
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(0, 0, 96, 128);

  ctx.fillStyle = '#0f172a';
  ctx.font = '700 44px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('A2', 48, 80);

  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 30px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('GATE PUBLIK UPG', 120, 58);

  ctx.fillStyle = '#bae6fd';
  ctx.font = '500 22px "IBM Plex Mono", monospace';
  ctx.fillText('TELEPON ANALOG · EXT. 105', 120, 96);

  const tex = new THREE.CanvasTexture(canvas);
  return applyTextureSettings(tex, anisotropy, true);
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 62);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.55)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.22)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}
