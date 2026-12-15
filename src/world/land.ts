import * as T from 'three'
import {
  Batch,
  canvas,
  PI,
  sin,
  cos,
  abs,
  max,
  min,
  mix,
  smooth,
  v,
  hypot,
  clamp,
  fog,
  noiseMap,
  dusk,
} from '../render/mesh'

export interface RoadPoint {
  x: number
  z: number
  u: number
  w: number
  offset(distance: number): [number, number]
}
export type Road = RoadPoint[]
export type Region = [name: string, x: number, z: number]
export const paths: Road[] = [],
  span = 1536,
  O = 768
const coast = [
  [0, 0],
  [2, -21],
  [19, -45],
  [26, -74],
  [19, -104],
  [28, -142],
  [-7, -191],
  [-57, -211],
  [-82, -252],
  [-158, -277],
  [-223, -247],
  [-270, -247],
  [-304, -192],
  [-291, -146],
  [-324, -87],
  [-294, -25],
  [-310, 34],
  [-263, 79],
  [-231, 143],
  [-176, 169],
  [-134, 154],
  [-100, 168],
  [-43, 142],
  [-21, 86],
  [8, 53],
]
const height = (x: number, z: number) =>
  10 + sin(z * 0.029) * 1.65 + (cos(x * 0.04) - 1) * 0.96 + sin(x * 0.013) * sin(z * 0.041) * 1.5
const hills = [
  [-138, -105, 51, 65, 78],
  [-216, -70, 39, 47, 44],
  [-92, 58, 24, 46, 41],
  [-231, 48, 25, 38, 50],
  [-105, -191, 15, 44, 47],
]
function relief(x: number, z: number) {
  let y = 0
  for (let [a, b, h, u, d] of hills) y += h * Math.exp(-(((x - a) / u) ** 2 + ((z - b) / d) ** 2))
  return y
}
function road(pts: number[][], loop = false) {
  let curve = new T.CatmullRomCurve3(
    pts.map((p) => v(p[0], 0, p[1])),
    loop,
  )
  curve.arcLengthDivisions = 1400
  let samples = curve.getSpacedPoints(Math.ceil(curve.getLength() / 1.3))
  let path = samples.map((p, i) => {
    let t = samples[min(i + 1, samples.length - 1)]
      .clone()
      .sub(samples[max(0, i - 1)])
      .normalize()
    return {
      x: p.x,
      z: p.z,
      u: -t.z,
      w: t.x,
      offset(d: number): [number, number] {
        return [p.x - t.z * d, p.z + t.x * d]
      },
    }
  })
  if (loop) path[path.length - 1] = path[0]
  paths.push(path)
  return path
}
road(coast, true)
road([coast[4], [-27, -90], [-65, -45], [-104, -22], [-166, -25], [-220, -8], coast[15]])
road([
  coast[8],
  [-103, -208],
  [-151, -186],
  [-200, -141],
  [-190, -99],
  [-146, -82],
  [-166, -25],
  [-144, 17],
  [-177, 76],
  coast[19],
])
road([coast[12], [-254, -174], [-200, -141]])
road([coast[22], [-55, 82], [-46, 20], [-69, -10], [-104, -22]])
const size = span * span,
  dist = new Float32Array(size).fill(12000),
  shore = new Float32Array(size).fill(12000),
  H = new Float32Array(size),
  land = new Float32Array(size)
const mask = canvas(span)
mask.beginPath()
for (let { x, z } of paths[0]) mask.lineTo(x + O, z + O)
mask.fill()
let data = mask.getImageData(0, 0, span, span).data
for (let [i, path] of paths.entries())
  for (let p of path) {
    let k = i ? 18 : 48
    for (let z = Math.round(p.z) - k; z <= p.z + k; z++)
      for (let x = Math.round(p.x) - k; x <= p.x + k; x++) {
        let l = (z + O) * span + x + O,
          d = (x - p.x) ** 2 + (z - p.z) ** 2
        dist[l] = min(dist[l], d)
        if (!i) shore[l] = min(shore[l], d)
      }
  }
