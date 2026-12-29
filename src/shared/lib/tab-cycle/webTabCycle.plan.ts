import { queryArrowGroupScopes } from '../arrow-group/domArrowGroupMembers'
import { findTabCycleTabbables, firstRendered, focusablesIn, readQuery } from './webTabCycle.dom'
import {
  FULLSCREEN_PLAYER_SELECTOR,
  isMergedBottomBarMarked,
  PLAYER_TRANSPORT_ATTRIBUTE,
} from './webTabCycle.markers'
import { resolveMergedBottomLine } from './webTabCycle.merged'
import { findPill, findPillEntry, resolvePillStop } from './webTabCycle.pill'
import { buildScreenNodes, resolveFullscreenPlayerPlan } from './webTabCycle.screenNodes'
import { findTabCycleClusterControls } from './webTabCycle.targets'
import { sortStopsByVisualLeft } from './webTabCycle.visualOrder'

const ACTIVE_TAB_SELECTOR = '[role="tab"][aria-selected="true"]'
const BACK_BUTTON_SELECTOR = '[aria-label="Назад"]'
const TABBAR_SELECTOR = '[role="tablist"]'

export interface CyclePlan {
  back: null | unknown
  cluster: unknown[]
  pill: null | unknown
  /** Remembered roving entry member of the pill group, when present. */
  pillEntry: null | unknown
  /** Expanded fullscreen player surface when it owns the cycle; null on a page. */
  playerRoot: null | unknown
  screenNodes: unknown[]
  stops: CycleStop[]
  tabbar: null | unknown
  tabbarStop: null | unknown
}

export interface CycleStop {
  kind: CycleStopKind
  node: unknown
}

type CycleStopKind = 'back' | 'cluster' | 'pill' | 'screen' | 'search' | 'tabbar'

const findStandardTabbarStop = (tabbar: null | unknown): null | unknown => {
  if (tabbar === null) return null

  return firstRendered(tabbar, ACTIVE_TAB_SELECTOR) ?? focusablesIn(tabbar)[0] ?? null
}

const buildPageStops = (
  screenNodes: unknown[],
  tabbarStop: null | unknown,
  pill: null | unknown,
  pillEntry: null | unknown,
  back: null | unknown,
  cluster: unknown[],
): CycleStop[] => {
  const screenStops = screenNodes.map(node => ({ kind: 'screen' as const, node }))
  const tabbarStops = tabbarStop === null ? [] : [{ kind: 'tabbar' as const, node: tabbarStop }]
  const pillStop = resolvePillStop(pill, pillEntry)
  const pillStops = pillStop === null ? [] : [{ kind: 'pill' as const, node: pillStop }]
  const backStops = back === null ? [] : [{ kind: 'back' as const, node: back }]
  const clusterStops = cluster.map(node => ({ kind: 'cluster' as const, node }))
  // Canonical order: content → active tab → mini player → search → trailing
  // back + top-right cluster. One-line visual alignment drives the order.
  const trailingStops = sortStopsByVisualLeft([...backStops, ...clusterStops])

  return [...screenStops, ...tabbarStops, ...pillStops, ...trailingStops]
}

const buildMergedStops = (
  screenNodes: unknown[],
  bottomStops: CycleStop[],
  back: null | unknown,
  cluster: unknown[],
): CycleStop[] => [
  ...screenNodes.map(node => ({ kind: 'screen' as const, node })),
  ...bottomStops,
  ...(back === null ? [] : [{ kind: 'back' as const, node: back }]),
  ...cluster.map(node => ({ kind: 'cluster' as const, node })),
]

/**
 * Resolves the page's visual Tab cycle: the expanded fullscreen player's
 * controls when it owns the screen, otherwise active-screen content in DOM
 * order, then the mini pill, the back arrow, the tab bar stop and the
 * post-tab-bar top-right cluster. In the compact merged bottom line the tab
 * circle, mini player and search stop are ordered by their visual x positions
 * (left to right) with the search circle as its own stop. Missing optional
 * regions simply drop their stop; the plan never depends on a content region
 * being present.
 * @param root - App root to query.
 * @returns The ordered stops and their component nodes.
 */
export const resolveCyclePlan = (root: unknown): CyclePlan => {
  const playerRoot = firstRendered(root, FULLSCREEN_PLAYER_SELECTOR)
  if (playerRoot !== null) return resolveFullscreenPlayerPlan(playerRoot, root)
  const tabbar = firstRendered(root, TABBAR_SELECTOR)
  const pillEntry = findPillEntry(root)
  const pill = findPill(root, pillEntry)
  const pillStop = resolvePillStop(pill, pillEntry)
  const back = firstRendered(root, BACK_BUTTON_SELECTOR)
  const cluster = findTabCycleClusterControls(root)
  const merged = isMergedBottomBarMarked(tabbar) ? resolveMergedBottomLine(tabbar, pillStop) : null
  const tabbarStop = merged === null ? findStandardTabbarStop(tabbar) : merged.tabbarStop
  // The pill group spans the scoped persistent-transport layer: its roving
  // members (and the transport layer itself) stay out of the screen stops.
  const scopedPillRoots = pill === null ? [] : queryArrowGroupScopes(pill, 'pill')
  const transportRoots = readQuery(root, `[${PLAYER_TRANSPORT_ATTRIBUTE}="true"]`)
  const excluded = [tabbar, pill, back, ...scopedPillRoots, ...transportRoots, ...cluster].filter(
    node => node !== null,
  )
  const screenNodes = buildScreenNodes(findTabCycleTabbables(root), excluded)
  const stops =
    merged === null
      ? buildPageStops(screenNodes, tabbarStop, pill, pillEntry, back, cluster)
      : buildMergedStops(screenNodes, merged.bottomStops, back, cluster)

  return {
    back,
    cluster,
    pill,
    pillEntry,
    playerRoot: null,
    screenNodes,
    stops,
    tabbar,
    tabbarStop,
  }
}
