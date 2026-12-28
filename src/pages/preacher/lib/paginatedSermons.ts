import { type SermonData } from 'entities/sermon'
import { reportError } from 'shared/model/error-dialog'
import { type SermonsCache } from './sermonsCache'

export const SERMONS_LOAD_ERROR_MESSAGE = 'Не удалось загрузить проповеди проповедника'

export type LoadSermonPage = (cursor?: string) => Promise<{
  nextCursor: null | string
  sermons: SermonData[]
}>

interface SermonsInitialState {
  hasMore: boolean
  isLoading: boolean
  items: SermonData[]
}

export const initialSermonsState = (
  sourceKey: string,
  cache?: SermonsCache,
): SermonsInitialState => {
  const cached = sourceKey ? cache?.peek(sourceKey) : undefined

  return {
    hasMore: cached !== undefined && cached.nextCursor !== null,
    isLoading: Boolean(sourceKey) && cached === undefined,
    items: cached?.sermons ?? [],
  }
}

interface LoadMoreContext {
  cacheRef: { current: SermonsCache | undefined }
  cursorRef: { current: null | string }
  generationRef: { current: number }
  isLoadingMoreRef: { current: boolean }
  itemsRef: { current: SermonData[] }
  loadPageRef: { current: LoadSermonPage }
  refreshEpochRef: { current: number }
  setHasMore: (hasMore: boolean) => void
  setIsLoadingMore: (isLoadingMore: boolean) => void
  setItems: (items: SermonData[]) => void
  setLoadMoreFailed: (failed: boolean) => void
  sourceKeyRef: { current: string }
}

/**
 * Loads the page after the current cursor, appends it and extends the cache.
 * A generation or refresh-epoch change drops the late page as stale.
 * @param context - Pagination refs and state setters of the hook instance.
 */
export const loadMoreSermons = async (context: LoadMoreContext): Promise<void> => {
  const { cursorRef, generationRef, isLoadingMoreRef, loadPageRef, refreshEpochRef } = context
  const cursor = cursorRef.current
  if (!context.sourceKeyRef.current || cursor === null || isLoadingMoreRef.current) return

  const generation = generationRef.current
  const refreshEpoch = refreshEpochRef.current
  isLoadingMoreRef.current = true
  context.setIsLoadingMore(true)
  context.setLoadMoreFailed(false)

  const isCurrent = () =>
    generationRef.current === generation && refreshEpochRef.current === refreshEpoch

  try {
    const page = await loadPageRef.current(cursor)
    if (!isCurrent()) return

    cursorRef.current = page.nextCursor
    const nextItems = [...context.itemsRef.current, ...page.sermons]
    context.itemsRef.current = nextItems
    context.setItems(nextItems)
    context.setHasMore(page.nextCursor !== null)
    context.cacheRef.current?.write(context.sourceKeyRef.current, {
      nextCursor: page.nextCursor,
      sermons: nextItems,
    })
  } catch (error) {
    if (!isCurrent()) return
    context.setLoadMoreFailed(true)
    reportError(error, SERMONS_LOAD_ERROR_MESSAGE)
  } finally {
    isLoadingMoreRef.current = false
    if (generationRef.current === generation) context.setIsLoadingMore(false)
  }
}
