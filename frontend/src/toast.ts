import { ref } from 'vue'

export const toastText = ref('')
export const toastOk = ref(true)
export const toastVisible = ref(false)
let timer: number | undefined

export function toast(text: string, ok = true): void {
  toastText.value = text
  toastOk.value = ok
  toastVisible.value = true
  clearTimeout(timer)
  // An error is something to read, not just notice.
  timer = window.setTimeout(() => (toastVisible.value = false), ok ? 2200 : 4500)
}
