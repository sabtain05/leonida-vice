import * as THREE from 'three';
import { EngineProfile } from './audio';
import { MaterialLibrary } from './textures';

export type CarStyle = 'hypercar' | 'supercar' | 'track' | 'convertible' | 'muscle' | 'classic' | 'police';

export interface CarSpec {
  id: string;
  name: string;
  category: string;
  style: CarStyle;
  color: number;
  accentColor: number;
  caliperColor: number;
  maxSpeed: number;
  accel: number;
  profile: EngineProfile;
  hasWing?: boolean;
  hasStripes?: boolean;
  hasStrakes?: boolean;
  hasCLine?: boolean;
  hasPushBar?: boolean;
  isPolice?: boolean;
}

export const HYPERCAR_SPECS: CarSpec[] = [
  {
    id: 'thrax',
    name: 'Truffade Thrax',
    category: 'HYPERCAR • W16',
    style: 'hypercar',
    color: 0x0b4fd6,
    accentColor: 0x0e1422,
    caliperColor: 0x38bdf8,
    maxSpeed: 108,
    accel: 64,
    profile: 'v10',
    hasWing: true,
    hasCLine: true
  },
  {
    id: 'zentorno',
    name: 'Pegassi Zentorno',
    category: 'HYPERCAR • V12',
    style: 'track',
    color: 0x1e222b,
    accentColor: 0xff5a00,
    caliperColor: 0xff5a00,
    maxSpeed: 106,
    accel: 63,
    profile: 'v10',
    hasWing: true
  },
  {
    id: 'omaggio',
    name: 'Grotti Turismo Omaggio',
    category: 'SUPERCAR • V8 TT',
    style: 'supercar',
    color: 0xdc1428,
    accentColor: 0x111318,
    caliperColor: 0xfacc15,
    maxSpeed: 101,
    accel: 60,
    profile: 'v10'
  },
  {
    id: 'entitymt',
    name: 'Overflod Entity MT',
    category: 'MEGACAR • V8 TT',
    style: 'hypercar',
    color: 0xdbe3ee,
    accentColor: 0xd97706,
    caliperColor: 0xf59e0b,
    maxSpeed: 112,
    accel: 66,
    profile: 'v10',
    hasWing: true
  },
  {
    id: 'emerus',
    name: 'Progen Emerus',
    category: 'HYPERCAR • TRACK',
    style: 'track',
    color: 0xf97316,
    accentColor: 0x12151c,
    caliperColor: 0x22d3ee,
    maxSpeed: 105,
    accel: 62,
    profile: 'v10',
    hasWing: true
  },
  {
    id: 'comets2',
    name: 'Pfister Comet S2 Cabrio',
    category: 'SPORTS • FLAT-6',
    style: 'convertible',
    color: 0x2dd4bf,
    accentColor: 0xe7d3b8,
    caliperColor: 0xef4444,
    maxSpeed: 94,
    accel: 56,
    profile: 'v8'
  },
  {
    id: 'coquette',
    name: 'Invetero Coquette D10',
    category: 'SUPERCAR • V8',
    style: 'supercar',
    color: 0xfacc15,
    accentColor: 0x111827,
    caliperColor: 0xef4444,
    maxSpeed: 99,
    accel: 58,
    profile: 'v8',
    hasWing: true
  },
  {
    id: 'hellfire',
    name: 'Bravado Gauntlet Hellfire',
    category: 'MUSCLE • SUPERCHARGED',
    style: 'muscle',
    color: 0x7c3aed,
    accentColor: 0xf8fafc,
    caliperColor: 0xf43f5e,
    maxSpeed: 96,
    accel: 61,
    profile: 'v8',
    hasStripes: true
  },
  {
    id: 'cheetah',
    name: 'Declasse Cheetah Classic',
    category: 'CLASSIC • FLAT-12',
    style: 'classic',
    color: 0xf4f6f9,
    accentColor: 0xff3b9a,
    caliperColor: 0xff3b9a,
    maxSpeed: 95,
    accel: 55,
    profile: 'v10',
    hasStrakes: true
  },
  {
    id: 'vcpd',
    name: 'VCPD Vice Interceptor',
    category: 'PURSUIT • INTERCEPTOR',
    style: 'police',
    color: 0x0f172a,
    accentColor: 0xf8fafc,
    caliperColor: 0x38bdf8,
    maxSpeed: 105,
    accel: 63,
    profile: 'v10',
    hasWing: true,
    hasPushBar: true,
    isPolice: true
  }
];

