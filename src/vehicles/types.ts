import type { Group, Mesh } from 'three'

export interface Wheel {
  swivel: Group
  wheel: Mesh
  front: boolean
}
export interface Vehicle {
  group: Group
  body: Group
  wheels: Wheel[]
  tail: Mesh
}
export type VehicleSpec = [
  name: string,
  category: string,
  acceleration: number,
  maxSpeed: number,
  steering: number,
  dirtGrip: number,
  paint: number,
]
