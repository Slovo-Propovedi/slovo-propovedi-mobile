import { type SliderFocusHandle } from '../../ui/slider/lib/sliderFocus.types'
import { handleSliderTabKey, handleSliderTitleKeyDown } from '../../ui/slider/lib/sliderKeyEvent'
import {
  exitSliderRegionBackward,
  exitSliderRegionForward,
} from '../../ui/slider/lib/sliderTabExits'
import { handleGroupArrow, handleGroupTab } from '../arrow-group/domArrowGroup.lib'
import { createDomArrowGroupState } from '../arrow-group/domArrowGroupMemory.lib'
import { armDomArrowGroupTabStops } from '../arrow-group/domArrowGroupTabStops'
import { focusPreviousRegionEntry, registerRegionEntry } from '../list-navigation/regionEntry'
import {
  clearSliderRegionEntry,
  rememberSliderRegionEntry,
} from '../list-navigation/sliderRegionEntry'
import { createKeyEvent } from '../testing/createKeyEvent'
import { installFakeTabCycleDocument } from './fakeTabCycleDocument.test-helper'
import { createFakeTabCycleDom } from './fakeTabCycleDom.test-helper'
import { type FakeNode, type FakeNodeSpec } from './fakeTabCycleDom.types'
import { findAdjacentTabbableOutside } from './webTabCycle.adjacent'
import { focusMergedContentExit } from './webTabCycle.contentExit'
import { containsOrEquals, findTabCycleTabbables, readQuery } from './webTabCycle.dom'
import { firstRenderedFocusable, focusDomNodeVerified } from './webTabCycle.focus'
import { createWebTabCycleController } from './webTabCycle.lib'
import { resolveCyclePlan } from './webTabCycle.plan'
import { focusCycleExitFromSliders } from './webTabCycle.sliderExit'
import { focusCycleExitFromList, focusPreviousCycleStopFromPill } from './webTabCycle.steps'
import { findTabCycleClusterLast, findTabCycleClusterLead } from './webTabCycle.targets'

const button = (id: string, attrs: Record<string, string> = {}) => ({
  attrs: { role: 'button', ...attrs },
  id,
})
const tab = (id: string, active: boolean) => ({
  attrs: { 'aria-selected': String(active), role: 'tab', tabindex: active ? '0' : '-1' },
  id,
})

interface PillSpec {
  container: string
  containerTabStop?: boolean
  members: string[]
}

const createRegionTabExit = (root: unknown, focusPill: (() => boolean) | null) => ({
  exitBackward: () => exitSliderRegionBackward(root),
  exitForward: (target: unknown) => exitSliderRegionForward(target, root),
  focusPill,
})

const cleanups: (() => void)[] = []

interface CycleOptions {
  /** Simulate the roving list's own Tab handler (exits the entered list via the page plan). */
  listTabExit?: boolean
}

const enteredListFor = (target: unknown): unknown => {
  if (typeof target !== 'object' || target === null || !('closest' in target)) return null
  const closest = target.closest
  if (typeof closest !== 'function') return null
  const stop = closest.call(target, '[data-list-focus-stop]')
  if (stop === null) return null

  return closest.call(target, '[data-list-focus-entered]')
}

const isInsideSliderRoot = (target: unknown): boolean => {
  if (typeof target !== 'object' || target === null || !('closest' in target)) return false
  const closest = target.closest
  if (typeof closest !== 'function') return false

  return closest.call(target, '[data-testid="slider-root"]') !== null
}

const clearEnteredMarker = (node: unknown) => {
  if (typeof node !== 'object' || node === null) return
  const remove = Reflect.get(node, 'removeAttribute')
  if (typeof remove === 'function') remove.call(node, 'data-list-focus-entered')
}

const setupCycle = (
  specs: Parameters<typeof createFakeTabCycleDom>[0],
  pill?: PillSpec,
  options: CycleOptions = {},
) => {
  const dom = createFakeTabCycleDom(specs)
  cleanups.push(installFakeTabCycleDocument(dom))
  const controller = createWebTabCycleController(() => dom.root)
  const pillState = createDomArrowGroupState(pill?.containerTabStop ?? true)
  const pillContainer = pill ? dom.getNode(pill.container) : null
  const pillMembers = pill ? pill.members.map(id => dom.getNode(id)) : []
  if (pillContainer !== null) armDomArrowGroupTabStops(pillContainer, pillMembers, pillState)
  const isPillTarget = (target: unknown): boolean =>
    pillContainer !== null &&
    (target === pillContainer || pillMembers.some(member => member === target))
  // Merged compact line tries the plan's previous stop first; other poses try
  // the content-region entry, then fall back to the plan stop (mirrors
  // MiniPlayer's focusPrecedingRegionEntry).
  const focusPreviousRegion = () => {
    const isMerged = readQuery(dom.root, '[data-merged-bottom-bar="true"]').length > 0
    if (isMerged && focusPreviousCycleStopFromPill(pillContainer, dom.root)) return true
    if (focusPreviousRegionEntry(pillContainer, dom.root)) return true

    return focusPreviousCycleStopFromPill(pillContainer, dom.root)
  }

  const pressTab = (shiftKey = false, target = dom.getActive()) => {
    const event = createKeyEvent({ key: 'Tab', shiftKey, target: target ?? undefined })
    if (pillContainer !== null && isPillTarget(target))
      if (handleGroupTab(pillContainer, pillMembers, event, pillState, focusPreviousRegion))
        return { event, handled: true }
    if (options.listTabExit === true) {
      const list = enteredListFor(target)
      if (list !== null && focusCycleExitFromList(dom.root, list, shiftKey)) {
        clearEnteredMarker(list)

        return { event, handled: true }
      }
    }
    if (isInsideSliderRoot(target) && focusCycleExitFromSliders(dom.root, shiftKey))
      return { event, handled: true }

    const handled = controller(event)

    return { event, handled }
  }
  const pressArrow = (key: 'ArrowLeft' | 'ArrowRight', target = dom.getActive()) => {
    const event = createKeyEvent({ key, target: target ?? undefined })
    if (pillContainer !== null)
      handleGroupArrow(pillContainer, pillMembers, event, key === 'ArrowRight' ? 1 : -1, pillState)

    return event
  }
  const tabStep = (shiftKey = false) => {
    const target = dom.getActive()
    const { handled } = pressTab(shiftKey, target)
    if (handled) return
    const tabbables = findTabCycleTabbables(dom.root)
    const index = tabbables.findIndex(node => containsOrEquals(node, target))
    const next = tabbables[index + (shiftKey ? -1 : 1)] as { focus?: () => void } | undefined
    if (index >= 0 && next?.focus) {
      next.focus()

      return
    }
    // An unhandled boundary would leave focus on the document body.
    dom.blur()
  }
  const walk = (startId: string, steps: number, shiftKey = false) => {
    dom.getNode(startId).focus()
    const sequence = [startId]
    for (let step = 0; step < steps; step += 1) {
      tabStep(shiftKey)
      sequence.push(dom.getActive()?.id ?? '<body>')
    }

    return { dom, pressTab, sequence, tabStep }
  }

  return { ...dom, controller, pressArrow, pressTab, tabStep, walk }
}

