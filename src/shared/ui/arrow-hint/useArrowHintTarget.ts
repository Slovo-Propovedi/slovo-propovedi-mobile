import { useEffect, useState } from 'react'
import { Platform } from 'react-native'
import {
  type ArrowHintTarget,
  isSameTarget,
  observeFullscreenPlayer,
  readArrowHintTarget,
} from './readArrowHintTarget'

/**
 * Tracks the focused member of an arrow-driven group on web and its viewport
 * anchor rect. Subscribes to document focus events (so the chip follows focus
 * across members), pointerdown (immediate hide), scroll and resize (rect
 * follows the anchor, coalesced into one measure per animation frame), and the
 * fullscreen player marker (so page chips hide while the player covers them).
 * Off web it stays null.
 * @returns The owning group, chip left edge and rect, or null outside a member.
 */
export const useArrowHintTarget = (): ArrowHintTarget | null => {
  const [target, setTarget] = useState<ArrowHintTarget | null>(null)

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return
    const update = () => {
      const next = readArrowHintTarget()
      setTarget(previous => (isSameTarget(previous, next) ? previous : next))
    }
    const hide = () => setTarget(null)
    let frame: null | number = null
    const scheduleUpdate = () => {
      if (frame !== null) return
      frame = requestAnimationFrame(() => {
        frame = null
        update()
      })
    }

    update()
    const stopObservingPlayer = observeFullscreenPlayer(update)
    document.addEventListener('focusin', update)
    document.addEventListener('focusout', update)
    document.addEventListener('pointerdown', hide, true)
    if (typeof window !== 'undefined') {
      window.addEventListener('scroll', scheduleUpdate, true)
      window.addEventListener('resize', scheduleUpdate)
    }

    return () => {
      stopObservingPlayer()
      if (frame !== null) cancelAnimationFrame(frame)
      document.removeEventListener('focusin', update)
      document.removeEventListener('focusout', update)
      document.removeEventListener('pointerdown', hide, true)
      if (typeof window !== 'undefined') {
        window.removeEventListener('scroll', scheduleUpdate, true)
        window.removeEventListener('resize', scheduleUpdate)
      }
    }
  }, [])

  return target
}
