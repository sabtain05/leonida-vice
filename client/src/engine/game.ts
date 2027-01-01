import * as THREE from 'three';
import { RealisticSoundEngine } from './audio';
import {
  animateHumanRig,
  buildHumanRig,
  HumanRig,
  PedestrianEnt,
  randomFloridaAppearance
} from './characters';
import { createMaterialLibrary, MaterialLibrary } from './textures';
import { HudSnapshot } from './types';
import { buildSculptedCar, CarRig, HYPERCAR_SPECS } from './vehicles';
import {
  BEACH_X,
  BLOCK,
  buildFloridaWorld,
  FloridaWorld,
  getGroundHeight,
  getGroundSlope,
  TIME_PRESETS,
  WATER_X
} from './world';

const WEAPONS = [
  { name: 'Street Fist', ammo: Infinity, maxAmmo: Infinity, rate: 0.34, dmg: 28, range: 4.5, pellets: 1, spread: 0.04, speed: 65 },
  { name: '9mm Tactical', ammo: 72, maxAmmo: 144, rate: 0.22, dmg: 34, range: 120, pellets: 1, spread: 0.02, speed: 195 },
  { name: 'Vice MPX SMG', ammo: 180, maxAmmo: 360, rate: 0.08, dmg: 20, range: 105, pellets: 1, spread: 0.06, speed: 210 },
  { name: 'Combat Shotgun', ammo: 36, maxAmmo: 72, rate: 0.65, dmg: 25, range: 75, pellets: 6, spread: 0.16, speed: 175 }
];

const CAMERA_MODES = ['Chase Cam', 'Wide Cam', 'Hood Cam'] as const;

interface BulletEnt {
  mesh: THREE.Mesh;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  dmg: number;
}

interface ParticleEnt {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  gravity: number;
  life: number;
  maxLife: number;
  grow: number;
  baseOpacity: number;
}

export class LeonidaEngine {
  private containerCanvas: HTMLCanvasElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private sunLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private mats: MaterialLibrary;
  private world: FloridaWorld;
  private minimap: HTMLCanvasElement | null = null;
  private miniCtx: CanvasRenderingContext2D | null = null;
  private onHud: (hud: HudSnapshot) => void;
  public audio = new RealisticSoundEngine();

  private rafId = 0;
  private lastTime = 0;
  private worldTime = 0;
  private fpsSmooth = 60;
  private timeIdx = 0;
  private camModeIdx = 0;
  private paused = true;
  private gameOver = false;
  private keys: Record<string, boolean> = {};
  private mouseDown = false;
  private orbiting = false;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private camOrbitYaw = 0;
  private camOrbitPitch = 0.16;

  private cars: CarRig[] = [];
  private peds: PedestrianEnt[] = [];
  private bullets: BulletEnt[] = [];
  private particles: ParticleEnt[] = [];
  private playerRig!: HumanRig;
  private playerHeadlight: THREE.SpotLight;
  private camPos = new THREE.Vector3(244, 3.6, -12);
  private camLook = new THREE.Vector3(244, 1.5, 4);
  private hudEmitAccum = 0;
  private underglowOn = true;
  private topSpeedKmh = 0;
  private crashCount = 0;
  private crashShake = 0;
  private lastDistrict = 'OCEAN DRIVE';
  private wasBoosting = false;

  private player = {
    x: 248,
    y: 0,
    z: 4,
    angle: 0,
    speed: 0,
    stride: 0,
    hp: 100,
    armor: 75,
    cash: 2500,
    wanted: 0,
    nitro: 100,
    nitroActive: false,
    driftAccum: 0,
    weaponIdx: 1,
    weapons: WEAPONS.map(w => ({ ...w })),
    fireCd: 0,
    car: null as CarRig | null,
    lastGear: 1
  };

  private mission = {
    kind: 'checkpoint' as 'checkpoint' | 'speed' | 'drift' | 'nitro',
    title: 'Ocean Drive Hyper Run',
    desc: 'Enter any supercar or hypercar (E) and blast to the golden beacon.',
    x: -168,
    z: -168,
    targetVal: 1,
    progress: 0,
    reward: 2500,
    timer: 95
  };
  private missionsDone = 0;
  private banner = { title: '', sub: '', timer: 0 };
  private bulletGeo = new THREE.SphereGeometry(0.11, 8, 8);
  private bulletMat = new THREE.MeshBasicMaterial({ color: 0xffe484 });
  private smokeGeo = new THREE.SphereGeometry(0.28, 7, 7);
  private flameGeo = new THREE.SphereGeometry(0.18, 6, 6);
  private debrisGeo = new THREE.BoxGeometry(0.22, 0.08, 0.28);

  constructor(canvas: HTMLCanvasElement, onHud: (hud: HudSnapshot) => void) {
    this.containerCanvas = canvas;
    this.onHud = onHud;

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance'
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.78;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(58, 16 / 9, 0.35, 1600);

    this.hemiLight = new THREE.HemisphereLight(0xffcaa0, 0x352e3f, 0.68);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xffb878, 2.05);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(1024, 1024);
    this.sunLight.shadow.camera.near = 10;
    this.sunLight.shadow.camera.far = 420;
    const d = 95;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0008;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    this.playerHeadlight = new THREE.SpotLight(0xfff5dc, 0, 95, Math.PI * 0.28, 0.45, 1.2);
    this.scene.add(this.playerHeadlight);
    this.scene.add(this.playerHeadlight.target);

    this.mats = createMaterialLibrary();
    this.world = buildFloridaWorld(this.scene, this.mats);
    this.world.applyTimePreset(TIME_PRESETS[this.timeIdx], this.renderer, this.scene, this.sunLight, this.hemiLight);

    this.playerRig = buildHumanRig(this.scene, {
      skinColor: 0xd89f78,
      shirtColor: 0x0f172a,
      pantsColor: 0x334155,
      shoeColor: 0xf1f5f9,
      hairColor: 0x1c1917,
      hasSunglasses: true,
      isPlayer: true,
      hasGun: true,
      heightScale: 1.03
    });