describe('web natural Tab cycle', () => {
  beforeEach(() => {
    clearSliderRegionEntry()
  })

  afterEach(() => {
    cleanups
      .splice(0)
      .reverse()
      .forEach(cleanup => cleanup())
  })

  test('listen: the top cluster leads with refresh before tour (DOM order)', () => {
    const env = setupCycle([
      {
        attrs: { 'data-testid': 'listen-screen' },
        children: [
          {
            attrs: { 'data-testid': 'wide-top-actions' },
            children: [
              button('refresh', { 'aria-label': 'Обновить' }),
              button('tour', { 'aria-label': 'Онбординг и помощь' }),
            ],
            id: 'top-actions',
          },
          button('section-title'),
          button('card'),
        ],
        id: 'listen-screen',
      },
      // The pill precedes the tab bar in the DOM on web (the tab layout renders
      // the player before the bar), so the cycle reaches it before the tabs.
      button('mini-play'),
      { attrs: {}, children: [tab('tab-listen', true), tab('tab-read', false)], id: 'tabbar' },
    ])

    expect(findTabCycleClusterLead(env.root)).toBe(env.getNode('refresh'))
    const { sequence } = env.walk('section-title', 8)
    expect(sequence).toEqual([
      'section-title',
      'card',
      'mini-play',
      'tab-listen',
      'refresh',
      'tour',
      'section-title',
      'card',
      'mini-play',
    ])
  })

  test('listen: Tab from a slider header exits to the mini-player pill island, not a slider card', () => {
    const env = setupCycle([
      {
        attrs: { 'data-testid': 'listen-screen' },
        children: [
          button('section-title'),
          { attrs: { role: 'button', tabindex: '-1' }, id: 'card' },
          button('mini-pill', { 'aria-label': 'Мини-плеер' }),
        ],
        id: 'listen-screen',
      },
    ])
    const card = env.getNode('card')
    const handle: SliderFocusHandle = {
      columnCount: 1,
      findItemIndex: () => null,
      focusEntry: () => {
        card.focus()

        return true
      },
      focusItem: jest.fn(),
      itemCount: 1,
      rows: 1,
    }
    const focusPill = jest.fn(() => {
      env.getNode('mini-pill').focus()

      return true
    })
    const title = env.getNode('section-title')
    title.focus()

    const handled = handleSliderTitleKeyDown(
      createKeyEvent({ key: 'Tab', target: title }),
      handle,
      false,
      {
        exitBackward: () => exitSliderRegionBackward(env.root),
        exitForward: target => exitSliderRegionForward(target, env.root),
        focusPill,
      },
    )
    if (!handled) env.tabStep()

    expect(env.getActive()?.id).toBe('mini-pill')
    expect(focusPill).toHaveBeenCalledTimes(1)
  })

  test('listen without refresh keeps the tour button as the cluster lead', () => {
    const env = setupCycle([
      {
        attrs: { 'data-testid': 'listen-screen' },
        children: [button('tour', { 'aria-label': 'Онбординг и помощь' }), button('section-title')],
        id: 'listen-screen',
      },
      button('mini-play'),
    ])

    expect(findTabCycleClusterLead(env.root)).toBe(env.getNode('tour'))
  })

  test('playlist compact: content → tab bar → pill → back → island cluster → wrap to the search', () => {
    const env = setupCycle(
      [
        {
          attrs: {},
          children: [
            button('back', { 'aria-label': 'Назад' }),
            {
              attrs: { 'data-testid': 'playlist-actions-island' },
              children: [button('island-help'), button('island-share'), button('island-menu')],
              id: 'actions-island',
            },
          ],
          id: 'header',
        },
        {
          attrs: {},
          children: [button('search-open'), button('hero-play'), button('row')],
          id: 'content',
        },
        {
          attrs: { role: 'link', tabindex: '0' },
          children: [
            button('pill-button-1', { tabindex: '-1' }),
            button('pill-button-2', { tabindex: '-1' }),
          ],
          id: 'mini-pill',
        },
        {
          attrs: { role: 'tablist' },
          children: [tab('tab-listen', true), button('search-slot', { tabindex: '-1' })],
          id: 'tabbar',
        },
      ],
      { container: 'mini-pill', members: ['pill-button-1', 'pill-button-2'] },
    )

    expect(findTabCycleClusterLead(env.root)).toBe(env.getNode('island-help'))
    expect(findTabCycleClusterLast(env.root)).toBe(env.getNode('island-menu'))
    const { sequence } = env.walk('search-open', 11)
    expect(sequence).toEqual([
      'search-open',
      'hero-play',
      'row',
      'tab-listen',
      'mini-pill',
      'pill-button-1',
      'back',
      'island-help',
      'island-share',
      'island-menu',
      'search-open',
      'hero-play',
    ])
  })

  test('playlist compact: reverse cycle walks the island cluster right-to-left back to the search', () => {
    const env = setupCycle(
      [
        {
          attrs: {},
          children: [
            button('back', { 'aria-label': 'Назад' }),
            {
              attrs: { 'data-testid': 'playlist-actions-island' },
              children: [button('island-help'), button('island-share'), button('island-menu')],
              id: 'actions-island',
            },
          ],
          id: 'header',
        },
        {
          attrs: {},
          children: [button('search-open'), button('hero-play'), button('row')],
          id: 'content',
        },
        {
          attrs: { role: 'link', tabindex: '0' },
          children: [
            button('pill-button-1', { tabindex: '-1' }),
            button('pill-button-2', { tabindex: '-1' }),
          ],
          id: 'mini-pill',
        },
        {
          attrs: { role: 'tablist' },
          children: [tab('tab-listen', true), button('search-slot', { tabindex: '-1' })],
          id: 'tabbar',
        },
      ],
      { container: 'mini-pill', members: ['pill-button-1', 'pill-button-2'] },
    )

    const { sequence } = env.walk('search-open', 11, true)
    expect(sequence).toEqual([
      'search-open',
      'island-menu',
      'island-share',
      'island-help',
      'back',
      'pill-button-1',
      'mini-pill',
      'tab-listen',
      'row',
      'hero-play',
      'search-open',
      'island-menu',
    ])
  })

  const playlistPageSpecs = (tabbar: FakeNodeSpec): FakeNodeSpec[] => [
    button('back', { 'aria-label': 'Назад' }),
    {
      attrs: { 'data-testid': 'playlist-actions-island' },
      children: [
        button('tour', { 'aria-label': 'Онбординг и помощь' }),
        button('share', { 'aria-label': 'Поделиться плейлистом' }),
        button('menu', { 'aria-label': 'Меню плейлиста' }),
      ],
      id: 'actions-island',
    },
    {
      attrs: { 'data-list-focus': 'true' },
      children: [
        button('search-open', { 'aria-label': 'Открыть поиск' }),
        button('hero-play'),
        {
          attrs: { 'data-list-focus-stop': 'true', role: 'link', tabindex: '0' },
          id: 'row-1',
        },
        {
          attrs: { 'data-list-focus-stop': 'true', role: 'link', tabindex: '-1' },
          id: 'row-2',
        },
      ],
      id: 'list',
    },
    mergedPillSpec(),
    tabbar,
  ]

  const registerRememberedPlaylistRow = (env: ReturnType<typeof setupCycle>) => {
    cleanups.push(
      registerRegionEntry({
        focusEntry: () => focusDomNodeVerified(env.getNode('row-2')),
        getAnchor: () => env.getNode('list'),
        kind: 'list',
      }),
    )
  }

  test('playlist compact: list region entry does not hijack the search-open stop; wrap lands it', () => {
    const env = setupCycle(
      playlistPageSpecs({
        attrs: { role: 'tablist' },
        children: [tab('tab-listen', true)],
        id: 'tabbar',
      }),
      mergedPill,
      { listTabExit: true },
    )
    registerRememberedPlaylistRow(env)

    env.blur()
    expect(env.pressTab(false, null).handled).toBe(true)
    expect(env.getActive()?.id).toBe('search-open')
    const forward = [env.getActive()?.id ?? '<body>']
    for (let step = 0; step < 10; step += 1) {
      env.tabStep(false)
      forward.push(env.getActive()?.id ?? '<body>')
    }
    expect(forward).toEqual([
      'search-open',
      'hero-play',
      'row-1',
      'tab-listen',
      'mini-pill',
      'pill-button-1',
      'back',
      'tour',
      'share',
      'menu',
      'search-open',
    ])
    expect(forward).not.toContain('<body>')

    env.getNode('menu').focus()
    env.tabStep(true)
    expect(env.getActive()?.id).toBe('share')
  })

  test('playlist wide: list region entry keeps the search-open stop and wrap completes the loop', () => {
    const env = setupCycle(
      playlistPageSpecs({
        attrs: { 'data-wide-tabbar': 'true', role: 'tablist' },
        children: [
          tab('tab-listen', true),
          tab('tab-read', false),
          tab('tab-more', false),
          tab('tab-search-slot', false),
        ],
        id: 'tabbar',
      }),
      mergedPill,
      { listTabExit: true },
    )
    registerRememberedPlaylistRow(env)

    env.blur()
    expect(env.pressTab(false, null).handled).toBe(true)
    expect(env.getActive()?.id).toBe('search-open')
    const forward = [env.getActive()?.id ?? '<body>']
    for (let step = 0; step < 10; step += 1) {
      env.tabStep(false)
      forward.push(env.getActive()?.id ?? '<body>')
    }
    expect(forward).toEqual([
      'search-open',
      'hero-play',
      'row-1',
      'tab-listen',
      'mini-pill',
      'pill-button-1',
      'back',
      'tour',
      'share',
      'menu',
      'search-open',
    ])

    env.getNode('menu').focus()
    env.tabStep(true)
    expect(env.getActive()?.id).toBe('share')
  })

  test('playlist merged: list region entry keeps the search-open stop and wrap completes the loop', () => {
    const env = setupCycle(
      playlistPageSpecs(mergedTabbarSpec('tab-listen', 'Слушать')),
      mergedPill,
      { listTabExit: true },
    )
    registerRememberedPlaylistRow(env)

    env.blur()
    expect(env.pressTab(false, null).handled).toBe(true)
    expect(env.getActive()?.id).toBe('search-open')
    const forward = [env.getActive()?.id ?? '<body>']
    for (let step = 0; step < 11; step += 1) {
      env.tabStep(false)
      forward.push(env.getActive()?.id ?? '<body>')
    }
    expect(forward).toEqual([
      'search-open',
      'hero-play',
      'row-1',
      'tab-listen',
      'mini-pill',
      'pill-button-1',
      'search-circle',
      'back',
      'tour',
      'share',
      'menu',
      'search-open',
    ])
    expect(forward).not.toContain('<body>')
  })

  test('search: the active tab is the wrap target and leads to page top', () => {
    const env = setupCycle([
      {
        attrs: { 'data-testid': 'search-field-row' },
        children: [button('search-input'), button('cancel')],
        id: 'field-row',
      },
      { attrs: {}, children: [button('category'), button('result-row')], id: 'results' },
      button('mini-play'),
      {
        attrs: { role: 'tablist' },
        children: [
          // The routed fallback tab is not a stop while search is the active tab.
          tab('tab-listen', false),
          tab('tab-search-slot', true),
        ],
        id: 'tabbar',
      },
    ])

    expect(findTabCycleClusterLead(env.root)).toBeNull()
    const { sequence } = env.walk('search-input', 7)
    expect(sequence).toEqual([
      'search-input',
      'cancel',
      'category',
      'result-row',
      'mini-play',
      'tab-search-slot',
      'search-input',
      'cancel',
    ])
    env.getNode('tab-search-slot').focus()
    env.tabStep()
    expect(env.getActive()?.id).toBe('search-input')
  })

  // Real default-branch pages render `wide-top-actions` after the content
  // (/more, /read, wide admin) — the post-content exception flagged in
  // docs/debt.md. After the tab bar wraps to the cluster lead (admin), the
  // wrap continuation jumps to tabbables[0] (the first menu row), skipping
  // the help button.
  test('default page: the post-content cluster follows the tab bar and wraps to the first content row', () => {
    const env = setupCycle([
      { attrs: {}, children: [button('item-1'), button('item-2')], id: 'content' },
      {
        attrs: { 'data-testid': 'wide-top-actions' },
        children: [
          button('admin', { 'aria-label': 'Админка' }),
          button('help', { 'aria-label': 'Онбординг и помощь' }),
        ],
        id: 'wide-top-actions',
      },
      button('mini-play'),
      { attrs: {}, children: [tab('tab-listen', true)], id: 'tabbar' },
    ])

    expect(findTabCycleClusterLead(env.root)).toBe(env.getNode('admin'))
    const { sequence } = env.walk('tab-listen', 8)
    expect(sequence).toEqual([
      'tab-listen',
      'admin',
      'help',
      'item-1',
      'item-2',
      'mini-play',
      'tab-listen',
      'admin',
      'help',
    ])
  })

  test('Shift+Tab from the first control wraps to the page end and continues upward', () => {
    const env = setupCycle([
      {
        attrs: { 'data-testid': 'listen-screen' },
        children: [
          button('refresh', { 'aria-label': 'Обновить' }),
          button('tour', { 'aria-label': 'Онбординг и помощь' }),
          button('section'),
        ],
        id: 'listen-screen',
      },
      button('mini-play'),
    ])
    env.getNode('refresh').focus()

    env.tabStep(true)
    expect(env.getActive()?.id).toBe('mini-play')
    env.tabStep(true)
    expect(env.getActive()?.id).toBe('section')
  })

  test('Shift+Tab from the last content control returns through the cluster to the tabbar', () => {
    const env = setupCycle([
      {
        attrs: { 'data-testid': 'listen-screen' },
        children: [
          {
            attrs: { 'data-testid': 'wide-top-actions' },
            children: [
              button('refresh', { 'aria-label': 'Обновить' }),
              button('tour', { 'aria-label': 'Онбординг и помощь' }),
            ],
            id: 'top-actions',
          },
          button('section'),
        ],
        id: 'listen-screen',
      },
      button('mini-play'),
      { attrs: {}, children: [tab('tab-listen', true)], id: 'tabbar' },
    ])
    env.getNode('section').focus()

    env.tabStep(true)
    expect(env.getActive()?.id).toBe('tour')
    env.tabStep(true)
    expect(env.getActive()?.id).toBe('refresh')
    env.tabStep(true)
    expect(env.getActive()?.id).toBe('tab-listen')
  })

  const listenPillSpecs: FakeNodeSpec[] = [
    {
      attrs: { 'data-testid': 'listen-screen' },
      children: [
        {
          attrs: { 'data-testid': 'wide-top-actions' },
          children: [
            button('refresh', { 'aria-label': 'Обновить' }),
            button('tour', { 'aria-label': 'Онбординг и помощь' }),
          ],
          id: 'top-actions',
        },
        {
          attrs: { 'data-testid': 'slider-root' },
          children: [
            button('section-1', { 'data-testid': 'slider-title-button' }),
            button('card-1'),
          ],
          id: 'slider-root-1',
        },
        {
          attrs: { 'data-testid': 'slider-root' },
          children: [
            button('section-2', { 'data-testid': 'slider-title-button' }),
            button('card-2'),
          ],
          id: 'slider-root-2',
        },
      ],
      id: 'listen-screen',
    },
    {
      attrs: { role: 'link', tabindex: '0' },
      children: [
        { attrs: { role: 'button', tabindex: '-1' }, id: 'pill-button-1' },
        { attrs: { role: 'button', tabindex: '-1' }, id: 'pill-button-2' },
      ],
      id: 'mini-pill',
    },
    {
      attrs: { role: 'tablist' },
      children: [
        tab('tab-listen', true),
        tab('tab-read', false),
        tab('tab-more', false),
        // The search pill is a member of the tab bar arrow group, never a stop.
        { attrs: { role: 'tab', tabindex: '-1' }, id: 'tab-search-pill' },
      ],
      id: 'tabbar',
    },
  ]
  const listenPillSpec: PillSpec = {
    container: 'mini-pill',
    members: ['pill-button-1', 'pill-button-2'],
  }
  const listenShieldPillSpecs = (): FakeNodeSpec[] => [
    {
      attrs: { 'data-testid': 'listen-screen' },
      children: [
        {
          attrs: { 'data-testid': 'wide-top-actions' },
          children: [
            button('refresh', { 'aria-label': 'Обновить' }),
            button('shield', { 'aria-label': 'Админка' }),
            button('tour', { 'aria-label': 'Онбординг и помощь' }),
          ],
          id: 'top-actions',
        },
        ...(listenPillSpecs[0].children ?? []).slice(1),
      ],
      id: 'listen-screen',
    },
    listenPillSpecs[1],
    listenPillSpecs[2],
  ]

  test('listen cold start walks the full forward cycle through the pill buttons', () => {
    const env = setupCycle(listenPillSpecs, listenPillSpec)

    const forward = env.walk('refresh', 13)
    expect(forward.sequence).toEqual([
      'refresh',
      'tour',
      'section-1',
      'tab-listen',
      'mini-pill',
      'pill-button-1',
      'refresh',
      'tour',
      'section-1',
      'tab-listen',
      'mini-pill',
      'pill-button-1',
      'refresh',
      'tour',
    ])
    expect(forward.sequence).not.toContain('<body>')
  })

  test('merged compact bottom line cycles by visual order: content → left tab button → pill → search → wrap', () => {
    const mergedTabbar: FakeNodeSpec = {
      attrs: { 'data-merged-bottom-bar': 'true', role: 'tablist' },
      children: [
        {
          attrs: { 'data-arrow-hint-content': 'tabbar' },
          children: [
            {
              attrs: { 'aria-selected': 'true', role: 'tab', tabindex: '0' },
              id: 'tab-listen',
              rect: { height: 48, left: 36, top: 771, width: 48 },
            },
            {
              attrs: { 'aria-selected': 'false', role: 'tab', tabindex: '-1' },
              id: 'tab-read',
              rect: { height: 48, left: 84, top: 771, width: 0 },
            },
          ],
          id: 'tabbar-content',
          rect: { height: 48, left: 36, top: 771, width: 48 },
        },
        {
          attrs: { 'aria-label': 'Поиск', role: 'tab', tabindex: '-1' },
          id: 'search-tab',
          rect: { height: 48, left: 306, top: 771, width: 48 },
        },
      ],
      id: 'tabbar',
      rect: { height: 93, left: 0, top: 751, width: 390 },
    }
    const mergedPill: FakeNodeSpec = {
      attrs: { role: 'link', tabindex: '0' },
      children: [
        {
          attrs: { role: 'button', tabindex: '-1' },
          id: 'pill-button-1',
          rect: { height: 36, left: 246, top: 777, width: 36 },
        },
      ],
      id: 'mini-pill',
      rect: { height: 48, left: 91, top: 771, width: 208 },
    }
    // Web DOM order puts the pill before the tab bar; the merged line's visual
    // order is the tab circle (left), then the pill, then the search circle.
    const env = setupCycle(
      [
        {
          attrs: {},
          children: [button('section-1'), button('card-1')],
          id: 'content',
        },
        mergedPill,
        mergedTabbar,
      ],
      { container: 'mini-pill', members: ['pill-button-1'] },
    )

    const { sequence } = env.walk('section-1', 6)
    expect(sequence).toEqual([
      'section-1',
      'card-1',
      'tab-listen',
      'mini-pill',
      'pill-button-1',
      'search-tab',
      'section-1',
    ])
    expect(sequence).not.toContain('<body>')

    // Forward exit from a content region (sliders) lands on the left tab-bar
    // circle in the merged line instead of jumping straight to the pill.
    env.getNode('card-1').focus()
    expect(focusMergedContentExit(env.root)).toBe(true)
    expect(env.getActive()?.id).toBe('tab-listen')

    // Lists exit through the same plan: the next stop after content is the
    // left tab-bar circle.
    env.getNode('card-1').focus()
    expect(focusCycleExitFromList(env.root, env.getNode('content'), false)).toBe(true)
    expect(env.getActive()?.id).toBe('tab-listen')
  })

  test('listen reverse cycle returns from the pill to the first header when the region has no history', () => {
    const env = setupCycle(listenPillSpecs, listenPillSpec)

    const reverse = env.walk('section-1', 14, true)
    expect(reverse.sequence).toEqual([
      'section-1',
      'tour',
      'refresh',
      'pill-button-1',
      'mini-pill',
      'section-1',
      'tour',
      'refresh',
      'pill-button-1',
      'mini-pill',
      'section-1',
      'tour',
      'refresh',
      'pill-button-1',
      'mini-pill',
    ])
    expect(reverse.sequence).not.toContain('<body>')
  })

  test('Shift+Tab from the pill lands on the region remembered element', () => {
    const env = setupCycle(listenPillSpecs, listenPillSpec)
    rememberSliderRegionEntry(env.getNode('card-2'))
    env.getNode('mini-pill').focus()

    env.tabStep(true)

    expect(env.getActive()?.id).toBe('card-2')
  })

  test('Shift+Tab from the pill with no region history lands on the first header', () => {
    const env = setupCycle(listenPillSpecs, listenPillSpec)
    env.getNode('mini-pill').focus()

    env.tabStep(true)

    expect(env.getActive()?.id).toBe('section-1')
  })

  test('Shift+Tab from a slider header exits the region to the last cluster control', () => {
    const env = setupCycle(listenPillSpecs, listenPillSpec)
    const title = env.getNode('section-1')
    title.focus()
    const handle: SliderFocusHandle = {
      columnCount: 1,
      findItemIndex: () => null,
      focusEntry: jest.fn(() => true),
      focusItem: jest.fn(),
      itemCount: 1,
      rows: 1,
    }
    const event = createKeyEvent({ key: 'Tab', shiftKey: true, target: title })

    const handled = handleSliderTitleKeyDown(
      event,
      handle,
      false,
      createRegionTabExit(env.root, null),
    )

    expect(handled).toBe(true)
    expect(env.getActive()?.id).toBe('tour')
  })

  test('Shift+Tab from a slider card exits the region to the last cluster control', () => {
    const env = setupCycle(listenPillSpecs, listenPillSpec)
    const card = env.getNode('card-1')
    card.focus()
    const event = createKeyEvent({ key: 'Tab', shiftKey: true, target: card })

    const handled = handleSliderTabKey(event, createRegionTabExit(env.root, null))

    expect(handled).toBe(true)
    expect(env.getActive()?.id).toBe('tour')
  })

  test('Tab from a slider card exits to the mini-player pill', () => {
    const env = setupCycle(listenPillSpecs, listenPillSpec)
    const card = env.getNode('card-1')
    card.focus()
    const event = createKeyEvent({ key: 'Tab', target: card })

    const handled = handleSliderTabKey(
      event,
      createRegionTabExit(env.root, () => {
        env.getNode('mini-pill').focus()

        return true
      }),
    )

    expect(handled).toBe(true)
    expect(env.getActive()?.id).toBe('mini-pill')
  })

  test('without the pill, Tab from a slider card exits forward to the active tab', () => {
    const env = setupCycle([
      {
        attrs: { 'data-testid': 'listen-screen' },
        children: [
          {
            attrs: { 'data-testid': 'wide-top-actions' },
            children: [button('refresh', { 'aria-label': 'Обновить' })],
            id: 'top-actions',
          },
          {
            attrs: { 'data-testid': 'slider-root' },
            children: [
              button('section-1', { 'data-testid': 'slider-title-button' }),
              button('card-1'),
            ],
            id: 'slider-root-1',
          },
          {
            attrs: { 'data-testid': 'slider-root' },
            children: [
              button('section-2', { 'data-testid': 'slider-title-button' }),
              button('card-2'),
            ],
            id: 'slider-root-2',
          },
        ],
        id: 'listen-screen',
      },
      {
        attrs: { role: 'tablist' },
        children: [tab('tab-listen', true), tab('tab-read', false)],
        id: 'tabbar',
      },
    ])
    const card = env.getNode('card-1')
    card.focus()
    const event = createKeyEvent({ key: 'Tab', target: card })

    const handled = handleSliderTabKey(event, createRegionTabExit(env.root, null))

    expect(handled).toBe(true)
    expect(env.getActive()?.id).toBe('tab-listen')
  })

  test('listen without the pill: Tab from a slider card exits to the active tab, not the cluster', () => {
    const env = setupCycle([
      {
        attrs: { 'data-testid': 'listen-screen' },
        children: [
          {
            attrs: { 'data-testid': 'wide-top-actions' },
            children: [
              button('refresh', { 'aria-label': 'Обновить' }),
              button('tour', { 'aria-label': 'Онбординг и помощь' }),
            ],
            id: 'top-actions',
          },
          {
            attrs: { 'data-testid': 'slider-root' },
            children: [
              button('section-1', { 'data-testid': 'slider-title-button' }),
              button('card-1'),
            ],
            id: 'slider-root-1',
          },
        ],
        id: 'listen-screen',
      },
      {
        attrs: { role: 'tablist' },
        children: [tab('tab-listen', true), tab('tab-read', false)],
        id: 'tabbar',
      },
    ])
    const card = env.getNode('card-1')
    card.focus()
    const event = createKeyEvent({ key: 'Tab', target: card })

    const handled = handleSliderTabKey(event, createRegionTabExit(env.root, null))

    expect(handled).toBe(true)
    expect(env.getActive()?.id).toBe('tab-listen')
  })

  const playlistSliderPageSpecs = (options: {
    includePill?: boolean
    tabbar?: FakeNodeSpec
  }): FakeNodeSpec[] => [
    button('back', { 'aria-label': 'Назад' }),
    {
      attrs: { 'data-testid': 'playlist-actions-island' },
      children: [
        button('tour', { 'aria-label': 'Онбординг и помощь' }),
        button('share', { 'aria-label': 'Поделиться плейлистом' }),
        button('menu', { 'aria-label': 'Меню плейлиста' }),
      ],
      id: 'actions-island',
    },
    {
      attrs: { 'data-list-focus': 'true' },
      children: [
        button('search-open', { 'aria-label': 'Открыть поиск' }),
        button('offline', { 'aria-label': 'Добавить все в офлайн' }),
        button('play-all', { 'aria-label': 'Слушать плейлист' }),
        button('scroll-to-list', { 'aria-label': 'Показать список проповедей' }),
        {
          attrs: { 'data-list-focus-stop': 'true', role: 'link', tabindex: '0' },
          id: 'row-1',
        },
        {
          attrs: { 'data-list-focus-stop': 'true', role: 'link', tabindex: '-1' },
          id: 'row-2',
        },
        {
          attrs: { 'data-testid': 'slider-root' },
          children: [
            button('section-1', { 'data-testid': 'slider-title-button' }),
            button('card-1', { 'data-testid': 'slider-item' }),
          ],
          id: 'slider-root-1',
        },
      ],
      id: 'list',
    },
    ...(options.includePill === false ? [] : [mergedPillSpec()]),
    options.tabbar ?? {
      attrs: { role: 'tablist' },
      children: [tab('tab-listen', true)],
      id: 'tabbar',
    },
  ]

  const playlistSliderPillSpec: PillSpec = {
    container: 'mini-pill',
    members: ['pill-button-1'],
  }

  test('playlist: the slider stops follow the list row and precede the tab bar and pill stop', () => {
    const env = setupCycle(playlistSliderPageSpecs({}), playlistSliderPillSpec)

    const ids = resolveCyclePlan(env.root).stops.map(
      stop => `${stop.kind}:${(stop.node as FakeNode).id}`,
    )

    expect(ids).toEqual([
      'screen:search-open',
      'screen:offline',
      'screen:play-all',
      'screen:scroll-to-list',
      'screen:row-1',
      'screen:section-1',
      'screen:card-1',
      'tabbar:tab-listen',
      'pill:mini-pill',
      'back:back',
      'cluster:tour',
      'cluster:share',
      'cluster:menu',
    ])
  })

  test('playlist: Tab from the last list row lands the slider title, then the slider exits to the active tab', () => {
    const env = setupCycle(playlistSliderPageSpecs({}), playlistSliderPillSpec)

    expect(focusCycleExitFromList(env.root, env.getNode('list'), false)).toBe(true)
    expect(env.getActive()?.id).toBe('section-1')

    const handled = handleSliderTabKey(
      createKeyEvent({ key: 'Tab', target: env.getNode('card-1') }),
      createRegionTabExit(env.root, null),
    )

    expect(handled).toBe(true)
    expect(env.getActive()?.id).toBe('tab-listen')
  })

  test('playlist: Shift+Tab from a slider card exits backward to the list row before the slider', () => {
    const env = setupCycle(playlistSliderPageSpecs({}), playlistSliderPillSpec)
    const card = env.getNode('card-1')
    card.focus()

    const handled = handleSliderTabKey(
      createKeyEvent({ key: 'Tab', shiftKey: true, target: card }),
      createRegionTabExit(env.root, null),
    )

    expect(handled).toBe(true)
    expect(env.getActive()?.id).toBe('row-1')
  })

  test('playlist: Shift+Tab from a slider header exits backward to the list row before the slider', () => {
    const env = setupCycle(playlistSliderPageSpecs({}), playlistSliderPillSpec)
    const title = env.getNode('section-1')
    title.focus()
    const handle: SliderFocusHandle = {
      columnCount: 1,
      findItemIndex: () => null,
      focusEntry: jest.fn(() => true),
      focusItem: jest.fn(),
      itemCount: 1,
      rows: 1,
    }

    const handled = handleSliderTitleKeyDown(
      createKeyEvent({ key: 'Tab', shiftKey: true, target: title }),
      handle,
      false,
      createRegionTabExit(env.root, null),
    )

    expect(handled).toBe(true)
    expect(env.getActive()?.id).toBe('row-1')
  })

  test('playlist non-touch: Tab from the slider exits forward to the active tab', () => {
    const env = setupCycle(playlistSliderPageSpecs({}), {
      container: 'mini-pill',
      containerTabStop: false,
      members: ['pill-button-1'],
    })
    const card = env.getNode('card-1')
    card.focus()

    const handled = handleSliderTabKey(
      createKeyEvent({ key: 'Tab', target: card }),
      createRegionTabExit(env.root, null),
    )

    expect(handled).toBe(true)
    expect(env.getActive()?.id).toBe('tab-listen')
  })

  test('playlist without the pill: Tab from the slider exits forward to the active tab', () => {
    const env = setupCycle(playlistSliderPageSpecs({ includePill: false }))
    const card = env.getNode('card-1')
    card.focus()

    const handled = handleSliderTabKey(
      createKeyEvent({ key: 'Tab', target: card }),
      createRegionTabExit(env.root, null),
    )

    expect(handled).toBe(true)
    expect(env.getActive()?.id).toBe('tab-listen')
  })

  test('scoped pill transport: the remembered transport button is the pill stop, not a screen stop', () => {
    const env = setupCycle([
      {
        attrs: { 'data-testid': 'slider-root' },
        children: [
          button('section-1', { 'data-testid': 'slider-title-button' }),
          button('card-1', { 'data-testid': 'slider-item' }),
        ],
        id: 'slider-root-1',
      },
      {
        attrs: { 'data-arrow-hint': 'pill', role: 'link', tabindex: '-1' },
        children: [button('island-play', { tabindex: '-1' })],
        id: 'mini-pill',
      },
      {
        attrs: { 'data-arrow-hint-scope': 'pill' },
        children: [button('transport-play', { 'data-arrow-group-entry': 'true', tabindex: '0' })],
        id: 'transport',
      },
      { attrs: { role: 'tablist' }, children: [tab('tab-listen', true)], id: 'tabbar' },
    ])

    const plan = resolveCyclePlan(env.root)
    expect(plan.pill).toBe(env.getNode('mini-pill'))
    expect(plan.stops.map(stop => `${stop.kind}:${(stop.node as FakeNode).id}`)).toEqual([
      'screen:section-1',
      'screen:card-1',
      'tabbar:tab-listen',
      'pill:transport-play',
    ])

    const card = env.getNode('card-1')
    card.focus()
    const handled = handleSliderTabKey(
      createKeyEvent({ key: 'Tab', target: card }),
      createRegionTabExit(env.root, null),
    )

    expect(handled).toBe(true)
    expect(env.getActive()?.id).toBe('tab-listen')
  })

  test('pill entry ignores a foreign arrow group marker before the pill', () => {
    const env = setupCycle([
      {
        attrs: { role: 'menu' },
        children: [button('foreign-entry', { 'data-arrow-group-entry': 'true', tabindex: '-1' })],
        id: 'foreign-group',
      },
      {
        attrs: { 'data-arrow-hint': 'pill', role: 'link', tabindex: '-1' },
        children: [button('island-play', { tabindex: '-1' })],
        id: 'mini-pill',
      },
      {
        attrs: { 'data-arrow-hint-scope': 'pill' },
        children: [button('transport-play', { 'data-arrow-group-entry': 'true', tabindex: '-1' })],
        id: 'transport',
      },
      { attrs: { role: 'tablist' }, children: [tab('tab-listen', true)], id: 'tabbar' },
    ])

    const plan = resolveCyclePlan(env.root)
    expect(plan.pillEntry).toBe(env.getNode('transport-play'))
    expect(plan.stops.map(stop => `${stop.kind}:${(stop.node as FakeNode).id}`)).toContain(
      'pill:transport-play',
    )
  })

  test('a foreign arrow group marker is never resolved as the pill entry', () => {
    const env = setupCycle([
      {
        attrs: { role: 'menu' },
        children: [button('foreign-entry', { 'data-arrow-group-entry': 'true', tabindex: '-1' })],
        id: 'foreign-group',
      },
      {
        attrs: { 'data-arrow-hint': 'pill', role: 'link', tabindex: '-1' },
        children: [button('island-play', { tabindex: '-1' })],
        id: 'mini-pill',
      },
      { attrs: { role: 'tablist' }, children: [tab('tab-listen', true)], id: 'tabbar' },
    ])

    const plan = resolveCyclePlan(env.root)
    expect(plan.pillEntry).toBeNull()
    expect(plan.stops.map(stop => `${stop.kind}:${(stop.node as FakeNode).id}`)).not.toContain(
      'pill:foreign-entry',
    )
  })

  test('wide page: transport layer stays out of screen stops and the cycle follows content → tab → pill → back → cluster', () => {
    const env = setupCycle(
      [
        button('back', { 'aria-label': 'Назад' }),
        {
          attrs: { 'data-testid': 'header-cluster' },
          children: [button('tour', { 'aria-label': 'Онбординг и помощь' })],
          id: 'cluster',
        },
        {
          attrs: {},
          children: [button('section-1'), button('card-1')],
          id: 'content',
        },
        {
          attrs: { 'data-arrow-hint': 'pill', role: 'link', tabindex: '-1' },
          children: [
            button('pill-repeat', { tabindex: '-1' }),
            button('pill-favorite', { tabindex: '-1' }),
          ],
          id: 'mini-pill',
        },
        {
          attrs: { 'data-player-transport': 'true' },
          children: [button('transport-prev'), button('transport-play'), button('transport-next')],
          id: 'transport',
        },
        {
          attrs: { 'data-wide-tabbar': 'true', role: 'tablist' },
          children: [tab('tab-listen', true)],
          id: 'tabbar',
        },
      ],
      {
        container: 'mini-pill',
        containerTabStop: false,
        members: ['pill-repeat', 'pill-favorite'],
      },
    )
    const plan = resolveCyclePlan(env.root)
    expect(plan.stops.map(stop => `${stop.kind}:${(stop.node as FakeNode).id}`)).toEqual([
      'screen:section-1',
      'screen:card-1',
      'tabbar:tab-listen',
      'pill:pill-repeat',
      'back:back',
      'cluster:tour',
    ])

    const { sequence } = env.walk('section-1', 6)
    expect(sequence).toEqual([
      'section-1',
      'card-1',
      'tab-listen',
      'pill-repeat',
      'back',
      'tour',
      'section-1',
    ])
  })

  test('compact normal rest: remembered transport entry resolves the pill stop and reverse Tab enters it', () => {
    const env = setupCycle([
      button('back', { 'aria-label': 'Назад' }),
      {
        attrs: { 'data-testid': 'header-cluster' },
        children: [button('tour', { 'aria-label': 'Онбординг и помощь' })],
        id: 'cluster',
      },
      {
        attrs: {},
        children: [button('section-1'), button('card-1')],
        id: 'content',
      },
      {
        attrs: { 'data-arrow-hint': 'pill', role: 'link', tabindex: '-1' },
        children: [button('pill-repeat', { tabindex: '-1' })],
        id: 'mini-pill',
      },
      {
        attrs: { 'data-arrow-hint-scope': 'pill', 'data-player-transport': 'true' },
        children: [
          button('transport-prev', { tabindex: '-1' }),
          button('transport-play', { 'data-arrow-group-entry': 'true', tabindex: '-1' }),
          button('transport-next', { tabindex: '-1' }),
        ],
        id: 'transport',
      },
      { attrs: { role: 'tablist' }, children: [tab('tab-listen', true)], id: 'tabbar' },
    ])
    const plan = resolveCyclePlan(env.root)
    expect(plan.pill).toBe(env.getNode('mini-pill'))
    expect(plan.stops.map(stop => `${stop.kind}:${(stop.node as FakeNode).id}`)).toEqual([
      'screen:section-1',
      'screen:card-1',
      'tabbar:tab-listen',
      'pill:transport-play',
      'back:back',
      'cluster:tour',
    ])

    const forward = env.walk('section-1', 6)
    expect(forward.sequence).toEqual([
      'section-1',
      'card-1',
      'tab-listen',
      'transport-play',
      'back',
      'tour',
      'section-1',
    ])

    env.getNode('back').focus()
    env.tabStep(true)
    expect(env.getActive()?.id).toBe('transport-play')
  })

  test('merged compact: transport play stays out of screen stops and the cycle follows content → tab → pill → search', () => {
    const env = setupCycle([
      { attrs: {}, children: [button('card')], id: 'content' },
      {
        attrs: { 'data-arrow-hint': 'pill', role: 'link', tabindex: '-1' },
        children: [button('pill-expand', { tabindex: '-1' })],
        id: 'mini-pill',
        rect: { height: 48, left: 91, top: 771, width: 208 },
      },
      {
        attrs: { 'data-arrow-hint-scope': 'pill', 'data-player-transport': 'true' },
        children: [
          {
            ...button('transport-play', { 'data-arrow-group-entry': 'true' }),
            rect: { height: 48, left: 110, top: 771, width: 48 },
          },
        ],
        id: 'transport',
      },
      mergedTabbarSpec('tab-listen', 'Слушать'),
    ])
    const plan = resolveCyclePlan(env.root)
    expect(plan.stops.map(stop => `${stop.kind}:${(stop.node as FakeNode).id}`)).toEqual([
      'screen:card',
      'tabbar:tab-listen',
      'pill:transport-play',
      'search:search-circle',
    ])

    const { sequence } = env.walk('card', 4)
    expect(sequence).toEqual(['card', 'tab-listen', 'transport-play', 'search-circle', 'card'])
  })

  test('Shift+Tab from the cluster enters the remembered pill button', () => {
    const env = setupCycle(listenPillSpecs, listenPillSpec)
    env.getNode('mini-pill').focus()
    env.tabStep()
    env.pressArrow('ArrowRight')
    expect(env.getActive()?.id).toBe('pill-button-2')

    env.getNode('refresh').focus()
    env.tabStep(true)
    expect(env.getActive()?.id).toBe('pill-button-2')
  })

  test('Tab from a roved tab member exits the tab bar to the pill like the active tab', () => {
    const env = setupCycle(listenPillSpecs, listenPillSpec)

    env.getNode('tab-read').focus()
    env.tabStep()
    expect(env.getActive()?.id).toBe('mini-pill')

    env.getNode('tab-search-pill').focus()
    env.tabStep()
    expect(env.getActive()?.id).toBe('mini-pill')
  })

  test('Shift+Tab from a roved tab member enters the previous content stop', () => {
    const env = setupCycle(listenPillSpecs, listenPillSpec)

    env.getNode('tab-read').focus()
    env.tabStep(true)
    expect(env.getActive()?.id).toBe('card-2')
  })

  test('search: Tab from a roved routed tab wraps to the page top', () => {
    const env = setupCycle([
      {
        attrs: { 'data-testid': 'search-field-row' },
        children: [button('search-input'), button('cancel')],
        id: 'field-row',
      },
      { attrs: {}, children: [button('category'), button('result-row')], id: 'results' },
      button('mini-play'),
      {
        attrs: { role: 'tablist' },
        children: [tab('tab-listen', false), tab('tab-search-slot', true)],
        id: 'tabbar',
      },
    ])
    env.getNode('tab-listen').focus()
    env.getNode('tab-listen').attrs.tabindex = '-1'

    env.tabStep()
    expect(env.getActive()?.id).toBe('search-input')
  })

  test('pill entry remembers the last focused button across Tab-away and Tab-back', () => {
    const env = setupCycle(listenPillSpecs, listenPillSpec)
    env.getNode('mini-pill').focus()

    env.tabStep()
    expect(env.getActive()?.id).toBe('pill-button-1')
    env.pressArrow('ArrowRight')
    expect(env.getActive()?.id).toBe('pill-button-2')
    env.tabStep()
    expect(env.getActive()?.id).toBe('refresh')
    expect(env.getActive()?.id).not.toBe('<body>')
    env.tabStep(true)
    expect(env.getActive()?.id).toBe('pill-button-2')
    env.tabStep(true)
    expect(env.getActive()?.id).toBe('mini-pill')
    env.tabStep()
    expect(env.getActive()?.id).toBe('pill-button-2')
    expect(env.getActive()?.id).not.toBe('<body>')
  })

  test('list Tab exit lands an excluded footer inside the container before the next control', () => {
    const env = setupCycle([
      {
        attrs: { 'data-list-focus': 'true' },
        children: [
          button('list-row'),
          {
            attrs: { 'data-list-focus-exclude': 'true' },
            children: [button('create-row')],
            id: 'create-footer',
          },
        ],
        id: 'list',
      },
      button('after'),
    ])

    expect(findAdjacentTabbableOutside(env.root, env.getNode('list'), 'next')).toBe(
      env.getNode('create-row'),
    )
  })

  test('list Tab exit ignores excluded chrome before the rows and lands after the container', () => {
    const env = setupCycle([
      {
        attrs: { 'data-list-focus': 'true' },
        children: [
          {
            attrs: { 'data-list-focus-exclude': 'true' },
            children: [button('favorite')],
            id: 'chrome',
          },
          button('list-row'),
        ],
        id: 'list',
      },
      button('after'),
    ])

    expect(findAdjacentTabbableOutside(env.root, env.getNode('list'), 'next')).toBe(
      env.getNode('after'),
    )
  })

  test('Tab from an excluded footer follows the page cycle to the next stop', () => {
    const env = setupCycle([
      {
        attrs: { 'data-list-focus': 'true' },
        children: [
          button('list-row'),
          {
            attrs: { 'data-list-focus-exclude': 'true' },
            children: [button('create-row')],
            id: 'create-footer',
          },
        ],
        id: 'list',
      },
      button('after'),
    ])
    env.getNode('create-row').focus()

    const { event, handled } = env.pressTab(false, env.getNode('create-row'))

    expect(handled).toBe(true)
    expect(event.preventDefault).toHaveBeenCalled()
    expect(env.getActive()?.id).toBe('after')
  })

  test('Tab inside an open menu is left to the browser (no cycle interception)', () => {
    const env = setupCycle([
      button('page-item'),
      { attrs: {}, children: [button('menu-item')], id: 'menu' },
    ])
    env.getNode('menu').attrs.role = 'menu'
    env.getNode('menu-item').focus()

    const { event, handled } = env.pressTab(false, env.getNode('menu-item'))

    expect(handled).toBe(false)
    expect(event.preventDefault).not.toHaveBeenCalled()
  })

  test('Shift+Tab from an unentered list header control wraps to the cluster lead', () => {
    const env = setupCycle([
      {
        attrs: { 'data-list-focus': 'true' },
        children: [button('list-header')],
        id: 'list',
      },
      {
        attrs: { 'data-testid': 'playlist-actions-island' },
        children: [button('island-menu')],
        id: 'actions-island',
      },
      button('mini-play'),
    ])
    env.getNode('list-header').focus()

    env.tabStep(true)
    expect(env.getActive()?.id).toBe('island-menu')
  })

  test('Tab inside a roving list is left to the list handler (no cycle interception)', () => {
    const env = setupCycle([
      button('page-item'),
      {
        attrs: { 'data-list-focus': 'true', 'data-list-focus-entered': 'true' },
        children: [button('list-row')],
        id: 'list',
      },
    ])
    env.getNode('list-row').focus()

    const { event, handled } = env.pressTab(false, env.getNode('list-row'))

    expect(handled).toBe(false)
    expect(event.preventDefault).not.toHaveBeenCalled()
  })

  const stackHeaderSpecs = (): FakeNodeSpec[] => [
    {
      attrs: {},
      children: [
        button('back', { 'aria-label': 'Назад' }),
        button('tour', { 'aria-label': 'Онбординг и помощь' }),
      ],
      id: 'header',
    },
    {
      attrs: { 'data-list-focus': 'true' },
      children: [
        {
          attrs: { 'data-list-focus-stop': 'true', role: 'link', tabindex: '0' },
          id: 'row-1',
        },
        {
          attrs: { 'data-list-focus-stop': 'true', role: 'link', tabindex: '-1' },
          id: 'row-2',
        },
      ],
      id: 'list',
    },
    {
      attrs: { role: 'link', tabindex: '0' },
      children: [
        button('pill-button-1', { tabindex: '-1' }),
        button('pill-button-2', { tabindex: '-1' }),
      ],
      id: 'mini-pill',
    },
    {
      attrs: { role: 'tablist' },
      children: [tab('tab-listen', true), tab('tab-read', false)],
      id: 'tabbar',
    },
  ]
  const stackPill: PillSpec = {
    container: 'mini-pill',
    members: ['pill-button-1', 'pill-button-2'],
  }

  test('stack header: Tab from the tab bar enters the pill, then back, tour, and wraps to the list', () => {
    const env = setupCycle(stackHeaderSpecs(), stackPill)
    expect(findTabCycleClusterLead(env.root)).toBe(env.getNode('tour'))
    expect(findTabCycleClusterLast(env.root)).toBe(env.getNode('tour'))
    env.getNode('tab-listen').focus()

    env.tabStep()
    expect(env.getActive()?.id).toBe('mini-pill')
    env.tabStep()
    expect(env.getActive()?.id).toBe('pill-button-1')
    env.tabStep()
    expect(env.getActive()?.id).toBe('back')
    env.tabStep()
    expect(env.getActive()?.id).toBe('tour')
    env.tabStep()
    expect(env.getActive()?.id).toBe('row-1')
  })

  test('stack header: right-cluster controls follow the tour button in order', () => {
    const specs: FakeNodeSpec[] = [
      {
        attrs: {},
        children: [
          button('back', { 'aria-label': 'Назад' }),
          {
            attrs: { 'data-testid': 'header-cluster' },
            children: [
              button('tour', { 'aria-label': 'Онбординг и помощь' }),
              button('save', { 'aria-label': 'Сохранить изменения' }),
              button('delete', { 'aria-label': 'Удалить плейлист' }),
            ],
            id: 'cluster',
          },
        ],
        id: 'header',
      },
      {
        attrs: { 'data-list-focus': 'true' },
        children: [
          { attrs: { 'data-list-focus-stop': 'true', role: 'link', tabindex: '0' }, id: 'row-1' },
        ],
        id: 'list',
      },
      {
        attrs: { role: 'tablist' },
        children: [tab('tab-listen', true)],
        id: 'tabbar',
      },
    ]
    const env = setupCycle(specs)
    expect(findTabCycleClusterLead(env.root)).toBe(env.getNode('tour'))
    expect(findTabCycleClusterLast(env.root)).toBe(env.getNode('delete'))
    env.getNode('tab-listen').focus()
    env.tabStep()
    expect(env.getActive()?.id).toBe('back')
    env.tabStep()
    expect(env.getActive()?.id).toBe('tour')
    env.tabStep()
    expect(env.getActive()?.id).toBe('save')
    env.tabStep()
    expect(env.getActive()?.id).toBe('delete')
    env.tabStep()
    expect(env.getActive()?.id).toBe('row-1')
  })

  test('stack header: the offline caching switch is a cluster stop in the page cycle', () => {
    const specs: FakeNodeSpec[] = [
      {
        attrs: {},
        children: [
          button('back', { 'aria-label': 'Назад' }),
          {
            attrs: { 'data-testid': 'header-cluster' },
            children: [
              button('tour', { 'aria-label': 'Онбординг и помощь' }),
              { attrs: { role: 'switch', tabindex: '0' }, id: 'switch' },
              button('menu', { 'aria-label': 'Меню офлайн-библиотеки' }),
            ],
            id: 'cluster',
          },
        ],
        id: 'header',
      },
      {
        attrs: { 'data-list-focus': 'true' },
        children: [
          { attrs: { 'data-list-focus-stop': 'true', role: 'link', tabindex: '0' }, id: 'row-1' },
        ],
        id: 'list',
      },
      {
        attrs: { role: 'tablist' },
        children: [tab('tab-listen', true)],
        id: 'tabbar',
      },
    ]
    const env = setupCycle(specs)

    expect(findTabCycleClusterLast(env.root)).toBe(env.getNode('menu'))
    env.getNode('tab-listen').focus()
    env.tabStep()
    expect(env.getActive()?.id).toBe('back')
    env.tabStep()
    expect(env.getActive()?.id).toBe('tour')
    env.tabStep()
    expect(env.getActive()?.id).toBe('switch')
    env.tabStep()
    expect(env.getActive()?.id).toBe('menu')
  })

  test('stack header: forward and reverse cycles walk list → tab bar → pill → back → tour', () => {
    const env = setupCycle(stackHeaderSpecs(), stackPill)

    const forward = env.walk('back', 7)
    expect(forward.sequence).toEqual([
      'back',
      'tour',
      'row-1',
      'tab-listen',
      'mini-pill',
      'pill-button-1',
      'back',
      'tour',
    ])

    const backward = env.walk('back', 6, true)
    expect(backward.sequence).toEqual([
      'back',
      'pill-button-1',
      'mini-pill',
      'tab-listen',
      'row-1',
      'tour',
      'back',
    ])
  })

  test('Tab from the last cluster control enters the remembered list row', () => {
    const env = setupCycle(stackHeaderSpecs(), stackPill)
    const list = env.getNode('list')
    const remembered = env.getNode('row-2')
    cleanups.push(
      registerRegionEntry({
        focusEntry: () => focusDomNodeVerified(remembered),
        getAnchor: () => list,
        kind: 'list',
      }),
    )
    env.getNode('tour').focus()

    env.tabStep()

    expect(env.getActive()?.id).toBe('row-2')
  })

  test('listen: tab bar wraps to the cluster lead, walks refresh → shield → tour → sliders → tab bar → pill', () => {
    const env = setupCycle(listenShieldPillSpecs(), listenPillSpec)
    expect(findTabCycleClusterLead(env.root)).toBe(env.getNode('refresh'))
    expect(findTabCycleClusterLast(env.root)).toBe(env.getNode('tour'))

    const { sequence } = env.walk('tab-listen', 10)

    expect(sequence).toEqual([
      'tab-listen',
      'mini-pill',
      'pill-button-1',
      'refresh',
      'shield',
      'tour',
      'section-1',
      'tab-listen',
      'mini-pill',
      'pill-button-1',
      'refresh',
    ])
    expect(sequence).not.toContain('<body>')
  })

  test('listen: Shift+Tab walks refresh → pill → island → region → tour → shield → refresh', () => {
    const env = setupCycle(listenShieldPillSpecs(), listenPillSpec)

    const { sequence } = env.walk('refresh', 7, true)

    expect(sequence).toEqual([
      'refresh',
      'pill-button-1',
      'mini-pill',
      'section-1',
      'tour',
      'shield',
      'refresh',
      'pill-button-1',
    ])
  })

  test('Tab from the last cluster control enters the remembered slider entry', () => {
    const env = setupCycle(listenPillSpecs, listenPillSpec)
    rememberSliderRegionEntry(env.getNode('card-2'))
    env.getNode('tour').focus()

    env.tabStep()

    expect(env.getActive()?.id).toBe('card-2')
  })

  test('Tab from the last cluster control with stale slider memory falls back to the first header', () => {
    const env = setupCycle(listenPillSpecs, listenPillSpec)
    const otherDom = createFakeTabCycleDom([
      {
        attrs: { 'data-testid': 'slider-root' },
        children: [button('stale-title', { 'data-testid': 'slider-title-button' })],
        id: 'other-root',
      },
    ])
    rememberSliderRegionEntry(otherDom.getNode('stale-title'))
    env.getNode('tour').focus()

    env.tabStep()

    expect(env.getActive()?.id).toBe('section-1')
  })

  test('pill Shift+Tab enters the remembered row of the list region', () => {
    const env = setupCycle(stackHeaderSpecs(), stackPill)
    const list = env.getNode('list')
    const remembered = env.getNode('row-2')
    cleanups.push(
      registerRegionEntry({
        focusEntry: () => focusDomNodeVerified(remembered),
        getAnchor: () => list,
        kind: 'list',
      }),
    )
    env.getNode('mini-pill').focus()

    env.tabStep(true)

    expect(env.getActive()?.id).toBe('row-2')
  })

  test('stale list memory from another screen falls back to the first row', () => {
    const env = setupCycle(stackHeaderSpecs(), stackPill)
    const otherDom = createFakeTabCycleDom([button('stale-row', { tabindex: '0' })])
    const stale = otherDom.getNode('stale-row')
    const list = env.getNode('list')
    cleanups.push(
      registerRegionEntry({
        focusEntry: () =>
          focusDomNodeVerified(stale) || focusDomNodeVerified(firstRenderedFocusable(list)),
        getAnchor: () => list,
        kind: 'list',
      }),
    )
    env.getNode('mini-pill').focus()

    env.tabStep(true)

    expect(env.getActive()?.id).toBe('row-1')
  })

  test('stale slider memory from another screen falls back to the first slider header', () => {
    const env = setupCycle(listenPillSpecs, listenPillSpec)
    const otherDom = createFakeTabCycleDom([
      {
        attrs: { 'data-testid': 'slider-root' },
        children: [button('stale-title', { 'data-testid': 'slider-title-button' })],
        id: 'other-root',
      },
    ])
    rememberSliderRegionEntry(otherDom.getNode('stale-title'))
    env.getNode('mini-pill').focus()

    env.tabStep(true)

    expect(env.getActive()?.id).toBe('section-1')
  })

  const searchEmptySpecs = (): FakeNodeSpec[] => [
    {
      attrs: { inert: '' },
      children: [button('inactive-slider')],
      id: 'inactive-screen',
    },
    {
      attrs: { 'data-testid': 'search-field-row' },
      children: [{ attrs: {}, id: 'search-input', tag: 'input' }, button('voice')],
      id: 'field-row',
    },
    button('scope-listen'),
    button('scope-read'),
    {
      attrs: { 'aria-hidden': 'true' },
      children: [button('group-sermons'), button('group-playlists')],
      id: 'group-tabs',
    },
    {
      attrs: { role: 'link', tabindex: '0' },
      children: [button('pill-button-1', { tabindex: '-1' })],
      id: 'mini-pill',
    },
    {
      attrs: { role: 'tablist' },
      children: [tab('tab-listen', false), tab('tab-search-slot', true)],
      id: 'tabbar',
    },
  ]
  const searchEmptyPill: PillSpec = { container: 'mini-pill', members: ['pill-button-1'] }

  test('search empty state: forward and reverse cycles stay on the page with the pill', () => {
    const env = setupCycle(searchEmptySpecs(), searchEmptyPill)

    expect(findTabCycleTabbables(env.root).map(node => (node as FakeNode).id)).toEqual([
      'search-input',
      'voice',
      'scope-listen',
      'scope-read',
      'mini-pill',
      'tab-search-slot',
    ])

    const forward = env.walk('search-input', 8)
    expect(forward.sequence).toEqual([
      'search-input',
      'voice',
      'scope-listen',
      'scope-read',
      'tab-search-slot',
      'mini-pill',
      'pill-button-1',
      'search-input',
      'voice',
    ])
    expect(forward.sequence).not.toContain('<body>')

    const reverse = env.walk('search-input', 8, true)
    expect(reverse.sequence).toEqual([
      'search-input',
      'pill-button-1',
      'mini-pill',
      'tab-search-slot',
      'scope-read',
      'scope-listen',
      'voice',
      'search-input',
      'pill-button-1',
    ])
    expect(reverse.sequence).not.toContain('<body>')
  })

  test('search empty state without a pill: tab bar wraps to the input and Shift+Tab wraps back', () => {
    const env = setupCycle(searchEmptySpecs().filter(spec => spec.id !== 'mini-pill'))

    const forward = env.walk('search-input', 5)
    expect(forward.sequence).toEqual([
      'search-input',
      'voice',
      'scope-listen',
      'scope-read',
      'tab-search-slot',
      'search-input',
    ])

    const reverse = env.walk('search-input', 5, true)
    expect(reverse.sequence).toEqual([
      'search-input',
      'tab-search-slot',
      'scope-read',
      'scope-listen',
      'voice',
      'search-input',
    ])
    expect(reverse.sequence).not.toContain('<body>')
  })

  test('inactive screens and aria-hidden categories stay out of the cycle', () => {
    const env = setupCycle(searchEmptySpecs().filter(spec => spec.id !== 'mini-pill'))
    const plan = resolveCyclePlan(env.root)

    expect(plan.screenNodes.map(node => (node as FakeNode).id)).toEqual([
      'search-input',
      'voice',
      'scope-listen',
      'scope-read',
    ])
    expect(findTabCycleTabbables(env.root).map(node => (node as FakeNode).id)).not.toContain(
      'inactive-slider',
    )
    expect(findTabCycleTabbables(env.root).map(node => (node as FakeNode).id)).not.toContain(
      'group-sermons',
    )
  })

  test('list region ignores nested non-roving controls and exits to the cycle neighbours', () => {
    const env = setupCycle([
      button('search-open'),
      {
        attrs: { 'data-list-focus': 'true', 'data-list-focus-entered': 'true' },
        children: [
          {
            attrs: { 'data-list-focus-stop': 'true', role: 'link', tabindex: '0' },
            children: [button('favorite-1')],
            id: 'row-1',
          },
          {
            attrs: { 'data-list-focus-stop': 'true', role: 'link', tabindex: '-1' },
            children: [button('favorite-2')],
            id: 'row-2',
          },
        ],
        id: 'list',
      },
      button('after'),
    ])
    const plan = resolveCyclePlan(env.root)

    expect(plan.screenNodes.map(node => (node as FakeNode).id)).toEqual([
      'search-open',
      'row-1',
      'after',
    ])
    expect(focusCycleExitFromList(env.root, env.getNode('list'), false)).toBe(true)
    expect(env.getActive()?.id).toBe('after')
    env.getNode('row-1').focus()
    expect(focusCycleExitFromList(env.root, env.getNode('list'), true)).toBe(true)
    expect(env.getActive()?.id).toBe('search-open')
  })

  const fullscreenPlayerSpecs = (playlistHidden: boolean, historyShown = false): FakeNodeSpec[] => {
    const queueHidden = historyShown

    return [
      // The covered page stays mounted under the expanded player; none of its
      // controls may join the player cycle.
      button('page-tour', { 'aria-label': 'Онбординг и помощь' }),
      {
        attrs: { 'data-testid': 'slider-root' },
        children: [button('page-card')],
        id: 'page-slider',
      },
      {
        attrs: { 'data-fullscreen-player': 'true' },
        children: [
          button('fs-collapse', { 'aria-label': 'Свернуть плеер' }),
          button('fs-tour', { 'aria-label': 'Онбординг и помощь' }),
          {
            attrs: {},
            children: [
              {
                attrs: historyShown ? {} : { 'aria-hidden': 'true' },
                children: [
                  button('fs-history-queue', { 'aria-label': 'Вернуться к очереди' }),
                  button('fs-history-clear', { 'aria-label': 'Очистить историю' }),
                  {
                    attrs: { 'data-list-focus-stop': 'true', role: 'link', tabindex: '0' },
                    id: 'fs-history-row',
                  },
                ],
                id: 'fs-history',
              },
              {
                attrs: queueHidden ? { 'aria-hidden': 'true' } : {},
                children: [
                  button('fs-favorite'),
                  button('fs-add'),
                  {
                    attrs: playlistHidden ? { 'aria-hidden': 'true' } : {},
                    children: [
                      button('fs-history-open', { 'aria-label': 'Открыть историю прослушивания' }),
                      button('fs-playlist-menu'),
                      {
                        attrs: { 'data-list-focus-stop': 'true', role: 'link', tabindex: '0' },
                        id: 'fs-row',
                      },
                    ],
                    id: 'fs-playlist',
                  },
                ],
                id: 'fs-queue-page',
              },
            ],
            id: 'fs-middle',
          },
          {
            attrs: {},
            children: [
              { attrs: { role: 'slider', tabindex: '0' }, id: 'fs-progress' },
              button('fs-duration'),
              button('fs-prev'),
              button('fs-play'),
              button('fs-next'),
              button('fs-repeat'),
              button('fs-playlist-toggle'),
              button('fs-menu', { 'aria-label': 'Меню плеера' }),
            ],
            id: 'fs-controls',
          },
        ],
        id: 'fs-player',
      },
      button('page-pill'),
      { attrs: { role: 'tablist' }, children: [tab('tab-listen', true)], id: 'tabbar' },
    ]
  }

  const ids = (nodes: unknown[]): string[] => nodes.map(node => (node as FakeNode).id)

  test('fullscreen player: scoped stop plan wraps sermon menu ↔ collapse without the covered page', () => {
    const env = setupCycle(fullscreenPlayerSpecs(true))
    const plan = resolveCyclePlan(env.root)

    expect(ids(plan.stops.map(stop => stop.node))).toEqual([
      'fs-collapse',
      'fs-tour',
      'fs-favorite',
      'fs-add',
      'fs-progress',
      'fs-duration',
      'fs-prev',
      'fs-play',
      'fs-next',
      'fs-repeat',
      'fs-playlist-toggle',
      'fs-menu',
    ])
    expect(ids(plan.stops.map(stop => stop.node))).not.toContain('page-card')
    expect(plan.pill).toBeNull()
    expect(plan.tabbar).toBeNull()

    const forward = env.walk('fs-menu', 12)
    expect(forward.sequence).toEqual([
      'fs-menu',
      'fs-collapse',
      'fs-tour',
      'fs-favorite',
      'fs-add',
      'fs-progress',
      'fs-duration',
      'fs-prev',
      'fs-play',
      'fs-next',
      'fs-repeat',
      'fs-playlist-toggle',
      'fs-menu',
    ])
    expect(forward.sequence).not.toContain('<body>')

    const reverse = env.walk('fs-collapse', 12, true)
    expect(reverse.sequence).toEqual([
      'fs-collapse',
      'fs-menu',
      'fs-playlist-toggle',
      'fs-repeat',
      'fs-next',
      'fs-play',
      'fs-prev',
      'fs-duration',
      'fs-progress',
      'fs-add',
      'fs-favorite',
      'fs-tour',
      'fs-collapse',
    ])
    expect(reverse.sequence).not.toContain('<body>')
  })

  test('fullscreen player: the hidden playlist stays completely out of the cycle', () => {
    const env = setupCycle(fullscreenPlayerSpecs(true))
    const plan = resolveCyclePlan(env.root)
    const stopIds = ids(plan.stops.map(stop => stop.node))

    expect(stopIds).not.toContain('fs-row')
    expect(stopIds).not.toContain('fs-playlist-menu')
    expect(ids(findTabCycleTabbables(env.root))).not.toContain('fs-row')
    const { sequence } = env.walk('fs-collapse', 12)
    expect(sequence).not.toContain('fs-row')
    expect(sequence).not.toContain('fs-playlist-menu')
  })

  test('fullscreen player: a shown playlist rejoins the cycle in DOM order', () => {
    const env = setupCycle(fullscreenPlayerSpecs(false))
    const plan = resolveCyclePlan(env.root)

    expect(ids(plan.stops.map(stop => stop.node))).toEqual([
      'fs-collapse',
      'fs-tour',
      'fs-favorite',
      'fs-add',
      'fs-history-open',
      'fs-playlist-menu',
      'fs-row',
      'fs-progress',
      'fs-duration',
      'fs-prev',
      'fs-play',
      'fs-next',
      'fs-repeat',
      'fs-playlist-toggle',
      'fs-menu',
    ])
    const { sequence } = env.walk('fs-row', 3)
    expect(sequence).toEqual(['fs-row', 'fs-progress', 'fs-duration', 'fs-prev'])
  })

  test('fullscreen player: the history page joins the cycle in DOM order when shown', () => {
    const env = setupCycle(fullscreenPlayerSpecs(false, true))
    const plan = resolveCyclePlan(env.root)

    expect(ids(plan.stops.map(stop => stop.node))).toEqual([
      'fs-collapse',
      'fs-tour',
      'fs-history-queue',
      'fs-history-clear',
      'fs-history-row',
      'fs-progress',
      'fs-duration',
      'fs-prev',
      'fs-play',
      'fs-next',
      'fs-repeat',
      'fs-playlist-toggle',
      'fs-menu',
    ])
    expect(ids(plan.stops.map(stop => stop.node))).not.toContain('fs-favorite')
    expect(ids(plan.stops.map(stop => stop.node))).not.toContain('fs-row')
  })

  // Wide layout: the cover stays mounted and the queue is a sibling right-hand
  // panel rendered AFTER the controls, so the panel's nodes trail the controls
  // in DOM order (cover → controls → panel).
  const fullscreenPlayerWideSpecs = (panelOpen: boolean): FakeNodeSpec[] => [
    button('page-tour', { 'aria-label': 'Онбординг и помощь' }),
    {
      attrs: { 'data-testid': 'slider-root' },
      children: [button('page-card')],
      id: 'page-slider',
    },
    {
      attrs: { 'data-player-transport': 'true' },
      children: [button('t-prev'), button('t-play'), button('t-next')],
      id: 'fs-transport',
    },
    {
      attrs: { 'data-fullscreen-player': 'true' },
      children: [
        button('fs-collapse', { 'aria-label': 'Свернуть плеер' }),
        button('fs-tour', { 'aria-label': 'Онбординг и помощь' }),
        {
          attrs: {},
          children: [button('fs-favorite'), button('fs-add')],
          id: 'fs-cover',
        },
        {
          attrs: {},
          children: [
            { attrs: { role: 'slider', tabindex: '0' }, id: 'fs-progress' },
            button('fs-duration'),
            {
              attrs: { 'data-player-actions': 'true' },
              children: [
                button('fs-repeat'),
                button('fs-playlist-toggle'),
                button('fs-menu', { 'aria-label': 'Меню плеера' }),
              ],
              id: 'fs-actions',
            },
          ],
          id: 'fs-controls',
        },
        {
          attrs: panelOpen ? {} : { 'aria-hidden': 'true' },
          children: [
            {
              attrs: {},
              children: [
                {
                  attrs: { 'aria-hidden': 'true' },
                  children: [
                    button('fs-history-back', { 'aria-label': 'Вернуться к очереди' }),
                    button('fs-history-clear', { 'aria-label': 'Очистить историю' }),
                    {
                      attrs: { 'data-list-focus-stop': 'true', role: 'link', tabindex: '0' },
                      id: 'fs-history-row',
                    },
                  ],
                  id: 'fs-history-page',
                },
                {
                  attrs: {},
                  children: [
                    {
                      attrs: { 'data-list-focus': 'true' },
                      children: [
                        button('fs-history-open', {
                          'aria-label': 'Открыть историю прослушивания',
                        }),
                        {
                          attrs: { 'data-list-focus-stop': 'true', role: 'link', tabindex: '0' },
                          children: [
                            button('fs-row-heart'),
                            button('fs-row-menu', {
                              'data-list-focus-stop': 'true',
                              tabindex: '-1',
                            }),
                          ],
                          id: 'fs-row-1',
                        },
                        {
                          attrs: { 'data-list-focus-stop': 'true', role: 'link', tabindex: '-1' },
                          children: [button('fs-row-heart-2')],
                          id: 'fs-row-2',
                        },
                      ],
                      id: 'fs-list',
                    },
                  ],
                  id: 'fs-queue-page',
                },
              ],
              id: 'fs-pager',
            },
          ],
          id: 'fs-wide-panel',
        },
      ],
      id: 'fs-player',
    },
    button('page-pill'),
    { attrs: { role: 'tablist' }, children: [tab('tab-listen', true)], id: 'tabbar' },
  ]

  test('wide fullscreen player: closed queue panel stays out of the cycle', () => {
    const env = setupCycle(fullscreenPlayerWideSpecs(false))
    const plan = resolveCyclePlan(env.root)

    expect(ids(plan.stops.map(stop => stop.node))).toEqual([
      'fs-collapse',
      'fs-tour',
      'fs-favorite',
      'fs-add',
      'fs-progress',
      'fs-duration',
      't-prev',
      't-play',
      't-next',
      'fs-repeat',
      'fs-playlist-toggle',
      'fs-menu',
    ])
    expect(ids(plan.stops.map(stop => stop.node))).not.toContain('fs-history-open')
    expect(ids(plan.stops.map(stop => stop.node))).not.toContain('fs-row-1')
    expect(ids(plan.stops.map(stop => stop.node))).not.toContain('fs-row-2')

    const { sequence } = env.walk('fs-menu', 3)
    expect(sequence).toEqual(['fs-menu', 'fs-collapse', 'fs-tour', 'fs-favorite'])
  })

  test('wide fullscreen player: the open queue panel joins the cycle after the controls', () => {
    const env = setupCycle(fullscreenPlayerWideSpecs(true))
    const plan = resolveCyclePlan(env.root)
    const stops = ids(plan.stops.map(stop => stop.node))

    // Order is the DOM contract: cover/controls first, right-hand panel after.
    expect(stops).toEqual([
      'fs-collapse',
      'fs-tour',
      'fs-favorite',
      'fs-add',
      'fs-progress',
      'fs-duration',
      't-prev',
      't-play',
      't-next',
      'fs-repeat',
      'fs-playlist-toggle',
      'fs-menu',
      'fs-history-open',
      'fs-row-1',
    ])
    expect(stops.indexOf('fs-history-open')).toBeGreaterThan(stops.indexOf('fs-menu'))

    // Roving-list extras and the hidden history page stay out; the open row and
    // the header band button are the panel's only stops.
    expect(stops).not.toContain('fs-row-heart')
    expect(stops).not.toContain('fs-row-menu')
    expect(stops).not.toContain('fs-row-heart-2')
    expect(stops).not.toContain('fs-row-2')
    expect(stops).not.toContain('fs-history-back')
    expect(stops).not.toContain('fs-history-clear')
    expect(stops).not.toContain('fs-history-row')

    const { sequence } = env.walk('fs-menu', 3)
    expect(sequence).toEqual(['fs-menu', 'fs-history-open', 'fs-row-1', 'fs-collapse'])
  })

  test('fullscreen player: Tab from the covered page or body re-enters the player edge', () => {
    const env = setupCycle(fullscreenPlayerSpecs(true))
    env.getNode('page-card').focus()

    const forward = env.pressTab(false, env.getNode('page-card'))
    expect(forward.handled).toBe(true)
    expect(forward.event.preventDefault).toHaveBeenCalled()
    expect(env.getActive()?.id).toBe('fs-collapse')

    env.getNode('page-card').focus()
    env.tabStep(true)
    expect(env.getActive()?.id).toBe('fs-menu')

    env.blur()
    const fromBody = env.pressTab(false, null)
    expect(fromBody.handled).toBe(true)
    expect(env.getActive()?.id).toBe('fs-collapse')
  })

  const mergedTabbarSpec = (visibleTabId: string, visibleLabel: string): FakeNodeSpec => ({
    attrs: { 'data-merged-bottom-bar': 'true', role: 'tablist' },
    children: [
      {
        attrs: { 'data-arrow-hint-content': 'tabbar' },
        children: [
          {
            attrs: {
              'aria-label': visibleLabel,
              'aria-selected': 'true',
              role: 'tab',
              tabindex: '0',
            },
            id: visibleTabId,
            rect: { height: 48, left: 36, top: 771, width: 48 },
          },
          {
            attrs: { 'aria-selected': 'false', role: 'tab', tabindex: '-1' },
            id: `${visibleTabId}-slot`,
            rect: { height: 48, left: 84, top: 771, width: 0 },
          },
        ],
        id: 'tabbar-content',
        rect: { height: 48, left: 36, top: 771, width: 48 },
      },
      {
        attrs: { 'aria-label': 'Поиск', role: 'tab', tabindex: '-1' },
        id: 'search-circle',
        rect: { height: 48, left: 306, top: 771, width: 48 },
      },
    ],
    id: 'tabbar',
    rect: { height: 93, left: 0, top: 751, width: 390 },
  })

  const mergedPillSpec = (): FakeNodeSpec => ({
    attrs: { role: 'link', tabindex: '0' },
    children: [button('pill-button-1', { tabindex: '-1' })],
    id: 'mini-pill',
    rect: { height: 48, left: 91, top: 771, width: 208 },
  })
  const mergedPill: PillSpec = { container: 'mini-pill', members: ['pill-button-1'] }

  const listSpec = (id: string, rows: string[]): FakeNodeSpec => ({
    attrs: { 'data-list-focus': 'true', 'data-list-focus-entered': 'true' },
    children: rows.map((rowId, index) => ({
      attrs: {
        'data-list-focus-stop': 'true',
        role: 'link',
        tabindex: index === 0 ? '0' : '-1',
      },
      id: rowId,
    })),
    id,
  })

  test('playlist-list merged: list exit lands the left tab circle and the cycle walks visual order', () => {
    const env = setupCycle(
      [
        button('back', { 'aria-label': 'Назад' }),
        button('help', { 'aria-label': 'Онбординг и помощь' }),
        listSpec('list', ['row-1', 'row-2']),
        mergedPillSpec(),
        mergedTabbarSpec('tab-listen', 'Слушать'),
      ],
      mergedPill,
      { listTabExit: true },
    )
    const plan = resolveCyclePlan(env.root)
    expect(plan.stops.map(stop => stop.kind)).toEqual([
      'screen',
      'tabbar',
      'pill',
      'search',
      'back',
      'cluster',
    ])

    const forward = env.walk('row-1', 7)
    expect(forward.sequence).toEqual([
      'row-1',
      'tab-listen',
      'mini-pill',
      'pill-button-1',
      'search-circle',
      'back',
      'help',
      'row-1',
    ])
    expect(forward.sequence).not.toContain('<body>')

    env.getNode('row-1').focus()
    expect(focusCycleExitFromList(env.root, env.getNode('list'), false)).toBe(true)
    expect(env.getActive()?.id).toBe('tab-listen')

    env.getNode('mini-pill').focus()
    expect(focusPreviousCycleStopFromPill(env.getNode('mini-pill'), env.root)).toBe(true)
    expect(env.getActive()?.id).toBe('tab-listen')

    const reverse = env.walk('row-1', 7, true)
    expect(reverse.sequence).toEqual([
      'row-1',
      'help',
      'back',
      'search-circle',
      'pill-button-1',
      'mini-pill',
      'tab-listen',
      'row-1',
    ])
    expect(reverse.sequence).not.toContain('<body>')
  })

  test('playlist merged: row exit lands the left tab circle and the hero header stays before the pill', () => {
    const env = setupCycle(
      [
        button('search-open', { 'aria-label': 'Открыть поиск' }),
        {
          attrs: { 'data-list-focus': 'true', 'data-list-focus-entered': 'true' },
          children: [
            button('offline', { 'aria-label': 'Добавить все в офлайн' }),
            button('play-all', { 'aria-label': 'Слушать плейлист' }),
            button('scroll-to-list', { 'aria-label': 'Показать список проповедей' }),
            {
              attrs: {
                'data-list-focus-stop': 'true',
                role: 'link',
                tabindex: '0',
              },
              id: 'row-1',
            },
            {
              attrs: {
                'data-list-focus-stop': 'true',
                role: 'link',
                tabindex: '-1',
              },
              id: 'row-2',
            },
          ],
          id: 'list',
        },
        mergedPillSpec(),
        button('back', { 'aria-label': 'Назад' }),
        {
          attrs: { 'data-testid': 'playlist-actions-island' },
          children: [
            button('tour', { 'aria-label': 'Онбординг и помощь' }),
            button('share', { 'aria-label': 'Поделиться плейлистом' }),
            button('menu', { 'aria-label': 'Меню плейлиста' }),
          ],
          id: 'actions-island',
        },
        mergedTabbarSpec('tab-listen', 'Слушать'),
      ],
      mergedPill,
      { listTabExit: true },
    )

    env.getNode('row-1').focus()
    expect(focusCycleExitFromList(env.root, env.getNode('list'), false)).toBe(true)
    expect(env.getActive()?.id).toBe('tab-listen')

    const forward = env.walk('row-1', 13)
    expect(forward.sequence).toEqual([
      'row-1',
      'tab-listen',
      'mini-pill',
      'pill-button-1',
      'search-circle',
      'back',
      'tour',
      'share',
      'menu',
      'search-open',
      'offline',
      'play-all',
      'scroll-to-list',
      'row-1',
    ])
    expect(forward.sequence).not.toContain('<body>')

    const reverse = env.walk('row-1', 13, true)
    expect(reverse.sequence).toEqual([
      'row-1',
      'scroll-to-list',
      'play-all',
      'offline',
      'search-open',
      'menu',
      'share',
      'tour',
      'back',
      'search-circle',
      'pill-button-1',
      'mini-pill',
      'tab-listen',
      'row-1',
    ])
    expect(reverse.sequence).not.toContain('<body>')
  })

  test('search results merged: content exits land the tab circle and the search circle wraps to the field', () => {
    const env = setupCycle(
      [
        {
          attrs: { 'data-testid': 'search-field-row' },
          children: [
            { attrs: { role: 'searchbox' }, id: 'search-input', tag: 'input' },
            button('clear', { 'aria-label': 'Очистить' }),
          ],
          id: 'field-row',
        },
        button('cat-sermons', { 'aria-label': 'Проповеди' }),
        button('cat-playlists', { 'aria-label': 'Плейлисты' }),
        button('cat-preachers', { 'aria-label': 'Проповедники' }),
        listSpec('results', ['row-1', 'row-2']),
        mergedPillSpec(),
        mergedTabbarSpec('tab-listen', 'Слушать'),
      ],
      mergedPill,
      { listTabExit: true },
    )
    const plan = resolveCyclePlan(env.root)
    expect(plan.stops.map(stop => stop.kind)).toEqual([
      'screen',
      'screen',
      'screen',
      'screen',
      'screen',
      'screen',
      'tabbar',
      'pill',
      'search',
    ])

    const forward = env.walk('search-input', 10)
    expect(forward.sequence).toEqual([
      'search-input',
      'clear',
      'cat-sermons',
      'cat-playlists',
      'cat-preachers',
      'row-1',
      'tab-listen',
      'mini-pill',
      'pill-button-1',
      'search-circle',
      'search-input',
    ])
    expect(forward.sequence).not.toContain('<body>')

    env.getNode('row-1').focus()
    expect(focusCycleExitFromList(env.root, env.getNode('results'), false)).toBe(true)
    expect(env.getActive()?.id).toBe('tab-listen')

    const reverse = env.walk('search-input', 10, true)
    expect(reverse.sequence).toEqual([
      'search-input',
      'search-circle',
      'pill-button-1',
      'mini-pill',
      'tab-listen',
      'row-1',
      'cat-preachers',
      'cat-playlists',
      'cat-sermons',
      'clear',
      'search-input',
    ])
    expect(reverse.sequence).not.toContain('<body>')
  })

  test('search empty merged: field wraps through the visual bottom line and back', () => {
    const env = setupCycle(
      [
        {
          attrs: { 'data-testid': 'search-field-row' },
          children: [{ attrs: {}, id: 'search-input', tag: 'input' }, button('voice')],
          id: 'field-row',
        },
        button('scope-listen'),
        button('scope-read'),
        mergedPillSpec(),
        mergedTabbarSpec('tab-listen', 'Слушать'),
      ],
      mergedPill,
    )

    const forward = env.walk('search-input', 8)
    expect(forward.sequence).toEqual([
      'search-input',
      'voice',
      'scope-listen',
      'scope-read',
      'tab-listen',
      'mini-pill',
      'pill-button-1',
      'search-circle',
      'search-input',
    ])
    expect(forward.sequence).not.toContain('<body>')

    const reverse = env.walk('search-input', 8, true)
    expect(reverse.sequence).toEqual([
      'search-input',
      'search-circle',
      'pill-button-1',
      'mini-pill',
      'tab-listen',
      'scope-read',
      'scope-listen',
      'voice',
      'search-input',
    ])
    expect(reverse.sequence).not.toContain('<body>')
  })

  test('more merged: menu list exits to the left tab circle and wraps through the cluster', () => {
    const env = setupCycle(
      [
        {
          attrs: { 'data-testid': 'screen-title-row' },
          children: [button('help', { 'aria-label': 'Онбординг и помощь' })],
          id: 'title-row',
        },
        listSpec('menu', ['item-1', 'item-2', 'item-3', 'item-4', 'item-5']),
        mergedPillSpec(),
        mergedTabbarSpec('tab-more', 'Ещё'),
      ],
      mergedPill,
      { listTabExit: true },
    )

    env.getNode('item-1').focus()
    expect(focusCycleExitFromList(env.root, env.getNode('menu'), false)).toBe(true)
    expect(env.getActive()?.id).toBe('tab-more')

    const forward = env.walk('item-1', 5)
    expect(forward.sequence).toEqual([
      'item-1',
      'tab-more',
      'mini-pill',
      'pill-button-1',
      'search-circle',
      'help',
    ])
    expect(forward.sequence).not.toContain('<body>')

    const reverse = env.walk('item-1', 5, true)
    expect(reverse.sequence).toEqual([
      'item-1',
      'help',
      'search-circle',
      'pill-button-1',
      'mini-pill',
      'tab-more',
    ])
    expect(reverse.sequence).not.toContain('<body>')
  })

  test('playlist-list merged without a pill: the bottom line keeps tab circle → search order', () => {
    const env = setupCycle(
      [
        button('back', { 'aria-label': 'Назад' }),
        button('help', { 'aria-label': 'Онбординг и помощь' }),
        listSpec('list', ['row-1']),
        mergedTabbarSpec('tab-listen', 'Слушать'),
      ],
      undefined,
      { listTabExit: true },
    )
    const plan = resolveCyclePlan(env.root)
    expect(plan.stops.map(stop => stop.kind)).toEqual([
      'screen',
      'tabbar',
      'search',
      'back',
      'cluster',
    ])

    const forward = env.walk('row-1', 5)
    expect(forward.sequence).toEqual([
      'row-1',
      'tab-listen',
      'search-circle',
      'back',
      'help',
      'row-1',
    ])

    const reverse = env.walk('row-1', 5, true)
    expect(reverse.sequence).toEqual([
      'row-1',
      'help',
      'back',
      'search-circle',
      'tab-listen',
      'row-1',
    ])
  })

  test('plain page merged: content exits to the left tab circle and the cluster wraps to content', () => {
    const env = setupCycle(
      [
        button('action-a'),
        button('action-b'),
        button('help', { 'aria-label': 'Онбординг и помощь' }),
        mergedPillSpec(),
        mergedTabbarSpec('tab-listen', 'Слушать'),
      ],
      mergedPill,
    )

    const { sequence } = env.walk('action-a', 7)
    expect(sequence).toEqual([
      'action-a',
      'action-b',
      'tab-listen',
      'mini-pill',
      'pill-button-1',
      'search-circle',
      'help',
      'action-a',
    ])
    expect(sequence).not.toContain('<body>')
  })

  test('playlist-list compact expanded: the same DOM without the merged marker keeps tab bar → pill → back', () => {
    const env = setupCycle(
      [
        button('back', { 'aria-label': 'Назад' }),
        button('help', { 'aria-label': 'Онбординг и помощь' }),
        listSpec('list', ['row-1']),
        mergedPillSpec(),
        { attrs: { role: 'tablist' }, children: [tab('tab-listen', true)], id: 'tabbar' },
      ],
      mergedPill,
      { listTabExit: true },
    )
    const plan = resolveCyclePlan(env.root)
    expect(plan.stops.map(stop => stop.kind)).toEqual([
      'screen',
      'tabbar',
      'pill',
      'back',
      'cluster',
    ])

    const { sequence } = env.walk('row-1', 6)
    expect(sequence).toEqual([
      'row-1',
      'tab-listen',
      'mini-pill',
      'pill-button-1',
      'back',
      'help',
      'row-1',
    ])
  })

  test('playlist-list compact expanded: Tab from the page top walks content → tab bar → pill → back → tour', () => {
    const env = setupCycle(
      [
        button('back', { 'aria-label': 'Назад' }),
        button('help', { 'aria-label': 'Онбординг и помощь' }),
        listSpec('list', ['row-1']),
        mergedPillSpec(),
        { attrs: { role: 'tablist' }, children: [tab('tab-listen', true)], id: 'tabbar' },
      ],
      mergedPill,
      { listTabExit: true },
    )

    env.blur()
    const fromBody = env.pressTab(false, null)
    expect(fromBody.handled).toBe(true)
    expect(fromBody.event.preventDefault).toHaveBeenCalled()
    const forward = [env.getActive()?.id ?? '<body>']
    for (let step = 0; step < 6; step += 1) {
      env.tabStep(false)
      forward.push(env.getActive()?.id ?? '<body>')
    }
    expect(forward).toEqual([
      'row-1',
      'tab-listen',
      'mini-pill',
      'pill-button-1',
      'back',
      'help',
      'row-1',
    ])
    expect(forward).not.toContain('<body>')

    env.blur()
    const fromBodyBack = env.pressTab(true, null)
    expect(fromBodyBack.handled).toBe(true)
    const reverse = [env.getActive()?.id ?? '<body>']
    for (let step = 0; step < 6; step += 1) {
      env.tabStep(true)
      reverse.push(env.getActive()?.id ?? '<body>')
    }
    expect(reverse).toEqual([
      'help',
      'back',
      'pill-button-1',
      'mini-pill',
      'tab-listen',
      'row-1',
      'help',
    ])
    expect(reverse).not.toContain('<body>')
  })

  test('playlist-list wide: the canonical cycle orders tab bar → pill → back → tour and mirrors in reverse', () => {
    const env = setupCycle(
      [
        button('back', { 'aria-label': 'Назад' }),
        button('help', { 'aria-label': 'Онбординг и помощь' }),
        listSpec('list', ['row-1']),
        mergedPillSpec(),
        {
          attrs: { 'data-wide-tabbar': 'true', role: 'tablist' },
          children: [
            tab('tab-listen', true),
            tab('tab-read', false),
            tab('tab-more', false),
            tab('tab-search-slot', false),
          ],
          id: 'tabbar',
        },
      ],
      mergedPill,
      { listTabExit: true },
    )
    expect(resolveCyclePlan(env.root).stops.map(stop => stop.kind)).toEqual([
      'screen',
      'tabbar',
      'pill',
      'back',
      'cluster',
    ])

    env.blur()
    expect(env.pressTab(false, null).handled).toBe(true)
    const forward = [env.getActive()?.id ?? '<body>']
    for (let step = 0; step < 6; step += 1) {
      env.tabStep(false)
      forward.push(env.getActive()?.id ?? '<body>')
    }
    expect(forward).toEqual([
      'row-1',
      'tab-listen',
      'mini-pill',
      'pill-button-1',
      'back',
      'help',
      'row-1',
    ])
    expect(forward).not.toContain('<body>')

    env.blur()
    expect(env.pressTab(true, null).handled).toBe(true)
    const reverse = [env.getActive()?.id ?? '<body>']
    for (let step = 0; step < 6; step += 1) {
      env.tabStep(true)
      reverse.push(env.getActive()?.id ?? '<body>')
    }
    expect(reverse).toEqual([
      'help',
      'back',
      'pill-button-1',
      'mini-pill',
      'tab-listen',
      'row-1',
      'help',
    ])
    expect(reverse).not.toContain('<body>')
  })

  test('playlist-list merged: Tab from the page top enters the content first and follows the visual bottom line', () => {
    const env = setupCycle(
      [
        button('back', { 'aria-label': 'Назад' }),
        button('help', { 'aria-label': 'Онбординг и помощь' }),
        listSpec('list', ['row-1']),
        mergedPillSpec(),
        mergedTabbarSpec('tab-listen', 'Слушать'),
      ],
      mergedPill,
      { listTabExit: true },
    )

    env.blur()
    const fromBody = env.pressTab(false, null)
    expect(fromBody.handled).toBe(true)
    expect(fromBody.event.preventDefault).toHaveBeenCalled()
    const forward = [env.getActive()?.id ?? '<body>']
    for (let step = 0; step < 7; step += 1) {
      env.tabStep(false)
      forward.push(env.getActive()?.id ?? '<body>')
    }
    expect(forward).toEqual([
      'row-1',
      'tab-listen',
      'mini-pill',
      'pill-button-1',
      'search-circle',
      'back',
      'help',
      'row-1',
    ])
    expect(forward).not.toContain('<body>')

    env.blur()
    const fromBodyBack = env.pressTab(true, null)
    expect(fromBodyBack.handled).toBe(true)
    const reverse = [env.getActive()?.id ?? '<body>']
    for (let step = 0; step < 7; step += 1) {
      env.tabStep(true)
      reverse.push(env.getActive()?.id ?? '<body>')
    }
    expect(reverse).toEqual([
      'help',
      'back',
      'search-circle',
      'pill-button-1',
      'mini-pill',
      'tab-listen',
      'row-1',
      'help',
    ])
    expect(reverse).not.toContain('<body>')
  })

  test('non-touch listen: the island is not a stop; arrows rove the pill buttons and Tab enters the remembered button', () => {
    const specs: FakeNodeSpec[] = [
      {
        attrs: { 'data-testid': 'listen-screen' },
        children: [
          {
            attrs: { 'data-testid': 'wide-top-actions' },
            children: [
              button('refresh', { 'aria-label': 'Обновить' }),
              button('tour', { 'aria-label': 'Онбординг и помощь' }),
            ],
            id: 'top-actions',
          },
          {
            attrs: { 'data-testid': 'slider-root' },
            children: [
              button('section-1', { 'data-testid': 'slider-title-button' }),
              button('card-1'),
            ],
            id: 'slider-root-1',
          },
        ],
        id: 'listen-screen',
      },
      {
        attrs: { role: 'link', tabindex: '-1' },
        children: [button('pill-button-1'), button('pill-button-2')],
        id: 'mini-pill',
      },
      { attrs: { role: 'tablist' }, children: [tab('tab-listen', true)], id: 'tabbar' },
    ]
    const pill: PillSpec = {
      container: 'mini-pill',
      containerTabStop: false,
      members: ['pill-button-1', 'pill-button-2'],
    }
    const env = setupCycle(specs, pill)
    const plan = resolveCyclePlan(env.root)
    const pillStop = plan.stops.find(stop => stop.kind === 'pill')?.node as FakeNode

    expect(pillStop.id).toBe('pill-button-1')
    expect(env.getNode('mini-pill').tabIndex).toBe(-1)
    expect(findTabCycleTabbables(env.root).map(node => (node as FakeNode).id)).not.toContain(
      'mini-pill',
    )
    expect(findTabCycleTabbables(env.root).map(node => (node as FakeNode).id)).toContain(
      'pill-button-1',
    )

    env.getNode('card-1').focus()
    env.tabStep()
    expect(env.getActive()?.id).toBe('tab-listen')
    env.tabStep()
    expect(env.getActive()?.id).toBe('pill-button-1')
    env.pressArrow('ArrowRight')
    expect(env.getActive()?.id).toBe('pill-button-2')
    env.tabStep()
    expect(env.getActive()?.id).toBe('refresh')
    env.tabStep(true)
    expect(env.getActive()?.id).toBe('pill-button-2')
    env.tabStep(true)
    expect(env.getActive()?.id).toBe('section-1')
  })

  test('non-touch merged compact line: the pill button is the stop, the island never takes focus', () => {
    const env = setupCycle(
      [
        { attrs: {}, children: [button('card')], id: 'screen' },
        {
          attrs: { role: 'link', tabindex: '-1' },
          children: [
            {
              ...button('pill-button-1'),
              rect: { height: 48, left: 100, top: 771, width: 208 },
            },
          ],
          id: 'mini-pill',
          rect: { height: 48, left: 91, top: 771, width: 208 },
        },
        {
          attrs: { 'data-merged-bottom-bar': 'true', role: 'tablist' },
          children: [
            {
              attrs: { 'data-arrow-hint-content': 'tabbar' },
              children: [
                {
                  attrs: {
                    'aria-label': 'Слушать',
                    'aria-selected': 'true',
                    role: 'tab',
                    tabindex: '0',
                  },
                  id: 'tab-listen',
                  rect: { height: 48, left: 36, top: 771, width: 48 },
                },
              ],
              id: 'tabbar-content',
              rect: { height: 48, left: 36, top: 771, width: 48 },
            },
            {
              attrs: { 'aria-label': 'Поиск', role: 'tab', tabindex: '-1' },
              id: 'search-circle',
              rect: { height: 48, left: 306, top: 771, width: 48 },
            },
          ],
          id: 'tabbar',
          rect: { height: 93, left: 0, top: 751, width: 390 },
        },
      ],
      { container: 'mini-pill', containerTabStop: false, members: ['pill-button-1'] },
    )

    const { sequence } = env.walk('card', 4)
    expect(sequence).toEqual(['card', 'tab-listen', 'pill-button-1', 'search-circle', 'card'])
    expect(sequence).not.toContain('mini-pill')
  })
})

