import type { Vehicle, Wheel } from './types'
import * as T from 'three'
import { Batch, canvas, label, PI, sin, cos, abs, max, mix, smooth } from '../render/mesh'

const ink = 0x0b0d1c,
  rubber = 0x191925,
  paint = 0xff2328,
  deep = 0xaa0b24,
  steel = 0xc3ccda,
  glow = 0xff9978
export function coupe(): Vehicle {
  const group = new T.Group(),
    body = new T.Group()
  group.add(body)
  const g = new Batch(),
    wheels: Wheel[] = [],
    brakes = new Batch()
  const box = g.box.bind(g),
    rod = g.rod.bind(g),
    line = (a: number[][], r = 0.007, c = ink) => g.line(a, r, c),
    panel = (pts: number[][], c = paint, m = 2) => g.quad(pts[0], pts[1], pts[2], pts[3], c, m)
  // A loft follows the hood, belt and haunches. Wheel wells interrupt the rocker panels.
  const frames = [
    [-2.29, 0.779, 0.575],
    [-2.23, 0.89, 0.646],
    [-2.06, 0.961, 0.71],
    [-1.72, 0.972, 0.792],
    [-1.4, 0.973, 0.824],
    [-1.13, 0.959, 0.829],
    [-0.83, 0.932, 0.819],
    [0, 0.928, 0.821],
    [0.59, 0.953, 0.842],
    [1.06, 0.98, 0.88],
    [1.47, 0.99, 0.896],
    [1.94, 0.974, 0.894],
    [2.17, 0.941, 0.876],
    [2.26, 0.855, 0.82],
  ]
  function section(z: number) {
    let i = frames.findIndex((q) => q[0] >= z - 0.00001)
    if (i <= 0) return i === 0 ? frames[0] : frames[frames.length - 1]
    let a = frames[i - 1],
      b = frames[i]
    return a.map((x: number, k: number) => mix(x, b[k], (z - a[0]) / (b[0] - a[0])))
  }
  function contour(s: number, z: number) {
    let [, w, h] = section(z),
      d = abs(abs(z) - 1.398),
      u = 1 - smooth(0.27, 0.7, d),
      flare = u * 0.055
    let under = d < 0.408 ? 0.353 + Math.sqrt(max(0, 0.408 ** 2 - d * d)) : 0.174
    let a = [
      [0.0, h + 0.012],
      [w * 0.65, h + 0.012],
      [w * 0.85, h + 0.025 + u * 0.018],
      [w - 0.009, h - 0.004],
      [w + 0.018 + flare * 0.68, h - 0.058],
      [w + 0.012 + flare, max(under + 0.006, h - 0.125)],
      [w - 0.006 + flare, max(under, 0.354)],
      [w - 0.032 + flare, under],
    ]
    return a.map(([x, y]) => [x * s, y, z])
  }
  let zs = frames.map((q) => q[0])
  for (let s of [-1, 1]) for (let i = 0; i <= 26; i++) zs.push(s * (1.398 + 0.40799 * cos((i * PI) / 26)))
  zs.sort((a: number, b: number) => a - b)
  for (let s of [-1, 1]) {
    let prev: number[][] | undefined
    for (let z of zs) {
      let p = contour(s, z)
      if (prev)
        for (let j = 0; j < 7; j++) {
          panel([prev[j], p[j], p[j + 1], prev[j + 1]], j === 6 ? 0xd81423 : paint)
        }
      prev = p
    }
    for (let k of [2, 4])
      line(
        frames.map((f) => contour(s, f[0])[k]),
        k === 2 ? 0.005 : 0.008,
        k === 2 ? glow : deep,
      )
    for (let q of [-1, 1]) {
      let z0 = 1.398 * q,
        inner: number[][] = [],
        outer: number[][] = [],
        edge: number[][] = []
      for (let i = 0; i <= 30; i++) {
        let t = (PI * i) / 30
        for (let [path, r, off] of [
          [inner, 0.384, 0.034],
          [outer, 0.422, 0.029],
          [edge, 0.454, 0.007],
        ] as const) {
          let z = z0 + cos(t) * r,
            y = 0.351 + sin(t) * r,
            w = section(z)[1] + 0.04 + 0.021 * sin(t)
          path.push([(w + off) * s, y, z])
        }
        if (i) {
          for (let [a, b, c, m] of [
            [inner, outer, paint, 2],
            [outer, edge, paint, 2],
          ] as const)
            panel([a[i - 1], a[i], b[i], b[i - 1]], c, m)
          let inset = (p: number[]) => [s * 0.66, p[1], p[2]]
          panel([inner[i - 1], inner[i], inset(inner[i]), inset(inner[i - 1])], ink, 0)
        }
      }
      line(inner, 0.012)
      line(edge, 0.006, deep)
      line(outer, 0.005, glow)
      for (let i of [0, 30]) {
        let a = inner[i],
          b = edge[i]
        panel([a, b, [b[0], 0.16, b[2]], [a[0], 0.16, a[2]]])
        line([a, [a[0], 0.16, a[2]]])
      }
    }
    box(s * 0.925, 0.208, 0, 0.119, 0.115, 1.99, paint, 2)
    box(s * 0.962, 0.142, 0, 0.094, 0.038, 2.08, ink)
    line(
      [
        [s * 0.99, 0.245, -0.99],
        [s * 0.987, 0.245, 0.99],
      ],
      0.009,
      glow,
    )
    // glazing, window seals, A and C pillars
    const belt = [
        [0.876, 0.822, -0.92],
        [0.896, 0.829, 0.1],
        [0.887, 0.863, 0.88],
        [0.81, 0.89, 1.6],
      ],
      top = [
        [0.661, 1.271, -0.193],
        [0.657, 1.323, 0.07],
        [0.66, 1.31, 0.652],
        [0.68, 1.274, 0.815],
      ]
    const side = (x: number, y: number, z: number) => [s * x, y, z]
    for (let i = 0; i < 3; i++)
      panel(
        [belt[i], top[i], top[i + 1], belt[i + 1]].map((p) => side(p[0], p[1], p[2])),
        paint,
      )
    let glass = [
      [0.874, 0.851, -0.849],
      [0.676, 1.252, -0.156],
      [0.673, 1.291, 0.085],
      [0.674, 1.275, 0.643],
      [0.704, 1.225, 0.796],
      [0.857, 0.943, 1.275],
      [0.89, 0.896, 0.735],
      [0.9, 0.861, 0.185],
    ].map(([x, y, z]) => side(x + 0.016, y, z))
    for (let i = 1; i < glass.length - 1; i++)
      g.tri(glass[6], glass[(6 + i) % 8], glass[(7 + i) % 8], ink, 3)
    line([...glass, glass[0]], 0.017)
    line([side(0.688, 1.285, 0.56), side(0.915, 0.886, 0.61)], 0.029)
    line([side(0.696, 1.279, 0.6), side(0.921, 0.89, 0.65)], 0.005, steel)
    line([
      side(0.899, 0.845, -0.836),
      side(0.962, 0.72, -0.866),
      side(0.955, 0.366, -0.866),
      side(0.941, 0.285, -0.806),
      side(0.955, 0.285, 0.635),
      side(0.971, 0.354, 0.71),
      side(0.989, 0.661, 0.79),
      side(0.974, 0.8, 0.76),
      side(0.911, 0.869, 0.755),
    ])
    box(s * 0.983, 0.743, 0.537, 0.026, 0.045, 0.164, ink)
    box(s * 0.999, 0.754, 0.537, 0.018, 0.019, 0.139, paint)
    rod(side(0.9, 0.863, -0.636), side(1.046, 0.913, -0.675), 0.023, ink)
    box(s * 1.103, 0.942, -0.681, 0.207, 0.094, 0.119, ink)
    box(s * 1.1, 0.963, -0.691, 0.216, 0.078, 0.113, paint, 2)
    box(s * 1.104, 0.943, -0.617, 0.177, 0.058, 0.009, steel, 4)
    // hood and lamp housings
    line(
      [
        side(0.702, 0.875, -0.835),
        side(0.636, 0.848, -1.35),
        side(0.557, 0.79, -1.83),
        side(0.467, 0.709, -2.16),
      ],
      0.006,
      deep,
    )
    let light = [
      side(0.441, 0.694, -2.147),
      side(0.837, 0.707, -2.132),
      side(0.897, 0.779, -1.876),
      side(0.554, 0.767, -1.907),
    ]
    panel(light, ink, 0)
    line([...light, light[0]], 0.014)
    for (let x of [0.606, 0.78]) {
      rod(side(x, 0.734, -2.04), side(x, 0.742, -2.07), 0.068, steel, 16, 4)
      rod(side(x, 0.742, -2.07), side(x, 0.746, -2.08), 0.044, 0xfff9db, 16, 0)
    }
    box(s * 0.742, 0.364, -2.213, 0.336, 0.352, 0.158, paint, 2)
    box(s * 0.74, 0.328, -2.292, 0.211, 0.141, 0.02, ink)
    for (let i = 0; i < 3; i++) box(s * 0.74, 0.288 + i * 0.042, -2.306, 0.192, 0.012, 0.016, 0x373845)
    box(s * 0.865, 0.21, -1.967, 0.17, 0.118, 0.34, paint, 2)
    box(s * 0.84, 0.554, -2.229, 0.13, 0.048, 0.088, 0xff9723)
    box(s * 0.857, 0.228, 2.079, 0.179, 0.15, 0.317, paint, 2)
  }
  box(0, 0.24, 0, 1.45, 0.235, 4.42, ink)
  box(0, 0.503, 0, 1.49, 0.27, 4.49, ink)
  // Roof camber, front and rear windscreens
  const roof = [
    [-0.207, 1.27, 0.667],
    [0.025, 1.326, 0.671],
    [0.47, 1.34, 0.669],
    [0.702, 1.318, 0.672],
    [0.827, 1.27, 0.68],
  ]
  for (let s of [-1, 1]) {
    let prev: number[][] | undefined
    for (let [z, h, w] of roof) {
      let p = [
        [0, h + 0.027, z],
        [s * w * 0.91, h + 0.012, z],
        [s * w, h, z],
        [s * w, h - 0.031, z],
      ]
      if (prev) for (let j = 0; j < 3; j++) panel([prev[j], prev[j + 1], p[j + 1], p[j]])
      prev = p
    }
    line(
      roof.map(([z, h, w]) => [s * w, h, z]),
      0.008,
      deep,
    )
  }
  for (let rear of [false, true]) {
    let a: number[][] = [],
      b: number[][] = []
    for (let i = -10; i <= 10; i++) {
      let u = i / 10,
        t = 1 - u * u
      a.push([u * 0.659, 1.265 + t * 0.031, rear ? 0.821 : -0.198])
      b.push([
        u * (rear ? 0.807 : 0.882),
        rear ? 0.906 : 0.846,
        (rear ? 1.61 : -0.92) + (rear ? 1 : -1) * t * 0.095,
      ])
      let k = i + 10
      if (k) panel([a[k - 1], a[k], b[k], b[k - 1]], ink, 3)
    }
    line(a, 0.013)
    line(b, 0.014)
    for (let j of [0, 20]) {
      line([a[j], b[j]], 0.038, paint)
      line([a[j], b[j]], 0.021)
    }
    if (rear)
      for (let u = 0.2; u < 0.99; u += 0.116)
        line(
          a.map((p, i) => p.map((x: number, j: number) => mix(x, b[i][j], u) + (j === 1 ? 0.004 : 0))),
          0.002,
          0x27374b,
        )
  }
  // bumper returns
  for (let z of [-2.29, 2.26]) {
    let h = section(z)[2],
      w = section(z)[1]
    box(0, h / 2 + 0.087, z * 0.969, w * 2, h - 0.151, 0.151, paint, 2)
    box(0, 0.21, z * 0.928, 1.77, 0.13, 0.331, paint, 2)
    box(0, 0.141, z * 0.939, 1.866, 0.044, 0.371, ink)
  }
  box(0, 0.355, -2.302, 1.078, 0.214, 0.046, ink)
  for (let i = 0; i < 5; i++) box(0, 0.28 + i * 0.034, -2.328, 0.938, 0.009, 0.009, 0x39374a)
  box(0, 0.545, -2.303, 0.855, 0.076, 0.025, ink)
  // tail panel
  box(0, 0.687, 2.275, 1.756, 0.235, 0.032, ink)
  box(0, 0.529, 2.272, 1.713, 0.039, 0.046, deep)
  box(0, 0.27, 2.27, 1.582, 0.164, 0.085, ink)
  box(0, 0.379, 2.259, 1.73, 0.103, 0.081, paint, 2)
  line(
    [
      [-0.863, 0.461, 2.308],
      [0.863, 0.461, 2.308],
    ],
    0.009,
    deep,
  )
  line(
    [
      [-0.86, 0.821, 2.285],
      [0.86, 0.821, 2.285],
    ],
    0.01,
    ink,
  )
  box(0, 0.487, 2.307, 0.567, 0.241, 0.048, ink)
  box(0, 0.487, 2.328, 0.52, 0.211, 0.014, 0xf6f5dc, 0)
  for (let s of [-1, 1]) {
    for (let x of [0.467, 0.718]) {
      let z = 2.29
      for (let [r, c] of [
        [0.116, 0x080615],
        [0.1, 0x7b0621],
        [0.089, 0xed1130],
        [0.077, 0xff4842],
        [0.061, 0xad0c26],
        [0.05, 0xfc1529],
      ]) {
        rod([s * x, 0.697, z], [s * x, 0.697, z + 0.009], r, c, 32, 0)
        z += 0.009
      }
      brakes.rod([s * x, 0.697, z], [s * x, 0.697, z + 0.006], 0.082, 0xffac72, 28, 0)
      line(
        [
          [s * x - 0.05, 0.752, z],
          [s * x + 0.003, 0.767, z],
        ],
        0.007,
        0xffbeb3,
      )
    }
    box(s * 0.593, 0.56, 2.307, 0.421, 0.031, 0.018, ink)
    box(s * 0.535, 0.563, 2.32, 0.25, 0.017, 0.015, 0xffd4b0)
    for (let i = 0; i < 2; i++) {
      let x = s * (0.575 + i * 0.16)
      rod([x, 0.234, 2.21], [x, 0.234, 2.389], 0.082, steel, 28, 4)
      rod([x, 0.234, 2.39], [x, 0.234, 2.396], 0.063, ink, 28, 0)
    }
    for (let i = 0; i < 3; i++) box(s * (0.144 + i * 0.144), 0.192, 2.24, 0.024, 0.113, 0.222, ink)
    // swept wing
    for (let dx of [-0.031, 0.031]) {
      let x = s * 0.688 + dx
      panel(
        [
          [x, 0.871, 1.842],
          [x, 0.883, 2.093],
          [x, 1.154, 2.16],
          [x, 1.145, 2.04],
        ],
        paint,
      )
    }
    box(s * 0.688, 1.012, 2.047, 0.058, 0.255, 0.079, paint, 2)
    box(s * 0.97, 1.157, 2.067, 0.033, 0.117, 0.319, paint, 2)
    box(s * 0.97, 1.207, 2.067, 0.034, 0.014, 0.321, ink)
  }
  box(0, 1.154, 2.068, 1.918, 0.057, 0.226, paint, 2)
  box(0, 1.133, 2.079, 1.942, 0.023, 0.244, ink)
  line(
    [
      [-0.957, 1.181, 2.182],
      [0.957, 1.181, 2.182],
    ],
    0.007,
    glow,
  )
  box(0, 0.893, 2.003, 0.44, 0.025, 0.061, ink)
  box(0, 0.897, 2.039, 0.402, 0.014, 0.019, 0xff4646)
  let tail = brakes.build(body)
  tail.visible = false
  const plate = canvas(512, 214)
  plate.fillStyle = '#fbf9e6'
  plate.fillRect(0, 0, 512, 214)
  plate.fillStyle = '#123433'
  plate.textAlign = 'center'
  plate.font = 'bold 53px sans-serif'
  plate.fillText('湘 南  ３３０', 256, 60)
  plate.font = 'bold 143px monospace'
  plate.fillText('86-73', 278, 189)
  plate.font = 'bold 45px sans-serif'
  plate.fillText('な', 32, 165)
  label(body, 0, 0.487, 2.341, 0.522, 0.211, plate)
  let logo = canvas(512, 96)
  logo.font = 'italic 900 73px sans-serif'
  logo.fillStyle = '#eeeef6'
  logo.textAlign = 'center'
  logo.fillText('K A I    /    R', 256, 78)
  label(body, 0, 0.707, 2.3, 0.468, 0.09, logo)
  g.build(body)
  for (let s of [-1, 1])
    for (let z of [-1.398, 1.398]) {
      const swivel = new T.Group()
      swivel.position.set(s * 0.916, 0.361, z)
      group.add(swivel)
      let w = new Batch()
      const disc = (a: number, b: number, r: number, c: number, m = 1) =>
        w.rod([s * a, 0, 0], [s * b, 0, 0], r, c, 48, m)
      disc(-0.159, 0.126, 0.365, ink)
      disc(0.125, 0.144, 0.346, rubber)
      disc(0.144, 0.148, 0.313, ink)
      disc(0.149, 0.153, 0.289, steel, 4)
      disc(0.154, 0.155, 0.274, 0x454154)
      disc(0.156, 0.157, 0.256, ink)
      disc(0.158, 0.16, 0.216, 0x696575, 4)
      disc(0.161, 0.163, 0.187, 0x343442)
      for (let i = 0; i < 6; i++) {
        let a = (i * PI) / 3
        let p = (d: number, t: number, x: number) => [
          s * x,
          d * cos(a) - t * sin(a),
          d * sin(a) + t * cos(a),
        ]
        let pts = [
          p(0.051, -0.043, 0.183),
          p(0.267, -0.029, 0.174),
          p(0.267, 0.033, 0.174),
          p(0.051, 0.043, 0.183),
        ]
        w.quad(pts[0], pts[1], pts[2], pts[3], 0xc6c7d1, 4)
        w.quad(pts[0], pts[1], p(0.266, -0.043, 0.16), p(0.054, -0.05, 0.163), 0x383344)
        w.line([pts[2], pts[3]], 0.005, steel)
        w.rod(p(0.053, 0, 0.186), p(0.053, 0, 0.193), 0.013, ink, 8)
      }
      disc(0.172, 0.185, 0.084, 0x898895, 4)
      disc(0.185, 0.194, 0.039, ink)
      disc(0.195, 0.196, 0.023, paint)
      const wheel = w.build(swivel)
      wheels.push({ wheel, swivel, front: z < 0 })
    }
  const ctx = canvas(256, 512)
  ctx.filter = 'blur(9px)'
  ctx.fillStyle = '#040318e8'
  ctx.fillRect(24, 34, 208, 444)
  const contact = label(group, 0, 0.028, 0, 2.68, 5.38, ctx)
  contact.rotation.x = -PI / 2
  contact.layers.set(1)
  return { group, body, wheels, tail }
}
