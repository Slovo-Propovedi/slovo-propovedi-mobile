import { useEffect, useState } from 'react'
import { Platform } from 'react-native'
import { type ArrowHintGroup, resolveArrowHintGroup } from '../../lib/arrow-group/arrowHint'

export interface ArrowHintRect {
  height: number
  left: number
  top: number
  width: number
}

export interface ArrowHintTarget {
  group: ArrowHintGroup
  rect: ArrowHintRect
}

const readNumber = (source: unknown, key: string): number => {
  if (typeof source !== 'object' || source === null) return 0
  const value = Reflect.get(source, key)

  return typeof value === 'number' ? value : 0
}

const readArrowHintTarget = (): ArrowHintTarget | null => {
  if (typeof document === 'undefined') return null
  const active = Reflect.get(document, 'activeElement')
  const group = resolveArrowHintGroup(active)
  if (group === null || typeof active !== 'object' || active === null) return null
  const getRect = Reflect.get(active, 'getBoundingClientRect')
  if (typeof getRect !== 'function') return null
  const rect = getRect.call(active)

  return {
    group,
    rect: {
      height: readNumber(rect, 'height'),
      left: readNumber(rect, 'left'),
      top: readNumber(rect, 'top'),
      width: readNumber(rect, 'width'),
    },
  }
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
 * rect. Subscribes to document focus events (so the chip follows focus across
 * members), pointerdown (immediate hide), scroll and resize (rect follows the
 * element). Off web it stays null.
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
