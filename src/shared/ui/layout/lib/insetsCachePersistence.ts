import AsyncStorage from '@react-native-async-storage/async-storage'
import z from 'zod'

/** AsyncStorage key of the per-orientation insets cache (see docs/contracts/storage.md). */
export const INSETS_CACHE_KEY = 'insets_cache_v1'

const edgeInsetsSchema = z.object({
  bottom: z.number(),
  left: z.number(),
  right: z.number(),
  top: z.number(),
})

export type EdgeInsets = z.infer<typeof edgeInsetsSchema>

const insetsCacheSchema = z.object({
  landscape: edgeInsetsSchema.nullable().default(null),
  portrait: edgeInsetsSchema.nullable().default(null),
})

export type InsetsCache = z.infer<typeof insetsCacheSchema>

/** Stored cache, or `null` when nothing usable was written yet. */
export const readInsetsCache = async (): Promise<InsetsCache | null> => {
  try {
    const raw = await AsyncStorage.getItem(INSETS_CACHE_KEY)
    if (!raw) return null

    const parsed = insetsCacheSchema.safeParse(JSON.parse(raw) as unknown)

    return parsed.success ? parsed.data : null
  } catch (error) {
    console.warn('[insets-cache] hydrate failed:', error)

    return null
  }
}

/**
 * Best-effort write: a lost write costs one shift, never a crash.
 * @param cache - Current cache snapshot to persist.
 */
export const writeInsetsCache = async (cache: InsetsCache): Promise<void> => {
  try {
    await AsyncStorage.setItem(INSETS_CACHE_KEY, JSON.stringify(cache))
  } catch (error) {
    console.warn('[insets-cache] persist failed:', error)
  }
}
