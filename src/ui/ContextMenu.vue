<template>
  <Teleport to="body">
    <div
      v-if="menu"
      class="context-menu"
      :style="{ left: `${menu.x}px`, top: `${menu.y}px` }"
      @click.stop
      @contextmenu.prevent
    >
      <template v-for="(item, idx) in menu.items" :key="idx">
        <div v-if="item.divider" class="context-divider" />
        <button
          v-else
          class="context-item"
          :class="{ danger: item.danger, disabled: item.disabled }"
          :disabled="item.disabled"
          @click="runItem(item)"
        >
          <span class="context-label">{{ item.labelKey ? t(item.labelKey) : item.label }}</span>
          <span v-if="item.shortcut" class="context-shortcut">{{ item.shortcut }}</span>
        </button>
      </template>
    </div>
    <div v-if="menu" class="context-backdrop" @click="app.hideContextMenu()" @contextmenu.prevent="app.hideContextMenu()" />
  </Teleport>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useAppStateStore, type ContextMenuItem } from '@/state/appStateStore'
import { useI18n } from '@/i18n'

const app = useAppStateStore()
const { t } = useI18n()
const menu = computed(() => app.contextMenu)

function runItem(item: ContextMenuItem) {
  if (item.disabled) return
  item.action()
  app.hideContextMenu()
}
</script>

<style scoped>
.context-backdrop {
  position: fixed;
  inset: 0;
  z-index: 998;
}

.context-menu {
  position: fixed;
  z-index: 999;
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-lg);
  padding: 4px;
  min-width: 200px;
  animation: fadeIn 0.1s ease;
}

.context-item {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 6px 10px;
  border: none;
  background: transparent;
  color: var(--color-text);
  font-family: var(--font-ui);
  font-size: 13px;
  border-radius: var(--radius-sm);
  cursor: pointer;
  transition: background 0.1s;
  text-align: left;
}

.context-item:hover:not(.disabled) {
  background: var(--color-surface-hover);
}

.context-item.danger { color: var(--color-danger); }
.context-item.danger:hover { background: #fff0f0; }
.context-item.disabled { opacity: 0.4; cursor: default; }

.context-label { flex: 1; }
.context-shortcut {
  font-size: 11px;
  color: var(--color-text-3);
  margin-left: 20px;
}

.context-divider {
  height: 1px;
  background: var(--color-border);
  margin: 4px 4px;
}
</style>