export interface CarRig {
  spec: CarSpec;
  mesh: THREE.Group;
  bodyGroup: THREE.Group;
  hoodPivot: THREE.Group;
  paintMat: THREE.MeshPhysicalMaterial;
  wheelSpins: THREE.Object3D[];
  frontSteerPivots: THREE.Object3D[];
  brakeMat: THREE.MeshStandardMaterial;
  underglowMesh: THREE.Mesh;
  headlightCone: THREE.Group;
  lightBar?: [THREE.MeshStandardMaterial, THREE.MeshStandardMaterial];
  x: number;
  y: number;
  z: number;
  angle: number;
  speed: number;
  steerAngle: number;
  hp: number;
  maxHp: number;
  wrecked: boolean;
  smokeTimer: number;
  driver: 'player' | 'npc' | 'cop' | null;
  aiTimer: number;
  laneDir: number;
}

let cachedPlateTexture: THREE.CanvasTexture | null = null;

function getLicensePlateTexture(): THREE.CanvasTexture {
  if (cachedPlateTexture) return cachedPlateTexture;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 64;
  const g = c.getContext('2d')!;
  g.fillStyle = '#f8fafc';
  g.fillRect(0, 0, 128, 64);
  g.fillStyle = '#0ea5e9';
  g.fillRect(0, 0, 128, 14);
  g.fillStyle = '#f97316';
  g.fillRect(0, 52, 128, 12);
  g.fillStyle = '#0f172a';
  g.font = 'bold 26px system-ui, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('VICE 6', 64, 34);
  cachedPlateTexture = new THREE.CanvasTexture(c);
  cachedPlateTexture.colorSpace = THREE.SRGBColorSpace;
  return cachedPlateTexture;
}

function buildLowerBodyShape(style: CarStyle): THREE.Shape {
  const s = new THREE.Shape();
  if (style === 'muscle') {
    s.moveTo(-2.62, 0.34);
    s.lineTo(2.58, 0.34);
    s.lineTo(2.68, 0.72);
    s.lineTo(2.48, 0.98);
    s.lineTo(1.05, 1.02);
    s.lineTo(-2.22, 1.02);
    s.lineTo(-2.66, 0.92);
    s.lineTo(-2.68, 0.44);
    s.closePath();
    return s;
  }
  if (style === 'classic') {
    s.moveTo(-2.58, 0.3);
    s.lineTo(2.54, 0.3);
    s.lineTo(2.72, 0.56);
    s.lineTo(1.25, 0.92);
    s.lineTo(-2.45, 0.95);
    s.lineTo(-2.64, 0.72);
    s.closePath();
    return s;
  }

  const noseLow = style === 'hypercar' || style === 'track' ? 0.5 : 0.6;
  const deckY = style === 'convertible' ? 0.92 : 0.95;

  s.moveTo(-2.6, 0.3);
  s.lineTo(2.5, 0.3);
  s.quadraticCurveTo(2.78, 0.37, 2.66, noseLow);
  s.quadraticCurveTo(2.12, 0.84, 1.16, deckY);
  s.lineTo(-1.88, deckY + 0.05);
  s.quadraticCurveTo(-2.52, deckY + 0.03, -2.64, 0.82);
  s.lineTo(-2.64, 0.42);
  s.closePath();
  return s;
}

function buildCanopyProfileShape(style: CarStyle): THREE.Shape {
  const s = new THREE.Shape();
  if (style === 'muscle') {
    s.moveTo(-1.72, 0.96);
    s.lineTo(0.82, 0.96);
    s.lineTo(0.28, 1.46);
    s.lineTo(-0.88, 1.46);
    s.lineTo(-1.72, 0.96);
    s.closePath();
    return s;
  }
  const roofY = style === 'hypercar' ? 1.32 : style === 'track' ? 1.35 : style === 'classic' ? 1.28 : 1.4;
  s.moveTo(-1.86, 0.89);
  s.lineTo(1.24, 0.89);
  s.quadraticCurveTo(0.54, roofY + 0.03, -0.3, roofY);
  s.quadraticCurveTo(-1.22, roofY - 0.1, -1.86, 0.89);
  s.closePath();
  return s;
}

