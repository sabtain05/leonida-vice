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

const SKIN_TONES = [0xf1c7a5, 0xe0ac82, 0xc68b5e, 0x9e6642, 0x6f4329, 0xd89f78];
const SHIRT_PALETTE = [0xf8fafc, 0x0ea5e9, 0xf43f5e, 0x10b981, 0xf59e0b, 0x1e293b, 0xfb7185, 0x14b8a6, 0x6366f1, 0xfef3c7];
const PANTS_PALETTE = [0x1e293b, 0x334155, 0x475569, 0xc2b299, 0x1e3a5f, 0x292524, 0xd6d3d1];
const HAIR_PALETTE = [0x1c1917, 0x3b2618, 0x5c3d24, 0x8a643b, 0x27272a, 0xb88b4a];

export function randomFloridaAppearance(seed: number, isCop: boolean, isBeach: boolean): HumanAppearance {
  if (isCop) {
    return {
      skinColor: SKIN_TONES[seed % SKIN_TONES.length],
      shirtColor: 0x162b52,
      pantsColor: 0x0f1b33,
      shoeColor: 0x111318,
      hairColor: HAIR_PALETTE[seed % 3],
      hasSunglasses: true,
      isPolice: true,
      hasGun: true,
      heightScale: 1.02
    };
  }
  return {
    skinColor: SKIN_TONES[seed % SKIN_TONES.length],
    shirtColor: isBeach ? SHIRT_PALETTE[(seed * 3) % SHIRT_PALETTE.length] : SHIRT_PALETTE[(seed * 7) % SHIRT_PALETTE.length],
    pantsColor: isBeach ? 0x0284c7 : PANTS_PALETTE[(seed * 5) % PANTS_PALETTE.length],
    shoeColor: seed % 2 === 0 ? 0xf8fafc : 0x1e293b,
    hairColor: HAIR_PALETTE[(seed * 11) % HAIR_PALETTE.length],
    hasSunglasses: seed % 3 === 0 || isBeach,
    longHair: seed % 2 === 1,
    heightScale: 0.94 + (seed % 5) * 0.03
  };
}

