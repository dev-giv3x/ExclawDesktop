export type ElementType =
  | 'rectangle'
  | 'ellipse'
  | 'diamond'
  | 'arrow'
  | 'line'
  | 'freedraw'
  | 'text'
  | 'image'

export type StrokeStyle = 'solid' | 'dashed' | 'dotted'
export type FillStyle = 'hachure' | 'cross-hatch' | 'solid' | 'zigzag' | 'dots' | 'none'
export type TextAlign = 'left' | 'center' | 'right'
export type FontFamily = 1 | 2 | 3 // 1=hand-drawn, 2=normal, 3=code
export type Arrowhead = 'arrow' | 'dot' | 'bar' | 'triangle' | null

export interface Point {
  x: number
  y: number
}

export interface BoundElement {
  id: string
  type: 'arrow' | 'text'
}

export interface ElementBinding {
  elementId: string
  focus: number
  gap: number
}

export interface Roundness {
  type: 1 | 2 | 3
  value?: number
}

export interface BaseElement {
  id: string
  type: ElementType
  x: number
  y: number
  width: number
  height: number
  angle: number
  strokeColor: string
  backgroundColor: string
  fillStyle: FillStyle
  strokeWidth: number
  strokeStyle: StrokeStyle
  roughness: number
  opacity: number
  seed: number
  version: number
  isDeleted: boolean
  locked: boolean
  groupIds: string[]
  boundElements: BoundElement[] | null
  cornerRadius?: number
}

export interface RectangleElement extends BaseElement {
  type: 'rectangle'
  roundness: Roundness | null
}

export interface EllipseElement extends BaseElement {
  type: 'ellipse'
}

export interface DiamondElement extends BaseElement {
  type: 'diamond'
}

export interface LinearElement extends BaseElement {
  type: 'arrow' | 'line'
  points: Point[]
  lastCommittedPoint: Point | null
  startBinding: ElementBinding | null
  endBinding: ElementBinding | null
  startArrowhead: Arrowhead
  endArrowhead: Arrowhead
}

export interface FreedrawElement extends BaseElement {
  type: 'freedraw'
  points: Point[]
  pressures: number[]
  simulatePressure: boolean
}

export interface TextElement extends BaseElement {
  type: 'text'
  text: string
  fontSize: number
  fontFamily: FontFamily
  textAlign: TextAlign
  verticalAlign: 'top' | 'middle' | 'bottom'
  baseline: number
  containerId: string | null
  originalText: string
}

export interface ImageElement extends BaseElement {
  type: 'image'
  fileId: string | null
  status: 'pending' | 'loaded' | 'error'
  scale: [number, number]
}

export type ExcalidrawElement =
  | RectangleElement
  | EllipseElement
  | DiamondElement
  | LinearElement
  | FreedrawElement
  | TextElement
  | ImageElement

export type ToolType =
  | 'selection'
  | 'hand'
  | 'rectangle'
  | 'ellipse'
  | 'diamond'
  | 'arrow'
  | 'line'
  | 'freedraw'
  | 'text'
  | 'image'
  | 'eraser'
  | 'laser'

export interface AppState {
  activeTool: ToolType
  editingElementId: string | null
  draggingElementId: string | null
  selectedElementIds: Record<string, boolean>
  theme: 'light' | 'dark'
  gridEnabled: boolean
  gridSize: number
  scrollX: number
  scrollY: number
  zoom: number
  showStats: boolean
  name: string
}

export interface SceneData {
  type: 'excalidraw'
  version: number
  source: string
  elements: ExcalidrawElement[]
  appState: Partial<AppState>
  files: Record<string, { dataURL: string; mimeType: string; created: number }>
}
