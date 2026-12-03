import { useCallback, useEffect, useMemo, useState } from 'react'
import { type APITypes, filesApi } from 'shared/api'
import { reportError } from 'shared/model/error-dialog'

interface AdminFilesState {
  files: APITypes.FileMetadataDto[]
  filteredFiles: APITypes.FileMetadataDto[]
  isError: boolean
  isLoading: boolean
  query: string
  setQuery: (query: string) => void
}

const LOAD_ERROR_MESSAGE = 'Не удалось загрузить файлы'

/**
 * File library (`GET /files`) with a client-side name filter. The tools page is
 * a utility screen: it reuses the flat list the media catalog used to show, but
 * adds a search field instead of a gallery.
 */
export const useAdminFiles = (): AdminFilesState => {
  const [files, setFiles] = useState<APITypes.FileMetadataDto[]>([])
  const [query, setQuery] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [isError, setIsError] = useState(false)

  useEffect(() => {
    let isActive = true

    const load = async () => {
      setIsLoading(true)
      try {
        const response = await filesApi.getFiles().getFiles()
        if (isActive) setFiles(response.files)
      } catch (error) {
        if (isActive) {
          setIsError(true)
          reportError(error, LOAD_ERROR_MESSAGE)
        }
      } finally {
        if (isActive) setIsLoading(false)
      }
    }

    void load()

    return () => {
      isActive = false
    }
  }, [])

  const filteredFiles = useMemo(() => {
    const normalized = query.trim().toLowerCase()
    if (!normalized) return files

    return files.filter(file => file.fileName.toLowerCase().includes(normalized))
  }, [files, query])

  const updateQuery = useCallback((next: string) => setQuery(next), [])

  return { files, filteredFiles, isError, isLoading, query, setQuery: updateQuery }
}
