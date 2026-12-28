import z from 'zod'
import { coverDataSchema, playlistDataSchema } from 'entities/playlist/@x/sermon'

/**
 * Схема проповеди (SermonData). Книга — тоже проповедь: bookSchema = sermonSchema.
 * Структурно совпадает с API-типом SermonEntity, поэтому данные с сервера
 * можно использовать без преобразования.
 */
export const sermonSchema = z.object({
  artist: z.string(),
  // API может вернуть null (несмотря на OpenAPI-спеку) — оставляем null как есть
  artwork: z.string().nullable(),
  artworkBlurhash: z.string().nullish(),
  audioUrl: z.string().nullable().optional(),
  book: z.string().nullish(),
  chapter: z.union([z.number(), z.array(z.number())]).nullish(),
  cover: coverDataSchema.nullable().optional(),
  description: z.string().optional(),
  // API `duration` в секундах; null/undefined остаются как есть (легаси-данные без поля валидны)
  durationSeconds: z.number().int().nonnegative().nullable().optional(),
  id: z.string(),
  playlists: z.lazy(() => z.array(playlistDataSchema)).optional(),
  // Опционально: легаси-кэш без поля валиден; avatar остаётся null как есть
  preachers: z
    .array(z.object({ avatar: z.string().nullable(), id: z.string(), name: z.string() }))
    .optional(),
  textFileUrl: z.string().nullable().optional(),
  title: z.string(),
  verse: z
    .union([z.number(), z.array(z.number()), z.array(z.union([z.number(), z.array(z.number())]))])
    .nullish(),
  youtubeUrl: z.string().nullable().optional(),
})

/** Тип проповеди (извлекается из схемы). */
export type SermonData = z.infer<typeof sermonSchema>

/** Схема для книги (BookData). Книга - это тоже проповедь. */
export const bookSchema = sermonSchema

/** Тип книги (извлекается из схемы). */
export type BookData = SermonData

/** Схема для массива книг (BookData[]). */
export const booksArraySchema = z.array(bookSchema)

// Алиасы для обратной совместимости
export const sermonDataSchema = sermonSchema
export const bookDataSchema = bookSchema
