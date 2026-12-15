import { paths, nearest } from './land'
import { hypot } from './mesh'
// Roads have uniform sample spacing. Link shared junctions once, then flood
// from each selected destination. The shortest route follows even if reversed.
const edges = new Map(),
  grid = new Map()
function connect(p, q) {
  edges.get(p).push(q)
  edges.get(q).push(p)
}
for (let path of paths) {
  let prev
  for (let p of path) {
    if (!edges.has(p)) {
      edges.set(p, [])
      const x = Math.floor(p.x),
        z = Math.floor(p.z)
      for (let i = x - 1; i <= x + 1; i++)
        for (let j = z - 1; j <= z + 1; j++) {
          const q = grid.get(i * 4096 + j)
          if (q && hypot(p.x - q.x, p.z - q.z) < 0.99) connect(p, q)
        }
      grid.set(x * 4096 + z, p)
    }
    if (prev) connect(prev, p)
    prev = p
  }
}
let goal,
  toward = new Map(),
  last,
  points = [],
  length
export function guide(x, z, target) {
  if (!target) return []
  if (target !== goal) {
    goal = target
    toward.clear()
    toward.set(goal, null)
    const queue = [goal]
    for (let p of queue)
      for (let q of edges.get(p))
        if (!toward.has(q)) {
          toward.set(q, p)
          queue.push(q)
        }
    last = null
  }
  let here = nearest(x, z)
  if (last !== here) {
    points = []
    last = here
    length = 0
    for (let p = here; p; p = toward.get(p)) {
      const prev = points.at(-1)
      if (prev) length += hypot(p.x - prev.x, p.z - prev.z)
      points.push(p)
    }
  }
  return points
}
export const remaining = () => length
