<template>
  <div class="titlebar" data-tauri-drag-region @dblclick="emit('maximize')">
    <div class="titlebar-left" data-tauri-drag-region>
      <div class="titlebar-logo">
        <svg width="20" height="20" viewBox="0 0 100 100" fill="none">
          <rect x="10" y="30" width="35" height="35" rx="4" stroke="var(--color-primary)" stroke-width="6" fill="none"/>
          <circle cx="72" cy="47" r="18" stroke="var(--color-primary)" stroke-width="6" fill="none"/>
          <line x1="55" y1="80" x2="85" y2="80" stroke="var(--color-primary)" stroke-width="6" stroke-linecap="round"/>
          <line x1="70" y1="65" x2="70" y2="95" stroke="var(--color-primary)" stroke-width="6" stroke-linecap="round"/>
        </svg>
      </div>
      <span class="titlebar-title">{{ title }}{{ isDirty ? ' •' : '' }}</span>
    </div>

    <div class="titlebar-actions">
      <select class="language-select" :value="locale" @dblclick.stop @click.stop @change="emit('set-locale', ($event.target as HTMLSelectElement).value as any)">
        <option value="en">English</option><option value="ru">Русский</option><option value="zh">中文</option>
      </select>
      <button class="theme-btn" @click.stop="emit('toggle-theme')" :title="theme === 'dark' ? 'Light theme' : 'Dark theme'">{{ theme === 'dark' ? '☀' : '☾' }}</button>

      <button class="titlebar-btn" @dblclick.stop @click.stop="emit('minimize')" title="Minimize">
        <svg width="12" height="12" viewBox="0 0 12 12"><rect y="5.5" width="12" height="1" fill="currentColor"/></svg>
      </button>
      <button class="titlebar-btn" @dblclick.stop @click.stop="emit('maximize')" title="Maximize/Restore">
        <svg v-if="!isMaximized" width="12" height="12" viewBox="0 0 12 12">
          <rect x="0.5" y="0.5" width="11" height="11" rx="1" stroke="currentColor" stroke-width="1" fill="none"/>
        </svg>
        <svg v-else width="12" height="12" viewBox="0 0 12 12">
          <rect x="2" y="0" width="10" height="10" rx="1" stroke="currentColor" stroke-width="1" fill="none"/>
          <rect x="0" y="2" width="10" height="10" rx="1" stroke="currentColor" stroke-width="1" fill="none" style="fill: var(--color-surface)"/>
          <rect x="0.5" y="2.5" width="9" height="9" rx="1" stroke="currentColor" stroke-width="1" fill="none"/>
        </svg>
      </button>
      <button class="titlebar-btn close" @dblclick.stop @click.stop="emit('close')" title="Close">
        <svg width="12" height="12" viewBox="0 0 12 12">
          <line x1="1" y1="1" x2="11" y2="11" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
          <line x1="11" y1="1" x2="1" y2="11" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
        </svg>
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
defineProps<{
  title: string
  isDirty: boolean
  isMaximized: boolean
  locale: 'en' | 'ru' | 'zh'
  theme: 'light' | 'dark'

}>()

const emit = defineEmits<{
  minimize: []
  maximize: []
  close: []
  'set-locale': [locale:'en'|'ru'|'zh']
  'toggle-theme': []

}>()
</script>

<style scoped>
.titlebar {
  height: var(--titlebar-height);
  background: var(--color-surface);
  border-bottom: 1px solid var(--color-border);
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 4px 0 8px;
  flex-shrink: 0;
  -webkit-app-region: drag;
  app-region: drag;
}

.titlebar-left {
  display: flex;
  align-items: center;
  gap: 8px;
  -webkit-app-region: drag;
  app-region: drag;
}

.titlebar-logo {
  display: flex;
  align-items: center;
}

.titlebar-title {
  font-size: 12px;
  font-weight: 600;
  color: var(--color-text-2);
  letter-spacing: 0.3px;
}

.titlebar-actions {
  display: flex;
  -webkit-app-region: no-drag;
  app-region: no-drag;
}

.titlebar-btn {
  width: 46px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  border: none;
  background: transparent;
  color: var(--color-text-2);
  cursor: pointer;
  transition: background 0.15s;
  border-radius: 0;
}

.titlebar-btn:hover {
  background: var(--color-surface-2);
  color: var(--color-text);
}

.titlebar-btn.close:hover {
  background: #c42b1c;
  color: #fff;
}

.language-select{width:92px;height:26px;margin:3px 4px;border:1px solid var(--color-border);border-radius:6px;background:var(--color-surface-2);color:var(--color-text);padding:0 6px;font:600 11px var(--font-ui);cursor:pointer}.theme-btn{width:28px;height:26px;margin:3px 4px 3px 0;border:1px solid var(--color-border);border-radius:6px;background:var(--color-surface-2);color:var(--color-primary);font-size:16px;cursor:pointer}.theme-btn:hover{background:var(--color-surface-hover)}
</style>
