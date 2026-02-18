export function ensureAudioUnlocked(scene) {
  if (!scene.sound) {
    return;
  }

  if (scene.sound.context && scene.sound.context.state === "suspended") {
    scene.sound.context.resume();
  }
}

export function playTone(scene, frequency, seconds, waveform, volume) {
  if (!scene.sound || !scene.sound.context) {
    return;
  }

  const ctx = scene.sound.context;
  if (ctx.state !== "running") {
    return;
  }

  const now = ctx.currentTime;
  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();
  oscillator.type = waveform;
  oscillator.frequency.value = frequency;
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(volume, now + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
  oscillator.connect(gain);
  gain.connect(ctx.destination);
  oscillator.start(now);
  oscillator.stop(now + seconds);
}
