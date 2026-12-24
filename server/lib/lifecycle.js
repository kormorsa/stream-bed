/**
 * What may happen to a stored file after it has been uploaded.
 *
 * Quarantine is the state every other transition has to respect. It is an
 * administrator's (or moderation's) decision, but the owner also holds delete and
 * restore — and when those simply wrote a status, "restore" doubled as "release
 * my own file", directly or by way of the recycle bin. So a binned file remembers
 * that it was quarantined (`held`), and comes back quarantined.
 */
import { statSync, unlinkSync } from 'node:fs'
import { q } from './db.js'
import { findFile, thumbPath } from './upload.js'
import { dropSharesFor } from './shares.js'
import { dropTagsFor, dropCollectionRefs } from './organize.js'
import { emit } from './webhooks.js'

/** Soft delete. Binning something already in the bin keeps what it remembers. */
export function binVideo(v) {
  if (v.status === 'recycled') return
  q.run("UPDATE videos SET status='recycled', held=? WHERE name=?", v.status === 'banned' ? 1 : 0, v.name)
}

/**
 * Take a file back out of the bin. Returns its new status, or null when it was
 * not in the bin to begin with — which is what stops this from being an unban.
 */
export function restoreVideo(v) {
  if (v.status !== 'recycled') return null
  // Deleted mid-pipeline: the job is still coming, so let it decide the outcome.
  const pending = q.get("SELECT 1 x FROM jobs WHERE name=? AND status IN ('pending','running')", v.name)
  const status = v.held ? 'banned' : pending ? 'processing' : 'ok'
  q.run('UPDATE videos SET status=?, held=0 WHERE name=?', status, v.name)
  return status
}

/**
 * Delete for good; returns the bytes freed. Quarantined content leaves its hash
 * on the blocklist, or deleting and re-uploading it would be a way around the
 * quarantine. An administrator can lift that under Security.
 */
export function purgeVideo(v, by, { announce = true } = {}) {
  let freed = 0
  const f = findFile(v)
  if (f) { try { freed = statSync(f).size } catch {} try { unlinkSync(f) } catch {} }
  try { unlinkSync(thumbPath(v.name)) } catch {}
  if ((v.status === 'banned' || v.held) && v.sha256)
    q.run('INSERT OR IGNORE INTO hash_black(sha256, note) VALUES(?,?)', v.sha256, `quarantined: ${v.orig}`)
  q.run('DELETE FROM videos WHERE name=?', v.name)
  dropSharesFor(v.name); dropTagsFor(v.name); dropCollectionRefs(v.name)
  if (announce)
    emit('video.deleted', { name: v.name, orig: v.orig, size: v.size, username: v.username, by: by.username })
  return freed
}

export const banVideo = v => q.run("UPDATE videos SET status='banned', held=0 WHERE name=?", v.name)

/** Only ever releases a quarantine; it is not a second "restore". */
export function unbanVideo(v) {
  if (v.status === 'banned') q.run("UPDATE videos SET status='ok' WHERE name=?", v.name)
  else if (v.held) q.run('UPDATE videos SET held=0 WHERE name=?', v.name)
}
