export class RealisticSoundEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private whiteBuf: AudioBuffer | null = null;
  private brownBuf: AudioBuffer | null = null;
  private engMain: OscillatorNode | null = null;
  private engSub: OscillatorNode | null = null;
  private engFilter: BiquadFilterNode | null = null;
  private engGain: GainNode | null = null;
  private screechGain: GainNode | null = null;
  private fireGain: GainNode | null = null;
  private oceanGain: GainNode | null = null;
  private sirenOsc: OscillatorNode | null = null;
  private sirenGain: GainNode | null = null;
  private sirenPhase = 0;
  private crackleTimer = 0;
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
    this.master.gain.value = this.muted ? 0 : 0.85;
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

    this.engMain = this.ctx.createOscillator();
    this.engMain.type = 'sawtooth';
    this.engSub = this.ctx.createOscillator();
    this.engSub.type = 'triangle';
    this.engFilter = this.ctx.createBiquadFilter();
    this.engFilter.type = 'lowpass';
    this.engFilter.Q.value = 2.2;
    this.engGain = this.ctx.createGain();
    this.engGain.gain.value = 0;
    this.engMain.connect(this.engFilter);
    this.engSub.connect(this.engFilter);
    this.engFilter.connect(this.engGain);
    this.engGain.connect(this.master);
    this.engMain.start();
    this.engSub.start();

    const sc = this.ctx.createBufferSource();
    sc.buffer = this.whiteBuf;
    sc.loop = true;
    const sf = this.ctx.createBiquadFilter();
    sf.type = 'bandpass';
    sf.frequency.value = 1650;
    sf.Q.value = 7.5;
    this.screechGain = this.ctx.createGain();
    this.screechGain.gain.value = 0;
    sc.connect(sf);
    sf.connect(this.screechGain);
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
  }

  setMuted(m: boolean): void {
    this.muted = m;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(m ? 0 : 0.85, this.ctx.currentTime, 0.04);
    }
  }

  private noiseBurst(buf: AudioBuffer | null, type: BiquadFilterType, freq: number, endFreq: number, q: number, dur: number, vol: number, delay = 0): void {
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

  updateCar(active: boolean, speedRatio: number, basePitch: number, slip: number): void {
    if (!this.ctx || !this.engGain || !this.engMain || !this.engSub || !this.engFilter || !this.screechGain) return;
    const now = this.ctx.currentTime;
    if (!active || this.muted) {
      this.engGain.gain.setTargetAtTime(0, now, 0.07);
      this.screechGain.gain.setTargetAtTime(0, now, 0.05);
      return;
    }
    const rpm = basePitch * (0.9 + (speedRatio % 0.34) * 4.5 + speedRatio * 0.8);
    this.engMain.frequency.setTargetAtTime(rpm, now, 0.045);
    this.engSub.frequency.setTargetAtTime(rpm * 0.5, now, 0.045);
    this.engFilter.frequency.setTargetAtTime(180 + speedRatio * 560, now, 0.05);
    this.engGain.gain.setTargetAtTime(0.055 + speedRatio * 0.05, now, 0.05);
    this.screechGain.gain.setTargetAtTime(Math.max(0, Math.min(1, slip)) * 0.09, now, 0.04);
  }

  updateAmbient(dt: number, fireProx: number, beachProx: number, copProx: number, t: number): void {
    if (!this.ctx || !this.fireGain || !this.oceanGain || !this.sirenOsc || !this.sirenGain) return;
    const now = this.ctx.currentTime;
    const fv = this.muted ? 0 : Math.max(0, Math.min(1, fireProx)) * 0.22;
    this.fireGain.gain.setTargetAtTime(fv, now, 0.08);
    if (fv > 0.02) {
      this.crackleTimer -= dt;
      if (this.crackleTimer <= 0) {
        this.crackleTimer = 0.05 + Math.random() * 0.14;
        this.noiseBurst(this.whiteBuf, 'highpass', 2400, 1400, 2.4, 0.03, fv * 0.7);
      }
    }
    const ov = this.muted ? 0 : Math.max(0, Math.min(1, beachProx)) * 0.07 * (0.55 + 0.45 * Math.sin(t));
    this.oceanGain.gain.setTargetAtTime(ov, now, 0.12);
    if (copProx > 0.02 && !this.muted) {
      this.sirenPhase += dt * 3.1;
      this.sirenOsc.frequency.setTargetAtTime(660 + (Math.sin(this.sirenPhase) * 0.5 + 0.5) * 440, now, 0.03);
      this.sirenGain.gain.setTargetAtTime(Math.min(1, copProx) * 0.06, now, 0.06);
    } else {
      this.sirenGain.gain.setTargetAtTime(0, now, 0.08);
    }
  }

  playShot(weaponIdx: number): void {
    if (weaponIdx === 0) {
      this.noiseBurst(this.brownBuf, 'lowpass', 300, 90, 1, 0.08, 0.2);
      this.tone(130, 42, 0.08, 'sine', 0.16);
    } else if (weaponIdx === 1) {
      this.noiseBurst(this.whiteBuf, 'bandpass', 2100, 520, 1.1, 0.085, 0.34);
      this.tone(210, 48, 0.065, 'triangle', 0.22);
      this.noiseBurst(this.whiteBuf, 'bandpass', 1100, 420, 0.8, 0.1, 0.06, 0.09);
    } else if (weaponIdx === 2) {
      this.noiseBurst(this.whiteBuf, 'bandpass', 2600, 720, 1.3, 0.055, 0.24);
      this.tone(175, 58, 0.045, 'sawtooth', 0.14);
    } else {
      this.noiseBurst(this.brownBuf, 'lowpass', 420, 75, 0.8, 0.32, 0.55);
      this.noiseBurst(this.whiteBuf, 'bandpass', 1350, 280, 0.9, 0.24, 0.44);
      this.tone(145, 28, 0.22, 'sine', 0.38);
      this.noiseBurst(this.whiteBuf, 'bandpass', 3200, 1800, 4.0, 0.045, 0.09, 0.22);
      this.noiseBurst(this.whiteBuf, 'bandpass', 2600, 3600, 4.5, 0.05, 0.11, 0.31);
    }
  }

  playExplosion(): void {
    this.tone(105, 22, 0.65, 'sine', 0.48);
    this.noiseBurst(this.brownBuf, 'lowpass', 780, 85, 0.8, 1.15, 0.65);
    this.noiseBurst(this.whiteBuf, 'bandpass', 1600, 220, 0.9, 0.48, 0.42);
  }

  playCrash(intensity: number): void {
    const v = Math.max(0.15, Math.min(1, intensity));
    this.tone(115, 34, 0.18, 'triangle', 0.24 * v);
    this.noiseBurst(this.brownBuf, 'lowpass', 480, 110, 1.0, 0.22, 0.32 * v);
  }

  playPickup(): void {
    this.tone(587, 880, 0.11, 'sine', 0.09);
  }
}