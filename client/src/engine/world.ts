import * as THREE from 'three';
import { Sky } from 'three/examples/jsm/objects/Sky.js';
import { MaterialLibrary } from './textures';

export const WORLD_SIZE = 760;
export const BLOCK = 84;
export const ROAD = 24;
export const BEACH_X = 276;
export const WATER_X = 338;

export function getGroundHeight(x: number, z: number): number {
  if (x <= BEACH_X - 8.2) return 0;
  if (x < BEACH_X - 6.2) {
    return ((x - (BEACH_X - 8.2)) / 2.0) * 0.32;
  }
  if (x <= BEACH_X + 2.4) return 0.32;
  if (x >= WATER_X + 6) return -0.35;
  const span = WATER_X - (BEACH_X + 2.4);
  const t = Math.max(0, Math.min(1, (x - (BEACH_X + 2.4)) / span));
  const base = (1 - t) * 0.34 + Math.sin(t * Math.PI) * 0.14;
  const ripple = Math.sin(z * 0.03) * 0.04 * (1 - t);
  return Math.max(0, base + ripple);
}

export function getGroundSlope(x: number, z: number, angle: number): { pitch: number; roll: number } {
  const sinA = Math.sin(angle);
  const cosA = Math.cos(angle);
  const hFront = getGroundHeight(x + sinA * 1.8, z + cosA * 1.8);
  const hBack = getGroundHeight(x - sinA * 1.8, z - cosA * 1.8);
  const hRight = getGroundHeight(x - cosA * 1.0, z + sinA * 1.0);
  const hLeft = getGroundHeight(x + cosA * 1.0, z - sinA * 1.0);
  return {
    pitch: -Math.atan2(hFront - hBack, 3.6),
    roll: Math.atan2(hRight - hLeft, 2.0)
  };
}

export interface BuildingBox {
  x: number;
  z: number;
  w: number;
  d: number;
  h: number;
}

export interface TimePreset {
  label: string;
  clock: string;
  elevation: number;
  azimuth: number;
  turbidity: number;
  rayleigh: number;
  mieCoefficient: number;
  mieDirectionalG: number;
  fogColor: number;
  fogDensity: number;
  sunColor: number;
  sunIntensity: number;
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
  exposure: number;
  waterShallow: number;
  waterDeep: number;
  isNight: boolean;
}

export const TIME_PRESETS: TimePreset[] = [
  {
    label: 'Miami Golden Hour',
    clock: '18:40',
    elevation: 9.5,
    azimuth: 112,
    turbidity: 8.2,
    rayleigh: 2.5,
    mieCoefficient: 0.006,
    mieDirectionalG: 0.84,
    fogColor: 0xe69f78,
    fogDensity: 0.00125,
    sunColor: 0xffb878,
    sunIntensity: 2.05,
    hemiSky: 0xffcaa0,
    hemiGround: 0x352e3f,
    hemiIntensity: 0.68,
    exposure: 0.78,
    waterShallow: 0x16a3ab,
    waterDeep: 0x0a4468,
    isNight: false
  },
  {
    label: 'Tropical Noon',
    clock: '13:20',
    elevation: 44,
    azimuth: 138,
    turbidity: 2.4,
    rayleigh: 1.85,
    mieCoefficient: 0.003,
    mieDirectionalG: 0.74,
    fogColor: 0x8cc8ef,
    fogDensity: 0.00095,
    sunColor: 0xfff4e0,
    sunIntensity: 1.85,
    hemiSky: 0x7ec8f8,
    hemiGround: 0x5c5246,
    hemiIntensity: 0.62,
    exposure: 0.56,
    waterShallow: 0x12c2c4,
    waterDeep: 0x064f7c,
    isNight: false
  },
  {
    label: 'Neon Vice Night',
    clock: '23:15',
    elevation: -0.6,
    azimuth: 120,
    turbidity: 10,
    rayleigh: 1.15,
    mieCoefficient: 0.005,
    mieDirectionalG: 0.76,
    fogColor: 0x162244,
    fogDensity: 0.00145,
    sunColor: 0x9cb8ff,
    sunIntensity: 1.05,
    hemiSky: 0x4b63a8,
    hemiGround: 0x1f2238,
    hemiIntensity: 1.05,
    exposure: 1.18,
    waterShallow: 0x11587a,
    waterDeep: 0x072242,
    isNight: true
  },
  {
    label: 'Florida Dawn',
    clock: '06:35',
    elevation: 6.2,
    azimuth: 84,
    turbidity: 7.4,
    rayleigh: 2.2,
    mieCoefficient: 0.006,
    mieDirectionalG: 0.82,
    fogColor: 0xdba5ac,
    fogDensity: 0.00135,
    sunColor: 0xffc09c,
    sunIntensity: 1.75,
    hemiSky: 0xf2bec8,
    hemiGround: 0x353748,
    hemiIntensity: 0.62,
    exposure: 0.72,
    waterShallow: 0x1fa6b2,
    waterDeep: 0x0d4262,
    isNight: false
  }
];

export interface FloridaWorld {
  buildings: BuildingBox[];
  sky: Sky;
  oceanUniforms: {
    uTime: { value: number };
    uSunDir: { value: THREE.Vector3 };
    uShallow: { value: THREE.Color };
    uDeep: { value: THREE.Color };
    uSunColor: { value: THREE.Color };
  };
  palmCrowns: THREE.Object3D[];
  yachts: { group: THREE.Group; baseY: number; phase: number }[];
  lampGlows: THREE.Mesh[];
  neonSigns: THREE.MeshStandardMaterial[];
  beaconLights: THREE.MeshBasicMaterial[];
  missionRing: THREE.Group;
  applyTimePreset: (
    preset: TimePreset,
    renderer: THREE.WebGLRenderer,
    scene: THREE.Scene,
    sunLight: THREE.DirectionalLight,
    hemiLight: THREE.HemisphereLight
  ) => void;
  updateWorld: (time: number) => void;
}

