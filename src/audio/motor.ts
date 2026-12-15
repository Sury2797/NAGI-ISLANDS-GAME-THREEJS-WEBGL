// Repeating two-revolution firing pattern. Intake and exhaust are separated
// so the brighter induction noise can follow throttle independently of RPM.
export function motor() {
  const ctx = new AudioContext(),
    master = ctx.createGain()
  master.gain.value = 0
  master.connect(ctx.destination)
  function buffer(seconds: number, make: (phase: number, index: number) => number) {
    const b = ctx.createBuffer(1, Math.floor(ctx.sampleRate * seconds), ctx.sampleRate),
      a = b.getChannelData(0)
    for (let j = 0; j < a.length; j++) a[j] = make(j / a.length, j)
    return b
  }
  function voice(b: AudioBuffer, filter: BiquadFilterType, f: number, q: number) {
    let src = ctx.createBufferSource(),
      eq = ctx.createBiquadFilter(),
      vol = ctx.createGain()
    src.buffer = b
    src.loop = true
    eq.type = filter
    eq.frequency.value = f
    eq.Q.value = q
    vol.gain.value = 0
    src.connect(eq).connect(vol).connect(master)
    src.start()
    return { src, vol: vol.gain, eq: eq.frequency }
  }
  const exhaust = buffer(2, (u: number) => {
    let p = u * 120,
      i = Math.floor(p),
      x = p - i
    let a = [1, 0.76, 0.91, 0.99, 0.68, 0.85][i % 6] * (1 + 0.11 * Math.sin(i * 15.64))
    return a * Math.exp(-x * 5) * (Math.sin(7 * x) + 0.22 * Math.sin(19 * x) + 0.25 * (Math.random() - 0.5))
  })
  const noise = buffer(3, () => Math.random() - 0.5)
  const pipe = voice(exhaust, 'lowpass', 395, 0.8),
    intake = voice(exhaust, 'bandpass', 620, 1.5),
    road = voice(noise, 'lowpass', 770, 0.27),
    wind = voice(noise, 'bandpass', 185, 0.49)
  const skid = voice(noise, 'bandpass', 1150, 3),
    rush = voice(noise, 'bandpass', 2170, 0.7)
  let hit = 0
  function set(param: AudioParam, v: number, t = 0.08) {
    param.setTargetAtTime(v, ctx.currentTime, t)
  }
  return {
    set(enabled: boolean) {
      if (enabled) ctx.resume()
      set(master.gain, enabled ? 0.54 : 0)
    },
    run(
      speed: number,
      rpm: number,
      gas: number,
      dirt: boolean,
      id: number,
      slip: number,
      boost: boolean,
      impact: number,
    ) {
      let s = Math.min(1, speed / 135),
        r = rpm / [1200, 1580, 791, 940][id]
      set(skid.vol, Math.min(0.45, Math.abs(slip) * s * 1.4))
      set(skid.eq, 850 + s * 500)
      set(rush.vol, boost ? 0.13 : 0)
      if (impact > 2 && ctx.currentTime - hit > 0.3) {
        hit = ctx.currentTime
        let thud = voice(noise, 'lowpass', 245, 0.44)
        thud.vol.setValueAtTime(Math.min(1, impact * 0.085), hit)
        thud.vol.exponentialRampToValueAtTime(0.001, hit + 0.22)
        thud.src.stop(hit + 0.23)
      }
      set(pipe.src.playbackRate, r, 0.056)
      set(intake.src.playbackRate, r * 1.001, 0.053)
      set(pipe.vol, 0.38 + gas * 0.35)
      set(pipe.eq, 175 + rpm * 0.043 + gas * 200)
      set(intake.vol, 0.025 + gas * 0.23)
      set(road.vol, s * (dirt ? 1 : 0.46))
      set(road.eq, dirt ? 1150 : 550)
      set(wind.vol, s * s * 0.69)
    },
  }
}
