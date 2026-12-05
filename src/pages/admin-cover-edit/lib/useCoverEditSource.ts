import { useAction, useAtom, useCtx } from '@reatom/npm-react'
import { useEffect, useState } from 'react'
import {
  cachedCoversAtom,
  coverHandoffAtom,
  forgetCoverHandoff,
  readCachedCover,
  writeCachedCover,
} from 'entities/cover'
import { type APITypes, coversApi } from 'shared/api'
import { getHttpStatus } from 'shared/lib/error-utils'
import { reportError } from 'shared/model/error-dialog'

const LOAD_ERROR_MESSAGE = 'Не удалось загрузить обложку'
const HTTP_NOT_FOUND = 404

/**
 * Cover source with the SWR load order handoff → per-id cache → network.
 * Handoff and warm cache render synchronously; a cold cache read fills the
 * screen before the network. `isFresh` stays false until the GET succeeds, so a
 * preview is visible but never editable or PATCHable on its own.
 * @param id - Cover UUID.
 */
export const useCoverEditSource = (id: string) => {
  const ctx = useCtx()
  const [handoffCovers] = useAtom(coverHandoffAtom)
  const forgetHandoff = useAction(forgetCoverHandoff)
  // Read once at mount: subscribing to the cache atom would re-run the load
  // effect every time the write-back warms it.
  const [initialCover] = useState(() => handoffCovers[id] ?? ctx.get(cachedCoversAtom)[id])
  const [cover, setCover] = useState<APITypes.CoverDto | null>(initialCover ?? null)
  const [isFresh, setIsFresh] = useState(false)
  const [isLoading, setIsLoading] = useState(initialCover === undefined)
  const [isNotFound, setIsNotFound] = useState(false)

  useEffect(() => {
    let isActive = true

    const load = async () => {
      if (initialCover === undefined) {
        const cached = await readCachedCover(ctx, id)
        if (!isActive) return
        if (cached) {
          setCover(cached)
          setIsLoading(false)
        }
      }

      try {
        const next = await coversApi.getCovers().coversControllerFindOne(id)
        if (!isActive) return
        setCover(next)
        setIsFresh(true)
        void writeCachedCover(ctx, next)
      } catch (error) {
        if (!isActive) return
        if (getHttpStatus(error) === HTTP_NOT_FOUND) {
          setIsNotFound(true)
          setCover(null)
          void forgetHandoff(id)
        } else reportError(error, LOAD_ERROR_MESSAGE)
      } finally {
        if (isActive) setIsLoading(false)
      }
    }

    void load()

    return () => {
      isActive = false
    }
  }, [ctx, forgetHandoff, id, initialCover])

  return { cover, isFresh, isLoading, isNotFound, setCover }
}
