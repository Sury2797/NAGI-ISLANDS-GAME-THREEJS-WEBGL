import type { RoadPoint } from '../world/land'
import { paths, nearest } from '../world/land'
import { hypot } from '../render/mesh'

// Roads have uniform sample spacing. Link shared junctions once, then flood
// from each selected destination. The shortest route follows even if reversed.
const edges = new Map<RoadPoint, RoadPoint[]>(),
  grid = new Map<number, RoadPoint>()
function connect(p: RoadPoint, q: RoadPoint) {
  edges.get(p)?.push(q)
  edges.get(q)?.push(p)
}
for (let path of paths) {
  let prev: RoadPoint | undefined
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
let goal: RoadPoint | undefined,
  toward = new Map<RoadPoint, RoadPoint | null>(),
  last: RoadPoint | null,
  points: RoadPoint[] = [],
  length = 0
export function guide(x: number, z: number, target: RoadPoint | null) {
  if (!target) return []
  if (target !== goal) {
    goal = target
    toward.clear()
    toward.set(goal, null)
    const queue = [goal]
    for (let p of queue)
      for (let q of edges.get(p) ?? [])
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
    for (let p: RoadPoint | null | undefined = here; p; p = toward.get(p)) {
      const prev = points.at(-1)
      if (prev) length += hypot(p.x - prev.x, p.z - prev.z)
      points.push(p)
    }
  }
  return points
}
export const remaining = () => length
