/**
 * Built-in Web Audio API synthesizer for study ambient sound (Lofi Rain, Vinyl Crackle, Zen Chimes)
 * Works client-side with 0 external network requests or missing files.
 */

class LofiAudioEngine {
  private ctx: AudioContext | null = null;
  private rainNode: AudioNode | null = null;
  private vinylNode: AudioNode | null = null;
  private isPlayingRain: boolean = false;

  private initCtx() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  // Play gentle UI click / coin sound
  playCoinSound() {
    try {
      this.initCtx();
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      
      osc.type = 'sine';
      osc.frequency.setValueAtTime(987.77, this.ctx.currentTime); // B5
      osc.frequency.setValueAtTime(1318.51, this.ctx.currentTime + 0.08); // E6
      
      gain.gain.setValueAtTime(0.12, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.35);
      
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      
      osc.start();
      osc.stop(this.ctx.currentTime + 0.35);
    } catch {
      // AudioContext might be blocked until user gesture
    }
  }

  // Play session complete bell / singing bowl
  playCompleteBell() {
    try {
      this.initCtx();
      if (!this.ctx) return;
      const frequencies = [528, 1056, 1584];
      frequencies.forEach((freq, idx) => {
        if (!this.ctx) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
        const initialGain = 0.1 / (idx + 1);
        gain.gain.setValueAtTime(initialGain, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + 2.5);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start();
        osc.stop(this.ctx.currentTime + 2.5);
      });
    } catch {
      // Ignore
    }
  }

  // Start continuous soft lofi rain noise
  toggleRainNoise(enable: boolean) {
    try {
      this.initCtx();
      if (!this.ctx) return;

      if (!enable) {
        if (this.rainNode) {
          try { (this.rainNode as AudioBufferSourceNode).stop(); } catch {}
          this.rainNode = null;
        }
        if (this.vinylNode) {
          try { (this.vinylNode as AudioBufferSourceNode).stop(); } catch {}
          this.vinylNode = null;
        }
        this.isPlayingRain = false;
        return;
      }

      if (this.isPlayingRain) return;

      // Generate 2 seconds of pink/brown noise looped
      const bufferSize = this.ctx.sampleRate * 2;
      const rainBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = rainBuffer.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99 * b0 + white * 0.05;
        b1 = 0.96 * b1 + white * 0.11;
        b2 = 0.86 * b2 + white * 0.25;
        data[i] = (b0 + b1 + b2) * 0.15;
      }

      const rainSource = this.ctx.createBufferSource();
      rainSource.buffer = rainBuffer;
      rainSource.loop = true;

      // Lowpass filter for cozy muffled rain outside window
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 850;

      const gain = this.ctx.createGain();
      gain.gain.value = 0.12;

      rainSource.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);

      rainSource.start();
      this.rainNode = rainSource;
      this.isPlayingRain = true;
    } catch {
      // Ignore
    }
  }

  isRainActive(): boolean {
    return this.isPlayingRain;
  }
}

export const lofiAudio = new LofiAudioEngine();
