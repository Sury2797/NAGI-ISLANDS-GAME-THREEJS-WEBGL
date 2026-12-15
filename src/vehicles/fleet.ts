import type { Vehicle, Wheel, VehicleSpec } from './types'
import * as T from 'three'
import { Batch, canvas, label, tau, sin, cos } from '../render/mesh'
import { coupe } from './coupe'

const dark = 0x101724,
  alloy = 0xc6d3dc,
  bone = 0xfff1cb
export const fleet: VehicleSpec[] = [
  ['Kai R', 'Street coupe', 9.9, 44, 1, 0.64, 0xff4030],
  ['Sable 4', 'Rally truck', 8.6, 39, 0.88, 0.97, 0xefa52c],
  ['Aero 600', 'Sport bike', 13.1, 53, 1.18, 0.56, 0x26bfdb],
  ['Ridge 250', 'Trail bike', 11.5, 37, 1.34, 1, 0xc3eb4f],
]
export function vehicle(id: number): Vehicle {
  if (!id) return coupe()
  let group = new T.Group(),
    body = new T.Group(),
    g = new Batch(),
    light = new Batch(),
    wheels: Wheel[] = []
  const bike = id > 1,
    trail = id === 3,
    paint = fleet[id][6],
    R = bike ? (trail ? 0.358 : 0.316) : 0.453
  group.add(body)
  const box = g.box.bind(g),
    rod = g.rod.bind(g)
  const ball = (x: number, y: number, z: number, w: number, h: number, d: number, c: number, m = 1) => {
    let prev: number[][] | undefined
    for (let i = 0; i <= 10; i++) {
      let a = (Math.PI * i) / 10,
        ring: number[][] = []
      for (let j = 0; j <= 16; j++) {
        let b = (tau * j) / 16
        ring.push([x + w * sin(a) * cos(b), y + h * cos(a), z + d * sin(a) * sin(b)])
        if (prev && j) g.quad(prev[j - 1], prev[j], ring[j], ring[j - 1], c, m)
      }
      prev = ring
    }
  }
  for (let z of [-1, 1])
    for (let s of bike ? [1] : [-1, 1]) {
      let swivel = new T.Group(),
        w = new Batch()
      swivel.position.set(bike ? 0 : s * 0.94, R, z * (bike ? 0.749 : 1.326))
      group.add(swivel)
      let width = bike ? (z < 0 ? 0.076 : 0.102) : 0.173
      const disc = (r: number, u: number, c: number, m = 1) => w.rod([-u, 0, 0], [u, 0, 0], r, c, 36, m)
      disc(R, width, dark)
      disc(R * 0.83, width + 0.004, 0x292934)
      disc(R * 0.718, width + 0.007, alloy, 4)
      disc(R * 0.65, width + 0.011, dark)
      disc(R * 0.45, width + 0.014, 0x59616e, 4)
      for (let j = 0; j < (trail ? 22 : 7); j++) {
        let a = (j * tau) / (trail ? 22 : 7)
        for (let k of [-1, 1])
          w.rod(
            [k * (width + 0.022), 0, 0],
            [k * (width + 0.02), R * 0.685 * sin(a), R * 0.685 * cos(a)],
            trail ? 0.006 : 0.021,
            trail ? alloy : paint,
            6,
          )
      }
      disc(0.067, width + 0.04, dark)
      disc(0.04, width + 0.052, alloy, 4)
      if (id !== 2)
        for (let j = 0; j < 28; j++) {
          let a = (tau * j) / 28,
            D = R - 0.006
          w.rod([-width, D * sin(a), D * cos(a)], [width, D * sin(a), D * cos(a)], 0.018, 0x242631, 5)
        }
      wheels.push({ swivel, wheel: w.build(swivel), front: z < 0 })
    }
  if (!bike) {
    box(0, 0.584, 0, 1.67, 0.61, 4.12, dark)
    box(0, 1.01, 0, 2.014, 0.486, 4.344, paint, 2)
    box(0, 0.66, 0, 1.91, 0.349, 1.75, paint, 2)
    box(0, 1.277, -1.513, 1.96, 0.13, 1.29, paint, 2)
    box(0, 1.546, 0.454, 1.868, 0.654, 2.68, dark, 3)
    for (let s of [-1, 1]) {
      box(s * 1.006, 1.065, 0.3, 0.038, 0.038, 3.19, dark)
      for (let z of [-0.67, 0.29, 1.15]) {
        box(s * 1.013, 1.126, z, 0.043, 0.044, 0.199, alloy, 4)
        box(s * 1.013, 0.988, z + 0.19, 0.026, 0.444, 0.012, dark)
      }
      box(s * 0.849, 1.602, 1.806, 0.069, 0.589, 0.061, dark)
      box(s * 0.552, 1.823, 1.806, 0.569, 0.035, 0.033, dark)
      box(s * 0.581, 1.28, 1.807, 0.532, 0.029, 0.033, dark)
      box(s * 0.926, 1.239, 0.436, 0.157, 0.045, 2.793, dark)
      box(s * 1.04, 0.491, 0.045, 0.215, 0.054, 1.56, alloy, 4)
    }
    box(0, 1.91, 0.44, 1.999, 0.146, 2.93, bone, 2)
    box(0, 1.057, -2.189, 1.884, 0.32, 0.071, dark)
    for (let i = -4; i < 5; i++) box(0.136 * i, 1.06, -2.233, 0.036, 0.271, 0.031, alloy, 4)
    box(0, 0.69, 2.062, 1.964, 0.52, 0.24, paint, 2)
    box(0, 0.558, 2.194, 2.09, 0.174, 0.27, dark)
    box(0, 0.672, -2.13, 2.09, 0.25, 0.29, dark)
    for (let s of [-1, 1]) {
      for (let z of [-0.88, 0.036, 1.766]) box(s * 0.942, 1.54, z, 0.094, 0.624, 0.106, paint, 2)
      box(s * 1.02, 0.475, 0, 0.131, 0.107, 1.68, dark)
      box(s * 0.697, 2.048, 0.421, 0.054, 0.099, 2.412, dark)
      box(s * 1.06, 1.447, -0.866, 0.282, 0.178, 0.123, dark)
      box(s * 0.862, 0.999, 2.19, 0.24, 0.314, 0.05, 0xb7101b)
      box(s * 0.862, 0.96, 2.22, 0.216, 0.073, 0.012, bone)
      light.box(s * 0.862, 1.1, 2.235, 0.22, 0.113, 0.03, 0xff6842)
      rod([s * 0.78, 1.061, -2.206], [s * 0.78, 1.061, -2.252], 0.142, bone, 24)
      for (let z of [-1.326, 1.326]) {
        let arc = []
        for (let j = 0; j < 17; j++)
          arc.push([s * 1.04, 0.474 + 0.54 * sin((j * Math.PI) / 16), z + 0.56 * cos((j * Math.PI) / 16)])
        g.line(arc, 0.082, dark, 1, 7)
      }
    }
    rod([0, 1.172, 2.127], [0, 1.172, 2.466], 0.473, dark, 36)
    rod([0, 1.172, 2.466], [0, 1.172, 2.483], 0.315, bone, 32)
    rod([0, 1.172, 2.483], [0, 1.172, 2.493], 0.243, 0x394050, 32)
    for (let i = 0; i < 5; i++) box(0, 2.1, -0.58 + i * 0.48, 1.66, 0.065, 0.062, dark)
  } else {
    let H = trail ? 0.128 : 0
    ball(0, 0.526, 0, 0.24, 0.297, 0.35, 0x303541)
    ball(0, 0.78 + H, -0.216, 0.235, 0.224, 0.341, paint, 2)
    ball(0, 0.772 + H, 0.24, 0.191, 0.093, 0.438, dark)
    ball(0, 0.81 + H, 0.621, 0.164, 0.091, 0.256, paint, 2)
    ball(0, 1.004 + H, -0.626, 0.23, 0.198, 0.216, paint, 2)
    ball(0, 1.115 + H, -0.694, 0.18, 0.172, 0.144, dark, 3)
    box(0, 0.99 + H, -0.848, 0.304, 0.05, 0.028, 0xfff9da)
    box(0, 0.806 + H, 0.882, 0.21, 0.052, 0.021, 0xd92a25)
    light.box(0, 0.806 + H, 0.901, 0.21, 0.052, 0.015, 0xff815d)
    rod([-0.389, 1 + H, -0.517], [0.389, 1 + H, -0.517], 0.027, dark)
    for (let s of [-1, 1]) {
      rod([s * 0.129, R, -0.75], [s * 0.129, 1.04 + H, -0.47], 0.036, 0xefad46)
      rod([s * 0.141, R, 0.75], [s * 0.141, 0.47, 0], 0.041, alloy)
      rod([s * 0.16, 0.45, 0], [s * 0.126, 0.8 + H, 0.67], 0.038, paint)
      rod([s * 0.189, 0.368, 0.21], [s * 0.184, 0.63, 0.83], 0.061, alloy, 10, 4, 0.089)
      rod([s * 0.185, 0.63, 0.83], [s * 0.185, 0.642, 0.868], 0.061, dark)
      if (!trail) ball(s * 0.176, 0.549, -0.21, 0.096, 0.281, 0.25, paint, 2)
      // Rider's boots, legs and gauntlets
      let foot: [number, number, number] = [s * 0.228, 0.492, 0.18],
        knee: [number, number, number] = [s * 0.266, 0.77 + H, -0.139],
        hip = [s * 0.115, 0.927 + H, 0.237]
      rod(foot, knee, 0.082, 0x252937, 10)
      rod(knee, hip, 0.111, dark, 10, 1, 0.128)
      ball(...foot, 0.078, 0.074, 0.143, dark)
      ball(...knee, 0.099, 0.105, 0.111, 0x424453)
      let hand: [number, number, number] = [s * 0.33, 1 + H, -0.508],
        elbow = [s * 0.315, 1.104 + H, -0.13],
        shoulder: [number, number, number] = [s * 0.193, 1.33 + H, -0.074]
      rod(hand, elbow, 0.068, dark)
      rod(elbow, shoulder, 0.094, dark)
      ball(...shoulder, 0.106, 0.111, 0.113, paint, 2)
      ball(...hand, 0.068, 0.071, 0.074, dark)
    }
    rod([0, 0.902 + H, 0.244], [0, 1.334 + H, -0.084], 0.182, dark, 14, 1, 0.223)
    ball(0, 1.196 + H, 0.208, 0.192, 0.256, 0.114, 0x384159)
    box(0, 1.2 + H, 0.32, 0.213, 0.045, 0.023, paint)
    ball(0, 1.56 + H, -0.218, 0.176, 0.195, 0.206, alloy, 4)
    ball(0, 1.56 + H, -0.212, 0.054, 0.199, 0.211, paint, 2)
    ball(0, 1.578 + H, -0.299, 0.185, 0.112, 0.162, dark, 3)
    box(0, 1.55 + H, -0.012, 0.111, 0.042, 0.014, paint)
  }
  g.build(body)
  const tail = light.build(body)
  tail.visible = false
  let c = canvas(128, 256)
  c.filter = 'blur(10px)'
  c.fillStyle = '#060717d1'
  c.fillRect(17, 20, 94, 214)
  let shade = label(group, 0, 0.034, 0, bike ? 1.06 : 2.98, bike ? 2.81 : 5.88, c)
  shade.layers.set(1)
  shade.rotation.x = -Math.PI / 2
  return { group, body, wheels, tail }
}