export function buildHumanRig(scene: THREE.Scene, app: HumanAppearance): HumanRig {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const skinMat = new THREE.MeshStandardMaterial({ color: app.skinColor, roughness: 0.68, metalness: 0.02 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: app.shirtColor, roughness: 0.78, metalness: 0.04 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: app.pantsColor, roughness: 0.84, metalness: 0.03 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: app.shoeColor, roughness: 0.52, metalness: 0.08 });
  const hairMat = new THREE.MeshStandardMaterial({ color: app.hairColor, roughness: 0.72, metalness: 0.08 });
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0x0a0e17, metalness: 0.9, roughness: 0.08, clearcoat: 1.0 });

  const shadowDisc = new THREE.Mesh(
    new THREE.CircleGeometry(0.42, 16),
    new THREE.MeshBasicMaterial({ color: 0x05070c, transparent: true, opacity: 0.36, depthWrite: false })
  );
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.03;
  root.add(shadowDisc);

  const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.16, 0.18, 12), pantsMat);
  pelvis.position.y = 0.92;
  pelvis.scale.set(1.12, 1, 0.78);
  pelvis.castShadow = true;
  bodyPivot.add(pelvis);

  const waist = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.165, 0.24, 14), shirtMat);
  waist.position.y = 1.12;
  waist.scale.set(1.14, 1, 0.78);
  waist.castShadow = true;
  bodyPivot.add(waist);

  const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.18, 0.3, 14), shirtMat);
  chest.position.y = 1.36;
  chest.scale.set(1.18, 1, 0.76);
  chest.castShadow = true;
  bodyPivot.add(chest);

  const shoulderGeo = new THREE.SphereGeometry(0.088, 10, 10);
  for (const sx of [-0.215, 0.215]) {
    const cap = new THREE.Mesh(shoulderGeo, shirtMat);
    cap.position.set(sx, 1.44, 0);
    bodyPivot.add(cap);
  }

  if (app.isPlayer) {
    const collar = new THREE.Mesh(
      new THREE.TorusGeometry(0.082, 0.02, 8, 14),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.6 })
    );
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, 1.49, 0.01);
    bodyPivot.add(collar);
  } else if (app.isPolice) {
    const badge = new THREE.Mesh(
      new THREE.CylinderGeometry(0.032, 0.032, 0.02, 10),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.9, roughness: 0.2 })
    );
    badge.rotation.x = Math.PI / 2;
    badge.position.set(0.1, 1.38, 0.16);
    bodyPivot.add(badge);
  }

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.068, 0.12, 10), skinMat);
  neck.position.y = 1.54;
  bodyPivot.add(neck);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.68, 0);
  bodyPivot.add(headGroup);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.132, 16, 14), skinMat);
  cranium.scale.set(0.92, 1.12, 0.98);
  cranium.castShadow = true;
  headGroup.add(cranium);

  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.055, 6), skinMat);
  nose.rotation.x = Math.PI * 0.45;
  nose.position.set(0, -0.01, 0.13);
  headGroup.add(nose);

  const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.136, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.58), hairMat);
  hairCap.scale.set(0.95, 1.08, 1.02);
  hairCap.position.set(0, 0.025, -0.01);
  headGroup.add(hairCap);

  if (app.longHair) {
    const backHair = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.16, 6, 10), hairMat);
    backHair.position.set(0, -0.06, -0.085);
    headGroup.add(backHair);
  }

  if (app.isPolice) {
    const capTop = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.12, 0.07, 14), shirtMat);
    capTop.position.set(0, 0.12, 0);
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.145, 0.016, 14, 1, false, -0.9, 1.8), glassMat);
    brim.position.set(0, 0.085, 0.06);
    headGroup.add(capTop, brim);
  }

  if (app.hasSunglasses) {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.048, 0.03), glassMat);
    frame.position.set(0, 0.015, 0.118);
    headGroup.add(frame);
  }

  const makeLeg = (xOff: number): { hip: THREE.Group; knee: THREE.Group } => {
    const hip = new THREE.Group();
    hip.position.set(xOff, 0.88, 0);
    bodyPivot.add(hip);

    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.076, 0.3, 6, 10), pantsMat);
    thigh.position.y = -0.21;
    thigh.castShadow = true;
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.set(0, -0.42, 0);
    hip.add(knee);

    const calf = new THREE.Mesh(new THREE.CapsuleGeometry(0.058, 0.3, 6, 10), pantsMat);
    calf.position.y = -0.2;
    calf.castShadow = true;
    knee.add(calf);

    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.08, 0.23), shoeMat);
    shoe.position.set(0, -0.42, 0.045);
    shoe.castShadow = true;
    knee.add(shoe);

    return { hip, knee };
  };

  const makeArm = (xOff: number, withGun: boolean): { shoulder: THREE.Group; elbow: THREE.Group; gun?: THREE.Object3D } => {
    const shoulder = new THREE.Group();
    shoulder.position.set(xOff, 1.44, 0);
    bodyPivot.add(shoulder);

    const upperArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.056, 0.22, 6, 10), shirtMat);
    upperArm.position.y = -0.15;
    upperArm.castShadow = true;
    shoulder.add(upperArm);

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.3, 0);
    shoulder.add(elbow);

    const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.21, 6, 10), skinMat);
    forearm.position.y = -0.14;
    forearm.castShadow = true;
    elbow.add(forearm);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.044, 8, 8), skinMat);
    hand.position.y = -0.28;
    elbow.add(hand);

    let gun: THREE.Object3D | undefined;
    if (withGun) {
      const gunGroup = new THREE.Group();
      const gunMat = new THREE.MeshStandardMaterial({ color: 0x1e2430, metalness: 0.85, roughness: 0.28 });
      const slide = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.065, 0.26), gunMat);
      slide.position.set(0, 0.03, 0.11);
      const grip = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.1, 0.06), gunMat);
      grip.position.set(0, -0.03, 0.02);
      grip.rotation.x = 0.22;
      gunGroup.add(slide, grip);
      gunGroup.position.set(0, -0.29, 0.05);
      elbow.add(gunGroup);
      gun = gunGroup;
    }

    return { shoulder, elbow, gun };
  };

  const leftLeg = makeLeg(-0.115);
  const rightLeg = makeLeg(0.115);
  const leftArm = makeArm(-0.275, false);
  const rightArm = makeArm(0.275, Boolean(app.hasGun));

  const sc = app.heightScale ?? 1.0;
  root.scale.setScalar(sc);
  scene.add(root);

  return {
    root,
    bodyPivot,
    headGroup,
    leftHip: leftLeg.hip,
    leftKnee: leftLeg.knee,
    rightHip: rightLeg.hip,
    rightKnee: rightLeg.knee,
    leftShoulder: leftArm.shoulder,
    leftElbow: leftArm.elbow,
    rightShoulder: rightArm.shoulder,
    rightElbow: rightArm.elbow,
    gunMesh: rightArm.gun
  };
}