for (let j = 0; j < size; j++) {
  let x = (j % span) - O,
    z = Math.floor(j / span) - O
  if (x < -366 || x > 89 || z < -311 || z > 222) {
    H[j] = -4
    land[j] = -50
    dist[j] = 110
    continue
  }
  const d = (dist[j] = sqrtSafe(dist[j])),
    h = relief(x, z)
  const inside = data[j * 4 + 3] > 120
  const beach = smooth(-100, 100, z) * smooth(20, 120, -x)
  const cape = 1 - smooth(6, 24, hypot(x - 46, z + 56))
  let edge =
    (inside ? 1 : -1) * sqrtSafe(shore[j]) +
    10 +
    1.9 * sin(x * 0.31 + z * 0.16) +
    1.37 * sin(z * 0.76 + x * 0.45) +
    beach * 18
  edge = max(edge, 19 - hypot(x - 46, z + 56))
  let base = height(x, z) + h,
    extra =
      sin(x * 0.2) * sin(z * 0.24) * 1.65 +
      sin(z * 0.081 + x * 0.063) * 3.3 +
      sin(x * 0.55 + z * 0.36) * 0.42
  let terrain = base + extra * smooth(5.7, 22, d) + cape * 6 * smooth(6, 14, d)
  if (!inside) terrain = mix(terrain, -3, smooth(6, 0, edge) * smooth(6.2, 10, d))
  if (!inside && beach > 0.1)
    terrain = mix(
      terrain,
      mix(base, 1.1, smooth(6, 15, d)),
      smooth(6.3, 14, d) * beach * smooth(0, 5, edge),
    )
  land[j] = edge
  H[j] = terrain
}
// Local island axes point inland from each bridge.
const islandSpecs = [
  {
    name: 'Izu',
    place: 'Torii Ridge',
    X: 366,
    Z: -104,
    r: 143,
    dx: 1,
    dz: 0,
    port: 4,
    peak: 62,
    paint: 0xd43d29,
  },
  {
    name: 'Sola',
    place: 'Lemon Bay',
    X: -176,
    Z: 530,
    r: 153,
    dx: 0,
    dz: 1,
    port: 19,
    peak: 31,
    paint: 0xefce71,
  },
  {
    name: 'Fjord',
    place: 'Glacier Pass',
    X: -604,
    Z: -87,
    r: 105,
    dx: -1,
    dz: 0,
    port: 14,
    peak: 73,
    paint: 0x739098,
  },
]
const decks = new Map<number, number>()
export const isles = islandSpecs.map((island) => {
  const { X, Z, r, dx, dz, peak, port } = island
  const at = (a: number, b: number) => [X + a * dx - b * dz, Z + a * dz + b * dx]

  const ring = []
  for (let i = 0; i < 16; i++) {
    let a = (i * PI) / 8,
      k = r * (1 + 0.087 * sin(3 * a) + 0.044 * sin(6 * a))
    ring.push(at(-cos(a) * k, sin(a) * k))
  }
  const ringRoad = road(ring, true)
  const pass = road([
    ring[3],
    at(-0.41 * r, 0.56 * r),
    at(-0.25 * r, 0.25 * r),
    at(0.14 * r, 0.17 * r),
    at(0.23 * r, -0.26 * r),
    at(-0.15 * r, -0.56 * r),
    ring[13],
  ])

  const [sx, sz] = coast[port],
    start = H[(sz + O) * span + sx + O]
  const bridge = road([coast[port], ring[0]])
  const length = bridge.length - 1
  for (let path of [ringRoad, pass, bridge])
    for (let p of path) {
      for (let z = Math.round(p.z) - 15; z <= p.z + 15; z++)
        for (let x = Math.round(p.x) - 15; x <= p.x + 15; x++) {
          const j = (z + O) * span + x + O
          dist[j] = min(dist[j], hypot(p.x - x, p.z - z))
        }
    }
  const step = r + 44
  for (let z = Z - step; z <= Z + step; z++)
    for (let x = X - step; x <= X + step; x++) {
      const j = (z + O) * span + x + O,
        a = (x - X) * dx + (z - Z) * dz,
        b = (z - Z) * dx - (x - X) * dz,
        t = Math.atan2(b, -a),
        q = hypot(a, b) / r
      const edge =
        r * (1 + 0.087 * sin(3 * t) + 0.044 * sin(6 * t) - q) +
        24 +
        4 * sin(0.13 * x + 0.17 * z) +
        2 * cos(0.36 * z)
      let s = smooth(6.3, 16, dist[j])
      const ridge = Math.exp(-((a / r - 0.33) ** 2 + (b / r) ** 2) * 4.4)
      let y =
        10 +
        peak * ridge +
        2 * sin(z * 0.042) +
        1.8 * cos(x * 0.034) +
        s * (sin(x * 0.23) * cos(z * 0.14) * 2.2 + sin(0.43 * z) * 0.52 + 3 * cos(x * 0.077))
      if (port === 19) y = mix(y, 1.6, s * smooth(21, 7, edge))
      land[j] = edge
      H[j] = mix(-3, y, smooth(0, 10, edge))
    }
  const end = H[(ring[0][1] + O) * span + ring[0][0] + O]
  const deck = (t: number) => mix(start, end, t) + sin(PI * t) * 5
  for (let i = 0; i <= length; i++) {
    let p = bridge[i]
    for (let b = -8; b <= 8; b++)
      for (let a = -1; a <= 1; a++) {
        let j = (Math.round(p.z) + O + dx * b + dz * a) * span + Math.round(p.x) + O - dz * b + dx * a
        let u =
          (((j % span) - O - sx) * dx + (Math.floor(j / span) - O - sz) * dz) /
          hypot(ring[0][0] - sx, ring[0][1] - sz)
        if (!decks.has(j)) decks.set(j, H[j])
        H[j] = mix(
          H[j],
          deck(clamp(u)),
          (1 - smooth(5.9, 8, abs(b))) * smooth(-0.012, 0.032, u) * smooth(1.012, 0.968, u),
        )
      }
  }
  return { ...island, at, deck, bridge, ring: ringRoad, pass }
})
export function zone(x: number, z: number) {
  return isles.find((k) => {
    let a = (x - k.X) * k.dx + (z - k.Z) * k.dz,
      b = (z - k.Z) * k.dx - (x - k.X) * k.dz
    return hypot(a, b) < k.r + 44 || (abs(b) < 10 && a < 0 && a > -k.r - k.bridge.length * 0.69)
  })
}

