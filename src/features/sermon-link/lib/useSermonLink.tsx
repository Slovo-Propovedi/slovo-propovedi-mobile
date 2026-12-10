import { useAction, useCtx } from '@reatom/npm-react'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { useCallback, useEffect, useRef, useState } from 'react'
import { validate as uuidValidate } from 'uuid'
import { currentAudioAtom, openPlayerSheetAction, usePlayNewSermon } from 'entities/player'
import { mapSermonEntityToSermonData } from 'entities/sermon'
import { sermonsApi } from 'shared/api'
import { showToast } from 'shared/model'
import { ReplacePlaybackDialog } from '../ui/ReplacePlaybackDialog'

const INVALID_LINK_MESSAGE = 'Ссылка на проповедь недействительна'
const OPEN_FAILED_MESSAGE = 'Не удалось открыть проповедь'

const normalizeSermonParam = (param: string | string[] | undefined): null | string =>
  (Array.isArray(param) ? param[0] : param) ?? null

/**
 * Opens the `?sermon=<uuid>` deep link in the fullscreen player without
 * playlist context. Fetches the sermon, plays it (or confirms replacing the
 * current one), then expands the player — the link owner's intent is honored
 * globally, so the chain continues even if the screen loses focus. A fresh
 * mount via the link goes back after expanding, restoring the user's previous
 * screen; an in-place param update does not. The param is cleared in every
 * terminal branch so a reload does not replay the link.
 * @returns `dialog` — replace-confirmation to render, or `null`.
 */
export const useSermonLink = () => {
  const ctx = useCtx()
  const router = useRouter()
  const params = useLocalSearchParams<{ sermon?: string | string[] }>()
  const playNewSermon = usePlayNewSermon()
  const showToastAction = useAction(showToast)
  const [pendingSermonId, setPendingSermonId] = useState<null | string>(null)
  const processedKeyRef = useRef<null | string>(null)
  // A param present on the very first render means the link created this
  // /listen entry, so going back after expanding restores the previous screen.
  const isFreshMountRef = useRef(params.sermon !== undefined)
  const sermonId = normalizeSermonParam(params.sermon)

  const clearSermonParam = useCallback(() => {
    router.setParams({ sermon: undefined })
  }, [router])

  const restoreBack = useCallback(() => {
    if (isFreshMountRef.current && router.canGoBack()) router.back()
  }, [router])

  const proceed = useCallback(
    async (id: string) => {
      try {
        const entity = await sermonsApi.getSermons().sermonControllerFindOne(id)
        const sermon = mapSermonEntityToSermonData(entity)
        if (!sermon.audioUrl) {
          showToastAction(OPEN_FAILED_MESSAGE)
          return
        }

        await playNewSermon({ sermon })
        // The offline guard returns silently: verify playback actually switched.
        if (ctx.get(currentAudioAtom)?.id !== id) {
          showToastAction(OPEN_FAILED_MESSAGE)
          return
        }

        await openPlayerSheetAction(ctx)
        restoreBack()
      } catch {
        showToastAction(OPEN_FAILED_MESSAGE)
      } finally {
        clearSermonParam()
      }
    },
    [clearSermonParam, ctx, playNewSermon, restoreBack, showToastAction],
  )

  const openAlreadyCurrent = useCallback(async () => {
    await openPlayerSheetAction(ctx)
    clearSermonParam()
    restoreBack()
  }, [clearSermonParam, ctx, restoreBack])

  useEffect(() => {
    if (!sermonId || processedKeyRef.current === sermonId) return

    processedKeyRef.current = sermonId

    if (!uuidValidate(sermonId)) {
      showToastAction(INVALID_LINK_MESSAGE)
      clearSermonParam()
      return
    }

    const currentAudio = ctx.get(currentAudioAtom)
    if (currentAudio === null) {
      void proceed(sermonId)
      return
    }
    if (currentAudio.id === sermonId) {
      void openAlreadyCurrent()
      return
    }

    // The param arrives from an external system (route), so the confirmation
    // state cannot be derived from render input.
    // eslint-disable-next-line react-hooks/set-state-in-effect, react-hooks-extra/no-direct-set-state-in-use-effect -- route param owns the dialog
    setPendingSermonId(sermonId)
  }, [clearSermonParam, ctx, openAlreadyCurrent, proceed, sermonId, showToastAction])

  const cancelReplace = useCallback(() => {
    setPendingSermonId(null)
    clearSermonParam()
  }, [clearSermonParam])

  const dialog = pendingSermonId ? (
    <ReplacePlaybackDialog
      visible
      onCancel={cancelReplace}
      onConfirm={() => {
        setPendingSermonId(null)
        void proceed(pendingSermonId)
      }}
    />
  ) : null

  return { dialog }
}
