export function element(selector: '#drive' | '#radar' | '#bigmap'): HTMLCanvasElement
export function element(selector: '#chart' | '#pause' | '#garage'): HTMLDialogElement
export function element(selector: '#export'): HTMLButtonElement
export function element(selector: '#soundpath'): SVGPathElement
export function element(selector: string): HTMLElement
export function element(selector: string): HTMLElement | SVGPathElement {
  const node = document.querySelector(selector)
  if (!(node instanceof HTMLElement || node instanceof SVGPathElement))
    throw new Error('Missing element ' + selector)
  return node
}
export function context2D(canvas: HTMLCanvasElement) {
  const context = canvas.getContext('2d', { willReadFrequently: true })
  if (!context) throw new Error('A 2D canvas is required')
  return context
}
