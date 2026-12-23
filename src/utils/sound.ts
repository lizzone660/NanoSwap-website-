let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextClass =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return null;
    audioCtx = new AudioContextClass();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function playSoundFx(type: 'click' | 'trade' | 'whale' | 'alert' | 'graduate', enabled: boolean) {
  if (!enabled) return;
  const ctx = getCtx();
  if (!ctx) return;

  const now = ctx.currentTime;
  const playTone = (freq: number, start: number, dur: number, gainPeak: number, wave: OscillatorType = 'sine') => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(freq, now + start);
    gain.gain.setValueAtTime(0.0001, now + start);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + start + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + start);
    osc.stop(now + start + dur + 0.02);
  };

  if (type === 'click') {
    playTone(680, 0, 0.06, 0.035, 'triangle');
  } else if (type === 'trade') {
    playTone(520, 0, 0.09, 0.05, 'sine');
    playTone(780, 0.07, 0.14, 0.055, 'sine');
  } else if (type === 'whale') {
    playTone(220, 0, 0.22, 0.06, 'sawtooth');
    playTone(440, 0.11, 0.28, 0.05, 'triangle');
  } else if (type === 'graduate') {
    playTone(523, 0, 0.12, 0.055, 'triangle');
    playTone(659, 0.09, 0.12, 0.055, 'triangle');
    playTone(784, 0.18, 0.16, 0.06, 'triangle');
    playTone(1046, 0.28, 0.28, 0.065, 'sine');
  } else {
    playTone(880, 0, 0.1, 0.045, 'sine');
    playTone(1040, 0.1, 0.14, 0.04, 'sine');
  }
}
