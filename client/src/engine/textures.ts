import * as THREE from 'three';

export interface MaterialLibrary {
  asphaltMap: THREE.CanvasTexture;
  asphaltBump: THREE.CanvasTexture;
  sidewalkMap: THREE.CanvasTexture;
  sandMap: THREE.CanvasTexture;
  sandBump: THREE.CanvasTexture;
  palmBarkMap: THREE.CanvasTexture;
  palmFrondMap: THREE.CanvasTexture;
  carbonMap: THREE.CanvasTexture;
  glassTowerMaps: THREE.CanvasTexture[];
  artDecoMaps: THREE.CanvasTexture[];
  resortMaps: THREE.CanvasTexture[];
  softShadowMap: THREE.CanvasTexture;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return [canvas, canvas.getContext('2d')!];
}

function configureRepeat(tex: THREE.CanvasTexture, rx: number, ry: number, srgb = true): THREE.CanvasTexture {
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(rx, ry);
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function createAsphaltTextures(): { map: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const [c, g] = makeCanvas(512, 512);
  const [bc, bg] = makeCanvas(512, 512);
  g.fillStyle = '#262930';
  g.fillRect(0, 0, 512, 512);
  bg.fillStyle = '#808080';
  bg.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 18000; i++) {
    const x = (i * 73 + (i % 19) * 13) % 512;
    const y = (i * 137 + (i % 23) * 17) % 512;
    const v = 28 + ((i * 29) % 34);
    const sz = i % 7 === 0 ? 2 : 1;
    g.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
    g.fillRect(x, y, sz, sz);
    const bv = 95 + ((i * 41) % 75);
    bg.fillStyle = `rgb(${bv},${bv},${bv})`;
    bg.fillRect(x, y, sz, sz);
  }

  g.strokeStyle = 'rgba(14,16,20,0.45)';
  g.lineWidth = 1.2;
  for (let k = 0; k < 14; k++) {
    g.beginPath();
    let cx = (k * 97) % 512;
    let cy = (k * 61) % 512;
    g.moveTo(cx, cy);
    for (let s = 0; s < 6; s++) {
      cx += ((k + s) % 2 === 0 ? 18 : -14);
      cy += 22;
      g.lineTo(cx, cy);
    }
    g.stroke();
  }

  g.fillStyle = 'rgba(255,255,255,0.03)';
  g.fillRect(96, 0, 64, 512);
  g.fillRect(352, 0, 64, 512);

  return {
    map: configureRepeat(new THREE.CanvasTexture(c), 34, 34, true),
    bump: configureRepeat(new THREE.CanvasTexture(bc), 34, 34, false)
  };
}

function createSidewalkTexture(): THREE.CanvasTexture {
  const [c, g] = makeCanvas(512, 512);
  g.fillStyle = '#c8bfb0';
  g.fillRect(0, 0, 512, 512);
  const tile = 64;
  for (let y = 0; y < 512; y += tile) {
    for (let x = 0; x < 512; x += tile) {
      const shade = ((x * 3 + y * 5) % 14) - 7;
      g.fillStyle = `rgb(${198 + shade},${190 + shade},${176 + shade})`;
      g.fillRect(x + 2, y + 2, tile - 4, tile - 4);
    }
  }
  for (let i = 0; i < 6500; i++) {
    const x = (i * 83) % 512;
    const y = (i * 149) % 512;
    g.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.07)' : 'rgba(60,52,44,0.07)';
    g.fillRect(x, y, 2, 2);
  }
  g.strokeStyle = 'rgba(92,84,74,0.48)';
  g.lineWidth = 2;
  for (let p = 0; p <= 512; p += tile) {
    g.beginPath(); g.moveTo(p, 0); g.lineTo(p, 512); g.stroke();
    g.beginPath(); g.moveTo(0, p); g.lineTo(512, p); g.stroke();
  }
  return configureRepeat(new THREE.CanvasTexture(c), 5, 5, true);
}

