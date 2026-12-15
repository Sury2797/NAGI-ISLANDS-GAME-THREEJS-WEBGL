import * as T from 'three'
import {
  v,
  canvas,
  label,
  abs,
  min,
  max,
  smooth,
  mix,
  sin,
  cos,
  atan2,
  hypot,
  time,
  PI,
  clamp,
} from './mesh'
import { dusk } from './mesh'
import { fleet, vehicle } from './fleet'
import { trial, hubs } from './tour'
import { isles, zone } from './land'
import { coupe } from './car'
import { terrain, ground, lighting, atlas, paths, nearest, district, regions, roadDist, O } from './land'
import { populate, blocks, rails } from './props'
import { scenery } from './sky'
const $ = (q) => document.querySelector(q)
if (!$('#drive').getContext('webgl2', { antialias: true, powerPreference: 'high-performance' })) {
  $('#status').textContent = 'Enable WebGL 2 and reload to drive.'
  throw new Error('WebGL 2 required')
}
const renderer = new T.WebGLRenderer({
  antialias: true,
  powerPreference: 'high-performance',
  canvas: $('#drive'),
})
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(48, 1, 0.073, 1100)
camera.layers.enable(1)
let scale = Math.min(devicePixelRatio, 1.65)
function size() {
  renderer.setPixelRatio(scale)
  renderer.setSize(innerWidth, innerHeight, false)
  camera.aspect = innerWidth / innerHeight
  camera.updateProjectionMatrix()
}
size()
addEventListener('resize', size)
let car = coupe()
scene.add(car.group)
const sky = scenery(scene)
terrain(scene)
const wind = populate(scene)
const shadow = lighting(renderer, scene, car.group)
const mapImage = atlas()
import { motor } from './sound'
const pos = car.group.position
const keys = new Set(),
  pause = $('#pause'),
  chart = $('#chart'),
  radar = $('#radar').getContext('2d'),
  big = $('#bigmap').getContext('2d')
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
let speed = 0,
  yaw = 0,
  slip = 0,
  steer = 0,
  camYaw = 0,
  mode = 0,
  orb = -0.695,
  lift = 0.293,
  zoom = 1,
  started = false,
  drag = null,
  idle = 0,
  last = 0,
  elapsed = 0,
  offroad = false,
  rpm = 880,
  gear = 'N',
  target = null,
  timer,
  engine,
  enabled = false,
  dirty = true
let chaseBlend = 0,
  pitch = 0,
  roll = 0,
  throttle = 0,
  brake = false
let golden = 0
$('#light').onclick = () => {
  golden = 1 - golden
  $('#light').textContent = golden ? 'Switch to midday' : 'Switch to sunset'
  show()
}
const race = trial(scene, note)
const rides = [car],
  garage = $('#garage')
let selected = 0,
  energy = 1,
  boost = false,
  focus = 1,
  slow = false,
  analog = 0,
  gameKeys = new Set(),
  lastButtons = [],
  impact = 0
