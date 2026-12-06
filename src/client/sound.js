// Short, synthesized cues keep the first ride independent of audio downloads.
let audio;
let enabled = true;
const preference = 'about-high-time:sound';
try { enabled = localStorage.getItem(preference) !== 'off'; } catch {}

export function soundEnabled() {
  return enabled;
}

export function setSoundEnabled(value) {
  enabled = value;
  try { localStorage.setItem(preference, value ? 'on' : 'off'); } catch {}
  if (!value && audio) void audio.suspend().catch(() => {});
}

export function playCue(cue, travelSeconds = 0) {
  if (!enabled || document.hidden || !window.AudioContext) return;
  try {
    audio ??= new AudioContext();
    if (audio.state !== 'running') void audio.resume().catch(() => {});
    const now = audio.currentTime;
    if (cue === 'board' || cue === 'unboard') {
      tone(now, cue === 'board' ? 490 : 340, 180, 0.055, 0.082);
    } else if (cue === 'depart') {
      slideDoor(now, false);
      if (travelSeconds > 0.20) roll(now + 0.18, travelSeconds - 0.18);
    } else if (cue === 'arrive' || cue === 'summit') {
      slideDoor(now, true);
      if (cue === 'summit') {
        tone(now + 0.24, 523, 523, 0.16, 0.085);
        tone(now + 0.37, 659, 659, 0.17, 0.08);
        tone(now + 0.51, 784, 784, 0.35, 0.075);
      } else {
        tone(now + 0.20, 830, 826, 0.25, 0.055);
      }
    }
  } catch { /* Audio is optional in embedded browsers. */ }
}

function tone(start, pitch, endPitch, duration, volume) {
  const oscillator = audio.createOscillator();
  const envelope = audio.createGain();
  oscillator.type = 'sine';
  oscillator.frequency.setValueAtTime(pitch, start);
  oscillator.frequency.exponentialRampToValueAtTime(endPitch, start + duration);
  envelope.gain.setValueAtTime(0, start);
  envelope.gain.linearRampToValueAtTime(volume, start + 0.006);
  envelope.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  oscillator.connect(envelope).connect(audio.destination);
  oscillator.start(start);
  oscillator.stop(start + duration);
}

function roll(start, duration) {
  const buffer = audio.createBuffer(1, Math.ceil(duration * audio.sampleRate), audio.sampleRate);
  const samples = buffer.getChannelData(0);
  let rumble = 0;
  for (let i = 0; i < samples.length; i++) {
    const t = i / audio.sampleRate;
    rumble = 0.95 * rumble + 0.05 * (Math.random() * 2 - 1);
    const pulse = 0.7 + 0.3 * Math.cos(2 * Math.PI * 14 * t);
    samples[i] = rumble * pulse * 0.27 * Math.min(1, t / 0.03, (duration - t) / 0.08);
  }
  const source = audio.createBufferSource();
  source.buffer = buffer;
  source.connect(audio.destination);
  source.start(start);
}

// A sliding rail rises as the door opens and falls into a latch as it closes.
function slideDoor(start, opening) {
  const duration = opening ? 0.22 : 0.16;
  const buffer = audio.createBuffer(1, Math.ceil(audio.sampleRate * duration), audio.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) {
    const progress = i / samples.length;
    samples[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * progress) * 0.24;
  }
  const rail = audio.createBiquadFilter();
  rail.type = 'bandpass';
  rail.Q.value = 1.2;
  rail.frequency.setValueAtTime(opening ? 550 : 1750, start);
  rail.frequency.exponentialRampToValueAtTime(opening ? 1900 : 480, start + duration);
  const slide = audio.createBufferSource();
  slide.buffer = buffer;
  slide.connect(rail).connect(audio.destination);
  slide.start(start);
  const latch = opening ? start : start + duration;
  tone(latch, opening ? 620 : 340, opening ? 350 : 115, 0.055, 0.11);
}