export function animateHumanRig(
  rig: HumanRig,
  stridePhase: number,
  speedRatio: number,
  time: number,
  aiming: boolean
): void {
  const move = Math.min(1.4, Math.max(0, speedRatio));
  if (move > 0.04) {
    const legAmp = 0.56 * Math.min(1.25, move);
    const lSwing = Math.sin(stridePhase) * legAmp;
    const rSwing = -lSwing;

    rig.leftHip.rotation.x = lSwing;
    rig.rightHip.rotation.x = rSwing;
    rig.leftKnee.rotation.x = Math.max(0, Math.cos(stridePhase)) * 0.72 * Math.min(1.2, move);
    rig.rightKnee.rotation.x = Math.max(0, -Math.cos(stridePhase)) * 0.72 * Math.min(1.2, move);

    rig.leftShoulder.rotation.x = rSwing * 0.78;
    rig.leftElbow.rotation.x = -0.25 - Math.max(0, lSwing) * 0.45;

    if (aiming) {
      rig.rightShoulder.rotation.x = -1.42;
      rig.rightElbow.rotation.x = -0.12;
    } else {
      rig.rightShoulder.rotation.x = lSwing * 0.78;
      rig.rightElbow.rotation.x = -0.25 - Math.max(0, rSwing) * 0.45;
    }

    rig.bodyPivot.position.y = Math.abs(Math.sin(stridePhase)) * 0.048 * Math.min(1.1, move);
    rig.bodyPivot.rotation.z = Math.sin(stridePhase) * 0.032 * Math.min(1.0, move);
    rig.headGroup.rotation.y = Math.sin(stridePhase * 0.5) * 0.04;
  } else {
    rig.leftHip.rotation.x *= 0.82;
    rig.rightHip.rotation.x *= 0.82;
    rig.leftKnee.rotation.x *= 0.82;
    rig.rightKnee.rotation.x *= 0.82;
    rig.leftShoulder.rotation.x *= 0.82;
    rig.leftElbow.rotation.x = -0.12;
    if (aiming) {
      rig.rightShoulder.rotation.x = -1.42;
      rig.rightElbow.rotation.x = -0.12;
    } else {
      rig.rightShoulder.rotation.x *= 0.82;
      rig.rightElbow.rotation.x = -0.12;
    }
    rig.bodyPivot.position.y = Math.sin(time * 2.2) * 0.012;
    rig.bodyPivot.rotation.z = 0;
    rig.headGroup.rotation.y = Math.sin(time * 0.7) * 0.14;
  }
}
