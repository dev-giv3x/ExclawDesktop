<template>
  <aside class="properties-panel panel" v-if="target || isDrawingTool">
    <div class="panel-header">{{ target ? t('properties') : t('toolOptions') }}</div>

    <div class="prop-section">
      <div class="prop-label">{{ t('stroke') }}</div>
      <div class="color-row">
        <button v-for="c in strokeColors" :key="c" class="color-dot"
          :class="{ active: value('strokeColor') === c }"
          :style="swatchStyle(c)" @click="updateProp('strokeColor', c)" />
        <input type="color" :value="safeColor(value('strokeColor'))" class="color-picker"
          @input="updateProp('strokeColor', ($event.target as HTMLInputElement).value)" />
        <input class="hex-input" :value="value('strokeColor')" maxlength="7" @change="setHex('strokeColor', ($event.target as HTMLInputElement).value)" />
      </div>
    </div>

    <div class="prop-section" v-if="showsBackground">
      <div class="prop-label">{{ t('background') }}</div>
      <div class="color-row">
        <button v-for="c in bgColors" :key="c" class="color-dot"
          :class="{ active: value('backgroundColor') === c }"
          :style="swatchStyle(c)" @click="updateProp('backgroundColor', c)" />
        <input type="color" :value="safeColor(value('backgroundColor'))" class="color-picker"
          @input="updateProp('backgroundColor', ($event.target as HTMLInputElement).value)" />
        <input class="hex-input" :value="value('backgroundColor')" maxlength="7" @change="setHex('backgroundColor', ($event.target as HTMLInputElement).value)" />
      </div>
      <div v-if="app.recentColors.length" class="saved-colors"><button v-for="c in app.recentColors" :key="c" class="mini-color" :style="{background:c}" @click="updateProp('backgroundColor',c)" /></div>
      <div v-if="app.favoriteColors.length" class="saved-colors"><span>★</span><button v-for="c in app.favoriteColors" :key="c" class="mini-color" :style="{background:c}" @click="updateProp('backgroundColor',c)" /></div>
      <button class="favorite-btn" @click="app.toggleFavoriteColor(safeColor(value('backgroundColor')))">☆ {{ t('addFavorite') }}</button>
    </div>

    <div class="prop-section" v-if="showsBackground && value('backgroundColor') !== 'transparent'">
      <div class="prop-label">{{ t('fill') }}</div>
      <div class="btn-row">
        <button v-for="item in fillStyles" :key="item.value" class="prop-btn wide"
          :class="{ active: value('fillStyle') === item.value }" @click="updateProp('fillStyle', item.value)">
          {{ t(item.label) }}
        </button>
      </div>
    </div>

    <div class="prop-section">
      <div class="prop-label">{{ t('strokeWidth') }}</div>
      <div class="btn-row">
        <button v-for="item in strokeWidths" :key="item.value" class="prop-btn"
          :class="{ active: value('strokeWidth') === item.value }" @click="updateProp('strokeWidth', item.value)"
          :title="t(item.label)">
          <svg width="28" height="10"><line x1="2" y1="5" x2="26" y2="5" :stroke-width="item.value" stroke="currentColor" stroke-linecap="round"/></svg>
        </button>
      </div>
    </div>

    <div class="prop-section">
      <div class="prop-label">{{ t('strokeStyle') }}</div>
      <div class="btn-row">
        <button v-for="item in strokeStyles" :key="item.value" class="prop-btn"
          :class="{ active: value('strokeStyle') === item.value }" @click="updateProp('strokeStyle', item.value)"
          :title="t(item.label)">
          <svg width="32" height="10"><line x1="1" y1="5" x2="31" y2="5" stroke-width="2" stroke="currentColor" :stroke-dasharray="item.dash" stroke-linecap="round"/></svg>
        </button>
      </div>
    </div>

    <div class="prop-section">
      <div class="prop-label">{{ t('roughness') }}</div>
      <div class="btn-row">
        <button v-for="item in roughnessLevels" :key="item.value" class="prop-btn"
          :class="{ active: value('roughness') === item.value }" @click="updateProp('roughness', item.value)"
          :title="t(item.label)">{{ item.icon }}</button>
      </div>
    </div>

    <div class="prop-section">
      <div class="prop-label">{{ t('opacity') }} <span>{{ value('opacity') }}%</span></div>
      <input type="range" min="0" max="100" :value="value('opacity')"
        @input="updateProp('opacity', Number(($event.target as HTMLInputElement).value))" />
    </div>

    <div class="prop-section" v-if="effectiveType === 'rectangle'">
      <div class="prop-label">{{ t('cornerRadius') }} <span>{{ value('cornerRadius') || 0 }}px</span></div>
      <input type="range" min="0" max="80" step="2" :value="value('cornerRadius') || 0" @input="updateProp('cornerRadius', Number(($event.target as HTMLInputElement).value))" />
    </div>

    <template v-if="isText">
      <div class="prop-section">
        <div class="prop-label">{{ t('fontSize') }}</div>
        <div class="btn-row"><button v-for="size in fontSizes" :key="size" class="prop-btn" :class="{active:value('fontSize')===size}" @click="updateProp('fontSize',size)">{{ size }}</button></div>
      </div>
      <div class="prop-section">
        <div class="prop-label">{{ t('fontFamily') }}</div>
        <div class="btn-row"><button v-for="font in fontFamilies" :key="font.value" class="prop-btn wide" :class="{active:value('fontFamily')===font.value}" @click="updateProp('fontFamily',font.value)">{{ t(font.label) }}</button></div>
      </div>
      <div class="prop-section">
        <div class="prop-label">{{ t('align') }}</div>
        <div class="btn-row"><button v-for="align in textAligns" :key="align.value" class="prop-btn" :class="{active:value('textAlign')===align.value}" @click="updateProp('textAlign',align.value)"><component :is="align.icon"/></button></div>
      </div>
    </template>

    <template v-if="target">
      <div class="separator h" />
      <div class="action-row">
        <button class="prop-action-btn" @click="updateProp('locked', !target.locked)"><component :is="target.locked ? IconUnlock : IconLock"/>{{ target.locked ? t('unlock') : t('lock') }}</button>
        <button class="prop-action-btn" @click="$emit('duplicate')"><IconCopy/>{{ t('duplicate') }}</button>
        <button class="prop-action-btn danger" @click="$emit('delete')"><IconTrash/></button>
      </div>
      <div class="prop-section"><div class="prop-label">{{ t('layer') }}</div><div class="btn-row">
        <button class="prop-btn wide" @click="$emit('bring-to-front')">↑ {{ t('front') }}</button>
        <button class="prop-btn wide" @click="$emit('send-to-back')">↓ {{ t('back') }}</button>
      </div></div>
    </template>
  </aside>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { ExcalidrawElement } from '@/elements/types'
