import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { getBandCopyShift } from './getBandCopyShift'
import { LIST_ENTER_OFFSET, LIST_ENTER_START } from './getMorphPoses'
import { getQueueFlightOffset } from './queueFlightOffset'

const PIN_OFFSET = 96
const clamp = (value: number) => Math.min(Math.max(value, 0), 1)
const windowProgress = (q: number) => clamp(q / 0.7)

interface CaseInput {
  expandP: number
  morphQ: number
  pageHeight: number
  pagerProgress: number
  panelWidth?: number
  reducedMotion: boolean
  scrollY: number
  wide: boolean
}

const input = (overrides: Partial<CaseInput> = {}): CaseInput => ({
  expandP: 1,
  morphQ: 1,
  pageHeight: 480,
  pagerProgress: 0,
  reducedMotion: false,
  scrollY: 0,
  wide: false,
  ...overrides,
})

describe('getQueueFlightOffset — single queue context source', () => {
  test('combines pager, scroll, morph and expand terms once', () => {
    const offset = getQueueFlightOffset(
      input({ expandP: 0.5, morphQ: 0.5, pageHeight: 400, pagerProgress: 0.5, scrollY: 40 }),
    )

    expect(offset.pagerY).toBe(200)
    expect(offset.scrollY).toBe(40)
    expect(offset.weight).toBeCloseTo(windowProgress(0.5) * 0.5, 10)
    expect(offset.contentY).toBeCloseTo((200 - 40) * 0.5 * 0.5, 10)
  })

  test('derives the band enter terms from the same morph input', () => {
    const midEnter = LIST_ENTER_START + (1 - LIST_ENTER_START) / 2
    const offset = getQueueFlightOffset(input({ morphQ: midEnter }))

    expect(offset.enterOpacity).toBeCloseTo(0.5, 10)
    expect(offset.enterY).toBeCloseTo(LIST_ENTER_OFFSET / 2, 10)
    expect(offset.contentY).toBe(0)

    const reduced = getQueueFlightOffset(input({ morphQ: midEnter, reducedMotion: true }))

    expect(reduced.enterOpacity).toBeCloseTo(0.5, 10)
    expect(reduced.enterY).toBe(0)
    expect(reduced.contentY).toBe(0)
  })

  test('wide returns the identity enter pose so the sliding panel owns the motion', () => {
    const midEnter = LIST_ENTER_START + (1 - LIST_ENTER_START) / 2
    const narrow = getQueueFlightOffset(input({ morphQ: midEnter }))
    const midWide = getQueueFlightOffset(input({ morphQ: midEnter, wide: true }))

    expect(narrow.enterOpacity).toBeCloseTo(0.5, 10)
    expect(narrow.enterY).toBeCloseTo(LIST_ENTER_OFFSET / 2, 10)
    expect(midWide.enterOpacity).toBe(1)
    expect(midWide.enterY).toBe(0)
    expect(midWide.contentY).toBe(narrow.contentY)

    const closedWide = getQueueFlightOffset(input({ morphQ: 0, wide: true }))

    expect(closedWide.enterOpacity).toBe(1)
    expect(closedWide.enterY).toBe(0)
  })

  test('wide skips every narrow queue-morph term and carries the wide layer shift', () => {
    const PANEL_WIDTH = 400
    const from = {
      expandP: 1,
      morphQ: 0.5,
      pageHeight: 480,
      pagerProgress: 0.5,
      panelWidth: PANEL_WIDTH,
      scrollY: 40,
    }
    const narrow = getQueueFlightOffset(input(from))
    const wide = getQueueFlightOffset(input({ ...from, wide: true }))

    expect(narrow.shiftX).toBe(0)
    expect(wide.weight).toBe(0)
    expect(wide.contentY).toBe(0)
    expect(wide.shiftX).toBe(-PANEL_WIDTH / 4)

    const openWide = getQueueFlightOffset(input({ ...from, morphQ: 1, wide: true }))

    expect(openWide.shiftX).toBe(-PANEL_WIDTH / 2)
    expect(openWide.weight).toBe(0)
    expect(openWide.contentY).toBe(0)
  })

  test('clamps inputs instead of overshooting', () => {
    const offset = getQueueFlightOffset(
      input({ expandP: 2, morphQ: 2, pageHeight: -50, pagerProgress: -1, scrollY: 0 }),
    )

    expect(offset.pagerY).toBe(0)
    expect(offset.weight).toBe(1)
    expect(offset.contentY).toBe(0)
    expect(offset.enterOpacity).toBe(1)
    expect(offset.enterY).toBe(0)
  })
})

