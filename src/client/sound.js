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
      tone(now, cue === 'board' ? 490 : 340, 180, 0.045, 0.055);
    } else if (cue === 'depart') {
      tone(now, 310, 95, 0.075, 0.065);
      if (travelSeconds > 0.1) roll(now + 0.06, travelSeconds - 0.06);
    } else if (cue === 'arrive') {
      tone(now, 830, 826, 0.24, 0.035);
      tone(now, 1245, 1240, 0.15, 0.014);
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
    samples[i] = rumble * pulse * 0.18 * Math.min(1, t / 0.03, (duration - t) / 0.08);
  }
  const source = audio.createBufferSource();
  source.buffer = buffer;
  source.connect(audio.destination);
  source.start(start);
}
