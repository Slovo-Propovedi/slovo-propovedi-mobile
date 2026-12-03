import { useEffect, useState } from 'react'
import { type APITypes, fetchCoversPage } from 'shared/api'
import { useDebounce } from 'shared/lib/hooks/useDebounce'

export interface CoverSearchState {
  covers: APITypes.CoverDto[]
  isError: boolean
  isLoading: boolean
  query: string
  setQuery: (query: string) => void
}

const SEARCH_DEBOUNCE_MS = 300

/**
 * Поиск существующих обложек для пикера форм (`GET /covers`): сервер ищет по
 * label и fileName, клиент только дебаунсит ввод.
 */
export const useCoverSearch = (): CoverSearchState => {
  const [query, setQuery] = useState('')
  const [term, setTerm] = useState('')
  const [covers, setCovers] = useState<APITypes.CoverDto[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isError, setIsError] = useState(false)

  const debouncedSetTerm = useDebounce(setTerm, SEARCH_DEBOUNCE_MS, [])

  useEffect(() => {
    debouncedSetTerm(query)
  }, [query, debouncedSetTerm])

  useEffect(() => {
    let isActive = true

    const load = async () => {
      setIsLoading(true)
      setIsError(false)
      try {
        const page = await fetchCoversPage(term, 0)
        if (isActive) setCovers(page.items)
      } catch {
        if (isActive) setIsError(true)
      } finally {
        if (isActive) setIsLoading(false)
      }
    }

    void load()

    return () => {
      isActive = false
    }
  }, [term])

  return { covers, isError, isLoading, query, setQuery }
}
