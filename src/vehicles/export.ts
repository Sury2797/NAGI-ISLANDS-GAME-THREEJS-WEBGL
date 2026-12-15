import * as T from 'three'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { vehicle, fleet } from './fleet'

export async function exportCar(id = 0) {
  let { group, body, wheels, tail } = vehicle(id)
  group.name = fleet[id][0]
  body.name = 'Chassis'
  for (let { swivel, wheel, front } of wheels) {
    swivel.name = (front ? 'Front' : 'Rear') + (swivel.position.x < 0 ? ' left' : ' right')
    wheel.name = 'Wheel'
  }
  const materialSpecs: [string, number, number][] = [
    ['Trim', 0.4, 0.2],
    ['Rubber and trim', 0.66, 0.12],
    ['Vermilion', 0.27, 0.24],
    ['Smoked glass', 0.16, 0.42],
    ['Alloy', 0.29, 0.72],
  ]
  const mats = materialSpecs.map(
    ([name, roughness, metalness]) =>
      new T.MeshStandardMaterial({ name, roughness, metalness, vertexColors: true, side: T.DoubleSide }),
  )
  group.traverse((o) => {
    if (!(o instanceof T.Mesh)) return
    if (o.layers.mask !== 1 || o === tail) {
      o.visible = false
      return
    }
    let geo: T.BufferGeometry = o.geometry,
      { position, pigment, kind } = geo.attributes
    if (!pigment) {
      o.name = o.position.y < 0.65 ? 'Number plate' : 'Emblem'
      return
    }
    let rgb = new T.Color(),
      arr = [],
      point = [],
      ix = mats.map((): number[] => [])
    for (let i = 0; i < position.count; i++) {
      let m = kind.getX(i)
      ix[m].push(i)
      if (m === 3) rgb.setHex(0x243856)
      else rgb.fromBufferAttribute(pigment, i).convertSRGBToLinear()
      arr.push(rgb.r, rgb.g, rgb.b)
    }
    geo.deleteAttribute('kind')
    geo.deleteAttribute('pigment')
    geo.setAttribute('color', new T.Float32BufferAttribute(arr, 3))
    for (let [i, indices] of ix.entries()) {
      if (indices.length) geo.addGroup(point.length, indices.length, i)
      for (let v of indices) point.push(v)
    }
    geo.setIndex(point)
    o.material = mats
    if (!o.name) o.name = 'Bodywork'
  })
  const file = await new GLTFExporter().parseAsync(group, { binary: true, onlyVisible: true })
  let url = URL.createObjectURL(
      new Blob([file instanceof ArrayBuffer ? file : JSON.stringify(file)], { type: 'model/gltf-binary' }),
    ),
    el = document.createElement('a')
  el.href = url
  el.download = fleet[id][0].replace(' ', '-') + '.glb'
  el.click()
  setTimeout(() => URL.revokeObjectURL(url), 3000)
}
