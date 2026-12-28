import { parseChapter } from 'entities/sermon'
import { type APITypes } from 'shared/api'
import { type SermonFormValues } from './sermonFormInitialValues'
import { resolveVerse } from './sermonFormState'
import { buildPreacherIdsField } from './sermonPreacherBinding'

// Общие поля тела запроса: очищенные nullable-поля уходят как null (бэкенд
// очищает колонку; undefined читался бы как «без изменений»); playlistsIds
// всегда массив (пустой очищает связь). duration уходит только когда известна,
// чтобы не затирать существующее значение на edit при неизменённом/непрочитанном аудио.
const buildCommonFields = (values: SermonFormValues) => ({
  artist: values.artist.trim(),
  artwork: values.artwork.trim(),
  audioUrl: values.audioUrl.trim() || null,
  book: values.book.trim() || null,
  chapter: parseChapter(values.chapterStart, values.chapterEnd) ?? null,
  coverId: values.coverId,
  description: values.description.trim() || null,
  duration: values.durationSeconds ?? undefined,
  playlistsIds: values.selectedPlaylistIds,
  ...buildPreacherIdsField(values),
  textFileUrl: values.textFileUrl.trim() || null,
  title: values.title.trim(),
  verse: resolveVerse(values) ?? null,
  youtubeUrl: values.youtubeUrl.trim() || null,
})

export const buildCreateSermonDto = (values: SermonFormValues): APITypes.CreateSermonDto =>
  buildCommonFields(values)

export const buildUpdateSermonDto = (values: SermonFormValues): APITypes.UpdateSermonDto =>
  buildCommonFields(values)
