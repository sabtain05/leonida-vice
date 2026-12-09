export type PresetKey = 'low' | 'balanced' | 'ultra';

export interface PresetConfig {
  label: string;
  dprCap: number;
  maxTraffic: number;
  maxPeds: number;
  maxParticles: number;
}

export interface HudSnapshot {
  fps: number;
  preset: PresetKey;
  cash: number;
  hp: number;
  armor: number;
  wanted: number;
  weaponName: string;
  weaponAmmo: string;
  district: string;
  speedKmh: number;
  gear: string;
  vehicleName: string;
  timeLabel: string;
  clock: string;
  missionTag: string;
  missionTitle: string;
  missionDesc: string;
  missionsDone: number;
  paused: boolean;
  gameOver: boolean;
  bannerTitle: string;
  bannerSub: string;
  bannerVisible: boolean;
}