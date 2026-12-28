import z from 'zod'

/** Схема домена проповедника (PreacherItem). */
export const preacherItemSchema = z.object({
  avatar: z.string().nullable(),
  id: z.string(),
  name: z.string(),
})

/** Тип проповедника (извлекается из схемы). */
export type PreacherItem = z.infer<typeof preacherItemSchema>
