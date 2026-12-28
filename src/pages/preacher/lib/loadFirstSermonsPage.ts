import { type CachedPreacherSermonsSnapshot } from 'entities/preacher'
import { type SermonData } from 'entities/sermon'
import { reportError } from 'shared/model/error-dialog'
import { type LoadSermonPage, SERMONS_LOAD_ERROR_MESSAGE } from './paginatedSermons'
import { type SermonsCache } from './sermonsCache'

interface FirstPageContext {
  cache: SermonsCache | undefined
  cursorRef: { current: null | string }
  generation: number
  generationRef: { current: number }
  itemsRef: { current: SermonData[] }
  loadPageRef: { current: LoadSermonPage }
  refreshEpochRef: { current: number }
  setHasMore: (hasMore: boolean) => void
  setIsLoading: (isLoading: boolean) => void
  setItems: (items: SermonData[]) => void
  setLoadMoreFailed: (failed: boolean) => void
  sourceKey: string
}

const readCachedSnapshot = async (
  cache: SermonsCache | undefined,
  sourceKey: string,
): Promise<CachedPreacherSermonsSnapshot | undefined> => {
  const warm = cache?.peek(sourceKey)
  if (warm || !cache) return warm

  try {
    return await cache.read(sourceKey)
  } catch (error) {
    console.error('Cached sermons read failed:', error)
    return undefined
  }
}

/**
 * Loads the first page for a source. A cached snapshot paints immediately and
 * the network refresh replaces it in the background; with no cache the loader
 * is shown until the first page settles. A generation change drops late work.
 * @param context - Pagination refs and state setters of the hook instance.
 */
export const loadFirstSermonsPage = async (context: FirstPageContext): Promise<void> => {
  const { cache, cursorRef, generation, generationRef, itemsRef, loadPageRef, sourceKey } = context
  context.setLoadMoreFailed(false)

  if (!sourceKey) {
    itemsRef.current = []
    context.setItems([])
    context.setHasMore(false)
    context.setIsLoading(false)
    return
  }

  const cached = await readCachedSnapshot(cache, sourceKey)
  if (generationRef.current !== generation) return

  if (cached) {
    cursorRef.current = cached.nextCursor
    itemsRef.current = cached.sermons
    context.setItems(cached.sermons)
    context.setHasMore(cached.nextCursor !== null)
    context.setIsLoading(false)
  } else context.setIsLoading(true)

  try {
    const page = await loadPageRef.current()
    if (generationRef.current !== generation) return

    context.refreshEpochRef.current += 1
    cursorRef.current = page.nextCursor
    itemsRef.current = page.sermons
    context.setItems(page.sermons)
    context.setHasMore(page.nextCursor !== null)
    cache?.write(sourceKey, { nextCursor: page.nextCursor, sermons: page.sermons })
  } catch (error) {
    if (generationRef.current !== generation) return

    reportError(error, SERMONS_LOAD_ERROR_MESSAGE)
    if (cached) return
    itemsRef.current = []
    context.setItems([])
    context.setHasMore(false)
  } finally {
    if (generationRef.current === generation) context.setIsLoading(false)
  }
}
