/** Light / dark. Follows the system until the visitor picks one. */
import { ref } from 'vue'

export type Theme = 'light' | 'dark'
const KEY = 'vidhub_theme'
const system = matchMedia('(prefers-color-scheme: dark)')

const saved = () => {
  const t = localStorage.getItem(KEY)
  return t === 'light' || t === 'dark' ? t : null
}

export const theme = ref<Theme>(saved() || (system.matches ? 'dark' : 'light'))

const apply = () => { document.documentElement.dataset.theme = theme.value }
apply()

system.addEventListener('change', () => {
  if (saved()) return
  theme.value = system.matches ? 'dark' : 'light'
  apply()
})

export function toggleTheme() {
  theme.value = theme.value === 'dark' ? 'light' : 'dark'
  localStorage.setItem(KEY, theme.value)
  apply()
}
