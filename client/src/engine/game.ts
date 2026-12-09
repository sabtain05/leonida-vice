import { RealisticSoundEngine } from './audio';
import { HudSnapshot, PresetConfig, PresetKey } from './types';

const WORLD_SIZE = 3200;
const BLOCK_SIZE = 320;
const ROAD_WIDTH = 96;
const BEACH_X = 2720;
const WATER_X = 2920;

export const PRESETS: Record<PresetKey, PresetConfig> = {
  low: { label: 'AUTO', dprCap: 1.0, maxTraffic: 16, maxPeds: 22, maxParticles: 110 },
  balanced: { label: 'BALANCED', dprCap: 1.25, maxTraffic: 22, maxPeds: 30, maxParticles: 160 },
  ultra: { label: 'ULTRA', dprCap: 1.5, maxTraffic: 28, maxPeds: 38, maxParticles: 240 }
};

const WEAPONS = [
  { name: 'Street Fist', ammo: Infinity, maxAmmo: Infinity, rate: 0.34, dmg: 26, range: 48, pellets: 1, spread: 0.05, speed: 520 },
  { name: '9mm Pistol', ammo: 60, maxAmmo: 120, rate: 0.23, dmg: 32, range: 480, pellets: 1, spread: 0.035, speed: 980 },
  { name: 'Vice SMG', ammo: 150, maxAmmo: 300, rate: 0.085, dmg: 18, range: 440, pellets: 1, spread: 0.1, speed: 1040 },
  { name: 'Pump Shotgun', ammo: 32, maxAmmo: 64, rate: 0.68, dmg: 23, range: 330, pellets: 7, spread: 0.24, speed: 920 }
];

const TIME_MODES = [
  { label: 'Sunset', clock: '18:45', tint: 'rgba(255,118,80,0.13)', nightAlpha: 0.34, water: '#0e8fb8' },
  { label: 'Neon Night', clock: '23:15', tint: 'rgba(6,10,28,0.50)', nightAlpha: 0.88, water: '#083254' },
  { label: 'Tropical Day', clock: '13:30', tint: 'rgba(0,0,0,0)', nightAlpha: 0.0, water: '#00b4d8' }
];

interface Building { x: number; y: number; w: number; h: number; z: number; wall: string; roof: string; }
interface Car { x: number; y: number; vx: number; vy: number; angle: number; speed: number; w: number; h: number; maxSpeed: number; accel: number; turn: number; hp: number; maxHp: number; color: string; name: string; isPolice: boolean; driver: 'player' | 'npc' | 'cop' | null; basePitch: number; }
interface Bullet { x: number; y: number; vx: number; vy: number; dmg: number; life: number; fromPlayer: boolean; }
interface FireWreck { x: number; y: number; angle: number; w: number; h: number; life: number; }