function sqrtSafe(d: number) {
  return d === 12000 ? 110 : Math.sqrt(d)
}
function read(field: Float32Array, x: number, z: number) {
  let a = x + O,
    b = z + O,
    i = Math.floor(a),
    k = Math.floor(b),
    j = i + k * span
  if (i < 0 || k < 0 || i >= span - 1 || k >= span - 1) return -5
  return mix(mix(field[j], field[j + 1], a - i), mix(field[j + span], field[j + span + 1], a - i), b - k)
}
export const ground = (x: number, z: number) => read(H, x, z),
  roadDist = (x: number, z: number) => read(dist, x, z)
export function nearest(x: number, z: number) {
  let d = Infinity,
    goal = paths[0][0]
  for (let path of paths)
    for (let p of path) {
      let r = (p.x - x) ** 2 + (p.z - z) ** 2
      if (r < d) {
        goal = p
        d = r
      }
    }
  return goal
}
export const regions: Region[] = [
  ['Asahi Cape', 0, 0],
  ['Beacon Hill', 26, -74],
  ['Aoi Cove', -7, -191],
  ['North Point', -158, -277],
  ['Pine Coast', -304, -192],
  ['Hama Village', -294, -25],
  ['Sunset Beach', -176, 169],
  ['Windmill Bay', -43, 142],
  ['Mount Kiri', -146, -82],
  ['Sora Pass', -144, 17],
]
export function district(x: number, z: number) {
  let k = zone(x, z)
  if (k) return k.place
  return regions.reduce((a, b) => (hypot(a[1] - x, a[2] - z) < hypot(b[1] - x, b[2] - z) ? a : b))[0]
}
export function atlas() {
  let c = canvas(span),
    m = c.createImageData(span, span)
  for (let i = 0; i < span ** 2; i++) {
    let y = H[i],
      d = land[i],
      q =
        y < 0.05
          ? d < -9
            ? 0x23658a
            : 0x399ead
          : y < 3
            ? 0xffefbd
            : y < 12
              ? 0x9dd98e
              : y < 20
                ? 0x76bd81
                : y < 32
                  ? 0x56aa76
                  : y < 42
                    ? 0x3c946a
                    : 0x367c64
    m.data.set([q >> 16, (q >> 8) & 255, q & 255, 255], i * 4)
  }
  c.putImageData(m, 0, 0)
  c.translate(O, O)
  for (let [color, w] of [
    ['#426879', 9],
    ['#ffffef', 5.7],
  ] as const) {
    c.lineWidth = w
    c.strokeStyle = color
    c.lineJoin = 'round'
    for (let path of paths) {
      c.beginPath()
      for (let p of path) c.lineTo(p.x, p.z)
      c.stroke()
    }
  }
  return c.canvas
}
const sunMatrix = { value: new T.Matrix4() },
  shadowDepth: { value: T.DepthTexture | null } = { value: null }