import { useAppStateStore } from '@/state/appStateStore'
import { useI18n, type TranslationKey } from '@/i18n'
import { IconLock, IconUnlock, IconCopy, IconTrash, IconAlignLeft, IconAlignCenter, IconAlignRight } from './icons'

const props = defineProps<{ selectedElement: ExcalidrawElement | null }>()
const emit = defineEmits<{ update:[id:string,updates:Partial<ExcalidrawElement>]; delete:[]; duplicate:[]; 'bring-to-front':[]; 'send-to-back':[] }>()
const app = useAppStateStore()
const { t } = useI18n()
const target = computed(() => props.selectedElement)
const isDrawingTool = computed(() => !['selection','hand','eraser','image'].includes(app.activeTool))
const effectiveType = computed(() => target.value?.type || app.activeTool)
const isLinear = computed(() => ['arrow','line'].includes(effectiveType.value))
const isText = computed(() => effectiveType.value === 'text')
const showsBackground = computed(() => !isLinear.value && !['freedraw','text'].includes(effectiveType.value))
const strokeColors=['#1e1e2e','#e03131','#2f9e44','#1971c2','#f08c00','#ae3ec9','#ffffff','transparent']
const bgColors=['transparent','#ffc9c9','#b2f2bb','#a5d8ff','#ffec99','#eebefa','#1e1e2e']
const fillStyles=[{value:'none',label:'none'},{value:'hachure',label:'hachure'},{value:'cross-hatch',label:'crossHatch'},{value:'solid',label:'solid'}] as const
const strokeWidths=[{value:1,label:'thin'},{value:2,label:'normal'},{value:4,label:'bold'}] as const
const strokeStyles=[{value:'solid',label:'solid',dash:''},{value:'dashed',label:'dashed',dash:'8 4'},{value:'dotted',label:'dotted',dash:'2 4'}] as const
const roughnessLevels=[{value:0,label:'architect',icon:'▭'},{value:1,label:'artist',icon:'◇'},{value:2,label:'cartoonist',icon:'∿'}] as const
const fontSizes=[12,16,20,28,36]
const fontFamilies=[{value:1,label:'handFont'},{value:2,label:'normalFont'},{value:3,label:'codeFont'}] as const
const textAligns=[{value:'left',icon:IconAlignLeft},{value:'center',icon:IconAlignCenter},{value:'right',icon:IconAlignRight}] as const
function value(key:string):any { return target.value ? (target.value as any)[key] : (app.toolDefaults as any)[key] }
function updateProp(key:string,value:any) { if(target.value?.locked&&key!=='locked')return;if(typeof value==='string'&&value.startsWith('#'))app.addRecentColor(value);if(target.value) emit('update',target.value.id,{[key]:value} as any); else app.updateToolDefaults({[key]:value} as any) }
function setHex(key:string,value:string){if(/^#[0-9a-f]{6}$/i.test(value))updateProp(key,value)}
function safeColor(color:any){ return color && color !== 'transparent' ? color : '#ffffff' }
function swatchStyle(color:string){ return {background:color==='transparent'?'linear-gradient(135deg,transparent 45%,#e03131 46%,#e03131 54%,transparent 55%)':color} }
</script>

<style scoped>
.properties-panel{position:absolute;right:12px;top:72px;width:248px;max-height:calc(100% - 84px);overflow:auto;z-index:80;padding:12px;display:flex;flex-direction:column;gap:2px}
.hex-input{width:74px!important;height:24px;font:11px monospace!important}.saved-colors{display:flex;align-items:center;gap:4px;margin-top:6px}.mini-color{width:18px;height:18px;border:1px solid var(--color-border);border-radius:4px;cursor:pointer}.favorite-btn{margin-top:6px;border:0;background:transparent;color:var(--color-text-2);font-size:10px;cursor:pointer}
.panel-header{font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.8px;color:var(--color-text-2);padding-bottom:8px;border-bottom:1px solid var(--color-border);margin-bottom:4px}.prop-section{padding:6px 0}.prop-label{font-size:11px;font-weight:600;color:var(--color-text-2);margin-bottom:6px;display:flex;justify-content:space-between}.color-row,.btn-row,.action-row{display:flex;gap:5px;flex-wrap:wrap;align-items:center}.color-dot{width:22px;height:22px;border-radius:5px;border:1px solid rgba(0,0,0,.16);cursor:pointer}.color-dot.active{outline:2px solid var(--color-primary);outline-offset:1px}.color-picker{width:24px;height:24px;padding:0;border:0;background:none}.prop-btn{min-width:38px;height:30px;display:flex;align-items:center;justify-content:center;padding:0 8px;border:1px solid var(--color-border);border-radius:6px;background:var(--color-surface-2);color:var(--color-text);cursor:pointer;font-size:11px}.prop-btn.active{border-color:var(--color-primary);background:var(--color-surface-hover);color:var(--color-primary)}.prop-btn.wide{min-width:64px}.prop-action-btn{flex:1;min-height:32px;display:flex;align-items:center;justify-content:center;gap:5px;border:1px solid var(--color-border);border-radius:6px;background:var(--color-surface-2);color:var(--color-text);cursor:pointer;font-size:11px}.prop-action-btn.danger{color:var(--color-danger)}.separator.h{height:1px;background:var(--color-border);margin:5px 0}
</style>
