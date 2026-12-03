import { useCallback, useEffect, useState } from 'react'
import { type APITypes, coversApi } from 'shared/api'
import { reportError } from 'shared/model/error-dialog'

interface CoversState {
  covers: APITypes.CoverDto[]
  isError: boolean
  isLoading: boolean
  isRefreshing: boolean
  refresh: () => void
  reload: () => Promise<void>
}

const LOAD_ERROR_MESSAGE = 'Не удалось загрузить обложки'

const fetchCovers = () => coversApi.getCovers().coversControllerFindAll()

/**
 * Covers catalog (`GET /covers`): initial load, pull-to-refresh and a quiet
 * reload after creating a cover. Keyed by cover UUID — a replaced image keeps
 * the same id, so the list identity is stable.
 */
export const useCovers = (): CoversState => {
  const [covers, setCovers] = useState<APITypes.CoverDto[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isError, setIsError] = useState(false)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [reloadToken, setReloadToken] = useState(0)

  useEffect(() => {
    let isActive = true

    const load = async () => {
      setIsLoading(true)
      setIsError(false)
      try {
        const next = await fetchCovers()
        if (isActive) setCovers(next)
      } catch (error) {
        if (isActive) {
          setIsError(true)
          reportError(error, LOAD_ERROR_MESSAGE)
        }
      } finally {
        if (isActive) {
          setIsLoading(false)
          setIsRefreshing(false)
        }
      }
    }

    void load()

    return () => {
      isActive = false
    }
  }, [reloadToken])

  const reload = useCallback(async () => {
    try {
      setCovers(await fetchCovers())
    } catch (error) {
      reportError(error, LOAD_ERROR_MESSAGE)
    }
  }, [])

  const refresh = useCallback(() => {
    setIsRefreshing(true)
    setReloadToken(token => token + 1)
  }, [])

  return { covers, isError, isLoading, isRefreshing, refresh, reload }
}
