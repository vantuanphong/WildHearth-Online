// Cozy Web Audio synthesizer: crisp combat/farm SFX, gentle acoustic melody BGM,
// time-of-day birdsong & evening crickets, surface-aware footsteps, and pet/bird cues.

export type SurfaceType = 'grass' | 'cobble' | 'wood';

class SoundFX {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private bgmGain: GainNode | null = null;
  private ambTimer: number | null = null;
  private ambienceActive = false;
  private noteStep = 0;
  private eveningLevel = 0;
  private nearWater = false;
  private weather: 'sunny' | 'rain' | 'autumn' | 'snow' | 'fog' = 'sunny';
  private lastFootstepAt = 0;
  private lastFlutterAt = 0;
  private lastHitAt = 0;
  private lastCastAt = 0;
  private noiseBuffer: AudioBuffer | null = null;
  public muted = false;
  public bgmVolume = 0.6;
  public sfxVolume = 0.8;

  private ensureCtx(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtor) {
        this.ctx = new AudioCtor();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = 0.9;
        this.masterGain.connect(this.ctx.destination);

        this.sfxGain = this.ctx.createGain();
        this.sfxGain.gain.value = this.sfxVolume;
        this.sfxGain.connect(this.masterGain);

        this.bgmGain = this.ctx.createGain();
        this.bgmGain.gain.value = this.bgmVolume * 0.55;
        this.bgmGain.connect(this.masterGain);

        // Pre-compute 1-second reusable white noise buffer for zero-GC whooshes & crunches
        const sampleRate = this.ctx.sampleRate;
        const buf = this.ctx.createBuffer(1, sampleRate, sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < sampleRate; i += 1) {
          data[i] = Math.random() * 2 - 1;
        }
        this.noiseBuffer = buf;
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public setMuted(m: boolean) {
    this.muted = m;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(m ? 0 : 0.9, this.ctx.currentTime, 0.05);
    }
  }

  public setBgmVolume(v: number) {
    this.bgmVolume = Math.max(0, Math.min(1, v));
    if (this.bgmGain && this.ctx) {
      this.bgmGain.gain.setTargetAtTime(this.bgmVolume * 0.55, this.ctx.currentTime, 0.05);
    }
  }

  public setSfxVolume(v: number) {
    this.sfxVolume = Math.max(0, Math.min(1, v));
    if (this.sfxGain && this.ctx) {
      this.sfxGain.gain.setTargetAtTime(this.sfxVolume, this.ctx.currentTime, 0.05);
    }
  }

  public startAmbience() {
    if (this.ambienceActive || typeof window === 'undefined') return;
    this.ensureCtx();
    this.ambienceActive = true;

    // Gentle sunlit F-major pentatonic music-box / lute progression (cozy village vibe)
    const dayMelody = [
      349.23, 0, 440.0, 523.25, 0, 440.0, 392.0, 0,
      329.63, 0, 392.0, 523.25, 0, 587.33, 523.25, 0,
      349.23, 0, 440.0, 659.25, 0, 587.33, 523.25, 0,
      392.0, 0, 440.0, 349.23, 0, 0, 293.66, 0,
    ];
    const dayBass = [174.61, 164.81, 146.83, 130.81];

    // Softer twilight lullaby progression (D-minor / F-major nostalgic warmth)
    const nightMelody = [
      293.66, 0, 0, 440.0, 0, 392.0, 0, 349.23,
      0, 329.63, 0, 0, 261.63, 0, 293.66, 0,
    ];
    const nightBass = [146.83, 116.54, 130.81, 110.0];

    this.ambTimer = window.setInterval(() => {
      if (this.muted) return;
      const ctx = this.ctx;
      if (!ctx || ctx.state !== 'running' || !this.bgmGain) return;

      const isEve = this.eveningLevel > 0.35;
      const melody = isEve ? nightMelody : dayMelody;
      const bass = isEve ? nightBass : dayBass;
      const freq = melody[this.noteStep % melody.length];

      // Pluck warm kalimba/lute melody note
      if (freq > 0) {
        this.pluck(freq, isEve ? 1.15 : 0.72, isEve ? 0.055 : 0.068, 'triangle');
        // Occasional delicate sparkling high harmonic shimmer in bright daytime
        if (!isEve && Math.random() < 0.22) {
          this.pluck(freq * 2, 0.5, 0.025, 'sine', 0.04);
        }
      }

      // Soft warm bass chord pulse every 8 beats
      if (this.noteStep % 8 === 0) {
        const bFreq = bass[Math.floor(this.noteStep / 8) % bass.length];
        this.pluck(bFreq, 1.9, 0.055, 'sine');
      }

      // Living nature ambience cues
      if (this.weather === 'rain') {
        this.rainPatter();
      } else if (this.weather === 'snow' || this.weather === 'fog') {
        if (Math.random() < 0.35) this.breezeSigh(this.weather === 'snow' ? 980 : 540);
      } else if (!isEve && Math.random() < 0.14) {
        this.birdChirp();
      } else if (isEve && Math.random() < 0.26) {
        this.cricketTrill();
      }
      if (this.nearWater && Math.random() < 0.3) {
        this.waterDrop();
      }

      this.noteStep += 1;
    }, 520);
  }

