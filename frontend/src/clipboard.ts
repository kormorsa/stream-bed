import { t } from './i18n'
import { toast } from './toast'

/**
 * `navigator.clipboard` only exists on https and localhost. A self-hosted box is
 * very often opened over plain http on a LAN address, where every copy button
 * used to fail without a word — so there is a fallback, and an honest message.
 */
export async function copyText(text: string) {
  try {
    if (navigator.clipboard) await navigator.clipboard.writeText(text)
    else if (!legacyCopy(text)) throw new Error('copy refused')
    toast(t('c.copied'))
  } catch { toast(t('c.copyFailed'), false) }
}

function legacyCopy(text: string): boolean {
  const el = document.createElement('textarea')
  el.value = text
  el.style.cssText = 'position:fixed;opacity:0'
  document.body.append(el)
  el.select()
  try { return document.execCommand('copy') } finally { el.remove() }
}
