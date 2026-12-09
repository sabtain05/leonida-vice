import { RealisticSoundEngine } from './audio';
import { HudSnapshot } from './types';

const WORLD_SIZE = 3200;
const BLOCK_SIZE = 320;
const ROAD_WIDTH = 96;
const SIDEWALK_W = 14;
const BEACH_X = 2720;
const WATER_X = 2920;

const WEAPONS = [
  { name: 'Street Fist', ammo: Infinity, maxAmmo: Infinity, rate: 0.34, dmg: 26, range: 48, pellets: 1, spread: 0.05, speed: 520, melee: true, color: '#ffffff' },
  { name: '9mm Pistol', ammo: 60, maxAmmo: 120, rate: 0.23, dmg: 32, range: 480, pellets: 1, spread: 0.035, speed: 980, melee: false, color: '#ffe599' },
  { name: 'Vice SMG', ammo: 150, maxAmmo: 300, rate: 0.085, dmg: 18, range: 440, pellets: 1, spread: 0.1, speed: 1040, melee: false, color: '#ffd166' },
  { name: 'Pump Shotgun', ammo: 32, maxAmmo: 64, rate: 0.68, dmg: 23, range: 330, pellets: 7, spread: 0.24, speed: 920, melee: false, color: '#ff9f43' }
];

const CAR_SPECS = [
  { type: 'ferrari', name: 'Grotti Italia', w: 26, h: 53, maxSpeed: 520, accel: 365, turn: 3.2, hp: 135, basePitch: 68, colors: ['#c8102e', '#f59e0b', '#f8fafc', '#18181b'] },
  { type: 'lambo', name: 'Pegassi Tempesta', w: 27, h: 54, maxSpeed: 535, accel: 375, turn: 3.25, hp: 130, basePitch: 74, colors: ['#84cc16', '#f97316', '#0ea5e9', '#eab308'] },
  { type: 'porsche', name: 'Pfister Comet', w: 25, h: 50, maxSpeed: 485, accel: 345, turn: 3.3, hp: 140, basePitch: 62, colors: ['#e2e8f0', '#1d4ed8', '#15803d', '#be123c'] },
  { type: 'muscle', name: 'Bravado Sabre V8', w: 28, h: 55, maxSpeed: 455, accel: 315, turn: 2.85, hp: 175, basePitch: 44, colors: ['#b45309', '#7f1d1d', '#0f172a', '#047857'] },
  { type: 'bmw', name: 'Ubermacht Oracle', w: 26, h: 49, maxSpeed: 390, accel: 265, turn: 2.8, hp: 150, basePitch: 52, colors: ['#334155', '#cbd5e1', '#1e3a8a', '#f8fafc'] },
  { type: 'gwagon', name: 'Benefactor Dubsta', w: 30, h: 54, maxSpeed: 350, accel: 235, turn: 2.5, hp: 230, basePitch: 42, colors: ['#18181b', '#e5e7eb', '#3f3f46'] },
  { type: 'police', name: 'VCPD Interceptor', w: 27, h: 53, maxSpeed: 480, accel: 345, turn: 3.05, hp: 190, basePitch: 58, colors: ['#0f172a'] }
];

const SERVICES = [
  { type: 'spray', name: "Pay 'n' Spray", x: 752, y: 1072, r: 44, color: '#00f0ff', cost: 200 },
  { type: 'spray', name: "Pay 'n' Spray", x: 2032, y: 2032, r: 44, color: '#00f0ff', cost: 200 },
  { type: 'ammo', name: 'Ammu-Nation', x: 1392, y: 752, r: 40, color: '#ffb800', cost: 150 },
  { type: 'ammo', name: 'Ammu-Nation', x: 1072, y: 2352, r: 40, color: '#ffb800', cost: 150 }
];

const TIME_MODES = [
  { label: 'Sunset', clock: '18:45', tint: 'rgba(255, 118, 80, 0.13)', nightAlpha: 0.34, waterShallow: '#0e8fb8', waterDeep: '#074e78', wetSand: '#b89460', shadowDx: 10, shadowDy: 8 },
  { label: 'Neon Night', clock: '23:15', tint: 'rgba(6, 10, 28, 0.50)', nightAlpha: 0.88, waterShallow: '#083254', waterDeep: '#04172b', wetSand: '#594b3b', shadowDx: 4, shadowDy: 4 },
  { label: 'Tropical Day', clock: '13:30', tint: 'rgba(255, 252, 240, 0.03)', nightAlpha: 0.0, waterShallow: '#00b4d8', waterDeep: '#0077b6', wetSand: '#c9a973', shadowDx: 6, shadowDy: 7 }
];

interface Building { x: number; y: number; w: number; h: number; z: number; wallColor: string; roofColor: string; trimColor: string; zone: string; roofFeature: string; floors: number; litSeed: number; }
interface Car { specIdx: number; type: string; name: string; x: number; y: number; vx: number; vy: number; angle: number; steerAngle: number; speed: number; braking: boolean; w: number; h: number; maxSpeed: number; accel: number; turn: number; basePitch: number; hp: number; maxHp: number; color: string; driver: 'player' | 'npc' | 'cop' | null; aiTurnCooldown: number; sirenPhase: number; missionTarget: boolean; }
interface Ped { x: number; y: number; angle: number; hp: number; isCop: boolean; shirt: string; skin: string; hair: string; speed: number; stride: number; wanderTimer: number; fireCooldown: number; fleeTimer: number; }
interface Bullet { x: number; y: number; vx: number; vy: number; dmg: number; life: number; fromPlayer: boolean; color: string; }
interface Particle { x: number; y: number; vx: number; vy: number; life: number; maxLife: number; color: string; size: number; grow: boolean; }
interface Skid { x: number; y: number; a: number; alpha: number; }
interface Casing { x: number; y: number; vx: number; vy: number; a: number; va: number; life: number; }
interface FireWreck { x: number; y: number; angle: number; w: number; h: number; life: number; smokeTimer: number; }
interface MuzzleFlash { x: number; y: number; a: number; r: number; life: number; }
interface Pickup { x: number; y: number; type: 'cash' | 'health'; val: number; life: number; }

