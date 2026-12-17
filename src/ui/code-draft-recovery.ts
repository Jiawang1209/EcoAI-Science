import type { CodeDocument, CodeEditorStore, EditorScope } from './state/code-editor.js'
import { t } from './i18n/index.js'

const DATABASE = 'ecoai-script-recovery'
const BLOCK_SIZE = 1024 * 1024
const MAX_LENGTH = 4 * BLOCK_SIZE
const ONE_WEEK = 7 * 86_400_000
const writer = globalThis.crypto?.randomUUID?.()

export interface RecoveredDraft {
  key: string
  writer: string
  scope: string
  name: string
  language: string
  text: string
  at: number
}

type StoredDraft = RecoveredDraft | (Omit<RecoveredDraft, 'text'> & { chunks: string[] })

let opening: Promise<IDBDatabase> | undefined
let connected: IDBDatabase | undefined

export function supportsDraftRecovery(scope: EditorScope): boolean {
  return Boolean(scope.sessionId && scope.kind === 'native' && !scope.owner.connectionId)
}

function openRecovery(): Promise<IDBDatabase> {
  if (connected) return Promise.resolve(connected)
  if (!opening) {
    opening = new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open(DATABASE, 1)
      request.onupgradeneeded = () => {
        const drafts = request.result.createObjectStore('drafts', { keyPath: 'key' })
        drafts.createIndex('scope', 'scope')
        drafts.createIndex('at', 'at')
      }
      request.onerror = () => reject(request.error)
      request.onsuccess = () => {
        const db = request.result
        connected = db
        const clear = () => { if (connected === db) connected = undefined }
        db.onversionchange = () => { db.close(); clear() }
        db.onclose = clear
        const expired = db.transaction('drafts', 'readwrite').objectStore('drafts')
          .index('at').openCursor(IDBKeyRange.upperBound(Date.now() - ONE_WEEK))
        expired.onsuccess = () => {
          const cursor = expired.result
          if (!cursor) return
          cursor.delete()
          cursor.continue()
        }
        resolve(db)
      }
    }).finally(() => { opening = undefined })
  }
  return opening
}

function transactionDone(tx: IDBTransaction): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve()
    tx.onabort = () => reject(tx.error)
  })
}

function encode(draft: RecoveredDraft): StoredDraft {
  if (draft.text.length <= BLOCK_SIZE) return draft
  const { text, ...metadata } = draft
  const chunks: string[] = []
  for (let start = 0; start < text.length; start += BLOCK_SIZE) chunks.push(text.slice(start, start + BLOCK_SIZE))
  return { ...metadata, chunks }
}

export async function recoverableDrafts(scope: string): Promise<RecoveredDraft[]> {
  const db = await openRecovery()
  const read = db.transaction('drafts').objectStore('drafts').index('scope').getAll(scope)
  return new Promise((resolve, reject) => {
    read.onerror = () => reject(read.error)
    read.onsuccess = () => {
      const cutoff = Date.now() - ONE_WEEK
      resolve((read.result as StoredDraft[])
        .filter(draft => draft.writer !== writer && draft.at > cutoff)
        .sort((a, b) => b.at - a.at)
        .map(draft => {
          if ('text' in draft) return draft
          const { chunks, ...metadata } = draft
          return { ...metadata, text: chunks.join('') }
        }))
    }
  })
}

export async function removeRecoveredDraft(key: string) {
  const db = await openRecovery()
  const tx = db.transaction('drafts', 'readwrite')
  tx.objectStore('drafts').delete(key)
  await transactionDone(tx)
}

function writeDraft(db: IDBDatabase, row: CodeDocument, key: string): Promise<void> {
  const tx = db.transaction('drafts', 'readwrite', { durability: 'strict' })
  const drafts = tx.objectStore('drafts')
  if (row.text === row.savedText) drafts.delete(key)
  else drafts.put(encode({
    key, writer: writer!, scope: row.scope.key, name: row.path ?? row.draftPath ?? '',
    language: row.language, text: row.text, at: Date.now(),
  }))
  return transactionDone(tx)
}

/** Each editor instance owns its writes so another window's copy survives. */
export function watchDraftRecovery(store: Pick<CodeEditorStore, '$documents'>, report: (message: string) => void) {
  if (!writer || typeof indexedDB === 'undefined') return
  let previous = store.$documents.get()
  const pending = new Map<string, { doc: CodeDocument; timer: ReturnType<typeof setTimeout> }>()
  const oversize = new Set<string>()
  const failed = () => report(t("无法写入本机恢复副本，请手动保存脚本"))
  const flush = (id: string) => {
    const entry = pending.get(id)
    if (!entry) return
    clearTimeout(entry.timer)
    pending.delete(id)
    const { doc } = entry
    if (doc.text !== doc.savedText && doc.text.length > MAX_LENGTH) {
      if (!oversize.has(id)) report(t("草稿过大，无法更新本机恢复副本"))
      oversize.add(id)
      return
    }
    oversize.delete(id)
    const persist = (db: IDBDatabase) => writeDraft(db, doc, writer + ':' + id)
    if (connected) {
      try { void persist(connected).catch(failed) } catch { failed() }
    } else void openRecovery().then(persist).catch(failed)
  }
  const stop = store.$documents.listen(docs => {
    for (const doc of Object.values(docs)) {
      if (!supportsDraftRecovery(doc.scope)) continue
      const old = previous[doc.id]
      if (!old) {
        // Bring up the connection before a close or reload needs to enqueue a write.
        void openRecovery().catch(() => {})
        continue
      }
      if (doc === old || (doc.text === old.text && doc.savedText === old.savedText && doc.draftPath === old.draftPath)) continue
      pending.set(doc.id, { doc, timer: pending.get(doc.id)?.timer ?? setTimeout(() => flush(doc.id), 500) })
      if (doc.text === doc.savedText) flush(doc.id)
    }
    previous = docs
  })
  const flushAll = () => { for (const id of pending.keys()) flush(id) }
  const onHidden = () => { if (document.visibilityState === 'hidden') flushAll() }
  window.addEventListener('pagehide', flushAll)
  document.addEventListener('visibilitychange', onHidden)
  return () => {
    stop()
    flushAll()
    window.removeEventListener('pagehide', flushAll)
    document.removeEventListener('visibilitychange', onHidden)
  }
}
