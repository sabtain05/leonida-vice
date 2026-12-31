export type EngineProfile = 'v10' | 'v8' | 'suv' | 'diesel';

export class RealisticSoundEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private reverbSend: GainNode | null = null;
  private whiteBuf: AudioBuffer | null = null;
  private brownBuf: AudioBuffer | null = null;
  private engMain: OscillatorNode | null = null;
  private engSub: OscillatorNode | null = null;
  private engGrowl: OscillatorNode | null = null;
  private engFilter: BiquadFilterNode | null = null;
  private engGain: GainNode | null = null;
  private engNoiseGain: GainNode | null = null;
  private screechGain: GainNode | null = null;
  private screechFilter: BiquadFilterNode | null = null;
  private fireGain: GainNode | null = null;
  private oceanGain: GainNode | null = null;
  private sirenOsc: OscillatorNode | null = null;
  private sirenGain: GainNode | null = null;
  private nitroFilter: BiquadFilterNode | null = null;
  private nitroGain: GainNode | null = null;
  private sirenPhase = 0;
  private crackleTimer = 0;
  private popTimer = 0;
  private lastGear = 1;
  private prevThrottle = 0;
  private radioStep = 0;
  private radioTimer = 0;
  public radioOn = false;
  public muted = false;

  init(): void {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.88;
    this.master.connect(this.ctx.destination);

    const sr = this.ctx.sampleRate;
    const len = sr * 2;
    this.whiteBuf = this.ctx.createBuffer(1, len, sr);
    this.brownBuf = this.ctx.createBuffer(1, len, sr);
    const wd = this.whiteBuf.getChannelData(0);
    const bd = this.brownBuf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      wd[i] = w;
      last = (last + 0.04 * w) / 1.04;
      bd[i] = Math.max(-1, Math.min(1, last * 3.4));
    }

    const irLen = Math.floor(sr * 0.75);
    const irBuf = this.ctx.createBuffer(2, irLen, sr);
    for (let ch = 0; ch < 2; ch++) {
      const d = irBuf.getChannelData(ch);
      for (let i = 0; i < irLen; i++) {
        d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / irLen, 3.2);
      }
    }
    const convolver = this.ctx.createConvolver();
    convolver.buffer = irBuf;
    const revLP = this.ctx.createBiquadFilter();
    revLP.type = 'lowpass';
    revLP.frequency.value = 1800;
    this.reverbSend = this.ctx.createGain();
    this.reverbSend.gain.value = 0.28;
    this.reverbSend.connect(convolver);
    convolver.connect(revLP);
    revLP.connect(this.master);

    this.engMain = this.ctx.createOscillator();
    this.engMain.type = 'sawtooth';
    this.engSub = this.ctx.createOscillator();
    this.engSub.type = 'triangle';
    this.engGrowl = this.ctx.createOscillator();
    this.engGrowl.type = 'square';

    this.engFilter = this.ctx.createBiquadFilter();
    this.engFilter.type = 'lowpass';
    this.engFilter.Q.value = 2.8;
    this.engGain = this.ctx.createGain();
    this.engGain.gain.value = 0;

    const engNoise = this.ctx.createBufferSource();
    engNoise.buffer = this.brownBuf;
    engNoise.loop = true;
    const engNoiseFlt = this.ctx.createBiquadFilter();
    engNoiseFlt.type = 'bandpass';
    engNoiseFlt.frequency.value = 135;
    this.engNoiseGain = this.ctx.createGain();
    this.engNoiseGain.gain.value = 0;
    engNoise.connect(engNoiseFlt);
    engNoiseFlt.connect(this.engNoiseGain);
    this.engNoiseGain.connect(this.master);
    engNoise.start();

    const growlGain = this.ctx.createGain();
    growlGain.gain.value = 0.26;
    this.engMain.connect(this.engFilter);
    this.engSub.connect(this.engFilter);
    this.engGrowl.connect(growlGain);
    growlGain.connect(this.engFilter);
    this.engFilter.connect(this.engGain);
    this.engGain.connect(this.master);
    this.engMain.start();
    this.engSub.start();
    this.engGrowl.start();

    const sc = this.ctx.createBufferSource();
    sc.buffer = this.whiteBuf;
    sc.loop = true;
    this.screechFilter = this.ctx.createBiquadFilter();
    this.screechFilter.type = 'bandpass';
    this.screechFilter.frequency.value = 1680;
    this.screechFilter.Q.value = 8.0;
    this.screechGain = this.ctx.createGain();
    this.screechGain.gain.value = 0;
    sc.connect(this.screechFilter);
    this.screechFilter.connect(this.screechGain);
    this.screechGain.connect(this.master);
    sc.start();

    const fs = this.ctx.createBufferSource();
    fs.buffer = this.brownBuf;
    fs.loop = true;
    const ff = this.ctx.createBiquadFilter();
    ff.type = 'lowpass';
    ff.frequency.value = 340;
    this.fireGain = this.ctx.createGain();
    this.fireGain.gain.value = 0;
    fs.connect(ff);
    ff.connect(this.fireGain);
    this.fireGain.connect(this.master);
    fs.start();

    const os = this.ctx.createBufferSource();
    os.buffer = this.brownBuf;
    os.loop = true;
    const of = this.ctx.createBiquadFilter();
    of.type = 'lowpass';
    of.frequency.value = 420;
    this.oceanGain = this.ctx.createGain();
    this.oceanGain.gain.value = 0;
    os.connect(of);
    of.connect(this.oceanGain);
    this.oceanGain.connect(this.master);
    os.start();

    this.sirenOsc = this.ctx.createOscillator();
    this.sirenOsc.type = 'triangle';
    this.sirenGain = this.ctx.createGain();
    this.sirenGain.gain.value = 0;
    this.sirenOsc.connect(this.sirenGain);
    this.sirenGain.connect(this.master);
    this.sirenOsc.start();

    const ns = this.ctx.createBufferSource();
    ns.buffer = this.whiteBuf;
    ns.loop = true;
    this.nitroFilter = this.ctx.createBiquadFilter();
    this.nitroFilter.type = 'bandpass';
    this.nitroFilter.frequency.value = 920;
    this.nitroFilter.Q.value = 1.6;
    this.nitroGain = this.ctx.createGain();
    this.nitroGain.gain.value = 0;
    ns.connect(this.nitroFilter);
    this.nitroFilter.connect(this.nitroGain);
    this.nitroGain.connect(this.master);
    if (this.reverbSend) this.nitroGain.connect(this.reverbSend);
    ns.start();
  }

  setMuted(m: boolean): void {
    this.muted = m;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(m ? 0 : 0.88, this.ctx.currentTime, 0.04);
    }
  }

  private noiseBurst(buf: AudioBuffer | null, type: BiquadFilterType, freq: number, endFreq: number, q: number, dur: number, vol: number, delay = 0, echo = false): void {
    if (!this.ctx || !buf || !this.master || this.muted) return;
    const now = this.ctx.currentTime + delay;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const flt = this.ctx.createBiquadFilter();
    flt.type = type;
    flt.Q.value = q;
    flt.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) flt.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + dur);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    src.connect(flt);
    flt.connect(g);
    g.connect(this.master);
    if (echo && this.reverbSend) g.connect(this.reverbSend);
    src.start(now, Math.random(), dur + 0.02);
  }

  private tone(freq: number, endFreq: number, dur: number, type: OscillatorType, vol: number, delay = 0): void {
    if (!this.ctx || !this.master || this.muted) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + dur);
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(g);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + dur + 0.01);
  }

  updateCar(active: boolean, speedRatio: number, profile: EngineProfile, throttle: number, slip: number, gear: number, dt: number): void {
    if (!this.ctx || !this.engGain || !this.engMain || !this.engSub || !this.engGrowl || !this.engFilter || !this.engNoiseGain || !this.screechGain || !this.screechFilter) return;
    const now = this.ctx.currentTime;
    if (!active || this.muted) {
      this.engGain.gain.setTargetAtTime(0, now, 0.07);
      this.engNoiseGain.gain.setTargetAtTime(0, now, 0.07);
      this.screechGain.gain.setTargetAtTime(0, now, 0.05);
      return;
    }

    const baseMap: Record<EngineProfile, { base: number; mult: number; filter: number; subRatio: number; growlRatio: number }> = {
      v10: { base: 72, mult: 2.35, filter: 680, subRatio: 0.5, growlRatio: 1.5 },
      v8: { base: 44, mult: 1.85, filter: 420, subRatio: 0.5, growlRatio: 1.25 },
      suv: { base: 52, mult: 1.95, filter: 480, subRatio: 0.5, growlRatio: 1.5 },
      diesel: { base: 36, mult: 1.45, filter: 280, subRatio: 0.5, growlRatio: 2.0 }
    };
    const cfg = baseMap[profile];
    const ranges = [0.24, 0.48, 0.74, 1.05];
    const prev = gear > 1 ? ranges[gear - 2] : 0;
    const cur = ranges[Math.min(3, gear - 1)];
    const gearNorm = Math.max(0, Math.min(1, (speedRatio - prev * 0.72) / Math.max(0.18, cur - prev * 0.72)));

    if (gear > this.lastGear && throttle > 0.2) {
      if (profile === 'v10' || profile === 'suv') {
        this.noiseBurst(this.whiteBuf, 'bandpass', 3200, 1100, 4.2, 0.11, 0.07, 0, true);
      }
      this.tone(95, 38, 0.08, 'sine', 0.1);
    }
    this.lastGear = gear;

    if (this.prevThrottle > 0.2 && throttle <= 0.05 && speedRatio > 0.35 && (profile === 'v10' || profile === 'v8')) {
      this.popTimer = 0.08;
    }
    this.prevThrottle = throttle;
    if (this.popTimer > 0) {
      this.popTimer -= dt;
      if (this.popTimer <= 0) {
        this.noiseBurst(this.brownBuf, 'lowpass', 380, 90, 1.2, 0.07, 0.16, 0, true);
        this.noiseBurst(this.brownBuf, 'lowpass', 320, 85, 1.2, 0.06, 0.12, 0.09, true);
      }
    }

    const rpm = cfg.base * (0.85 + gearNorm * cfg.mult + (throttle > 0.1 ? 0.14 : 0));
    this.engMain.frequency.setTargetAtTime(rpm, now, 0.045);
    this.engSub.frequency.setTargetAtTime(rpm * cfg.subRatio, now, 0.045);
    this.engGrowl.frequency.setTargetAtTime(rpm * cfg.growlRatio, now, 0.045);
    this.engFilter.frequency.setTargetAtTime(160 + gearNorm * cfg.filter + (throttle > 0.1 ? 180 : 0), now, 0.05);
    this.engGain.gain.setTargetAtTime(0.055 + gearNorm * 0.048 + (throttle > 0.1 ? 0.025 : 0), now, 0.05);
    this.engNoiseGain.gain.setTargetAtTime(0.025 + speedRatio * 0.05, now, 0.06);

    this.screechFilter.frequency.setTargetAtTime(1480 + speedRatio * 720, now, 0.05);
    this.screechGain.gain.setTargetAtTime(Math.max(0, Math.min(1, slip)) * 0.095, now, 0.04);
  }

  updateAmbient(dt: number, fireProx: number, beachProx: number, copProx: number, t: number): void {
    if (!this.ctx || !this.fireGain || !this.oceanGain || !this.sirenOsc || !this.sirenGain) return;
    const now = this.ctx.currentTime;
    const fv = this.muted ? 0 : Math.max(0, Math.min(1, fireProx)) * 0.24;
    this.fireGain.gain.setTargetAtTime(fv, now, 0.08);
    if (fv > 0.015) {
      this.crackleTimer -= dt;
      if (this.crackleTimer <= 0) {
        this.crackleTimer = 0.04 + Math.random() * 0.14;
        this.noiseBurst(this.whiteBuf, 'highpass', 2200 + Math.random() * 1800, 1200, 2.4, 0.03, fv * 0.8);
      }
    }
    const ov = this.muted ? 0 : Math.max(0, Math.min(1, beachProx)) * 0.075 * (0.55 + 0.45 * Math.sin(t * 0.95));
    this.oceanGain.gain.setTargetAtTime(ov, now, 0.14);
    if (copProx > 0.02 && !this.muted) {
      this.sirenPhase += dt * 3.1;
      this.sirenOsc.frequency.setTargetAtTime(660 + (Math.sin(this.sirenPhase) * 0.5 + 0.5) * 440, now, 0.03);
      this.sirenGain.gain.setTargetAtTime(Math.min(1, copProx) * 0.065, now, 0.06);
    } else {
      this.sirenGain.gain.setTargetAtTime(0, now, 0.08);
    }
  }

  playShot(weaponIdx: number, isEnemy = false): void {
    const s = isEnemy ? 0.55 : 1.0;
    if (weaponIdx === 0) {
      this.noiseBurst(this.brownBuf, 'lowpass', 320, 90, 1, 0.09, 0.22 * s);
      this.tone(135, 42, 0.08, 'sine', 0.18 * s);
    } else if (weaponIdx === 1) {
      this.noiseBurst(this.whiteBuf, 'bandpass', 2300, 520, 1.0, 0.09, 0.42 * s, 0, true);
      this.noiseBurst(this.brownBuf, 'lowpass', 580, 100, 0.9, 0.12, 0.34 * s);
      this.tone(220, 46, 0.07, 'triangle', 0.24 * s);
      this.tone(4200, 2800, 0.025, 'sine', 0.05 * s, 0.11);
    } else if (weaponIdx === 2) {
      this.noiseBurst(this.whiteBuf, 'bandpass', 2700, 740, 1.2, 0.06, 0.28 * s, 0, true);
      this.tone(185, 56, 0.045, 'sawtooth', 0.16 * s);
      this.tone(4600, 3100, 0.02, 'sine', 0.04 * s, 0.07);
    } else {
      this.noiseBurst(this.brownBuf, 'lowpass', 420, 70, 0.8, 0.34, 0.62 * s, 0, true);
      this.noiseBurst(this.whiteBuf, 'bandpass', 1450, 260, 0.9, 0.26, 0.5 * s, 0, true);
      this.tone(150, 26, 0.24, 'sine', 0.42 * s);
      if (!isEnemy) {
        this.noiseBurst(this.whiteBuf, 'bandpass', 3200, 1800, 4.0, 0.045, 0.1, 0.22);
        this.noiseBurst(this.whiteBuf, 'bandpass', 2600, 3600, 4.5, 0.05, 0.12, 0.31);
      }
    }
  }

  playExplosion(): void {
    this.tone(105, 20, 0.72, 'sine', 0.52);
    this.noiseBurst(this.brownBuf, 'lowpass', 820, 80, 0.8, 1.2, 0.72, 0, true);
    this.noiseBurst(this.whiteBuf, 'bandpass', 1650, 210, 0.9, 0.52, 0.46, 0, true);
  }

  playCrash(intensity: number): void {
    const v = Math.max(0.15, Math.min(1, intensity));
    this.tone(115, 34, 0.18, 'triangle', 0.26 * v);
    this.noiseBurst(this.brownBuf, 'lowpass', 480, 110, 1.0, 0.22, 0.34 * v, 0, true);
    this.noiseBurst(this.whiteBuf, 'bandpass', 1900, 600, 2.2, 0.14, 0.24 * v);
  }

  playDoorSlam(enter: boolean): void {
    this.noiseBurst(this.brownBuf, 'lowpass', 260, 80, 1.2, 0.09, 0.24);
    this.tone(enter ? 95 : 120, 45, 0.07, 'sine', 0.16);
    if (enter) this.tone(68, 118, 0.18, 'sawtooth', 0.07, 0.12);
  }

  playPickup(): void {
    this.tone(587, 880, 0.11, 'sine', 0.09);
  }

  playMissionPass(): void {
    [440, 554.37, 659.25, 880].forEach((f, i) => this.tone(f, f * 1.01, 0.26, 'triangle', 0.1, i * 0.095));
  }

  updateNitro(active: boolean, speedRatio: number): void {
    if (!this.ctx || !this.nitroGain || !this.nitroFilter) return;
    const now = this.ctx.currentTime;
    const level = active && !this.muted ? 0.14 + speedRatio * 0.08 : 0;
    this.nitroGain.gain.setTargetAtTime(level, now, 0.05);
    this.nitroFilter.frequency.setTargetAtTime(740 + speedRatio * 1450, now, 0.06);
  }

  playNitroIgnition(): void {
    this.noiseBurst(this.brownBuf, 'lowpass', 520, 120, 1.1, 0.18, 0.28, 0, true);
    this.tone(180, 620, 0.22, 'sawtooth', 0.08);
  }

  playHorn(isPolice = false): void {
    if (isPolice) {
      this.tone(720, 1180, 0.14, 'triangle', 0.12);
      this.tone(1180, 720, 0.16, 'triangle', 0.12, 0.15);
      return;
    }
    this.tone(415, 412, 0.28, 'sawtooth', 0.075);
    this.tone(523, 520, 0.28, 'sawtooth', 0.065);
  }

  toggleRadio(): boolean {
    this.init();
    this.radioOn = !this.radioOn;
    return this.radioOn;
  }

  updateRadio(dt: number): void {
    if (!this.radioOn || this.muted || !this.ctx || !this.master) return;
    this.radioTimer -= dt;
    if (this.radioTimer > 0) return;
    this.radioTimer = 0.24;
    const bassNotes = [110, 110, 130.81, 146.83, 98, 98, 123.47, 130.81];
    const arpNotes = [440, 523.25, 659.25, 523.25, 392, 493.88, 587.33, 493.88];
    const idx = this.radioStep % bassNotes.length;
    this.tone(bassNotes[idx], bassNotes[idx] * 0.99, 0.2, 'sawtooth', 0.042);
    if (this.radioStep % 2 === 0) {
      this.tone(arpNotes[idx], arpNotes[idx] * 1.005, 0.18, 'triangle', 0.032);
    }
    if (this.radioStep % 4 === 0) {
      this.tone(115, 38, 0.11, 'sine', 0.075);
    } else if (this.radioStep % 4 === 2) {
      this.noiseBurst(this.whiteBuf, 'highpass', 1800, 900, 1.4, 0.08, 0.035);
    }
    this.radioStep++;
  }
}