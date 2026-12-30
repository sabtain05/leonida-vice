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
  TIME_PRESETS,
  WATER_X
} from './world';

const WEAPONS = [
  { name: 'Street Fist', ammo: Infinity, maxAmmo: Infinity, rate: 0.34, dmg: 28, range: 4.5, pellets: 1, spread: 0.04, speed: 65 },
  { name: '9mm Tactical', ammo: 72, maxAmmo: 144, rate: 0.22, dmg: 34, range: 120, pellets: 1, spread: 0.02, speed: 195 },
