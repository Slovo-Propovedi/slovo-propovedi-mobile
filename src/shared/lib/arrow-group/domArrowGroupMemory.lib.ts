const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null

/** Per-group roving memory: the member index Tab re-enters on the container. */
export interface DomArrowGroupState {
  /** Whether the container is the group's single tab stop (false = roving members). */
  containerTabStop: boolean
  rememberedIndex: number
}

/** DOM marker on the remembered member, read by the page cycle's backward wrap. */
export const DOM_ARROW_GROUP_ENTRY_ATTRIBUTE = 'data-arrow-group-entry'

export const createDomArrowGroupState = (containerTabStop = true): DomArrowGroupState => ({
  containerTabStop,
  rememberedIndex: 0,
})

const setEntryMarker = (node: unknown, marked: boolean): void => {
  if (!isRecord(node)) return
  if (typeof node.setAttribute !== 'function') return
  if (marked) node.setAttribute(DOM_ARROW_GROUP_ENTRY_ATTRIBUTE, 'true')
  else if (typeof node.removeAttribute === 'function')
    node.removeAttribute(DOM_ARROW_GROUP_ENTRY_ATTRIBUTE)
}

export const resolveDomArrowGroupEntryIndex = (
  nodes: unknown[],
  preferredIndex: number,
): number => {
  if (nodes.length === 0) return -1
  if (preferredIndex >= 0 && preferredIndex < nodes.length) return preferredIndex

  return 0
}

const markDomArrowGroupEntry = (nodes: unknown[], preferredIndex: number): number => {
  const entryIndex = resolveDomArrowGroupEntryIndex(nodes, preferredIndex)
  nodes.forEach((node, index) => setEntryMarker(node, index === entryIndex))

  return entryIndex
}

export const rememberDomArrowGroupEntry = (
  nodes: unknown[],
  state: DomArrowGroupState,
  index: number,
): void => {
  const entryIndex = markDomArrowGroupEntry(nodes, index)
  if (entryIndex >= 0) state.rememberedIndex = entryIndex
}
