import { useAction, useCtx } from '@reatom/npm-react'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { useCallback, useEffect, useRef } from 'react'
import { validate as uuidValidate } from 'uuid'
import { currentAudioAtom, openPlayerSheetAction } from 'entities/player'
import { showToast } from 'shared/model'
import { useReplaceFlow } from './useReplaceFlow'

const INVALID_LINK_MESSAGE = 'Ссылка на проповедь недействительна'

const normalizeSermonParam = (param: string | string[] | undefined): null | string =>
  (Array.isArray(param) ? param[0] : param) ?? null

/**
 * Opens the `?sermon=<uuid>` deep link in the fullscreen player without
 * playlist context. Fetches the sermon, plays it (confirming a replace and
 * offering the playlist choice when another sermon is playing), then expands
 * the player — the link owner's intent is honored globally, so the chain
 * continues even if the screen loses focus. A fresh mount via the link goes
 * back after expanding, restoring the user's previous screen; an in-place
 * param update does not. The param is cleared in every terminal branch so a
 * reload does not replay the link.
 * @returns `dialog` — replace-confirmation to render, or `null`;
 * `picker` — playlist choice after the confirmation, or `null`.
 */
export const useSermonLink = () => {
  const ctx = useCtx()
  const router = useRouter()
  const params = useLocalSearchParams<{ sermon?: string | string[] }>()
  const showToastAction = useAction(showToast)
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

  const { dialog, openDirectly, picker, requestReplace } = useReplaceFlow({
    clearSermonParam,
    restoreBack,
  })

  const openAlreadyCurrent = useCallback(async () => {
    await openPlayerSheetAction(ctx)
    clearSermonParam()
    restoreBack()
  }, [clearSermonParam, ctx, restoreBack])

  useEffect(() => {
    // A cleared param ends the current link lifecycle, so re-opening the same
    // link later is processed again instead of being swallowed by the dedupe.
    if (!sermonId) {
      processedKeyRef.current = null
      return
    }
    if (processedKeyRef.current === sermonId) return

    processedKeyRef.current = sermonId

    if (!uuidValidate(sermonId)) {
      showToastAction(INVALID_LINK_MESSAGE)
      clearSermonParam()
      return
    }

    const currentAudio = ctx.get(currentAudioAtom)
    if (currentAudio === null) {
      void openDirectly(sermonId)
      return
    }
    if (currentAudio.id === sermonId) {
      void openAlreadyCurrent()
      return
    }

    void requestReplace(sermonId, currentAudio)
  }, [
    clearSermonParam,
    ctx,
    openAlreadyCurrent,
    openDirectly,
    requestReplace,
    sermonId,
    showToastAction,
  ])

  return { dialog, picker }
}
