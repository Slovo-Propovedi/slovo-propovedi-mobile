import { useEffect, useState } from 'react'
import { Platform } from 'react-native'
import { type ArrowHintGroup, resolveArrowHintOwner } from '../../lib/arrow-group/arrowHint'
import { type DomRectBox, readDomRect } from '../../lib/dom/readDomRect'

export interface ArrowHintTarget {
  group: ArrowHintGroup
  rect: DomRectBox
}

const readArrowHintTarget = (): ArrowHintTarget | null => {
  if (typeof document === 'undefined') return null
  const active = Reflect.get(document, 'activeElement')
  const owner = resolveArrowHintOwner(active)
  if (owner === null) return null
  // Both chips anchor to their group container, not to the focused button: the
  // container rect stays put while arrows rove between its buttons.
  const rect = readDomRect(owner.container)
  if (rect === null) return null

  return { group: owner.group, rect }
}

const isSameTarget = (left: ArrowHintTarget | null, right: ArrowHintTarget | null): boolean => {
  if (left === right) return true
  if (left === null || right === null) return false

  return (
    left.group === right.group &&
    left.rect.height === right.rect.height &&
    left.rect.left === right.rect.left &&
    left.rect.top === right.rect.top &&
    left.rect.width === right.rect.width
  )
}

/**
 * Tracks the focused member of an arrow-driven group on web and its viewport
 * anchor rect. Subscribes to document focus events (so the chip follows focus
 * across members), pointerdown (immediate hide), scroll and resize (rect
 * follows the anchor). Off web it stays null.
 * @returns The owning group and rect, or null outside a group member.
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

    update()
    document.addEventListener('focusin', update)
    document.addEventListener('focusout', update)
    document.addEventListener('pointerdown', hide, true)
    if (typeof window !== 'undefined') {
      window.addEventListener('scroll', update, true)
      window.addEventListener('resize', update)
    }

    return () => {
      document.removeEventListener('focusin', update)
      document.removeEventListener('focusout', update)
      document.removeEventListener('pointerdown', hide, true)
      if (typeof window !== 'undefined') {
        window.removeEventListener('scroll', update, true)
        window.removeEventListener('resize', update)
      }
    }
  }, [])

  return target
}
