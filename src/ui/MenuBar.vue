<template>
  <div class="menu-bar panel animate-fade-in">
    <div class="menu-group">
      <div class="menu-item" v-for="menu in menus" :key="menu.label">
        <button class="menu-trigger" @click="toggleMenu(menu.label)">{{ menu.label }}</button>
        <div v-if="openMenu === menu.label" class="menu-dropdown">
          <template v-for="(item, idx) in menu.items" :key="idx">
            <div v-if="item.divider" class="menu-divider" />
            <button
              v-else
              class="menu-dropdown-item"
              :class="{ danger: item.danger, disabled: item.disabled }"
              :disabled="item.disabled"
              @click="runItem(item)"
            >
              <span>{{ item.label }}</span>
              <span v-if="item.shortcut" class="menu-shortcut">{{ item.shortcut }}</span>
            </button>
          </template>
        </div>
      </div>
    </div>
  </div>
  <div v-if="openMenu" class="menu-backdrop" @click="openMenu = null" />
</template>

<script setup lang="ts">
import { ref } from 'vue'

interface MenuItem {
  label?: string
  shortcut?: string
  action?: () => void
  divider?: boolean
  danger?: boolean
  disabled?: boolean
}

interface Menu {
  label: string
  items: MenuItem[]
}

const props = defineProps<{ menus: Menu[] }>()
const openMenu = ref<string | null>(null)

function toggleMenu(label: string) {
  openMenu.value = openMenu.value === label ? null : label
}

function runItem(item: MenuItem) {
  if (item.disabled || !item.action) return
  item.action()
  openMenu.value = null
}
</script>

<style scoped>
.menu-bar {
  position: absolute;
  left: 12px;
  top: 10px;
  z-index: 200;
  padding: 4px 6px;
  border-radius: var(--radius-lg);
  display: flex;
  align-items: center;
}

.menu-group { display: flex; gap: 2px; }

.menu-trigger {
  padding: 5px 10px;
  border: none;
  background: transparent;
  color: var(--color-text);
  font-family: var(--font-ui);
  font-size: 13px;
  font-weight: 500;
  border-radius: var(--radius-sm);
  cursor: pointer;
  transition: background 0.1s;
}
.menu-trigger:hover { background: var(--color-surface-2); }

.menu-item { position: relative; }

.menu-dropdown {
  position: absolute;
  top: calc(100% + 6px);
  left: 0;
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-lg);
  padding: 4px;
  min-width: 220px;
  z-index: 200;
  animation: fadeIn 0.1s ease;
}

.menu-dropdown-item {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 7px 12px;
  border: none;
  background: transparent;
  color: var(--color-text);
  font-family: var(--font-ui);
  font-size: 13px;
  border-radius: var(--radius-sm);
  cursor: pointer;
  text-align: left;
  transition: background 0.1s;
}
.menu-dropdown-item:hover:not(.disabled) { background: var(--color-surface-hover); }
.menu-dropdown-item.danger { color: var(--color-danger); }
.menu-dropdown-item.disabled { opacity: 0.4; cursor: default; }
.menu-shortcut { font-size: 11px; color: var(--color-text-3); }
.menu-divider { height: 1px; background: var(--color-border); margin: 4px; }

.menu-backdrop {
  position: fixed;
  inset: 0;
  z-index: 190;
}
</style>
