import { useAction, useCtx } from '@reatom/npm-react'
import { useCallback } from 'react'
import { currentAudioAtom, openPlayerSheetAction, usePlayNewSermon } from 'entities/player'
import { mapSermonEntityToSermonData, type SermonData } from 'entities/sermon'
import { sermonsApi } from 'shared/api'
import { showToast } from 'shared/model'
import { reportError } from 'shared/model/error-dialog'

const OPEN_FAILED_MESSAGE = 'Не удалось открыть проповедь'

type PlaySermonProps = Parameters<ReturnType<typeof usePlayNewSermon>>[0]

/**
 * Fetch-and-play primitives of the shared-link chain: one sermon load from the
 * API with a user-facing failure toast, and one playback start guarded by the
 * actual `currentAudioAtom` switch (the offline guard fails silently).
 * @param root0 - Chain props.
 * @param root0.clearSermonParam - Drops the link param in every terminal branch.
 * @param root0.restoreBack - Returns to the previous screen after a fresh-mount link.
 */
export const useLinkedSermonActions = ({
  clearSermonParam,
  restoreBack,
}: {
  clearSermonParam: () => void
  restoreBack: () => void
}) => {
  const ctx = useCtx()
  const playNewSermon = usePlayNewSermon()
  const showToastAction = useAction(showToast)

  const fetchSermon = useCallback(
    async (id: string): Promise<null | SermonData> => {
      try {
        const entity = await sermonsApi.getSermons().sermonControllerFindOne(id)
        const sermon = mapSermonEntityToSermonData(entity)
        if (sermon.audioUrl) return sermon
        showToastAction(OPEN_FAILED_MESSAGE)
      } catch {
        showToastAction(OPEN_FAILED_MESSAGE)
      }
      return null
    },
    [showToastAction],
  )

  const playSermon = useCallback(
    async (props: PlaySermonProps) => {
      try {
        await playNewSermon(props)
        // The offline guard returns silently: verify playback actually switched.
        if (ctx.get(currentAudioAtom)?.id !== props.sermon.id) {
          showToastAction(OPEN_FAILED_MESSAGE)
          return
        }
        await openPlayerSheetAction(ctx)
        restoreBack()
      } catch (error) {
        reportError(error, OPEN_FAILED_MESSAGE)
      } finally {
        clearSermonParam()
      }
    },
    [clearSermonParam, ctx, playNewSermon, restoreBack, showToastAction],
  )

  return { fetchSermon, playSermon }
}
