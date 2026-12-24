/** Promise-based replacements for confirm() and prompt(), rendered by AppDialog. */
import { shallowRef } from 'vue'

export interface DialogSpec {
  title: string
  body?: string
  ok: string
  danger?: boolean
  input?: { label: string; type?: string; value?: string; hint?: string }
  done: (value: string | null) => void
}

export const dialog = shallowRef<DialogSpec | null>(null)

const open = (spec: Omit<DialogSpec, 'done'>) => new Promise<string | null>(resolve => {
  dialog.value?.done(null)                 // a second dialog cancels the first
  dialog.value = {
    ...spec,
    done: value => { dialog.value = null; resolve(value) },
  }
})

/** Resolves true only when the action button was pressed. */
export const ask = async (title: string, ok: string, opts: { danger?: boolean; body?: string } = {}) =>
  (await open({ title, ok, ...opts })) !== null

/** Resolves the trimmed text, or null when dismissed or left blank. */
export const askText = async (title: string, ok: string, input: NonNullable<DialogSpec['input']>) =>
  (await open({ title, ok, input }))?.trim() || null
