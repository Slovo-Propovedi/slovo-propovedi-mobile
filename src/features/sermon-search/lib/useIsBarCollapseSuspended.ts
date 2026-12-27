import { useCtx } from '@reatom/npm-react'
import { useEffect } from 'react'
import { currentAudioAtom, isPlayerExpandedAtom } from 'entities/player/@x/sheet'
import { barCollapseSuspendedSv } from 'shared/ui/layout'

/**
 * Mirrors whether bar collapse on scroll is suspended (expanded player, or no
 * active track) into the shared layout channel. The mirror is a subscription
 * side effect, not React state: flipping the expanded player must not re-render
 * the screen's content lists on the expand commit.
 */
export const useIsBarCollapseSuspended = (): void => {
  const ctx = useCtx()

  useEffect(() => {
    const sync = () => {
      const suspended = ctx.get(isPlayerExpandedAtom) || ctx.get(currentAudioAtom) === null
      barCollapseSuspendedSv.value = suspended
    }

    sync()
    const unsubscribeExpanded = ctx.subscribe(isPlayerExpandedAtom, sync)
    const unsubscribeAudio = ctx.subscribe(currentAudioAtom, sync)

    return () => {
      unsubscribeExpanded()
      unsubscribeAudio()
    }
  }, [ctx])
}
