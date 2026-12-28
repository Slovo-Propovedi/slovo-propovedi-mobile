import z from 'zod'
import { preacherItemSchema } from '../../model'

// Stored identities are untrusted legacy input: validate shape and timestamp at
// the read boundary; a corrupt map degrades to empty and refetches.
const cachedPreacherIdentitySchema = preacherItemSchema.extend({
  savedAt: z.number(),
})

export const cachedPreacherIdentitiesSchema = z.record(z.string(), cachedPreacherIdentitySchema)

export type CachedPreacherIdentities = z.infer<typeof cachedPreacherIdentitiesSchema>
