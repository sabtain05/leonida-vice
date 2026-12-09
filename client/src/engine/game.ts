import * as THREE from 'three';
import { EngineProfile, RealisticSoundEngine } from './audio';
import { HudSnapshot } from './types';

const WORLD_SIZE = 720;
const BLOCK = 80;
const ROAD = 22;
const BEACH_X = 280;
const WATER_X = 330;

const WEAPONS = [
  { name: 'Street Fist', ammo: Infinity, maxAmmo: Infinity, rate: 0.35, dmg: 26, range: 4, pellets: 1, spread: 0.05, speed: 60 },
  { name: '9mm Pistol', ammo: 60, maxAmmo: 120, rate: 0.24, dmg: 34, range: 110, pellets: 1, spread: 0.025, speed: 180 },
  { name: 'Vice SMG', ammo: 150, maxAmmo: 300, rate: 0.085, dmg: 19, range: 95, pellets: 1, spread: 0.08, speed: 195 },
  { name: 'Pump Shotgun', ammo: 32, maxAmmo: 64, rate: 0.68, dmg: 24, range: 70, pellets: 6, spread: 0.18, speed: 165 }
];

interface CarSpec {
  type: string;
  name: string;
  color: number;
  maxSpeed: number;
  accel: number;
  profile: EngineProfile;
  isSuv?: boolean;
  isConvertible?: boolean;
  isPickup?: boolean;
  isTruck?: boolean;
  isPolice?: boolean;
  hasWing?: boolean;
}

const CAR_SPECS: CarSpec[] = [
  { type: 'toros', name: 'Pegassi Toros', color: 0xd9480f, maxSpeed: 64, accel: 36, profile: 'suv', isSuv: true },
  { type: 'coquette', name: 'Invetero Coquette D10', color: 0xcbd5e1, maxSpeed: 76, accel: 44, profile: 'v10' },
  { type: 'zorrusso', name: 'Granforma Zorrusso', color: 0xfacc15, maxSpeed: 78, accel: 46, profile: 'v10', hasWing: true },
  { type: 'gauntlet', name: 'Bravado Gauntlet Drop', color: 0xf1f5f9, maxSpeed: 68, accel: 38, profile: 'v8', isConvertible: true },
  { type: 'picador', name: 'Cheval Picador', color: 0x2b5b84, maxSpeed: 56, accel: 30, profile: 'v8', isPickup: true },
  { type: 'vcpd', name: 'VCPD Vice Beach #911', color: 0x111827, maxSpeed: 74, accel: 45, profile: 'v10', isPolice: true, hasWing: true },
  { type: 'mule', name: 'National Mail / Mixer', color: 0xe2e8f0, maxSpeed: 44, accel: 20, profile: 'diesel', isTruck: true }
];

const TIME_MODES = [
  { label: 'Sunset', clock: '18:45', sky: 0xff8c66, fog: 0xff9e7a, sun: 0xffb380, sunInt: 1.5, ambInt: 0.65, night: false },
  { label: 'Neon Night', clock: '23:15', sky: 0x090d1e, fog: 0x0d1329, sun: 0x6366f1, sunInt: 0.45, ambInt: 0.4, night: true },
  { label: 'Tropical Day', clock: '13:30', sky: 0x6ec6ff, fog: 0xa5d8ff, sun: 0xfff8e7, sunInt: 1.85, ambInt: 0.85, night: false }
];

interface BuildingBox { x: number; z: number; w: number; d: number; h: number; }
interface CarEnt { spec: CarSpec; mesh: THREE.Group; wheels: THREE.Object3D[]; lightBar?: THREE.Mesh[]; x: number; z: number; angle: number; speed: number; hp: number; driver: 'player' | 'npc' | 'cop' | null; aiTimer: number; }
interface PedEnt { mesh: THREE.Group; lLeg: THREE.Mesh; rLeg: THREE.Mesh; lArm: THREE.Mesh; rArm: THREE.Mesh; x: number; z: number; angle: number; speed: number; hp: number; isCop: boolean; stride: number; timer: number; }
interface BulletEnt { mesh: THREE.Mesh; x: number; y: number; z: number; vx: number; vy: number; vz: number; life: number; dmg: number; fromPlayer: boolean; }

export class LeonidaEngine {
  private containerCanvas: HTMLCanvasElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private sunLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private minimap: HTMLCanvasElement | null = null;
  private miniCtx: CanvasRenderingContext2D | null = null;
  private onHud: (hud: HudSnapshot) => void;
  public audio = new RealisticSoundEngine();

  private rafId = 0;
  private lastTime = 0;
  private worldTime = 0;
  private fpsSmooth = 60;
  private timeIdx = 0;
  private paused = true;
  private gameOver = false;
  private keys: Record<string, boolean> = {};
  private mouseDown = false;
  private buildings: BuildingBox[] = [];
  private cars: CarEnt[] = [];
  private peds: PedEnt[] = [];
  private bullets: BulletEnt[] = [];
  private oceanMesh!: THREE.Mesh;
  private missionRing!: THREE.Mesh;

