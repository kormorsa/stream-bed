/**
 * The upload queue, held outside any page.
 *
 * It used to live inside the home page component, so clicking over to "My files"
 * mid-upload threw away the progress and the links while the bytes kept going.
 */
import { computed, reactive, ref } from 'vue'
import { api, getToken, state, type Visibility } from './api'
import { t } from './i18n'
import { toast } from './toast'
import { discardUpload, RESUMABLE_FROM, uploadFile } from './upload'

export interface Uploaded {
  name: string; orig: string; size: number; kind?: string; status: string
  visibility: Visibility; dedup?: boolean
  url: string; player: string; embed: string; thumb: string
}
export interface UpTask {
  id: number; file: File; sent: number; done: boolean; err: string
  resumed: number          // bytes the server already had when we reconnected
  resumable: boolean
  abort: AbortController
}

export const tasks = ref<UpTask[]>([])
export const results = ref<Uploaded[]>([])

const active = computed(() => tasks.value.filter(x => !x.err))
export const uploading = computed(() => tasks.value.some(x => !x.done))
/** 0..1 across the whole batch, for the line under the header. */
export const overall = computed(() => {
  const total = active.value.reduce((n, x) => n + x.file.size, 0)
  return total ? active.value.reduce((n, x) => n + x.sent, 0) / total : 0
})

let nextId = 1

export async function enqueue(files: FileList | File[] | null | undefined, visibility: () => Visibility | '') {
  if (!files?.length) return
  const c = state.conf
  if ((!c || c.must_login || !c.allow_guest) && !getToken()) { toast(t('home.loginFirst'), false); return }
  const max = c?.max_upload_files || 5
  if (files.length > max) toast(t('home.maxFiles', max), false)
  const vis = visibility()
  const batch = [...files].slice(0, max).map(file => reactive<UpTask>({
    id: nextId++, file, sent: 0, done: false, err: '', resumed: 0,
    resumable: file.size >= RESUMABLE_FROM, abort: new AbortController(),
  }))
  tasks.value.push(...batch)
  for (const task of batch) if (!task.done) await run(task, vis)
  if (batch.some(x => !x.err)) toast(t('home.allDone'))
}

async function run(task: UpTask, vis: Visibility | '') {
  try {
    const j = await uploadFile(task.file, vis, {
      onProgress: sent => { task.sent = sent },
      onResume: from => { task.resumed = from },
      signal: task.abort.signal,
    })
    task.sent = task.file.size
    // Uploading the same bytes twice returns the same item, so show it once.
    results.value = [j, ...results.value.filter(x => x.name !== j.name)]
    if (j.status === 'processing' && state.me) watchUntilDone(j)
  } catch (e) {
    task.err = task.abort.signal.aborted ? t('home.cancelled') : (e as Error).message || t('home.uploadFailed')
  } finally { task.done = true }
}

export function cancel(task: UpTask) {
  task.abort.abort()
  if (!task.sent) { task.done = true; task.err = t('home.cancelled') }
  if (task.resumable) discardUpload(task.file)
}

export function clearFinished() {
  tasks.value = tasks.value.filter(x => !x.done)
  results.value = []
}

async function watchUntilDone(u: Uploaded) {
  for (let i = 0; i < 200; i++) {
    await new Promise(r => setTimeout(r, i < 10 ? 1500 : 4000))
    const row = results.value.find(x => x.name === u.name)
    if (!row) return                                   // cleared from the list
    const r = await api(`/api/videos/${u.name}`).catch(() => null)
    if (!r) continue
    if (!r.ok) return
    const j = await r.json()
    if (j.status === 'processing') continue
    Object.assign(row, j)
    if (j.status === 'banned') toast(t('home.rejected', u.orig), false)
    return
  }
}
