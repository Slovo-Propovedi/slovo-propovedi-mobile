import { type APITypes } from 'shared/api'

type MediaFileKind = 'audio' | 'image' | 'text'

const KIND_LABELS: Record<MediaFileKind, string> = {
  audio: 'аудио',
  image: 'изображение',
  text: 'текст',
}

const AUDIO_EXTENSIONS = ['.mp3', '.m4a']
const TEXT_EXTENSIONS = ['.pdf', '.fb2']

// The orphan scan returns only media extensions, so anything that is not audio or
// text is an image. The same allow-list drives the badge and the "deletable"
// split, keeping both honest.
export const getMediaFileKind = (fileName: string): MediaFileKind => {
  const lower = fileName.toLowerCase()
  if (AUDIO_EXTENSIONS.some(extension => lower.endsWith(extension))) return 'audio'
  if (TEXT_EXTENSIONS.some(extension => lower.endsWith(extension))) return 'text'

  return 'image'
}

export const getMediaKindLabel = (kind: MediaFileKind): string => KIND_LABELS[kind]

// Images are never removed by cleanup — covers are managed from the covers page —
// so they do not count towards the deletable total.
export const isDeletableOrphan = (file: APITypes.FileMetadataDto): boolean =>
  getMediaFileKind(file.fileName) !== 'image'

// Binary units; a missing size is a dash, not a lying "0 B".
export const formatFileSize = (size: null | number): string => {
  if (size === null) return '—'
  if (size < 1024) return `${size} Б`
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} КБ`

  return `${(size / (1024 * 1024)).toFixed(1)} МБ`
}
