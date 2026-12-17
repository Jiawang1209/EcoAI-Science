import { t } from './i18n/index.js'

export interface ArchiveAttachment {
  path: string
  file: File
}

export function checkedArchivePaths(paths: readonly string[], reserved: readonly string[] = []): string[] {
  if (paths.length > 100) throw new Error(t('复现包最多包含 100 个所选输入'))
  const occupied = new Set(reserved.map(path => path.toLowerCase()))
  return paths.map(original => {
    const path = original.normalize('NFC')
    const key = path.toLowerCase()
    const collision = [...occupied].some(other => other === key || other.startsWith(key + '/') || key.startsWith(other + '/'))
    if (path.length > 512 || collision || path.split('/').some(segment =>
      !segment || segment.length > 240 || /^[.]|[. ]$/.test(segment) || /[<>:"\\|?*\u0000-\u001f\u007f]/.test(segment) ||
      /^(?:con|prn|aux|nul|com[1-9¹²³]|lpt[1-9¹²³])(?:\.|$)/i.test(segment))) {
      throw new Error(t('输入文件名重复或无法安全解压'))
    }
    occupied.add(key)
    return path
  })
}

const limit = 64 * 1024 * 1024

export async function createResearchArchive(attachments: readonly ArchiveAttachment[]) {
  let used = attachments.reduce((bytes, item) => bytes + item.file.size, 0)
  const reserve = (bytes: number) => {
    used += bytes
    if (used > limit) throw new Error(t('复现包上限为 64 MiB'))
  }
  reserve(0)
  const { default: JSZip } = await import('jszip')
  const archive = new JSZip()
  const encoder = new TextEncoder()
  const text = (path: string, value: string) => {
    reserve(encoder.encode(value).byteLength)
    archive.file(path, value)
  }
  return {
    text,
    base64(path: string, value: string) {
      reserve(value.length)
      archive.file(path, value, { base64: true })
    },
    async finish(): Promise<Uint8Array<ArrayBuffer>> {
      for (const item of attachments) archive.file(item.path, await item.file.arrayBuffer())
      const checksums: string[] = []
      for (const path of Object.keys(archive.files).sort()) {
        const entry = archive.file(path)
        if (!entry) continue
        const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', await entry.async('arraybuffer')))
        checksums.push(Array.from(hash, byte => byte.toString(16).padStart(2, '0')).join('') + '  ' + path)
      }
      text('SHA256SUMS', checksums.join('\n') + '\n')
      return new Uint8Array(await archive.generateAsync({ type: 'arraybuffer' }))
    },
  }
}
export type ResearchArchive = Awaited<ReturnType<typeof createResearchArchive>>

export function archiveURL(path: string): string {
  return path.split('/').map(encodeURIComponent).join('/')
}

export function escapeArchiveHTML(value: string): string {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
}

export function archiveLink(path: string): string {
  return '<a href="' + archiveURL(path) + '">' + escapeArchiveHTML(path) + '</a>'
}

export function downloadResearchArchive(bytes: Uint8Array<ArrayBuffer>, name: string) {
  const url = URL.createObjectURL(new Blob([bytes], { type: 'application/zip' }))
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}
