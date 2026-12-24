/** The two things every management screen does: page through a list, and act on it. */
import { onBeforeUnmount, ref, watch, type Ref } from 'vue'
import { api } from './api'
import { t } from './i18n'
import { toast } from './toast'

/**
 * Run a request and report how it went. Resolves to the response body, or null
 * when it failed — by then the reason has been shown, in the server's own words
 * where it gave any.
 */
export async function act(path: string, method: string, body?: unknown, done = ''): Promise<any | null> {
  const res = await api(path, { method, ...(body === undefined ? {} : { body: JSON.stringify(body) }) }).catch(() => null)
  const j = await res?.json().catch(() => ({}))
  if (!res?.ok) { toast(j?.error || t(res ? 'c.failed' : 'home.netError'), false); return null }
  if (done) toast(done)
  return j
}

/** Fetch JSON for display; keeps `fallback` (and says so) when that fails. */
export async function get<T>(path: string, fallback: T): Promise<T> {
  const res = await api(path).catch(() => null)
  if (res?.ok) return res.json()
  if (res?.status !== 401) toast(t('st.loadFailed'), false)
  return fallback
}

export function usePaged<T>(size: number, path: () => string) {
  const items = ref([]) as Ref<T[]>
  const total = ref(0)
  const page = ref(1)
  const loading = ref(true)
  let seq = 0
  let timer: number | undefined

  async function load() {
    const mine = ++seq
    clearTimeout(timer)
    loading.value = true
    const url = path()
    const j = await get<{ items: T[]; total: number } | null>(
      `${url}${url.includes('?') ? '&' : '?'}page=${page.value}&size=${size}`, null)
    if (mine !== seq) return                    // a newer request has superseded this one
    loading.value = false
    if (!j) return
    items.value = j.items || []
    total.value = j.total || 0
    // Deleting the last row of the last page must not strand the reader on it.
    const last = Math.max(1, Math.ceil(total.value / size))
    if (page.value > last) { page.value = last; return }
    // Files still in the pipeline settle on their own; so should the list.
    if (items.value.some(x => (x as { status?: string }).status === 'processing')) timer = window.setTimeout(load, 5000)
  }
  /** A filter changed: back to page one. */
  const restart = () => { page.value === 1 ? load() : (page.value = 1) }

  watch(page, load)
  onBeforeUnmount(() => { seq++; clearTimeout(timer) })
  return { items, total, page, loading, load, restart, size }
}

/** Call `fn` once `source` has been still for a moment. */
export function onSettled(source: Ref<unknown>, fn: () => void) {
  let timer: number | undefined
  watch(source, () => { clearTimeout(timer); timer = window.setTimeout(fn, 300) })
}
