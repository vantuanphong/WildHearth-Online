// Everything you hear is made here: effects, the band that plays music.ts, and the weather around you.

import type { HazardKind } from './bestiary';
import { SONGS, SongId, Voice, midiToHz, readBar, readChord } from './music';
import type { MonsterSpecies, WeatherType } from './types';

export type SurfaceType = 'water' | 'grass' | 'cobble' | 'wood' | 'sand' | 'snow' | 'stone';

export interface Soundscape {
  song: SongId;
  /** 0 calm, 1 in a fight: brings in the drums. */
  fight: number;
  evening: number;
  weather: WeatherType;
  /** How close each of these is, 0..1. */
  sea: number;
  pond: number;
  lava: number;
  /** How deep in a cave. */
  cave: number;
}

type LoopId = 'rain' | 'wind' | 'sea' | 'lava' | 'cave';

/** Everything is mixed quietly and lifted here, in front of the limiter. */
const LOUDNESS = 2.2;

class SoundFX {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private bgmGain: GainNode | null = null;
  private echo: GainNode | null = null;
  private songGain: GainNode | null = null;
  private loops: Partial<Record<LoopId, GainNode>> = {};
  /** Where effects go: normally sfxGain, or a panner while a placed sound is being made. */
  private out: AudioNode | null = null;
  private ambTimer: number | null = null;
  private scape: Soundscape = { song: 'village', fight: 0, evening: 0, weather: 'sunny', sea: 0, pond: 0, lava: 0, cave: 0 };
  private song: SongId = 'village';
  private step = 0;
  private nextStepAt = 0;
  private nextCueAt = 0;
  private lastVoiceAt = 0;
  private lastBurstAt = 0;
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
        this.masterGain.gain.value = LOUDNESS;
        // Keeps a crowded fight from clipping
        const limiter = this.ctx.createDynamicsCompressor();
        limiter.threshold.value = -14;
        limiter.ratio.value = 6;
        this.masterGain.connect(limiter);
        limiter.connect(this.ctx.destination);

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
        this.buildRoom(this.ctx);
        const ctx = this.ctx;
        document.addEventListener('visibilitychange', () => {
          if (document.hidden) ctx.suspend().catch(() => {});
          else if (!this.muted) ctx.resume().catch(() => {});
        });
      }
    }
    if (this.ctx && this.ctx.state === 'suspended' && !document.hidden) {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public setMuted(m: boolean) {
    this.muted = m;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(m ? 0 : LOUDNESS, this.ctx.currentTime, 0.05);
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

  /** The echo, the music bus and the endless weather loops. */
  private buildRoom(ctx: AudioContext) {
    const length = Math.floor(ctx.sampleRate * 1.9);
    const impulse = ctx.createBuffer(2, length, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch += 1) {
      const data = impulse.getChannelData(ch);
      let last = 0;
      for (let i = 0; i < length; i += 1) {
        // Highs die first, like in a real room
        const damp = 0.25 + 0.6 * (i / length);
        last = last * damp + (Math.random() * 2 - 1) * (1 - damp);
        data[i] = last * Math.pow(1 - i / length, 2.6);
      }
    }
    const room = ctx.createConvolver();
    room.buffer = impulse;
    this.echo = ctx.createGain();
    this.echo.gain.value = 0.2;
    this.echo.connect(room);
    room.connect(this.masterGain!);

    this.songGain = ctx.createGain();
    this.songGain.connect(this.bgmGain!);
    this.bgmGain!.connect(this.echo);
    this.sfxGain!.connect(this.echo);

    const rumble = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
    const data = rumble.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
    // Blend the end into the start so the loop has no click
    const seam = Math.floor(ctx.sampleRate * 0.2);
    for (let i = 0; i < seam; i += 1) {
      const w = i / seam;
      const at = data.length - seam + i;
      data[at] = data[at] * Math.sqrt(1 - w) + data[i] * Math.sqrt(w);
    }
    const loop = (id: LoopId, type: BiquadFilterType, freq: number, q: number, sway: number, rate: number) => {
      const src = ctx.createBufferSource();
      src.buffer = rumble;
      src.loop = true;
      src.loopStart = 0.2;
      const filter = ctx.createBiquadFilter();
      filter.type = type;
      filter.frequency.value = freq;
      filter.Q.value = q;
      const swell = ctx.createGain();
      swell.gain.value = 1 - sway;
      const lfo = ctx.createOscillator();
      lfo.frequency.value = rate;
      const depth = ctx.createGain();
      depth.gain.value = sway;
      lfo.connect(depth);
      depth.connect(swell.gain);
      const gain = ctx.createGain();
      gain.gain.value = 0;
      src.connect(filter);
      filter.connect(swell);
      swell.connect(gain);
      gain.connect(this.sfxGain!);
      src.start(0, Math.random() * 3);
      lfo.start();
      this.loops[id] = gain;
    };
    loop('rain', 'highpass', 1500, 0.4, 0.08, 0.13);
    loop('wind', 'bandpass', 420, 0.9, 0.45, 0.11);
    loop('sea', 'lowpass', 620, 0.3, 0.48, 0.14);
    loop('lava', 'lowpass', 130, 1.2, 0.3, 0.4);
    loop('cave', 'bandpass', 210, 3, 0.4, 0.07);
  }

  public setScene(scape: Soundscape) {
    this.scape = scape;
    const ctx = this.ctx;
    if (!ctx || !this.echo) return;
    const { weather, sea, lava, cave, evening } = scape;
    const outside = 1 - cave * 0.9;
    const levels: Record<LoopId, number> = {
      rain: weather === 'rain' ? 0.05 * outside : 0,
      wind: (weather === 'snow' ? 0.12 : weather === 'autumn' ? 0.07 : weather === 'fog' ? 0.05 : 0.022 + evening * 0.015) * outside,
      sea: sea * 0.13,
      lava: lava * 0.3,
      cave: cave * 0.13,
    };
    for (const id of Object.keys(levels) as LoopId[]) this.loops[id]?.gain.setTargetAtTime(levels[id], ctx.currentTime, 0.8);
    this.echo.gain.setTargetAtTime(0.16 + cave * 0.5, ctx.currentTime, 0.6);
  }

  public startAmbience() {
    if (this.ambTimer !== null || typeof window === 'undefined') return;
    this.ensureCtx();
    this.ambTimer = window.setInterval(() => this.play(), 70);
  }

  public stopAmbience() {
    if (this.ambTimer !== null) window.clearInterval(this.ambTimer);
    this.ambTimer = null;
    for (const gain of Object.values(this.loops)) gain.gain.value = 0;
  }

  /** Writes the next moments of music; notes are booked slightly ahead so timing never wobbles. */
  private play() {
    const ctx = this.ctx;
    if (this.muted || !ctx || ctx.state !== 'running' || !this.songGain) return;
    const now = ctx.currentTime;
    if (this.nextStepAt < now) this.nextStepAt = now + 0.06;

    if (now >= this.nextCueAt) {
      this.nextCueAt = now + 0.5;
      this.playNature();
    }
    while (this.nextStepAt < now + 0.22) {
      const wanted = this.scape.song;
      // A boss cuts in at once, other tunes wait for the end of the bar
      if (wanted !== this.song && (wanted === 'boss' || this.step % 8 === 0)) {
        const at = this.nextStepAt;
        const gain = this.songGain;
        gain.gain.cancelScheduledValues(now);
        gain.gain.setTargetAtTime(0, now, 0.12);
        // The old tune rings out on its own bus
        window.setTimeout(() => gain.disconnect(), 1500);
        this.songGain = ctx.createGain();
        this.songGain.gain.setValueAtTime(0, at);
        this.songGain.gain.linearRampToValueAtTime(1, at + (wanted === 'boss' ? 0.05 : 1.2));
        this.songGain.connect(this.bgmGain!);
        this.song = wanted;
        this.step = 0;
        this.nextStepAt = at + (wanted === 'boss' ? 0.05 : 0.5);
      }
      this.playStep(this.nextStepAt);
      this.nextStepAt += 30 / SONGS[this.song].bpm;
      this.step += 1;
    }
  }

  private playStep(at: number) {
    const song = SONGS[this.song];
    const beat = 30 / song.bpm;
    const step = this.step % 8;
    const bar = Math.floor(this.step / 8) % song.chords.length;
    const chord = readChord(song.chords[bar]);
    const fight = this.song === 'boss' ? 1 : this.scape.fight;
    const human = () => (Math.random() - 0.5) * 0.012 + 0.006;

    if (step === 0) {
      if (song.pad > 0) for (const midi of chord) this.hold(midiToHz(midi + 12), at, beat * 8, 0.016 * song.pad);
      this.note('bass', midiToHz(chord[0] - 12), at, beat * 3.4, 0.17);
    } else if (step === 4) this.note('bass', midiToHz((fight > 0.5 ? chord[0] : chord[2] - 12) - 12), at, beat * 3, 0.12);
    if (fight > 0.4 && step % 2 === 1) this.note('bass', midiToHz(chord[0] - 12), at, beat * 0.9, 0.08 * fight);

    const tone = song.arp[step];
    if (tone !== '.') {
      const n = Number(tone);
      this.note(song.arpVoice, midiToHz(chord[n % 3] + 12 + Math.floor(n / 3) * 12), at + human(), beat * 2.4, step === 0 ? 0.05 : 0.036);
    }
    for (const n of readBar(song.lead[bar])) {
      if (n.step === step) this.note(song.voice, midiToHz(n.midi), at + human(), beat * n.length, 0.075);
    }

    const calm = this.song === 'boss' ? 1 : 0.42;
    if (song.drums && song.drums[step] !== '.') this.drum(song.drums[step], at, calm);
    if (fight > 0.4 && this.song !== 'boss') this.drum('ktststtt'[step], at, 0.75 * fight);
  }

  private note(voice: Voice | 'bass', freq: number, at: number, length: number, volume: number) {
    const ctx = this.ctx!;
    const gain = ctx.createGain();
    gain.connect(this.songGain!);
    const g = gain.gain;
    g.setValueAtTime(0.0001, at);
    let end = at + length;
    const osc = (type: OscillatorType, hz: number, to: AudioNode, stop: number) => {
      const o = ctx.createOscillator();
      o.type = type;
      o.frequency.value = hz;
      o.connect(to);
      o.start(at);
      o.stop(stop);
      return o;
    };

    if (voice === 'lute' || voice === 'bass') {
      const ring = voice === 'bass' ? length : Math.max(0.7, length * 1.2);
      end = at + ring;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(Math.min(6000, freq * 7), at);
      filter.frequency.exponentialRampToValueAtTime(freq * 1.6, at + ring * 0.55);
      filter.connect(gain);
      osc('triangle', freq, filter, end);
      if (voice === 'lute') osc('sawtooth', freq * 1.002, filter, end);
      g.linearRampToValueAtTime(volume * (voice === 'lute' ? 0.7 : 1), at + 0.006);
      g.exponentialRampToValueAtTime(0.0005, end);
    } else if (voice === 'bell') {
      end = at + Math.max(1.6, length * 1.5);
      osc('sine', freq, gain, end);
      const shine = ctx.createGain();
      shine.gain.setValueAtTime(0.32, at);
      shine.gain.exponentialRampToValueAtTime(0.001, at + 0.5);
      shine.connect(gain);
      osc('sine', freq * 2.76, shine, end);
      g.linearRampToValueAtTime(volume * 0.8, at + 0.004);
      g.exponentialRampToValueAtTime(0.0004, end);
    } else {
      const horn = voice === 'horn';
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(freq * (horn ? 1.5 : 3), at);
      filter.frequency.linearRampToValueAtTime(freq * (horn ? 4 : 4.5), at + 0.09);
      filter.connect(gain);
      const main = osc(horn ? 'sawtooth' : 'triangle', freq, filter, end + 0.14);
      if (horn) osc('sawtooth', freq * 1.006, filter, end + 0.14);
      if (length > 0.4) {
        // Long notes start plain and then waver
        const lfo = ctx.createOscillator();
        lfo.frequency.value = 5.2;
        const depth = ctx.createGain();
        depth.gain.setValueAtTime(0, at + 0.2);
        depth.gain.linearRampToValueAtTime(freq * 0.007, at + 0.45);
        lfo.connect(depth);
        depth.connect(main.frequency);
        lfo.start(at);
        lfo.stop(end + 0.14);
      }
      const level = volume * (horn ? 0.42 : 0.9);
      g.linearRampToValueAtTime(level, at + (horn ? 0.05 : 0.035));
      g.setValueAtTime(level, Math.max(at + 0.06, end - 0.05));
      g.exponentialRampToValueAtTime(0.0005, end + 0.12);
      end += 0.14;
    }
  }

  private hold(freq: number, at: number, length: number, volume: number) {
    const ctx = this.ctx!;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 780;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.linearRampToValueAtTime(volume, at + length * 0.3);
    gain.gain.setValueAtTime(volume, at + length * 0.75);
    gain.gain.linearRampToValueAtTime(0.0001, at + length * 1.15);
    filter.connect(gain);
    gain.connect(this.songGain!);
    for (const cents of [-6, 6]) {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.value = freq;
      osc.detune.value = cents;
      osc.connect(filter);
      osc.start(at);
      osc.stop(at + length * 1.16);
    }
  }

  private drum(kind: string, at: number, volume: number) {
    const ctx = this.ctx!;
    const gain = ctx.createGain();
    gain.connect(this.songGain!);
    const body = (from: number, to: number, time: number, level: number) => {
      const osc = ctx.createOscillator();
      osc.frequency.setValueAtTime(from, at);
      osc.frequency.exponentialRampToValueAtTime(to, at + time * 0.6);
      gain.gain.setValueAtTime(level * volume, at);
      gain.gain.exponentialRampToValueAtTime(0.0006, at + time);
      osc.connect(gain);
      osc.start(at);
      osc.stop(at + time);
    };
    if (kind === 'k') return body(120, 44, 0.24, 0.3);
    if (kind === 't') return body(165, 82, 0.26, 0.16);
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = ctx.createBiquadFilter();
    const hat = kind === 'h';
    filter.type = hat ? 'highpass' : 'bandpass';
    filter.frequency.value = hat ? 6800 : 1900;
    filter.Q.value = 0.6;
    const time = hat ? 0.045 : 0.13;
    gain.gain.setValueAtTime((hat ? 0.04 : 0.12) * volume, at);
    gain.gain.exponentialRampToValueAtTime(0.0006, at + time);
    src.connect(filter);
    filter.connect(gain);
    src.start(at, Math.random() * 0.7, time + 0.01);
  }

  private playNature() {
    const { evening, weather, pond, cave } = this.scape;
    if (pond > 0.3 && Math.random() < 0.3) this.waterDrop();
    if (cave > 0.5) {
      if (Math.random() < 0.1) this.waterDrop();
    } else if (weather !== 'rain' && weather !== 'snow') {
      if (evening < 0.35 && Math.random() < 0.13) this.birdChirp();
      else if (evening > 0.45 && Math.random() < 0.26) this.cricketTrill();
    }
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
    gain.connect(this.out ?? this.sfxGain);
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
    gain.connect(this.out ?? this.sfxGain);
    src.start(now, Math.random() * Math.max(0, 0.9 - duration));
    src.stop(now + duration + 0.03);
  }

  footstep(surface: SurfaceType) {
    if (surface === 'water') {
      this.noiseBurst(0.16, 1100, 500, 'bandpass', 0.024, 0.9);
      return;
    }
    const now = performance.now();
    if (now - this.lastFootstepAt < 210) return;
    this.lastFootstepAt = now;
    if (surface === 'cobble') {
      this.tone(260 + Math.random() * 55, 130, 0.045, 'triangle', 0.032);
    } else if (surface === 'wood') {
      this.tone(175 + Math.random() * 30, 88, 0.06, 'sine', 0.045);
    } else if (surface === 'stone') {
      this.tone(210 + Math.random() * 40, 92, 0.05, 'triangle', 0.036);
      this.noiseBurst(0.03, 2400, 1200, 'bandpass', 0.012, 1.4);
    } else if (surface === 'sand') {
      this.noiseBurst(0.1, 900, 420, 'bandpass', 0.026, 0.8);
    } else if (surface === 'snow') {
      this.noiseBurst(0.06, 2100, 1300, 'bandpass', 0.03, 1.6);
      this.noiseBurst(0.07, 1500, 900, 'bandpass', 0.024, 1.6, 0.045);
    } else {
      this.noiseBurst(0.06, 1500, 700, 'bandpass', 0.016, 0.9);
      this.tone(125 + Math.random() * 30, 68, 0.045, 'sine', 0.022);
    }
  }

  /** Makes a sound that sits left or right of the hero and fades with distance. */
  private place(dx: number, make: () => void) {
    const ctx = this.ensureCtx();
    if (!ctx || !this.sfxGain) return;
    const pan = ctx.createStereoPanner();
    pan.pan.value = Math.max(-0.8, Math.min(0.8, dx / 380));
    const gain = ctx.createGain();
    gain.gain.value = 1 / (1 + Math.abs(dx) / 300);
    pan.connect(gain);
    gain.connect(this.sfxGain);
    this.out = pan;
    make();
    this.out = null;
  }

  monster(species: MonsterSpecies, mood: 'alert' | 'attack' | 'die', dx = 0, boss = false) {
    const now = performance.now();
    if (!boss && mood !== 'die' && now - this.lastVoiceAt < 110) return;
    this.lastVoiceAt = now;
    this.place(dx, () => {
      const p = (0.92 + Math.random() * 0.16) * (boss ? 0.6 : 1);
      const v = boss ? 1.7 : 1;
      const long = mood === 'die' ? 1.8 : 1;
      const end = mood === 'die' ? 0.45 : mood === 'attack' ? 1.35 : 1;
      if (species === 'slime') {
        this.tone(210 * p, 340 * p * end, 0.1 * long, 'sine', 0.06 * v);
        this.noiseBurst(0.09 * long, 700, 260, 'lowpass', 0.05 * v, 3);
      } else if (species === 'mushroom') {
        this.tone(300 * p, 240 * p * end, 0.09, 'triangle', 0.05 * v);
        this.tone(250 * p, 190 * p * end, 0.12 * long, 'triangle', 0.045 * v, 0.08);
        if (mood !== 'alert') this.noiseBurst(0.24, 1800, 700, 'bandpass', 0.03 * v, 0.8, 0.05);
      } else if (species === 'fox') {
        this.tone(620 * p, 900 * p * end, 0.07, 'sawtooth', 0.026 * v);
        this.tone(860 * p, 420 * p * end, 0.13 * long, 'sawtooth', 0.026 * v, 0.07);
        if (boss) this.tone(300, 520, 0.8, 'sawtooth', 0.03, 0.1);
      } else if (species === 'sheep') {
        for (let i = 0; i < 4; i += 1) this.tone((330 - i * 9) * p, (300 - i * 9) * p * end, 0.07 * long, 'sawtooth', 0.02 * v, i * 0.058);
      } else if (species === 'golem') {
        this.tone(96 * p, 62 * p * end, 0.32 * long, 'sawtooth', 0.075 * v);
        this.noiseBurst(0.3 * long, 420, 130, 'lowpass', 0.08 * v, 1.2);
      } else if (species === 'otter') {
        for (let i = 0; i < 3; i += 1) this.tone((980 + i * 130) * p, (1320 + i * 90) * p * end, 0.06 * long, 'triangle', 0.034 * v, i * 0.075);
      } else if (species === 'goat') {
        for (let i = 0; i < 5; i += 1) this.tone((430 - i * 7) * p, (396 - i * 7) * p * end, 0.055 * long, 'sawtooth', 0.02 * v, i * 0.046);
      } else if (species === 'hawk') {
        this.tone(1750 * p, 860 * p * end, 0.5 * long, 'sawtooth', 0.028 * v);
        this.tone(1790 * p, 900 * p * end, 0.5 * long, 'square', 0.012 * v, 0.02);
      } else if (species === 'jelly') {
        // A struck bell under water
        this.tone(392 * p, 388 * p, 0.9 * long, 'sine', 0.05 * v);
        this.tone(980 * p, 970 * p * end, 0.5 * long, 'sine', 0.018 * v, 0.01);
      } else if (species === 'crab') {
        for (let i = 0; i < 3; i += 1) this.noiseBurst(0.035, 2400 + i * 500, 1200, 'bandpass', 0.07 * v, 4, i * 0.07);
      } else if (species === 'puffer') {
        this.tone(150 * p, 330 * p * end, 0.22 * long, 'triangle', 0.06 * v);
        this.noiseBurst(0.18, 900, 2600, 'bandpass', 0.035 * v, 1);
      } else if (species === 'shark') {
        this.noiseBurst(0.42 * long, 520, 1600, 'lowpass', 0.11 * v, 0.8);
        this.tone(88 * p, 58 * p * end, 0.34 * long, 'sawtooth', 0.05 * v);
      } else if (species === 'bat') {
        this.tone(2500 * p, 3300 * p * end, 0.05, 'square', 0.009);
        this.tone(3100 * p, 2100 * p * end, 0.07 * long, 'square', 0.009, 0.06);
      } else {
        this.tone(720 * p, 1080 * p * end, 0.26 * long, 'sine', 0.034 * v);
        this.tone(1090 * p, 1440 * p * end, 0.3 * long, 'sine', 0.02 * v, 0.05);
      }
    });
  }

  /** Marked ground going off. */
  burst(kind: HazardKind, dx = 0) {
    const now = performance.now();
    if (now - this.lastBurstAt < 60) return;
    this.lastBurstAt = now;
    this.place(dx, () => {
      if (kind === 'fire') {
        this.noiseBurst(0.38, 380, 1500, 'lowpass', 0.12, 0.9);
        this.tone(120, 46, 0.3, 'triangle', 0.1);
      } else if (kind === 'ice') {
        this.noiseBurst(0.12, 5200, 2600, 'highpass', 0.05, 1.2);
        for (let i = 0; i < 3; i += 1) this.tone(1500 + Math.random() * 1400, 900, 0.16, 'sine', 0.024, i * 0.035);
      } else if (kind === 'spore') {
        this.noiseBurst(0.3, 1300, 420, 'bandpass', 0.06, 0.8);
        this.tone(190, 110, 0.14, 'sine', 0.06);
      } else if (kind === 'bolt') {
        this.noiseBurst(0.07, 6200, 3000, 'highpass', 0.08, 1);
        this.noiseBurst(0.42, 900, 90, 'lowpass', 0.12, 0.8, 0.05);
      } else if (kind === 'wave') {
        this.noiseBurst(0.4, 1800, 380, 'lowpass', 0.13, 0.7);
        this.noiseBurst(0.3, 3800, 1400, 'highpass', 0.03, 0.8, 0.08);
      } else if (kind === 'toll') {
        this.tone(523, 519, 1.1, 'sine', 0.06);
        this.tone(1310, 1300, 0.6, 'sine', 0.02, 0.01);
      } else if (kind === 'moon') {
        this.tone(980, 330, 0.3, 'sine', 0.05);
        this.noiseBurst(0.2, 2600, 700, 'bandpass', 0.04, 1.6);
      } else {
        this.noiseBurst(0.24, 700, 150, 'lowpass', 0.12, 0.9);
        this.tone(105, 42, 0.24, 'triangle', 0.1);
      }
    });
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

  /** Something very heavy goes up. */
  heave() {
    this.noiseBurst(0.26, 180, 520, 'bandpass', 0.05, 0.9);
    this.tone(70, 118, 0.26, 'triangle', 0.045);
    this.noiseBurst(0.05, 2600, 1500, 'bandpass', 0.02, 4);
  }

  heavySwing() {
    this.noiseBurst(0.15, 950, 150, 'bandpass', 0.15, 0.8);
    this.tone(150, 52, 0.15, 'sawtooth', 0.03);
  }

  /** And comes down: stone on earth, then what it threw up. */
  thud(wet = false) {
    this.tone(88, 30, 0.34, 'sine', 0.24);
    this.tone(150, 44, 0.12, 'triangle', 0.12);
    this.noiseBurst(0.12, 520, 90, 'lowpass', 0.2, 0.8);
    this.noiseBurst(0.3, wet ? 1500 : 1100, wet ? 420 : 260, 'bandpass', 0.05, 0.6);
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

  swordRise() {
    this.tone(660, 1320, 0.3, 'triangle', 0.05);
    this.tone(990, 1980, 0.34, 'sine', 0.028, 0.06);
    this.noiseBurst(0.34, 500, 2600, 'bandpass', 0.05, 0.8);
  }

  kickOff() {
    this.noiseBurst(0.16, 1100, 3200, 'bandpass', 0.055, 0.8);
    this.tone(330, 620, 0.11, 'sine', 0.035);
  }

  jump() {
    this.noiseBurst(0.13, 700, 2400, 'bandpass', 0.05, 0.9);
    this.tone(210, 390, 0.1, 'sine', 0.035);
  }

  /** The Falling Bell: wind on the way down, then bronze with its uneven overtones over a thud. */
  bellDrop() {
    this.noiseBurst(0.3, 2600, 500, 'bandpass', 0.06, 0.8);
    this.tone(720, 210, 0.3, 'sine', 0.035);
  }

  bell() {
    this.noiseBurst(0.16, 420, 90, 'lowpass', 0.16, 0.8);
    this.tone(92, 40, 0.24, 'sine', 0.16);
    this.tone(196, 194, 1.5, 'sine', 0.1);
    this.tone(233, 231, 1.1, 'sine', 0.05, 0.01);
    this.tone(392, 389, 0.9, 'triangle', 0.045);
    this.tone(541, 538, 0.55, 'sine', 0.04);
    this.tone(1063, 1058, 0.22, 'sine', 0.025);
  }

  breatheIn() {
    this.noiseBurst(1.1, 420, 1300, 'bandpass', 0.016, 0.7);
  }

  breatheOut() {
    this.noiseBurst(1.5, 1000, 320, 'bandpass', 0.018, 0.7);
    this.tone(262, 260, 1.6, 'sine', 0.012);
  }

  land() {
    this.noiseBurst(0.06, 420, 160, 'lowpass', 0.1, 0.8);
    this.tone(120, 70, 0.07, 'sine', 0.06);
  }

  /** One long howl with three wing beats in it. */
  gust(dx = 0) {
    this.place(dx, () => {
      this.noiseBurst(1.15, 420, 1500, 'bandpass', 0.15, 0.7);
      this.noiseBurst(0.95, 1900, 700, 'bandpass', 0.05, 3, 0.12);
      for (const at of [0, 0.2, 0.4]) this.noiseBurst(0.16, 260, 90, 'lowpass', 0.16, 0.8, at);
    });
  }

  dash() {
    this.tone(320, 130, 0.11, 'sine', 0.04);
  }

  ropeThrow() {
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

  /** A latch, then the hinge. */
  door() {
    this.tone(190, 90, 0.07, 'square', 0.03);
    this.noiseBurst(0.05, 1500, 700, 'bandpass', 0.03, 1.2);
    this.tone(150, 210, 0.22, 'triangle', 0.028, 0.08);
  }

  pickup() {
    this.tone(620, 920, 0.09, 'sine', 0.05);
  }

  coin() {
    this.tone(1180, 1180, 0.05, 'square', 0.012);
    this.tone(1570, 1570, 0.12, 'square', 0.012, 0.05);
  }

  /** Something precious picked up. */
  treasure() {
    [659, 880, 1175, 1568].forEach((f, i) => this.tone(f, f, 0.22, 'triangle', 0.05, i * 0.065));
  }

  levelUp() {
    // A short fanfare
    [523, 659, 784].forEach((f, i) => this.tone(f, f, 0.13, 'triangle', 0.075, i * 0.09));
    for (const f of [523, 784, 1046, 1318]) this.tone(f, f, 0.75, 'triangle', 0.045, 0.28);
    this.noiseBurst(0.5, 3000, 7000, 'highpass', 0.018, 0.8, 0.28);
  }

  faint() {
    [392, 349, 311, 262].forEach((f, i) => this.tone(f, f * 0.98, 0.26, 'triangle', 0.06, i * 0.17));
  }

  /** A bee going past. */
  buzz(near: number) {
    const base = 190 + Math.random() * 50;
    this.tone(base, base * 1.12, 0.34, 'sawtooth', 0.007 * near);
    this.tone(base * 1.12, base * 0.94, 0.4, 'sawtooth', 0.006 * near, 0.3);
  }

  sand() {
    this.noiseBurst(0.16, 1500, 700, 'bandpass', 0.07, 0.8);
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

  /** Steel into wood: a dull knock with a bright edge. */
  chop() {
    const lift = 0.92 + Math.random() * 0.16;
    this.noiseBurst(0.06, 1500, 420, 'bandpass', 0.1, 1.1);
    this.tone(260 * lift, 120 * lift, 0.09, 'triangle', 0.1);
    this.tone(620 * lift, 380 * lift, 0.04, 'square', 0.02);
  }

  /** A hammer on a peg, `near` from 0 to 1. */
  hammer(near: number) {
    const lift = 0.94 + Math.random() * 0.12;
    this.noiseBurst(0.035, 2100, 800, 'bandpass', 0.07 * near, 1.3);
    this.tone(430 * lift, 250 * lift, 0.06, 'triangle', 0.08 * near);
  }

  /** The wick of the tower catches: a soft rush, then a low bell over the water. */
  lampLit() {
    this.noiseBurst(0.5, 300, 1500, 'bandpass', 0.07, 0.7);
    [262, 330, 392, 523].forEach((f, i) => this.tone(f, f * 0.998, 1.5, 'sine', 0.05, 0.12 + i * 0.16));
  }

  treeCreak() {
    for (let i = 0; i < 5; i += 1) this.tone(150 + i * 22, 96 + i * 10, 0.07, 'sawtooth', 0.026, i * 0.09);
    this.noiseBurst(0.7, 260, 900, 'bandpass', 0.03, 0.8);
  }

  treeFall() {
    this.noiseBurst(0.42, 1400, 180, 'lowpass', 0.13, 0.7);
    this.tone(96, 38, 0.32, 'sine', 0.16);
    this.noiseBurst(0.6, 3200, 1400, 'bandpass', 0.03, 0.6);
  }

  /** Steel on rock; the last blow is `crack` on top of it. */
  pick() {
    const lift = 0.94 + Math.random() * 0.12;
    this.noiseBurst(0.05, 2600, 900, 'bandpass', 0.07, 1.4);
    this.tone(1240 * lift, 1080 * lift, 0.16, 'triangle', 0.045);
    this.tone(2480 * lift, 2300 * lift, 0.09, 'sine', 0.022);
    this.tone(170, 70, 0.08, 'triangle', 0.07);
  }

  sizzle() {
    this.noiseBurst(0.18, 3600, 1800, 'highpass', 0.038, 1.6);
    this.tone(920 + Math.random() * 260, 420, 0.14, 'triangle', 0.026, 0);
  }
}

export const sfx = new SoundFX();
