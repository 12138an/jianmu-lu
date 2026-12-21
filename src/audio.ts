/**
 * 全部音效由 Web Audio 实时合成，不加载任何外部音频文件。
 * 首次用户手势后解锁；页面不可交互时声音会静默跳过，避免排队后在解锁瞬间一起爆响。
 */

type AudioContextCtor = new (options?: AudioContextOptions) => AudioContext;

const PENTATONIC = [
  261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66,
];

class AudioEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private ambientStarted = false;
  private enabled = true;

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!this.ctx || !this.master) return;
    const t = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(t);
    this.master.gain.setTargetAtTime(enabled ? 0.62 : 0.0001, t, 0.04);
  }

  public unlock(): void {
    const ctx = this.ensure();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }
    this.startAmbience(ctx);
  }

  public playChop(crit: boolean, automatic = false): void {
    const ctx = this.runningContext();
    if (!ctx) return;
    const t = ctx.currentTime + 0.004;
    const volume = automatic ? 0.62 : 0.9;
    this.tone(ctx, 138, 'sine', t, 0.16, 0.2 * volume, 58);
    this.tone(ctx, 230, 'triangle', t, 0.075, 0.045 * volume, 140);
    this.noiseBurst(ctx, t, 0.06, 0.11 * volume, 'bandpass', 900, 1.2);
    if (crit) {
      this.tone(ctx, 880, 'triangle', t + 0.015, 0.22, 0.055, 760);
      this.tone(ctx, 1318.5, 'sine', t + 0.03, 0.2, 0.022, 1174.66);
      this.noiseBurst(ctx, t, 0.09, 0.045, 'highpass', 2400, 0.7);
    }
  }

  public playDrop(tier: number): void {
    const ctx = this.runningContext();
    if (!ctx) return;
    const t = ctx.currentTime + 0.01;
    const noteCount = Math.min(3, 1 + Math.floor(tier / 3));
    const startIndex = Math.min(PENTATONIC.length - noteCount, tier + 1);
    for (let i = 0; i < noteCount; i += 1) {
      const frequency = PENTATONIC[startIndex + i];
      this.tone(ctx, frequency, 'sine', t + i * 0.075, 0.5 + i * 0.12, 0.06 + tier * 0.003, undefined, true);
      this.tone(ctx, frequency * 2, 'triangle', t + i * 0.075, 0.18, 0.012, undefined, true);
    }
    if (tier >= 5) {
      this.tone(ctx, 110, 'sine', t, 0.9, 0.05 + (tier - 5) * 0.015, 70);
    }
  }

  public playReveal(tier: number): void {
    const ctx = this.runningContext();
    if (!ctx) return;
    const t = ctx.currentTime + 0.01;
    this.tone(ctx, tier >= 8 ? 73.42 : 82.41, 'sine', t, 1.9, 0.2, 52);
    this.noiseBurst(ctx, t, 0.9, 0.04, 'lowpass', 520, 0.6);
    const notes = tier >= 8
      ? [523.25, 659.25, 783.99, 1046.5, 1318.51]
      : [392.0, 523.25, 659.25, 783.99];
    notes.forEach((frequency, index) => {
      this.tone(ctx, frequency, 'sine', t + 0.14 + index * 0.11, 0.9, 0.036, undefined, true);
      this.tone(ctx, frequency * 2, 'triangle', t + 0.14 + index * 0.11, 0.25, 0.009);
    });
  }

  public playClick(): void {
    const ctx = this.runningContext();
    if (!ctx) return;
    const t = ctx.currentTime + 0.003;
    this.tone(ctx, 720, 'triangle', t, 0.05, 0.028);
    this.noiseBurst(ctx, t, 0.02, 0.018, 'highpass', 1800, 0.7);
  }

  public playRootUpgrade(): void {
    const ctx = this.runningContext();
    if (!ctx) return;
    const t = ctx.currentTime + 0.01;
    this.tone(ctx, 110, 'sine', t, 1.6, 0.16, 70);
    this.tone(ctx, 261.63, 'sine', t + 0.05, 0.7, 0.05, undefined, true);
    this.tone(ctx, 392.0, 'sine', t + 0.18, 0.75, 0.05, undefined, true);
    this.tone(ctx, 523.25, 'sine', t + 0.31, 0.85, 0.05, undefined, true);
    this.tone(ctx, 783.99, 'triangle', t + 0.44, 0.6, 0.025, undefined, true);
    this.noiseBurst(ctx, t + 0.05, 0.8, 0.03, 'lowpass', 600, 0.6);
  }

  /** 境界渡劫：两声低雷先压下来，再一串上行五声清音“破境”。 */
  public playBreakthrough(): void {
    const ctx = this.runningContext();
    if (!ctx) return;
    const t = ctx.currentTime + 0.01;
    this.tone(ctx, 58, 'sine', t, 1.5, 0.2, 36);
    this.noiseBurst(ctx, t, 0.42, 0.085, 'lowpass', 360, 0.55);
    this.noiseBurst(ctx, t + 0.52, 0.3, 0.075, 'lowpass', 520, 0.5);
    [130.81, 196, 261.63, 392, 523.25, 659.25, 783.99].forEach((frequency, index) => {
      this.tone(ctx, frequency, 'sine', t + 0.3 + index * 0.07, 0.9, 0.06, undefined, true);
      this.tone(ctx, frequency * 2, 'triangle', t + 0.3 + index * 0.07, 0.3, 0.015);
    });
    this.noiseBurst(ctx, t + 0.36, 1.0, 0.035, 'highpass', 3200, 0.8);
  }

  /** 器匣淬炼：短促的木杵敲玉 / 小磬泛音，音高随器阶上升。 */
  public playTemper(level = 0): void {
    const ctx = this.runningContext();
    if (!ctx) return;
    const t = ctx.currentTime + 0.005;
    const base = 392 + Math.min(9, Math.max(0, Math.round(level))) * 32;
    this.tone(ctx, 174, 'sine', t, 0.2, 0.035, 110);
    this.tone(ctx, base, 'triangle', t + 0.012, 0.18, 0.055, base * 1.08);
    this.tone(ctx, base * 2, 'sine', t + 0.045, 0.3, 0.028, undefined, true);
    this.noiseBurst(ctx, t, 0.045, 0.04, 'bandpass', 2400, 1.4);
  }

  /** 祟试的一次命中：木石相击的闷响；连击更脆，暴击叠一声清音。 */
  public playTrialHit(crit = false, combo = false): void {
    const ctx = this.runningContext();
    if (!ctx) return;
    const t = ctx.currentTime + 0.004;
    const base = combo ? 210 : 158;
    this.tone(ctx, base, 'triangle', t, 0.12, combo ? 0.055 : 0.075, base * 0.68);
    this.noiseBurst(ctx, t, 0.035, 0.055, 'bandpass', combo ? 1650 : 1100, 1.15);
    if (crit) {
      this.tone(ctx, 880, 'triangle', t + 0.018, 0.22, 0.05, 1174.66);
      this.tone(ctx, 1318.5, 'sine', t + 0.03, 0.2, 0.02, undefined, true);
    }
  }

  /** 器纹洗炼：短促清亮的双音，像旧玉上重新刻过一道纹。 */
  public playRune(): void {
    const ctx = this.runningContext();
    if (!ctx) return;
    const t = ctx.currentTime + 0.004;
    this.tone(ctx, 659.25, 'triangle', t, 0.16, 0.04, 783.99);
    this.tone(ctx, 987.77, 'sine', t + 0.045, 0.28, 0.032, undefined, true);
    this.noiseBurst(ctx, t, 0.028, 0.018, 'highpass', 2800, 0.8);
  }

  /** 祟试落定：胜则三声上行清音，败则一声低哑的退势。 */
  public playTrialResult(victory: boolean): void {
    const ctx = this.runningContext();
    if (!ctx) return;
    const t = ctx.currentTime + 0.01;
    if (victory) {
      [392, 523.25, 659.25, 880].forEach((frequency, index) => {
        this.tone(ctx, frequency, 'sine', t + index * 0.09, 0.55, 0.05, undefined, true);
      });
      this.tone(ctx, 130.81, 'sine', t, 0.7, 0.07, 98);
    } else {
      this.tone(ctx, 196, 'sine', t, 0.45, 0.05, 146.83);
      this.tone(ctx, 146.83, 'triangle', t + 0.13, 0.55, 0.035, 110);
      this.noiseBurst(ctx, t, 0.3, 0.02, 'lowpass', 420, 0.6);
    }
  }

  private runningContext(): AudioContext | null {
    const ctx = this.ensure();
    if (!ctx || ctx.state !== 'running') return null;
    return ctx;
  }

  private ensure(): AudioContext | null {
    if (!this.enabled) return null;
    if (!this.ctx) {
      const Ctor: AudioContextCtor | undefined =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext?: AudioContextCtor }).webkitAudioContext;
      if (!Ctor) return null;
      this.ctx = new Ctor();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.62;
      this.master.connect(this.ctx.destination);
    }
    return this.ctx;
  }

  private tone(
    ctx: AudioContext,
    frequency: number,
    type: OscillatorType,
    start: number,
    duration: number,
    volume: number,
    glideTo?: number,
    quietAttack = false,
  ): void {
    if (!this.master) return;
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    if (glideTo !== undefined) {
      oscillator.frequency.exponentialRampToValueAtTime(Math.max(20, glideTo), start + duration);
    }
    const attack = quietAttack ? 0.018 : 0.006;
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(volume, start + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    oscillator.connect(gain);
    gain.connect(this.master);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.04);
  }

  private noiseBurst(
    ctx: AudioContext,
    start: number,
    duration: number,
    volume: number,
    filterType: BiquadFilterType,
    frequency: number,
    q: number,
  ): void {
    if (!this.master) return;
    const source = ctx.createBufferSource();
    source.buffer = this.getNoiseBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(frequency, start);
    filter.Q.setValueAtTime(q, start);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    source.start(start);
    source.stop(start + duration + 0.03);
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer) return this.noiseBuffer;
    const length = Math.floor(ctx.sampleRate * 2);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
    return buffer;
  }

  private startAmbience(ctx: AudioContext): void {
    if (this.ambientStarted || !this.master) return;
    this.ambientStarted = true;

    const wind = ctx.createBufferSource();
    wind.buffer = this.getNoiseBuffer(ctx);
    wind.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 360;
    filter.Q.value = 0.5;

    const windGain = ctx.createGain();
    windGain.gain.value = 0.032;
    wind.connect(filter);
    filter.connect(windGain);
    windGain.connect(this.master);
    wind.start();

    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.07;
    const lfoDepth = ctx.createGain();
    lfoDepth.gain.value = 110;
    lfo.connect(lfoDepth);
    lfoDepth.connect(filter.frequency);
    lfo.start();

    const droneA = ctx.createOscillator();
    droneA.type = 'sine';
    droneA.frequency.value = 55;
    const droneAGain = ctx.createGain();
    droneAGain.gain.value = 0.014;
    droneA.connect(droneAGain);
    droneAGain.connect(this.master);
    droneA.start();

    const droneB = ctx.createOscillator();
    droneB.type = 'sine';
    droneB.frequency.value = 82.41;
    const droneBGain = ctx.createGain();
    droneBGain.gain.value = 0.008;
    droneB.connect(droneBGain);
    droneBGain.connect(this.master);
    droneB.start();
  }
}

export const audio = new AudioEngine();
