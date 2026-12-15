import { context2D, element } from './dom'

interface Renderer {
  clear(): void
  save(): void
  restore(): void
  flush(): void
  delete?(): void
}
interface Artboard {
  advance(seconds: number): void
  draw(r: Renderer): void
  delete(): void
}
interface RiveRuntime {
  load(bytes: Uint8Array): Promise<{ defaultArtboard(): Artboard; unref?(): void }>
  makeRenderer(canvas: HTMLCanvasElement, offscreen: boolean): Renderer
  resolveAnimationFrame(): void
}
// Small, original Rive 7 artboard. Each rectangle is a separate rev segment.
// The same geometry is used by the CSS fallback while WebGL2 is unavailable.
export function makeDial() {
  const bytes = [82, 73, 86, 69, 7, 0, 0, 0, 23, 0]
  const f = (x: number) => Array.from(new Uint8Array(new Float32Array([x]).buffer))
  bytes.push(1, 7, ...f(460), 8, ...f(22), 11, ...f(0), 12, ...f(0), 0)
  for (let i = 0; i < 23; i++) {
    const id = 1 + 4 * i
    bytes.push(3, 5, 0, 13, ...f(8 + 20 * i), 14, ...f(11), 0)
    bytes.push(7, 5, id, 20, ...f(15), 21, ...f(22), 0)
    bytes.push(20, 5, id, 0)
    bytes.push(18, 5, id + 2, 37, ...(i > 18 ? [45, 107, 254, 255] : [251, 254, 255, 255]), 0)
  }
  return new Uint8Array(bytes)
}
export async function dial() {
  const el = element('#tach')
  if (!navigator.onLine || location.protocol === 'file:') return
  const cdn = 'https://cdn.jsdelivr.net/npm/@rive-app/webgl2-advanced@2.32.2/'
  try {
    const {
      default: init,
    }: { default: (config: { locateFile: (name: string) => string }) => Promise<RiveRuntime> } =
      await import(cdn + '+esm')
    const runtime = await init({ locateFile: (name) => cdn + name })
    const file = await runtime.load(makeDial()),
      art = file.defaultArtboard()
    const canvas = document.createElement('canvas')
    canvas.width = 460
    canvas.height = 22
    const r = runtime.makeRenderer(canvas, false)
    art.advance(0)
    r.clear()
    r.save()
    art.draw(r)
    r.restore()
    r.flush()
    runtime.resolveAnimationFrame()
    // Confirm a populated pixel before presenting the new instrument.
    const check = context2D(document.createElement('canvas'))
    check.drawImage(canvas, 0, 0)
    if (!check.getImageData(8, 11, 1, 1).data[3]) return
    const strip = document.createElement('canvas')
    strip.width = 460
    strip.height = 22
    context2D(strip).drawImage(canvas, 0, 0)
    strip.style.cssText =
      'position:absolute;inset:0;width:100%;height:100%;clip-path:inset(0 var(--rest) 0 0)'
    el.prepend(strip)
    el.classList.add('rive')
    r.delete?.()
    art.delete()
    file.unref?.()
  } catch {
    el.dataset.renderer = 'local'
  }
}