const available = () => hubs[isles.indexOf(zone(pos.x, pos.z)) + 1]
function change(i) {
  if (i !== selected) {
    const next = (rides[i] ??= vehicle(i))
    car.group.visible = false
    next.group.visible = true
    scene.add(next.group)
    next.group.position.copy(pos)
    next.group.rotation.copy(car.group.rotation)
    car = next
    selected = i
    speed = clamp(speed, -11, fleet[i][3])
    lastX = NaN
    dirty = true
  }
  show()
  note(fleet[i][0] + ' · ' + fleet[i][1])
}
for (let [i, [name, kind, acc, limit, turn, grip, color]] of fleet.entries()) {
  const b = document.createElement('button')
  b.className = 'ride'
  b.innerHTML =
    '<i style="background:#' +
    color.toString(16).padStart(6, '0') +
    '"></i><span><strong>' +
    name +
    '</strong>' +
    kind +
    '</span><span>' +
    Math.round(limit * 3.6) +
    ' km/h<small>' +
    Math.round(grip * 100) +
    '% dirt grip</small></span>'
  b.onclick = () => change(i)
  $('#rides').append(b)
}
function travel(h, trialMode = false) {
  race.stop()
  target = null
  show()
  const p = h[1][0]
  started = true
  place(p.x, p.z, atan2(-p.w, p.u))
  orb = trialMode ? 0 : -0.71
  idle = 0
  if (trialMode) race.start(h)
  else note(h[0] + ' Island')
}
for (let h of hubs) {
  let button = document.createElement('button')
  button.textContent = h[0]
  button.onclick = () => travel(h)
  $('#ports').append(button)
}
$('#race').onclick = () => {
  if (race.gate) {
    race.stop()
    show()
    note('Free drive')
  } else travel(available(), true)
}
$('#switch').onclick = $('#choose').onclick = () => show(garage)
$('#trial').onclick = () => $('#race').click()
function pad() {
  let pad = navigator.getGamepads?.()[0]
  gameKeys.clear()
  analog = 0
  if (!pad) return
  const b = pad.buttons.map((b) => b.pressed)
  if (b[9] && !lastButtons[9]) show(stoppedByMenu() ? null : pause)
  if (!stopped()) {
    analog = abs(pad.axes[0]) > 0.12 ? -pad.axes[0] : 0
    for (const [i, k] of [
      [7, 'w'],
      [6, 's'],
      [0, ' '],
      [5, 'shift'],
      [4, 'q'],
    ])
      if (b[i]) gameKeys.add(k)
    if (b[3] && !lastButtons[3]) change((selected + 1) % 4)
    if (b[2] && !lastButtons[2]) cycle()
    if (b[1] && !lastButtons[1]) recover()
    if (abs(pad.axes[2]) > 0.14) {
      orb -= pad.axes[2] * 0.045
      idle = 0
    }
  }
  lastButtons = b
}

const stopped = () => pause.open || garage.open || chart.open || document.hidden
import { guide, remaining } from './route'
import { dial } from './instrument'
const bars = Array.from({ length: 23 }, () => $('#tach').appendChild(document.createElement('i')))
function note(text, duration = 1750) {
  let el = $('#toast')
  el.textContent = text
  el.style.opacity = 1
  clearTimeout(timer)
  timer = setTimeout(() => (el.style.opacity = 0), duration)
}
function place(x, z, angle) {
  yaw = angle
  camYaw = angle
  slip = steer = speed = 0
  lift = 0.293
  orb = started ? 0 : -0.695
  mode = 0
  zoom = 1
  pos.set(x, ground(x, z) + 0.129, z)
  dirty = true
}
place(-1.88, 0, 0)
function recover() {
  let p = nearest(pos.x, pos.z),
    a = atan2(-p.w, p.u)
  if (cos(a - yaw) < 0) a += PI
  started = true
  place(p.x, p.z, a)
  note('Back on the road')
}
function resetKeys() {
  keys.clear()
  drag = null
  document.querySelectorAll('.pressed').forEach((el) => el.classList.remove('pressed'))
}
function show(dialog) {
  document.body.classList.remove('hidden')
  resetKeys()
  if (pause.open) pause.close()
  if (chart.open) chart.close()
  if (garage.open) garage.close()
  if (dialog === pause) $('#trial').textContent = race.gate ? 'End time trial' : 'Start time trial'
  if (dialog === garage)
    [...$('#rides').children].forEach((e, i) => e.setAttribute('aria-pressed', i === selected))
  if (dialog === chart)
    $('#race').textContent = race.gate
      ? 'End time trial'
      : 'Race ' + available()[0] + '  ·  Best ' + race.best(available()[0])
  dialog?.showModal()
  if (dialog === chart) drawMap(big, true)
  if (engine) engine.set(enabled && !stopped())
}
function cycle() {
  started = true
  mode = (mode + 1) % 5
  orb = 0
  lift = 0.293
  zoom = 1
  camYaw = yaw
  dirty = true
  note(['Chase', 'Wide chase', selected > 1 ? 'Helmet' : 'Hood', 'Showcase', 'Aerial'][mode])
  if (mode === 3) orb = -0.75
}
function sound() {
  if (!engine) engine = motor()
  enabled = !enabled
  engine.set(enabled)
  $('#audio').setAttribute('aria-pressed', String(enabled))
  $('#soundpath').setAttribute('d', enabled ? 'M16 8q4 4 0 8m3-11q7 7 0 14' : 'm16 10 5 5m0-5-5 5')
}
$('#camera').onclick = cycle
$('#audio').onclick = sound
$('#menu').onclick = () => show(pause)
$('#mini').onclick = $('#openmap').onclick = () => show(chart)
$('#reset').onclick = () => {
  show()
  recover()
}
$('#resume').onclick = () => show()
for (let d of [pause, chart, garage]) {
  d.querySelector('.close').onclick = () => show()
  d.oncancel = (e) => {
    e.preventDefault()
    show()
  }
  d.onclick = (e) => {
    if (
      e.target === d &&
      e.clientX &&
      (e.clientX < d.getBoundingClientRect().left ||
        e.clientX > d.getBoundingClientRect().right ||
        e.clientY < d.getBoundingClientRect().top ||
        e.clientY > d.getBoundingClientRect().bottom)
    )
      show()
  }
}
if (location.protocol === 'file:' || location.protocol === 'blob:') $('#source').parentElement.hidden = true
const translate = (e) =>
  ({ ArrowUp: 'w', ArrowDown: 's', ArrowLeft: 'a', ArrowRight: 'd' })[e.key] || e.key.toLowerCase()
