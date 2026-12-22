export interface DragKeyEvent {
  key: string
  preventDefault?: () => void
  stopPropagation?: () => void
}

/**
 * Parses the minimal keyboard-event surface shared by DOM keydown and the
 * list container's fake events.
 * @param event - Candidate key event.
 * @returns True when it carries a key string and cancel hooks.
 */
export const isDragKeyEvent = (event: unknown): event is DragKeyEvent => {
  if (typeof event !== 'object' || event === null) return false
  if (!('key' in event) || typeof event.key !== 'string') return false
  if (!('preventDefault' in event) || typeof event.preventDefault !== 'function') return false

  return 'stopPropagation' in event && typeof event.stopPropagation === 'function'
}

/**
 * Prevents default handling and stops the key from reaching lower listeners.
 * @param event - Key event to consume.
 */
export const consumeDragKey = (event: DragKeyEvent) => {
  event.preventDefault?.()
  event.stopPropagation?.()
}