function createNeonSignTexture(text: string, color: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 80;
  const g = c.getContext('2d')!;
  g.fillStyle = '#0c0f1a';
  g.fillRect(0, 0, 512, 80);
  g.strokeStyle = color;
  g.lineWidth = 5;
  g.strokeRect(5, 5, 502, 70);
  g.font = 'bold 34px system-ui, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.shadowColor = color;
  g.shadowBlur = 14;
  g.fillStyle = '#ffffff';
  g.fillText(text, 256, 41, 476);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildCurvedPalmFrondGeometry(): THREE.PlaneGeometry {
  const geo = new THREE.PlaneGeometry(2.3, 6.4, 4, 10);
  geo.translate(0, 3.2, 0);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    const t = y / 6.4;
    const archZ = t * 5.2;
    const archY = Math.sin(t * Math.PI * 0.82) * 1.9 - t * t * 1.55;
    const x = pos.getX(i);
    const vFold = -Math.abs(x) * 0.22;
    pos.setXYZ(i, x, archY + vFold, archZ);
  }
  geo.computeVertexNormals();
  return geo;
}

function createPalmTree(
  x: number,
  z: number,
  height: number,
  leanX: number,
  leanZ: number,
  barkMat: THREE.MeshStandardMaterial,
  frondGeo: THREE.BufferGeometry,
  frondMat: THREE.MeshStandardMaterial,
  coconutMat: THREE.MeshStandardMaterial
): { group: THREE.Group; crown: THREE.Group } {
  const group = new THREE.Group();
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(leanX * 0.35, height * 0.35, leanZ * 0.35),
    new THREE.Vector3(leanX * 0.78, height * 0.72, leanZ * 0.78),
    new THREE.Vector3(leanX, height, leanZ)
  ]);

  const tube = new THREE.TubeGeometry(curve, 12, 0.32, 8, false);
  const pos = tube.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const py = pos.getY(i);
    const t = Math.max(0, Math.min(1, py / height));
    const center = curve.getPoint(t);
    const scale = 1.32 - t * 0.68;
    pos.setX(i, center.x + (pos.getX(i) - center.x) * scale);
    pos.setZ(i, center.z + (pos.getZ(i) - center.z) * scale);
  }
  tube.computeVertexNormals();

  const trunk = new THREE.Mesh(tube, barkMat);
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  group.add(trunk);

  const crown = new THREE.Group();
  crown.position.set(leanX, height - 0.15, leanZ);
  const frondCount = 10;
  for (let i = 0; i < frondCount; i++) {
    const frond = new THREE.Mesh(frondGeo, frondMat);
    const yaw = (i / frondCount) * Math.PI * 2 + (i % 2) * 0.18;
    frond.rotation.y = yaw;
    frond.rotation.x = i % 2 === 0 ? -0.14 : 0.18;
    const sc = 0.85 + (i % 3) * 0.12;
    frond.scale.set(sc, sc, sc);
    crown.add(frond);
  }

  for (let c = 0; c < 4; c++) {
    const nut = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), coconutMat);
    const a = (c / 4) * Math.PI * 2;
    nut.position.set(Math.cos(a) * 0.32, -0.35, Math.sin(a) * 0.32);
    crown.add(nut);
  }

  group.add(crown);
  group.position.set(x, 0, z);
  return { group, crown };
}

function createLifeguardTower(x: number, z: number, accentColor: number): THREE.Group {
  const g = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: 0xc29b6e, roughness: 0.85 });
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.55 });
  const trimMat = new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.45 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.6 });

  const postGeo = new THREE.CylinderGeometry(0.12, 0.14, 3.2, 8);
  for (const px of [-1.5, 1.5]) {
    for (const pz of [-1.5, 1.5]) {
      const post = new THREE.Mesh(postGeo, woodMat);
      post.position.set(px, 1.6, pz);
      post.castShadow = true;
      g.add(post);
    }
  }

  const deck = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.22, 4.4), woodMat);
  deck.position.set(0, 3.1, 0);
  deck.castShadow = true;
  deck.receiveShadow = true;
  g.add(deck);

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(2.8, 2.3, 2.8), wallMat);
  cabin.position.set(-0.2, 4.35, 0);
  cabin.castShadow = true;
  g.add(cabin);

  const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.86, 0.5, 2.86), trimMat);
  stripe.position.set(-0.2, 3.7, 0);
  g.add(stripe);

  const roof = new THREE.Mesh(new THREE.ConeGeometry(2.9, 1.35, 4), roofMat);
  roof.rotation.y = Math.PI * 0.25;
  roof.position.set(-0.2, 6.15, 0);
  roof.castShadow = true;
  g.add(roof);

  const ramp = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.18, 4.2), woodMat);
  ramp.position.set(0, 1.55, -3.5);
  ramp.rotation.x = 0.72;
  g.add(ramp);

  const buoy = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.09, 8, 18), new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.4 }));
  buoy.position.set(1.25, 4.2, 0.9);
  buoy.rotation.y = Math.PI * 0.5;
  g.add(buoy);

  g.position.set(x, 0, z);
  return g;
}

