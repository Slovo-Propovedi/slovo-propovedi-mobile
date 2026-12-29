import { LIST_FOCUS_STOP_ATTRIBUTE } from '../list-navigation/containerMarker'
import {
  containsOrEquals,
  findTabCycleTabbables,
  firstRendered,
  isRecord,
  isRenderedNode,
  readQuery,
} from './webTabCycle.dom'
import { PLAYER_ACTIONS_ATTRIBUTE, PLAYER_TRANSPORT_ATTRIBUTE } from './webTabCycle.markers'

const LIST_STOP_SELECTOR = `[${LIST_FOCUS_STOP_ATTRIBUTE}]`

const closestNode = (node: unknown, selector: string): null | unknown => {
  if (!isRecord(node) || typeof node.closest !== 'function') return null

  return node.closest(selector) ?? null
}

const isNestedListExtra = (node: unknown): boolean => {
  const stop = closestNode(node, LIST_STOP_SELECTOR)

  return stop !== null && stop !== node
}

/**
 * Filters a page's tabbables down to active-screen content: nodes inside an
 * excluded chrome container and nested roving-list extras drop out.
 * @param tabbables - Tabbables in DOM order.
 * @param excluded - Chrome containers (pill, tab bar, back, cluster).
 * @returns Active-screen content tab stops in DOM order.
 */
export const buildScreenNodes = (tabbables: unknown[], excluded: unknown[]): unknown[] =>
  tabbables.filter(
    node =>
      !excluded.some(container => containsOrEquals(container, node)) && !isNestedListExtra(node),
  )

// The expanded fullscreen player replaces the page plan: its own controls in
// DOM order (header tour → favorites → queue → progress → transport → actions)
// wrap last → first so the sermon menu hinges straight into the tour button
// while the covered page, pill and tab bar stay out of the cycle.
export const resolveFullscreenPlayerPlan = (playerRoot: unknown, root: unknown = playerRoot) => {
  const baseNodes = buildScreenNodes(findTabCycleTabbables(playerRoot), [])
  const transportRoot = readQuery(root, `[${PLAYER_TRANSPORT_ATTRIBUTE}="true"]`).find(
    isRenderedNode,
  )
  const transportNodes = transportRoot ? findTabCycleTabbables(transportRoot) : []
  let screenNodes = baseNodes
  if (transportNodes.length > 0) {
    const actionsRoot = firstRendered(playerRoot, `[${PLAYER_ACTIONS_ATTRIBUTE}="true"]`)
    const firstAction = actionsRoot ? (findTabCycleTabbables(actionsRoot)[0] ?? null) : null
    const insertAt = firstAction ? baseNodes.indexOf(firstAction) : -1
    const index = insertAt < 0 ? baseNodes.length : insertAt
    screenNodes = [...baseNodes.slice(0, index), ...transportNodes, ...baseNodes.slice(index)]
  }

  return {
    back: null,
    cluster: [],
    pill: null,
    pillEntry: null,
    playerRoot,
    screenNodes,
    stops: screenNodes.map(node => ({ kind: 'screen' as const, node })),
    tabbar: null,
    tabbarStop: null,
  }
}
