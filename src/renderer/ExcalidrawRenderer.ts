import Rough from 'roughjs'
import type { RoughCanvas } from 'roughjs/bin/canvas'
import type { Options as RoughOptions } from 'roughjs/bin/core'
import type {
  ExcalidrawElement,
  RectangleElement,
  EllipseElement,
  DiamondElement,
  LinearElement,
  FreedrawElement,
  TextElement,
  ImageElement,
  Point,
} from '@/elements/types'
import { rotatePoint } from '@/utils/geometry'
import { gridColorForBackground } from '@/core/rendererColors'

const FONT_FAMILY: Record<number, string> = {
  1: 'Excalifont, Segoe UI Emoji, sans-serif',
  2: 'Helvetica, Segoe UI, sans-serif',
  3: 'Cascadia Code, Consolas, monospace',
}

interface RendererOptions {
  zoom: number
  scrollX: number
  scrollY: number
  theme: 'light' | 'dark'
  gridEnabled: boolean
  gridSize: number
  backgroundColor: string
}

export class ExcalidrawRenderer {
  private canvas: HTMLCanvasElement
  private ctx: CanvasRenderingContext2D
  private rough: RoughCanvas
  private dpr: number
  private roughCache = new Map<string, any>()

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas
    this.ctx = canvas.getContext('2d')!
    this.rough = Rough.canvas(canvas)
    this.dpr = window.devicePixelRatio || 1
  }

  resize(width: number, height: number) {
    this.canvas.width = width * this.dpr
    this.canvas.height = height * this.dpr
    this.canvas.style.width = `${width}px`
    this.canvas.style.height = `${height}px`
    this.ctx.scale(this.dpr, this.dpr)
  }

  render(elements: ExcalidrawElement[], opts: RendererOptions, imageCache: Map<string, HTMLImageElement>) {
    const { ctx, canvas } = this
    const w = canvas.width / this.dpr
    const h = canvas.height / this.dpr

    ctx.clearRect(0, 0, w, h)

    ctx.fillStyle = opts.backgroundColor || (opts.theme === 'dark' ? '#1e1e2e' : '#ffffff')
    ctx.fillRect(0, 0, w, h)

    if (opts.gridEnabled) {
      this.renderGrid(w, h, opts)
    }

    ctx.save()
    ctx.translate(opts.scrollX, opts.scrollY)
    ctx.scale(opts.zoom, opts.zoom)

    for (const el of elements) {
      if (el.isDeleted) continue
      this.renderElement(el, opts, imageCache)
    }

    ctx.restore()
  }

  renderLaserTrail(points:{x:number;y:number;alpha:number}[]) {
    if (!points.length) return
    const {ctx}=this;ctx.save();ctx.lineCap='round';ctx.lineJoin='round';ctx.shadowColor='#ff2d55';ctx.shadowBlur=12
    for(let i=1;i<points.length;i++){ctx.beginPath();ctx.strokeStyle=`rgba(255,45,85,${points[i].alpha})`;ctx.lineWidth=4;ctx.moveTo(points[i-1].x,points[i-1].y);ctx.lineTo(points[i].x,points[i].y);ctx.stroke()}
    const tip=points[points.length-1];ctx.fillStyle=`rgba(255,45,85,${tip.alpha})`;ctx.beginPath();ctx.arc(tip.x,tip.y,5,0,Math.PI*2);ctx.fill();ctx.restore()
  }

  private renderGrid(w: number, h: number, opts: RendererOptions) {
    const { ctx } = this
    const { scrollX, scrollY, zoom, gridSize, theme } = opts
    const gs = gridSize * zoom

    ctx.save()
    ctx.strokeStyle = gridColorForBackground(opts.backgroundColor, theme)
    ctx.lineWidth = 1

    const offsetX = ((scrollX % gs) + gs) % gs
    const offsetY = ((scrollY % gs) + gs) % gs

    ctx.beginPath()
    for (let x = offsetX; x < w; x += gs) {
      ctx.moveTo(x, 0)
      ctx.lineTo(x, h)
    }
    for (let y = offsetY; y < h; y += gs) {
      ctx.moveTo(0, y)
      ctx.lineTo(w, y)
    }
    ctx.stroke()
    ctx.restore()
  }

  private renderElement(el: ExcalidrawElement, opts: RendererOptions, imageCache: Map<string, HTMLImageElement>) {
    const { ctx } = this
    const cx = el.x + el.width / 2
    const cy = el.y + el.height / 2

    ctx.save()
    ctx.translate(cx, cy)
    ctx.rotate(el.angle)
    ctx.translate(-cx, -cy)
    ctx.globalAlpha = el.opacity / 100

    switch (el.type) {
      case 'rectangle': this.renderRect(el as RectangleElement); break
      case 'ellipse': this.renderEllipse(el as EllipseElement); break
      case 'diamond': this.renderDiamond(el as DiamondElement); break
      case 'arrow':
      case 'line': this.renderLinear(el as LinearElement); break
      case 'freedraw': this.renderFreedraw(el as FreedrawElement); break
      case 'text': this.renderText(el as TextElement, opts); break
      case 'image': this.renderImage(el as ImageElement, imageCache); break
    }

    ctx.restore()
  }

  private getRoughOptions(el: ExcalidrawElement): RoughOptions {
    return {
      seed: el.seed,
      roughness: el.roughness,
      stroke: el.strokeColor,
      strokeWidth: el.strokeWidth,
      fill: el.fillStyle === 'none' ? undefined : el.backgroundColor,
      fillStyle: el.fillStyle === 'none' ? undefined : (el.fillStyle as any),
      strokeLineDash: el.strokeStyle === 'dashed' ? [8, 4] : el.strokeStyle === 'dotted' ? [2, 4] : undefined,
      fillWeight: el.strokeWidth / 2,
      hachureAngle: -41,
      hachureGap: el.strokeWidth * 4,
    }
  }

  private renderRect(el: RectangleElement) {
    const opts = this.getRoughOptions(el)
    const radius = Math.max(0, Math.min(el.cornerRadius || el.roundness?.value || 0, Math.abs(el.width) / 2, Math.abs(el.height) / 2))
    if (!radius) {
      this.rough.rectangle(el.x, el.y, el.width, el.height, opts)
      return
    }
    const x=el.x,y=el.y,w=el.width,h=el.height,r=radius
    this.rough.path(`M ${x+r} ${y} H ${x+w-r} Q ${x+w} ${y} ${x+w} ${y+r} V ${y+h-r} Q ${x+w} ${y+h} ${x+w-r} ${y+h} H ${x+r} Q ${x} ${y+h} ${x} ${y+h-r} V ${y+r} Q ${x} ${y} ${x+r} ${y} Z`,opts)
  }

  private renderEllipse(el: EllipseElement) {
    this.rough.ellipse(el.x + el.width / 2, el.y + el.height / 2, el.width, el.height, this.getRoughOptions(el))
  }

  private renderDiamond(el: DiamondElement) {
    const { x, y, width: w, height: h } = el
    const opts = this.getRoughOptions(el)
    this.rough.polygon([
      [x + w / 2, y],
      [x + w, y + h / 2],
      [x + w / 2, y + h],
      [x, y + h / 2],
    ], opts)
  }

  private renderLinear(el: LinearElement) {
    if (el.points.length < 2) return
    const opts = this.getRoughOptions(el)
    const abs = el.points.map(p => [el.x + p.x, el.y + p.y] as [number, number])
    if (el.type === 'arrow') {
      this.rough.linearPath(abs, opts)
      this.drawArrowhead(abs[abs.length - 2], abs[abs.length - 1], el.strokeColor, el.strokeWidth)
    } else {
      this.rough.linearPath(abs, opts)
    }
  }

  private drawArrowhead(from: [number, number], to: [number, number], color: string, width: number) {
    const { ctx } = this
    const angle = Math.atan2(to[1] - from[1], to[0] - from[0])
    const size = Math.max(10, width * 4)
    ctx.save()
    ctx.strokeStyle = color
    ctx.fillStyle = color
    ctx.lineWidth = width
    ctx.beginPath()
    ctx.moveTo(to[0], to[1])
    ctx.lineTo(to[0] - size * Math.cos(angle - Math.PI / 6), to[1] - size * Math.sin(angle - Math.PI / 6))
    ctx.moveTo(to[0], to[1])
    ctx.lineTo(to[0] - size * Math.cos(angle + Math.PI / 6), to[1] - size * Math.sin(angle + Math.PI / 6))
    ctx.stroke()
    ctx.restore()
  }

  private renderFreedraw(el: FreedrawElement) {
    if (el.points.length < 2) return
    const { ctx } = this
    ctx.save()
    ctx.strokeStyle = el.strokeColor
    ctx.lineWidth = el.strokeWidth
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'

    ctx.beginPath()
    const pts = el.points
    ctx.moveTo(el.x + pts[0].x, el.y + pts[0].y)
    for (let i = 1; i < pts.length - 1; i++) {
      const mx = (el.x + pts[i].x + el.x + pts[i + 1].x) / 2
      const my = (el.y + pts[i].y + el.y + pts[i + 1].y) / 2
      ctx.quadraticCurveTo(el.x + pts[i].x, el.y + pts[i].y, mx, my)
    }
    ctx.lineTo(el.x + pts[pts.length - 1].x, el.y + pts[pts.length - 1].y)
    ctx.stroke()
    ctx.restore()
  }

  private renderText(el: TextElement, opts: RendererOptions) {
    const { ctx } = this
    const family = FONT_FAMILY[el.fontFamily] || FONT_FAMILY[1]
    ctx.save()
    ctx.font = `${el.fontSize}px ${family}`
    ctx.fillStyle = el.strokeColor
    ctx.textAlign = el.textAlign as CanvasTextAlign
    ctx.textBaseline = 'top'

    const lines = el.text.split('\n')
    const lineHeight = el.fontSize * 1.25
    let tx = el.x
    if (el.textAlign === 'center') tx = el.x + el.width / 2
    if (el.textAlign === 'right') tx = el.x + el.width

    let ty = el.y
    if (el.verticalAlign === 'middle') ty = el.y + (el.height - lines.length * lineHeight) / 2
    if (el.verticalAlign === 'bottom') ty = el.y + el.height - lines.length * lineHeight

    for (const line of lines) {
      ctx.fillText(line, tx, ty)
      ty += lineHeight
    }
    ctx.restore()
  }

  private renderImage(el: ImageElement, imageCache: Map<string, HTMLImageElement>) {
    const { ctx } = this
    if (!el.fileId) return
    const img = imageCache.get(el.fileId)
    if (img && img.complete) {
      ctx.save()
      ctx.drawImage(img, el.x, el.y, el.width, el.height)
      ctx.restore()
    } else {
      ctx.save()
      ctx.strokeStyle = '#ccc'
      ctx.strokeRect(el.x, el.y, el.width, el.height)
      ctx.fillStyle = '#eee'
      ctx.fillRect(el.x, el.y, el.width, el.height)
      ctx.restore()
    }
  }

  renderSelectionBox(
    elements: ExcalidrawElement[],
    selectedIds: Set<string>,
    zoom: number,
    scrollX: number,
    scrollY: number,
    theme: 'light' | 'dark'
  ) {
    const { ctx } = this
    if (selectedIds.size === 0) return
    const selected = elements.filter(e => selectedIds.has(e.id) && !e.isDeleted)
    if (selected.length === 0) return

    ctx.save()
    ctx.translate(scrollX, scrollY)
    ctx.scale(zoom, zoom)

    const color = '#6965db'

    for (const el of selected) {
      this.renderElementHighlight(el, color)
      if (el.locked) this.renderLockIndicator(el)
    }

    if (selected.length === 1 && !selected[0].locked) {
      this.renderHandles(selected[0], color)
    } else {
      this.renderGroupBounds(selected, color)
    }

    ctx.restore()
  }

  private renderElementHighlight(el: ExcalidrawElement, color: string) {
    const { ctx } = this
    ctx.save()
    const cx = el.x + el.width / 2
    const cy = el.y + el.height / 2
    ctx.translate(cx, cy)
    ctx.rotate(el.angle)
    ctx.translate(-cx, -cy)
    ctx.strokeStyle = color
    ctx.lineWidth = 1.5
    ctx.setLineDash([5, 3])
    ctx.strokeRect(el.x - 4, el.y - 4, el.width + 8, el.height + 8)
    ctx.restore()
  }

  private renderLockIndicator(el: ExcalidrawElement) {
    const { ctx } = this
    const x = el.x + el.width + 5, y = el.y - 13
    ctx.save()
    ctx.fillStyle = '#6965db'; ctx.strokeStyle = '#6965db'; ctx.lineWidth = 2
    ctx.strokeRect(x + 3, y, 8, 8); ctx.fillRect(x, y + 7, 14, 11)
    ctx.restore()
  }

  private renderHandles(el: ExcalidrawElement, color: string) {
    const { ctx } = this
    const HANDLE_SIZE = 8
    const pad = 4
    ctx.save()
    const cx = el.x + el.width / 2
    const cy = el.y + el.height / 2
    ctx.translate(cx, cy)
    ctx.rotate(el.angle)
    ctx.translate(-cx, -cy)

    const handles = [
      { x: el.x - pad, y: el.y - pad },
      { x: el.x + el.width / 2, y: el.y - pad },
      { x: el.x + el.width + pad, y: el.y - pad },
      { x: el.x + el.width + pad, y: el.y + el.height / 2 },
      { x: el.x + el.width + pad, y: el.y + el.height + pad },
      { x: el.x + el.width / 2, y: el.y + el.height + pad },
      { x: el.x - pad, y: el.y + el.height + pad },
      { x: el.x - pad, y: el.y + el.height / 2 },
    ]

    for (const h of handles) {
      ctx.fillStyle = '#fff'
      ctx.strokeStyle = color
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.rect(h.x - HANDLE_SIZE / 2, h.y - HANDLE_SIZE / 2, HANDLE_SIZE, HANDLE_SIZE)
      ctx.fill()
      ctx.stroke()
    }

    ctx.strokeStyle = color
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.moveTo(cx, el.y - pad)
    ctx.lineTo(cx, el.y - pad - 20)
    ctx.stroke()
    ctx.fillStyle = '#fff'
    ctx.strokeStyle = color
    ctx.beginPath()
    ctx.arc(cx, el.y - pad - 20, 5, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()

    ctx.restore()
  }

  private renderGroupBounds(elements: ExcalidrawElement[], color: string) {
    const { ctx } = this
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity
    for (const el of elements) {
      minX = Math.min(minX, el.x)
      minY = Math.min(minY, el.y)
      maxX = Math.max(maxX, el.x + el.width)
      maxY = Math.max(maxY, el.y + el.height)
    }
    ctx.save()
    ctx.strokeStyle = color
    ctx.lineWidth = 1.5
    ctx.setLineDash([5, 3])
    ctx.strokeRect(minX - 4, minY - 4, maxX - minX + 8, maxY - minY + 8)
    ctx.restore()
  }

  renderSelectionRect(x1: number, y1: number, x2: number, y2: number, zoom: number, scrollX: number, scrollY: number) {
    const { ctx } = this
    ctx.save()
    ctx.translate(scrollX, scrollY)
    ctx.scale(zoom, zoom)
    const x = Math.min(x1, x2), y = Math.min(y1, y2)
    const w = Math.abs(x2 - x1), h = Math.abs(y2 - y1)
    ctx.fillStyle = 'rgba(105, 101, 219, 0.1)'
    ctx.strokeStyle = '#6965db'
    ctx.lineWidth = 1
    ctx.fillRect(x, y, w, h)
    ctx.strokeRect(x, y, w, h)
    ctx.restore()
  }

  measureText(text: string, fontSize: number, fontFamily: number): { width: number; height: number } {
    const { ctx } = this
    const family = FONT_FAMILY[fontFamily] || FONT_FAMILY[1]
    ctx.font = `${fontSize}px ${family}`
    const lines = text.split('\n')
    let maxW = 0
    for (const line of lines) maxW = Math.max(maxW, ctx.measureText(line).width)
    return { width: maxW || 100, height: lines.length * fontSize * 1.25 }
  }
}