export class LeonidaEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private onHud: (hud: HudSnapshot) => void;
  public audio = new RealisticSoundEngine();
  private rafId = 0;
  private lastTime = 0;
  private worldTime = 0;
  private fpsSmooth = 60;
  private presetKey: PresetKey = 'low';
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
  private cars: Car[] = [];
  private bullets: Bullet[] = [];
  private fires: FireWreck[] = [];
  private banner = { title: '', sub: '', timer: 0 };
  private mission = { title: 'Vice Beach Boost', desc: 'Steal a car and drive to Port Vice.', x: 688, y: 2608, reward: 1500, timer: 80 };
  private missionsDone = 0;
  private telemetryTimer = 0;

  private player = {
    x: 2592, y: 1328, vx: 0, vy: 0, angle: -Math.PI * 0.5,
    hp: 100, armor: 50, cash: 500, wanted: 0, weaponIdx: 1,
    weapons: WEAPONS.map(w => ({ ...w })), fireCd: 0, car: null as Car | null
  };

  constructor(canvas: HTMLCanvasElement, onHud: (hud: HudSnapshot) => void) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false })!;
    this.onHud = onHud;
    this.buildCity();
    this.resetRun();
    this.resize();
  }

  private clamp(v: number, lo: number, hi: number): number { return v < lo ? lo : v > hi ? hi : v; }

  private buildCity(): void {
    this.buildings = [];
    const cols = Math.floor(BEACH_X / BLOCK_SIZE);
    const rows = Math.floor(WORLD_SIZE / BLOCK_SIZE);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const bx = c * BLOCK_SIZE + ROAD_WIDTH + 20;
        const by = r * BLOCK_SIZE + ROAD_WIDTH + 20;
        const bw = BLOCK_SIZE - ROAD_WIDTH - 40;
        const bh = BLOCK_SIZE - ROAD_WIDTH - 40;
        const isDowntown = bx < 1600 && by < 1650;
        this.buildings.push({
          x: bx, y: by, w: bw, h: bh,
          z: isDowntown ? 0.24 : 0.13,
          wall: isDowntown ? '#2d394b' : '#352742',
          roof: isDowntown ? '#415066' : '#463557'
        });
      }
    }
  }

  resetRun(): void {
    this.cars = [
      { x: 2608, y: 1245, vx: 0, vy: 0, angle: -Math.PI * 0.5, speed: 0, w: 26, h: 52, maxSpeed: 500, accel: 350, turn: 3.1, hp: 140, maxHp: 140, color: '#c1121f', name: 'Banshee GT', isPolice: false, driver: null, basePitch: 62 },
      { x: 2556, y: 1410, vx: 0, vy: 0, angle: 0, speed: 0, w: 28, h: 54, maxSpeed: 445, accel: 305, turn: 2.85, hp: 170, maxHp: 170, color: '#0077b6', name: 'Vice Sabre V8', isPolice: false, driver: null, basePitch: 44 }
    ];
    for (let i = 0; i < PRESETS[this.presetKey].maxTraffic; i++) {
      const row = i % 9;
      this.cars.push({
        x: 320 + (i * 217) % 2100, y: row * BLOCK_SIZE + 26, vx: 0, vy: 0, angle: 0, speed: 145,
        w: 26, h: 48, maxSpeed: 370, accel: 240, turn: 2.7, hp: 145, maxHp: 145,
        color: i % 5 === 0 ? '#0f172a' : '#cbd5e1', name: i % 5 === 0 ? 'VCPD Interceptor' : 'Leonida Sedan',
        isPolice: i % 5 === 0, driver: i % 5 === 0 ? 'cop' : 'npc', basePitch: 52
      });
    }
    this.bullets = [];
    this.fires = [];
    this.gameOver = false;
    this.missionsDone = 0;
    this.player = {
      x: 2592, y: 1328, vx: 0, vy: 0, angle: -Math.PI * 0.5,
      hp: 100, armor: 50, cash: 500, wanted: 0, weaponIdx: 1,
      weapons: WEAPONS.map(w => ({ ...w })), fireCd: 0, car: null
    };
    this.emitHud();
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
    this.paused = v;
    if (v) this.audio.updateCar(false, 0, 50, 0);
    this.emitHud();
  }

  setPreset(k: PresetKey): void {
    this.presetKey = k;
    this.resize();
    this.emitHud();
  }

  cycleTime(): void {
    this.timeIdx = (this.timeIdx + 1) % TIME_MODES.length;
    this.emitHud();
  }

  toggleMute(): boolean {
    this.audio.init();
    this.audio.setMuted(!this.audio.muted);
    return this.audio.muted;
  }

  toggleVehicle(): void {
    const p = this.player;
    if (p.car) {
      p.car.driver = null;
      p.x = p.car.x - Math.sin(p.car.angle) * 34;
      p.y = p.car.y + Math.cos(p.car.angle) * 34;
      p.car = null;
      return;
    }
    const found = this.cars.find(c => Math.hypot(c.x - p.x, c.y - p.y) < 76);
    if (found) {
      found.driver = 'player';
      p.car = found;
      this.banner = { title: found.name, sub: 'ENGINE IGNITED', timer: 1.5 };
    }
  }

  private resize = (): void => {
    const r = this.canvas.parentElement?.getBoundingClientRect();
    this.width = Math.max(320, Math.floor(r?.width || window.innerWidth));
    this.height = Math.max(240, Math.floor(r?.height || window.innerHeight));
    this.dpr = Math.min(window.devicePixelRatio || 1, PRESETS[this.presetKey].dprCap);
    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
  };

  private onKeyDown = (e: KeyboardEvent): void => {
    this.keys[e.code] = true;
    if (e.code === 'KeyP' || e.code === 'Escape') this.setPaused(!this.paused);
    if (this.paused) return;
    if (e.code === 'KeyE' || e.code === 'KeyF') this.toggleVehicle();
    if (e.code === 'Digit1') this.player.weaponIdx = 0;
    if (e.code === 'Digit2') this.player.weaponIdx = 1;
    if (e.code === 'Digit3') this.player.weaponIdx = 2;
    if (e.code === 'Digit4') this.player.weaponIdx = 3;
  };

  private onKeyUp = (e: KeyboardEvent): void => { this.keys[e.code] = false; };
  private onMouseMove = (e: MouseEvent): void => {
    const r = this.canvas.getBoundingClientRect();
    this.mouse.x = e.clientX - r.left;
    this.mouse.y = e.clientY - r.top;
  };
  private onMouseDown = (): void => { this.audio.init(); this.mouse.down = true; };
  private onMouseUp = (): void => { this.mouse.down = false; };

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

  private fire(): void {
    const p = this.player;
    if (p.fireCd > 0) return;
    const w = p.weapons[p.weaponIdx];
    if (w.ammo <= 0) return;
    p.fireCd = w.rate;
    if (w.ammo !== Infinity) w.ammo -= 1;
    this.audio.playShot(p.weaponIdx);
    const ox = p.car ? p.car.x : p.x;
    const oy = p.car ? p.car.y : p.y;
    const aim = Math.atan2(this.mouse.wy - oy, this.mouse.wx - ox);
    for (let i = 0; i < w.pellets; i++) {
      const a = aim + (Math.random() * 2 - 1) * w.spread;
      this.bullets.push({ x: ox + Math.cos(a) * 18, y: oy + Math.sin(a) * 18, vx: Math.cos(a) * w.speed, vy: Math.sin(a) * w.speed, dmg: w.dmg, life: w.range / w.speed, fromPlayer: true });
    }
  }

  private update(dt: number): void {
    const p = this.player;
    this.worldTime += dt;
    this.mouse.wx = (this.mouse.x - this.width * 0.5) / this.cam.zoom + this.cam.x;
    this.mouse.wy = (this.mouse.y - this.height * 0.5) / this.cam.zoom + this.cam.y;
    if (p.fireCd > 0) p.fireCd -= dt;
    if (this.banner.timer > 0) this.banner.timer -= dt;

    let ix = 0, iy = 0;
    if (this.keys['KeyW'] || this.keys['ArrowUp']) iy -= 1;
    if (this.keys['KeyS'] || this.keys['ArrowDown']) iy += 1;
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) ix -= 1;
    if (this.keys['KeyD'] || this.keys['ArrowRight']) ix += 1;

    if (p.car) {
      const c = p.car;
      const drift = Boolean(this.keys['Space']);
      const throttle = -iy;
      c.speed = this.clamp(throttle ? c.speed + c.accel * throttle * dt : c.speed * Math.pow(0.28, dt), -c.maxSpeed * 0.4, c.maxSpeed);
      if (Math.abs(c.speed) > 10) c.angle += ix * c.turn * (drift ? 1.4 : 1) * (c.speed >= 0 ? 1 : -1) * dt;
      const grip = drift ? 2.4 : 8.5;
      c.vx += (Math.cos(c.angle) * c.speed - c.vx) * Math.min(1, grip * dt);
      c.vy += (Math.sin(c.angle) * c.speed - c.vy) * Math.min(1, grip * dt);
      c.x = this.clamp(c.x + c.vx * dt, 36, WATER_X - 24);
      c.y = this.clamp(c.y + c.vy * dt, 36, WORLD_SIZE - 36);
      if (this.resolveBuilding(c, 22)) {
        if (Math.hypot(c.vx, c.vy) > 160) this.audio.playCrash(0.6);
        c.speed *= -0.3;
      }
      p.x = c.x; p.y = c.y; p.angle = c.angle;
      this.audio.updateCar(true, Math.abs(c.speed) / c.maxSpeed, c.basePitch, drift ? 0.7 : 0);
      if (this.mouse.down) this.fire();
    } else {
      this.audio.updateCar(false, 0, 50, 0);
      const len = Math.hypot(ix, iy);
      p.vx = len > 0 ? (ix / len) * 165 : 0;
      p.vy = len > 0 ? (iy / len) * 165 : 0;
      p.x = this.clamp(p.x + p.vx * dt, 24, WATER_X - 18);
      p.y = this.clamp(p.y + p.vy * dt, 24, WORLD_SIZE - 24);
      this.resolveBuilding(p, 11);
      p.angle = Math.atan2(this.mouse.wy - p.y, this.mouse.wx - p.x);
      if (this.mouse.down || this.keys['Space']) this.fire();
    }

    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const b = this.bullets[i];
      b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
      if (b.life <= 0) { this.bullets.splice(i, 1); continue; }
      for (let j = this.cars.length - 1; j >= 0; j--) {
        const c = this.cars[j];
        if (c === p.car) continue;
        if (Math.hypot(b.x - c.x, b.y - c.y) < 22) {
          c.hp -= b.dmg;
          this.bullets.splice(i, 1);
          if (c.hp <= 0) {
            this.audio.playExplosion();
            this.fires.push({ x: c.x, y: c.y, angle: c.angle, w: c.w, h: c.h, life: 16 });
            this.cars.splice(j, 1);
            p.wanted = Math.min(5, p.wanted + 1);
          }
          break;
        }
      }
    }

    for (let i = this.fires.length - 1; i >= 0; i--) {
      this.fires[i].life -= dt;
      if (this.fires[i].life <= 0) this.fires.splice(i, 1);
    }

    this.mission.timer -= dt;
    if (p.car && Math.hypot(p.x - this.mission.x, p.y - this.mission.y) < 76) {
      p.cash += this.mission.reward;
      this.missionsDone += 1;
      this.audio.playPickup();
      this.banner = { title: 'MISSION PASSED', sub: `+$${this.mission.reward.toLocaleString()}`, timer: 2.5 };
      this.mission.x = this.mission.x < 1500 ? 2560 : 688;
      this.mission.y = this.mission.y < 1500 ? 2560 : 688;
      this.mission.timer = 80;
      this.syncScore();
    }

    let fireProx = 0;
    for (const f of this.fires) fireProx = Math.max(fireProx, this.clamp(1 - Math.hypot(f.x - p.x, f.y - p.y) / 540, 0, 1));
    this.audio.updateAmbient(dt, fireProx, this.clamp((p.x - 2150) / 700, 0, 1), p.wanted > 0 ? 0.5 : 0, this.worldTime);

    this.cam.x += (p.x - this.cam.x) * Math.min(1, 6.5 * dt);
    this.cam.y += (p.y - this.cam.y) * Math.min(1, 6.5 * dt);

    this.telemetryTimer += dt;
    if (this.telemetryTimer > 5) {
      this.telemetryTimer = 0;
      this.sendTelemetry();
    }
  }

  private syncScore(): void {
    const payload = { player: 'Player', cash: this.player.cash, missions: this.missionsDone };
    try {
      const saved = JSON.parse(localStorage.getItem('leonida_vice_scores') || '[]');
      saved.push({ ...payload, timestamp: new Date().toISOString() });
      saved.sort((a: { cash: number }, b: { cash: number }) => b.cash - a.cash);
      localStorage.setItem('leonida_vice_scores', JSON.stringify(saved.slice(0, 20)));
    } catch {}

    const isLocal = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
    const apiBase = import.meta.env.VITE_API_URL || (isLocal ? 'http://localhost:4000' : '');
    if (!apiBase) return;

    fetch(`${apiBase}/api/score`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    }).catch(() => {});
  }

  private sendTelemetry(): void {
    const isLocal = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
    const telemetryBase = import.meta.env.VITE_TELEMETRY_URL || (isLocal ? 'http://localhost:8080' : '');
    if (!telemetryBase) return;

    fetch(`${telemetryBase}/telemetry`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        player: 'Player',
        x: this.player.x,
        y: this.player.y,
        district: this.getDistrict(),
        wanted: this.player.wanted,
        cash: this.player.cash
      })
    }).catch(() => {});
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
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.fillStyle = '#181a22';
    ctx.fillRect(0, 0, this.width, this.height);

    ctx.save();
    ctx.translate(this.width * 0.5, this.height * 0.5);
    ctx.scale(this.cam.zoom, this.cam.zoom);
    ctx.translate(-this.cam.x, -this.cam.y);

    ctx.fillStyle = '#4e5561';
    ctx.fillRect(0, 0, BEACH_X, WORLD_SIZE);
    ctx.fillStyle = '#dec08a';
    ctx.fillRect(BEACH_X, 0, WATER_X - BEACH_X, WORLD_SIZE);
    ctx.fillStyle = tMode.water;
    ctx.fillRect(WATER_X, 0, 600, WORLD_SIZE);

    ctx.fillStyle = '#1e2028';
    for (let x = 0; x < BEACH_X; x += BLOCK_SIZE) ctx.fillRect(x, 0, ROAD_WIDTH, WORLD_SIZE);
    for (let y = 0; y < WORLD_SIZE; y += BLOCK_SIZE) ctx.fillRect(0, y, BEACH_X, ROAD_WIDTH);

    ctx.strokeStyle = '#ffb800';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(this.mission.x, this.mission.y, 48, 0, Math.PI * 2);
    ctx.stroke();

    for (const f of this.fires) {
      ctx.fillStyle = '#ea580c';
      ctx.beginPath();
      ctx.arc(f.x, f.y, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(f.x, f.y, 9, 0, Math.PI * 2);
      ctx.fill();
    }

    for (const c of this.cars) {
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate(c.angle);
      ctx.fillStyle = c.color;
      ctx.fillRect(-c.h * 0.5, -c.w * 0.5, c.h, c.w);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(-c.h * 0.2, -c.w * 0.36, c.h * 0.45, c.w * 0.72);
      ctx.restore();
    }

    if (!this.player.car) {
      ctx.save();
      ctx.translate(this.player.x, this.player.y);
      ctx.rotate(this.player.angle);
      ctx.fillStyle = '#e11d48';
      ctx.beginPath();
      ctx.arc(0, 0, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.strokeStyle = '#ffe599';
    ctx.lineWidth = 2;
    for (const b of this.bullets) {
      ctx.beginPath();
      ctx.moveTo(b.x, b.y);
      ctx.lineTo(b.x - b.vx * 0.02, b.y - b.vy * 0.02);
      ctx.stroke();
    }

    for (const b of this.buildings) {
      const rx1 = b.x + (b.x - this.cam.x) * b.z;
      const ry1 = b.y + (b.y - this.cam.y) * b.z;
      const rx2 = b.x + b.w + (b.x + b.w - this.cam.x) * b.z;
      const ry2 = b.y + b.h + (b.y + b.h - this.cam.y) * b.z;
      ctx.fillStyle = b.wall;
      ctx.fillRect(b.x, b.y, b.w, b.h);
      ctx.fillStyle = b.roof;
      ctx.fillRect(rx1, ry1, rx2 - rx1, ry2 - ry1);
      ctx.strokeStyle = 'rgba(255,255,255,0.2)';
      ctx.strokeRect(rx1, ry1, rx2 - rx1, ry2 - ry1);
    }

    ctx.restore();
    if (tMode.tint !== 'rgba(0,0,0,0)') {
      ctx.fillStyle = tMode.tint;
      ctx.fillRect(0, 0, this.width, this.height);
    }
  }

  private emitHud(): void {
    const p = this.player;
    const w = p.weapons[p.weaponIdx];
    const tMode = TIME_MODES[this.timeIdx];
    this.onHud({
      fps: Math.round(this.fpsSmooth),
      preset: this.presetKey,
      cash: p.cash,
      hp: p.hp,
      armor: p.armor,
      wanted: p.wanted,
      weaponName: w.name,
      weaponAmmo: w.ammo === Infinity ? 'INF' : String(w.ammo),
      district: this.getDistrict(),
      speedKmh: p.car ? Math.round(Math.abs(p.car.speed) * 0.46) : 0,
      gear: p.car ? (p.car.speed < -5 ? 'R' : String(Math.min(4, Math.max(1, Math.ceil((Math.abs(p.car.speed) / p.car.maxSpeed) * 4))))) : 'W',
      vehicleName: p.car ? p.car.name : 'ON FOOT',
      timeLabel: tMode.label,
      clock: tMode.clock,
      missionTag: `CONTRACT #${this.missionsDone + 1} • ${Math.max(0, Math.ceil(this.mission.timer))}s`,
      missionTitle: this.mission.title,
      missionDesc: this.mission.desc,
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
    const dt = this.clamp(raw, 0.001, 0.05);
    if (raw > 0.001) this.fpsSmooth += (Math.min(120, 1 / raw) - this.fpsSmooth) * 0.1;
    if (!this.paused && !this.gameOver) this.update(dt);
    this.render();
    this.emitHud();
  };
}