addEventListener('keydown', (e) => {
  if (e.altKey || e.metaKey || e.ctrlKey) return
  let k = translate(e)
  if (k === 'escape' && !stopped() && !e.repeat) {
    e.preventDefault()
    show(pause)
    return
  }
  if (k === 'v' && !e.repeat) {
    show(garage.open ? null : garage)
    return
  }
  if (k === 'm' && !e.repeat) {
    show(chart.open ? null : chart)
    return
  }
  if (stopped()) return
  if (['w', 's', 'a', 'd', ' ', 'shift', 'q'].includes(k)) {
    if (k === ' ' && e.target.tagName === 'BUTTON' && e.target.matches(':focus-visible')) return
    e.preventDefault()
    keys.add(k)
  }
  if (e.repeat) return
  if (k === 't') $('#race').click()
  if (k === 'r') recover()
  if (k === 'h') {
    document.body.classList.toggle('hidden')
  }
  if (k === 'c') cycle()
  if (k === 'f') sound()
})
addEventListener('keyup', (e) => keys.delete(translate(e)))
addEventListener('blur', resetKeys)
document.addEventListener('visibilitychange', () => {
  resetKeys()
  last = 0
  if (document.hidden && !stoppedByMenu() && abs(speed) > 1) show(pause)
  engine?.set(enabled && !stopped())
})
function stoppedByMenu() {
  return chart.open || pause.open || garage.open
}
document.querySelectorAll('[data-key]').forEach((el) => {
  el.onpointerdown = (e) => {
    e.preventDefault()
    el.setPointerCapture(e.pointerId)
    keys.add(el.dataset.key)
    el.classList.add('pressed')
  }
  el.onlostpointercapture = () => {
    keys.delete(el.dataset.key)
    el.classList.remove('pressed')
  }
})
const view = renderer.domElement
view.addEventListener('webglcontextlost', (e) => {
  e.preventDefault()
  $('#status').textContent = 'Restoring graphics…'
  document.body.classList.remove('ready')
  resetKeys()
})
view.addEventListener('webglcontextrestored', () => {
  document.body.classList.add('ready')
  dirty = true
  lastX = NaN
})
view.onpointerdown = (e) => {
  if (mode === 2) mode = 0
  view.setPointerCapture(e.pointerId)
  drag = { x: e.clientX, y: e.clientY }
  idle = 0
}
view.onlostpointercapture = () => (drag = null)
view.onpointermove = (e) => {
  if (!drag) return
  orb -= (e.clientX - drag.x) * 0.008
  lift = clamp(lift + (e.clientY - drag.y) * 0.005, 0.065, 1.29)
  drag.x = e.clientX
  drag.y = e.clientY
  idle = 0
  dirty = true
}
view.onwheel = (e) => {
  zoom = clamp(zoom * Math.exp(e.deltaY * 0.0009), 0.67, 2.4)
  dirty = true
  e.preventDefault()
}
function drawMap(ctx, full) {
  let W = ctx.canvas.width,
    H = W / 2,
    R = full ? 716 : 147,
    X = full ? -96 : pos.x,
    Z = full ? 180 : pos.z
  const u = (x) => H + ((x - X) * H) / R,
    w = (z) => H + ((z - Z) * H) / R
  ctx.fillStyle = '#23658a'
  ctx.fillRect(0, 0, W, W)
  ctx.drawImage(mapImage, u(-O), w(-O), (W * O) / R, (W * O) / R)
  if (full) {
    ctx.strokeStyle = '#ebffff24'
    ctx.lineWidth = 1.3
    for (let j = -900; j <= 900; j += 100) {
      ctx.beginPath()
      ctx.moveTo(u(j), 0)
      ctx.lineTo(u(j), W)
      ctx.moveTo(0, w(j))
      ctx.lineTo(W, w(j))
      ctx.stroke()
    }
    ctx.fillStyle = '#c5e7ee'
    ctx.font = 'bold 32px Road'
    ctx.fillText('N ↑', 35, 56)
  }
  if (target) {
    const route = guide(pos.x, pos.z, target)
    ctx.beginPath()
    for (let p of route) ctx.lineTo(u(p.x), w(p.z))
    ctx.lineJoin = 'round'
    ctx.lineCap = 'round'
    ctx.strokeStyle = '#834022'
    ctx.lineWidth = full ? 13 : 10
    ctx.stroke()
    ctx.strokeStyle = '#ffce32'
    ctx.lineWidth = full ? 8 : 6
    ctx.stroke()
  }
  if (full) {
    ctx.font = 'bold 29px Road,sans-serif'
    ctx.textAlign = 'center'
    ctx.lineWidth = 7
    ctx.lineJoin = 'round'
    ctx.font = 'bold 46px Road,sans-serif'
    for (let [name, x, z] of [['Nagi', -156, -70], ...isles.map((k) => [k.name, k.X, k.Z])]) {
      let left = u(x),
        top = w(z) - 21
      ctx.strokeStyle = '#113850'
      ctx.fillStyle = '#fff'
      ctx.strokeText(name, left, top)
      ctx.fillText(name, left, top)
    }
  }
  let marker = race.gate || target
  if (marker) {
    ctx.beginPath()
    ctx.arc(u(marker.x), w(marker.z), full ? 17 : 14, 0, 2 * PI)
    ctx.fillStyle = '#ffcf36'
    ctx.fill()
    ctx.lineWidth = 6
    ctx.strokeStyle = '#182942'
    ctx.stroke()
  }
  ctx.save()
  ctx.translate(u(pos.x), w(pos.z))
  ctx.rotate(-yaw)
  ctx.lineJoin = 'round'
  ctx.beginPath()
  ctx.moveTo(0, -36)
  ctx.lineTo(23, 22)
  ctx.lineTo(0, 13)
  ctx.lineTo(-23, 22)
  ctx.closePath()
  ctx.strokeStyle = '#182947'
  ctx.lineWidth = 15
  ctx.stroke()
  ctx.strokeStyle = '#fff'
  ctx.lineWidth = 9
  ctx.stroke()
  ctx.fillStyle = '#ff3324'
  ctx.fill()
  ctx.restore()
}
$('#bigmap').onclick = (e) => {
  let b = e.currentTarget.getBoundingClientRect(),
    k = 1432 / min(b.width, b.height)
  let x = (e.clientX - b.left - b.width * 0.5) * k - 96,
    z = (e.clientY - b.top - b.height * 0.5) * k + 180
  if (abs(x + 96) > 716 || abs(z - 180) > 716) return
  let p = nearest(x, z)
  if (race.gate) {
    race.stop()
    $('#race').textContent = 'Race ' + available()[0] + '  ·  Best ' + race.best(available()[0])
  }
  target = target && hypot(p.x - target.x, p.z - target.z) < 14 ? null : p
  drawMap(big, true)
}
function instruments() {
  $('.kicker').textContent = available()[0].toUpperCase() + ' ISLAND'
  $('#rideName').textContent = fleet[selected][0]
  $('#boost').style.setProperty('--fill', energy * 100 + '%')
  $('#focus').style.setProperty('--fill', focus * 100 + '%')
  $('#name').textContent = district(pos.x, pos.z)
  $('#speed').textContent = String(Math.round(abs(speed) * 3.6)).padStart(3, '0')
  $('#gear').textContent = gear
  $('#tach').style.setProperty('--rest', 100 - (100 * Math.ceil((rpm / 7600) * 23)) / 23 + '%')
  bars.forEach((b, i) => b.classList.toggle('lit', i < (rpm / 7600) * 23))
  $('#tips').style.opacity = started ? 0 : 1
  drawMap(radar, false)
  const mark = race.gate || target
  $('#pointer').hidden = !mark
  if (mark) {
    const route = guide(pos.x, pos.z, target)
    const aim = route[Math.min(12, route.length - 1)] || mark
    let dx = aim.x - pos.x,
      dz = aim.z - pos.z,
      d = hypot(mark.x - pos.x, mark.z - pos.z)
    $('#pointer b').style.transform = 'rotate(' + (atan2(dx, -dz) + yaw) + 'rad)'
    $('#pointer span').textContent = race.gate ? race.text : Math.round(max(d, remaining() || 0)) + ' m'
    if (!race.gate && d < 8) {
      target = null
      note('Waypoint reached')
    }
  }
}
const active = (k) => Number(keys.has(k) || gameKeys.has(k))
function step(dt) {
  const gas = active('w'),
    reverse = active('s'),
    turn = clamp(active('a') - active('d') + analog, -1, 1),
    hand = active(' ')
  if (gas || reverse) {
    started = true
  }
  throttle = gas || reverse
  let old = speed
  brake = hand || (reverse && speed > 0) || (gas && speed < 0)
  offroad = roadDist(pos.x, pos.z) > 5.18
  const spec = fleet[selected],
    bike = selected > 1
  boost = !!(active('shift') && gas && !hand && energy > 0.002)
  energy = clamp(energy + dt * (boost ? -0.235 : active('shift') ? 0 : 0.096))
  let accel = (brake ? 20 : gas ? spec[2] + (boost ? 10.5 : 0) : 5.4) * (offroad ? spec[5] : 1)
  if (abs(speed) > 0.3) speed -= dt * 6.1 * sin(pitch)
  if (hand || gas === reverse) {
    speed = Math.sign(speed) * max(0, abs(speed) - dt * (hand ? 11 : 2.03))
  } else if (brake && abs(speed) < dt * accel) speed = 0
  else speed += dt * (gas - reverse) * accel
  speed -= dt * speed * (0.04 + abs(speed) * 0.0045 + (offroad ? 0.46 * (1.2 - spec[5]) : 0))
  speed = clamp(speed, -10, spec[3] + (boost ? 12 : 0))
  steer = mix(steer, turn, 1 - Math.exp(-dt * 9))
  let rate = (spec[4] * steer * speed * (hand ? 0.162 : 0.112)) / (1 + abs(speed) * 0.046)
  yaw += rate * dt
  slip = mix(
    slip,
    steer * clamp(speed / 20, -1, 1) * (hand ? 0.81 : 0.068),
    1 - Math.exp(-dt * (hand ? 4 : 6)),
  )
  let x = pos.x - sin(yaw - slip) * speed * dt,
    z = pos.z - cos(yaw - slip) * speed * dt
  function bump(a, b, r) {
    const length = bike ? 0.63 : 1.21
    const axis = clamp((a - x) * sin(yaw) + (b - z) * cos(yaw), -length, length)
    let dx = x + axis * sin(yaw) - a,
      dz = z + axis * cos(yaw) - b
    if (bike) r -= 0.62
    if (abs(dx) > r || abs(dz) > r) return
    let d = hypot(mark.x - pos.x, mark.z - pos.z)
    if (d >= r || !d) return
    x += (dx * (r - d)) / d
    z += (dz * (r - d)) / d
    let approach = (speed * (dx * sin(yaw - slip) + dz * cos(yaw - slip))) / d
    if (approach > 0) {
      impact = max(impact, approach)
      speed *= 1 - 0.92 * min(1, approach / max(0.01, abs(speed)))
    }
  }
  for (let i = 0; i < blocks.length; i++) {
    let p = blocks[i]
    if (abs(p[0] - x) < 10) bump(p[0], p[1], p[2] + 1.04)
  }
  for (let i = 0; i < rails.length; i++) {
    let [a, b, c, d] = rails[i]
    if (abs(a - x) > 8 || abs(b - z) > 8) continue
    let l = c - a,
      j = d - b,
      t = clamp(((x - a) * l + (z - b) * j) / (l * l + j * j))
    bump(a + t * l, b + t * j, 1.12)
  }
  let y = ground(x, z)
  if (y < 0.72 || abs(y - ground(pos.x, pos.z)) > max(0.24, abs(speed * dt) * 1.35)) {
    speed *= -0.16
  } else {
    pos.x = x
    pos.z = z
  }
  pos.y = ground(pos.x, pos.z) + 0.13 * (1 - smooth(5, 5.65, roadDist(pos.x, pos.z)))
  const h = (a, b) => ground(pos.x + a * cos(yaw) + b * sin(yaw), pos.z - a * sin(yaw) + b * cos(yaw))
  pitch = Math.atan((h(0, -1.38) - h(0, 1.38)) / 2.76)
  roll = Math.atan((h(0.9, 0) - h(-0.9, 0)) / 1.8)
  if (selected) {
    car.group.position.copy(pos)
  }
  car.group.rotation.set(pitch, yaw, roll, 'YXZ')
  car.body.rotation.x = mix(
    car.body.rotation.x,
    clamp(((speed - old) / dt) * 0.0014, -0.033, 0.019),
    dt * 7,
  )
  car.body.rotation.z = mix(
    car.body.rotation.z,
    bike ? clamp(rate * speed * 0.022, -0.65, 0.65) : -rate * speed * 0.0013,
    dt * 7,
  )
  for (let { swivel, wheel, front } of car.wheels) {
    if (front) swivel.rotation.y = steer * 0.42
    if (front || !hand) wheel.rotation.x -= (speed * dt) / [0.364, 0.453, 0.316, 0.358][selected]
  }
  car.tail.visible = !!brake
  let kmh = abs(speed) * 3.6,
    k = [0, 43, 74, 106, 137].filter((n) => n <= kmh).length
  gear = kmh < 0.5 ? 'N' : speed < 0 ? 'R' : k
  rpm = mix(rpm, clamp(790 + kmh * [0, 135, 79, 56, 44, 37][k] + gas * 270, 850, 7650), dt * 11)
  if (abs(speed) > 0.04) dirty = true
}
function follow(dt) {
  idle += dt
  if (started && !drag && mode !== 3 && idle > 0.29 && abs(speed) > 0.1) {
    orb = atan2(sin(orb), cos(orb)) * Math.exp(-dt * (reduced ? 24 : 3.2))
    lift = mix(lift, 0.293, 1 - Math.exp(-5 * dt))
  }
  camYaw += atan2(sin(yaw - camYaw), cos(yaw - camYaw)) * (1 - Math.exp(-dt * 6))
  let a = camYaw + orb
  if (mode === 4) {
    camera.position.copy(pos).add(v(0, 34, 8))
    camera.lookAt(pos)
    camera.fov = 52
  } else if (mode === 2) {
    camera.position
      .copy(
        v(0, [1.302, 1.68, 1.53, 1.66][selected], selected === 1 ? -1.09 : -0.47).applyQuaternion(
          car.group.quaternion,
        ),
      )
      .add(pos)
    camera.rotation.set(pitch - 0.101, yaw, roll * 0.7, 'YXZ')
    camera.fov = 72
  } else {
    const chase = started && mode !== 3
    chaseBlend = mix(chaseBlend, chase ? 1 : 0, reduced ? 1 : 1 - Math.exp(-dt * 5.8))
    let r = (mode === 1 ? 10.7 : mix(6.66, 7.65, chaseBlend)) * zoom
    r *= selected > 1 ? 0.76 : selected === 1 ? 1.13 : 1
    let elevation = lift + chaseBlend * 0.087
    let x = pos.x + sin(a) * cos(elevation) * r,
      z = pos.z + cos(a) * cos(elevation) * r
    let y = pos.y + sin(elevation) * r - clamp(pitch, -0.44, 0.44) * r * cos(orb) * 0.64
    for (let t = 0.2; t < 1; t += 0.14) {
      const floor = ground(mix(pos.x, x, t), mix(pos.z, z, t)) + 0.55
      y = max(y, pos.y + 1 + (floor - pos.y - 1) / t)
    }
    y = max(y, ground(x, z) + 0.65, pos.y + 0.43)
    camera.position.set(x, y, z)
    camera.lookAt(
      pos.x + (1 - chaseBlend) * 0.23 * cos(a),
      pos.y + mix(1.36, 1.13, chaseBlend),
      pos.z - (1 - chaseBlend) * 0.23 * sin(a),
    )
    camera.fov = mix(48, 55, chaseBlend) + abs(speed) * 0.18 + (boost && !reduced ? 5 : 0)
    let ratio = mix(1.047, 1.37, smooth(0.68, 1.41, camera.aspect))
    if (camera.aspect < ratio)
      camera.fov = (2 * Math.atan((Math.tan((camera.fov * PI) / 360) * ratio) / camera.aspect) * 180) / PI
  }
  camera.updateProjectionMatrix()
}
const sceneryTiles = scene.children.filter((o) => o.userData.scenery)
let frames = 0,
  spent = 0,
  lastDraw = -1
