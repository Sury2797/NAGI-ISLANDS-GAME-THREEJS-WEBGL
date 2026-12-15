import * as T from 'three'
import { Batch, PI, sin, cos, hypot } from './mesh'
import { paths, isles, ground, zone } from './land'
export const hubs = [['Nagi', paths[0], 'Asahi Cape'], ...isles.map((k) => [k.name, k.ring, k.place])]
export function trial(scene, note) {
  const model = new T.Group(),
    g = new Batch()
  for (let s of [-1, 1]) {
    for (let i = 0; i < 10; i++)
      g.box(5.35 * s, 0.31 + 0.62 * i, 0, 0.38, 0.62, 0.4, i % 2 ? 0x182737 : 0xffcb32)
    g.box(5.35 * s, 6.5, 0, 0.7, 0.7, 0.7, 0xffdb36)
  }
  for (let i = 0; i < 28; i++)
    for (let j = 0; j < 2; j++)
      g.box((i - 13.5) * 0.38, 6 + j * 0.38, 0, 0.38, 0.38, 0.14, (i + j) % 2 ? 0xffffff : 0x15243d)
  g.build(model)
  model.visible = false
  scene.add(model)
  let run = null
  const record = (name) => 'nagi.lap.' + name
  const best = (name) => {
    try {
      return Number(localStorage.getItem(record(name))) || Infinity
    } catch {
      return Infinity
    }
  }
  const format = (t) => {
    const ticks = Math.round(t * 100)
    return Math.floor(ticks / 6000) + ':' + ((ticks % 6000) / 100).toFixed(2).padStart(5, '0')
  }
  function next() {
    let p = run.path[Math.round(((run.path.length - 1) * run.index) / 12)]
    model.position.set(p.x, ground(p.x, p.z), p.z)
    model.rotation.y = Math.atan2(-p.w, p.u)
    model.visible = true
    run.p = p
  }
  function stop() {
    model.visible = false
    run = null
  }
  function start(hub) {
    const [name, path] = hub
    run = { name, path, time: 0, index: 1 }
    next()
    note('Time trial · Accelerate to start')
  }
  function update(dt, pos, moving) {
    if (!run) return
    if (moving || run.time) run.time += dt
    if (hypot(pos.x - run.p.x, pos.z - run.p.z) < 6.6) {
      if (++run.index > 12) {
        const pb = run.time < best(run.name)
        if (pb)
          try {
            localStorage.setItem(record(run.name), run.time)
          } catch {}
        note((pb ? 'Personal best · ' : 'Lap · ') + format(run.time), 5000)
        stop()
      } else next()
    }
  }
  return {
    start,
    stop,
    update,
    get gate() {
      return run?.p
    },
    get text() {
      return run ? run.index + '/12　' + format(run.time) : ''
    },
    best: (name) => (isFinite(best(name)) ? format(best(name)) : '—'),
  }
}
