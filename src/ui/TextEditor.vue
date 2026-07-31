<template>
  <textarea
    ref="textareaRef"
    class="text-editor"
    v-model="text"
    :style="textareaStyle"
    @keydown.stop
    @input="onInput"
    @blur="onBlur"
    @keydown.escape="onBlur"
  />
</template>

<script setup lang="ts">
import { ref, computed, onMounted, nextTick, watch } from 'vue'
import type { TextElement } from '@/elements/types'

const props = defineProps<{
  element: TextElement
  zoom: number
  scrollX: number
  scrollY: number
}>()

const emit = defineEmits<{
  'update': [text: string]
  'done': []
}>()

const textareaRef = ref<HTMLTextAreaElement | null>(null)
const text = ref(props.element.text)

const FONT_FAMILY: Record<number, string> = {
  1: 'Excalifont, Segoe UI Emoji, sans-serif',
  2: 'Helvetica, Segoe UI, sans-serif',
  3: 'Cascadia Code, Consolas, monospace',
}

const textareaStyle = computed(() => {
  const el = props.element
  const x = el.x * props.zoom + props.scrollX
  const y = el.y * props.zoom + props.scrollY
  const family = FONT_FAMILY[el.fontFamily] || FONT_FAMILY[1]
  return {
    position: 'fixed' as const,
    left: `${x}px`,
    top: `${y}px`,
    width: `${Math.max(el.width, 200) * props.zoom}px`,
    minHeight: `${el.fontSize * 1.5 * props.zoom}px`,
    fontSize: `${el.fontSize * props.zoom}px`,
    fontFamily: family,
    color: el.strokeColor,
    textAlign: el.textAlign,
    opacity: el.opacity / 100,
    zIndex: 1000,
    background: 'transparent',
    border: `1.5px dashed var(--color-primary)`,
    outline: 'none',
    resize: 'none' as const,
    padding: '2px 4px',
    lineHeight: '1.25',
    borderRadius: '2px',
    overflow: 'hidden',
    caretColor: el.strokeColor,
  }
})

function onInput() {
  emit('update', text.value)
  autoResize()
}

function onBlur() {
  emit('done')
}

function autoResize() {
  const el = textareaRef.value
  if (!el) return
  el.style.height = 'auto'
  el.style.height = `${el.scrollHeight}px`
}

onMounted(async () => {
  await nextTick()
  textareaRef.value?.focus()
  textareaRef.value?.select()
  autoResize()
})
</script>

<style scoped>
.text-editor {
  pointer-events: all;
  word-break: break-word;
  white-space: pre-wrap;
}
</style>