function buildWheelAssembly(caliperColor: number): { pivot: THREE.Group; spin: THREE.Group } {
  const pivot = new THREE.Group();
  const spin = new THREE.Group();

  const tireMat = new THREE.MeshStandardMaterial({ color: 0x12151b, roughness: 0.86, metalness: 0.06 });
  const rimMat = new THREE.MeshPhysicalMaterial({ color: 0xe2e8f0, metalness: 0.94, roughness: 0.14, clearcoat: 0.6 });
  const discMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.88, roughness: 0.25 });
  const caliperMat = new THREE.MeshStandardMaterial({ color: caliperColor, metalness: 0.5, roughness: 0.28 });

  const tireGeo = new THREE.CylinderGeometry(0.43, 0.43, 0.38, 22);
  tireGeo.rotateZ(Math.PI / 2);
  spin.add(new THREE.Mesh(tireGeo, tireMat));

  const sidewallGeo = new THREE.TorusGeometry(0.32, 0.11, 8, 22);
  sidewallGeo.rotateY(Math.PI / 2);
  const swOuter = new THREE.Mesh(sidewallGeo, tireMat);
  swOuter.position.x = 0.09;
  spin.add(swOuter);

  const rimLipGeo = new THREE.TorusGeometry(0.295, 0.032, 8, 22);
  rimLipGeo.rotateY(Math.PI / 2);
  const rimLip = new THREE.Mesh(rimLipGeo, rimMat);
  rimLip.position.x = 0.17;
  spin.add(rimLip);

  const hubGeo = new THREE.CylinderGeometry(0.085, 0.085, 0.39, 10);
  hubGeo.rotateZ(Math.PI / 2);
  spin.add(new THREE.Mesh(hubGeo, rimMat));

  const spokeGeo = new THREE.BoxGeometry(0.05, 0.54, 0.052);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const spoke = new THREE.Mesh(spokeGeo, rimMat);
    spoke.position.x = 0.155;
    spoke.rotation.x = a;
    spin.add(spoke);
  }

  const discGeo = new THREE.CylinderGeometry(0.26, 0.26, 0.06, 16);
  discGeo.rotateZ(Math.PI / 2);
  const disc = new THREE.Mesh(discGeo, discMat);
  disc.position.x = 0.04;
  pivot.add(disc);

  const caliper = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.22, 0.13), caliperMat);
  caliper.position.set(0.08, 0.06, 0.18);
  pivot.add(caliper);

  pivot.add(spin);
  return { pivot, spin };
}

