import { noiseMap, dusk } from './mesh'
import { shoreline } from '../world/land'
import * as T from 'three'
import { Batch, canvas, PI, tau, sin, cos, rand, pick, time } from './mesh'

// Scalloped cloud banks painted into a cylindrical sky texture.
function panorama() {
  const c = canvas(8192, 1376)
  const gradient = c.createLinearGradient(0, 0, 0, 1360)
  for (let [p, col] of [
    [0, '#0952bd'],
    [0.45, '#0878e6'],
    [0.78, '#26afff'],
    [0.948, '#87e2ff'],
    [1, '#d9f6ff'],
  ] as const)
    gradient.addColorStop(p, col)
  c.fillStyle = gradient
  c.fillRect(0, 0, 8192, 1376)
  function cloud(x: number, y: number, w: number, h: number) {
    let blobs: number[][] = []
    function puff(a: number, b: number, r: number) {
      blobs.push([a, b, r])
      for (let i = 0; i < 13; i++) {
        let t = rand(0, tau),
          d = r * rand(0.71, 1.04),
          s = r * rand(0.13, 0.37)
        blobs.push([a + d * cos(t), b + d * sin(t), s])
        for (let j = 0; j < 3; j++) {
          let q = rand(0, tau)
          blobs.push([a + d * cos(t) + s * cos(q), b + d * sin(t) + s * sin(q), s * rand(0.18, 0.42)])
        }
      }
    }
    for (let i = 0; i < 18; i++) {
      let dx = rand(-1, 1),
        r = h * rand(0.11, 0.28) * (1 - 0.6 * Math.abs(dx))
      puff(x + dx * w, y - r * rand(0.2, 0.94) - h * 0.54 * Math.pow(1 - Math.abs(dx), 2), r)
    }
    puff(x, y - h * 0.63, h * 0.29)
    for (let [idx, col] of ['#a9d8fc', '#d1ecff', '#fffef4'].entries()) {
      c.fillStyle = col
      for (let [a, b, r] of blobs) {
        let offset = idx * 0.124 * h
        c.beginPath()
        c.ellipse(
          a - offset * 0.54,
          b - offset * 0.68,
          r * (1 - idx * 0.042),
          r * (1 - idx * 0.052),
          0,
          0,
          tau,
        )
        c.fill()
      }
      for (let i = 0; i < 13; i++) {
        c.beginPath()
        c.ellipse(
          rand(x - w, x + w),
          y - rand(-0.07, 0.31) * h,
          h * rand(0.035, 0.45),
          h * rand(0.004, 0.027),
          0,
          0,
          tau,
        )
        c.fill()
      }
    }
  }
  for (let i = 0; i < 34; i++) cloud(rand(0, 8192), rand(1290, 1370), rand(95, 380), rand(22, 105))
  for (let x = 180; x < 7600; x += rand(520, 990))
    cloud(x, rand(1210, 1365), rand(298, 618), rand(143, 385))
  cloud(4240, 1280, 358, 272)
  cloud(5520, 1293, 414, 383)
  cloud(5692, 1255, 391, 237)
  let t = new T.CanvasTexture(c.canvas)
  t.wrapS = T.RepeatWrapping
  return t
}
export function scenery(scene: T.Scene) {
  let sky = new T.Mesh(
    new T.SphereGeometry(930, 64, 32),
    new T.ShaderMaterial({
      uniforms: { dusk, sky: { value: panorama() }, time },
      side: T.BackSide,
      depthWrite: false,
      vertexShader: `varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 p;uniform float time;uniform sampler2D sky;uniform float dusk;
 void main(){vec3 d=normalize(p);vec2 uv=vec2(.5+atan(d.x,-d.z)/6.28318+time*.00021,asin(d.y)*.945);vec3 c=texture2D(sky,uv).rgb;
 float u=smoothstep(.0,.47,d.y);
 float sun=max(0.,dot(d,normalize(vec3(.87,.22,-.42))));
 vec3 warm=mix(vec3(1.,.57,.32),vec3(.19,.25,.54),u);
 warm=mix(warm,vec3(1.,.743,.59),smoothstep(.41,.96,c.r)*.85);
 c=mix(c,warm,dusk)+pow(sun,26.)*.23+pow(sun,980.)*.54;
 gl_FragColor=vec4(c,1.);}`,
    }),
  )
  sky.layers.set(1)
  sky.renderOrder = -5
  scene.add(sky)
  let sea = new T.Mesh(
    new T.PlaneGeometry(4100, 4100),
    new T.ShaderMaterial({
      uniforms: { time, noiseMap, dusk, shoreline: { value: shoreline() } },
      vertexShader: `varying vec3 P;void main(){P=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`,
      fragmentShader: `varying vec3 P;uniform float time;
uniform sampler2D shoreline,noiseMap;
uniform float dusk;
float waves(vec2 uv){
 return texture2D(noiseMap,uv/44.).r+.48*texture2D(noiseMap,uv/17.).g;
}
void main(){
 vec3 E=cameraPosition-P;
 float d=length(E);
 vec3 V=E/d;
 vec2 uv=P.xz;
 vec2 f=vec2(.74,.38)*time;
 vec2 w=vec2(waves(uv+f),waves(uv.yx*.83-f*.73))-.74;
 vec3 n=normalize(vec3(w.x*.57,1.,w.y*.62));
 float fres=pow(1.-clamp(dot(n,V),.0,1.),3.);
 float coast=texture2D(shoreline,uv/1536.+.5003255).r;
 float shoal=smoothstep(.23,.63,coast+.14*w.x);
 vec3 water=mix(vec3(.035,.36,.59),vec3(.0,.823,.735),shoal);
 water+=.09*w.x+.085*smoothstep(.01,.04,w.y);
 vec3 sky=mix(vec3(.43,.81,.99),vec3(1.,.54,.34),dusk);
 vec3 c=mix(water*mix(vec3(1.),vec3(.49,.55,.73),dusk),sky,fres*.78);
 float sparkle=dot(reflect(-V,n),normalize(vec3(.87,.28,-.42)));
 c+=vec3(1.,.9,.67)*(.82*smoothstep(.991,.998,sparkle)+.14*pow(max(0.,sparkle),23.));
 float surge=coast+w.x*.078+.014*sin(time*2.);
 c=mix(c,vec3(.91,1.,.95),.86*smoothstep(.64,.69,surge)+.47*(1.-smoothstep(.005,.02,abs(surge-.602))));
 c=mix(c,sky,smoothstep(150.,670.,d));
 gl_FragColor=vec4(c,1.);
}
`,
    }),
  )
  sea.rotation.x = -PI / 2
  sea.layers.set(1)
  scene.add(sea)
  let g = new Batch()
  for (let i = 0; i < 45; i++) {
    let a = (i * tau) / 45,
      r = rand(940, 1080),
      x = -133 + r * sin(a),
      z = -45 - r * cos(a)
    if (x > 120 && z > -274 && z < 65) continue
    let h = rand(20, 54),
      w = rand(32, 77)
    for (let k = 0; k < 4; k++) {
      let X = x + rand(-w, w),
        Z = z + rand(-w, w),
        Y = h * rand(0.39, 1.14)
      let p: number[][] | undefined
      for (let j = 0; j <= 14; j++) {
        let b = (j * tau) / 14,
          d = w * rand(0.66, 1.1),
          l = [X + d * sin(b), -3, Z + d * cos(b)],
          m = [X + d * 0.46 * sin(b), Y * rand(0.36, 0.83), Z + d * 0.46 * cos(b)]
        if (p) {
          g.quad(p[0], l, m, p[1], pick([0x396590, 0x416f94, 0x497c99]), 1)
          g.tri(p[1], m, [X, Y, Z], 0x356891, 1)
        }
        p = [l, m]
      }
    }
  }
  g.build(scene).layers.set(1)
  const gulls: T.Mesh[] = []
  for (let k = 0; k < 11; k++) {
    let b = new Batch()
    for (let s of [-1, 1]) {
      b.tri([0, 0, 0.17], [s * 0.49, 0.217, 0], [0, 0, -0.16], 0x253649)
      b.tri([s * 0.49, 0.217, 0], [s * 1, 0.061, 0.11], [s * 0.35, 0.105, 0.077], 0x1c2c45)
    }
    let bird = b.build(scene)
    bird.layers.set(1)
    gulls.push(bird)
  }
  return (p: T.Vector3, t: number) => {
    sky.position.copy(p)
    sea.position.set(p.x, 0, p.z)
    gulls.forEach((b, i) => {
      let f = t * 0.11 + i * 16.1
      b.position.set(51 + cos(f) * (26 + i * 0.9), 19 + (i % 7) * 2.8 + sin(f * 3), -26 + sin(f) * 34)
      b.rotation.y = -f
      b.rotation.z = 0.3 * sin(f)
    })
  }
}
