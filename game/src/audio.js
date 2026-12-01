export function createSynthesizer() {
  let context = null;
  let muted = false;
  let lastShot = 0;

  function wake() {
    if (muted) return;
    if (!context) {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (Audio) context = new Audio();
    }
    if (context?.state === 'suspended') context.resume().catch(() => {});
  }

  function tone(frequency, endFrequency, duration, volume, type = 'triangle') {
    if (!context || muted || context.state !== 'running') return;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    const now = context.currentTime;
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, now);
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(20, endFrequency), now + duration);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start(now);
    oscillator.stop(now + duration);
    oscillator.onended = () => { oscillator.disconnect(); gain.disconnect(); };
  }

  function play(event) {
    if (event === 'shot') {
      if (!context || context.currentTime - lastShot < 0.085) return;
      lastShot = context.currentTime;
      tone(620, 220, 0.065, 0.025, 'square');
    } else if (event === 'kill') tone(135, 38, 0.18, 0.09, 'sawtooth');
    else if (event === 'bossHit') tone(190, 85, 0.08, 0.055, 'square');
    else if (event === 'pickup') { tone(520, 1100, 0.18, 0.08); }
    else if (event === 'hurt') { tone(165, 28, 0.38, 0.13, 'sawtooth'); }
    else if (event === 'nova' || event === 'bossDeath') { tone(75, 22, 0.65, 0.16, 'sawtooth'); tone(460, 55, 0.45, 0.07); }
    else if (event === 'wave') { tone(330, 660, 0.35, 0.065); }
    else if (event === 'trial') { tone(880, 1320, 0.22, 0.055); }
  }

  return { wake, play, get muted() { return muted; }, toggle() { muted = !muted; if (!muted) wake(); return muted; } };
}
