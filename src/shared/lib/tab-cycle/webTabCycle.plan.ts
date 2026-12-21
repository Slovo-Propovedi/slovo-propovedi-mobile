import { DOM_ARROW_GROUP_ENTRY_ATTRIBUTE } from '../arrow-group/domArrowGroupMemory.lib'
import { LIST_FOCUS_STOP_ATTRIBUTE } from '../list-navigation/containerMarker'
import {
  containsOrEquals,
  findTabCycleTabbables,
  firstRendered,
  focusablesIn,
  isRecord,
  isRenderedElement,
  readQuery,
  renderedMatches,
} from './webTabCycle.dom'
import { findTabCycleClusterControls } from './webTabCycle.targets'

const ACTIVE_TAB_SELECTOR = '[role="tab"][aria-selected="true"]'
const BACK_BUTTON_SELECTOR = '[aria-label="Назад"]'
const PILL_SELECTOR = '[role="link"]'
const TABBAR_SELECTOR = '[role="tablist"]'
const ENTRY_MARKER_SELECTOR = `[${DOM_ARROW_GROUP_ENTRY_ATTRIBUTE}="true"]`
const LIST_STOP_SELECTOR = `[${LIST_FOCUS_STOP_ATTRIBUTE}]`

export interface CyclePlan {
  back: null | unknown
  cluster: unknown[]
  pill: null | unknown
  screenNodes: unknown[]
  stops: CycleStop[]
  tabbar: null | unknown
  tabbarStop: null | unknown
}

export interface CycleStop {
  kind: CycleStopKind
  node: unknown
}

type CycleStopKind = 'back' | 'cluster' | 'pill' | 'screen' | 'tabbar'

const closestNode = (node: unknown, selector: string): null | unknown => {
  if (!isRecord(node) || typeof node.closest !== 'function') return null

  return node.closest(selector) ?? null
}

/**
 * Finds the marked entry member of a roving group container (its remembered
 * button, which stays `tabindex=-1` natively but is the backward entry target).
 * @param container - Group container element.
 * @returns The marked member, or null when the container has none.
 */
const findMarkedEntryMember = (container: unknown): null | unknown =>
  readQuery(container, ENTRY_MARKER_SELECTOR).find(isRenderedElement) ?? null

// Reverse Tab enters a roving group through its remembered button instead of
// its container (island), mirroring the forward button → exit step.
export const backwardStepTarget = (node: unknown): unknown => findMarkedEntryMember(node) ?? node

const findPill = (root: unknown): null | unknown =>
  renderedMatches(root, PILL_SELECTOR).find(link => findMarkedEntryMember(link) !== null) ?? null

const isNestedListExtra = (node: unknown): boolean => {
  const stop = closestNode(node, LIST_STOP_SELECTOR)

  return stop !== null && stop !== node
}

const buildScreenNodes = (tabbables: unknown[], excluded: unknown[]): unknown[] =>
  tabbables.filter(
    node =>
      !excluded.some(container => containsOrEquals(container, node)) && !isNestedListExtra(node),
  )

/**
 * Resolves the page's visual Tab cycle: active-screen content in DOM order,
 * then the mini pill, the back arrow, the tab bar stop and the post-tab-bar
 * top-right cluster. Missing optional regions simply drop their stop; the plan
 * never depends on a content region being present.
 * @param root - App root to query.
 * @returns The ordered stops and their component nodes.
 */
export const resolveCyclePlan = (root: unknown): CyclePlan => {
  const tabbar = firstRendered(root, TABBAR_SELECTOR)
  const tabbarStop =
    tabbar === null
      ? null
      : (firstRendered(tabbar, ACTIVE_TAB_SELECTOR) ?? focusablesIn(tabbar)[0] ?? null)
  const pill = findPill(root)
  const back = firstRendered(root, BACK_BUTTON_SELECTOR)
  const cluster = findTabCycleClusterControls(root)
  const excluded = [tabbar, pill, back, ...cluster].filter(node => node !== null)
  const screenNodes = buildScreenNodes(findTabCycleTabbables(root), excluded)
  const stops: CycleStop[] = [
    ...screenNodes.map(node => ({ kind: 'screen' as const, node })),
    ...(pill === null ? [] : [{ kind: 'pill' as const, node: pill }]),
    ...(back === null ? [] : [{ kind: 'back' as const, node: back }]),
    ...(tabbarStop === null ? [] : [{ kind: 'tabbar' as const, node: tabbarStop }]),
    ...cluster.map(node => ({ kind: 'cluster' as const, node })),
  ]

  return { back, cluster, pill, screenNodes, stops, tabbar, tabbarStop }
}