    this.resetRun();
    this.resize();
  }

  public attachMinimap(el: HTMLCanvasElement | null): void {
    this.minimap = el;
    this.miniCtx = el ? el.getContext('2d') : null;
  }

  public resetRun(): void {
    this.cars.forEach(c => this.scene.remove(c.mesh));
    this.peds.forEach(p => this.scene.remove(p.rig.root));
    this.bullets.forEach(b => this.scene.remove(b.mesh));
    this.particles.forEach(pt => this.scene.remove(pt.mesh));
    this.cars = [];
    this.peds = [];
    this.bullets = [];
    this.particles = [];

    const spawnCar = (
      specIdx: number,
      x: number,
      z: number,
      angle: number,
      driver: 'npc' | 'cop' | null,
      laneDir = 1
    ) => {
      const spec = HYPERCAR_SPECS[specIdx % HYPERCAR_SPECS.length];
      const built = buildSculptedCar(this.scene, spec, this.mats);
      const y = getGroundHeight(x, z);
      built.mesh.position.set(x, y, z);
      built.mesh.rotation.y = angle;
      this.cars.push({
        spec,
        mesh: built.mesh,
        bodyGroup: built.bodyGroup,
        hoodPivot: built.hoodPivot,
        paintMat: built.paintMat,
        wheelSpins: built.wheelSpins,
        frontSteerPivots: built.frontSteerPivots,
        brakeMat: built.brakeMat,
        underglowMesh: built.underglowMesh,
        headlightCone: built.headlightCone,
        lightBar: built.lightBar,
        x,
        y,
        z,
        angle,
        speed: driver ? 18 : 0,
        steerAngle: 0,
        hp: 100,
        maxHp: 100,
        wrecked: false,
        smokeTimer: 0,
        driver,
        aiTimer: 2 + Math.random() * 4,
        laneDir
      });
    };

    spawnCar(0, 258, 12, 0, null);
    spawnCar(1, 258, 24, 0, null);
    spawnCar(2, 258, 36, 0, null);
    spawnCar(3, 258, -10, 0, null);
    spawnCar(4, 258, -22, 0, null);
    spawnCar(5, 246, 18, Math.PI, null);
    spawnCar(6, 246, -14, Math.PI, null);
    spawnCar(7, 246, 32, Math.PI, null);
    spawnCar(8, 246, -28, Math.PI, null);
    spawnCar(9, 168, 6, Math.PI * 0.5, 'cop');

    for (let i = 0; i < 16; i++) {
      const roadIdx = (i % 7) - 3;
      const isVertical = i % 2 === 0;
      const dir = i % 4 < 2 ? 1 : -1;
      if (isVertical) {
        const rx = roadIdx * BLOCK + (dir > 0 ? 5.2 : -5.2);
        const rz = -220 + ((i * 63) % 440);
        spawnCar(i, rx, rz, dir > 0 ? 0 : Math.PI, i === 9 ? 'cop' : 'npc', dir);
      } else {
        const rz = roadIdx * BLOCK + (dir > 0 ? 5.2 : -5.2);
        const rx = -220 + ((i * 71) % 390);
        spawnCar(i + 2, rx, rz, dir > 0 ? Math.PI * 0.5 : -Math.PI * 0.5, 'npc', dir);
      }
    }

    for (let i = 0; i < 42; i++) {
      const isCop = i % 10 === 0;
      const isBeach = !isCop && i % 3 === 0;
      const app = randomFloridaAppearance(i + 3, isCop, isBeach);
      const rig = buildHumanRig(this.scene, app);

      let px: number;
      let pz: number;
      if (isBeach) {
        px = BEACH_X + 5 + (i % 5) * 7.5;
        pz = -240 + ((i * 39) % 480);
      } else if (i < 16) {
        px = BEACH_X - 3.0 + (i % 2 === 0 ? -1.2 : 1.2);
        pz = -180 + i * 24;
      } else {
        const gx = ((i % 6) - 3) * BLOCK + (i % 2 === 0 ? 14 : -14);
        const gz = -220 + ((i * 53) % 440);
        px = gx;
        pz = gz;
      }

      const angle = (i % 2 === 0 ? 0 : Math.PI) + ((i % 5) - 2) * 0.15;
      rig.root.position.set(px, getGroundHeight(px, pz), pz);
      rig.root.rotation.y = angle;
      const walkSpeed = isCop ? 4.4 : i % 4 === 0 ? 5.4 : 2.8 + (i % 3) * 0.55;

      this.peds.push({
        rig,
        x: px,
        z: pz,
        angle,
        targetAngle: angle,
        walkSpeed,
        speed: walkSpeed,
        hp: 60,
        isCop,
        isBeachgoer: isBeach,
        stride: i * 1.1,
        aiTimer: 2 + (i % 5),
        fleeTimer: 0,
        idleTimer: i % 7 === 0 ? 2.5 : 0
      });
    }

    this.player = {
      x: 248,
      y: getGroundHeight(248, 4),
      z: 4,
      angle: 0,
      speed: 0,
      stride: 0,
      hp: 100,
      armor: 75,
      cash: 2500,
      wanted: 0,
      nitro: 100,
      nitroActive: false,
      driftAccum: 0,
      weaponIdx: 1,
      weapons: WEAPONS.map(w => ({ ...w })),
      fireCd: 0,
      car: null,
      lastGear: 1
    };
    this.topSpeedKmh = 0;
    this.crashCount = 0;
    this.crashShake = 0;
    this.lastDistrict = 'OCEAN DRIVE';
    this.playerRig.root.visible = true;
    this.playerRig.root.position.set(this.player.x, this.player.y, this.player.z);
    this.camPos.set(this.player.x, 3.2, this.player.z - 6.5);
    this.camLook.set(this.player.x, 1.5, this.player.z + 6);
    this.gameOver = false;
    this.missionsDone = 0;
    this.syncCarLights();
    this.emitHud();
  }

  public start(): void {
    window.addEventListener('resize', this.resize);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    this.containerCanvas.addEventListener('mousedown', this.onMouseDown);
    window.addEventListener('mouseup', this.onMouseUp);
    window.addEventListener('mousemove', this.onMouseMove);
    this.containerCanvas.addEventListener('contextmenu', this.onContextMenu);
    this.rafId = requestAnimationFrame(this.loop);
  }

  public destroy(): void {
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.resize);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    this.containerCanvas.removeEventListener('mousedown', this.onMouseDown);
    window.removeEventListener('mouseup', this.onMouseUp);
    window.removeEventListener('mousemove', this.onMouseMove);
    this.containerCanvas.removeEventListener('contextmenu', this.onContextMenu);
    this.renderer.dispose();
  }

  public setPaused(v: boolean): void {
    this.audio.init();
    if (!v && this.gameOver) {
      this.player.hp = 100;
      this.player.armor = 75;
      this.player.wanted = 0;
      this.player.x = 248;
      this.player.z = 4;
      this.player.y = getGroundHeight(248, 4);
      this.player.car = null;
      this.playerRig.root.visible = true;
      this.gameOver = false;
    }
    this.paused = v;
    if (v) {
      this.audio.updateCar(false, 0, 'v10', 0, 0, 1, 0.016);
      this.audio.updateNitro(false, 0);
    }
    this.emitHud();
  }

  private syncCarLights(): void {
    const preset = TIME_PRESETS[this.timeIdx];
    const showBeams = preset.isNight || preset.elevation < 12;
    const showGlow = this.underglowOn && (preset.isNight || preset.elevation < 16);
    for (const c of this.cars) {
      c.underglowMesh.visible = showGlow && !c.wrecked;
      (c.underglowMesh.material as THREE.MeshBasicMaterial).opacity = preset.isNight ? 0.72 : 0.36;
      c.headlightCone.visible = showBeams && !c.wrecked;
    }
  }

  public cycleTime(): void {
    this.timeIdx = (this.timeIdx + 1) % TIME_PRESETS.length;
    this.world.applyTimePreset(TIME_PRESETS[this.timeIdx], this.renderer, this.scene, this.sunLight, this.hemiLight);
    this.syncCarLights();
    this.emitHud();
  }

  public cycleCamera(): void {
    this.camModeIdx = (this.camModeIdx + 1) % CAMERA_MODES.length;
    this.camOrbitYaw = 0;
    this.emitHud();
  }

  public toggleUnderglow(): boolean {
    this.underglowOn = !this.underglowOn;
    this.syncCarLights();
    this.emitHud();
    return this.underglowOn;
  }

  public toggleRadio(): boolean {
    const on = this.audio.toggleRadio();
    this.banner = { title: 'VICE FM 98.4', sub: on ? 'MIAMI SYNTHWAVE LIVE' : 'RADIO OFF', timer: 1.6 };
    this.emitHud();
    return on;
  }

  public honkHorn(): void {
    this.audio.init();
    this.audio.playHorn(Boolean(this.player.car?.spec.isPolice));
  }

  public repairVehicle(): void {
    const p = this.player;
    if (!p.car) return;
    if (p.car.hp >= p.car.maxHp && !p.car.wrecked) return;
    if (p.cash < 250) {
      this.banner = { title: 'INSUFFICIENT CASH', sub: 'REPAIR COSTS $250', timer: 1.6 };
      return;
    }
    p.cash -= 250;
    p.car.hp = p.car.maxHp;
    p.car.wrecked = false;
    p.car.hoodPivot.rotation.x = 0;
    p.car.paintMat.color.setHex(p.car.spec.color);
    this.syncCarLights();
    this.audio.playPickup();
    this.banner = { title: 'VEHICLE REPAIRED', sub: `${p.car.spec.name} • -$250`, timer: 1.8 };
    this.emitHud();
  }

  public summonHypercar(): void {
    const p = this.player;
    const idx = Math.floor(Math.random() * 9);
    const spec = HYPERCAR_SPECS[idx];
    const built = buildSculptedCar(this.scene, spec, this.mats);
    const sx = Math.min(WATER_X - 8, p.x + Math.sin(p.angle) * 5.2 + Math.cos(p.angle) * 2.2);
    const sz = p.z + Math.cos(p.angle) * 5.2 - Math.sin(p.angle) * 2.2;
    const sy = getGroundHeight(sx, sz);
    built.mesh.position.set(sx, sy, sz);
    built.mesh.rotation.y = p.angle;
    this.cars.push({
      spec,
      mesh: built.mesh,
      bodyGroup: built.bodyGroup,
      hoodPivot: built.hoodPivot,
      paintMat: built.paintMat,
      wheelSpins: built.wheelSpins,
      frontSteerPivots: built.frontSteerPivots,
      brakeMat: built.brakeMat,
      underglowMesh: built.underglowMesh,
      headlightCone: built.headlightCone,
      lightBar: built.lightBar,
      x: sx,
      y: sy,
      z: sz,
      angle: p.angle,
      speed: 0,
      steerAngle: 0,
      hp: 100,
      maxHp: 100,
      wrecked: false,
      smokeTimer: 0,
      driver: null,
      aiTimer: 0,
      laneDir: 1
    });
    this.syncCarLights();
    this.banner = { title: spec.name, sub: `${spec.category} DELIVERED`, timer: 2.2 };
  }

  public toggleMute(): boolean {
    this.audio.init();
    this.audio.setMuted(!this.audio.muted);
    return this.audio.muted;
  }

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
    if (e.code === 'KeyC') this.cycleCamera();
    if (e.code === 'KeyT') this.cycleTime();
    if (e.code === 'KeyV') this.summonHypercar();
    if (e.code === 'KeyU') this.toggleUnderglow();
    if (e.code === 'KeyR') this.toggleRadio();
    if (e.code === 'KeyH') this.honkHorn();
    if (e.code === 'KeyK') this.repairVehicle();
    if (e.code === 'Digit1') this.player.weaponIdx = 0;
    if (e.code === 'Digit2') this.player.weaponIdx = 1;
    if (e.code === 'Digit3') this.player.weaponIdx = 2;
    if (e.code === 'Digit4') this.player.weaponIdx = 3;
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.keys[e.code] = false;
  };

  private onContextMenu = (e: MouseEvent): void => {
    e.preventDefault();
  };

  private onMouseDown = (e: MouseEvent): void => {
    this.audio.init();
    if (e.button === 2 || e.shiftKey) {
      this.orbiting = true;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
    } else if (e.button === 0) {
      this.mouseDown = true;
    }
  };

  private onMouseUp = (): void => {
    this.mouseDown = false;
    this.orbiting = false;
  };

  private onMouseMove = (e: MouseEvent): void => {
    if (!this.orbiting || this.paused) return;
    const dx = e.clientX - this.lastPointerX;
    const dy = e.clientY - this.lastPointerY;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
    this.camOrbitYaw -= dx * 0.0065;
    this.camOrbitPitch = Math.max(-0.08, Math.min(0.62, this.camOrbitPitch + dy * 0.0045));
  };

  private findNearestCar(maxDist: number): CarRig | null {
    const p = this.player;
    let best: CarRig | null = null;
    let bestD = maxDist;
    for (const c of this.cars) {
      if (c.wrecked) continue;
      const d = Math.hypot(c.x - p.x, c.z - p.z);
      if (d < bestD) {
        bestD = d;
        best = c;
      }
    }
    return best;
  }

  private toggleVehicle(): void {
    const p = this.player;
    if (p.car) {
      p.car.driver = null;
      p.x = p.car.x - Math.cos(p.car.angle) * 2.8;
      p.z = p.car.z + Math.sin(p.car.angle) * 2.8;
      p.y = getGroundHeight(p.x, p.z);
      p.car = null;
      this.playerRig.root.visible = true;
      this.audio.playDoorSlam(false);
      return;
    }
    const best = this.findNearestCar(7.5);
    if (best) {
      if (best.spec.isPolice) p.wanted = Math.min(5, p.wanted + 1);
      best.driver = 'player';
      p.car = best;
      this.playerRig.root.visible = false;
      this.audio.playDoorSlam(true);
      this.banner = {
        title: best.spec.name,
        sub: best.spec.isPolice ? 'VCPD PURSUIT INTERCEPTOR' : best.spec.category,
        timer: 2.1
      };
    }
  }

  private resolveBuildings(ent: { x: number; z: number }, rad: number): boolean {
    let hit = false;
    for (const b of this.world.buildings) {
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

  private spawnParticle(
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    color: number,
    life: number,
    grow: number,
    kind: 'smoke' | 'flame' | 'debris' = 'smoke',
    gravity = 0
  ): void {
    if (this.particles.length > 140) return;
    const baseOpacity = kind === 'flame' ? 0.94 : kind === 'debris' ? 0.95 : 0.48;
    const mat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: baseOpacity,
      depthWrite: false
    });
    const geo = kind === 'flame' ? this.flameGeo : kind === 'debris' ? this.debrisGeo : this.smokeGeo;
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    this.scene.add(m);
    this.particles.push({ mesh: m, vx, vy, vz, gravity, life, maxLife: life, grow, baseOpacity });
  }

  private applyCarCrash(car: CarRig, impactSpeed: number, hitX: number, hitY: number, hitZ: number): void {
    if (impactSpeed < 11) return;
    const intensity = Math.min(1, impactSpeed / 72);
    const dmg = Math.round(impactSpeed * 0.52);
    car.hp = Math.max(0, car.hp - dmg);

    const dmgRatio = 1 - car.hp / car.maxHp;
    car.hoodPivot.rotation.x = -dmgRatio * 0.42;

    if (car === this.player.car) {
      this.crashCount += 1;
      this.crashShake = Math.max(this.crashShake, 0.16 + intensity * 0.48);
      this.audio.playCrash(intensity);
      if (impactSpeed > 42 && !car.wrecked) {
        const riderDmg = Math.round((impactSpeed - 40) * 0.25);
        if (this.player.armor > 0) {
          this.player.armor = Math.max(0, this.player.armor - riderDmg);
        } else {
          this.player.hp = Math.max(1, this.player.hp - riderDmg);
        }
        this.banner = {
          title: 'HEAVY IMPACT',
          sub: `${car.spec.name} • ${Math.round(car.hp)}% INTEGRITY`,
          timer: 1.5
        };
      }
    } else if (Math.hypot(car.x - this.player.x, car.z - this.player.z) < 60) {
      this.audio.playCrash(intensity * 0.65);
    }

    const sparkCount = Math.min(14, Math.max(4, Math.floor(impactSpeed / 7)));
    for (let i = 0; i < sparkCount; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 4 + Math.random() * 14 * intensity;
      this.spawnParticle(
        hitX,
        hitY + 0.65,
        hitZ,
        Math.cos(a) * spd,
        2.5 + Math.random() * 6,
        Math.sin(a) * spd,
        i % 2 === 0 ? 0xffb800 : 0xff5a00,
        0.35 + Math.random() * 0.25,
        0.4,
        'flame',
        16
      );
    }

    const shardCount = Math.min(8, Math.max(2, Math.floor(impactSpeed / 12)));
    for (let i = 0; i < shardCount; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 3 + Math.random() * 11 * intensity;
      this.spawnParticle(
        hitX,
        hitY + 0.85,
        hitZ,
        Math.cos(a) * spd,
        3.5 + Math.random() * 7,
        Math.sin(a) * spd,
        i % 2 === 0 ? car.spec.color : 0x22262e,
        0.75 + Math.random() * 0.4,
        0.1,
        'debris',
        20
      );
    }

    if (car.hp <= 0 && !car.wrecked) {
      this.detonateCar(car);
    }
  }

  private detonateCar(car: CarRig): void {
    car.wrecked = true;
    car.speed = 0;
    car.driver = null;
    car.hoodPivot.rotation.x = -0.68;
    car.paintMat.color.setHex(0x16161a);
    car.underglowMesh.visible = false;
    car.headlightCone.visible = false;
    this.audio.playExplosion();

    for (let i = 0; i < 24; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 3 + Math.random() * 16;
      this.spawnParticle(
        car.x,
        car.y + 0.9,
        car.z,
        Math.cos(a) * spd,
        4 + Math.random() * 10,
        Math.sin(a) * spd,
        i % 3 === 0 ? 0xffe066 : i % 3 === 1 ? 0xff5a00 : 0x1e1e24,
        0.65 + Math.random() * 0.55,
        3.8,
        i % 3 === 2 ? 'smoke' : 'flame',
        8
      );
    }

    if (this.player.car === car) {
      this.crashShake = 0.72;
      this.player.car = null;
      this.player.x = car.x - Math.cos(car.angle) * 3.8;
      this.player.z = car.z + Math.sin(car.angle) * 3.8;
      this.player.y = getGroundHeight(this.player.x, this.player.z);
      this.playerRig.root.visible = true;
      this.player.hp = Math.max(0, this.player.hp - 45);
      this.banner = { title: 'VEHICLE WRECKED', sub: 'ENGINE EXPLODED', timer: 2.6 };
      if (this.player.hp <= 0) {
        this.gameOver = true;
        this.paused = true;
      }
    }
  }

  private hasObstacleAhead(car: CarRig, lookDist: number): boolean {
    const fx = Math.sin(car.angle);
    const fz = Math.cos(car.angle);
    for (const other of this.cars) {
      if (other === car) continue;
      const dx = other.x - car.x;
      const dz = other.z - car.z;
      const forward = dx * fx + dz * fz;
      if (forward > 0.5 && forward < lookDist) {
        const lateral = Math.abs(dx * fz - dz * fx);
        if (lateral < 3.1) {
          return true;
        }
      }
    }
    if (!this.player.car) {
      const dx = this.player.x - car.x;
      const dz = this.player.z - car.z;
      const forward = dx * fx + dz * fz;
      if (forward > 0.5 && forward < 9.0 && Math.abs(dx * fz - dz * fx) < 2.2) {
        return true;
      }
    }
    return false;
  }

  private resolveCarToCarCollisions(): void {
    const n = this.cars.length;
    const sphereRad = 1.38;
    const minDist = sphereRad * 2;
    const offsets = [1.4, -1.4];

    for (let i = 0; i < n; i++) {
      const a = this.cars[i];
      const sinA = Math.sin(a.angle);
      const cosA = Math.cos(a.angle);

      for (let j = i + 1; j < n; j++) {
        const b = this.cars[j];
        if (Math.abs(a.x - b.x) > 6.2 || Math.abs(a.z - b.z) > 6.2) continue;
        const sinB = Math.sin(b.angle);
        const cosB = Math.cos(b.angle);

        let deepest = 0;
        let bestNx = 0;
        let bestNz = 0;
        let hitX = 0;
        let hitZ = 0;

        for (const oa of offsets) {
          const ax = a.x + sinA * oa;
          const az = a.z + cosA * oa;
          for (const ob of offsets) {
            const bx = b.x + sinB * ob;
            const bz = b.z + cosB * ob;
            const dx = ax - bx;
            const dz = az - bz;
            const d2 = dx * dx + dz * dz;
            if (d2 < minDist * minDist) {
              const d = d2 > 0.0001 ? Math.sqrt(d2) : 0.001;
              const overlap = minDist - d;
              if (overlap > deepest) {
                deepest = overlap;
                bestNx = dx / d;
                bestNz = dz / d;
                hitX = (ax + bx) * 0.5;
                hitZ = (az + bz) * 0.5;
              }
            }
          }
        }

        if (deepest > 0) {
          const aStatic = a.wrecked;
          const bStatic = b.wrecked;
          const shareA = aStatic ? 0 : bStatic ? 1 : 0.5;
          const shareB = bStatic ? 0 : aStatic ? 1 : 0.5;

          a.x += bestNx * deepest * shareA;
          a.z += bestNz * deepest * shareA;
          b.x -= bestNx * deepest * shareB;
          b.z -= bestNz * deepest * shareB;

          const avx = sinA * a.speed;
          const avz = cosA * a.speed;
          const bvx = sinB * b.speed;
          const bvz = cosB * b.speed;
          const relVn = (avx - bvx) * bestNx + (avz - bvz) * bestNz;

          if (relVn < 0) {
            const impactSpeed = -relVn;
            const hitY = getGroundHeight(hitX, hitZ);

            if (impactSpeed > 11) {
              this.applyCarCrash(a, impactSpeed, hitX, hitY, hitZ);
              this.applyCarCrash(b, impactSpeed, hitX, hitY, hitZ);
            }

            const aAlign = sinA * bestNx + cosA * bestNz;
            const bAlign = -(sinB * bestNx + cosB * bestNz);
            if (!a.wrecked) {
              a.speed = a.speed * 0.42 + aAlign * impactSpeed * 0.35;
              a.angle += (sinA * bestNz - cosA * bestNx) * Math.min(0.28, impactSpeed * 0.004);
            }
            if (!b.wrecked) {
              b.speed = b.speed * 0.42 + bAlign * impactSpeed * 0.35;
              b.angle -= (sinB * bestNz - cosB * bestNx) * Math.min(0.28, impactSpeed * 0.004);
            }
          }
        }
      }
    }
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
    const oy = (p.car ? p.car.y : p.y) + 1.38;
    const oz = p.car ? p.car.z : p.z;
    for (let i = 0; i < w.pellets; i++) {
      const a = p.angle + (Math.random() * 2 - 1) * w.spread;
      const m = new THREE.Mesh(this.bulletGeo, this.bulletMat);
      m.position.set(ox + Math.sin(a) * 1.4, oy, oz + Math.cos(a) * 1.4);
      this.scene.add(m);
      this.bullets.push({
        mesh: m,
        x: m.position.x,
        y: oy,
        z: m.position.z,
        vx: Math.sin(a) * w.speed,
        vy: 0,
        vz: Math.cos(a) * w.speed,
        life: w.range / w.speed,
        dmg: w.dmg
      });
    }

    for (const pd of this.peds) {
      if (!pd.isCop && Math.hypot(pd.x - ox, pd.z - oz) < 38) {
        pd.fleeTimer = 6.5;
        pd.targetAngle = Math.atan2(pd.x - ox, pd.z - oz);
      }
    }
  }

  private update(dt: number): void {
    const p = this.player;
    this.worldTime += dt;
    this.world.updateWorld(this.worldTime);

    if (p.fireCd > 0) p.fireCd -= dt;
    if (this.banner.timer > 0) this.banner.timer -= dt;
    if (this.crashShake > 0) this.crashShake = Math.max(0, this.crashShake - dt * 1.8);

    const fwd = (this.keys['KeyW'] || this.keys['ArrowUp'] ? 1 : 0) - (this.keys['KeyS'] || this.keys['ArrowDown'] ? 1 : 0);
    const turn = (this.keys['KeyA'] || this.keys['ArrowLeft'] ? 1 : 0) - (this.keys['KeyD'] || this.keys['ArrowRight'] ? 1 : 0);
    const drift = Boolean(this.keys['Space']);
    const shiftHeld = Boolean(this.keys['ShiftLeft'] || this.keys['ShiftRight']);

    if (p.car && !p.car.wrecked) {
      const c = p.car;
      const onSand = c.x >= BEACH_X + 2;
      const braking = (fwd < 0 && c.speed > 1.5) || drift;
      c.brakeMat.emissiveIntensity = braking ? 4.2 : 1.5;

      const wantsBoost = shiftHeld && fwd > 0 && p.nitro > 4;
      p.nitroActive = wantsBoost;
      if (wantsBoost && !this.wasBoosting) {
        this.audio.playNitroIgnition();
      }
      this.wasBoosting = wantsBoost;
      if (wantsBoost) {
        p.nitro = Math.max(0, p.nitro - 28 * dt);
      } else {
        const recharge = drift && Math.abs(c.speed) > 16 ? 22 : 9.5;
        p.nitro = Math.min(100, p.nitro + recharge * dt);
      }

      const boostMult = wantsBoost ? 1.28 : onSand ? 0.84 : 1.0;
      const effectiveMax = c.spec.maxSpeed * boostMult;
      const effectiveAccel = c.spec.accel * (wantsBoost ? 1.65 : 1.0);

      if (fwd > 0) {
        const drag = 1 - (Math.abs(c.speed) / effectiveMax) * 0.4;
        c.speed = Math.min(effectiveMax, c.speed + effectiveAccel * Math.max(0.18, drag) * dt);
      } else if (fwd < 0) {
        const brakePower = c.speed > 0 ? c.spec.accel * 1.45 : c.spec.accel * 0.65;
        c.speed = Math.max(-c.spec.maxSpeed * 0.32, c.speed - brakePower * dt);
      } else {
        c.speed *= Math.pow(onSand ? 0.32 : 0.42, dt);
      }

      if (drift && Math.abs(c.speed) > 12) {
        c.speed *= Math.pow(0.76, dt);
        p.driftAccum += dt;
      } else {
        p.driftAccum = Math.max(0, p.driftAccum - dt * 1.8);
      }

      const targetSteer = turn * 0.46;
      c.steerAngle += (targetSteer - c.steerAngle) * Math.min(1, 11 * dt);
      c.frontSteerPivots.forEach(pv => {
        pv.rotation.y = c.steerAngle;
      });

      if (Math.abs(c.speed) > 1.0) {
        const steerScale = Math.min(1, Math.abs(c.speed) / 14);
        const turnRate = (drift ? 2.45 : 1.75) * steerScale;
        c.angle += turn * turnRate * (c.speed >= 0 ? 1 : -1) * dt;
      }

      c.x = Math.max(-335, Math.min(WATER_X - 4, c.x + Math.sin(c.angle) * c.speed * dt));
      c.z = Math.max(-335, Math.min(335, c.z + Math.cos(c.angle) * c.speed * dt));

      if (this.resolveBuildings(c, 2.4)) {
        const impactSpeed = Math.abs(c.speed);
        if (impactSpeed > 14) {
          const bx = c.x + Math.sin(c.angle) * 2.2;
          const bz = c.z + Math.cos(c.angle) * 2.2;
          this.applyCarCrash(c, impactSpeed, bx, c.y, bz);
        }
        c.speed *= -0.28;
      }

      c.y = getGroundHeight(c.x, c.z);
      const slope = getGroundSlope(c.x, c.z, c.angle);
      const rollTarget = slope.roll - turn * Math.min(1, Math.abs(c.speed) / 48) * (drift ? 0.085 : 0.048);
      const pitchTarget = slope.pitch + (wantsBoost ? -0.045 : fwd > 0 ? -0.028 : braking ? 0.042 : 0) * Math.min(1, Math.abs(c.speed) / 30);
      c.bodyGroup.rotation.z += (rollTarget - c.bodyGroup.rotation.z) * Math.min(1, 9 * dt);
      c.bodyGroup.rotation.x += (pitchTarget - c.bodyGroup.rotation.x) * Math.min(1, 9 * dt);

      c.mesh.position.set(c.x, c.y, c.z);
      c.mesh.rotation.y = c.angle;
      c.wheelSpins.forEach(w => {
        w.rotation.x += c.speed * dt * 1.15;
      });

      p.x = c.x;
      p.y = c.y;
      p.z = c.z;
      p.angle = c.angle;

      const curKmh = Math.round(Math.abs(c.speed) * 3.45);
      if (curKmh > this.topSpeedKmh) this.topSpeedKmh = curKmh;

      const sr = Math.min(1.25, Math.abs(c.speed) / c.spec.maxSpeed);
      const gear = Math.min(6, Math.max(1, Math.ceil(Math.min(1, sr) * 6)));
      if ((gear > p.lastGear && c.speed > 26) || (wantsBoost && Math.random() < 0.72)) {
        const backX = c.x - Math.sin(c.angle) * 2.8;
        const backZ = c.z - Math.cos(c.angle) * 2.8;
        const sideX = Math.cos(c.angle) * 0.42;
        const sideZ = -Math.sin(c.angle) * 0.42;
        this.spawnParticle(backX - sideX, c.y + 0.36, backZ - sideZ, -Math.sin(c.angle) * 5, 0.4, -Math.cos(c.angle) * 5, 0x38bdf8, 0.14, 1.8, 'flame');
        this.spawnParticle(backX + sideX, c.y + 0.36, backZ + sideZ, -Math.sin(c.angle) * 5, 0.4, -Math.cos(c.angle) * 5, wantsBoost ? 0xa855f7 : 0xff7b00, 0.18, 2.2, 'flame');
      }
      p.lastGear = gear;

      if ((drift || onSand) && Math.abs(c.speed) > 16 && Math.random() < 0.68) {
        const rx = c.x - Math.sin(c.angle) * 1.5;
        const rz = c.z - Math.cos(c.angle) * 1.5;
        const dustCol = onSand ? 0xe6cda1 : 0xd8dee9;
        this.spawnParticle(rx + (Math.random() - 0.5), c.y + 0.22, rz + (Math.random() - 0.5), (Math.random() - 0.5) * 1.5, 1.35, (Math.random() - 0.5) * 1.5, dustCol, 0.52, 2.8, 'smoke');
      }

      if (!this.orbiting && Math.abs(c.speed) > 4) {
        this.camOrbitYaw *= Math.pow(0.08, dt);
      }

      this.audio.updateCar(true, Math.min(1, sr), c.spec.profile, fwd, drift && Math.abs(c.speed) > 18 ? 0.75 : 0, Math.min(4, gear), dt);
      this.audio.updateNitro(wantsBoost, Math.min(1, sr));
      if (this.mouseDown) this.fire();
    } else {
      p.nitroActive = false;
      p.driftAccum = 0;
      p.nitro = Math.min(100, p.nitro + 8 * dt);
      this.wasBoosting = false;
      this.audio.updateCar(false, 0, 'v10', 0, 0, 1, dt);
      this.audio.updateNitro(false, 0);
      p.angle += turn * 2.75 * dt;
      const sprint = shiftHeld ? 1.65 : 1.0;
      const targetSpeed = fwd * 6.8 * sprint;
      p.speed += (targetSpeed - p.speed) * Math.min(1, 12 * dt);

      p.x = Math.max(-335, Math.min(WATER_X - 3, p.x + Math.sin(p.angle) * p.speed * dt));
      p.z = Math.max(-335, Math.min(335, p.z + Math.cos(p.angle) * p.speed * dt));
      this.resolveBuildings(p, 0.7);
      p.y = getGroundHeight(p.x, p.z);

      const moveRatio = Math.abs(p.speed) / 6.8;
      if (moveRatio > 0.05) {
        p.stride += dt * (7.2 + moveRatio * 3.8);
      }
      animateHumanRig(this.playerRig, p.stride, moveRatio, this.worldTime, this.mouseDown);
      if (this.playerRig.gunMesh) {
        this.playerRig.gunMesh.visible = p.weaponIdx > 0;
      }

      this.playerRig.root.position.set(p.x, p.y, p.z);
      this.playerRig.root.rotation.y = p.angle;
      if (this.mouseDown) this.fire();
    }

    for (const c of this.cars) {
      if (c.lightBar && !c.wrecked) {
        const fl = Math.sin(this.worldTime * 16) > 0;
        c.lightBar[0].emissiveIntensity = fl ? 4.5 : 0.2;
        c.lightBar[1].emissiveIntensity = fl ? 0.2 : 4.5;
      }

      if (c.hp < 65) {
        c.smokeTimer -= dt;
        if (c.smokeTimer <= 0) {
          c.smokeTimer = c.wrecked ? 0.14 : c.hp < 35 ? 0.11 : 0.22;
          const hx = c.x + Math.sin(c.angle) * 1.6;
          const hz = c.z + Math.cos(c.angle) * 1.6;
          const smokeCol = c.wrecked || c.hp < 35 ? 0x1e222b : 0xb8c0cc;
          this.spawnParticle(hx + (Math.random() - 0.5) * 0.4, c.y + 1.05, hz + (Math.random() - 0.5) * 0.4, (Math.random() - 0.5) * 0.8, 2.4, (Math.random() - 0.5) * 0.8, smokeCol, 0.75, 2.5, 'smoke');
          if (c.hp < 35 || c.wrecked) {
            this.spawnParticle(hx, c.y + 1.0, hz, (Math.random() - 0.5) * 0.6, 2.1, (Math.random() - 0.5) * 0.6, 0xff5a00, 0.28, 1.4, 'flame');
          }
        }
      }

      if (c === p.car) continue;
      if (c.wrecked) {
        c.speed = 0;
        c.y = getGroundHeight(c.x, c.z);
        c.mesh.position.set(c.x, c.y, c.z);
        continue;
      }

      if (!c.driver) {
        c.speed *= Math.pow(0.08, dt);
        c.x = Math.max(-335, Math.min(WATER_X - 4, c.x + Math.sin(c.angle) * c.speed * dt));
        c.z = Math.max(-335, Math.min(335, c.z + Math.cos(c.angle) * c.speed * dt));
        this.resolveBuildings(c, 2.4);
        c.y = getGroundHeight(c.x, c.z);
        const slope = getGroundSlope(c.x, c.z, c.angle);
        c.bodyGroup.rotation.x = slope.pitch;
        c.bodyGroup.rotation.z = slope.roll;
        c.mesh.position.set(c.x, c.y, c.z);
        c.mesh.rotation.y = c.angle;
        continue;
      }

      const blocked = this.hasObstacleAhead(c, 15.5);
      if (c.driver === 'cop' && p.wanted > 0 && !blocked) {
        c.angle = Math.atan2(p.x - c.x, p.z - c.z);
        c.speed += (34 + p.wanted * 5 - c.speed) * Math.min(1, 3.5 * dt);
      } else if (blocked) {
        c.speed = Math.max(0, c.speed - 48 * dt);
        c.brakeMat.emissiveIntensity = 4.2;
      } else {
        c.speed += (18 - c.speed) * Math.min(1, 2.8 * dt);
        c.brakeMat.emissiveIntensity = 1.4;
      }

      c.x += Math.sin(c.angle) * c.speed * dt;
      c.z += Math.cos(c.angle) * c.speed * dt;

      if (c.x < -315 || c.x > BEACH_X - 18 || Math.abs(c.z) > 315 || this.resolveBuildings(c, 2.5)) {
        c.angle += Math.PI * 0.5;
      }
      c.y = getGroundHeight(c.x, c.z);
      const slope = getGroundSlope(c.x, c.z, c.angle);
      c.bodyGroup.rotation.x = slope.pitch;
      c.bodyGroup.rotation.z = slope.roll;
      c.mesh.position.set(c.x, c.y, c.z);
      c.mesh.rotation.y = c.angle;
      c.wheelSpins.forEach(w => {
        w.rotation.x += c.speed * dt * 1.1;
      });
    }

    this.resolveCarToCarCollisions();

    for (const c of this.cars) {
      c.y = getGroundHeight(c.x, c.z);
      c.mesh.position.set(c.x, c.y, c.z);
      c.mesh.rotation.y = c.angle;
      if (c === p.car) {
        p.x = c.x;
        p.y = c.y;
        p.z = c.z;
        p.angle = c.angle;
      }
    }

    for (const pd of this.peds) {
      if (pd.fleeTimer > 0) {
        pd.fleeTimer -= dt;
        pd.speed = pd.walkSpeed * 2.15;
      } else if (pd.idleTimer > 0) {
        pd.idleTimer -= dt;
        pd.speed = 0;
      } else {
        pd.speed = pd.walkSpeed;
        pd.aiTimer -= dt;
        if (pd.aiTimer <= 0) {
          if (Math.random() < 0.22) {
            pd.idleTimer = 1.8 + Math.random() * 2.8;
          } else {
            pd.targetAngle += (Math.random() - 0.5) * 1.35;
          }
          pd.aiTimer = 3.2 + Math.random() * 4.5;
        }
      }

      if (p.car && Math.abs(p.car.speed) > 12) {
        const dCar = Math.hypot(pd.x - p.car.x, pd.z - p.car.z);
        if (dCar < 9) {
          pd.fleeTimer = 2.4;
          pd.targetAngle = Math.atan2(pd.x - p.car.x, pd.z - p.car.z);
        }
      }

      const diff = Math.atan2(Math.sin(pd.targetAngle - pd.angle), Math.cos(pd.targetAngle - pd.angle));
      pd.angle += diff * Math.min(1, 5.5 * dt);

      pd.x += Math.sin(pd.angle) * pd.speed * dt;
      pd.z += Math.cos(pd.angle) * pd.speed * dt;

      const minX = pd.isBeachgoer ? BEACH_X + 3 : -305;
      const maxX = pd.isBeachgoer ? WATER_X - 7 : BEACH_X - 2;
      if (pd.x < minX || pd.x > maxX || Math.abs(pd.z) > 305 || this.resolveBuildings(pd, 0.7)) {
        pd.targetAngle += Math.PI * 0.75;
        pd.x = Math.max(minX, Math.min(maxX, pd.x));
        pd.z = Math.max(-305, Math.min(305, pd.z));
      }

      const pedRatio = pd.speed / 4.2;
      if (pedRatio > 0.05) {
        pd.stride += dt * (6.2 + pedRatio * 3.4);
      }
      animateHumanRig(pd.rig, pd.stride, pedRatio, this.worldTime, false);
      pd.rig.root.position.set(pd.x, getGroundHeight(pd.x, pd.z), pd.z);
      pd.rig.root.rotation.y = pd.angle;
    }

    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const b = this.bullets[i];
      b.x += b.vx * dt;
      b.z += b.vz * dt;
      b.life -= dt;
      b.mesh.position.set(b.x, b.y, b.z);
      if (b.life <= 0) {
        this.scene.remove(b.mesh);
        this.bullets.splice(i, 1);
        continue;
      }
      let bulletConsumed = false;
      for (let j = this.peds.length - 1; j >= 0; j--) {
        const pd = this.peds[j];
        if (Math.hypot(b.x - pd.x, b.z - pd.z) < 0.95) {
          pd.hp -= b.dmg;
          this.scene.remove(b.mesh);
          this.bullets.splice(i, 1);
          bulletConsumed = true;
          if (pd.hp <= 0) {
            this.scene.remove(pd.rig.root);
            this.peds.splice(j, 1);
            p.cash += 120;
            p.wanted = Math.min(5, p.wanted + 1);
            this.audio.playPickup();
          }
          break;
        }
      }
      if (bulletConsumed) continue;
      for (const c of this.cars) {
        if (c === p.car || c.wrecked) continue;
        if (Math.hypot(b.x - c.x, b.z - c.z) < 2.2) {
          this.applyCarCrash(c, 22, b.x, c.y + 0.5, b.z);
          this.scene.remove(b.mesh);
          this.bullets.splice(i, 1);
          break;
        }
      }
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= dt;
      if (pt.life <= 0) {
        this.scene.remove(pt.mesh);
        (pt.mesh.material as THREE.Material).dispose();
        this.particles.splice(i, 1);
        continue;
      }
      pt.vy -= pt.gravity * dt;
      pt.mesh.position.x += pt.vx * dt;
      pt.mesh.position.y = Math.max(0.08, pt.mesh.position.y + pt.vy * dt);
      pt.mesh.position.z += pt.vz * dt;
      if (pt.gravity > 0) {
        pt.mesh.rotation.x += dt * 7;
        pt.mesh.rotation.z += dt * 5;
      }
      const ratio = pt.life / pt.maxLife;
      const s = 1 + (1 - ratio) * pt.grow;
      pt.mesh.scale.setScalar(s);
      (pt.mesh.material as THREE.MeshBasicMaterial).opacity = ratio * pt.baseOpacity;
    }

    // Multi-type Florida Contract evaluation (checkpoint, speed trap, drift, nitro blitz)
    this.mission.timer -= dt;
    const liveKmh = p.car ? Math.round(Math.abs(p.car.speed) * 3.45) : 0;
    let contractWon = false;
    if (this.mission.kind === 'checkpoint') {
      const dist = Math.hypot(p.x - this.mission.x, p.z - this.mission.z);
      this.mission.progress = Math.max(0, Math.min(100, Math.round((1 - dist / 420) * 100)));
      if (dist < 10.5) contractWon = true;
    } else if (this.mission.kind === 'speed') {
      this.mission.progress = Math.min(100, Math.round((liveKmh / this.mission.targetVal) * 100));
      if (liveKmh >= this.mission.targetVal) contractWon = true;
    } else if (this.mission.kind === 'drift') {
      this.mission.progress = Math.min(100, Math.round((p.driftAccum / this.mission.targetVal) * 100));
      if (p.driftAccum >= this.mission.targetVal) contractWon = true;
    } else if (this.mission.kind === 'nitro') {
      this.mission.progress = p.nitroActive ? Math.min(100, Math.round((liveKmh / this.mission.targetVal) * 100)) : 0;
      if (p.nitroActive && liveKmh >= this.mission.targetVal) contractWon = true;
    }

    if (this.mission.timer <= 0 || contractWon) {
      if (contractWon) {
        p.cash += this.mission.reward;
        this.missionsDone += 1;
        this.audio.playMissionPass();
        this.banner = { title: 'CONTRACT COMPLETED', sub: `+$${this.mission.reward.toLocaleString()}`, timer: 2.8 };
      }
      const catalog: Array<{
        kind: 'checkpoint' | 'speed' | 'drift' | 'nitro';
        title: string;
        desc: string;
        x: number;
        z: number;
        targetVal: number;
        reward: number;
      }> = [
        { kind: 'checkpoint', title: 'Ocean Drive Hyper Run', desc: 'Blast to the golden Brickell beacon in any hypercar.', x: -168, z: -168, targetVal: 1, reward: 2500 },
        { kind: 'speed', title: 'Vice Beach Speed Trap', desc: 'Push a hypercar past 320 KM/H on Ocean Drive!', x: 252, z: 168, targetVal: 320, reward: 3000 },
        { kind: 'drift', title: 'Sunset Drift King', desc: 'Hold a continuous tire-smoking drift (Space) for 3.0s.', x: 168, z: -168, targetVal: 3.0, reward: 3200 },
        { kind: 'nitro', title: 'Coastal Nitro Blitz', desc: 'Engage Nitrous (Shift) and break 360 KM/H!', x: 252, z: -210, targetVal: 360, reward: 4000 },
        { kind: 'checkpoint', title: 'Port Leonida Express', desc: 'Deliver the package to the Port Leonida golden beacon.', x: -84, z: 168, targetVal: 1, reward: 3500 }
      ];
      const next = catalog[(this.missionsDone + (contractWon ? 0 : 1)) % catalog.length];
      this.mission = { ...next, progress: 0, timer: 95 };
      this.world.missionRing.visible = next.kind === 'checkpoint';
      this.world.missionRing.position.set(this.mission.x, 0.8, this.mission.z);
    }

    // District entry welcome toast
    const curDistrict = p.x >= BEACH_X - 2 ? 'VICE BEACH SHORELINE' : p.x >= 165 ? 'OCEAN DRIVE' : p.z > 80 ? 'PORT LEONIDA' : 'BRICKELL DOWNTOWN';
    if (curDistrict !== this.lastDistrict) {
      this.lastDistrict = curDistrict;
      if (this.banner.timer <= 0) {
        this.banner = { title: curDistrict, sub: 'STATE OF LEONIDA • FLORIDA', timer: 1.9 };
      }
    }

    // Dynamic real SpotLight headlight beam for driven hypercar at sunset/night
    const tm = TIME_PRESETS[this.timeIdx];
    const headlightOn = Boolean(p.car) && (tm.isNight || tm.elevation < 12);
    this.playerHeadlight.intensity = headlightOn ? (tm.isNight ? 42 : 16) : 0;
    if (headlightOn && p.car) {
      this.playerHeadlight.position.set(
        p.car.x + Math.sin(p.car.angle) * 2.5,
        1.15,
        p.car.z + Math.cos(p.car.angle) * 2.5
      );
      this.playerHeadlight.target.position.set(
        p.car.x + Math.sin(p.car.angle) * 28,
        0.1,
        p.car.z + Math.cos(p.car.angle) * 28
      );
    }

    // Keep real-time sun shadow frustum centered around player
    const sunDir = this.world.oceanUniforms.uSunDir.value;
    this.sunLight.position.set(p.x + sunDir.x * 160, Math.max(38, sunDir.y * 160), p.z + sunDir.z * 160);
    this.sunLight.target.position.set(p.x, 0, p.z);

    this.audio.updateAmbient(dt, 0, Math.max(0, Math.min(1, (p.x - 180) / 105)), p.wanted > 0 ? 0.55 : 0, this.worldTime);
    this.audio.updateRadio(dt);

    // Smooth GTA-style camera with dynamic Nitrous FOV & subtle speed vibration
    const speedRatio = p.car ? Math.min(1.25, Math.abs(p.car.speed) / p.car.spec.maxSpeed) : 0;
    const targetFov = p.car ? 58 + speedRatio * 15 + (p.nitroActive ? 7 : 0) : 54;
    this.camera.fov += (targetFov - this.camera.fov) * Math.min(1, 5 * dt);
    this.camera.updateProjectionMatrix();

    const yaw = p.angle + this.camOrbitYaw;
    if (this.camModeIdx === 2 && p.car) {
      const hoodPos = new THREE.Vector3(p.x + Math.sin(p.angle) * 0.65, 1.38, p.z + Math.cos(p.angle) * 0.65);
      const hoodLook = new THREE.Vector3(p.x + Math.sin(p.angle) * 28, 1.15, p.z + Math.cos(p.angle) * 28);
      this.camPos.lerp(hoodPos, Math.min(1, 22 * dt));
      this.camLook.lerp(hoodLook, Math.min(1, 22 * dt));
    } else {
      const dist = p.car
        ? (this.camModeIdx === 1 ? 10.6 : 7.8) + speedRatio * 1.4
        : this.camModeIdx === 1 ? 6.2 : 4.2;
      const height = p.car
        ? (this.camModeIdx === 1 ? 3.8 : 2.6) + this.camOrbitPitch * 4.5
        : 2.15 + this.camOrbitPitch * 2.8;
      const shoulderOffset = p.car ? 0 : 0.42;
      const desiredPos = new THREE.Vector3(
        p.x - Math.sin(yaw) * dist + Math.cos(yaw) * shoulderOffset,
        height,
        p.z - Math.cos(yaw) * dist - Math.sin(yaw) * shoulderOffset
      );
      const desiredLook = new THREE.Vector3(
        p.x + Math.sin(yaw) * 8,
        p.car ? 1.15 : 1.55,
        p.z + Math.cos(yaw) * 8
      );
      this.camPos.lerp(desiredPos, Math.min(1, 8.5 * dt));
      this.camLook.lerp(desiredLook, Math.min(1, 12 * dt));
    }
    const shake = p.nitroActive ? 0.065 : speedRatio > 0.92 ? 0.025 : 0;
    this.camera.position.set(
      this.camPos.x + (Math.random() - 0.5) * shake,
      this.camPos.y + (Math.random() - 0.5) * shake,
      this.camPos.z
    );
    this.camera.lookAt(this.camLook);
  }

  private renderMinimap(): void {
    if (!this.minimap || !this.miniCtx) return;
    const mc = this.miniCtx;
    const mw = this.minimap.width;
    const mh = this.minimap.height;
    const sc = 0.28;
    const p = this.player;

    mc.fillStyle = '#0e1422';
    mc.fillRect(0, 0, mw, mh);
    mc.save();
    mc.translate(mw * 0.5, mh * 0.5);

    mc.fillStyle = '#c5b089';
    mc.fillRect((BEACH_X - p.x) * sc, -mh, (WATER_X - BEACH_X) * sc, mh * 2);
    mc.fillStyle = '#0c6b94';
    mc.fillRect((WATER_X - p.x) * sc, -mh, mw, mh * 2);

    mc.fillStyle = '#253147';
    for (const b of this.world.buildings) {
      mc.fillRect((b.x - b.w * 0.5 - p.x) * sc, (b.z - b.d * 0.5 - p.z) * sc, b.w * sc, b.d * sc);
    }

    mc.fillStyle = '#38bdf8';
    for (const c of this.cars) {
      if (c === p.car) continue;
      mc.fillRect((c.x - p.x) * sc - 1.5, (c.z - p.z) * sc - 1.5, 3, 3);
    }

    if (this.mission.kind === 'checkpoint') {
      mc.fillStyle = '#fbbf24';
      mc.beginPath();
      mc.arc((this.mission.x - p.x) * sc, (this.mission.z - p.z) * sc, 4.5, 0, Math.PI * 2);
      mc.fill();
    }

    mc.rotate(-p.angle + Math.PI);
    mc.fillStyle = '#ff3b9a';
    mc.beginPath();
    mc.moveTo(0, -6);
    mc.lineTo(-4.2, 4.5);
    mc.lineTo(4.2, 4.5);
    mc.closePath();
    mc.fill();
    mc.restore();
  }

  private emitHud(): void {
    const p = this.player;
    const w = p.weapons[p.weaponIdx];
    const tm = TIME_PRESETS[this.timeIdx];
    const kmh = p.car ? Math.round(Math.abs(p.car.speed) * 3.45) : Math.round(Math.abs(p.speed) * 3.6);
    const speedRatio = p.car ? Math.min(1, Math.abs(p.car.speed) / p.car.spec.maxSpeed) : 0;
    const gearNum = Math.min(6, Math.max(1, Math.ceil(speedRatio * 6)));
    const rpmRatio = p.car ? Math.min(1, (speedRatio * 6 - (gearNum - 1)) * 0.8 + 0.2) : 0;
    const nearCar = !p.car ? this.findNearestCar(7.5) : null;

    let district = 'BRICKELL DOWNTOWN';
    if (p.x >= BEACH_X - 2) district = 'VICE BEACH SHORELINE';
    else if (p.x >= 165) district = 'OCEAN DRIVE';
    else if (p.z > 80) district = 'PORT LEONIDA';

    this.onHud({
      fps: Math.round(this.fpsSmooth),
      cash: p.cash,
      hp: p.hp,
      armor: p.armor,
      wanted: p.wanted,
      weaponName: w.name,
      weaponAmmo: w.ammo === Infinity ? 'INF' : String(w.ammo),
      district,
      speedKmh: kmh,
      topSpeedKmh: this.topSpeedKmh,
      rpmRatio,
      nitroPct: Math.round(p.nitro),
      nitroActive: p.nitroActive,
      underglowOn: this.underglowOn,
      radioOn: this.audio.radioOn,
      gear: p.car ? (p.car.speed < -1 ? 'R' : String(gearNum)) : 'FOOT',
      vehicleName: p.car ? p.car.spec.name : 'ON FOOT',
      vehicleCategory: p.car ? p.car.spec.category : 'OCEAN DRIVE',
      nearbyVehicle: nearCar ? nearCar.spec.name : null,
      cameraLabel: CAMERA_MODES[this.camModeIdx],
      timeLabel: tm.label,
      clock: tm.clock,
      missionTag: `CONTRACT #${this.missionsDone + 1} • ${Math.max(0, Math.ceil(this.mission.timer))}s`,
      missionTitle: this.mission.title,
      missionDesc: this.mission.desc,
      missionProgress: this.mission.progress,
      missionsDone: this.missionsDone,
      paused: this.paused,
      gameOver: this.gameOver,
      bannerTitle: this.banner.title,
      bannerSub: this.banner.sub,
      bannerVisible: this.banner.timer > 0
    });
  }

  private loop = (now: number): void => {
    this.rafId = requestAnimationFrame(this.loop);
    if (!this.lastTime) this.lastTime = now;
    const raw = (now - this.lastTime) / 1000;
    this.lastTime = now;
    const dt = Math.min(0.05, Math.max(0.001, raw));
    if (raw > 0.001) this.fpsSmooth += (Math.min(120, 1 / raw) - this.fpsSmooth) * 0.1;

    if (!this.paused && !this.gameOver) {
      this.update(dt);
    } else {
      this.worldTime += dt * 0.35;
      this.world.updateWorld(this.worldTime);
    }

    this.renderer.render(this.scene, this.camera);
    this.renderMinimap();
    this.hudEmitAccum += dt;
    if (this.hudEmitAccum >= 0.06) {
      this.hudEmitAccum = 0;
      this.emitHud();
    }
  };
}