function createLuxuryYacht(x: number, z: number, yaw: number): THREE.Group {
  const g = new THREE.Group();
  const hullMat = new THREE.MeshPhysicalMaterial({ color: 0xf8fafc, roughness: 0.18, metalness: 0.1, clearcoat: 0.9 });
  const navyMat = new THREE.MeshPhysicalMaterial({ color: 0x0f2947, roughness: 0.22, clearcoat: 0.8 });
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0x0b1626, roughness: 0.08, metalness: 0.85, clearcoat: 1.0 });
  const teakMat = new THREE.MeshStandardMaterial({ color: 0xa67448, roughness: 0.72 });

  const hullShape = new THREE.Shape();
  hullShape.moveTo(-2.6, -8.5);
  hullShape.lineTo(2.6, -8.5);
  hullShape.quadraticCurveTo(3.0, 2.0, 0, 10.5);
  hullShape.quadraticCurveTo(-3.0, 2.0, -2.6, -8.5);

  const hullGeo = new THREE.ExtrudeGeometry(hullShape, { depth: 2.1, bevelEnabled: true, bevelSize: 0.25, bevelThickness: 0.25 });
  hullGeo.rotateX(Math.PI / 2);
  const hull = new THREE.Mesh(hullGeo, hullMat);
  hull.position.y = 1.6;
  hull.castShadow = true;
  g.add(hull);

  const stripe = new THREE.Mesh(new THREE.BoxGeometry(5.1, 0.45, 13.5), navyMat);
  stripe.position.set(0, 0.55, -1.2);
  g.add(stripe);

  const deck = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.2, 12.2), teakMat);
  deck.position.set(0, 1.85, -1.4);
  g.add(deck);

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.9, 8.2), hullMat);
  cabin.position.set(0, 2.8, -1.6);
  cabin.castShadow = true;
  g.add(cabin);

  const visor = new THREE.Mesh(new THREE.BoxGeometry(3.92, 0.9, 5.2), glassMat);
  visor.position.set(0, 3.05, 0.2);
  g.add(visor);

  const flybridge = new THREE.Mesh(new THREE.BoxGeometry(3.1, 1.1, 5.0), hullMat);
  flybridge.position.set(0, 4.2, -2.4);
  g.add(flybridge);

  g.position.set(x, 0.2, z);
  g.rotation.y = yaw;
  return g;
}

