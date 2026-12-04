/**
 * Zero-dependency Web Audio synthesizer for arcade sound feedback.
 */
export class SoundEngine {
  private ctx: AudioContext | null = null;
  public muted = false;

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType = 'triangle',
    gainPeak = 0.14
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playLatch(): void {
    this.playTone(320, 620, 0.09, 'sine', 0.12);
  }

  public playRelease(perfect: boolean, combo: number): void {
    if (perfect) {
      const base = 440 * Math.pow(1.06, Math.min(combo, 12));
      this.playTone(base, base * 1.5, 0.18, 'triangle', 0.16);
      setTimeout(() => this.playTone(base * 1.25, base * 2, 0.18, 'sine', 0.11), 45);
    } else {
      this.playTone(280, 420, 0.12, 'triangle', 0.1);
    }
  }

  public playShard(combo: number): void {
    const pitch = 660 + Math.min(combo, 10) * 45;
    this.playTone(pitch, pitch * 1.32, 0.08, 'sine', 0.09);
  }

  public playGate(): void {
    this.playTone(520, 1040, 0.22, 'sawtooth', 0.11);
  }

  public playOverdrive(): void {
    this.playTone(220, 880, 0.35, 'sawtooth', 0.16);
    setTimeout(() => this.playTone(440, 1320, 0.28, 'triangle', 0.12), 70);
  }

  public playShatter(): void {
    this.playTone(180, 720, 0.16, 'square', 0.14);
  }

  public playHit(): void {
    this.playTone(200, 72, 0.22, 'sawtooth', 0.15);
  }

  public playClutchWarning(): void {
    this.playTone(587.33, 880, 0.28, 'triangle', 0.16);
  }

  public playFinish(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      setTimeout(() => this.playTone(n, n * 1.02, 0.22, 'triangle', 0.14), idx * 90);
    });
  }
}