function createSandTextures(): { map: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const [c, g] = makeCanvas(512, 512);
  const [bc, bg] = makeCanvas(512, 512);
  g.fillStyle = '#ead8b1';
  g.fillRect(0, 0, 512, 512);
  bg.fillStyle = '#808080';
  bg.fillRect(0, 0, 512, 512);

  for (let y = 0; y < 512; y += 3) {
    const wave = Math.sin(y * 0.14) * 14;
    g.fillStyle = `rgba(210,185,138,${0.12 + 0.08 * Math.sin(y * 0.08)})`;
    g.fillRect(0, y, 512, 2);
    const bv = Math.floor(128 + wave * 2.2);
    bg.fillStyle = `rgb(${bv},${bv},${bv})`;
    bg.fillRect(0, y, 512, 3);
  }
  for (let i = 0; i < 14000; i++) {
    const x = (i * 67 + (i % 13) * 11) % 512;
    const y = (i * 113 + (i % 17) * 7) % 512;
    g.fillStyle = i % 3 === 0 ? 'rgba(255,250,235,0.28)' : 'rgba(176,148,104,0.22)';
    g.fillRect(x, y, 2, 2);
  }
  return {
    map: configureRepeat(new THREE.CanvasTexture(c), 4, 24, true),
    bump: configureRepeat(new THREE.CanvasTexture(bc), 4, 24, false)
  };
}

function createPalmBarkTexture(): THREE.CanvasTexture {
  const [c, g] = makeCanvas(256, 512);
  g.fillStyle = '#7e6c5a';
  g.fillRect(0, 0, 256, 512);
  for (let y = 0; y < 512; y += 16) {
    g.fillStyle = y % 32 === 0 ? '#685848' : '#8d7a66';
    g.fillRect(0, y, 256, 12);
    g.fillStyle = 'rgba(42,34,26,0.55)';
    g.fillRect(0, y + 12, 256, 4);
  }
  for (let i = 0; i < 2400; i++) {
    g.fillStyle = i % 2 === 0 ? 'rgba(255,245,230,0.08)' : 'rgba(30,22,16,0.12)';
    g.fillRect((i * 41) % 256, (i * 89) % 512, 3, 2);
  }
  return configureRepeat(new THREE.CanvasTexture(c), 1, 3, true);
}