export function buildFloridaWorld(scene: THREE.Scene, mats: MaterialLibrary): FloridaWorld {
  const buildings: BuildingBox[] = [];
  const palmCrowns: THREE.Object3D[] = [];
  const yachts: { group: THREE.Group; baseY: number; phase: number }[] = [];
  const lampGlows: THREE.Mesh[] = [];
  const neonSigns: THREE.MeshStandardMaterial[] = [];
  const beaconLights: THREE.MeshBasicMaterial[] = [];

  const sky = new Sky();
  sky.scale.setScalar(4500);
  scene.add(sky);

  const asphaltMat = new THREE.MeshStandardMaterial({
    map: mats.asphaltMap,
    bumpMap: mats.asphaltBump,
    bumpScale: 0.14,
    roughness: 0.84,
    metalness: 0.04
  });
  const roadBase = new THREE.Mesh(new THREE.PlaneGeometry(WORLD_SIZE + 80, WORLD_SIZE + 80), asphaltMat);
  roadBase.rotation.x = -Math.PI / 2;
  roadBase.receiveShadow = true;
  scene.add(roadBase);

  const sandMat = new THREE.MeshStandardMaterial({
    map: mats.sandMap,
    bumpMap: mats.sandBump,
    bumpScale: 0.18,
    roughness: 0.92,
    metalness: 0.02
  });
  const beachGeo = new THREE.PlaneGeometry(WATER_X - BEACH_X + 26, WORLD_SIZE + 180, 12, 4);
  const bPos = beachGeo.attributes.position;
  for (let i = 0; i < bPos.count; i++) {
    const px = bPos.getX(i);
    const t = (px + (WATER_X - BEACH_X + 26) * 0.5) / (WATER_X - BEACH_X + 26);
    const slope = Math.max(0, 1 - t * 1.15) * 0.72 - Math.max(0, t - 0.78) * 1.6;
    bPos.setZ(i, slope);
  }
  beachGeo.computeVertexNormals();
  const beachMesh = new THREE.Mesh(beachGeo, sandMat);
  beachMesh.rotation.x = -Math.PI / 2;
  beachMesh.position.set((BEACH_X + WATER_X) * 0.5 + 8, 0.04, 0);
  beachMesh.receiveShadow = true;
  scene.add(beachMesh);

  const oceanUniforms = {
    uTime: { value: 0 },
    uSunDir: { value: new THREE.Vector3(0.6, 0.35, -0.5).normalize() },
    uShallow: { value: new THREE.Color(0x1cb5b8) },
    uDeep: { value: new THREE.Color(0x0b4c70) },
    uSunColor: { value: new THREE.Color(0xffd2a0) }
  };

  const oceanMat = new THREE.ShaderMaterial({
    uniforms: oceanUniforms,
    vertexShader: `
      uniform float uTime;
      varying vec3 vWorldPos;
      varying float vWave;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        float w1 = sin(wp.z * 0.075 + uTime * 1.45 + wp.x * 0.04) * 0.24;
        float w2 = cos(wp.x * 0.11 - uTime * 1.9 + wp.z * 0.05) * 0.14;
        float w3 = sin((wp.x + wp.z) * 0.22 + uTime * 2.5) * 0.06;
        wp.y += (w1 + w2 + w3);
        vWave = w1 + w2;
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uSunDir;
      uniform vec3 uShallow;
      uniform vec3 uDeep;
      uniform vec3 uSunColor;
      varying vec3 vWorldPos;
      varying float vWave;
      void main() {
        float shoreDist = clamp((vWorldPos.x - 332.0) / 145.0, 0.0, 1.0);
        vec3 waterCol = mix(uShallow, uDeep, pow(shoreDist, 0.65));

        float r1 = sin(vWorldPos.x * 0.55 + uTime * 2.4) * cos(vWorldPos.z * 0.45 - uTime * 1.8);
        float r2 = sin(vWorldPos.x * 1.25 - uTime * 3.1 + vWorldPos.z * 0.9);
        vec3 normal = normalize(vec3(r1 * 0.14 + r2 * 0.06, 1.0, r2 * 0.11 - r1 * 0.08));

        vec3 viewDir = normalize(cameraPosition - vWorldPos);
        float fresnel = pow(1.0 - max(dot(viewDir, normal), 0.0), 3.6);
        vec3 skyRefl = mix(vec3(0.45, 0.72, 0.92), uSunColor, 0.45);
        waterCol = mix(waterCol, skyRefl, fresnel * 0.62);

        vec3 halfVec = normalize(uSunDir + viewDir);
        float spec = pow(max(dot(normal, halfVec), 0.0), 110.0);
        waterCol += uSunColor * spec * 1.45;

        float surfWave = sin(vWorldPos.z * 0.09 + uTime * 1.7) * 3.5;
        float foamLine = 1.0 - smoothstep(0.0, 10.5, vWorldPos.x - (333.0 + surfWave));
        float crestFoam = smoothstep(0.28, 0.42, vWave) * 0.3;
        float foam = clamp(foamLine * 0.85 + crestFoam, 0.0, 1.0);
        waterCol = mix(waterCol, vec3(0.95, 0.98, 1.0), foam * 0.82);

        gl_FragColor = vec4(waterCol, 1.0);
      }
    `
  });

  const oceanMesh = new THREE.Mesh(new THREE.PlaneGeometry(760, WORLD_SIZE + 600, 72, 72), oceanMat);
  oceanMesh.rotation.x = -Math.PI / 2;
  oceanMesh.position.set(WATER_X + 372, -0.02, 0);
  scene.add(oceanMesh);

  const seawallMat = new THREE.MeshStandardMaterial({ map: mats.sidewalkMap, roughness: 0.78 });
  const boardwalk = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.62, WORLD_SIZE + 80), seawallMat);
  boardwalk.position.set(BEACH_X - 3, 0.31, 0);
  boardwalk.receiveShadow = true;
  scene.add(boardwalk);

  const curbMat = new THREE.MeshStandardMaterial({ color: 0xd6cfc2, roughness: 0.75 });
  const wallCap = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.05, WORLD_SIZE + 80), curbMat);
  wallCap.position.set(BEACH_X + 2.2, 0.52, 0);
  wallCap.castShadow = true;
  wallCap.receiveShadow = true;
  scene.add(wallCap);

  const yellowLineMat = new THREE.MeshStandardMaterial({ color: 0xf5b728, roughness: 0.65 });
  const whiteLineMat = new THREE.MeshStandardMaterial({ color: 0xebeef2, roughness: 0.65 });

  for (let x = -336; x <= BEACH_X - 24; x += BLOCK) {
    for (const off of [-0.28, 0.28]) {
      const line = new THREE.Mesh(new THREE.PlaneGeometry(0.24, WORLD_SIZE), yellowLineMat);
      line.rotation.x = -Math.PI / 2;
      line.position.set(x + off, 0.025, 0);
      scene.add(line);
    }
    for (let z = -340; z <= 340; z += 18) {
      for (const lane of [-5.5, 5.5]) {
        const dash = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 6.2), whiteLineMat);
        dash.rotation.x = -Math.PI / 2;
        dash.position.set(x + lane, 0.025, z);
        scene.add(dash);
      }
    }
  }

  for (let z = -336; z <= 336; z += BLOCK) {
    for (const off of [-0.28, 0.28]) {
      const line = new THREE.Mesh(new THREE.PlaneGeometry(BEACH_X + 340, 0.24), yellowLineMat);
      line.rotation.x = -Math.PI / 2;
      line.position.set((BEACH_X - 340) * 0.5, 0.025, z + off);
      scene.add(line);
    }
    for (let x = -336; x <= BEACH_X - 24; x += BLOCK) {
      for (let s = -7; s <= 7; s += 2.3) {
        const cw1 = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 3.8), whiteLineMat);
        cw1.rotation.x = -Math.PI / 2;
        cw1.position.set(x + s, 0.03, z + 13.5);
        const cw2 = cw1.clone();
        cw2.position.set(x + s, 0.03, z - 13.5);
        scene.add(cw1, cw2);
      }
    }
  }

  const sidewalkMat = new THREE.MeshStandardMaterial({ map: mats.sidewalkMap, roughness: 0.82 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x38414e, roughness: 0.88 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.85, roughness: 0.22 });
  const awningColors = [0x0ea5e9, 0xf43f5e, 0x10b981, 0xf59e0b];
  const hotelNames = ['OCEAN PALMS', 'STARLIGHT', 'VICE ROYAL', 'CORAL BAY', 'SUNSET CLUB', 'MIAMI GRAND'];
  const neonPalette = ['#ff3b9a', '#22d3ee', '#fbbf24', '#34d399', '#fb7185'];

  const towerMats = mats.glassTowerMaps.map(
    map =>
      new THREE.MeshStandardMaterial({
        map,
        emissiveMap: map,
        emissive: new THREE.Color(0x7cb8e8),
        emissiveIntensity: 0.14,
        roughness: 0.18,
        metalness: 0.62,
        envMapIntensity: 1.45
      })
  );
  const decoMats = mats.artDecoMaps.map(
    map =>
      new THREE.MeshStandardMaterial({
        map,
        roughness: 0.58,
        metalness: 0.12
      })
  );

  let blockIdx = 0;
  for (let x = -336; x < BEACH_X - 42; x += BLOCK) {
    for (let z = -336; z < 294; z += BLOCK) {
      blockIdx++;
      const bx = x + BLOCK * 0.5;
      const bz = z + BLOCK * 0.5;
      const bw = BLOCK - ROAD;
      const bd = BLOCK - ROAD;

      const pad = new THREE.Mesh(new THREE.BoxGeometry(bw, 0.34, bd), sidewalkMat);
      pad.position.set(bx, 0.17, bz);
      pad.receiveShadow = true;
      scene.add(pad);

      const isOceanDrive = bx > 140;
      const isDowntown = bx < 40 && bz < 60;
      const cw = bw - 13;
      const cd = bd - 13;

      if (isOceanDrive) {
        const h = 15 + ((blockIdx * 7) % 14);
        const decoMat = decoMats[blockIdx % decoMats.length];
        const bld = new THREE.Mesh(new THREE.BoxGeometry(cw, h, cd), decoMat);
        bld.position.set(bx, h * 0.5 + 0.34, bz);
        bld.castShadow = true;
        bld.receiveShadow = true;
        scene.add(bld);
        buildings.push({ x: bx, z: bz, w: cw, d: cd, h });

        const crown = new THREE.Mesh(new THREE.BoxGeometry(cw * 0.72, 2.8, cd * 0.72), curbMat);
        crown.position.set(bx, h + 1.6, bz);
        crown.castShadow = true;
        scene.add(crown);

        const trimCol = neonPalette[blockIdx % neonPalette.length];
        const neonMat = new THREE.MeshStandardMaterial({
          color: trimCol,
          emissive: new THREE.Color(trimCol),
          emissiveIntensity: 1.5,
          roughness: 0.25
        });
        neonSigns.push(neonMat);

        const topBar = new THREE.Mesh(new THREE.BoxGeometry(cw + 0.6, 0.42, cd + 0.6), neonMat);
        topBar.position.set(bx, h + 0.1, bz);
        scene.add(topBar);

        const signTex = createNeonSignTexture(hotelNames[blockIdx % hotelNames.length], trimCol);
        const signMat = new THREE.MeshStandardMaterial({
          map: signTex,
          emissiveMap: signTex,
          emissive: new THREE.Color(0xffffff),
          emissiveIntensity: 1.35,
          roughness: 0.2
        });
        neonSigns.push(signMat);
        const marquee = new THREE.Mesh(new THREE.BoxGeometry(0.45, 2.8, 12.0), signMat);
        marquee.position.set(bx + cw * 0.5 + 0.35, 6.2, bz);
        scene.add(marquee);

        const awning = new THREE.Mesh(
          new THREE.BoxGeometry(3.4, 0.22, cw * 0.65),
          new THREE.MeshStandardMaterial({ color: awningColors[blockIdx % awningColors.length], roughness: 0.65 })
        );
        awning.position.set(bx + cw * 0.5 + 1.5, 4.1, bz);
        awning.rotation.z = -0.14;
        awning.castShadow = true;
        scene.add(awning);
      } else {
        const baseH = isDowntown ? 38 + ((blockIdx * 17) % 44) : 22 + ((blockIdx * 13) % 24);
        const towerMat = towerMats[blockIdx % towerMats.length];

        const podium = new THREE.Mesh(new THREE.BoxGeometry(cw, 6.5, cd), curbMat);
        podium.position.set(bx, 3.59, bz);
        podium.castShadow = true;
        podium.receiveShadow = true;
        scene.add(podium);

        const shaft = new THREE.Mesh(new THREE.BoxGeometry(cw * 0.88, baseH, cd * 0.88), towerMat);
        shaft.position.set(bx, 6.8 + baseH * 0.5, bz);
        shaft.castShadow = true;
        shaft.receiveShadow = true;
        scene.add(shaft);
        buildings.push({ x: bx, z: bz, w: cw, d: cd, h: baseH + 6.8 });

        const upperH = 9 + (blockIdx % 10);
        const upper = new THREE.Mesh(new THREE.BoxGeometry(cw * 0.62, upperH, cd * 0.62), towerMat);
        upper.position.set(bx, 6.8 + baseH + upperH * 0.5, bz);
        upper.castShadow = true;
        scene.add(upper);

        const cap = new THREE.Mesh(new THREE.BoxGeometry(cw * 0.65, 0.8, cd * 0.65), roofMat);
        cap.position.set(bx, 6.8 + baseH + upperH + 0.4, bz);
        scene.add(cap);

        if (isDowntown) {
          const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.55, 14, 8), chromeMat);
          spire.position.set(bx, 6.8 + baseH + upperH + 7.5, bz);
          scene.add(spire);
          const bMat = new THREE.MeshBasicMaterial({ color: 0xff2244 });
          beaconLights.push(bMat);
          const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.45, 8, 8), bMat);
          beacon.position.set(bx, 6.8 + baseH + upperH + 14.6, bz);
          scene.add(beacon);
        }
      }
    }
  }

  const barkMat = new THREE.MeshStandardMaterial({ map: mats.palmBarkMap, roughness: 0.92 });
  const frondGeo = buildCurvedPalmFrondGeometry();
  const frondMat = new THREE.MeshStandardMaterial({
    map: mats.palmFrondMap,
    alphaTest: 0.38,
    side: THREE.DoubleSide,
    roughness: 0.62
  });
  const coconutMat = new THREE.MeshStandardMaterial({ color: 0x5c3c20, roughness: 0.85 });

  for (let z = -310; z <= 310; z += 22) {
    const leanX = 1.4 + Math.sin(z * 0.21) * 1.1;
    const leanZ = Math.cos(z * 0.17) * 0.9;
    const h = 10.5 + (Math.abs(Math.sin(z * 0.31)) * 4.5);
    const palm = createPalmTree(BEACH_X + 5.5, z, h, leanX, leanZ, barkMat, frondGeo, frondMat, coconutMat);
    scene.add(palm.group);
    palmCrowns.push(palm.crown);

    if (z % 44 === 0) {
      const palm2 = createPalmTree(BEACH_X - 11.5, z + 9, 9.5 + (z % 3), -0.9, 0.7, barkMat, frondGeo, frondMat, coconutMat);
      scene.add(palm2.group);
      palmCrowns.push(palm2.crown);
    }
  }

  for (let x = -252; x <= 180; x += BLOCK) {
    for (let z = -252; z <= 252; z += BLOCK) {
      const palm = createPalmTree(x + 15, z + 15, 9.2, 0.7, -0.6, barkMat, frondGeo, frondMat, coconutMat);
      scene.add(palm.group);
      palmCrowns.push(palm.crown);
    }
  }

  const poleMat = new THREE.MeshStandardMaterial({ color: 0x2c3542, metalness: 0.75, roughness: 0.32 });
  const lampHeadMat = new THREE.MeshBasicMaterial({ color: 0xfff0c2 });
  const poleGeo = new THREE.CylinderGeometry(0.11, 0.18, 9.2, 8);
  const armGeo = new THREE.BoxGeometry(2.4, 0.12, 0.12);
  const bulbGeo = new THREE.SphereGeometry(0.32, 8, 8);

  const poolGeo = new THREE.CircleGeometry(6.8, 16);
  const poolMat = new THREE.MeshBasicMaterial({
    color: 0xffd27d,
    transparent: true,
    opacity: 0.16,
    depthWrite: false
  });
  const lampPools: THREE.Mesh[] = [];

  for (let z = -280; z <= 280; z += 56) {
    for (const sx of [BEACH_X - 7.5, 168, 84, 0, -84]) {
      const lamp = new THREE.Group();
      const pole = new THREE.Mesh(poleGeo, poleMat);
      pole.position.y = 4.6;
      const arm = new THREE.Mesh(armGeo, poleMat);
      arm.position.set(-1.1, 9.1, 0);
      const bulb = new THREE.Mesh(bulbGeo, lampHeadMat);
      bulb.position.set(-2.1, 8.95, 0);
      const pool = new THREE.Mesh(poolGeo, poolMat);
      pool.rotation.x = -Math.PI / 2;
      pool.position.set(-2.1, 0.04, 0);
      lamp.add(pole, arm, bulb, pool);
      lamp.position.set(sx, 0, z);
      scene.add(lamp);
      lampGlows.push(bulb);
      lampPools.push(pool);
    }
  }

  // Ocean Drive illuminated "WELCOME TO LEONIDA" landmark arch
  const archGroup = new THREE.Group();
  const archPillarMat = new THREE.MeshStandardMaterial({ color: 0xeae2d6, roughness: 0.45, metalness: 0.18 });
  const archCyanMat = new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: new THREE.Color(0x22d3ee), emissiveIntensity: 1.8 });
  const archPinkMat = new THREE.MeshStandardMaterial({ color: 0xff3b9a, emissive: new THREE.Color(0xff3b9a), emissiveIntensity: 1.8 });
  neonSigns.push(archCyanMat, archPinkMat);
  for (const px of [-13.2, 13.2]) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.5, 10.5, 1.5), archPillarMat);
    pillar.position.set(px, 5.25, 0);
    pillar.castShadow = true;
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.26, 9.4, 1.62), archCyanMat);
    strip.position.set(px, 5.2, 0);
    archGroup.add(pillar, strip);
  }
  const archBeam = new THREE.Mesh(new THREE.BoxGeometry(28.4, 2.5, 1.4), archPillarMat);
  archBeam.position.set(0, 10.2, 0);
  archBeam.castShadow = true;
  const welcomeTex = createNeonSignTexture('WELCOME TO LEONIDA', '#ff3b9a');
  const welcomeMat = new THREE.MeshStandardMaterial({
    map: welcomeTex,
    emissiveMap: welcomeTex,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 1.7,
    roughness: 0.2
  });
  neonSigns.push(welcomeMat);
  const welcomeFront = new THREE.Mesh(new THREE.PlaneGeometry(21.5, 2.1), welcomeMat);
  welcomeFront.position.set(0, 10.2, -0.74);
  welcomeFront.rotation.y = Math.PI;
  const welcomeBack = new THREE.Mesh(new THREE.PlaneGeometry(21.5, 2.1), welcomeMat);
  welcomeBack.position.set(0, 10.2, 0.74);
  const topTrim = new THREE.Mesh(new THREE.BoxGeometry(28.6, 0.28, 1.55), archPinkMat);
  topTrim.position.set(0, 11.55, 0);
  archGroup.add(archBeam, welcomeFront, welcomeBack, topTrim);
  archGroup.position.set(252, 0, 56);
  scene.add(archGroup);

  // Animated Florida intersection traffic signals
  const signalRedMats: THREE.MeshBasicMaterial[] = [];
  const signalGreenMats: THREE.MeshBasicMaterial[] = [];
  const signalBoxMat = new THREE.MeshStandardMaterial({ color: 0x1e2530, roughness: 0.5, metalness: 0.6 });
  for (const ix of [168, 84, 0]) {
    for (const iz of [-84, 0, 84]) {
      const sg = new THREE.Group();
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.19, 7.6, 8), poleMat);
      post.position.y = 3.8;
      const mast = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.16, 0.16), poleMat);
      mast.position.set(-3.4, 7.45, 0);
      const housing = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.45, 0.42), signalBoxMat);
      housing.position.set(-5.2, 6.75, 0);
      const rMat = new THREE.MeshBasicMaterial({ color: 0xff2244 });
      const gMat = new THREE.MeshBasicMaterial({ color: 0x10b981 });
      signalRedMats.push(rMat);
      signalGreenMats.push(gMat);
      const rLens = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), rMat);
      rLens.position.set(-5.2, 7.12, 0.2);
      const gLens = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), gMat);
      gLens.position.set(-5.2, 6.38, 0.2);
      sg.add(post, mast, housing, rLens, gLens);
      sg.position.set(ix + 12.2, 0, iz - 12.2);
      scene.add(sg);
    }
  }

  // Circling coastal seagulls above Vice Beach & the Atlantic Ocean
  interface SeagullEnt {
    group: THREE.Group;
    leftWing: THREE.Mesh;
    rightWing: THREE.Mesh;
    centerX: number;
    centerZ: number;
    radius: number;
    altitude: number;
    speed: number;
    phase: number;
  }
  const seagulls: SeagullEnt[] = [];
  const gullMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.55 });
  const gullBodyGeo = new THREE.ConeGeometry(0.14, 0.72, 6);
  gullBodyGeo.rotateX(Math.PI / 2);
  const gullWingGeo = new THREE.BoxGeometry(0.85, 0.04, 0.24);
  for (let i = 0; i < 10; i++) {
    const g = new THREE.Group();
    const body = new THREE.Mesh(gullBodyGeo, gullMat);
    const lw = new THREE.Mesh(gullWingGeo, gullMat);
    lw.position.set(-0.42, 0, 0);
    const rw = new THREE.Mesh(gullWingGeo, gullMat);
    rw.position.set(0.42, 0, 0);
    g.add(body, lw, rw);
    scene.add(g);
    seagulls.push({
      group: g,
      leftWing: lw,
      rightWing: rw,
      centerX: BEACH_X + 26 + (i % 3) * 28,
      centerZ: -160 + i * 38,
      radius: 18 + (i % 4) * 9,
      altitude: 19 + (i % 5) * 4.5,
      speed: 0.34 + (i % 3) * 0.08,
      phase: i * 1.15
    });
  }

  const towerColors = [0x0ea5e9, 0xf43f5e, 0xf59e0b, 0x10b981];
  for (let i = 0; i < 4; i++) {
    const z = -210 + i * 140;
    scene.add(createLifeguardTower(BEACH_X + 34, z, towerColors[i]));
  }

  const umbrellaColors = [0x06b6d4, 0xf43f5e, 0xfacc15, 0xf97316, 0x3b82f6];
  const umbPoleGeo = new THREE.CylinderGeometry(0.05, 0.05, 2.4, 6);
  const umbTopGeo = new THREE.ConeGeometry(1.75, 0.65, 10);
  const loungerGeo = new THREE.BoxGeometry(0.85, 0.24, 2.1);
  const loungerMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6 });

  for (let i = 0; i < 22; i++) {
    const ux = BEACH_X + 16 + (i % 3) * 7.5;
    const uz = -245 + i * 23;
    const umb = new THREE.Group();
    const p = new THREE.Mesh(umbPoleGeo, chromeMat);
    p.position.y = 1.2;
    const top = new THREE.Mesh(
      umbTopGeo,
      new THREE.MeshStandardMaterial({ color: umbrellaColors[i % umbrellaColors.length], roughness: 0.65 })
    );
    top.position.y = 2.45;
    top.castShadow = true;
    const l1 = new THREE.Mesh(loungerGeo, loungerMat);
    l1.position.set(1.1, 0.16, 0.2);
    umb.add(p, top, l1);
    umb.position.set(ux, 0.2, uz);
    scene.add(umb);
  }

  const pierMat = new THREE.MeshStandardMaterial({ color: 0x8d6e53, roughness: 0.86 });
  const pierDeck = new THREE.Mesh(new THREE.BoxGeometry(68, 0.45, 7.2), pierMat);
  pierDeck.position.set(WATER_X + 26, 1.55, 65);
  pierDeck.castShadow = true;
  pierDeck.receiveShadow = true;
  scene.add(pierDeck);

  const pilingGeo = new THREE.CylinderGeometry(0.24, 0.28, 3.6, 8);
  for (let px = WATER_X - 4; px <= WATER_X + 58; px += 8) {
    for (const pz of [62.2, 67.8]) {
      const pile = new THREE.Mesh(pilingGeo, pierMat);
      pile.position.set(px, 0.4, pz);
      scene.add(pile);
    }
  }

  const yachtCoords: [number, number, number][] = [
    [WATER_X + 74, -40, 0.25],
    [WATER_X + 96, 42, -0.35],
    [WATER_X + 68, 128, 0.15],
    [WATER_X + 115, -155, -0.2]
  ];
  yachtCoords.forEach(([yx, yz, yyaw], idx) => {
    const yGroup = createLuxuryYacht(yx, yz, yyaw);
    scene.add(yGroup);
    yachts.push({ group: yGroup, baseY: 0.15, phase: idx * 1.4 });
  });

  const missionRing = new THREE.Group();
  const ringMesh = new THREE.Mesh(
    new THREE.TorusGeometry(5.6, 0.32, 12, 40),
    new THREE.MeshBasicMaterial({ color: 0xffb800 })
  );
  ringMesh.rotation.x = Math.PI / 2;
  const beamMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(4.8, 5.4, 24, 24, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xffb800, transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false })
  );
  beamMesh.position.y = 12;
  missionRing.add(ringMesh, beamMesh);
  missionRing.position.set(-168, 0.8, -168);
  scene.add(missionRing);

  let pmremGen: THREE.PMREMGenerator | null = null;
  let envRT: THREE.WebGLRenderTarget | null = null;

  const applyTimePreset = (
    preset: TimePreset,
    renderer: THREE.WebGLRenderer,
    sc: THREE.Scene,
    sunLight: THREE.DirectionalLight,
    hemiLight: THREE.HemisphereLight
  ) => {
    const uniforms = sky.material.uniforms;
    uniforms['turbidity'].value = preset.turbidity;
    uniforms['rayleigh'].value = preset.rayleigh;
    uniforms['mieCoefficient'].value = preset.mieCoefficient;
    uniforms['mieDirectionalG'].value = preset.mieDirectionalG;

    const phi = THREE.MathUtils.degToRad(90 - preset.elevation);
    const theta = THREE.MathUtils.degToRad(preset.azimuth);
    const sunDir = new THREE.Vector3().setFromSphericalCoords(1, phi, theta);
    uniforms['sunPosition'].value.copy(sunDir);

    oceanUniforms.uSunDir.value.copy(sunDir).normalize();
    oceanUniforms.uShallow.value.setHex(preset.waterShallow);
    oceanUniforms.uDeep.value.setHex(preset.waterDeep);
    oceanUniforms.uSunColor.value.setHex(preset.sunColor);

    sc.fog = new THREE.FogExp2(preset.fogColor, preset.fogDensity);
    sunLight.color.setHex(preset.sunColor);
    sunLight.intensity = preset.sunIntensity;
    sunLight.position.copy(sunDir).multiplyScalar(220);
    sunLight.position.y = Math.max(28, sunLight.position.y);

    hemiLight.color.setHex(preset.hemiSky);
    hemiLight.groundColor.setHex(preset.hemiGround);
    hemiLight.intensity = preset.hemiIntensity;
    renderer.toneMappingExposure = preset.exposure;

    const neonBoost = preset.isNight ? 2.8 : preset.elevation < 12 ? 1.55 : 0.48;
    neonSigns.forEach(m => {
      m.emissiveIntensity = neonBoost;
    });
    const towerGlow = preset.isNight ? 0.62 : preset.elevation < 12 ? 0.18 : 0.03;
    towerMats.forEach(m => {
      m.emissiveIntensity = towerGlow;
    });
    const showLamps = preset.isNight || preset.elevation < 12;
    lampGlows.forEach(b => {
      b.visible = showLamps;
    });
    lampPools.forEach(pl => {
      pl.visible = showLamps;
    });
    poolMat.opacity = preset.isNight ? 0.24 : 0.1;

    if (!pmremGen) pmremGen = new THREE.PMREMGenerator(renderer);
    if (envRT) envRT.dispose();
    const skyScene = new THREE.Scene();
    const envSky = new Sky();
    envSky.scale.setScalar(100);
    Object.keys(uniforms).forEach(k => {
      envSky.material.uniforms[k].value = uniforms[k].value;
    });
    skyScene.add(envSky);
    envRT = pmremGen.fromScene(skyScene, 0.04);
    sc.environment = envRT.texture;
  };

  const updateWorld = (time: number) => {
    oceanUniforms.uTime.value = time;
    for (let i = 0; i < palmCrowns.length; i++) {
      const c = palmCrowns[i];
      c.rotation.z = Math.sin(time * 1.35 + i * 0.7) * 0.045;
      c.rotation.x = Math.cos(time * 1.05 + i * 0.9) * 0.032;
    }
    for (const y of yachts) {
      y.group.position.y = y.baseY + Math.sin(time * 1.5 + y.phase) * 0.22;
      y.group.rotation.z = Math.sin(time * 1.2 + y.phase) * 0.035;
      y.group.rotation.x = Math.cos(time * 0.95 + y.phase) * 0.022;
    }
    for (const sg of seagulls) {
      const a = time * sg.speed + sg.phase;
      sg.group.position.set(
        sg.centerX + Math.cos(a) * sg.radius,
        sg.altitude + Math.sin(time * 1.4 + sg.phase) * 1.4,
        sg.centerZ + Math.sin(a) * sg.radius
      );
      sg.group.rotation.y = -a;
      const flap = Math.sin(time * 6.5 + sg.phase * 2) * 0.42;
      sg.leftWing.rotation.z = flap;
      sg.rightWing.rotation.z = -flap;
    }
    const greenPhase = Math.floor(time / 6) % 2 === 0;
    for (let i = 0; i < signalRedMats.length; i++) {
      const isGreen = (i % 2 === 0) ? greenPhase : !greenPhase;
      signalRedMats[i].color.setHex(isGreen ? 0x3a0c14 : 0xff2244);
      signalGreenMats[i].color.setHex(isGreen ? 0x22c55e : 0x0b2e1b);
    }
    const blink = Math.sin(time * 3.8) > 0.2;
    beaconLights.forEach(m => m.color.setHex(blink ? 0xff1e44 : 0x3a0a14));
    missionRing.children[0].rotation.z = time * 1.8;
  };

  return {
    buildings,
    sky,
    oceanUniforms,
    palmCrowns,
    yachts,
    lampGlows,
    neonSigns,
    beaconLights,
    missionRing,
    applyTimePreset,
    updateWorld
  };
}