test('fullscreen player: persistent transport joins the cycle between progress and actions', () => {
  const env = setupCycle([
    {
      attrs: {},
      children: [
        {
          attrs: { 'data-player-transport': 'true' },
          children: [button('t-prev'), button('t-play'), button('t-next')],
          id: 'fs-transport',
        },
        {
          attrs: { 'data-fullscreen-player': 'true' },
          children: [
            button('fs-collapse'),
            button('fs-tour'),
            {
              attrs: {},
              children: [
                { attrs: { role: 'slider', tabindex: '0' }, id: 'fs-progress' },
                button('fs-duration'),
                {
                  attrs: { 'data-player-actions': 'true' },
                  children: [button('fs-repeat'), button('fs-playlist-toggle'), button('fs-menu')],
                  id: 'fs-actions',
                },
              ],
              id: 'fs-controls',
            },
          ],
          id: 'fs-player',
        },
      ],
      id: 'fs-container',
    },
    button('page-pill'),
  ])
  const plan = resolveCyclePlan(env.root)
  const ids = plan.stops.map(stop => (stop.node as FakeNode).id)

  expect(ids).toEqual([
    'fs-collapse',
    'fs-tour',
    'fs-progress',
    'fs-duration',
    't-prev',
    't-play',
    't-next',
    'fs-repeat',
    'fs-playlist-toggle',
    'fs-menu',
  ])
})