let lastX = NaN,
  lastZ = NaN,
  previousYaw = NaN
function optimize() {
  for (const o of sceneryTiles) {
    let b = o.geometry.boundingSphere
    o.visible = b.center.distanceTo(pos) < (o.layers.mask === 1 ? 237 : 390) + b.radius
  }
}
function loop(now) {
  requestAnimationFrame(loop)
  pad()
  if (stopped()) {
    last = 0
    return
  }
  let delta = last ? max(0.0001, (now - last) * 0.001) : 0.016
  last = now
  let dt = min(0.1, delta)
  slow = !!(active('q') && focus > 0.002)
  focus = clamp(focus + dt * (slow ? -0.22 : active('q') ? 0 : 0.084))
  race.update(delta, pos, abs(speed) > 0.2)
  if (slow) dt *= 0.44
  dusk.value = mix(dusk.value, golden, reduced ? 1 : 1 - Math.exp(-dt * 3.2))
  elapsed += dt
  const n = Math.ceil(dt * 100)
  for (let i = 0; i < n; i++) step(dt / n)
  follow(dt)
  time.value = reduced ? 0 : elapsed
  sky(camera.position, time.value)
  wind(time.value)
  instruments()
  if (engine && enabled) engine.run(abs(speed) * 3.6, rpm, throttle, offroad, selected, slip, boost, impact)
  impact = 0
  if (dirty) {
    optimize()
    if (!isFinite(lastX) || hypot(pos.x - lastX, pos.z - lastZ) > 0.053 || abs(yaw - previousYaw) > 0.02) {
      shadow()
      lastX = pos.x
      lastZ = pos.z
      previousYaw = yaw
    }
    dirty = false
  }
  if (frames && now - lastDraw < 32 && !drag && abs(speed) < 0.01 && !keys.size) return
  lastDraw = now
  renderer.render(scene, camera)
  if (frames++ > 8) {
    spent += delta
    if (frames > 32) {
      let fps = 24 / spent
      if (fps < 32 && scale > 0.77 && abs(speed) > 1) {
        scale = max(0.75, scale * 0.82)
        size()
      }
      if (abs(speed) < 0.03 && scale < min(devicePixelRatio, 1.65)) {
        scale = min(devicePixelRatio, 1.65)
        size()
      }
      frames = 0
      spent = 0
    }
  }
}
document.body.classList.add('ready')
loop(performance.now())
dial()
import { exportCar } from './export'
$('#export').onclick = async () => {
  const button = $('#export')
  try {
    button.disabled = true
    button.textContent = 'Preparing car…'
    await exportCar(selected)
    button.textContent = 'Download vehicle (.glb)'
  } catch (e) {
    console.error(e)
    button.textContent = 'Export failed · Try again'
  } finally {
    button.disabled = false
  }
}
