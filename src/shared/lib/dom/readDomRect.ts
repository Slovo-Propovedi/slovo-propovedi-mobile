export interface DomRectBox {
  height: number
  left: number
  top: number
  width: number
}

const readNumber = (source: unknown, key: string): number => {
  if (typeof source !== 'object' || source === null) return 0
  const value = Reflect.get(source, key)

  return typeof value === 'number' ? value : 0
}

/**
 * Reads the viewport box of a DOM-like node (or a fake node in tests) through
 * `getBoundingClientRect`, tolerating non-DOM nodes without throwing.
 * @param source - Candidate node exposing `getBoundingClientRect`.
 * @returns The viewport rect box, or null when the node cannot be measured.
 */
export const readDomRect = (source: unknown): DomRectBox | null => {
  if (typeof source !== 'object' || source === null) return null
  const getRect = Reflect.get(source, 'getBoundingClientRect')
  if (typeof getRect !== 'function') return null
  const rect = getRect.call(source)

  return {
    height: readNumber(rect, 'height'),
    left: readNumber(rect, 'left'),
    top: readNumber(rect, 'top'),
    width: readNumber(rect, 'width'),
  }
}
