// Procedural Web Audio API sound synthesizer for PABX telephony, RoIP radio squelch, and emergency tones

const DTMF_FREQS: Record<string, [number, number]> = {
  '1': [697, 1209],
  '2': [697, 1336],
  '3': [697, 1477],
  '4': [770, 1209],
  '5': [770, 1336],
  '6': [770, 1477],
  '7': [852, 1209],
  '8': [852, 1336],
  '9': [852, 1477],
  '*': [941, 1209],
  '0': [941, 1336],
  '#': [941, 1477],
};

class PabxAudioEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private loopTimer: number | null = null;
  private activeNodes: { stop: () => void }[] = [];

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    if (muted) {
      this.stopLoops();
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public stopLoops() {
    if (this.loopTimer !== null) {
      window.clearInterval(this.loopTimer);
      this.loopTimer = null;
    }
    this.activeNodes.forEach((n) => {
      try {
        n.stop();
      } catch {
        // Ignore already stopped oscillators
      }
    });
    this.activeNodes = [];
  }

  public playDtmf(digit: string) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const freqs = DTMF_FREQS[digit];
    if (!freqs) return;

    const now = ctx.currentTime;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    gain.connect(ctx.destination);

    freqs.forEach((f) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now);
      osc.connect(gain);
      osc.start(now);
      osc.stop(now + 0.15);
    });
  }

  public playRingbackLoop() {
    this.stopLoops();
    const ctx = this.ensureContext();
    if (!ctx) return;

    const burst = () => {
      const c = this.ensureContext();
      if (!c) return;
      const now = c.currentTime;
      const gain = c.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.055, now + 0.03);
      gain.gain.setValueAtTime(0.055, now + 0.72);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.8);
      gain.connect(c.destination);

      const osc1 = c.createOscillator();
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(425, now);
      osc1.connect(gain);
      osc1.start(now);
      osc1.stop(now + 0.82);

      const osc2 = c.createOscillator();
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(450, now);
      osc2.connect(gain);
      osc2.start(now);
      osc2.stop(now + 0.82);

      this.activeNodes.push(osc1, osc2);
    };

    burst();
    this.loopTimer = window.setInterval(burst, 2400);
  }

  public playConnectedTone(isRadio = false) {
    this.stopLoops();
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    if (isRadio) {
      this.playRoipChirp(ctx, now);
      return;
    }

    // Crisp dual-beep PABX connect chime
    [660, 880].forEach((freq, idx) => {
      const start = now + idx * 0.09;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.07, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.14);
      gain.connect(ctx.destination);

      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      osc.connect(gain);
      osc.start(start);
      osc.stop(start + 0.15);
    });
  }

  public playRoipChirp(existingCtx?: AudioContext, startTime?: number) {
    const ctx = existingCtx ?? this.ensureContext();
    if (!ctx) return;
    const now = startTime ?? ctx.currentTime;

    // Brief white-noise radio squelch burst + high Roger chirp
    const bufferSize = Math.floor(ctx.sampleRate * 0.11);
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      output[i] = (Math.random() * 2 - 1) * 0.35;
    }

    const whiteNoise = ctx.createBufferSource();
    whiteNoise.buffer = noiseBuffer;
    const bandpass = ctx.createBiquadFilter();
    bandpass.type = 'bandpass';
    bandpass.frequency.setValueAtTime(1900, now);
    bandpass.Q.setValueAtTime(2.5, now);

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.07, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);

    whiteNoise.connect(bandpass);
    bandpass.connect(noiseGain);
    noiseGain.connect(ctx.destination);
    whiteNoise.start(now);

    // Classic aviation HT PTT / Roger beep
    const beepGain = ctx.createGain();
    beepGain.gain.setValueAtTime(0.09, now + 0.11);
    beepGain.gain.exponentialRampToValueAtTime(0.001, now + 0.27);
    beepGain.connect(ctx.destination);

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1480, now + 0.11);
    osc.frequency.setValueAtTime(1760, now + 0.17);
    osc.connect(beepGain);
    osc.start(now + 0.11);
    osc.stop(now + 0.28);
  }

  public playEmergencyOverrideTone() {
    this.stopLoops();
    const ctx = this.ensureContext();
    if (!ctx) return;

    const pulse = () => {
      const c = this.ensureContext();
      if (!c) return;
      const now = c.currentTime;

      const gain = c.createGain();
      gain.gain.setValueAtTime(0.075, now);
      gain.gain.setValueAtTime(0.075, now + 0.36);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.44);
      gain.connect(c.destination);

      const osc = c.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(820, now);
      osc.frequency.setValueAtTime(640, now + 0.18);

      const filter = c.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(2200, now);

      osc.connect(filter);
      filter.connect(gain);
      osc.start(now);
      osc.stop(now + 0.45);
      this.activeNodes.push(osc);
    };

    pulse();
    this.loopTimer = window.setInterval(pulse, 1300);
  }

  public playHoldBeep() {
    this.stopLoops();
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    gain.connect(ctx.destination);

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(523.25, now);
    osc.connect(gain);
    osc.start(now);
    osc.stop(now + 0.24);
  }

  public playTransferTone() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    [587.33, 783.99, 987.77].forEach((freq, i) => {
      const t = now + i * 0.065;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.06, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
      gain.connect(ctx.destination);

      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      osc.connect(gain);
      osc.start(t);
      osc.stop(t + 0.12);
    });
  }

  public playHangup() {
    this.stopLoops();
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.07, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    gain.connect(ctx.destination);

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(480, now);
    osc.frequency.linearRampToValueAtTime(310, now + 0.18);
    osc.connect(gain);
    osc.start(now);
    osc.stop(now + 0.21);
  }
}

export const pabxAudio = new PabxAudioEngine();
