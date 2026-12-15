import { context2D } from '../ui/dom'
import * as T from 'three'

export type Pigment = number | number[]
export const { sin, cos, PI, sqrt, abs, min, max, atan2, hypot } = Math,
  tau = 2 * PI,
  clamp = (x: number, a = 0, b = 1) => min(b, max(a, x)),
  mix = (a: number, b: number, t: number) => a + (b - a) * t
export function smooth(a: number, b: number, x: number) {
  let t = clamp((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}
let seed = 28432
export function rand(a = 0, b = 1) {
  seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
  return mix(a, b, seed / 4294967296)
}
export const pick = <Item>(a: readonly Item[]) => a[Math.floor(rand(0, a.length))],
  v = (...a: number[]) => new T.Vector3(...a),
  rgb = (n: Pigment) => (Array.isArray(n) ? n : [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]),
  tint = (c: Pigment, g: number) => rgb(c).map((k: number) => k * g)
// Mipmapped, tileable multi-frequency material noise.
export const dusk = { value: 0 }
const pixels = new Uint8Array(256 * 256 * 4)
for (let layer = 0; layer < 4; layer++) {
  const count = [12, 36, 92, 256][layer]
  const cells = Float32Array.from({ length: count ** 2 }, (_, i) => {
    let f = Math.sin(129.823 * i + layer * 57.4) * 43104
    return f - Math.floor(f)
  })
  const sample = (x: number, z: number) => cells[(z % count) * count + (x % count)]
  for (let i = 0; i < 65536; i++) {
    let a = ((i % 256) * count) / 256,
      b = (Math.floor(i / 256) * count) / 256,
      x = Math.floor(a),
      z = Math.floor(b),
      u = smooth(0, 1, a - x),
      w = smooth(0, 1, b - z)
    pixels[4 * i + layer] =
      255 * mix(mix(sample(x, z), sample(x + 1, z), u), mix(sample(x, z + 1), sample(x + 1, z + 1), u), w)
  }
}
const texture = new T.DataTexture(pixels, 256, 256)
texture.wrapS = texture.wrapT = T.RepeatWrapping
texture.minFilter = T.LinearMipmapLinearFilter
texture.magFilter = T.LinearFilter
texture.generateMipmaps = true
texture.needsUpdate = true
export const noiseMap = { value: texture }
export const time = { value: 0 },
  fog = `uniform float dusk;uniform sampler2D noiseMap;
 vec3 haze(vec3 col,float dist){
 vec3 graded=mix(col,col*vec3(1.09,.72,.65)+vec3(.035,.0,.042),dusk);
 return mix(graded,mix(vec3(.69,.888,.994),vec3(.97,.57,.48),dusk),1.-exp(-max(dist-22.,0.)*.0032));}`
export class Batch {
  p: number[] = []
  c: number[] = []
  n: number[] = []
  m: number[] = []
  tri(a: number[], b: number[], d: number[], col: Pigment, mode = 0, normal?: number[]) {
    let n =
      normal ||
      v(...b)
        .sub(v(...a))
        .cross(v(...d).sub(v(...a)))
        .normalize()
        .toArray()
    let color = rgb(col)
    for (let q of [a, b, d]) {
      this.p.push(...q)
      this.c.push(...color)
      this.n.push(...n)
      this.m.push(mode)
    }
  }
  quad(a: number[], b: number[], c: number[], d: number[], col: Pigment, mode = 0, n?: number[]) {
    this.tri(a, b, c, col, mode, n)
    this.tri(a, c, d, col, mode, n)
  }
  box(x: number, y: number, z: number, w: number, h: number, d: number, col: Pigment, mode = 1, ang = 0) {
    let pts: number[][] = []
    for (let i = 0; i < 8; i++) {
      let u = ((i & 1 ? 1 : -1) * w) / 2,
        l = ((i & 2 ? 1 : -1) * d) / 2
      pts.push([
        x + u * cos(ang) - l * sin(ang),
        y + ((i & 4 ? 1 : -1) * h) / 2,
        z + l * cos(ang) + u * sin(ang),
      ])
    }
    for (let f of [
      [0, 2, 3, 1],
      [4, 5, 7, 6],
      [0, 1, 5, 4],
      [3, 2, 6, 7],
      [2, 0, 4, 6],
      [1, 3, 7, 5],
    ])
      this.quad(pts[f[0]], pts[f[1]], pts[f[2]], pts[f[3]], col, mode)
  }
  rod(a: number[], b: number[], r: number, col: Pigment, N = 7, mode = 1, r2 = r) {
    let A = v(...a),
      B = v(...b),
      D = B.clone().sub(A).normalize(),
      U = v()
        .crossVectors(D, abs(D.y) > 0.94 ? v(0, 0, 1) : v(0, 1, 0))
        .normalize(),
      V = v().crossVectors(D, U)
    let p = a,
      q = b
    for (let i = 0; i <= N; i++) {
      let t = (i * tau) / N,
        o = U.clone().multiplyScalar(cos(t)).addScaledVector(V, sin(t)),
        u = A.clone().addScaledVector(o, r).toArray(),
        l = B.clone().addScaledVector(o, r2).toArray()
      if (i) {
        this.quad(p, u, l, q, col, mode)
        this.tri(p, a, u, col, mode)
        this.tri(l, b, q, col, mode)
      }
      p = u
      q = l
    }
  }
  line(points: number[][], r: number, c: Pigment, m = 0, N = 5) {
    for (let i = 1; i < points.length; i++) this.rod(points[i - 1], points[i], r, c, N, m)
  }
  geometry() {
    let geo = new T.BufferGeometry()
    for (let [k, arr, n] of [
      ['position', this.p, 3],
      ['normal', this.n, 3],
      ['pigment', this.c, 3],
      ['kind', this.m, 1],
    ] as const)
      geo.setAttribute(k, new T.Float32BufferAttribute(arr, n))
    this.p = []
    this.c = []
    this.n = []
    this.m = []
    return geo
  }
  build(parent: T.Object3D, mat?: T.ShaderMaterial): T.Mesh
  build(parent: T.Object3D, mat: T.ShaderMaterial | undefined, layer: number): void
  build(parent: T.Object3D, mat = cel, layer?: number): T.Mesh | void {
    if (layer !== undefined) {
      const tiles = new Map<number, Batch>()
      for (let i = 0; i < this.p.length; i += 9) {
        const k = Math.floor(this.p[i] / 64) * 100 + Math.floor(this.p[i + 2] / 64)
        let b = tiles.get(k)
        if (!b) {
          b = new Batch()
          tiles.set(k, b)
        }
        for (let j = i; j < i + 9; j++) {
          b.p.push(this.p[j])
          b.n.push(this.n[j])
          b.c.push(this.c[j])
        }
        for (let j = i / 3; j < i / 3 + 3; j++) b.m.push(this.m[j])
      }
      this.p = []
      this.n = []
      this.c = []
      this.m = []
      for (let b of tiles.values()) {
        let q = b.build(parent, mat)
        q.layers.set(layer)
        q.userData.scenery = true
        q.geometry.computeBoundingSphere()
      }
      return
    }
    let mesh = new T.Mesh(this.geometry(), mat)
    parent.add(mesh)
    return mesh
  }
}
export const cel = new T.ShaderMaterial({
  uniforms: { noiseMap, time, dusk },
  side: T.DoubleSide,
  vertexShader: `
uniform float time;attribute vec3 pigment;attribute float kind; varying vec3 col,N,P; varying float M;
void main(){vec4 p=modelMatrix*vec4(position,1.);if(pigment.g>pigment.r*1.15&&pigment.g>pigment.b*1.18&&kind<1.5)p.x+=.037*sin(1.85*time+p.x*.86+p.z*.41+p.y*.56);
 P=p.xyz;col=pigment; M=kind;N=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*p;}`,
  fragmentShader:
    fog +
    `
varying vec3 col,N,P;varying float M;
void main(){
vec3 eye=cameraPosition-P,V=normalize(eye),n=normalize(N);
if(dot(n,V)<0.)n=-n;
float L=dot(n,normalize(vec3(-.72,1.,-.42)));
vec3 c=col,R=reflect(-V,n);
if(M>.5&&M<1.5)c*=L>.56?vec3(1.06,1.035,.97):L>.01?vec3(.93,.95,.98):vec3(.59,.68,.82);
if(M<1.5&&col.g>col.r*1.06&&col.g>col.b*1.1){
 vec4 v=texture2D(noiseMap,(P.xz+P.y*vec2(.61,.82))*.14);
 float leaf=v.g*.57+v.b*.32+v.a*.11;
 c=mix(c,vec3(.03,.24,.19),.23);
 c*=.78+.33*smoothstep(.38,.44,leaf)+.14*smoothstep(.65,.69,leaf);
 c+=vec3(.16,.14,.03)*max(0.,n.y)*v.r;
 }
 if(M>1.5&&M<2.5){
c*=n.y<-.14?vec3(.48,.31,.55):L<.04?vec3(.73,.44,.59):L<.54?vec3(.97,.82,.82):vec3(1.09,1.2,1.);
float h=R.y+.18*R.z+.07*sin(P.x*2.+P.z*3.);
c=mix(c,c*vec3(.83,.78,.94),.58);
 c+=vec3(.045,.08,.12)*smoothstep(-.16,.42,h);
 float edge=pow(1.-abs(dot(n,V)),3.);
 c+=vec3(.24,.26,.31)*edge;
 vec3 H=normalize(V+normalize(vec3(-.72,1.,-.42)));
 c+=vec3(1.,.82,.63)*pow(max(0.,dot(H,n)),122.);
if(h>.58&&h<.69)c=mix(c,vec3(1.,.89,.79),.78);
if(dot(n,V)<.18)c=mix(c,vec3(1.,.72,.61),.65);
}
if(M>2.5&&M<3.5){
float f=R.y+.16*R.z+.04*sin(R.x*14.);
c=mix(vec3(.038,.067,.139),vec3(.19,.35,.50),smoothstep(-.25,.85,f));
if(f>.46)c+=vec3(.08,.15,.17);
if(f>.69&&f<.76)c+=vec3(.26,.29,.28);
if(f<.12)c*=.65;
 c+=vec3(.17,.22,.23)*smoothstep(.6,.71,texture2D(noiseMap,R.xz*.4).r)*smoothstep(.12,.6,R.y);
 c*=.89;
 if(R.y>.22&&R.y<.49)c+=vec3(.12,.19,.24);
 if(R.y>.38&&R.y<.395)c+=vec3(.34,.35,.34);
}
if(M>3.5&&M<4.5)c*=R.y>.55?1.45:R.y>0.?.87:R.y>-.32?.34:.64;
gl_FragColor=vec4(haze(c,length(eye)),1.);}`,
})
export function canvas(w: number, h = w) {
  let el = document.createElement('canvas')
  el.width = w
  el.height = h
  return context2D(el)
}
export function label(
  parent: T.Object3D,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  ctx: CanvasRenderingContext2D,
  ang = 0,
) {
  let tex = new T.CanvasTexture(ctx.canvas)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 4
  let m = new T.Mesh(
    new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }),
  )
  m.position.set(x, y, z)
  m.rotation.y = ang
  parent.add(m)
  return m
}