function createPalmFrondTexture(): THREE.CanvasTexture {
  const [c, g] = makeCanvas(256, 512);
  g.clearRect(0, 0, 256, 512);
  g.strokeStyle = '#3f7d2f';
  g.lineWidth = 7;
  g.beginPath();
  g.moveTo(128, 508);
  g.quadraticCurveTo(128, 250, 128, 12);
  g.stroke();

  for (let i = 0; i < 34; i++) {
    const t = i / 33;
    const y = 492 - t * 470;
    const span = Math.sin(t * Math.PI) * 114 + 14;
    const droop = 18 + t * 28;
    const hue = 104 + ((i * 7) % 16);
    const light = 25 + ((i * 5) % 14);
    g.fillStyle = `hsl(${hue}, 56%, ${light}%)`;

    for (const side of [-1, 1]) {
      g.beginPath();
      g.moveTo(128, y);
      g.quadraticCurveTo(128 + side * span * 0.55, y - 10, 128 + side * span, y + droop);
      g.quadraticCurveTo(128 + side * span * 0.5, y + 6, 128, y + 7);
      g.closePath();
      g.fill();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createCarbonTexture(): THREE.CanvasTexture {
  const [c, g] = makeCanvas(64, 64);
  g.fillStyle = '#15181e';
  g.fillRect(0, 0, 64, 64);
  for (let y = 0; y < 64; y += 8) {
    for (let x = 0; x < 64; x += 8) {
      const alt = ((x + y) / 8) % 2 === 0;
      g.fillStyle = alt ? '#232833' : '#11141a';
      g.fillRect(x, y, 7, 4);
      g.fillStyle = alt ? '#181c24' : '#282f3c';
      g.fillRect(x, y + 4, 7, 4);
    }
  }
  return configureRepeat(new THREE.CanvasTexture(c), 6, 6, true);
}

function createGlassTowerTexture(tint: string, warmTone: string, seed: number): THREE.CanvasTexture {
  const [c, g] = makeCanvas(512, 1024);
  g.fillStyle = '#1d2633';
  g.fillRect(0, 0, 512, 1024);
  const cols = 8;
  const rows = 20;
  const cw = 512 / cols;
  const rh = 1024 / rows;

  for (let r = 0; r < rows; r++) {
    for (let col = 0; col < cols; col++) {
      const h = (r * 37 + col * 19 + seed * 13) % 17;
      const grad = g.createLinearGradient(col * cw, r * rh, col * cw, (r + 1) * rh);
      if (h < 4) {
        grad.addColorStop(0, warmTone);
        grad.addColorStop(1, '#3b4a62');
      } else if (h < 10) {
        grad.addColorStop(0, tint);
        grad.addColorStop(1, '#182436');
      } else {
        grad.addColorStop(0, '#2a3d55');
        grad.addColorStop(1, '#121c2b');
      }
      g.fillStyle = grad;
      g.fillRect(col * cw + 4, r * rh + 5, cw - 8, rh - 10);
      g.fillStyle = 'rgba(255,255,255,0.09)';
      g.fillRect(col * cw + 6, r * rh + 7, cw - 12, 4);
    }
    g.fillStyle = '#475569';
    g.fillRect(0, r * rh, 512, 4);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function createArtDecoTexture(base: string, trim: string, seed: number): THREE.CanvasTexture {
  const [c, g] = makeCanvas(512, 512);
  g.fillStyle = base;
  g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 4000; i++) {
    g.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.04)' : 'rgba(60,40,30,0.04)';
    g.fillRect((i * 59) % 512, (i * 97) % 512, 3, 3);
  }
  const rows = 6;
  const cols = 6;
  const rh = 512 / rows;
  const cw = 512 / cols;
  for (let r = 0; r < rows; r++) {
    g.fillStyle = trim;
    g.fillRect(0, r * rh, 512, 6);
    for (let col = 0; col < cols; col++) {
      const lit = (r * 11 + col * 7 + seed * 5) % 5 === 0;
      g.fillStyle = '#1b2432';
      g.fillRect(col * cw + 12, r * rh + 16, cw - 24, rh - 28);
      g.fillStyle = lit ? '#ffdf9e' : '#35506d';
      g.fillRect(col * cw + 16, r * rh + 20, cw - 32, rh - 36);
      g.fillStyle = 'rgba(255,255,255,0.22)';
      g.fillRect(col * cw + 14, r * rh + 12, cw - 28, 4);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function createSoftShadowTexture(): THREE.CanvasTexture {
  const [c, g] = makeCanvas(128, 128);
  const grad = g.createRadialGradient(64, 64, 12, 64, 64, 62);
  grad.addColorStop(0, 'rgba(6, 9, 16, 0.72)');
  grad.addColorStop(0.55, 'rgba(6, 9, 16, 0.36)');
  grad.addColorStop(1, 'rgba(6, 9, 16, 0.0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

export function createMaterialLibrary(): MaterialLibrary {
  const asphalt = createAsphaltTextures();
  const sand = createSandTextures();
  return {
    asphaltMap: asphalt.map,
    asphaltBump: asphalt.bump,
    sidewalkMap: createSidewalkTexture(),
    sandMap: sand.map,
    sandBump: sand.bump,
    palmBarkMap: createPalmBarkTexture(),
    palmFrondMap: createPalmFrondTexture(),
    carbonMap: createCarbonTexture(),
    glassTowerMaps: [
      createGlassTowerTexture('#5aa3c8', '#f5cb86', 1),
      createGlassTowerTexture('#4c8ab0', '#ffd8a8', 2),
      createGlassTowerTexture('#63a9b8', '#f6c78c', 3)
    ],
    artDecoMaps: [
      createArtDecoTexture('#efe0ce', '#38bdf8', 1),
      createArtDecoTexture('#f0c8b8', '#f472b6', 2),
      createArtDecoTexture('#cce7df', '#fbbf24', 3),
      createArtDecoTexture('#efe4d6', '#fb7185', 4)
    ],
    resortMaps: [
      createArtDecoTexture('#ede6dc', '#0ea5e9', 5),
      createArtDecoTexture('#e5ddd0', '#f59e0b', 6)
    ],
    softShadowMap: createSoftShadowTexture()
  };
}
