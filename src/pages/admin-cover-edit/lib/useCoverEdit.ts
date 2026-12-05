import { useCallback, useState } from 'react'
import { type APITypes, coversApi } from 'shared/api'
import { reportError } from 'shared/model/error-dialog'
import {
  buildCoverUpdateBody,
  type CoverDrafts,
  type CoverField,
  draftsFromCover,
  isCoverDirty,
} from './coverDraft'
import { useCoverEditSource } from './useCoverEditSource'

interface CoverEditState {
  applyChangedImage: (next: APITypes.CoverDto) => void
  applyRecalculatedField: (field: CoverField, next: APITypes.CoverDto) => void
  cover: APITypes.CoverDto | null
  drafts: CoverDrafts
  isDirty: boolean
  isFresh: boolean
  isNotFound: boolean
  isSaving: boolean
  label: string
  pendingBlurhash: null | string
  save: () => Promise<boolean>
  setColor: (field: keyof CoverDrafts, color: null | string) => void
  setLabel: (label: string) => void
}

const SAVE_ERROR_MESSAGE = 'Не удалось сохранить обложку'
const EMPTY_DRAFTS: CoverDrafts = { bottomColor: null, primaryColor: null }

/**
 * Cover edit state: the SWR source (handoff → cache → network), editable drafts,
 * the session-only pending blurhash and save. Drafts follow every source cover
 * change, so a fresh response or a saved/image-changed response re-baselines
 * them. Save is locked until the source is fresh and never PATCHes preview data.
 * @param id - Cover UUID.
 */
export const useCoverEdit = (id: string): CoverEditState => {
  const source = useCoverEditSource(id)
  const [drafts, setDrafts] = useState<CoverDrafts>(
    source.cover ? draftsFromCover(source.cover) : EMPTY_DRAFTS,
  )
  const [label, setLabel] = useState(source.cover?.label ?? '')
  const [pendingBlurhash, setPendingBlurhash] = useState<null | string>(null)
  const [syncedCover, setSyncedCover] = useState(source.cover)
  const [isSaving, setIsSaving] = useState(false)

  // Adjust derived drafts during render when the source cover is replaced
  // (preview → fresh, save response, image change), before children render.
  if (source.cover !== syncedCover) {
    setSyncedCover(source.cover)
    setDrafts(source.cover ? draftsFromCover(source.cover) : EMPTY_DRAFTS)
    setLabel(source.cover?.label ?? '')
    setPendingBlurhash(null)
  }

  const setColor = useCallback((field: keyof CoverDrafts, color: null | string) => {
    setDrafts(current => ({ ...current, [field]: color }))
  }, [])

  const applyRecalculatedField = useCallback((field: CoverField, next: APITypes.CoverDto) => {
    if (field === 'blurhash') return setPendingBlurhash(next.blurhash)

    setDrafts(current =>
      field === 'primaryColor'
        ? { ...current, primaryColor: next.primaryColor }
        : { ...current, bottomColor: next.bottomColor },
    )
  }, [])

  const isDirty = isCoverDirty({ cover: source.cover, drafts, label, pendingBlurhash })

  const save = useCallback(async () => {
    if (!source.cover || !isDirty || !source.isFresh) return false

    setIsSaving(true)
    try {
      const body = buildCoverUpdateBody({ cover: source.cover, drafts, label, pendingBlurhash })
      const next = await coversApi.getCovers().coversControllerUpdate(source.cover.id, body)
      source.setCover(next)

      return true
    } catch (error) {
      reportError(error, SAVE_ERROR_MESSAGE)

      return false
    } finally {
      setIsSaving(false)
    }
  }, [drafts, isDirty, label, pendingBlurhash, source])

  return {
    applyChangedImage: source.setCover,
    applyRecalculatedField,
    cover: source.cover,
    drafts,
    isDirty,
    isFresh: source.isFresh,
    isNotFound: source.isNotFound,
    isSaving,
    label,
    pendingBlurhash,
    save,
    setColor,
    setLabel,
  }
}
