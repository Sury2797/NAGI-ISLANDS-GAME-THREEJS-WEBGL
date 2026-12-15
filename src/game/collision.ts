type Block = readonly [x: number, z: number, radius: number]
type Rail = readonly [x1: number, z1: number, x2: number, z2: number]
const { sin, cos, abs, max, min, hypot } = Math
const clamp = (n: number, low = 0, high = 1) => min(high, max(low, n))

// Resolve the vehicle capsule against circular obstacles and the closest point on each rail.
export function resolveContacts(
  x: number,
  z: number,
  speed: number,
  yaw: number,
  slip: number,
  bike: boolean,
  blocks: readonly Block[],
  rails: readonly Rail[],
) {
  let impact = 0
  function bump(a: number, b: number, r: number) {
    const length = bike ? 0.63 : 1.21
    const axis = clamp((a - x) * sin(yaw) + (b - z) * cos(yaw), -length, length)
    let dx = x + axis * sin(yaw) - a,
      dz = z + axis * cos(yaw) - b
    if (bike) r -= 0.62
    if (abs(dx) > r || abs(dz) > r) return
    const d = hypot(dx, dz)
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
      j = d - b
    if (!l && !j) continue
    const t = clamp(((x - a) * l + (z - b) * j) / (l * l + j * j))
    bump(a + t * l, b + t * j, 1.12)
  }

  return { x, z, speed, impact }
}