export function lighting(renderer: T.WebGLRenderer, scene: T.Scene, car: T.Group) {
  const cam = new T.OrthographicCamera(-33, 33, 33, -33, 0.5, 166)
  const map = new T.WebGLRenderTarget(1024, 1024)
  map.depthTexture = new T.DepthTexture(1024, 1024, T.UnsignedIntType)
  shadowDepth.value = map.depthTexture
  const material = new T.MeshBasicMaterial({ side: T.DoubleSide })
  return () => {
    let p = car.position
    cam.position.copy(p).add(v(-47, 65, -27))
    cam.lookAt(p)
    cam.updateMatrixWorld()
    sunMatrix.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)
    scene.overrideMaterial = material
    renderer.setRenderTarget(map)
    renderer.render(scene, cam)
    renderer.setRenderTarget(null)
    scene.overrideMaterial = null
  }
}
function surface() {
  return new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: { sunMatrix, shadowDepth, noiseMap, dusk },
    vertexShader: `
 attribute vec3 pigment;attribute float kind;varying vec3 col,P; varying float M;
 void main(){P=position;col=pigment;M=kind;gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`,
    fragmentShader:
      fog +
      `
 varying vec3 col,P;varying float M; uniform mat4 sunMatrix;uniform sampler2D shadowDepth;
 float hash(vec2 p){vec3 h=fract(vec3(p.xyx)*.1031);h+=dot(h,h.yzx+33.33);return fract((h.x+h.y)*h.z);}
 void main(){
 float d=distance(P,cameraPosition);
 vec3 q=(sunMatrix*vec4(P,1.)).xyz*.5+.5;
 vec3 c=col;
 float grain=hash(floor(P.xz*62.))-.5;
 if(M>.5&&M<1.5){
 c+=grain*.092*(1.-smoothstep(8.,24.,d))+.018*(hash(floor(P.xz*9.))-.5);
 vec4 grainMap=texture2D(noiseMap,P.xz*.178);
 c+=.035*(grainMap.r-.5)+.058*(grainMap.b-.5)+.03*(grainMap.a-.5);
 c+=.064*smoothstep(4.,54.,d);
 }else if(M<.5){
 vec3 n=normalize(cross(dFdx(P),dFdy(P)));
 if(n.y<.64)c=n.x<-.3?vec3(.47,.53,.57):n.z>.37?vec3(.28,.34,.43):vec3(.36,.425,.49);
 else c*=dot(n,vec3(-.5,.8,-.3))>.58?1.:.86;
 vec4 detail=texture2D(noiseMap,(P.xz+.6*P.y)*.079);
 vec4 turf=texture2D(noiseMap,P.xz*.27);
 c=mix(c,c*vec3(.79,.99,1.04),smoothstep(.23,.68,detail.r));
 c*=.83+.16*detail.g+.1*turf.b+.10*smoothstep(.48,.55,detail.g*.55+turf.g*.45);
 if(n.y<.64)c+=.086*(detail.g-.5)+.054*sin(P.y*2.3+detail.g);
 c+=grain*.031;
 }
 if(abs(q.x-.5)<.5&&abs(q.y-.5)<.5){
 float shade=0.;
 for(int i=0;i<4;i++)shade+=step(texture2D(shadowDepth,q.xy+(vec2(i%2,i/2)-.5)/1024.).x,q.z-.00078)*.25;
 shade*=1.-smoothstep(.39,.5,max(abs(q.x-.5),abs(q.y-.5)));
 c*=mix(vec3(1.),vec3(.47,.54,.68),shade);
 }
 gl_FragColor=vec4(haze(c,d),1.);
 }`,
  })
}
export function terrain(scene: T.Scene) {
  const mat = surface(),
    g = new Batch()
  for (let [X, Z, w, h, step, port] of [
    [-367, -312, 457, 532, 2, 0],
    ...isles.map((k) => [k.X - k.r - 46, k.Z - k.r - 46, k.r * 2 + 92, k.r * 2 + 92, 2, k.port]),
  ])
    for (let x = X; x < X + w; x += step)
      for (let z = Z; z < Z + h; z += step) {
        let h = ground(x, z)
        if (h < -2.9 && ground(x + step, z + step) < -2.9) continue
        let c = h < 3 ? 0xf4dd98 : h > 41 ? 0x699d54 : 0x84b854
        if (port === 14) c = h > 44 ? 0xdbe7ed : 0x618772
        else if (port === 19) c = h < 5 ? 0xf8da94 : 0xb9bb59
        const point = (a: number, b: number) => [
          a,
          min(decks.get((b + O) * span + a + O) ?? Infinity, ground(a, b)),
          b,
        ]
        g.quad(point(x, z), point(x + step, z), point(x + step, z + step), point(x, z + step), c, 0)
      }
  g.build(scene, mat, 1)
  for (let [j, path] of paths.entries()) {
    for (let i = 1; i < path.length; i++) {
      let a = path[i - 1],
        b = path[i],
        point = (p: RoadPoint, d: number, y: number) => {
          let [x, z] = p.offset(d)
          return [x, ground(x, z) + y, z]
        }
      function stripe(l: number, r: number, c: number, h = 0.13, m = 2) {
        g.quad(point(a, l, h), point(a, r, h), point(b, r, h), point(b, l, h), c, m)
      }
      let offset = (j % 5) * 0.008
      for (let k = -5; k < 5; k++) stripe(k, k + 1, 0x535666, 0.112 + offset, 1)
      for (let s of [-1, 1]) {
        stripe(5 * s, 5.48 * s, 0xa5a49d, 0.106)
        stripe(4.51 * s, 4.66 * s, 0xfff9e3, 0.142 + offset)
      }
      if (!j || j >= 5 || i % 6 < 3) stripe(-0.084, 0.084, j ? 0xfffcec : 0xffb337, 0.152 + offset)
    }
  }
  g.build(scene, mat, 1)
}

export function shoreline() {
  const pixels = Uint8Array.from(land, (d: number) => clamp(0.685 + d / 66) * 255)
  const tex = new T.DataTexture(pixels, span, span, T.RedFormat)
  tex.minFilter = tex.magFilter = T.LinearFilter
  tex.needsUpdate = true
  return tex
}
