import * as THREE from 'three';

export interface HumanAppearance {
  skinColor: number;
  shirtColor: number;
  pantsColor: number;
  shoeColor: number;
  hairColor: number;
  hasSunglasses?: boolean;
  isPolice?: boolean;
  isPlayer?: boolean;
  longHair?: boolean;
  hasGun?: boolean;
  heightScale?: number;
}

export interface HumanRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  headGroup: THREE.Group;
  leftHip: THREE.Group;
  leftKnee: THREE.Group;
  rightHip: THREE.Group;
  rightKnee: THREE.Group;
  leftShoulder: THREE.Group;
  leftElbow: THREE.Group;
  rightShoulder: THREE.Group;
  rightElbow: THREE.Group;
  gunMesh?: THREE.Object3D;
}

export interface PedestrianEnt {
  rig: HumanRig;
  x: number;
  z: number;
  angle: number;
  targetAngle: number;
  walkSpeed: number;
  speed: number;
  hp: number;
  isCop: boolean;
  isBeachgoer: boolean;
  stride: number;
  aiTimer: number;
  fleeTimer: number;
  idleTimer: number;
}

