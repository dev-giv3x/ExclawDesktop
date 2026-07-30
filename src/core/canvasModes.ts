import type { ToolType } from '@/elements/types'

export interface CanvasMode { locked:boolean; presentation:boolean }
export const BACKGROUND_PRESETS=['#e5f3ff','#fce8ef','#fff6d9','#f7e2ce'] as const
export function canUseCanvasTool(mode:CanvasMode,tool:ToolType){return (!mode.locked&&!mode.presentation)||tool==='laser'}
export function normalizeBackground(color:string){return /^#[0-9a-f]{6}$/i.test(color)?color.toLowerCase():'#ffffff'}
