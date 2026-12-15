import * as T from 'three'
import { Batch, rand, pick, tint, PI, tau, sin, cos, abs, max, min, hypot, mix } from '../render/mesh'
import { ground, isles, paths, roadDist } from './land'

export const blocks: [number, number, number][] = [],
  rails: [number, number, number, number][] = []
const ink = 0x1d2a3b,
  red = 0xed392c,
  white = 0xfff9df
export function populate(scene: T.Scene) {
  let g = new Batch()
  const box = g.box.bind(g),
    rod = g.rod.bind(g)
  function flush() {
    if (g.p.length) g.build(scene, undefined, 0)
  }
  function solid(x: number, z: number, r: number) {
    blocks.push([x, z, r])
  }
  function rock(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: number | number[],
    n = 8,
    leaf = false,
  ) {
    const ring = [],
      top = []
    for (let j = 0; j < n; j++) {
      let a = (j * tau) / n,
        f = rand(0.8, 1.12),
        X = sin(a) * f * w,
        Z = cos(a) * f * d
      ring.push([x + X, y + h * rand(-0.35, 0.06), z + Z])
      top.push([x + 0.74 * X, y + h * rand(0.43, 0.86), z + 0.74 * Z])
    }
    let peak = [x - 0.24 * w, y + h, z - 0.12 * d],
      low = [x, y - h * 0.91, z]
    for (let j = 0; j < n; j++) {
      let k = (j + 1) % n
      g.quad(ring[j], ring[k], top[k], top[j], leaf ? tint(c, 0.83) : c, 1)
      g.tri(top[j], top[k], peak, c, 1)
      g.tri(ring[k], ring[j], low, tint(c, 0.59), 1)
    }
  }
  function palm(x: number, z: number, h: number) {
    if (roadDist(x, z) < 5.85) return
    let y = ground(x, z) - 0.3,
      lean = rand(-0.2, 0.2),
      a = [x, y, z]
    for (let i = 1; i <= 14; i++) {
      let k = i / 14,
        b = [x + lean * h * k * k, y + k * h, z + h * 0.117 * sin(k * 2)]
      rod(a, b, h * (0.025 - k * 0.011), i % 2 ? 0x885038 : 0xa9663c, 8, 1, h * (0.022 - k * 0.011))
      a = b
    }
    solid(x, z, 0.24)
    for (let j = 0; j < 16; j++) {
      let angle = 2.398 * j,
        u = sin(angle),
        w = cos(angle),
        l = rand(0.32, 0.54) * h,
        dy = j / 18 + 0.13,
        c = pick([0x218750, 0x388f36, 0x268148, 0x6cb52b, 0x82b929])
      let point = (t: number, b = 0) => [
        a[0] + l * (u * t + w * b),
        a[1] + l * (dy * t - 0.84 * t * t - abs(b) * 0.93),
        a[2] + l * (w * t - u * b),
      ]
      let prev = a
      for (let k = 1; k <= 12; k++) {
        let f = k / 12,
          p = point(f)
        for (let s of [-1, 1]) {
          let b = s * 0.108 * sin((0.1 + f * 0.85) * PI)
          g.quad(prev, p, point(f + 0.095, b * 0.94), point(f + 0.024, b), s > 0 ? c : tint(c, 0.72), 0)
        }
        prev = p
      }
    }
  }
  function tree(x: number, z: number, h: number, pine = false) {
    let y = ground(x, z)
    rod([x, y - 0.6, z], [x, y + h * 0.68, z], 0.046 * h, 0x674032, 6, 1, 0.019 * h)
    solid(x, z, h * 0.038)
    if (pine) {
      for (let k = 0; k < 3; k++)
        rod(
          [x, y + (0.23 + k * 0.19) * h, z],
          [x, y + h * (0.67 + k * 0.17), z],
          h * (0.262 - k * 0.04),
          [0x126146, 0x25834b, 0x449c44][k],
          8,
          1,
          0.027,
        )
    } else {
      let c = pick([0x43a339, 0x61ab29, 0x2c9438, 0x479f2c])
      for (let k = 0; k < 6; k++) {
        let a = k * 2.39
        rock(
          x + h * 0.23 * cos(a),
          y + (0.56 + k * 0.058) * h,
          z + h * 0.21 * sin(a),
          h * 0.299,
          h * 0.274,
          h * 0.266,
          tint(c, 0.72 + k * 0.075),
          7,
          true,
        )
      }
    }
  }
  function house(x: number, z: number, w: number, d: number, h: number, c: number) {
    let y = ground(x, z)
    box(x, y + h * 0.5 - 1, z, w, h + 2, d, white)
    for (let s of [-1, 1]) {
      let p = (a: number, b: number, e: number) => [x + a, y + h + b, z + e]
      g.quad(
        p(-w * 0.55, 0, s * d * 0.57),
        p(w * 0.55, 0, s * d * 0.57),
        p(w * 0.55, 2, 0),
        p(-w * 0.55, 2, 0),
        c,
        1,
      )
      g.tri(p(s * w * 0.5, 0, d * 0.5), p(s * w * 0.5, 0, -d * 0.5), p(s * w * 0.5, 2, 0), white, 1)
      for (let a = -1; a <= 1; a++) {
        box(x + w * a * 0.3, y + h * 0.58, z + s * d * 0.505, w * 0.16, 1.85, 0.091, 0x2f5571)
        box(x + s * w * 0.501, y + h * 0.58, z + d * a * 0.3, 0.09, 1.85, d * 0.16, 0x2f5571)
        box(x + w * a * 0.3, y + h * 0.58, z + s * d * 0.52, 0.074, 1.85, 0.058, white)
      }
    }
    solid(x, z, max(w, d) * 0.61)
  }
  // The beacon and keeper's cottage
  const X = 46,
    Z = -56,
    Y = ground(X, Z)
  let tower = (a: number, b: number, r: number, c: number, r2 = r) =>
    rod([X, Y + a, Z], [X, Y + b, Z], r, c, 32, 1, r2)
  tower(-6, 1, 3.6, 0xd4c6a5)
  for (let i = 0; i < 5; i++)
    tower(1 + i * 3.28, 4.28 + i * 3.28, 2.77 - i * 0.226, i % 2 ? red : white, 2.544 - i * 0.226)
  for (let i = 0; i < 4; i++) box(X, Y + 3 + i * 4, Z + 2.6 - i * 0.275, 0.55, 1.15, 0.21, ink)
  tower(17.4, 17.99, 1.79, ink, 2.59)
  tower(18, 18.45, 2.65, white)
  tower(18.45, 20.87, 1.54, 0x21415b)
  tower(20.87, 21.21, 2.03, red)
  tower(21.21, 22.68, 2.1, red, 0.23)
  tower(22, 24.25, 0.087, ink)
  for (let i = 0; i < 16; i++) {
    let p = (a: number, r: number, h: number) => [
      X + r * sin((a * tau) / 16),
      Y + h,
      Z + r * cos((a * tau) / 16),
    ]
    rod(p(i, 2.54, 18.45), p(i, 2.54, 19.42), 0.042, ink)
    rod(p(i, 2.54, 19.42), p(i + 1, 2.54, 19.42), 0.049, ink)
    rod(p(i, 1.56, 18.45), p(i, 1.56, 20.87), 0.077, white)
  }
  solid(X, Z, 3.25)
  house(41, -62, 7, 4, 3.4, red)
  for (let [x, z] of [
    [-270, -19],
    [-259, -25],
    [-269, -34],
    [-284, -6],
    [-276, 2],
    [-281, 12],
    [-251, -43],
    [-240, -32],
    [-234, -37],
    [-126, 129],
    [-113, 131],
    [-57, 112],
    [-32, -170],
    [-46, -184],
    [-32, -185],
    [-7, -168],
  ]) {
    if (roadDist(x, z) > 8)
      house(x, z, rand(6, 10), rand(6, 9), pick([4, 6.7]), pick([0xef6239, 0x2f5265, 0x4773a3]))
  }
  let wind: T.Mesh[] = []
  for (let [x, z] of [
    [-69, 113],
    [-85, 121],
    [-77, 90],
    [-199, -202],
    [-216, -216],
    [-243, -203],
  ]) {
    let y = ground(x, z)
    rod([x, y - 1, z], [x, y + 28, z], 1.31, white, 12, 1, 0.59)
    solid(x, z, 1.4)
    box(x, y + 28, z, 2, 1.9, 3.4, white)
    let b = new Batch()
    for (let i = 0; i < 3; i++) {
      let f = (i * tau) / 3,
        p = (d: number, t: number) => [d * sin(f) + t * cos(f), d * cos(f) - t * sin(f), 0]
      b.quad(p(0.41, 0), p(4, -1.32), p(12, 0), p(4, 0.5), white, 1)
    }
    b.rod([0, 0, -1], [0, 0, 1], 0.89, white, 16)
    let wheel = b.build(scene)
    wheel.position.set(x, y + 28, z + 2)
    wind.push(wheel)
  }
  flush()
  // Cut steel barriers, reflectors and the utility line
  let previous: number[][] | undefined
  for (let [i, p] of paths[0].entries()) {
    let [x, z] = p.offset(5.27),
      y = ground(x, z)
    if (i % 3 === 0) {
      let q = paths[0][Math.min(i + 3, paths[0].length - 1)]
      if (
        q &&
        q !== p &&
        roadDist(x, z) > 4.9 &&
        (i < 130 || i > paths[0].length - 27 || p.z < -180 || p.x < -295 || (p.z > 32 && p.x > -30))
      ) {
        let [a, b] = q.offset(5.27),
          e = ground(a, b)
        rod([x, y - 0.18, z], [x, y + 0.91, z], 0.079, 0xb1bbc1, 6)
        rails.push([x, z, a, b])
        for (let [h, c, r] of [
          [0.55, 0x8298a5, 0.072],
          [0.68, 0xb8c9cf, 0.109],
          [0.775, white, 0.044],
        ])
          rod([x, y + h, z], [a, e + h, b], r, c, 6)
        if (i % 6 === 0) {
          rod([x, y + 0.9, z], [x, y + 1.04, z], 0.092, ink)
          rod([x, y + 0.97, z], [x, y + 1.05, z], 0.102, 0xff8615, 8, 0)
        }
      }
    }
    if (i % 18 === 4) {
      let [a, b] = p.offset(-6.54),
        h = ground(a, b)
      if (roadDist(a, b) < 5.3) {
        previous = undefined
        continue
      }
      let top = h + 9.1
      rod([a, h - 0.66, b], [a, top, b], 0.142, 0x535054, 9, 1, 0.097)
      let ends: number[][] = []
      for (let k of [-1, 1]) {
        let l = top + (k === 1 ? -0.36 : -1.46)
        rod([a - p.u * 1.28, l, b - p.w * 1.28], [a + p.u * 1.28, l, b + p.w * 1.28], 0.062, ink)
        for (let d of [-1.09, 0.89]) {
          let A = a + p.u * d,
            B = b + p.w * d
          rod([A, l, B], [A, l + 0.268, B], 0.064, 0x44545d)
          let end = [A, l + 0.28, B]
          let old = previous?.[ends.length]
          if (old) {
            let pts = []
            for (let j = 0; j <= 9; j++)
              pts.push(
                end.map(
                  (u: number, n: number) =>
                    mix(old[n], u, j / 9) - (n === 1 ? sin((PI * j) / 9) * 0.75 : 0),
                ),
              )
            g.line(pts, 0.019, 0x222739, 0, 4)
          }
          ends.push(end)
        }
      }
      previous = ends
      solid(a, b, 0.15)
    }
  }
  flush()
  // Low cliffs and sea stacks
  for (let p of paths[0]) {
    if (rand() < 0.46) continue
    let [x, z] = p.offset(rand(10, 26)),
      h = ground(x, z)
    if (h > 5 || (z > 81 && x < -61)) continue
    let d = rand(0.76, 4.3)
    rock(x, 0, z, d, rand(1.5, 6), d * 0.79, pick([0x495767, 0x787f7c, 0x44556a]))
  }
  for (let [x, z, h] of [
    [-6.6, -6, 10.4],
    [-8.3, -11, 7],
    [-6, -23, 9],
    [-1, -34, 8],
    [15, -51, 7.6],
    [32, -49, 6.4],
    [39, -52, 7],
    [48, -61, 5],
    [56, -55, 6],
    [12, -35, 5.5],
    [6.7, 11, 10],
  ])
    palm(x, z, h)
  for (let [x, z] of [
    [79, -66],
    [92, -70],
    [110, -49],
    [127, -59],
    [68, -108],
    [174, 20],
    [-44, 223],
    [-61, 216],
  ]) {
    let r = rand(4, 13)
    let high = rand(5, 13)
    rock(x, 1, z, r, high, r * 0.82, 0x485a70)
    for (let j = 0; j < 6; j++) {
      let a = (tau * j) / 6
      rock(
        x + r * 0.32 * sin(a),
        high * 0.87,
        z + r * 0.26 * cos(a),
        r * 0.35,
        high * 0.23,
        r * 0.38,
        0x65a13e,
        7,
        true,
      )
    }
    for (let k = 0; k < 26; k++) {
      let a = (k * tau) / 26
      let pt = (t: number, d: number) => [x + d * sin(t) * r, 0.053, z + d * cos(t) * r * 0.82]
      g.quad(pt(a, 1), pt(a + 0.22, 1), pt(a + 0.19, 1.16), pt(a, 1.27), 0xabf5f9)
    }
  }
  for (let i = 0; i < 1430; i++) {
    let x = rand(-333, 38),
      z = rand(-267, 170),
      h = ground(x, z),
      d = roadDist(x, z)
    if (
      d < 6.95 ||
      h < 4 ||
      hypot(x, z) < 34 ||
      (x > 16 && z > -65 && z < -23) ||
      blocks.some(([a, b, r]) => hypot(a - x, b - z) < r + 2)
    )
      continue
    if (h < 12 && d < 13 && rand() < 0.45) palm(x, z, rand(6, 11))
    else tree(x, z, rand(4, 10), h > 22 || (x < -178 && z < -80))
    if (g.p.length > 510000) flush()
  }
  for (let j = 0; j < 100; j++) {
    let x = rand(-21, -7),
      z = rand(-37, 16)
    if (roadDist(x, z) > 8.1 && z < -6) tree(x, z, rand(3, 10))
  }
  flush()
  for (let k of isles) {
    const { bridge: path, pass, X, Z, r, dx, dz, paint, port } = k
    const n = path.length - 1
    const p = (i: number, b: number, h: number) => {
      let q = path[i]
      return [q.x - dz * b, k.deck(i / n) + h, q.z + dx * b]
    }
    for (let j = 7; j < n - 7; j += 4) {
      let end = min(j + 4, n - 7)
      g.quad(p(j, -5.55, -0.5), p(j, 5.55, -0.5), p(end, 5.55, -0.5), p(end, -5.55, -0.5), ink, 1)
      for (let s of [-1, 1]) {
        let b = s * 5.37,
          A = p(j, b, 0),
          B = p(end, b, 0)
        rails.push([A[0], A[2], B[0], B[2]])
        rod(p(j, b, -0.34), p(end, b, -0.34), 0.47, 0x545c67, 6)
        rod(A, p(j, b, 1.25), 0.093, white, 6)
        for (let h of [0.48, 1.17]) rod(p(j, b, h), p(end, b, h), 0.082, white, 6)
        if (j % 20 === 7) rod(p(j, b, -0.36), [A[0], -3, A[2]], 0.65, 0x9caaaa, 8, 1, 1.25)
      }
    }
    for (let i of [Math.round(n * 0.22), Math.round(n * 0.72)]) {
      for (let s of [-1, 1]) {
        let b = s * 6.1
        rod(p(i, b, -22), p(i, b, 32), 1.04, paint, 6, 1, 0.57)
        for (let m = -6; m <= 6; m++)
          if (m)
            rod(
              p(i, b, 32 - abs(m) * 1.48),
              p(i + Math.round(m * n * 0.031), s * 5.56, 0.54),
              0.081,
              0xfff3cd,
              5,
            )
      }
      for (let h of [10, 28]) rod(p(i, -6.1, h), p(i, 6.1, h), 0.92, paint, 6)
    }
    // Distinct coastal settlements and mountain vegetation
    for (let j = 0; j < 555; j++) {
      let x = X + rand(-r - 14, r + 14),
        z = Z + rand(-r - 14, r + 14),
        y = ground(x, z),
        d = roadDist(x, z)
      if (y < 2 || d < 7 || d > 95 || blocks.some(([a, b, r]) => abs(a - x) < r + 2 && abs(b - z) < r + 2))
        continue
      if (port === 19 && d > 10 && d < 19 && j % 4 === 0)
        house(x, z, 6, 5, rand(3, 8), pick([0xb95b37, 0x2b6781, 0xd47c43]))
      else if (port === 19 && y < 20 && j % 3 === 0) palm(x, z, rand(5, 11))
      else if (port === 4 && j % 2) {
        let h = rand(4, 7)
        rod([x, y - 0.6, z], [x, y + h, z], 0.17, 0x5c3738)
        solid(x, z, 0.24)
        for (let b = 0; b < 5; b++)
          rock(
            x + 2 * sin(b * 2.4),
            y + h - 1.2 + b * 0.36,
            z + 2 * cos(b * 2.4),
            2.35,
            2.05,
            2.38,
            pick([0xffb7c3, 0xffd1d5, 0xff91ac]),
            9,
            true,
          )
      } else if (y > 46) rock(x, y, z, 3, rand(2, 6), 3, port === 14 ? 0xe8edfb : 0x747577)
      else tree(x, z, rand(4.3, 10.3), port !== 19)
      if (g.p.length > 400000) flush()
    }
    if (port === 4)
      for (let i = 40; i < pass.length - 30; i += 31) {
        let q = pass[i],
          edge = (d: number, h: number) => {
            let [x, z] = q.offset(d)
            return [x, ground(q.x, q.z) + h, z]
          }
        for (let s of [-1, 1]) {
          rod(edge(s * 6, -4), edge(s * 6, 8), 0.36, red, 10, 1, 0.26)
          solid(...q.offset(s * 6), 0.33)
          rod(edge(s * 7, 8), edge(s * 8.8, 8.48), 0.39, ink)
        }
        rod(edge(7, 8), edge(-7, 8), 0.44, ink)
        rod(edge(8, 7.54), edge(-8, 7.54), 0.34, red)
        rod(edge(7.3, 6.39), edge(-7.3, 6.39), 0.21, red)
      }
    flush()
  }

  for (let path of paths)
    if (!isles.some((k) => k.bridge === path))
      for (let [idx, p] of path.entries()) {
        if (idx % 2 && paths.indexOf(path) >= 5) continue
        for (let s of [-1, 1]) {
          let [x, z] = p.offset(s * rand(6.35, 9.4)),
            y = ground(x, z)
          if (y < 3 || roadDist(x, z) < 5.9) continue
          if (rand() < 0.45 && (s < 0 || x < -18 || z < -30))
            rock(x, y, z, 1.33, rand(0.54, 1.86), 1.32, pick([0x6fb52a, 0x80bb27, 0x3ea53e]), 7, true)
          for (let k = 0; k < 8; k++) {
            let [a, b] = p.offset(s * rand(5.49, 7.57))
            a += rand(-0.35, 0.35)
            b += rand(-0.35, 0.35)
            let h = ground(a, b),
              l = rand(0.17, 0.51)
            if (roadDist(a, b) < 5.43) continue
            for (let j = 0; j < 3; j++)
              g.tri(
                [a - 0.115, h - 0.04, b - 0.071],
                [a + 0.097, h - 0.04, b + 0.06],
                [a + rand(-0.32, 0.32), h + l * rand(0.5, 1.3), b + rand(-0.2, 0.2)],
                pick([0x8cca27, 0x60b12d, 0x99d93a, 0xe0e54b]),
                0,
              )
            if (k % 4 === 0)
              g.tri(
                [a - 0.09, h + l, b],
                [a + 0.09, h + l, b],
                [a, h + l + 0.14, b + 0.031],
                pick([white, 0xffd21c, 0xff8133]),
                0,
              )
          }
        }
        if (g.p.length > 360000) flush()
      }
  flush()
  return (t: number) => {
    for (let b of wind) b.rotation.z = t * 0.27
  }
}
