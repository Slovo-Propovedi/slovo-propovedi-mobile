import { queryArrowGroupScopes } from '../arrow-group/domArrowGroupMembers'
import { findTabCycleTabbables, firstRendered, focusablesIn } from './webTabCycle.dom'
import {
  FULLSCREEN_PLAYER_SELECTOR,
  isMergedBottomBarMarked,
  isWideTabbarMarked,
} from './webTabCycle.markers'
import { resolveMergedBottomLine } from './webTabCycle.merged'
import { findPill, resolvePillStop } from './webTabCycle.pill'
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
  back: null | unknown,
  cluster: unknown[],
  isWideBar: boolean,
): CycleStop[] => {
  const screenStops = screenNodes.map(node => ({ kind: 'screen' as const, node }))
  const pillStop = resolvePillStop(pill)
  const pillStops = pillStop === null ? [] : [{ kind: 'pill' as const, node: pillStop }]
  const tabbarStops = tabbarStop === null ? [] : [{ kind: 'tabbar' as const, node: tabbarStop }]
  const backStops = back === null ? [] : [{ kind: 'back' as const, node: back }]
  const clusterStops = cluster.map(node => ({ kind: 'cluster' as const, node }))
  // Wide keeps the top row left-to-right (Back → tab bar → cluster); compact
  // puts the bottom tab bar before the header row (Back → cluster).
  const chromeStops = isWideBar
    ? [...backStops, ...tabbarStops, ...clusterStops]
    : [...tabbarStops, ...sortStopsByVisualLeft([...backStops, ...clusterStops])]

  return [...screenStops, ...pillStops, ...chromeStops]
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
  const pill = findPill(root)
  const pillStop = resolvePillStop(pill)
  const back = firstRendered(root, BACK_BUTTON_SELECTOR)
  const cluster = findTabCycleClusterControls(root)
  const merged = isMergedBottomBarMarked(tabbar) ? resolveMergedBottomLine(tabbar, pillStop) : null
  const tabbarStop = merged === null ? findStandardTabbarStop(tabbar) : merged.tabbarStop
  // K1: the pill group spans its scoped sibling layer (persistent transport),
  // so its roving tab stop/marked member must stay out of the screen stops.
  const scopedPillRoots = pill === null ? [] : queryArrowGroupScopes(pill, 'pill')
  const excluded = [tabbar, pill, back, ...scopedPillRoots, ...cluster].filter(
    node => node !== null,
  )
  const screenNodes = buildScreenNodes(findTabCycleTabbables(root), excluded)
  const stops =
    merged === null
      ? buildPageStops(screenNodes, tabbarStop, pill, back, cluster, isWideTabbarMarked(tabbar))
      : buildMergedStops(screenNodes, merged.bottomStops, back, cluster)

  return { back, cluster, pill, playerRoot: null, screenNodes, stops, tabbar, tabbarStop }
}