  private playerMesh!: THREE.Group;
  private pLegs!: { l: THREE.Mesh; r: THREE.Mesh; la: THREE.Mesh; ra: THREE.Mesh };
  private camPos = new THREE.Vector3(240, 8, -20);
  private camLook = new THREE.Vector3(240, 2, 0);

  private player = {
    x: 240, z: 0, angle: 0, speed: 0, stride: 0,
    hp: 100, armor: 50, cash: 500, wanted: 0,
    weaponIdx: 1, weapons: WEAPONS.map(w => ({ ...w })), fireCd: 0,
    car: null as CarEnt | null
  };

  private mission = { title: 'Vice Beach Boost', desc: 'Hop in any supercar (E) and race to the golden beacon.', x: -160, z: -160, reward: 1500, timer: 90 };
  private missionsDone = 0;
  private banner = { title: '', sub: '', timer: 0 };
  private bulletGeo = new THREE.SphereGeometry(0.18, 6, 6);
  private bulletMat = new THREE.MeshBasicMaterial({ color: 0xffe066 });

  constructor(canvas: HTMLCanvasElement, onHud: (hud: HudSnapshot) => void) {
    this.containerCanvas = canvas;
    this.onHud = onHud;

    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.15));
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(TIME_MODES[0].sky);
    this.scene.fog = new THREE.FogExp2(TIME_MODES[0].fog, 0.0028);

    this.camera = new THREE.PerspectiveCamera(62, 16 / 9, 0.5, 520);
    this.hemiLight = new THREE.HemisphereLight(0xffe0c2, 0x262938, 0.75);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xffb380, 1.5);
    this.sunLight.position.set(140, 180, 90);
    this.scene.add(this.sunLight);

    this.buildWorld3D();
    this.buildPlayerMesh();
    this.resetRun();
    this.resize();
  }

  public attachMinimap(el: HTMLCanvasElement | null): void {
    this.minimap = el;
    this.miniCtx = el ? el.getContext('2d') : null;
  }

  private createAsphaltTex(): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 256;
    const g = c.getContext('2d')!;
    g.fillStyle = '#252830';
    g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 1800; i++) {
      g.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.16)';
      g.fillRect((i * 53) % 256, (i * 97) % 256, 2, 2);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(28, 28);
    return tex;
  }

  private createWindowTex(): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 128; c.height = 256;
    const g = c.getContext('2d')!;
    g.fillStyle = '#2c3545';
    g.fillRect(0, 0, 128, 256);
    for (let y = 10; y < 246; y += 22) {
      for (let x = 10; x < 118; x += 22) {
        g.fillStyle = (x * 7 + y * 13) % 5 === 0 ? '#ffe8a3' : '#7dd3fc';
        g.globalAlpha = (x + y) % 3 === 0 ? 0.85 : 0.32;
        g.fillRect(x, y, 14, 14);
      }
    }
    g.globalAlpha = 1;
    return new THREE.CanvasTexture(c);
  }

  private buildWorld3D(): void {
    const asphalt = new THREE.Mesh(
      new THREE.PlaneGeometry(WORLD_SIZE, WORLD_SIZE),
      new THREE.MeshLambertMaterial({ map: this.createAsphaltTex() })
    );
    asphalt.rotation.x = -Math.PI / 2;
    this.scene.add(asphalt);

    const beach = new THREE.Mesh(
      new THREE.PlaneGeometry(WATER_X - BEACH_X, WORLD_SIZE),
      new THREE.MeshLambertMaterial({ color: 0xe6c891 })
    );
    beach.rotation.x = -Math.PI / 2;
    beach.position.set((BEACH_X + WATER_X) * 0.5, 0.04, 0);
    this.scene.add(beach);

    this.oceanMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(420, WORLD_SIZE),
      new THREE.MeshPhongMaterial({ color: 0x0088b8, shininess: 85, specular: 0xffffff })
    );
    this.oceanMesh.rotation.x = -Math.PI / 2;
    this.oceanMesh.position.set(WATER_X + 210, 0.02, 0);
    this.scene.add(this.oceanMesh);

    const lineMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 });
    const whiteMat = new THREE.MeshBasicMaterial({ color: 0xe2e8f0 });
    const sidewalkMat = new THREE.MeshLambertMaterial({ color: 0x5c6370 });
    const winTex = this.createWindowTex();
    const bldMat = new THREE.MeshLambertMaterial({ map: winTex });
    const pastelColors = [0xe8d5c4, 0x3b485c, 0x2f3545, 0xd4a373];

    for (let x = -320; x < BEACH_X; x += BLOCK) {
      const roadLine = new THREE.Mesh(new THREE.PlaneGeometry(0.45, WORLD_SIZE), lineMat);
      roadLine.rotation.x = -Math.PI / 2;
      roadLine.position.set(x, 0.03, 0);
      this.scene.add(roadLine);
    }
    for (let z = -320; z <= 320; z += BLOCK) {
      const roadLine = new THREE.Mesh(new THREE.PlaneGeometry(BEACH_X + 360, 0.45), lineMat);
      roadLine.rotation.x = -Math.PI / 2;
      roadLine.position.set(-40, 0.03, z);
      this.scene.add(roadLine);
    }

    const trunkMat = new THREE.MeshLambertMaterial({ color: 0x6b4226 });
    const leafMat = new THREE.MeshLambertMaterial({ color: 0x1b7a38 });
    const trunkGeo = new THREE.CylinderGeometry(0.35, 0.55, 11, 6);
    const leafGeo = new THREE.ConeGeometry(4.2, 2.2, 6);

    for (let x = -280; x < BEACH_X - 40; x += BLOCK) {
      for (let z = -280; z < 280; z += BLOCK) {
        const bx = x + BLOCK * 0.5;
        const bz = z + BLOCK * 0.5;
        const bw = BLOCK - ROAD;
        const bd = BLOCK - ROAD;

        const pad = new THREE.Mesh(new THREE.BoxGeometry(bw, 0.35, bd), sidewalkMat);
        pad.position.set(bx, 0.17, bz);
        this.scene.add(pad);

        const h = 18 + Math.abs(Math.sin(bx * 0.13 + bz * 0.07)) * 46;
        const cw = bw - 10;
        const cd = bd - 10;
        const mat = (bx > 140) ? new THREE.MeshLambertMaterial({ color: pastelColors[Math.abs(bx + bz) % pastelColors.length] }) : bldMat;
        const bld = new THREE.Mesh(new THREE.BoxGeometry(cw, h, cd), mat);
        bld.position.set(bx, h * 0.5 + 0.3, bz);
        this.scene.add(bld);
        this.buildings.push({ x: bx, z: bz, w: cw, d: cd, h });

        const stripe = new THREE.Mesh(new THREE.BoxGeometry(cw + 0.4, 0.6, cd + 0.4), whiteMat);
        stripe.position.set(bx, h + 0.2, bz);
        this.scene.add(stripe);
      }
    }

    for (let z = -300; z <= 300; z += 26) {
      const palm = new THREE.Group();
      const trunk = new THREE.Mesh(trunkGeo, trunkMat);
      trunk.position.y = 5.5;
      palm.add(trunk);
      const crown = new THREE.Mesh(leafGeo, leafMat);
      crown.position.y = 11.2;
      palm.add(crown);
      palm.position.set(BEACH_X + 6, 0, z);
      this.scene.add(palm);
    }

    this.missionRing = new THREE.Mesh(
      new THREE.TorusGeometry(6, 0.45, 8, 28),
      new THREE.MeshBasicMaterial({ color: 0xffb800 })
    );
    this.missionRing.rotation.x = Math.PI / 2;
    this.missionRing.position.set(this.mission.x, 1.2, this.mission.z);
    this.scene.add(this.missionRing);
  }

  private buildCarMesh(spec: CarSpec): { mesh: THREE.Group; wheels: THREE.Object3D[]; lightBar?: THREE.Mesh[] } {
    const g = new THREE.Group();
    const bodyMat = new THREE.MeshPhongMaterial({ color: spec.color, shininess: 95, specular: 0xffffff });
    const glassMat = new THREE.MeshPhongMaterial({ color: 0x0f172a, shininess: 120, specular: 0x93c5fd });
    const darkMat = new THREE.MeshLambertMaterial({ color: 0x111827 });
    const wheelGeo = new THREE.CylinderGeometry(0.62, 0.62, 0.42, 12);
    wheelGeo.rotateZ(Math.PI / 2);
    const rimMat = new THREE.MeshPhongMaterial({ color: 0x94a3b8, shininess: 80 });

    const bw = spec.isTruck ? 3.2 : spec.isSuv ? 2.8 : 2.5;
    const bh = spec.isTruck ? 2.4 : spec.isSuv ? 1.25 : 0.85;
    const bl = spec.isTruck ? 8.2 : 5.4;

    const chassis = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bl), bodyMat);
    chassis.position.y = 0.65 + bh * 0.5;
    g.add(chassis);

    if (!spec.isConvertible && !spec.isPickup && !spec.isTruck) {
      const cabin = new THREE.Mesh(new THREE.BoxGeometry(bw * 0.84, spec.isSuv ? 0.95 : 0.68, bl * 0.52), glassMat);
      cabin.position.set(0, 0.65 + bh + (spec.isSuv ? 0.42 : 0.28), -0.2);
      g.add(cabin);
    } else if (spec.isConvertible) {
      const ws = new THREE.Mesh(new THREE.BoxGeometry(bw * 0.86, 0.55, 0.16), glassMat);
      ws.position.set(0, 0.65 + bh + 0.24, 0.9);
      ws.rotation.x = -0.5;
      g.add(ws);
      const seatMat = new THREE.MeshLambertMaterial({ color: 0x1e293b });
      const s1 = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.6, 0.6), seatMat);
      s1.position.set(-0.5, 1.35, -0.2);
      const s2 = s1.clone();
      s2.position.x = 0.5;
      g.add(s1, s2);
    } else if (spec.isPickup) {
      const cab = new THREE.Mesh(new THREE.BoxGeometry(bw * 0.86, 0.78, 1.9), glassMat);
      cab.position.set(0, 0.65 + bh + 0.34, 0.65);
      g.add(cab);
    } else if (spec.isTruck) {
      const cab = new THREE.Mesh(new THREE.BoxGeometry(bw * 0.9, 1.4, 2.2), bodyMat);
      cab.position.set(0, 1.9, 2.5);
      g.add(cab);
    }

    if (spec.hasWing) {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(bw * 0.92, 0.12, 0.48), darkMat);
      wing.position.set(0, 0.65 + bh + 0.35, -bl * 0.46);
      g.add(wing);
    }

    const hlMat = new THREE.MeshBasicMaterial({ color: 0xfef9c3 });
    const tlMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
    const hl1 = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.22, 0.1), hlMat);
    hl1.position.set(-bw * 0.34, 0.95, bl * 0.5 + 0.02);
    const hl2 = hl1.clone(); hl2.position.x = bw * 0.34;
    const tl1 = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.22, 0.1), tlMat);
    tl1.position.set(-bw * 0.34, 1.0, -bl * 0.5 - 0.02);
    const tl2 = tl1.clone(); tl2.position.x = bw * 0.34;
    g.add(hl1, hl2, tl1, tl2);

    let lightBar: THREE.Mesh[] | undefined;
    if (spec.isPolice) {
      const door = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.04, bh * 0.85, 2.1), new THREE.MeshLambertMaterial({ color: 0xf8fafc }));
      door.position.set(0, 0.65 + bh * 0.5, 0);
      g.add(door);
      const rLight = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.24, 0.35), new THREE.MeshBasicMaterial({ color: 0xff1e56 }));
      rLight.position.set(-0.4, 0.65 + bh + 0.72, -0.1);
      const bLight = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.24, 0.35), new THREE.MeshBasicMaterial({ color: 0x00b4d8 }));
      bLight.position.set(0.4, 0.65 + bh + 0.72, -0.1);
      g.add(rLight, bLight);
      const under = new THREE.Mesh(new THREE.PlaneGeometry(bw * 1.3, bl * 1.05), new THREE.MeshBasicMaterial({ color: 0xff1e42, transparent: true, opacity: 0.45 }));
      under.rotation.x = -Math.PI / 2;
      under.position.y = 0.06;
      g.add(under);
      lightBar = [rLight, bLight];
    }

    const wheels: THREE.Object3D[] = [];
    const wx = bw * 0.48;
    const wz = bl * 0.32;
    [[-wx, wz], [wx, wz], [-wx, -wz], [wx, -wz]].forEach(([px, pz]) => {
      const wg = new THREE.Group();
      const tire = new THREE.Mesh(wheelGeo, darkMat);
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.45, 8).rotateZ(Math.PI / 2), rimMat);
      wg.add(tire, rim);
      wg.position.set(px, 0.62, pz);
      g.add(wg);
      wheels.push(wg);
    });

    this.scene.add(g);
    return { mesh: g, wheels, lightBar };
  }

  private buildPersonMesh(shirtColor: number, skinColor: number, hasGun: boolean): { mesh: THREE.Group; lLeg: THREE.Mesh; rLeg: THREE.Mesh; lArm: THREE.Mesh; rArm: THREE.Mesh } {
    const g = new THREE.Group();
    const skin = new THREE.MeshLambertMaterial({ color: skinColor });
    const shirt = new THREE.MeshLambertMaterial({ color: shirtColor });
    const shorts = new THREE.MeshLambertMaterial({ color: 0xb91c1c });
    const hair = new THREE.MeshLambertMaterial({ color: 0x1c1917 });

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.85, 0.38), shirt);
    torso.position.y = 1.45;
    g.add(torso);

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.46, 0.44), skin);
    head.position.y = 2.15;
    g.add(head);

    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.18, 0.48), hair);
    cap.position.set(0, 2.38, -0.02);
    g.add(cap);

    const lLeg = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.88, 0.28), shorts);
    lLeg.position.set(-0.18, 0.52, 0);
    const rLeg = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.88, 0.28), shorts);
    rLeg.position.set(0.18, 0.52, 0);
    g.add(lLeg, rLeg);

    const lArm = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.78, 0.22), skin);
    lArm.position.set(-0.48, 1.42, 0);
    const rArm = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.78, 0.22), skin);
    rArm.position.set(0.48, 1.42, 0);
    if (hasGun) {
      const gun = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.14, 0.42), new THREE.MeshLambertMaterial({ color: 0x1f2937 }));
      gun.position.set(0, -0.32, 0.24);
      rArm.add(gun);
    }
    g.add(lArm, rArm);

    this.scene.add(g);
    return { mesh: g, lLeg, rLeg, lArm, rArm };
  }

  private buildPlayerMesh(): void {
    const built = this.buildPersonMesh(0xe0ac84, 0xe0ac84, true);
    this.playerMesh = built.mesh;
    this.pLegs = { l: built.lLeg, r: built.rLeg, la: built.lArm, ra: built.rArm };
  }

  resetRun(): void {
    this.cars.forEach(c => this.scene.remove(c.mesh));
    this.peds.forEach(p => this.scene.remove(p.mesh));
    this.bullets.forEach(b => this.scene.remove(b.mesh));
    this.cars = [];
    this.peds = [];
    this.bullets = [];

    const spawnCar = (idx: number, x: number, z: number, angle: number, driver: 'npc' | 'cop' | null) => {
      const spec = CAR_SPECS[idx];
      const built = this.buildCarMesh(spec);
      built.mesh.position.set(x, 0, z);
      built.mesh.rotation.y = angle;
      this.cars.push({ spec, mesh: built.mesh, wheels: built.wheels, lightBar: built.lightBar, x, z, angle, speed: driver ? 18 : 0, hp: 140, driver, aiTimer: 0 });
    };

    spawnCar(0, 232, 10, 0, null);
    spawnCar(1, 248, -12, Math.PI, null);
    spawnCar(2, 234, -28, 0, null);
    spawnCar(3, 248, 28, 0, null);
    spawnCar(4, 210, 12, Math.PI * 0.5, null);
    spawnCar(5, 160, 0, Math.PI * 0.5, 'cop');

    for (let i = 0; i < 16; i++) {
      const idx = i % CAR_SPECS.length;
      const roadZ = ((i % 7) - 3) * BLOCK;
      spawnCar(idx, -200 + (i * 45) % 400, roadZ, i % 2 === 0 ? Math.PI * 0.5 : -Math.PI * 0.5, idx === 5 ? 'cop' : 'npc');
    }

    const shirts = [0xff2e93, 0x00f0ff, 0xfacc15, 0x10b981, 0xf97316, 0xf8fafc];
    for (let i = 0; i < 20; i++) {
      const isCop = i % 5 === 0;
      const built = this.buildPersonMesh(isCop ? 0x1e3a8a : shirts[i % shirts.length], 0xd9a077, isCop);
      const px = -220 + (i * 57) % 440;
      const pz = -220 + (i * 73) % 440;
      built.mesh.position.set(px, 0, pz);
      this.peds.push({ ...built, x: px, z: pz, angle: i, speed: isCop ? 11 : 5, hp: 50, isCop, stride: 0, timer: 2 });
    }

    this.player = {
      x: 240, z: 0, angle: 0, speed: 0, stride: 0, hp: 100, armor: 50, cash: 500, wanted: 0,
      weaponIdx: 1, weapons: WEAPONS.map(w => ({ ...w })), fireCd: 0, car: null
    };
    this.gameOver = false;
    this.missionsDone = 0;
    this.emitHud();
  }

  start(): void {
    window.addEventListener('resize', this.resize);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('mousedown', this.onMouseDown);
    window.addEventListener('mouseup', this.onMouseUp);
    this.rafId = requestAnimationFrame(this.loop);
  }

  destroy(): void {
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.resize);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('mousedown', this.onMouseDown);
    window.removeEventListener('mouseup', this.onMouseUp);
    this.renderer.dispose();
  }

  setPaused(v: boolean): void {
    this.audio.init();
    if (!v && this.gameOver) {
      this.player.hp = 100; this.player.armor = 50; this.player.wanted = 0;
      this.player.x = 240; this.player.z = 0; this.player.car = null;
      this.gameOver = false;
    }
    this.paused = v;
    if (v) this.audio.updateCar(false, 0, 'v10', 0, 0, 1, 0.016);
    this.emitHud();
  }

  cycleTime(): void {
    this.timeIdx = (this.timeIdx + 1) % TIME_MODES.length;
    const t = TIME_MODES[this.timeIdx];
    this.scene.background = new THREE.Color(t.sky);
    this.scene.fog = new THREE.FogExp2(t.fog, 0.0028);
    this.sunLight.color.setHex(t.sun);
    this.sunLight.intensity = t.sunInt;
    this.hemiLight.intensity = t.ambInt;
    this.emitHud();
  }

  toggleMute(): boolean { this.audio.init(); this.audio.setMuted(!this.audio.muted); return this.audio.muted; }

  private resize = (): void => {
    const r = this.containerCanvas.parentElement?.getBoundingClientRect();
    const w = Math.max(320, Math.floor(r?.width || window.innerWidth));
    const h = Math.max(240, Math.floor(r?.height || window.innerHeight));
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  };

  private onKeyDown = (e: KeyboardEvent): void => {
    this.keys[e.code] = true;
    if (e.code === 'KeyP' || e.code === 'Escape') this.setPaused(!this.paused);
    if (this.paused || this.gameOver) return;
    if (e.code === 'KeyE' || e.code === 'KeyF') this.toggleVehicle();
    if (e.code === 'Digit1') this.player.weaponIdx = 0;
    if (e.code === 'Digit2') this.player.weaponIdx = 1;
    if (e.code === 'Digit3') this.player.weaponIdx = 2;
    if (e.code === 'Digit4') this.player.weaponIdx = 3;
  };
  private onKeyUp = (e: KeyboardEvent): void => { this.keys[e.code] = false; };
  private onMouseDown = (): void => { this.audio.init(); this.mouseDown = true; };
  private onMouseUp = (): void => { this.mouseDown = false; };

  private toggleVehicle(): void {
    const p = this.player;
    if (p.car) {
      p.car.driver = null;
      p.x = p.car.x - Math.cos(p.car.angle) * 3.5;
      p.z = p.car.z + Math.sin(p.car.angle) * 3.5;
      p.car = null;
      this.playerMesh.visible = true;
      this.audio.playDoorSlam(false);
      return;
    }
    let best: CarEnt | null = null;
    let bestD = 8.5;
    for (const c of this.cars) {
      const d = Math.hypot(c.x - p.x, c.z - p.z);
      if (d < bestD) { bestD = d; best = c; }
    }
    if (best) {
      if (best.spec.isPolice) p.wanted = Math.min(5, p.wanted + 1);
      best.driver = 'player';
      p.car = best;
      this.playerMesh.visible = false;
      this.audio.playDoorSlam(true);
      this.banner = { title: best.spec.name, sub: best.spec.isPolice ? 'VCPD PURSUIT UNIT' : 'ENGINE IGNITED', timer: 1.8 };
    }
  }

  private resolveBuildings(ent: { x: number; z: number }, rad: number): boolean {
    let hit = false;
    for (const b of this.buildings) {
      const hw = b.w * 0.5 + rad;
      const hd = b.d * 0.5 + rad;
      const dx = ent.x - b.x;
      const dz = ent.z - b.z;
      if (Math.abs(dx) < hw && Math.abs(dz) < hd) {
        const ox = hw - Math.abs(dx);
        const oz = hd - Math.abs(dz);
        if (ox < oz) ent.x += dx > 0 ? ox : -ox;
        else ent.z += dz > 0 ? oz : -oz;
        hit = true;
      }
    }
    return hit;
  }

  private fire(): void {
    const p = this.player;
    if (p.fireCd > 0) return;
    const w = p.weapons[p.weaponIdx];
    if (w.ammo <= 0) return;
    p.fireCd = w.rate;
    if (w.ammo !== Infinity) w.ammo -= 1;
    this.audio.playShot(p.weaponIdx);
    const ox = p.car ? p.car.x : p.x;
    const oz = p.car ? p.car.z : p.z;
    for (let i = 0; i < w.pellets; i++) {
      const a = p.angle + (Math.random() * 2 - 1) * w.spread;
      const m = new THREE.Mesh(this.bulletGeo, this.bulletMat);
      m.position.set(ox + Math.sin(a) * 1.4, 1.5, oz + Math.cos(a) * 1.4);
      this.scene.add(m);
      this.bullets.push({ mesh: m, x: m.position.x, y: 1.5, z: m.position.z, vx: Math.sin(a) * w.speed, vy: 0, vz: Math.cos(a) * w.speed, life: w.range / w.speed, dmg: w.dmg, fromPlayer: true });
    }
  }

  private update(dt: number): void {
    const p = this.player;
    this.worldTime += dt;
    if (p.fireCd > 0) p.fireCd -= dt;
    if (this.banner.timer > 0) this.banner.timer -= dt;

    const fwd = (this.keys['KeyW'] || this.keys['ArrowUp'] ? 1 : 0) - (this.keys['KeyS'] || this.keys['ArrowDown'] ? 1 : 0);
    const turn = (this.keys['KeyA'] || this.keys['ArrowLeft'] ? 1 : 0) - (this.keys['KeyD'] || this.keys['ArrowRight'] ? 1 : 0);
    const drift = Boolean(this.keys['Space']);

    if (p.car) {
      const c = p.car;
      if (fwd > 0) c.speed = Math.min(c.spec.maxSpeed, c.speed + c.spec.accel * dt);
      else if (fwd < 0) c.speed = Math.max(-c.spec.maxSpeed * 0.4, c.speed - c.spec.accel * 0.9 * dt);
      else c.speed *= Math.pow(0.28, dt);

      if (Math.abs(c.speed) > 1.5) {
        c.angle += turn * (drift ? 2.6 : 1.9) * (c.speed >= 0 ? 1 : -1) * dt;
      }
      c.x = Math.max(-310, Math.min(WATER_X - 4, c.x + Math.sin(c.angle) * c.speed * dt));
      c.z = Math.max(-310, Math.min(310, c.z + Math.cos(c.angle) * c.speed * dt));
      if (this.resolveBuildings(c, 2.5)) {
        if (Math.abs(c.speed) > 25) this.audio.playCrash(Math.abs(c.speed) / 70);
        c.speed *= -0.3;
      }
      c.mesh.position.set(c.x, 0, c.z);
      c.mesh.rotation.y = c.angle;
      c.wheels.forEach(w => { w.rotation.x += c.speed * dt * 0.8; });
      p.x = c.x; p.z = c.z; p.angle = c.angle;

      const sr = Math.abs(c.speed) / c.spec.maxSpeed;
      const gear = Math.min(4, Math.max(1, Math.ceil(sr * 4)));
      this.audio.updateCar(true, sr, c.spec.profile, fwd, drift && Math.abs(c.speed) > 20 ? 0.7 : 0, gear, dt);
      if (this.mouseDown) this.fire();
    } else {
      this.audio.updateCar(false, 0, 'v10', 0, 0, 1, dt);
      p.angle += turn * 2.8 * dt;
      const sprint = this.keys['ShiftLeft'] || this.keys['ShiftRight'] ? 1.5 : 1.0;
      p.speed = fwd * 14 * sprint;
      p.x = Math.max(-310, Math.min(WATER_X - 3, p.x + Math.sin(p.angle) * p.speed * dt));
      p.z = Math.max(-310, Math.min(310, p.z + Math.cos(p.angle) * p.speed * dt));
      this.resolveBuildings(p, 0.9);
      if (Math.abs(p.speed) > 0.5) p.stride += dt * 11;
      const sw = Math.abs(p.speed) > 0.5 ? Math.sin(p.stride) * 0.55 : 0;
      this.pLegs.l.rotation.x = sw; this.pLegs.r.rotation.x = -sw;
      this.pLegs.la.rotation.x = -sw; this.pLegs.ra.rotation.x = this.mouseDown ? -1.4 : sw;
      this.playerMesh.position.set(p.x, 0, p.z);
      this.playerMesh.rotation.y = p.angle;
      if (this.mouseDown || this.keys['Space']) this.fire();
    }

    for (const c of this.cars) {
      if (c === p.car) continue;
      if (c.lightBar) {
        const fl = Math.sin(this.worldTime * 14) > 0;
        (c.lightBar[0].material as THREE.MeshBasicMaterial).color.setHex(fl ? 0xff1e56 : 0x111827);
        (c.lightBar[1].material as THREE.MeshBasicMaterial).color.setHex(fl ? 0x111827 : 0x00b4d8);
      }
      if (c.driver === 'cop' && p.wanted > 0) {
        c.angle = Math.atan2(p.x - c.x, p.z - c.z);
        c.speed = 32;
      }
      c.x += Math.sin(c.angle) * c.speed * dt;
      c.z += Math.cos(c.angle) * c.speed * dt;
      if (Math.abs(c.x) > 290 || Math.abs(c.z) > 290 || this.resolveBuildings(c, 2.5)) {
        c.angle += Math.PI * 0.5;
      }
      c.mesh.position.set(c.x, 0, c.z);
      c.mesh.rotation.y = c.angle;
      c.wheels.forEach(w => { w.rotation.x += c.speed * dt * 0.8; });
    }

    for (const pd of this.peds) {
      pd.timer -= dt;
      if (pd.timer <= 0) { pd.angle += (Math.random() - 0.5) * 2.2; pd.timer = 2 + Math.random() * 2; }
      pd.x += Math.sin(pd.angle) * pd.speed * dt;
      pd.z += Math.cos(pd.angle) * pd.speed * dt;
      if (Math.abs(pd.x) > 285 || Math.abs(pd.z) > 285 || this.resolveBuildings(pd, 0.8)) pd.angle += Math.PI * 0.5;
      pd.stride += dt * 7;
      const sw = Math.sin(pd.stride) * 0.45;
      pd.lLeg.rotation.x = sw; pd.rLeg.rotation.x = -sw;
      pd.mesh.position.set(pd.x, 0, pd.z);
      pd.mesh.rotation.y = pd.angle;
    }

    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const b = this.bullets[i];
      b.x += b.vx * dt; b.z += b.vz * dt; b.life -= dt;
      b.mesh.position.set(b.x, b.y, b.z);
      if (b.life <= 0) { this.scene.remove(b.mesh); this.bullets.splice(i, 1); continue; }
      for (let j = this.peds.length - 1; j >= 0; j--) {
        const pd = this.peds[j];
        if (Math.hypot(b.x - pd.x, b.z - pd.z) < 1.3) {
          pd.hp -= b.dmg;
          this.scene.remove(b.mesh); this.bullets.splice(i, 1);
          if (pd.hp <= 0) {
            this.scene.remove(pd.mesh); this.peds.splice(j, 1);
            p.cash += 75; p.wanted = Math.min(5, p.wanted + 1); this.audio.playPickup();
          }
          break;
        }
      }
    }

    this.missionRing.rotation.z += dt * 2;
    this.mission.timer -= dt;
    if (this.mission.timer <= 0 || Math.hypot(p.x - this.mission.x, p.z - this.mission.z) < 9) {
      if (this.mission.timer > 0) {
        p.cash += this.mission.reward;
        this.missionsDone += 1;
        this.audio.playMissionPass();
        this.banner = { title: 'MISSION PASSED', sub: `+$${this.mission.reward.toLocaleString()}`, timer: 2.8 };
      }
      this.mission.x = this.mission.x < 0 ? 180 : -180;
      this.mission.z = this.mission.z < 0 ? 160 : -160;
      this.mission.timer = 90;
      this.missionRing.position.set(this.mission.x, 1.2, this.mission.z);
    }

    this.audio.updateAmbient(dt, 0, Math.max(0, Math.min(1, (p.x - 180) / 100)), p.wanted > 0 ? 0.55 : 0, this.worldTime);

    const camDist = p.car ? 11.5 : 6.2;
    const camHeight = p.car ? 4.2 : 2.9;
    const targetCamX = p.x - Math.sin(p.angle) * camDist;
    const targetCamZ = p.z - Math.cos(p.angle) * camDist;
    this.camPos.lerp(new THREE.Vector3(targetCamX, camHeight, targetCamZ), Math.min(1, 7.5 * dt));
    this.camLook.lerp(new THREE.Vector3(p.x + Math.sin(p.angle) * 6, p.car ? 1.4 : 1.8, p.z + Math.cos(p.angle) * 6), Math.min(1, 10 * dt));
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camLook);
  }

  private renderMinimap(): void {
    if (!this.minimap || !this.miniCtx) return;
    const mc = this.miniCtx, mw = this.minimap.width, mh = this.minimap.height, sc = 0.25, p = this.player;
    mc.fillStyle = '#0b101d'; mc.fillRect(0, 0, mw, mh);
    mc.save(); mc.translate(mw * 0.5, mh * 0.5);
    mc.fillStyle = '#7c6a50'; mc.fillRect((BEACH_X - p.x) * sc, -mh, (WATER_X - BEACH_X) * sc, mh * 2);
    mc.fillStyle = '#0a4a75'; mc.fillRect((WATER_X - p.x) * sc, -mh, mw, mh * 2);
    mc.fillStyle = '#252f3f';
    for (const b of this.buildings) mc.fillRect((b.x - b.w * 0.5 - p.x) * sc, (b.z - b.d * 0.5 - p.z) * sc, b.w * sc, b.d * sc);
    mc.fillStyle = '#ffb800'; mc.beginPath(); mc.arc((this.mission.x - p.x) * sc, (this.mission.z - p.z) * sc, 4.5, 0, Math.PI * 2); mc.fill();
    mc.rotate(-p.angle + Math.PI); mc.fillStyle = '#ff2e93'; mc.beginPath(); mc.moveTo(0, -6); mc.lineTo(-4, 4); mc.lineTo(4, 4); mc.closePath(); mc.fill();
    mc.restore();
  }

  private emitHud(): void {
    const p = this.player, w = p.weapons[p.weaponIdx], tm = TIME_MODES[this.timeIdx];
    const kmh = p.car ? Math.round(Math.abs(p.car.speed) * 3.1) : Math.round(Math.abs(p.speed) * 1.1);
    this.onHud({
      fps: Math.round(this.fpsSmooth), cash: p.cash, hp: p.hp, armor: p.armor, wanted: p.wanted,
      weaponName: w.name, weaponAmmo: w.ammo === Infinity ? 'INF' : String(w.ammo),
      district: p.x >= BEACH_X - 40 ? 'VICE BEACH' : p.z < 0 ? 'DOWNTOWN LEONIDA' : 'PORT VICE',
      speedKmh: kmh,
      gear: p.car ? (p.car.speed < -1 ? 'R' : String(Math.min(4, Math.max(1, Math.ceil((Math.abs(p.car.speed) / p.car.spec.maxSpeed) * 4))))) : 'W',
      vehicleName: p.car ? p.car.spec.name : 'ON FOOT',
      timeLabel: tm.label, clock: tm.clock,
      missionTag: `CONTRACT #${this.missionsDone + 1} • ${Math.max(0, Math.ceil(this.mission.timer))}s`,
      missionTitle: this.mission.title, missionDesc: this.mission.desc, missionsDone: this.missionsDone,
      paused: this.paused, gameOver: this.gameOver,
      bannerTitle: this.banner.title, bannerSub: this.banner.sub, bannerVisible: this.banner.timer > 0
    });
  }

  private loop = (now: number): void => {
    this.rafId = requestAnimationFrame(this.loop);
    if (!this.lastTime) this.lastTime = now;
    const raw = (now - this.lastTime) / 1000;
    this.lastTime = now;
    const dt = Math.min(0.05, Math.max(0.001, raw));
    if (raw > 0.001) this.fpsSmooth += (Math.min(120, 1 / raw) - this.fpsSmooth) * 0.1;
    if (!this.paused && !this.gameOver) this.update(dt);
    this.renderer.render(this.scene, this.camera);
    this.renderMinimap();
    this.emitHud();
  };
}