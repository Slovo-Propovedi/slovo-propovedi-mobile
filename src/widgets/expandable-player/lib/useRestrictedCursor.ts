import { useCallback } from 'react'
import { Platform, type ViewInstance } from 'react-native'

const hasDomStyle = (node: unknown): node is HTMLElement =>
  typeof node === 'object' && node !== null && 'style' in node

/**
 * Web-only `not-allowed` cursor for a control that stays pressable to explain
 * itself. RN types `ViewStyle.cursor` as `'auto' | 'pointer'` only, so the DOM
 * node is set directly — the same approach as the slider's drag-to-scroll hook.
 * @param isRestricted - Whether the control is unavailable for the current context.
 * @returns A callback ref for the control.
 */
export const useRestrictedCursor = (isRestricted: boolean) =>
  useCallback(
    (instance: null | ViewInstance) => {
      if (Platform.OS !== 'web' || !hasDomStyle(instance)) return
      instance.style.cursor = isRestricted ? 'not-allowed' : ''
    },
    [isRestricted],
  )
