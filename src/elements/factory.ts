import type { ExcalidrawElement, ToolType, Point } from '@/elements/types'
import { generateId, generateSeed } from '@/utils/ids'

export function createElement(
  type: ToolType,
  x: number,
  y: number,
  defaults: Partial<ExcalidrawElement> = {}
): ExcalidrawElement {
  const base = {
    id: generateId(),
    x,
    y,
    width: 0,
    height: 0,
    angle: 0,
    strokeColor: (defaults as any).strokeColor ?? '#1e1e2e',
    backgroundColor: (defaults as any).backgroundColor ?? 'transparent',
    fillStyle: (defaults as any).fillStyle ?? 'hachure',
    strokeWidth: (defaults as any).strokeWidth ?? 2,
    strokeStyle: (defaults as any).strokeStyle ?? 'solid',
    roughness: (defaults as any).roughness ?? 1,
    opacity: defaults.opacity ?? 100,
    cornerRadius: (defaults as any).cornerRadius ?? 0,
    seed: generateSeed(),
    version: 1,
    isDeleted: false,
    locked: false,
    groupIds: [],
    boundElements: null,
    ...defaults,
  }

  switch (type) {
    case 'rectangle':
      return { ...base, type: 'rectangle', roundness: null }
    case 'ellipse':
      return { ...base, type: 'ellipse' }
    case 'diamond':
      return { ...base, type: 'diamond' }
    case 'arrow':
      return {
        ...base,
        type: 'arrow',
        points: [{ x: 0, y: 0 }],
        lastCommittedPoint: null,
        startBinding: null,
        endBinding: null,
        startArrowhead: null,
        endArrowhead: 'arrow',
      }
    case 'line':
      return {
        ...base,
        type: 'line',
        points: [{ x: 0, y: 0 }],
        lastCommittedPoint: null,
        startBinding: null,
        endBinding: null,
        startArrowhead: null,
        endArrowhead: null,
      }
    case 'freedraw':
      return {
        ...base,
        type: 'freedraw',
        points: [],
        pressures: [],
        simulatePressure: true,
      }
    case 'text':
      return {
        ...base,
        type: 'text',
        text: '',
        fontSize: (defaults as any).fontSize ?? 20,
        fontFamily: (defaults as any).fontFamily ?? 1,
        textAlign: (defaults as any).textAlign ?? 'left',
        verticalAlign: 'top',
        baseline: 17,
        containerId: null,
        originalText: '',
      }
    case 'image':
      return {
        ...base,
        type: 'image',
        fileId: null,
        status: 'pending',
        scale: [1, 1],
      }
    default:
      return { ...base, type: 'rectangle', roundness: null }
  }
}

export function duplicateElement(el: ExcalidrawElement, offsetX = 20, offsetY = 20): ExcalidrawElement {
  return {
    ...JSON.parse(JSON.stringify(el)),
    id: generateId(),
    seed: generateSeed(),
    x: el.x + offsetX,
    y: el.y + offsetY,
    version: 1,
    isDeleted: false,
  }
}
