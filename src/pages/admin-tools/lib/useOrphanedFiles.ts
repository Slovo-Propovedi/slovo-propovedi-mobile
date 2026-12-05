import { useAction } from '@reatom/npm-react'
import { useCallback, useState } from 'react'
import { type APITypes, filesApi } from 'shared/api'
import { getErrorMessage, getHttpStatus } from 'shared/lib/error-utils'
import { showToast } from 'shared/model'
import { reportError } from 'shared/model/error-dialog'
import { isDeletableOrphan } from './fileKind'

export interface CleanupResult {
  deleted: number
  failed: APITypes.CleanupOrphansResponseFailedItem[]
}

interface OrphanedFilesState {
  cleanup: () => Promise<void>
  cleanupResult: CleanupResult | null
  hasScanned: boolean
  isCleaning: boolean
  isError: boolean
  isRemoving: boolean
  isScanning: boolean
  orphanCount: number
  orphaned: APITypes.FileMetadataDto[]
  remove: (file: APITypes.FileMetadataDto) => Promise<void>
  scan: () => Promise<void>
}

const SCAN_ERROR_MESSAGE = 'Не удалось получить список осиротевших файлов'
const CLEANUP_ERROR_MESSAGE = 'Не удалось выполнить очистку'
const DELETE_SUCCESS_MESSAGE = 'Файл удалён'
const DELETE_IN_USE_MESSAGE = 'Файл используется в проповедях'
const HTTP_CONFLICT = 409

/**
 * Orphaned files (`GET /files/orphans`): scan, best-effort cleanup
 * (`POST /files/orphans/cleanup`) and per-file audio/text deletion. Scanning is
 * explicit because it walks the whole bucket. Cleanup only touches audio/text;
 * images are managed from the covers section.
 */
export const useOrphanedFiles = (): OrphanedFilesState => {
  const showToastAction = useAction(showToast)
  const [orphaned, setOrphaned] = useState<APITypes.FileMetadataDto[]>([])
  const [isScanning, setIsScanning] = useState(false)
  const [isCleaning, setIsCleaning] = useState(false)
  const [isRemoving, setIsRemoving] = useState(false)
  const [isError, setIsError] = useState(false)
  const [hasScanned, setHasScanned] = useState(false)
  const [cleanupResult, setCleanupResult] = useState<CleanupResult | null>(null)

  const scan = useCallback(async () => {
    setIsScanning(true)
    setIsError(false)
    setCleanupResult(null)
    try {
      const response = await filesApi.getFiles().appControllerGetOrphanedFiles()
      setOrphaned(response.orphaned)
      setHasScanned(true)
    } catch (error) {
      setIsError(true)
      reportError(error, SCAN_ERROR_MESSAGE)
    } finally {
      setIsScanning(false)
    }
  }, [])

  const cleanup = useCallback(async () => {
    setIsCleaning(true)
    try {
      const response = await filesApi.getFiles().appControllerCleanupOrphanedFiles()
      setCleanupResult({ deleted: response.deleted.length, failed: response.failed })
      showToastAction(`Удалено файлов: ${response.deleted.length}`)
      const refreshed = await filesApi.getFiles().appControllerGetOrphanedFiles()
      setOrphaned(refreshed.orphaned)
    } catch (error) {
      showToastAction(getErrorMessage(error) || CLEANUP_ERROR_MESSAGE)
    } finally {
      setIsCleaning(false)
    }
  }, [showToastAction])

  const remove = useCallback(
    async (file: APITypes.FileMetadataDto) => {
      if (isRemoving) return

      setIsRemoving(true)
      try {
        await filesApi.getFiles().appControllerRemoveFile(file.fileName)
        showToastAction(DELETE_SUCCESS_MESSAGE)
        setOrphaned(current => current.filter(orphan => orphan.fileName !== file.fileName))
      } catch (error) {
        showToastAction(
          getHttpStatus(error) === HTTP_CONFLICT ? DELETE_IN_USE_MESSAGE : getErrorMessage(error),
        )
      } finally {
        setIsRemoving(false)
      }
    },
    [isRemoving, showToastAction],
  )

  return {
    cleanup,
    cleanupResult,
    hasScanned,
    isCleaning,
    isError,
    isRemoving,
    isScanning,
    orphanCount: orphaned.filter(isDeletableOrphan).length,
    orphaned,
    remove,
    scan,
  }
}