  public updateAmbience(
    eveningLevel: number,
    nearWater: boolean,
    weather: 'sunny' | 'rain' | 'autumn' | 'snow' | 'fog' = 'sunny'
  ) {
    this.eveningLevel = eveningLevel;
    this.nearWater = nearWater;
    this.weather = weather;
  }

  private rainPatter() {
    const ctx = this.ctx;
    if (!ctx || !this.bgmGain || !this.noiseBuffer) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1600 + Math.random() * 900, now);
    filter.Q.value = 0.7;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.045, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.56);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.bgmGain);
    src.start(now, Math.random() * 0.3, 0.58);
    src.stop(now + 0.6);
  }

  private breezeSigh(baseFreq: number) {
    const ctx = this.ctx;
    if (!ctx || !this.bgmGain || !this.noiseBuffer) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(baseFreq * 0.85, now);
    filter.frequency.exponentialRampToValueAtTime(baseFreq * 1.25, now + 0.45);
    filter.Q.value = 1.6;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.028, now + 0.2);
    gain.gain.exponentialRampToValueAtTime(0.0006, now + 0.92);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.bgmGain);
    src.start(now, Math.random() * 0.1, 0.94);
    src.stop(now + 0.96);
  }

  public stopAmbience() {
    if (this.ambTimer !== null) {
      window.clearInterval(this.ambTimer);
      this.ambTimer = null;
    }
    this.ambienceActive = false;
  }

  private pluck(
    freq: number,
    duration: number,
    volume: number,
    type: OscillatorType = 'triangle',
    delay = 0
  ) {
    const ctx = this.ctx;
    if (!ctx || !this.bgmGain) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);
    osc.connect(gain);
    gain.connect(this.bgmGain);
    osc.start(now);
    osc.stop(now + duration + 0.04);
  }

  private birdChirp() {
    const ctx = this.ctx;
    if (!ctx || !this.bgmGain) return;
    const base = 1650 + Math.random() * 750;
    const count = Math.random() < 0.55 ? 2 : 3;
    for (let i = 0; i < count; i += 1) {
      const now = ctx.currentTime + i * 0.13 + Math.random() * 0.02;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(base, now);
      osc.frequency.exponentialRampToValueAtTime(base * (1.18 + Math.random() * 0.16), now + 0.06);
      osc.frequency.exponentialRampToValueAtTime(base * 0.96, now + 0.1);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.028, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0006, now + 0.11);
      osc.connect(gain);
      gain.connect(this.bgmGain);
      osc.start(now);
      osc.stop(now + 0.12);
    }
  }

  private cricketTrill() {
    const ctx = this.ctx;
    if (!ctx || !this.bgmGain) return;
    const freq = 3600 + Math.random() * 450;
    for (let i = 0; i < 4; i += 1) {
      const now = ctx.currentTime + i * 0.055;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.011, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.04);
      osc.connect(gain);
      gain.connect(this.bgmGain);
      osc.start(now);
      osc.stop(now + 0.045);
    }
  }

  private waterDrop() {
    const ctx = this.ctx;
    if (!ctx || !this.bgmGain) return;
    const now = ctx.currentTime;
    const f = 560 + Math.random() * 340;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(f * 0.85, now);
    osc.frequency.exponentialRampToValueAtTime(f * 1.45, now + 0.08);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.022, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.11);
    osc.connect(gain);
    gain.connect(this.bgmGain);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  private tone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType = 'triangle',
    volume = 0.08,
    delay = 0
  ) {
    const ctx = this.ensureCtx();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private noiseBurst(
    duration: number,
    freqStart: number,
    freqEnd: number,
    filterType: BiquadFilterType = 'bandpass',
    volume = 0.06,
    q = 1.2,
    delay = 0
  ) {
    const ctx = this.ensureCtx();
    if (!ctx || !this.sfxGain || !this.noiseBuffer) return;
    const now = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(Math.max(60, freqStart), now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(60, freqEnd), now + duration);
    filter.Q.value = q;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + Math.min(0.012, duration * 0.25));
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    src.start(now);
    src.stop(now + duration + 0.03);
  }

  footstep(surface: SurfaceType) {
    const now = performance.now();
    if (now - this.lastFootstepAt < 210) return;
    this.lastFootstepAt = now;
    if (surface === 'cobble') {
      this.tone(260 + Math.random() * 55, 130, 0.045, 'triangle', 0.032);
    } else if (surface === 'wood') {
      this.tone(175 + Math.random() * 30, 88, 0.06, 'sine', 0.045);
    } else {
      this.tone(125 + Math.random() * 30, 68, 0.045, 'sine', 0.025);
    }
  }

  flutter() {
    const now = performance.now();
    if (now - this.lastFlutterAt < 380) return;
    this.lastFlutterAt = now;
    this.tone(390, 620, 0.06, 'triangle', 0.028, 0);
    this.tone(440, 690, 0.06, 'triangle', 0.022, 0.055);
  }

  emote() {
    this.tone(660, 880, 0.09, 'sine', 0.038, 0);
    this.tone(880, 1046, 0.13, 'sine', 0.03, 0.07);
  }

  swing(weapon: 'sword' | 'bow' | 'staff') {
    if (weapon === 'sword') {
      this.noiseBurst(0.11, 1400, 380, 'bandpass', 0.065, 1.3);
      this.tone(240, 95, 0.1, 'sawtooth', 0.035);
    } else if (weapon === 'bow') {
      this.noiseBurst(0.08, 2400, 900, 'highpass', 0.05, 1.0);
      this.tone(420, 180, 0.09, 'triangle', 0.055);
    } else {
      this.noiseBurst(0.14, 900, 2200, 'bandpass', 0.04, 2.2);
      this.tone(520, 820, 0.13, 'sine', 0.05);
    }
  }

  elementCast(element: 'wind' | 'earth' | 'nature' | 'spirit' | 'fire', tierRank = 0) {
    const now = performance.now();
    if (now - this.lastCastAt < 75) return;
    this.lastCastAt = now;
    const boost = Math.min(0.04, tierRank * 0.011);

    if (element === 'fire') {
      this.noiseBurst(0.24, 650, 2400, 'bandpass', 0.065 + boost, 0.85);
      this.tone(160, 72, 0.18, 'sawtooth', 0.045 + boost * 0.5);
      if (tierRank >= 2) this.tone(520, 980, 0.16, 'triangle', 0.032, 0.03);
    } else if (element === 'wind') {
      this.noiseBurst(0.19, 2800, 620, 'bandpass', 0.06 + boost, 2.1);
      this.tone(720, 360, 0.14, 'sine', 0.03 + boost * 0.4);
    } else if (element === 'earth') {
      this.noiseBurst(0.22, 480, 140, 'lowpass', 0.08 + boost, 1.1);
      this.tone(135, 48, 0.24, 'triangle', 0.08 + boost * 0.6);
      if (tierRank >= 2) this.tone(95, 42, 0.28, 'sine', 0.075, 0.02);
    } else if (element === 'nature') {
      this.noiseBurst(0.15, 1600, 720, 'bandpass', 0.04 + boost * 0.6, 1.8);
      this.tone(440, 660, 0.16, 'sine', 0.045 + boost * 0.4);
      if (tierRank >= 1) this.tone(660, 988, 0.18, 'triangle', 0.03, 0.045);
    } else {
      // spirit
      this.noiseBurst(0.22, 1200, 3600, 'bandpass', 0.042 + boost * 0.6, 2.8);
      this.tone(587, 1046, 0.2, 'sine', 0.048 + boost * 0.4);
      if (tierRank >= 2) this.tone(880, 1396, 0.22, 'triangle', 0.032, 0.04);
    }
  }

  elementReaction() {
    this.noiseBurst(0.26, 2200, 360, 'bandpass', 0.075, 1.0);
    this.tone(150, 52, 0.22, 'triangle', 0.08);
    this.tone(587, 880, 0.14, 'triangle', 0.055, 0.02);
    this.tone(880, 1318, 0.22, 'sine', 0.06, 0.06);
  }

  hit(crit = false, combo = 1, heavy = false) {
    const now = performance.now();
    // Rate-limit overlapping AoE hits so multi-target slams sound punchy, never clipped
    if (!crit && now - this.lastHitAt < 48) return;
    this.lastHitAt = now;
    const comboLift = 1 + Math.min(0.32, Math.max(0, combo - 1) * 0.02);

    // Layer 1: Sub-bass body thump
    this.tone((heavy ? 125 : crit ? 190 : 155) * comboLift, 48, crit || heavy ? 0.13 : 0.09, 'triangle', crit || heavy ? 0.09 : 0.065);
    // Layer 2: Crisp filtered impact crunch
    this.noiseBurst(crit || heavy ? 0.09 : 0.055, crit ? 2200 : 1500, 380, 'bandpass', crit ? 0.075 : 0.048, 1.2);
    // Layer 3: Steel/arcane crit ring
    if (crit) {
      this.tone(660 * comboLift, 990 * comboLift, 0.12, 'triangle', 0.052, 0.015);
      this.tone(1180, 1560, 0.14, 'sine', 0.036, 0.028);
    }
  }

  block() {
    this.noiseBurst(0.08, 1800, 520, 'bandpass', 0.055, 2.0);
    this.tone(210, 95, 0.09, 'triangle', 0.08);
  }

  perfectBlock() {
    this.noiseBurst(0.09, 3200, 1100, 'highpass', 0.06, 1.5);
    this.tone(587, 940, 0.16, 'triangle', 0.085);
    this.tone(988, 1480, 0.24, 'sine', 0.075, 0.035);
    this.tone(1480, 1975, 0.28, 'sine', 0.045, 0.06);
  }

  dash() {
    this.tone(320, 130, 0.11, 'sine', 0.04);
  }

  orbToss() {
    this.tone(440, 720, 0.14, 'sine', 0.06);
  }

  catchSuccess() {
    this.tone(523, 523, 0.12, 'triangle', 0.08, 0);
    this.tone(659, 659, 0.12, 'triangle', 0.08, 0.09);
    this.tone(784, 1046, 0.24, 'sine', 0.09, 0.18);
  }

  catchFail() {
    this.tone(320, 210, 0.18, 'triangle', 0.06);
  }

  pickup() {
    this.tone(620, 920, 0.09, 'sine', 0.05);
  }

  levelUp() {
    this.tone(440, 440, 0.1, 'triangle', 0.08, 0);
    this.tone(554, 554, 0.1, 'triangle', 0.08, 0.08);
    this.tone(659, 880, 0.28, 'sine', 0.09, 0.16);
  }

  farmPop() {
    this.tone(380, 620, 0.1, 'sine', 0.06);
  }

  upgrade() {
    this.tone(520, 780, 0.14, 'triangle', 0.07);
    this.tone(780, 1040, 0.18, 'sine', 0.06, 0.07);
  }

  synergy() {
    this.tone(720, 1080, 0.12, 'sine', 0.05);
  }

  splash() {
    this.tone(540, 220, 0.12, 'sine', 0.055);
    this.tone(360, 160, 0.09, 'triangle', 0.04, 0.04);
  }

  fishBite() {
    this.tone(820, 1180, 0.09, 'triangle', 0.08, 0);
    this.tone(980, 1320, 0.11, 'sine', 0.07, 0.08);
  }

  sleepChime() {
    this.tone(523, 523, 0.22, 'sine', 0.06, 0);
    this.tone(392, 392, 0.26, 'sine', 0.055, 0.18);
    this.tone(329, 261, 0.36, 'sine', 0.05, 0.36);
  }

  bossAlert() {
    this.tone(180, 110, 0.28, 'sawtooth', 0.065, 0);
    this.tone(146, 98, 0.36, 'sawtooth', 0.055, 0.16);
  }

  wallSlam() {
    this.noiseBurst(0.14, 920, 180, 'lowpass', 0.085, 1.0);
    this.tone(145, 48, 0.16, 'square', 0.06);
    this.tone(92, 42, 0.18, 'triangle', 0.095, 0.015);
  }

  crack() {
    this.noiseBurst(0.22, 620, 150, 'lowpass', 0.09, 0.9);
    this.tone(118, 42, 0.22, 'sawtooth', 0.065, 0);
    this.tone(240, 82, 0.12, 'square', 0.038, 0.03);
  }

  sizzle() {
    this.noiseBurst(0.18, 3600, 1800, 'highpass', 0.038, 1.6);
    this.tone(920 + Math.random() * 260, 420, 0.14, 'triangle', 0.026, 0);
  }
}

export const sfx = new SoundFX();