describe('queue content and substrate slices share one term chain', () => {
  const CASES = (() => {
    const cases: CaseInput[] = []
    for (const expandP of [0, 0.5, 1])
      for (const morphQ of [0, 0.4, 0.7, 1])
        for (const pagerProgress of [0, 0.5, 1])
          for (const scrollY of [-20, 0, 40, 130])
            cases.push(input({ expandP, morphQ, pageHeight: 480, pagerProgress, scrollY }))

    return cases
  })()

  test('band copy shift cancels the page offset carried by the content layers', () => {
    for (const item of CASES) {
      const offset = getQueueFlightOffset(item)
      const copyShift = getBandCopyShift(offset, PIN_OFFSET)
      const expected = Math.min(offset.scrollY - PIN_OFFSET, 0) - offset.enterY - offset.pagerY

      expect(copyShift).toBeCloseTo(expected, 10)
      // The pager contribution of the content offset and the copy compensation
      // come from the same offset.pagerY term and move in exact lockstep.
      const withoutPager = getQueueFlightOffset({ ...item, pagerProgress: 0 })
      const contentPagerDelta = offset.contentY - withoutPager.contentY
      const copyPagerDelta = copyShift - getBandCopyShift(withoutPager, PIN_OFFSET)

      expect(contentPagerDelta).toBeCloseTo(
        (offset.pagerY - withoutPager.pagerY) * clamp(item.morphQ) * clamp(item.expandP),
        10,
      )
      expect(copyPagerDelta).toBeCloseTo(-(offset.pagerY - withoutPager.pagerY), 10)
    }
  })

  test('at queue rest the content offset and the band copy pager term are exact opposites', () => {
    for (const pagerProgress of [0, 0.25, 0.5, 1]) {
      const offset = getQueueFlightOffset(
        input({ expandP: 1, morphQ: 1, pagerProgress, reducedMotion: true, scrollY: 0 }),
      )
      const copyShift = getBandCopyShift(offset, PIN_OFFSET)

      expect(offset.contentY).toBeCloseTo(offset.pagerY, 10)
      expect(copyShift + offset.pagerY).toBeCloseTo(-PIN_OFFSET, 10)
    }
  })
})

describe('single queue context source structure', () => {
  const ROOT = join(__dirname, '..')
  const CONSUMERS = [
    'ui/ExpandablePlayer/usePersistentCoverPoseStyle.ts',
    'ui/ExpandablePlayer/useTitleQueuePose.ts',
    'ui/ExpandablePlayer/usePersistentFavoritesStyle.ts',
    'ui/FullscreenContent/PlayerStickyBand.tsx',
    'ui/FullscreenContent/PlaylistInlineView.tsx',
  ]

  test('every queue flight consumer calls the one composite helper', () => {
    for (const file of CONSUMERS) {
      const source = readFileSync(join(ROOT, file), 'utf8')

      expect(source).toContain('getQueueFlightOffset(')
    }
  })

  test('no consumer re-derives the old per-layer offset helpers', () => {
    for (const file of CONSUMERS) {
      const source = readFileSync(join(ROOT, file), 'utf8')

      expect(source).not.toMatch(/getQueueLayerOffsetY|getQueueMorphWeight/)
    }
  })

  test('every queue clip consumer calls the one clip helper', () => {
    const CLIP_CONSUMERS = [
      'ui/ExpandablePlayer/useQueueClipWindowStyle.ts',
      'ui/ExpandablePlayer/usePersistentCoverPoseStyle.ts',
      'ui/ExpandablePlayer/usePersistentFavoritesStyle.ts',
      'ui/ExpandablePlayer/useTitleQueuePose.ts',
    ]

    for (const file of CLIP_CONSUMERS) {
      const source = readFileSync(join(ROOT, file), 'utf8')

      expect(source).toContain('getQueueClipWindow(')
    }
  })
})
