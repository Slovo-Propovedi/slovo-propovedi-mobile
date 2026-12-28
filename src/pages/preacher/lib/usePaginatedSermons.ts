import { useCallback, useEffect, useRef, useState } from 'react'
import { type SermonData } from 'entities/sermon'
import { reportError } from 'shared/model/error-dialog'

const LOAD_ERROR_MESSAGE = 'Не удалось загрузить проповеди проповедника'

type LoadSermonPage = (cursor?: string) => Promise<{
  nextCursor: null | string
  sermons: SermonData[]
}>

/**
 * Cursor-paged sermon list shared by the artist-name and preacher-uuid
 * sources. A blank `sourceKey` disables fetching; changing it starts a new
 * generation, so an in-flight page of the previous source is dropped instead
 * of leaking into the new list.
 * @param sourceKey - Identity of the source; blank disables fetching.
 * @param loadPage - Fetches the first page (no cursor) or the page after `cursor`.
 */
export const usePaginatedSermons = (sourceKey: string, loadPage: LoadSermonPage) => {
  const [items, setItems] = useState<SermonData[]>([])
  const [hasMore, setHasMore] = useState(false)
  const [isLoading, setIsLoading] = useState(() => Boolean(sourceKey))
  const [isLoadingMore, setIsLoadingMore] = useState(false)
  const [loadMoreFailed, setLoadMoreFailed] = useState(false)
  const [syncedKey, setSyncedKey] = useState(sourceKey)

  // Adjust derived state during render on a source change: the first page
  // loading state must be visible immediately and stale sermons of the previous
  // source must never render under the new one.
  if (syncedKey !== sourceKey) {
    setSyncedKey(sourceKey)
    setItems([])
    setHasMore(false)
    setIsLoading(Boolean(sourceKey))
    setIsLoadingMore(false)
    setLoadMoreFailed(false)
  }

  const sourceKeyRef = useRef('')
  const loadPageRef = useRef(loadPage)
  const cursorRef = useRef<null | string>(null)
  const isLoadingMoreRef = useRef(false)
  const generationRef = useRef(0)

  useEffect(() => {
    loadPageRef.current = loadPage
    const generation = ++generationRef.current
    sourceKeyRef.current = sourceKey
    cursorRef.current = null
    isLoadingMoreRef.current = false

    const load = async () => {
      setIsLoading(true)
      setLoadMoreFailed(false)

      if (!sourceKey) {
        setItems([])
        setHasMore(false)
        setIsLoading(false)
        return
      }

      try {
        const page = await loadPageRef.current()
        if (generationRef.current !== generation) return

        cursorRef.current = page.nextCursor
        setItems(page.sermons)
        setHasMore(page.nextCursor !== null)
      } catch (error) {
        if (generationRef.current !== generation) return
        reportError(error, LOAD_ERROR_MESSAGE)
        setItems([])
        setHasMore(false)
      } finally {
        if (generationRef.current === generation) setIsLoading(false)
      }
    }

    void load()
  }, [loadPage, sourceKey])

  const loadMore = useCallback(async () => {
    const cursor = cursorRef.current
    if (!sourceKeyRef.current || cursor === null || isLoadingMoreRef.current) return

    const generation = generationRef.current
    isLoadingMoreRef.current = true
    setIsLoadingMore(true)
    setLoadMoreFailed(false)

    try {
      const page = await loadPageRef.current(cursor)
      if (generationRef.current !== generation) return

      cursorRef.current = page.nextCursor
      setItems(current => [...current, ...page.sermons])
      setHasMore(page.nextCursor !== null)
    } catch (error) {
      if (generationRef.current !== generation) return
      setLoadMoreFailed(true)
      reportError(error, LOAD_ERROR_MESSAGE)
    } finally {
      isLoadingMoreRef.current = false
      if (generationRef.current === generation) setIsLoadingMore(false)
    }
  }, [])

  return { hasMore, isLoading, isLoadingMore, items, loadMore, loadMoreFailed }
}