export function buildSculptedCar(
  scene: THREE.Scene,
  spec: CarSpec,
  mats: MaterialLibrary
): {
  mesh: THREE.Group;
  bodyGroup: THREE.Group;
  hoodPivot: THREE.Group;
  paintMat: THREE.MeshPhysicalMaterial;
  wheelSpins: THREE.Object3D[];
  frontSteerPivots: THREE.Object3D[];
  brakeMat: THREE.MeshStandardMaterial;
  underglowMesh: THREE.Mesh;
  headlightCone: THREE.Group;
  lightBar?: [THREE.MeshStandardMaterial, THREE.MeshStandardMaterial];
} {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const paintMat = new THREE.MeshPhysicalMaterial({
    color: spec.color,
    metalness: spec.style === 'police' ? 0.5 : 0.8,
    roughness: 0.19,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    envMapIntensity: 1.3
  });
  const carbonMat = new THREE.MeshStandardMaterial({
    map: mats.carbonMap,
    color: 0x1e222a,
    roughness: 0.34,
    metalness: 0.58
  });
  const wellMat = new THREE.MeshStandardMaterial({ color: 0x090b10, roughness: 0.92 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x091322,
    metalness: 0.86,
    roughness: 0.05,
    clearcoat: 1.0,
    envMapIntensity: 1.75
  });
  const accentMat = new THREE.MeshPhysicalMaterial({
    color: spec.accentColor,
    metalness: 0.65,
    roughness: 0.22,
    clearcoat: 0.88
  });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.95, roughness: 0.12 });
  const drlMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    emissive: new THREE.Color(0xeef6ff),
    emissiveIntensity: 2.2,
    roughness: 0.1
  });
  const brakeMat = new THREE.MeshStandardMaterial({
    color: 0xff1e38,
    emissive: new THREE.Color(0xff1428),
    emissiveIntensity: 1.85,
    roughness: 0.14
  });

  const lowerShape = buildLowerBodyShape(spec.style);
  const bodyGeo = new THREE.ExtrudeGeometry(lowerShape, {
    depth: 1.96,
    bevelEnabled: true,
    bevelSegments: 3,
    steps: 1,
    bevelSize: 0.12,
    bevelThickness: 0.12
  });
  bodyGeo.translate(0, 0, -0.98);
  bodyGeo.rotateY(-Math.PI / 2);

  const mainBody = new THREE.Mesh(bodyGeo, paintMat);
  mainBody.castShadow = true;
  mainBody.receiveShadow = true;
  bodyGroup.add(mainBody);

  const hoodPivot = new THREE.Group();
  hoodPivot.position.set(0, 0.92, 0.98);
  const hoodPanel = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.08, 1.38), paintMat);
  hoodPanel.position.set(0, -0.05, 0.68);
  hoodPanel.rotation.x = spec.style === 'muscle' ? 0.06 : 0.16;
  hoodPivot.add(hoodPanel);
  if (spec.style === 'muscle') {
    const scoop = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.16, 0.85), carbonMat);
    scoop.position.set(0, 0.05, 0.62);
    hoodPivot.add(scoop);
  } else {
    const hoodVent = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.05, 0.36), carbonMat);
    hoodVent.position.set(0, -0.04, 0.86);
    hoodVent.rotation.x = 0.16;
    hoodPivot.add(hoodVent);
  }
  bodyGroup.add(hoodPivot);

  if (spec.hasStripes) {
    for (const sx of [-0.24, 0.24]) {
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.03, 4.9), accentMat);
      stripe.position.set(sx, 1.04, 0);
      bodyGroup.add(stripe);
    }
  }

  const fenderGeo = new THREE.CapsuleGeometry(0.36, 0.74, 6, 10);
  fenderGeo.rotateX(Math.PI / 2);
  const wellGeo = new THREE.CylinderGeometry(0.49, 0.49, 0.42, 16);
  wellGeo.rotateZ(Math.PI / 2);

  for (const fx of [-0.95, 0.95]) {
    const frontFender = new THREE.Mesh(fenderGeo, paintMat);
    frontFender.position.set(fx, 0.65, 1.5);
    frontFender.scale.set(0.64, 0.84, 1.28);
    const rearFender = new THREE.Mesh(fenderGeo, paintMat);
    rearFender.position.set(fx, 0.74, -1.44);
    rearFender.scale.set(0.78, 0.95, 1.46);
    bodyGroup.add(frontFender, rearFender);

    const fWell = new THREE.Mesh(wellGeo, wellMat);
    fWell.position.set(fx * 1.04, 0.45, 1.52);
    const rWell = new THREE.Mesh(wellGeo, wellMat);
    rWell.position.set(fx * 1.06, 0.45, -1.46);
    bodyGroup.add(fWell, rWell);

    const intake = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.34, 1.2), carbonMat);
    intake.position.set(fx * 1.11, 0.64, -0.26);
    bodyGroup.add(intake);

    if (spec.hasCLine) {
      const cBlade = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.045, 6, 14, Math.PI * 1.15), accentMat);
      cBlade.rotation.y = fx > 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
      cBlade.position.set(fx * 1.16, 0.76, -0.28);
      bodyGroup.add(cBlade);
    }

    if (spec.hasStrakes) {
      for (let st = 0; st < 3; st++) {
        const strake = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.04, 1.26), accentMat);
        strake.position.set(fx * 1.13, 0.54 + st * 0.11, -0.28);
        bodyGroup.add(strake);
      }
    }

    const mirrorArm = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.045, 0.06), carbonMat);
    mirrorArm.position.set(fx * 1.06, 0.99, 0.66);
    const mirrorCap = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.1, 0.16), paintMat);
    mirrorCap.position.set(fx * 1.19, 1.03, 0.63);
    bodyGroup.add(mirrorArm, mirrorCap);
  }

  if (spec.style === 'convertible') {
    const ws = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.56, 0.08), glassMat);
    ws.position.set(0, 1.15, 0.78);
    ws.rotation.x = -0.62;
    bodyGroup.add(ws);

    const tub = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.25, 1.8), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.75 }));
    tub.position.set(0, 0.84, -0.28);
    bodyGroup.add(tub);

    const leatherMat = new THREE.MeshStandardMaterial({ color: spec.accentColor, roughness: 0.62 });
    for (const sx of [-0.42, 0.42]) {
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.68, 0.48), leatherMat);
      seat.position.set(sx, 1.06, -0.45);
      seat.rotation.x = -0.18;
      const rollHoop = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.03, 6, 12, Math.PI), chromeMat);
      rollHoop.position.set(sx, 1.32, -0.78);
      bodyGroup.add(seat, rollHoop);
    }
    const steeringWheel = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.024, 6, 14), carbonMat);
    steeringWheel.position.set(-0.42, 1.08, 0.24);
    steeringWheel.rotation.x = -0.4;
    const dash = new THREE.Mesh(new THREE.BoxGeometry(1.64, 0.22, 0.44), carbonMat);
    dash.position.set(0, 0.98, 0.52);
    bodyGroup.add(dash, steeringWheel);
  } else {
    const canopyShape = buildCanopyProfileShape(spec.style);
    const canopyGeo = new THREE.ExtrudeGeometry(canopyShape, {
      depth: 1.46,
      bevelEnabled: true,
      bevelSegments: 3,
      steps: 1,
      bevelSize: 0.09,
      bevelThickness: 0.09
    });
    canopyGeo.translate(0, 0, -0.73);
    canopyGeo.rotateY(-Math.PI / 2);
    const canopy = new THREE.Mesh(canopyGeo, glassMat);
    bodyGroup.add(canopy);

    const roofY = spec.style === 'hypercar' ? 1.38 : spec.style === 'muscle' ? 1.52 : 1.42;
    const roofSpine = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.06, 1.12), paintMat);
    roofSpine.position.set(0, roofY, -0.22);
    bodyGroup.add(roofSpine);

    const engineMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, metalness: 0.72, roughness: 0.24 });
    for (const ex of [-0.26, 0.26]) {
      const plenum = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.1, 0.92), engineMat);
      plenum.position.set(ex, 1.06, -1.52);
      bodyGroup.add(plenum);
    }
    const louverMat = new THREE.MeshStandardMaterial({ color: 0x11151d, roughness: 0.4, metalness: 0.6 });
    for (let lv = 0; lv < 3; lv++) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.03, 0.08), louverMat);
      slat.position.set(0, 1.12, -1.24 - lv * 0.28);
      bodyGroup.add(slat);
    }
  }

  const splitter = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.08, 0.74), carbonMat);
  splitter.position.set(0, 0.28, 2.5);
  bodyGroup.add(splitter);

  const skirtGeo = new THREE.BoxGeometry(0.18, 0.1, 2.86);
  for (const sx of [-1.07, 1.07]) {
    const skirt = new THREE.Mesh(skirtGeo, carbonMat);
    skirt.position.set(sx, 0.28, 0);
    bodyGroup.add(skirt);
  }

  const diffuser = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.28, 0.56), carbonMat);
  diffuser.position.set(0, 0.36, -2.54);
  bodyGroup.add(diffuser);

  const exhaustGeo = new THREE.CylinderGeometry(0.075, 0.075, 0.24, 10);
  exhaustGeo.rotateX(Math.PI / 2);
  for (const ex of [-0.54, -0.35, 0.35, 0.54]) {
    const pipe = new THREE.Mesh(exhaustGeo, chromeMat);
    pipe.position.set(ex, 0.36, -2.76);
    bodyGroup.add(pipe);
  }

  const plate = new THREE.Mesh(
    new THREE.PlaneGeometry(0.56, 0.26),
    new THREE.MeshBasicMaterial({ map: getLicensePlateTexture() })
  );
  plate.rotation.y = Math.PI;
  plate.position.set(0, 0.58, -2.77);
  bodyGroup.add(plate);

  const grille = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.24, 0.14), carbonMat);
  grille.position.set(0, 0.44, 2.68);
  bodyGroup.add(grille);

  for (const hx of [-0.74, 0.74]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.11, 0.18), drlMat);
    hl.position.set(hx, 0.65, 2.57);
    hl.rotation.y = hx > 0 ? -0.22 : 0.22;
    bodyGroup.add(hl);
  }

  if (spec.style === 'supercar' || spec.style === 'classic') {
    for (const tx of [-0.72, -0.46, 0.46, 0.72]) {
      const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.1, 12), brakeMat);
      pod.rotation.x = Math.PI / 2;
      pod.position.set(tx, 0.84, -2.72);
      bodyGroup.add(pod);
    }
  } else {
    const tailBlade = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.11, 0.12), brakeMat);
    tailBlade.position.set(0, 0.84, -2.71);
    bodyGroup.add(tailBlade);
  }

  if (spec.hasWing) {
    const pylonGeo = new THREE.BoxGeometry(0.08, 0.44, 0.24);
    for (const px of [-0.6, 0.6]) {
      const pylon = new THREE.Mesh(pylonGeo, carbonMat);
      pylon.position.set(px, 1.13, -2.37);
      pylon.rotation.x = 0.22;
      bodyGroup.add(pylon);
    }
    const wingBlade = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.08, 0.46), carbonMat);
    wingBlade.position.set(0, 1.34, -2.46);
    wingBlade.rotation.x = 0.12;
    bodyGroup.add(wingBlade);

    for (const ex of [-1.15, 1.15]) {
      const endplate = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.28, 0.52), accentMat);
      endplate.position.set(ex, 1.32, -2.46);
      bodyGroup.add(endplate);
    }
  }

  if (spec.hasPushBar) {
    const barMat = new THREE.MeshStandardMaterial({ color: 0x1e2430, metalness: 0.8, roughness: 0.3 });
    for (const bx of [-0.46, 0.46]) {
      const upright = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.56, 0.12), barMat);
      upright.position.set(bx, 0.58, 2.82);
      bodyGroup.add(upright);
    }
    const crossTop = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.08, 0.1), barMat);
    crossTop.position.set(0, 0.76, 2.84);
    const crossMid = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.08, 0.1), barMat);
    crossMid.position.set(0, 0.5, 2.84);
    bodyGroup.add(crossTop, crossMid);
  }

  let lightBar: [THREE.MeshStandardMaterial, THREE.MeshStandardMaterial] | undefined;
  if (spec.isPolice) {
    const doorPanel = new THREE.Mesh(new THREE.BoxGeometry(2.24, 0.52, 1.85), accentMat);
    doorPanel.position.set(0, 0.64, 0.05);
    bodyGroup.add(doorPanel);

    const redMat = new THREE.MeshStandardMaterial({ color: 0xff1e56, emissive: new THREE.Color(0xff1e56), emissiveIntensity: 3.0 });
    const blueMat = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, emissive: new THREE.Color(0x0ea5e9), emissiveIntensity: 3.0 });
    const barBase = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.08, 0.24), carbonMat);
    barBase.position.set(0, 1.44, -0.15);
    const rLed = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.11, 0.22), redMat);
    rLed.position.set(-0.32, 1.5, -0.15);
    const bLed = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.11, 0.22), blueMat);
    bLed.position.set(0.32, 1.5, -0.15);
    bodyGroup.add(barBase, rLed, bLed);
    lightBar = [redMat, blueMat];
  }

  const shadowMat = new THREE.MeshBasicMaterial({
    map: mats.softShadowMap,
    transparent: true,
    opacity: 0.78,
    depthWrite: false
  });
  const contactShadow = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 6.4), shadowMat);
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.035;
  root.add(contactShadow);

  const underglowMat = new THREE.MeshBasicMaterial({
    color: spec.caliperColor,
    alphaMap: mats.softShadowMap,
    transparent: true,
    opacity: 0.45,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const underglowMesh = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 6.8), underglowMat);
  underglowMesh.rotation.x = -Math.PI / 2;
  underglowMesh.position.y = 0.055;
  root.add(underglowMesh);

  const headlightCone = new THREE.Group();
  const coneMat = new THREE.MeshBasicMaterial({
    color: 0xfff6dc,
    transparent: true,
    opacity: 0.14,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const beamGeo = new THREE.PlaneGeometry(2.6, 13.5);
  for (const hx of [-0.72, 0.72]) {
    const beam = new THREE.Mesh(beamGeo, coneMat);
    beam.rotation.x = -Math.PI / 2;
    beam.position.set(hx, 0.06, 9.4);
    headlightCone.add(beam);
  }
  root.add(headlightCone);

  const wheelSpins: THREE.Object3D[] = [];
  const frontSteerPivots: THREE.Object3D[] = [];
  const wheelPositions: [number, number, boolean][] = [
    [-1.08, 1.52, true],
    [1.08, 1.52, true],
    [-1.12, -1.46, false],
    [1.12, -1.46, false]
  ];

  for (const [wx, wz, isFront] of wheelPositions) {
    const w = buildWheelAssembly(spec.caliperColor);
    w.pivot.position.set(wx, 0.43, wz);
    if (wx < 0) w.spin.rotation.y = Math.PI;
    root.add(w.pivot);
    wheelSpins.push(w.spin);
    if (isFront) frontSteerPivots.push(w.pivot);
  }

  scene.add(root);
  return {
    mesh: root,
    bodyGroup,
    hoodPivot,
    paintMat,
    wheelSpins,
    frontSteerPivots,
    brakeMat,
    underglowMesh,
    headlightCone,
    lightBar
  };
}