export class LeonidaEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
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
  private width = 1280;
  private height = 720;
  private dpr = 1;
  private keys: Record<string, boolean> = {};
  private mouse = { x: 0, y: 0, down: false, wx: 0, wy: 0 };
  private cam = { x: 2592, y: 1328, zoom: 1, shake: 0 };
  private buildings: Building[] = [];
  private palms: { x: number; y: number }[] = [];
  private beachProps: { x: number; y: number; color: string }[] = [];
  private streetlights: { x: number; y: number }[] = [];
  private cars: Car[] = [];
  private peds: Ped[] = [];
  private bullets: Bullet[] = [];
  private particles: Particle[] = [];
  private skids: Skid[] = [];
  private casings: Casing[] = [];
  private fires: FireWreck[] = [];
  private muzzleFlashes: MuzzleFlash[] = [];
  private pickups: Pickup[] = [];
  private banner = { title: '', sub: '', timer: 0 };
  private mission = { type: 'deliver', title: 'Vice Beach Boost', desc: 'Steal a supercar and deliver it to Port Vice.', x: 688, y: 2608, r: 72, reward: 1500, timer: 80, step: 0, stage: 0, points: [{ x: 2608, y: 1008 }, { x: 2288, y: 368 }, { x: 1648, y: 688 }, { x: 1968, y: 1648 }, { x: 2608, y: 2288 }], targetCar: null as Car | null };
  private missionIdx = 0;
  private missionsDone = 0;
  private wantedTimer = 0;
  private policeSpawnTimer = 0;
  private serviceCooldown = 0;
  private telemetryTimer = 0;
  private textures: { asphalt: CanvasPattern | null; sidewalk: CanvasPattern | null; sand: CanvasPattern | null; roof: CanvasPattern | null } = { asphalt: null, sidewalk: null, sand: null, roof: null };

  private player = {
    x: 2592, y: 1328, vx: 0, vy: 0, angle: -Math.PI * 0.5, stride: 0,
    hp: 100, maxHp: 100, armor: 50, maxArmor: 100, cash: 500, wanted: 0,
    weaponIdx: 1, weapons: WEAPONS.map(w => ({ ...w })), fireCd: 0, car: null as Car | null
  };

  constructor(canvas: HTMLCanvasElement, onHud: (hud: HudSnapshot) => void) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false })!;
    this.onHud = onHud;
    this.patchRoundRect();
    this.buildTextures();
    this.buildCity();
    this.resetRun();
    this.resize();
  }

  public attachMinimap(el: HTMLCanvasElement | null): void {
    this.minimap = el;
    this.miniCtx = el ? el.getContext('2d') : null;
  }

  private patchRoundRect(): void {
    const proto = CanvasRenderingContext2D.prototype as unknown as { roundRect?: (x: number, y: number, w: number, h: number, r: number) => void };
    if (!proto.roundRect) {
      proto.roundRect = function (this: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
        const rad = Math.min(r, Math.abs(w) * 0.5, Math.abs(h) * 0.5);
        this.beginPath();
        this.moveTo(x + rad, y);
        this.arcTo(x + w, y, x + w, y + h, rad);
        this.arcTo(x + w, y + h, x, y + h, rad);
        this.arcTo(x, y + h, x, y, rad);
        this.arcTo(x, y, x + w, y, rad);
        this.closePath();
      };
    }
  }

  private clamp(v: number, lo: number, hi: number): number { return v < lo ? lo : v > hi ? hi : v; }
  private rand(lo: number, hi: number): number { return lo + Math.random() * (hi - lo); }
  private randInt(lo: number, hi: number): number { return Math.floor(this.rand(lo, hi + 1)); }
  private dist(ax: number, ay: number, bx: number, by: number): number { return Math.hypot(ax - bx, ay - by); }
  private dist2(ax: number, ay: number, bx: number, by: number): number { const dx = ax - bx, dy = ay - by; return dx * dx + dy * dy; }

  private buildTextures(): void {
    const makePattern = (size: number, drawFn: (g: CanvasRenderingContext2D, s: number) => void) => {
      const c = document.createElement('canvas');
      c.width = size; c.height = size;
      const g = c.getContext('2d')!;
      drawFn(g, size);
      return this.ctx.createPattern(c, 'repeat');
    };
    this.textures.asphalt = makePattern(128, (g, s) => {
      g.fillStyle = '#1e2028';
      g.fillRect(0, 0, s, s);
      for (let i = 0; i < 620; i++) {
        g.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.16)';
        g.fillRect((i * 47) % s, (i * 83 + Math.floor(i / 7) * 19) % s, 2, 2);
      }
    });
    this.textures.sidewalk = makePattern(64, (g, s) => {
      g.fillStyle = '#555b66';
      g.fillRect(0, 0, s, s);
      g.strokeStyle = 'rgba(20,24,30,0.34)';
      g.strokeRect(0.5, 0.5, s - 1, s - 1);
      for (let i = 0; i < 80; i++) {
        g.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.07)';
        g.fillRect((i * 29) % s, (i * 53) % s, 2, 2);
      }
    });
    this.textures.sand = makePattern(96, (g, s) => {
      g.fillStyle = '#dec08a';
      g.fillRect(0, 0, s, s);
      for (let i = 0; i < 420; i++) {
        g.fillStyle = i % 3 === 0 ? 'rgba(255,250,235,0.22)' : 'rgba(138,104,58,0.16)';
        g.fillRect((i * 37) % s, (i * 71) % s, 2, 2);
      }
    });
    this.textures.roof = makePattern(64, (g, s) => {
      g.fillStyle = '#383e4a';
      g.fillRect(0, 0, s, s);
      for (let i = 0; i < 100; i++) {
        g.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.1)';
        g.fillRect((i * 31) % s, (i * 59) % s, 2, 2);
      }
    });
  }

  private buildCity(): void {
    this.buildings = [];
    this.palms = [];
    this.beachProps = [];
    this.streetlights = [];
    const cols = Math.floor(BEACH_X / BLOCK_SIZE);
    const rows = Math.floor(WORLD_SIZE / BLOCK_SIZE);
    const wallStyles: Record<string, string[]> = {
      beach: ['#e8d7c5', '#f2dfd3', '#d4e2e0', '#e9dec8'],
      neon: ['#2d2738', '#33263d', '#242c3c', '#382a3d'],
      downtown: ['#2c3747', '#354254', '#26303d', '#3e4c5e'],
      port: ['#4a3f38', '#3c464f', '#4e3b31', '#38423b']
    };
    const roofStyles: Record<string, string[]> = {
      beach: ['#d6c5b3', '#ccb9a7', '#becdc9', '#d8c8ae'],
      neon: ['#383247', '#3e334c', '#30394a', '#44364a'],
      downtown: ['#3f4a5c', '#485569', '#354050', '#4d5b70'],
      port: ['#574b43', '#49535c', '#5e493e', '#465049']
    };
    const trimStyles: Record<string, string[]> = {
      beach: ['#ff7aa2', '#2ec4b6', '#f4a261', '#38bdf8'],
      neon: ['#ff2e93', '#00f0ff', '#a855f7', '#fb7185'],
      downtown: ['#64748b', '#94a3b8', '#38bdf8', '#cbd5e1'],
      port: ['#b45309', '#64748b', '#0d9488', '#9a3412']
    };
    let seed = 1337;
    const nextR = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const rx = c * BLOCK_SIZE;
        const ry = r * BLOCK_SIZE;
        this.streetlights.push({ x: rx + ROAD_WIDTH + 6, y: ry + ROAD_WIDTH + 6 });
        this.streetlights.push({ x: rx + BLOCK_SIZE - 6, y: ry + ROAD_WIDTH + 6 });

        const bx = rx + ROAD_WIDTH + SIDEWALK_W;
        const by = ry + ROAD_WIDTH + SIDEWALK_W;
        const bw = BLOCK_SIZE - ROAD_WIDTH - SIDEWALK_W * 2;
        const bh = BLOCK_SIZE - ROAD_WIDTH - SIDEWALK_W * 2;
        const cx = bx + bw * 0.5;
        const cy = by + bh * 0.5;
        if (SERVICES.some(s => this.dist(s.x, s.y, cx, cy) < 150)) continue;

        let zone = 'port';
        if (cx > 2200) zone = 'beach';
        else if (cx >= 1600 && cy < 1650) zone = 'neon';
        else if (cx < 1600 && cy < 1650) zone = 'downtown';

        const pad = 8;
        const rects = nextR() > 0.36
          ? (() => {
              const w1 = Math.floor((bw - pad * 3) * (0.43 + nextR() * 0.14));
              return [
                { x: bx + pad, y: by + pad, w: w1, h: bh - pad * 2 },
                { x: bx + pad * 2 + w1, y: by + pad, w: bw - pad * 3 - w1, h: bh - pad * 2 }
              ];
            })()
          : [{ x: bx + pad, y: by + pad, w: bw - pad * 2, h: bh - pad * 2 }];

        rects.forEach(rc => {
          const z = zone === 'downtown' ? 0.17 + nextR() * 0.18 : zone === 'neon' ? 0.12 + nextR() * 0.13 : 0.08 + nextR() * 0.09;
          const idx = Math.floor(nextR() * 4);
          const fr = nextR();
          const roofFeature = zone === 'downtown' && fr > 0.65 ? 'helipad' : zone === 'beach' && fr > 0.58 ? 'pool' : fr > 0.3 ? 'hvac' : 'skylight';
          this.buildings.push({ x: rc.x, y: rc.y, w: rc.w, h: rc.h, z, wallColor: wallStyles[zone][idx], roofColor: roofStyles[zone][idx], trimColor: trimStyles[zone][idx], zone, roofFeature, floors: Math.max(2, Math.floor(z * 26)), litSeed: Math.floor(nextR() * 1000) });
        });
      }
    }

    for (let y = 110; y < WORLD_SIZE - 110; y += 128) {
      this.palms.push({ x: BEACH_X - 16 + (y % 28) * 0.35, y });
      this.palms.push({ x: BEACH_X + 68 + ((y * 7) % 52), y: y + 36 });
    }
    const umbColors = ['#ef4444', '#0ea5e9', '#f59e0b', '#ec4899', '#10b981'];
    for (let y = 160; y < WORLD_SIZE - 160; y += 190) {
      this.beachProps.push({ x: BEACH_X + 128 + ((y * 13) % 34), y, color: umbColors[((y / 190) | 0) % umbColors.length] });
    }
  }

  private createCar(specIdx: number, x: number, y: number, angle: number, isTraffic = true): Car {
    const s = CAR_SPECS[specIdx];
    return {
      specIdx, type: s.type, name: s.name, x, y, vx: 0, vy: 0, angle, steerAngle: 0, speed: 0, braking: false,
      w: s.w, h: s.h, maxSpeed: s.maxSpeed, accel: s.accel, turn: s.turn, basePitch: s.basePitch,
      hp: s.hp, maxHp: s.hp, color: s.colors[this.randInt(0, s.colors.length - 1)],
      driver: isTraffic ? (s.type === 'police' ? 'cop' : 'npc') : null, aiTurnCooldown: 0, sirenPhase: this.rand(0, 6.28), missionTarget: false
    };
  }

  private randomRoadPoint() {
    const horiz = Math.random() < 0.5;
    const lane = Math.random() < 0.5 ? 25 : 71;
    if (horiz) {
      return { x: this.rand(140, BEACH_X - 140), y: this.randInt(0, Math.floor(WORLD_SIZE / BLOCK_SIZE) - 1) * BLOCK_SIZE + lane, angle: lane < 48 ? Math.PI : 0 };
    }
    return { x: this.randInt(0, Math.floor(BEACH_X / BLOCK_SIZE) - 1) * BLOCK_SIZE + lane, y: this.rand(140, WORLD_SIZE - 140), angle: lane < 48 ? Math.PI * 0.5 : -Math.PI * 0.5 };
  }

  private spawnTraffic(forcePolice = false): boolean {
    for (let a = 0; a < 16; a++) {
      const pt = this.randomRoadPoint();
      const d = this.dist(pt.x, pt.y, this.player.x, this.player.y);
      if (d < 460 || d > 1350) continue;
      if (this.cars.some(c => this.dist2(c.x, c.y, pt.x, pt.y) < 9500)) continue;
      const idx = forcePolice ? 6 : this.randInt(0, 5);
      this.cars.push(this.createCar(idx, pt.x, pt.y, pt.angle, true));
      return true;
    }
    return false;
  }

  private spawnPed(isCop = false, nx?: number, ny?: number): void {
    const pt = this.randomRoadPoint();
    const x = nx !== undefined ? this.clamp(nx + this.rand(-36, 36), 60, BEACH_X + 120) : pt.x + this.rand(-60, 60);
    const y = ny !== undefined ? this.clamp(ny + this.rand(-36, 36), 60, WORLD_SIZE - 60) : pt.y + this.rand(-60, 60);
    if (this.collidesBuilding(x, y, 12)) return;
    const shirts = ['#e11d48', '#0284c7', '#eab308', '#7c3aed', '#ea580c', '#059669', '#f1f5f9', '#334155'];
    const skins = ['#f3cfb3', '#e0ac84', '#c68652', '#8d5524'];
    const hairs = ['#1c1917', '#451a03', '#a16207', '#3f3f46'];
    this.peds.push({
      x, y, angle: this.rand(0, Math.PI * 2), hp: isCop ? 70 : 42, isCop,
      shirt: isCop ? '#1e3a8a' : shirts[this.randInt(0, shirts.length - 1)],
      skin: skins[this.randInt(0, skins.length - 1)],
      hair: isCop ? '#0f172a' : hairs[this.randInt(0, hairs.length - 1)],
      speed: isCop ? 132 : this.rand(50, 76), stride: this.rand(0, 6.28),
      wanderTimer: this.rand(1, 4), fireCooldown: this.rand(0.45, 1.1), fleeTimer: 0
    });
  }

  resetRun(): void {
    this.cars = [
      this.createCar(0, 2608, 1245, -Math.PI * 0.5, false),
      this.createCar(1, 2556, 1410, 0, false),
      this.createCar(3, 2510, 1280, Math.PI * 0.5, false)
    ];
    this.peds = [];
    this.bullets = [];
    this.particles = [];
    this.skids = [];
    this.casings = [];
    this.fires = [];
    this.muzzleFlashes = [];
    this.pickups = [];
    this.gameOver = false;
    this.missionsDone = 0;
    this.player = {
      x: 2592, y: 1328, vx: 0, vy: 0, angle: -Math.PI * 0.5, stride: 0,
      hp: 100, maxHp: 100, armor: 50, maxArmor: 100, cash: 500, wanted: 0,
      weaponIdx: 1, weapons: WEAPONS.map(w => ({ ...w })), fireCd: 0, car: null
    };
    for (let i = 0; i < 18; i++) this.spawnTraffic(false);
    for (let i = 0; i < 24; i++) this.spawnPed(false);
    this.cam.x = this.player.x;
    this.cam.y = this.player.y;
    this.setupMission(0);
    this.emitHud();
  }

  private setupMission(idx: number): void {
    this.missionIdx = idx % 4;
    this.cars.forEach(c => { c.missionTarget = false; });
    if (this.missionIdx === 0) {
      this.mission = { ...this.mission, type: 'deliver', title: 'Vice Beach Boost', desc: 'Steal any supercar and deliver it to Port Vice.', x: 688, y: 2608, r: 72, reward: 1500, timer: 80, targetCar: null };
    } else if (this.missionIdx === 1) {
      this.mission = { ...this.mission, type: 'race', title: 'Neon Strip Circuit', desc: 'Blast through all 5 checkpoints across Vice Beach.', step: 0, x: 2608, y: 1008, r: 68, reward: 2200, timer: 85, targetCar: null };
    } else if (this.missionIdx === 2) {
      this.mission = { ...this.mission, type: 'heist', title: 'Downtown Vault Heist', desc: 'Crack the Downtown Vault, then escape to Vice Beach.', stage: 0, x: 1008, y: 688, r: 68, reward: 3500, timer: 105, targetCar: null };
    } else {
      const target = this.createCar(5, 1328, 1968, 0, true);
      target.name = 'Syndicate Dubsta';
      target.color = '#991b1b';
      target.hp = 240; target.maxHp = 240; target.missionTarget = true;
      this.cars.push(target);
      this.mission = { ...this.mission, type: 'takedown', title: 'Syndicate Intercept', desc: 'Destroy the red Syndicate Dubsta roaming Leonida.', x: target.x, y: target.y, r: 70, reward: 2800, timer: 95, targetCar: target };
    }
  }

  start(): void {
    window.addEventListener('resize', this.resize);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    this.canvas.addEventListener('mousemove', this.onMouseMove);
    this.canvas.addEventListener('mousedown', this.onMouseDown);
    window.addEventListener('mouseup', this.onMouseUp);
    this.rafId = requestAnimationFrame(this.loop);
  }

  destroy(): void {
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.resize);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    this.canvas.removeEventListener('mousemove', this.onMouseMove);
    this.canvas.removeEventListener('mousedown', this.onMouseDown);
    window.removeEventListener('mouseup', this.onMouseUp);
  }

  setPaused(v: boolean): void {
    this.audio.init();
    if (!v && this.gameOver) {
      this.player.hp = this.player.maxHp;
      this.player.armor = 50;
      this.player.cash = Math.max(0, this.player.cash - 150);
      this.player.wanted = 0;
      this.player.x = 2592; this.player.y = 1328;
      this.player.car = null;
      this.gameOver = false;
    }
    this.paused = v;
    if (v) this.audio.updateCar(false, 0, 50, 0, 0, 1);
    this.emitHud();
  }

  cycleTime(): void { this.timeIdx = (this.timeIdx + 1) % TIME_MODES.length; this.emitHud(); }
  toggleMute(): boolean { this.audio.init(); this.audio.setMuted(!this.audio.muted); return this.audio.muted; }

  private resize = (): void => {
    const r = this.canvas.parentElement?.getBoundingClientRect();
    this.width = Math.max(320, Math.floor(r?.width || window.innerWidth));
    this.height = Math.max(240, Math.floor(r?.height || window.innerHeight));
    this.dpr = Math.min(window.devicePixelRatio || 1, 1.25);
    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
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
  private onMouseMove = (e: MouseEvent): void => { const r = this.canvas.getBoundingClientRect(); this.mouse.x = e.clientX - r.left; this.mouse.y = e.clientY - r.top; };
  private onMouseDown = (): void => { this.audio.init(); this.mouse.down = true; };
  private onMouseUp = (): void => { this.mouse.down = false; };

  private toggleVehicle(): void {
    const p = this.player;
    if (p.car) {
      const c = p.car;
      c.driver = null; c.braking = false; p.car = null;
      const ex = c.x - Math.sin(c.angle) * 34;
      const ey = c.y + Math.cos(c.angle) * 34;
      p.x = this.collidesBuilding(ex, ey, 12) ? c.x : ex;
      p.y = this.collidesBuilding(ex, ey, 12) ? c.y : ey;
      this.audio.playDoorSlam(false);
      return;
    }
    let best: Car | null = null;
    let bestD = 76;
    for (const c of this.cars) {
      const d = this.dist(p.x, p.y, c.x, c.y);
      if (d < bestD) { bestD = d; best = c; }
    }
    if (best) {
      if (best.driver === 'cop' || best.type === 'police') this.addWanted(1);
      best.driver = 'player';
      p.car = best;
      this.audio.playDoorSlam(true);
      this.banner = { title: best.name, sub: best.type === 'police' ? 'VCPD PURSUIT INTERCEPTOR' : 'ENGINE IGNITED', timer: 1.5 };
    }
  }

  private collidesBuilding(x: number, y: number, r: number): Building | null {
    for (const b of this.buildings) {
      if (x + r > b.x && x - r < b.x + b.w && y + r > b.y && y - r < b.y + b.h) return b;
    }
    return null;
  }

  private resolveBuilding(ent: { x: number; y: number }, rad: number): boolean {
    for (const b of this.buildings) {
      const cx = this.clamp(ent.x, b.x, b.x + b.w);
      const cy = this.clamp(ent.y, b.y, b.y + b.h);
      const dx = ent.x - cx;
      const dy = ent.y - cy;
      const d2 = dx * dx + dy * dy;
      if (d2 < rad * rad) {
        const d = Math.sqrt(d2) || 0.001;
        ent.x += (dx / d) * (rad - d);
        ent.y += (dy / d) * (rad - d);
        return true;
      }
    }
    return false;
  }

  private spawnParticles(x: number, y: number, count: number, color: string, speed: number, life: number, size: number, grow = false): void {
    for (let i = 0; i < count; i++) {
      if (this.particles.length >= 160) this.particles.shift();
      const ang = this.rand(0, Math.PI * 2);
      const sp = this.rand(speed * 0.25, speed);
      this.particles.push({ x, y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp - (grow ? this.rand(18, 45) : 0), life: this.rand(life * 0.55, life), maxLife: life, color, size: this.rand(size * 0.6, size), grow });
    }
  }

  private addWanted(n: number): void {
    const prev = this.player.wanted;
    this.player.wanted = this.clamp(Math.max(prev, Math.floor(prev + n)), 0, 5);
    if (n >= 1 && prev === this.player.wanted && prev < 5) this.player.wanted = prev + 1;
    this.wantedTimer = 18;
  }

  private fire(): void {
    const p = this.player;
    if (p.fireCd > 0) return;
    const w = p.weapons[p.weaponIdx];
    if (w.ammo <= 0) return;
    p.fireCd = w.rate;
    if (w.ammo !== Infinity) w.ammo -= 1;
    this.audio.playShot(p.weaponIdx, false);
    const ox = p.car ? p.car.x : p.x;
    const oy = p.car ? p.car.y : p.y;
    const aim = Math.atan2(this.mouse.wy - oy, this.mouse.wx - ox);
    if (!p.car) p.angle = aim;
    const mx = ox + Math.cos(aim) * 19;
    const my = oy + Math.sin(aim) * 19;
    for (let i = 0; i < w.pellets; i++) {
      const a = aim + this.rand(-w.spread, w.spread);
      this.bullets.push({ x: mx, y: my, vx: Math.cos(a) * w.speed, vy: Math.sin(a) * w.speed, dmg: w.dmg, life: w.range / w.speed, fromPlayer: true, color: w.color });
    }
    if (!w.melee) {
      this.muzzleFlashes.push({ x: mx, y: my, a: aim, r: p.weaponIdx === 3 ? 20 : 12, life: 0.055 });
      this.spawnParticles(mx, my, 3, 'rgba(210,210,220,0.45)', 70, 0.28, 4, true);
      if (this.casings.length >= 70) this.casings.shift();
      const ea = aim + Math.PI * 0.5 + this.rand(-0.35, 0.35);
      const sp = this.rand(55, 110);
      this.casings.push({ x: ox + Math.cos(aim) * 8, y: oy + Math.sin(aim) * 8, vx: Math.cos(ea) * sp, vy: Math.sin(ea) * sp, a: this.rand(0, 6.28), va: this.rand(-14, 14), life: 12 });
    }
    this.cam.shake = Math.min(8, this.cam.shake + (p.weaponIdx === 3 ? 5.2 : 1.7));
  }

  private explodeCar(car: Car): void {
    this.spawnParticles(car.x, car.y, 26, '#ff7b00', 280, 0.85, 10, true);
    this.spawnParticles(car.x, car.y, 18, '#fff3b0', 210, 0.55, 7, true);
    this.spawnParticles(car.x, car.y, 16, 'rgba(24,24,28,0.82)', 160, 1.35, 14, true);
    this.audio.playExplosion();
    this.cam.shake = Math.min(16, this.cam.shake + 11);
    this.fires.push({ x: car.x, y: car.y, angle: car.angle, w: car.w, h: car.h, life: 18, smokeTimer: 0 });
    this.pickups.push({ x: car.x + this.rand(-20, 20), y: car.y + this.rand(-20, 20), type: 'cash', val: 140, life: 30 });
    if (this.player.car === car) { this.player.car = null; this.damagePlayer(55); }
    this.addWanted(1);
    const idx = this.cars.indexOf(car);
    if (idx !== -1) this.cars.splice(idx, 1);
  }

  private damagePlayer(dmg: number): void {
    const p = this.player;
    if (this.gameOver) return;
    if (p.armor > 0) {
      const abs = Math.min(p.armor, dmg * 0.7);
      p.armor -= abs;
      dmg -= abs;
    }
    p.hp = Math.max(0, p.hp - dmg);
    this.cam.shake = Math.min(10, this.cam.shake + 3.5);
    if (p.hp <= 0) {
      this.gameOver = true;
      this.paused = true;
      this.audio.updateCar(false, 0, 50, 0, 0, 1);
      this.banner = { title: 'WASTED', sub: 'Hospital fee $150', timer: 4 };
    }
  }

  private getGear(ratio: number, speed: number): string {
    if (speed < -5) return 'R';
    if (ratio < 0.04) return 'N';
    if (ratio < 0.26) return '1';
    if (ratio < 0.52) return '2';
    if (ratio < 0.78) return '3';
    return '4';
  }

  private update(dt: number): void {
    const p = this.player;
    this.worldTime += dt;
    this.mouse.wx = (this.mouse.x - this.width * 0.5) / this.cam.zoom + this.cam.x;
    this.mouse.wy = (this.mouse.y - this.height * 0.5) / this.cam.zoom + this.cam.y;
    if (p.fireCd > 0) p.fireCd -= dt;
    if (this.banner.timer > 0) this.banner.timer -= dt;
    if (this.serviceCooldown > 0) this.serviceCooldown -= dt;

    let ix = 0, iy = 0;
    if (this.keys['KeyW'] || this.keys['ArrowUp']) iy -= 1;
    if (this.keys['KeyS'] || this.keys['ArrowDown']) iy += 1;
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) ix -= 1;
    if (this.keys['KeyD'] || this.keys['ArrowRight']) ix += 1;

    if (p.car) {
      const c = p.car;
      const throttle = -iy;
      const drift = Boolean(this.keys['Space']);
      c.braking = drift || (throttle < -0.05 && c.speed > 20);
      c.steerAngle += (ix * 0.45 - c.steerAngle) * Math.min(1, 14 * dt);
      c.speed = this.clamp(throttle > 0.05 ? c.speed + c.accel * throttle * dt : throttle < -0.05 ? c.speed + c.accel * 0.85 * throttle * dt : c.speed * Math.pow(0.28, dt), -c.maxSpeed * 0.42, c.maxSpeed);
      if (Math.abs(c.speed) > 10) c.angle += ix * c.turn * (drift ? 1.42 : 1) * (c.speed >= 0 ? 1 : -1) * Math.min(1, Math.abs(c.speed) / 140) * dt;

      const grip = drift ? 2.4 : 8.5;
      c.vx += (Math.cos(c.angle) * c.speed - c.vx) * Math.min(1, grip * dt);
      c.vy += (Math.sin(c.angle) * c.speed - c.vy) * Math.min(1, grip * dt);
      const fwdX = Math.cos(c.angle), fwdY = Math.sin(c.angle);
      const slip = this.clamp((Math.abs(-fwdY * c.vx + fwdX * c.vy) - 42) / 150 + (drift && Math.abs(c.speed) > 120 ? 0.55 : 0), 0, 1);

      if (slip > 0.25 && Math.abs(c.speed) > 110 && Math.random() < 0.72) {
        if (this.skids.length >= 160) this.skids.shift();
        this.skids.push({ x: c.x - fwdX * 18, y: c.y - fwdY * 18, a: c.angle, alpha: 0.48 });
        this.spawnParticles(c.x - fwdX * 20, c.y - fwdY * 20, 1, 'rgba(215,220,232,0.52)', 45, 0.42, 6, true);
      }

      c.x = this.clamp(c.x + c.vx * dt, 36, WATER_X - 24);
      c.y = this.clamp(c.y + c.vy * dt, 36, WORLD_SIZE - 36);
      if (this.resolveBuilding(c, Math.max(c.w, c.h) * 0.42)) {
        const imp = Math.hypot(c.vx, c.vy);
        if (imp > 165) { c.hp -= (imp - 140) * 0.085; this.audio.playCrash(imp / 420); this.spawnParticles(c.x, c.y, 7, '#ffd166', 160, 0.28, 3); }
        c.vx *= -0.3; c.vy *= -0.3; c.speed *= -0.3;
      }
      p.x = c.x; p.y = c.y; p.angle = c.angle;
      const sr = Math.abs(c.speed) / c.maxSpeed;
      const gStr = this.getGear(sr, c.speed);
      this.audio.updateCar(true, sr, c.basePitch, throttle, slip, gStr === 'R' || gStr === 'N' ? 1 : Number(gStr));
      if (this.mouse.down) this.fire();
      if (c.hp <= 0) this.explodeCar(c);
    } else {
      this.audio.updateCar(false, 0, 50, 0, 0, 1);
      const len = Math.hypot(ix, iy);
      const sprint = this.keys['ShiftLeft'] || this.keys['ShiftRight'] ? 1.38 : 1;
      p.vx = len > 0.05 ? (ix / len) * 165 * sprint : 0;
      p.vy = len > 0.05 ? (iy / len) * 165 * sprint : 0;
      if (len > 0.05) p.stride += dt * (sprint > 1 ? 13 : 9);
      p.x = this.clamp(p.x + p.vx * dt, 24, WATER_X - 18);
      p.y = this.clamp(p.y + p.vy * dt, 24, WORLD_SIZE - 24);
      this.resolveBuilding(p, 11);
      p.angle = Math.atan2(this.mouse.wy - p.y, this.mouse.wx - p.x);
      if (this.mouse.down || this.keys['Space']) this.fire();
    }

    for (let i = this.cars.length - 1; i >= 0; i--) {
      const c = this.cars[i];
      if (c === p.car) continue;
      if (c.driver === 'cop') {
        c.sirenPhase += dt * 11;
        const d = this.dist(p.x, p.y, c.x, c.y);
        if (p.wanted > 0 && d < 1400) {
          let diff = Math.atan2(p.y - c.y, p.x - c.x) - c.angle;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          c.angle += this.clamp(diff, -c.turn * dt, c.turn * dt);
          c.speed += ((d > 130 ? c.maxSpeed * 0.82 : 90) - c.speed) * Math.min(1, 3.2 * dt);
        } else c.speed += (160 - c.speed) * dt;
      } else if (c.driver === 'npc') {
        c.speed += ((c.missionTarget ? 210 : 155) - c.speed) * Math.min(1, 2.5 * dt);
        c.aiTurnCooldown -= dt;
        if (c.aiTurnCooldown <= 0 && ((c.x % BLOCK_SIZE) + BLOCK_SIZE) % BLOCK_SIZE < ROAD_WIDTH && ((c.y % BLOCK_SIZE) + BLOCK_SIZE) % BLOCK_SIZE < ROAD_WIDTH && Math.random() < 0.25) {
          c.angle += (Math.random() < 0.5 ? 1 : -1) * Math.PI * 0.5;
          c.aiTurnCooldown = 1.6;
        }
      } else c.speed *= Math.pow(0.18, dt);

      c.vx = Math.cos(c.angle) * c.speed;
      c.vy = Math.sin(c.angle) * c.speed;
      c.x += c.vx * dt; c.y += c.vy * dt;
      if (c.x < 50 || c.x > BEACH_X - 40 || c.y < 50 || c.y > WORLD_SIZE - 50) { c.angle += Math.PI; c.x = this.clamp(c.x, 54, BEACH_X - 44); c.y = this.clamp(c.y, 54, WORLD_SIZE - 54); }
      if (this.resolveBuilding(c, Math.max(c.w, c.h) * 0.44)) { c.angle += Math.PI * 0.5; c.speed *= 0.4; }
      if (!c.missionTarget && this.dist(c.x, c.y, p.x, p.y) > 1650) this.cars.splice(i, 1);
      else if (c.hp <= 0) this.explodeCar(c);
    }

    if (this.cars.length < 20 && Math.random() < 0.08) this.spawnTraffic(false);
    if (p.wanted > 0) {
      this.policeSpawnTimer -= dt;
      if (this.cars.filter(c => c.type === 'police').length < Math.min(5, 1 + p.wanted) && this.policeSpawnTimer <= 0) {
        if (this.spawnTraffic(true)) this.policeSpawnTimer = Math.max(2.5, 6 - p.wanted * 0.7);
      }
    }

    for (let i = this.peds.length - 1; i >= 0; i--) {
      const pd = this.peds[i];
      const d = this.dist(pd.x, pd.y, p.x, p.y);
      if (d > 1400) { this.peds.splice(i, 1); continue; }
      if (pd.isCop && p.wanted > 0 && d < 620) {
        pd.angle = Math.atan2(p.y - pd.y, p.x - pd.x);
        if (d > 140) { pd.x += Math.cos(pd.angle) * pd.speed * dt; pd.y += Math.sin(pd.angle) * pd.speed * dt; pd.stride += dt * 10; }
        pd.fireCooldown -= dt;
        if (pd.fireCooldown <= 0 && d < 370) {
          pd.fireCooldown = 0.85;
          const a = pd.angle + this.rand(-0.14, 0.14);
          this.bullets.push({ x: pd.x + Math.cos(a) * 12, y: pd.y + Math.sin(a) * 12, vx: Math.cos(a) * 580, vy: Math.sin(a) * 580, dmg: 8, life: 0.75, fromPlayer: false, color: '#ff9f43' });
          this.audio.playShot(1, true);
        }
      } else {
        pd.wanderTimer -= dt;
        if (pd.wanderTimer <= 0) { pd.angle += this.rand(-1.4, 1.4); pd.wanderTimer = this.rand(1.5, 4); }
        const sp = pd.fleeTimer > 0 ? pd.speed * 1.9 : pd.speed;
        if (pd.fleeTimer > 0) pd.fleeTimer -= dt;
        pd.x += Math.cos(pd.angle) * sp * dt; pd.y += Math.sin(pd.angle) * sp * dt;
        pd.stride += dt * 6;
      }
      pd.x = this.clamp(pd.x, 30, WATER_X - 24); pd.y = this.clamp(pd.y, 30, WORLD_SIZE - 30);
      if (this.resolveBuilding(pd, 9)) pd.angle += Math.PI * 0.6;
      if (p.car && Math.abs(p.car.speed) > 130 && this.dist2(pd.x, pd.y, p.car.x, p.car.y) < 625) {
        this.spawnParticles(pd.x, pd.y, 8, '#b91c1c', 110, 0.4, 3.5);
        this.pickups.push({ x: pd.x, y: pd.y, type: 'cash', val: 45, life: 25 });
        this.addWanted(1);
        this.peds.splice(i, 1);
      }
    }
    if (this.peds.length < 24 && Math.random() < 0.06) this.spawnPed(false);

    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const b = this.bullets[i];
      b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
      if (b.life <= 0 || this.collidesBuilding(b.x, b.y, 3)) {
        if (b.life > 0) this.audio.playRicochet();
        this.bullets.splice(i, 1);
        continue;
      }
      let hit = false;
      if (b.fromPlayer) {
        for (let j = this.peds.length - 1; j >= 0; j--) {
          const pd = this.peds[j];
          if (this.dist2(b.x, b.y, pd.x, pd.y) < 196) {
            pd.hp -= b.dmg; pd.fleeTimer = 4;
            this.spawnParticles(pd.x, pd.y, 5, '#b91c1c', 100, 0.25, 3);
            if (pd.hp <= 0) { this.pickups.push({ x: pd.x, y: pd.y, type: 'cash', val: 55, life: 25 }); this.addWanted(1); this.peds.splice(j, 1); }
            hit = true; break;
          }
        }
        if (!hit) {
          for (let j = this.cars.length - 1; j >= 0; j--) {
            const c = this.cars[j];
            if (c === p.car) continue;
            if (this.dist2(b.x, b.y, c.x, c.y) < 400) {
              c.hp -= b.dmg; this.spawnParticles(b.x, b.y, 4, '#ffbe0b', 145, 0.2, 2.5); this.audio.playRicochet();
              if (c.hp <= 0) this.explodeCar(c);
              hit = true; break;
            }
          }
        }
      } else if (this.dist2(b.x, b.y, p.x, p.y) < (p.car ? 576 : 196)) {
        if (p.car) p.car.hp -= b.dmg * 0.8; else this.damagePlayer(b.dmg);
        hit = true;
      }
      if (hit) this.bullets.splice(i, 1);
    }

    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const pk = this.pickups[i];
      pk.life -= dt;
      if (pk.life <= 0) { this.pickups.splice(i, 1); continue; }
      if (this.dist2(p.x, p.y, pk.x, pk.y) < 900) { p.cash += pk.val; this.audio.playPickup(); this.pickups.splice(i, 1); }
    }

    if (this.serviceCooldown <= 0) {
      for (const s of SERVICES) {
        if (this.dist(p.x, p.y, s.x, s.y) < s.r) {
          if (s.type === 'spray' && p.car) {
            p.cash = Math.max(0, p.cash - s.cost); p.car.hp = p.car.maxHp; p.wanted = 0; this.serviceCooldown = 4;
            this.audio.playMissionPass();
            this.banner = { title: "PAY 'N' SPRAY", sub: 'Repaired • Wanted Cleared', timer: 2.2 };
          } else if (s.type === 'ammo') {
            p.cash = Math.max(0, p.cash - s.cost); p.armor = p.maxArmor; p.hp = p.maxHp;
            p.weapons.forEach(w => { if (w.maxAmmo !== Infinity) w.ammo = w.maxAmmo; });
            this.serviceCooldown = 4; this.audio.playPickup();
            this.banner = { title: 'AMMU-NATION', sub: 'Armor & Ammo Maxed', timer: 2.2 };
          }
        }
      }
    }

    this.mission.timer -= dt;
    if (this.mission.timer <= 0) this.setupMission(this.missionIdx + 1);
    else if (this.mission.type === 'takedown' && this.mission.targetCar && !this.cars.includes(this.mission.targetCar)) {
      p.cash += this.mission.reward; this.missionsDone += 1; this.audio.playMissionPass();
      this.banner = { title: 'MISSION PASSED', sub: `+$${this.mission.reward.toLocaleString()}`, timer: 2.8 };
      this.setupMission(this.missionIdx + 1); this.syncScore();
    } else if (this.dist(p.x, p.y, this.mission.x, this.mission.y) < this.mission.r && (this.mission.type !== 'deliver' || p.car)) {
      p.cash += this.mission.reward; this.missionsDone += 1; this.audio.playMissionPass();
      this.banner = { title: 'MISSION PASSED', sub: `+$${this.mission.reward.toLocaleString()}`, timer: 2.8 };
      this.setupMission(this.missionIdx + 1); this.syncScore();
    }

    let maxFire = 0;
    for (let i = this.fires.length - 1; i >= 0; i--) {
      const f = this.fires[i];
      f.life -= dt;
      if (f.life <= 0) { this.fires.splice(i, 1); continue; }
      maxFire = Math.max(maxFire, this.clamp(1 - this.dist(f.x, f.y, p.x, p.y) / 560, 0, 1));
      f.smokeTimer -= dt;
      if (f.smokeTimer <= 0) {
        f.smokeTimer = 0.09;
        this.spawnParticles(f.x + this.rand(-12, 12), f.y + this.rand(-12, 12), 1, 'rgba(26,26,30,0.62)', 38, 1.1, 9, true);
      }
    }
    const copClose = this.cars.some(c => c.type === 'police' && this.dist(c.x, c.y, p.x, p.y) < 520);
    if (p.wanted > 0 && !copClose) {
      this.wantedTimer -= dt;
      if (this.wantedTimer <= 0) { p.wanted -= 1; this.wantedTimer = p.wanted > 0 ? 12 : 0; }
    }
    this.audio.updateAmbient(dt, maxFire, this.clamp((p.x - 2150) / 700, 0, 1), p.wanted > 0 && copClose ? 0.6 : 0, this.worldTime);

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.life -= dt;
      if (pt.grow) pt.size += dt * 4.5;
      if (pt.life <= 0) this.particles.splice(i, 1);
    }
    for (let i = this.muzzleFlashes.length - 1; i >= 0; i--) { this.muzzleFlashes[i].life -= dt; if (this.muzzleFlashes[i].life <= 0) this.muzzleFlashes.splice(i, 1); }
    for (let i = this.casings.length - 1; i >= 0; i--) { const cs = this.casings[i]; cs.x += cs.vx * dt; cs.y += cs.vy * dt; cs.vx *= 0.86; cs.vy *= 0.86; cs.a += cs.va * dt; cs.life -= dt; if (cs.life <= 0) this.casings.splice(i, 1); }
    for (let i = this.skids.length - 1; i >= 0; i--) { this.skids[i].alpha -= dt * 0.032; if (this.skids[i].alpha <= 0) this.skids.splice(i, 1); }

    const lx = p.car ? p.car.vx * 0.24 : 0;
    const ly = p.car ? p.car.vy * 0.24 : 0;
    this.cam.x += (p.x + lx - this.cam.x) * Math.min(1, 6.5 * dt);
    this.cam.y += (p.y + ly - this.cam.y) * Math.min(1, 6.5 * dt);
    this.cam.zoom += ((p.car ? this.clamp(1 - Math.abs(p.car.speed) / 1700, 0.78, 0.96) : 1.04) - this.cam.zoom) * Math.min(1, 3.2 * dt);
    if (this.cam.shake > 0) this.cam.shake = Math.max(0, this.cam.shake - dt * 24);

    this.telemetryTimer += dt;
    if (this.telemetryTimer > 5) { this.telemetryTimer = 0; this.sendTelemetry(); }
  }

  private syncScore(): void {
    const payload = { player: 'Player', cash: this.player.cash, missions: this.missionsDone };
    try {
      const saved = JSON.parse(localStorage.getItem('leonida_vice_scores') || '[]');
      saved.push({ ...payload, timestamp: new Date().toISOString() });
      localStorage.setItem('leonida_vice_scores', JSON.stringify(saved.slice(0, 20)));
    } catch {}
    const isLocal = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
    const api = import.meta.env.VITE_API_URL || (isLocal ? 'http://localhost:4000' : '');
    if (api) fetch(`${api}/api/score`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) }).catch(() => {});
  }

  private sendTelemetry(): void {
    const isLocal = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
    const url = import.meta.env.VITE_TELEMETRY_URL || (isLocal ? 'http://localhost:8080' : '');
    if (url) fetch(`${url}/telemetry`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ player: 'Player', x: this.player.x, y: this.player.y, district: this.getDistrict(), wanted: this.player.wanted, cash: this.player.cash }) }).catch(() => {});
  }

  private getDistrict(): string {
    if (this.player.x >= BEACH_X - 180) return 'VICE BEACH';
    if (this.player.x >= 1700 && this.player.y < 1700) return 'NEON STRIP';
    if (this.player.x < 1700 && this.player.y < 1700) return 'DOWNTOWN LEONIDA';
    return 'PORT VICE';
  }

  private render(): void {
    const ctx = this.ctx;
    const tMode = TIME_MODES[this.timeIdx];
    const z = this.cam.zoom;
    const sx = this.cam.shake > 0 ? this.rand(-this.cam.shake, this.cam.shake) : 0;
    const sy = this.cam.shake > 0 ? this.rand(-this.cam.shake, this.cam.shake) : 0;
    const cx = this.cam.x + sx, cy = this.cam.y + sy;

    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.fillStyle = '#14161c';
    ctx.fillRect(0, 0, this.width, this.height);
    ctx.save();
    ctx.translate(this.width * 0.5, this.height * 0.5);
    ctx.scale(z, z);
    ctx.translate(-cx, -cy);

    const vw = (this.width * 0.5) / z + 240, vh = (this.height * 0.5) / z + 240;
    const minX = cx - vw, maxX = cx + vw, minY = cy - vh, maxY = cy + vh;

    ctx.fillStyle = this.textures.sidewalk || '#525864';
    ctx.fillRect(Math.max(0, minX), Math.max(0, minY), Math.min(BEACH_X, maxX) - Math.max(0, minX), Math.min(WORLD_SIZE, maxY) - Math.max(0, minY));

    if (maxX > BEACH_X) {
      const y0 = Math.max(0, minY), yh = Math.min(WORLD_SIZE, maxY) - y0;
      ctx.fillStyle = this.textures.sand || '#dec08a';
      ctx.fillRect(BEACH_X, y0, WATER_X - BEACH_X, yh);
      ctx.fillStyle = tMode.wetSand;
      ctx.fillRect(WATER_X - 28, y0, 32, yh);
      const wg = ctx.createLinearGradient(WATER_X, 0, WATER_X + 360, 0);
      wg.addColorStop(0, tMode.waterShallow); wg.addColorStop(1, tMode.waterDeep);
      ctx.fillStyle = wg;
      ctx.fillRect(WATER_X, y0, Math.max(460, maxX - WATER_X + 240), yh);
      ctx.fillStyle = 'rgba(255,255,255,0.42)';
      ctx.fillRect(WATER_X - 4 + Math.sin(this.worldTime * 1.9) * 9, y0, 8, yh);
    }

    const sc = Math.max(0, Math.floor(minX / BLOCK_SIZE)), ec = Math.min(Math.floor(BEACH_X / BLOCK_SIZE), Math.ceil(maxX / BLOCK_SIZE));
    const sr = Math.max(0, Math.floor(minY / BLOCK_SIZE)), er = Math.min(Math.floor(WORLD_SIZE / BLOCK_SIZE), Math.ceil(maxY / BLOCK_SIZE));
    ctx.fillStyle = this.textures.asphalt || '#1e2028';
    for (let c = sc; c <= ec; c++) ctx.fillRect(c * BLOCK_SIZE, Math.max(0, minY), ROAD_WIDTH, Math.min(WORLD_SIZE, maxY) - Math.max(0, minY));
    for (let r = sr; r <= er; r++) ctx.fillRect(Math.max(0, minX), r * BLOCK_SIZE, Math.min(BEACH_X, maxX) - Math.max(0, minX), ROAD_WIDTH);

    ctx.strokeStyle = 'rgba(235,185,52,0.72)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let c = sc; c <= ec; c++) { const rx = c * BLOCK_SIZE + ROAD_WIDTH * 0.5; ctx.moveTo(rx - 2, Math.max(0, minY)); ctx.lineTo(rx - 2, Math.min(WORLD_SIZE, maxY)); ctx.moveTo(rx + 2, Math.max(0, minY)); ctx.lineTo(rx + 2, Math.min(WORLD_SIZE, maxY)); }
    for (let r = sr; r <= er; r++) { const ry = r * BLOCK_SIZE + ROAD_WIDTH * 0.5; ctx.moveTo(Math.max(0, minX), ry - 2); ctx.lineTo(Math.min(BEACH_X, maxX), ry - 2); ctx.moveTo(Math.max(0, minX), ry + 2); ctx.lineTo(Math.min(BEACH_X, maxX), ry + 2); }
    ctx.stroke();

    ctx.fillStyle = 'rgba(235,240,248,0.55)';
    for (let r = sr; r <= er; r++) for (let c = sc; c <= ec; c++) {
      const ix = c * BLOCK_SIZE, iy = r * BLOCK_SIZE;
      for (let s = 10; s < ROAD_WIDTH - 10; s += 14) { ctx.fillRect(ix + s, iy - 12, 8, 10); ctx.fillRect(ix + s, iy + ROAD_WIDTH + 2, 8, 10); ctx.fillRect(ix - 12, iy + s, 10, 8); ctx.fillRect(ix + ROAD_WIDTH + 2, iy + s, 10, 8); }
    }

    for (const s of SERVICES) {
      if (s.x < minX || s.x > maxX || s.y < minY || s.y > maxY) continue;
      ctx.fillStyle = s.type === 'spray' ? 'rgba(0,240,255,0.16)' : 'rgba(255,184,0,0.16)';
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = s.color; ctx.lineWidth = 2.5; ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.font = '800 11px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(s.name.toUpperCase(), s.x, s.y + 4);
    }

    ctx.fillStyle = 'rgba(255,184,0,0.18)';
    ctx.beginPath(); ctx.arc(this.mission.x, this.mission.y, 48 + Math.sin(this.worldTime * 5) * 5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffb800'; ctx.lineWidth = 3.5; ctx.stroke();

    for (const sk of this.skids) { ctx.save(); ctx.translate(sk.x, sk.y); ctx.rotate(sk.a); ctx.fillStyle = `rgba(8,8,10,${sk.alpha.toFixed(2)})`; ctx.fillRect(-6, -9, 12, 3); ctx.fillRect(-6, 6, 12, 3); ctx.restore(); }
    ctx.fillStyle = '#d4a72c';
    for (const cs of this.casings) { ctx.save(); ctx.translate(cs.x, cs.y); ctx.rotate(cs.a); ctx.fillRect(-2, -0.8, 4, 1.6); ctx.restore(); }

    for (const bp of this.beachProps) {
      if (bp.x < minX - 30 || bp.x > maxX + 30 || bp.y < minY - 30 || bp.y > maxY + 30) continue;
      ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.beginPath(); ctx.arc(bp.x + 5, bp.y + 5, 16, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f8fafc'; ctx.fillRect(bp.x - 18, bp.y + 10, 12, 6);
      ctx.fillStyle = bp.color; ctx.beginPath(); ctx.arc(bp.x, bp.y, 15, 0, Math.PI * 2); ctx.fill();
    }

    for (const pk of this.pickups) { ctx.fillStyle = '#16a34a'; ctx.beginPath(); ctx.arc(pk.x, pk.y, 7.5, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = '800 10px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('$', pk.x, pk.y + 3.5); }

    for (const f of this.fires) {
      ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.angle);
      ctx.fillStyle = '#18181b'; ctx.fillRect(-f.h * 0.48, -f.w * 0.48, f.h * 0.96, f.w * 0.96); ctx.restore();
      ctx.fillStyle = 'rgba(234,88,12,0.85)'; ctx.beginPath(); ctx.arc(f.x, f.y, 16 + Math.sin(this.worldTime * 22) * 3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(251,191,36,0.92)'; ctx.beginPath(); ctx.arc(f.x, f.y, 9, 0, Math.PI * 2); ctx.fill();
    }

    for (const pd of this.peds) {
      if (pd.x < minX || pd.x > maxX || pd.y < minY || pd.y > maxY) continue;
      this.drawPerson(pd.x, pd.y, pd.angle, pd.stride, pd.shirt, pd.skin, pd.hair, pd.isCop, false, tMode);
    }

    for (const c of this.cars) {
      if (c.x < minX - 80 || c.x > maxX + 80 || c.y < minY - 80 || c.y > maxY + 80) continue;
      this.drawCar(c, tMode);
    }

    if (!this.player.car) this.drawPerson(this.player.x, this.player.y, this.player.angle, this.player.stride, '#e11d48', '#f0c4a0', '#1c1917', false, true, tMode);

    for (const b of this.bullets) { ctx.strokeStyle = b.color; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(b.x - b.vx * 0.022, b.y - b.vy * 0.022); ctx.stroke(); }
    for (const mf of this.muzzleFlashes) { ctx.save(); ctx.translate(mf.x, mf.y); ctx.rotate(mf.a); ctx.fillStyle = 'rgba(255,235,160,0.9)'; ctx.beginPath(); ctx.moveTo(mf.r * 1.4, 0); ctx.lineTo(0, -mf.r * 0.45); ctx.lineTo(0, mf.r * 0.45); ctx.closePath(); ctx.fill(); ctx.restore(); }
    for (const pt of this.particles) { ctx.globalAlpha = this.clamp(pt.life / pt.maxLife, 0, 1); ctx.fillStyle = pt.color; ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2); ctx.fill(); }
    ctx.globalAlpha = 1;

    for (const b of this.buildings) {
      if (b.x + b.w < minX - 130 || b.x > maxX + 130 || b.y + b.h < minY - 130 || b.y > maxY + 130) continue;
      this.drawBuilding(b, cx, cy, tMode);
    }

    if (tMode.nightAlpha > 0.25) {
      for (const sl of this.streetlights) {
        if (sl.x < minX - 60 || sl.x > maxX + 60 || sl.y < minY - 60 || sl.y > maxY + 60) continue;
        ctx.fillStyle = `rgba(255,206,128,${(0.11 * tMode.nightAlpha).toFixed(2)})`; ctx.beginPath(); ctx.arc(sl.x, sl.y, 44, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffe8a3'; ctx.beginPath(); ctx.arc(sl.x, sl.y, 2.5, 0, Math.PI * 2); ctx.fill();
      }
    }

    for (const pl of this.palms) {
      if (pl.x < minX - 50 || pl.x > maxX + 50 || pl.y < minY - 50 || pl.y > maxY + 50) continue;
      const sway = Math.sin(this.worldTime * 1.6 + pl.y * 0.02) * 3.2;
      const tx = pl.x + (pl.x - cx) * 0.075 + sway, ty = pl.y + (pl.y - cy) * 0.075;
      ctx.strokeStyle = '#6b4226'; ctx.lineWidth = 5.5; ctx.beginPath(); ctx.moveTo(pl.x, pl.y); ctx.lineTo(tx, ty); ctx.stroke();
      for (let k = 0; k < 7; k++) {
        const ang = (k / 7) * Math.PI * 2 + sway * 0.025;
        ctx.fillStyle = k % 2 === 0 ? '#166534' : '#15803d';
        ctx.beginPath(); ctx.ellipse(tx + Math.cos(ang) * 15, ty + Math.sin(ang) * 15, 16, 4.8, ang, 0, Math.PI * 2); ctx.fill();
      }
    }

    ctx.restore();
    if (tMode.tint !== 'rgba(0, 0, 0, 0)') { ctx.fillStyle = tMode.tint; ctx.fillRect(0, 0, this.width, this.height); }
    this.renderMinimap();
  }

  private drawPerson(x: number, y: number, angle: number, stride: number, shirt: string, skin: string, hair: string, isCop: boolean, isPlayer: boolean, tMode: typeof TIME_MODES[0]): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = 'rgba(0,0,0,0.34)';
    ctx.beginPath(); ctx.ellipse(tMode.shadowDx * 0.35, tMode.shadowDy * 0.35, 8.5, 6.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.rotate(angle);
    const sw = Math.sin(stride) * 3.2;
    ctx.fillStyle = '#1e293b'; ctx.fillRect(sw - 2, -5.5, 4, 3); ctx.fillRect(-sw - 2, 2.5, 4, 3);
    ctx.fillStyle = shirt; ctx.roundRect(-5, -8.5, 10, 17, 4); ctx.fill();
    if (isPlayer) { ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 1.2; ctx.stroke(); }
    ctx.fillStyle = skin; ctx.beginPath(); ctx.arc(1.5, 0, 4.7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = hair; ctx.beginPath(); ctx.arc(0.2, 0, 4.4, Math.PI * 0.55, Math.PI * 1.45); ctx.fill();
    if (isPlayer || isCop) { ctx.fillStyle = '#334155'; ctx.fillRect(5, 1.5, 9, 2.8); }
    ctx.restore();
  }

  private drawCar(c: Car, tMode: typeof TIME_MODES[0]): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(c.angle);
    const hw = c.h * 0.5, hh = c.w * 0.5;
    if (tMode.nightAlpha > 0.12 && (c.driver || c === this.player.car)) {
      ctx.fillStyle = `rgba(255,246,210,${(0.24 * tMode.nightAlpha).toFixed(2)})`;
      ctx.beginPath(); ctx.moveTo(hw, -hh * 0.65); ctx.lineTo(hw + 145, -hh * 2.7); ctx.lineTo(hw + 145, hh * 2.7); ctx.lineTo(hw, hh * 0.65); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = 'rgba(0,0,0,0.42)';
    ctx.roundRect(-hw + tMode.shadowDx * 0.45, -hh + tMode.shadowDy * 0.45, c.h, c.w, 6); ctx.fill();
    ctx.fillStyle = '#0b0c10'; ctx.fillRect(-hw + 5, -hh - 2, 10, 3); ctx.fillRect(-hw + 5, hh - 1, 10, 3);
    ctx.fillStyle = c.color; ctx.roundRect(-hw, -hh, c.h, c.w, 6); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.roundRect(-hw + 3, -hh + 2, c.h - 6, c.w * 0.42, 4); ctx.fill();
    ctx.fillStyle = '#111827'; ctx.roundRect(-hw * 0.44, -hh + 3, c.h * 0.56, c.w - 6, 4); ctx.fill();
    ctx.fillStyle = c.color; ctx.roundRect(-hw * 0.24, -hh + 5, c.h * 0.3, c.w - 10, 3); ctx.fill();
    ctx.fillStyle = '#fef9c3'; ctx.fillRect(hw - 3, -hh + 2.5, 3, 5); ctx.fillRect(hw - 3, hh - 7.5, 3, 5);
    ctx.fillStyle = c.braking ? '#ff1e42' : '#991b1b'; ctx.fillRect(-hw, -hh + 2.5, 3, 5.5); ctx.fillRect(-hw, hh - 8, 3, 5.5);
    if (c.type === 'police') {
      ctx.fillStyle = '#f8fafc'; ctx.fillRect(-hw * 0.22, -hh + 2, c.h * 0.34, c.w - 4);
      const fl = Math.sin(c.sirenPhase) > 0;
      ctx.fillStyle = fl ? '#ff1e56' : '#00b4d8'; ctx.fillRect(-3, -hh + 4, 6, (c.w - 8) * 0.5);
      ctx.fillStyle = fl ? '#00b4d8' : '#ff1e56'; ctx.fillRect(-3, 0, 6, (c.w - 8) * 0.5);
    }
    ctx.restore();
  }

  private drawBuilding(b: Building, cx: number, cy: number, tMode: typeof TIME_MODES[0]): void {
    const ctx = this.ctx;
    const x1 = b.x, y1 = b.y, x2 = b.x + b.w, y2 = b.y + b.h, z = b.z;
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.fillRect(x1 + tMode.shadowDx * (1 + z * 4), y1 + tMode.shadowDy * (1 + z * 4), b.w, b.h);
    const rx1 = x1 + (x1 - cx) * z, ry1 = y1 + (y1 - cy) * z, rx2 = x2 + (x2 - cx) * z, ry2 = y2 + (y2 - cy) * z;
    const wall = (ax: number, ay: number, bx: number, by: number, px: number, py: number, dx: number, dy: number, shade: string) => {
      ctx.fillStyle = b.wallColor; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.lineTo(px, py); ctx.lineTo(dx, dy); ctx.closePath(); ctx.fill();
      ctx.fillStyle = shade; ctx.fill();
      const cols = Math.max(2, Math.min(6, Math.floor(this.dist(ax, ay, bx, by) / 26)));
      const rows = Math.min(5, b.floors);
      for (let f = 1; f <= rows; f++) {
        const t = f / (rows + 1);
        const lx = ax + (dx - ax) * t, ly = ay + (dy - ay) * t, rrx = bx + (px - bx) * t, rry = by + (py - by) * t;
        for (let k = 0; k < cols; k++) {
          const lit = ((b.litSeed + f * 17 + k * 31) % 7) > 2;
          ctx.strokeStyle = tMode.nightAlpha > 0.25 && lit ? 'rgba(255,226,150,0.75)' : 'rgba(15,23,42,0.45)';
          ctx.lineWidth = 2.4; ctx.beginPath();
          ctx.moveTo(lx + (rrx - lx) * ((k + 0.2) / cols), ly + (rry - ly) * ((k + 0.2) / cols));
          ctx.lineTo(lx + (rrx - lx) * ((k + 0.78) / cols), ly + (rry - ly) * ((k + 0.78) / cols)); ctx.stroke();
        }
      }
    };
    if (rx1 > x1) wall(x1, y1, x1, y2, rx1, ry2, rx1, ry1, 'rgba(0,0,0,0.22)');
    if (rx2 < x2) wall(x2, y1, x2, y2, rx2, ry2, rx2, ry1, 'rgba(0,0,0,0.34)');
    if (ry1 > y1) wall(x1, y1, x2, y1, rx2, ry1, rx1, ry1, 'rgba(255,255,255,0.06)');
    if (ry2 < y2) wall(x1, y2, x2, y2, rx2, ry2, rx1, ry2, 'rgba(0,0,0,0.28)');

    const rw = rx2 - rx1, rh = ry2 - ry1;
    ctx.fillStyle = b.roofColor; ctx.fillRect(rx1, ry1, rw, rh);
    ctx.strokeStyle = b.zone === 'neon' ? b.trimColor : 'rgba(255,255,255,0.18)';
    ctx.lineWidth = b.zone === 'neon' ? 2.2 : 1.5; ctx.strokeRect(rx1 + 1, ry1 + 1, rw - 2, rh - 2);
    if (rw > 44 && rh > 44) {
      if (b.roofFeature === 'helipad') {
        ctx.strokeStyle = '#eab308'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(rx1 + rw * 0.5, ry1 + rh * 0.5, Math.min(rw, rh) * 0.22, 0, Math.PI * 2); ctx.stroke();
      } else if (b.roofFeature === 'pool') {
        ctx.fillStyle = '#0ea5e9'; ctx.fillRect(rx1 + rw * 0.22, ry1 + rh * 0.24, rw * 0.56, rh * 0.42);
      }
    }
  }

  private renderMinimap(): void {
    if (!this.minimap || !this.miniCtx) return;
    const mc = this.miniCtx, mw = this.minimap.width, mh = this.minimap.height, sc = 0.085, p = this.player;
    mc.fillStyle = '#090c16'; mc.fillRect(0, 0, mw, mh);
    mc.save(); mc.translate(mw * 0.5, mh * 0.5);
    mc.fillStyle = '#7c6a50'; mc.fillRect((BEACH_X - p.x) * sc, -mh, (WATER_X - BEACH_X) * sc, mh * 2);
    mc.fillStyle = '#0a4a75'; mc.fillRect((WATER_X - p.x) * sc, -mh, mw, mh * 2);
    mc.fillStyle = '#252f3f';
    for (const b of this.buildings) mc.fillRect((b.x - p.x) * sc, (b.y - p.y) * sc, b.w * sc, b.h * sc);
    mc.fillStyle = '#ffb800'; mc.beginPath(); mc.arc(this.clamp((this.mission.x - p.x) * sc, -mw * 0.44, mw * 0.44), this.clamp((this.mission.y - p.y) * sc, -mh * 0.44, mh * 0.44), 4.5, 0, Math.PI * 2); mc.fill();
    mc.rotate(p.angle); mc.fillStyle = '#ff2e93'; mc.beginPath(); mc.moveTo(6, 0); mc.lineTo(-4, -4); mc.lineTo(-4, 4); mc.closePath(); mc.fill();
    mc.restore();
  }

  private emitHud(): void {
    const p = this.player, w = p.weapons[p.weaponIdx], tm = TIME_MODES[this.timeIdx];
    this.onHud({
      fps: Math.round(this.fpsSmooth), cash: p.cash, hp: p.hp, armor: p.armor, wanted: p.wanted,
      weaponName: w.name, weaponAmmo: w.ammo === Infinity ? 'INF' : String(w.ammo),
      district: this.getDistrict(),
      speedKmh: p.car ? Math.round(Math.abs(p.car.speed) * 0.46) : Math.round(Math.hypot(p.vx, p.vy) * 0.12),
      gear: p.car ? this.getGear(Math.abs(p.car.speed) / p.car.maxSpeed, p.car.speed) : 'W',
      vehicleName: p.car ? p.car.name : 'ON FOOT',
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
    const dt = this.clamp(raw, 0.001, 0.05);
    if (raw > 0.001) this.fpsSmooth += (Math.min(120, 1 / raw) - this.fpsSmooth) * 0.1;
    if (!this.paused && !this.gameOver) this.update(dt);
    this.render();
    this.emitHud();
  };
}