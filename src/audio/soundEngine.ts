export type MusicMood = 'calm' | 'mystery' | 'sanctuary';

class GentleSoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private sfxFilter: BiquadFilterNode | null = null;
  private musicGain: GainNode | null = null;
  private muted: boolean = false;

  // Ambient music-box / kalimba loop state
  private musicTimer: number | null = null;
  private musicStep: number = 0;
  private currentMood: MusicMood = 'calm';
  private musicEnabled: boolean = false;
  private stepToggle: boolean = false;

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (typeof window === 'undefined') return null;

    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();

        // Gentle limiter/compressor keeps audio loud, clear, and zero-clipping
        this.compressor = this.ctx.createDynamicsCompressor();
        this.compressor.threshold.value = -12;
        this.compressor.knee.value = 18;
        this.compressor.ratio.value = 4;
        this.compressor.attack.value = 0.005;
        this.compressor.release.value = 0.16;
        this.compressor.connect(this.ctx.destination);

        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = 1.0;
        this.masterGain.connect(this.compressor);

        // Smooth warm tone-shaping filter for SFX (keeps clarity without harshness)
        this.sfxFilter = this.ctx.createBiquadFilter();
        this.sfxFilter.type = 'lowpass';
        this.sfxFilter.frequency.value = 5200;
        this.sfxFilter.Q.value = 0.5;
        this.sfxFilter.connect(this.masterGain);

        this.musicGain = this.ctx.createGain();
        this.musicGain.gain.value = 0.72;
        this.musicGain.connect(this.masterGain);
      }
    }

    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }

    return this.ctx;
  }

  setMuted(muted: boolean) {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(muted ? 0.0001 : 1.0, now, 0.06);
    }
    if (muted) {
      this.stopMusicLoop();
    } else if (this.musicEnabled) {
      this.startMusic(this.currentMood);
    }
  }

  isMuted(): boolean {
    return this.muted;
  }

  /**
   * Starts a warm, clearly audible procedural music-box & kalimba soundscape
   * tailored to the current tower zone (calm / mystery / sanctuary).
   */
  startMusic(mood: MusicMood = 'calm') {
    this.currentMood = mood;
    this.musicEnabled = true;
    if (this.muted) return;

    const ctx = this.ensureContext();
    if (!ctx) return;

    if (this.musicTimer !== null) return;

    const startLoop = () => {
      if (this.muted || !this.musicEnabled || this.musicTimer !== null) return;
      this.playMusicBeat();
      this.musicTimer = window.setInterval(() => {
        this.playMusicBeat();
      }, 640);
    };

    if (ctx.state === 'running') {
      startLoop();
    } else {
      ctx.resume().then(startLoop).catch(() => {});
    }
  }

  setMusicMood(mood: MusicMood) {
    this.currentMood = mood;
    if (this.musicEnabled && !this.muted && this.musicTimer === null) {
      this.startMusic(mood);
    }
  }

  stopMusic() {
    this.musicEnabled = false;
    this.stopMusicLoop();
  }

  private stopMusicLoop() {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  private playMusicNote(
    freq: number,
    duration: number,
    volume: number,
    type: OscillatorType = 'triangle',
    delay: number = 0
  ) {
    const ctx = this.ctx;
    if (!ctx || !this.musicGain || this.muted || ctx.state !== 'running') return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    filter.type = 'lowpass';
    filter.frequency.value = 2800;

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);

    osc.start(now);
    osc.stop(now + duration + 0.05);
  }

  private playMusicBeat() {
    const ctx = this.ctx;
    if (!ctx || this.muted || ctx.state !== 'running') return;

    const calmChords = [
      [130.81, 196.0, 246.94], // Cmaj7
      [110.0, 164.81, 220.0],  // Am7
      [174.61, 220.0, 261.63], // Fmaj7
      [146.83, 196.0, 246.94], // G6/D
    ];
    const calmMelody = [
      392.0, 440.0, 523.25, 0,
      493.88, 392.0, 329.63, 0,
      349.23, 440.0, 523.25, 587.33,
      523.25, 493.88, 392.0, 0,
    ];

    const mysteryChords = [
      [146.83, 220.0, 261.63], // Dm7
      [116.54, 174.61, 220.0], // Bbmaj7
      [130.81, 196.0, 261.63], // Csus2
      [110.0, 164.81, 220.0],  // Am
    ];
    const mysteryMelody = [
      440.0, 523.25, 587.33, 0,
      523.25, 440.0, 349.23, 0,
      392.0, 440.0, 523.25, 659.25,
      587.33, 523.25, 440.0, 0,
    ];

    const sanctuaryChords = [
      [196.0, 246.94, 293.66], // Gmaj
      [164.81, 246.94, 293.66], // Em7
      [130.81, 196.0, 246.94], // Cmaj7
      [146.83, 220.0, 293.66], // Dadd9
    ];
    const sanctuaryMelody = [
      587.33, 659.25, 783.99, 0,
      739.99, 659.25, 587.33, 0,
      523.25, 587.33, 659.25, 783.99,
      880.0, 783.99, 659.25, 0,
    ];

    const chords =
      this.currentMood === 'sanctuary'
        ? sanctuaryChords
        : this.currentMood === 'mystery'
        ? mysteryChords
        : calmChords;
    const melody =
      this.currentMood === 'sanctuary'
        ? sanctuaryMelody
        : this.currentMood === 'mystery'
        ? mysteryMelody
        : calmMelody;

    const step = this.musicStep % 16;
    this.musicStep += 1;

    // Warm resonant pad chord every 4 beats
    if (step % 4 === 0) {
      const chord = chords[Math.floor(step / 4) % chords.length];
      chord.forEach((f, idx) => {
        this.playMusicNote(f, 2.6, 0.095 - idx * 0.01, 'sine', idx * 0.05);
      });
    }

    // Clear, warm kalimba / celesta melody note
    const noteFreq = melody[step];
    if (noteFreq > 0) {
      const slightDetune = 1 + (Math.random() - 0.5) * 0.002;
      this.playMusicNote(noteFreq * slightDetune, 1.15, 0.16, 'triangle', 0);
      // Sparkling music-box upper harmonic
      this.playMusicNote(noteFreq * 2, 0.55, 0.05, 'sine', 0.012);
    }
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'triangle',
    volume: number = 0.18,
    slideTo?: number,
    delay: number = 0,
    attack: number = 0.012
  ) {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxFilter) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + Math.min(attack, duration * 0.4));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(this.sfxFilter);

    osc.start(now);
    osc.stop(now + duration + 0.03);
  }

  private playNoise(duration: number, volume: number = 0.12, filterFreq: number = 850) {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxFilter) return;

    const bufferSize = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    filter.Q.value = 1.1;

    const gain = ctx.createGain();
    const now = ctx.currentTime;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxFilter);

    noise.start(now);
    noise.stop(now + duration + 0.02);
  }

  /** Warm, clearly audible wooden/stone footstep tap */
  playStep() {
    this.stepToggle = !this.stepToggle;
    const pitch = (this.stepToggle ? 172 : 152) + Math.random() * 14;
    this.playTone(pitch, 0.065, 'triangle', 0.15, pitch * 0.58, 0, 0.006);
    this.playNoise(0.045, 0.065, 720);
  }

  /** Pleasant warm marimba / harp dialogue blips */
  playBlip(speaker: 'minh' | 'keeper' | 'narrator' | 'radio' = 'narrator') {
    const scale =
      speaker === 'minh'
        ? [440, 493.88, 523.25, 587.33]
        : speaker === 'keeper'
        ? [261.63, 293.66, 329.63]
        : speaker === 'radio'
        ? [622.25, 698.46]
        : [349.23, 392.0, 440.0];
    const freq = scale[Math.floor(Math.random() * scale.length)];
    this.playTone(freq, 0.075, 'triangle', 0.11, undefined, 0, 0.008);
  }

  /** Smooth cushioned wood slide when pushing crates */
  playCrateSlide() {
    this.playNoise(0.16, 0.16, 460);
    this.playTone(145, 0.15, 'triangle', 0.18, 92, 0, 0.012);
  }

  /** Pleasant tactile kalimba + brass chime click */
  playSwitchClick() {
    this.playTone(523.25, 0.09, 'triangle', 0.19, 659.25, 0, 0.006);
    this.playTone(783.99, 0.14, 'sine', 0.14, undefined, 0.045, 0.008);
  }

  /** Sparkling celesta chime when discovering a clue */
  playClueFound() {
    this.playTone(587.33, 0.25, 'triangle', 0.2, undefined, 0, 0.01);
    this.playTone(880.0, 0.36, 'sine', 0.22, undefined, 0.085, 0.012);
    this.playTone(1174.66, 0.44, 'triangle', 0.11, undefined, 0.165, 0.014);
  }

  /** Shimmering harmonic chime rising up a warm pentatonic scale */
  playLanternLight(stepIndex: number) {
    const notes = [392.0, 440.0, 523.25, 659.25, 783.99];
    const f = notes[stepIndex % notes.length];
    this.playTone(f, 0.3, 'triangle', 0.22, undefined, 0, 0.012);
    this.playTone(f * 1.5, 0.36, 'sine', 0.13, undefined, 0.055, 0.014);
  }

  /** Warm steam hiss + mechanical brass turn */
  playValveTurn() {
    this.playNoise(0.2, 0.15, 1300);
    this.playTone(246.94, 0.17, 'triangle', 0.17, 196.0, 0, 0.012);
  }

  /** Crystalline glass chime when rotating mirrors */
  playMirrorRotate() {
    this.playTone(659.25, 0.16, 'triangle', 0.19, 880.0, 0, 0.008);
    this.playTone(1318.5, 0.2, 'sine', 0.085, undefined, 0.03, 0.01);
  }

  /** Crisp gentle wood tick for UI buttons & dials */
  playDialClick() {
    this.playTone(580, 0.055, 'triangle', 0.15, 440, 0, 0.005);
  }

  /** Joyful celesta-harp ascending arpeggio on puzzle solved */
  playSuccess() {
    const notes = [523.25, 659.25, 783.99, 987.77, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.42, 'triangle', 0.2, undefined, idx * 0.075, 0.012);
      this.playTone(n * 2, 0.25, 'sine', 0.07, undefined, idx * 0.075 + 0.01, 0.01);
    });
  }

  /** Uplifting warm sanctuary fanfare when ascending to a new floor */
  playFloorUp() {
    const notes = [392.0, 493.88, 587.33, 783.99];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.48, 'triangle', 0.19, undefined, idx * 0.09, 0.016);
      this.playTone(n * 1.5, 0.34, 'sine', 0.08, undefined, idx * 0.09 + 0.02, 0.016);
    });
  }

  /** Gentle, clear wooden double-thud on wrong attempt */
  playError() {
    this.playTone(220, 0.13, 'triangle', 0.19, 180, 0, 0.01);
    this.playTone(170, 0.2, 'triangle', 0.2, 140, 0.1, 0.012);
  }

  /** Soft distant rolling sea-thunder rumble */
  playThunder() {
    this.playNoise(0.8, 0.18, 190);
  }

  /** Lush singing bronze temple bells (C5, D5, E5, G5, A5) */
  playBellNote(bellIndex: number) {
    const freqs = [523.25, 587.33, 659.25, 783.99, 880.0];
    const f = freqs[bellIndex % freqs.length];
    this.playTone(f, 0.68, 'triangle', 0.24, undefined, 0, 0.01);
    this.playTone(f * 2.0, 0.38, 'sine', 0.09, undefined, 0.01, 0.01);
    this.playTone(f * 3.0, 0.24, 'sine', 0.04, undefined, 0.015, 0.01);
  }

  /** Bubbling liquid pour */
  playPour() {
    this.playNoise(0.24, 0.13, 1100);
    this.playTone(360, 0.2, 'triangle', 0.16, 580, 0, 0.012);
  }

  /** Smooth downward power-down shimmer */
  playLaserOff() {
    this.playTone(620, 0.34, 'triangle', 0.18, 160, 0, 0.012);
    this.playTone(310, 0.3, 'sine', 0.14, 110, 0.04, 0.012);
  }

  /** Warm harmonic lock tone */
  playWaveLock() {
    this.playTone(440, 0.2, 'triangle', 0.19, 659.25, 0, 0.012);
    this.playTone(880, 0.36, 'sine', 0.2, undefined, 0.1, 0.014);
  }

  /** Clean mellow telegraph tone */
  playMorseBeep(isDash: boolean) {
    this.playTone(660, isDash ? 0.25 : 0.1, 'triangle', 0.21, undefined, 0, 0.01);
  }

  /** Ascending musical kalimba stone step across the Floor 11 bridge */
  playStoneStep(stepCount: number) {
    const pentatonic = [
      293.66, 329.63, 392.0, 440.0, 523.25, 587.33,
      659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.5,
    ];
    const freq = pentatonic[Math.min(Math.max(0, stepCount - 1), pentatonic.length - 1)];
    this.playTone(freq, 0.26, 'triangle', 0.21, undefined, 0, 0.008);
    this.playTone(freq * 2, 0.16, 'sine', 0.075, undefined, 0.012, 0.008);
  }

  /** Clear aquatic sonar ping with soft echo */
  playSonarPing() {
    this.playTone(987.77, 0.4, 'sine', 0.2, 880.0, 0, 0.01);
    this.playTone(1479.98, 0.28, 'sine', 0.085, 1318.5, 0.08, 0.012);
  }

  /** Warm musical chord pad tone */
  playPulseTone(padIndex: number) {
    const freqs = [392.0, 493.88, 587.33, 783.99];
    const f = freqs[padIndex % freqs.length];
    this.playTone(f, 0.34, 'triangle', 0.23, undefined, 0, 0.01);
    this.playTone(f * 1.5, 0.24, 'sine', 0.09, undefined, 0.015, 0.01);
  }

  /** Resonant celestial singing-bowl hum when rotating Floor 20 astro rings */
  playGyroRotate() {
    this.playTone(261.63, 0.36, 'triangle', 0.19, 329.63, 0, 0.016);
    this.playTone(523.25, 0.44, 'sine', 0.17, 659.25, 0.04, 0.016);
    this.playTone(1046.5, 0.3, 'sine', 0.07, undefined, 0.08, 0.016);
  }
}

export const soundEngine = new GentleSoundEngine();
