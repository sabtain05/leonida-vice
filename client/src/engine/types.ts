export interface HudSnapshot {
  fps: number;
  cash: number;
  hp: number;
  armor: number;
  wanted: number;
  weaponName: string;
  weaponAmmo: string;
  district: string;
  speedKmh: number;
  rpmRatio: number;
  gear: string;
  vehicleName: string;
  vehicleCategory: string;
  nearbyVehicle: string | null;
  cameraLabel: string;
  timeLabel: string;
  clock: string;
