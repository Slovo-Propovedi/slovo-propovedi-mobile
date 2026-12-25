import { EXPAND_ARTWORK_END, getExpandArtworkPose } from './expandArtworkStage'
import {
  EXPAND_SECONDARY_START,
  EXPAND_TITLE_END,
  EXPAND_TITLE_START,
  EXPAND_TRANSPORT_END,
  EXPAND_TRANSPORT_START,
  getExpandSecondaryOpacity,
  getExpandTitlePose,
  getExpandTransportPose,
} from './expandStages'

const ARTWORK_START = { scale: 0.25, translateX: -140, translateY: -200 }

describe('expand stage windows', () => {
  test('overlap in order: artwork, titles, transport, then secondary controls', () => {
    expect(EXPAND_ARTWORK_END).toBeLessThan(EXPAND_TRANSPORT_END)
    expect(EXPAND_TITLE_START).toBeLessThan(EXPAND_TITLE_END)
    expect(EXPAND_TITLE_START).toBeLessThan(EXPAND_ARTWORK_END)
    expect(EXPAND_TRANSPORT_START).toBeLessThan(EXPAND_TITLE_END)
    expect(EXPAND_SECONDARY_START).toBe(EXPAND_TRANSPORT_END)
  })
})

describe('getExpandArtworkPose', () => {
  test('starts at the mini artwork slot pose and lands exactly on the cover slot', () => {
    expect(getExpandArtworkPose(0, ARTWORK_START)).toEqual({
      opacity: 1,
      scale: 0.25,
      translateX: -140,
      translateY: -200,
    })
    expect(getExpandArtworkPose(EXPAND_ARTWORK_END, ARTWORK_START)).toEqual({
      opacity: 1,
      scale: 1,
      translateX: 0,
      translateY: 0,
    })
  })

  test('moves and scales linearly over the artwork window, then clamps', () => {
    expect(getExpandArtworkPose(EXPAND_ARTWORK_END / 2, ARTWORK_START)).toEqual({
      opacity: 1,
      scale: 0.625,
      translateX: -70,
      translateY: -100,
    })
    expect(getExpandArtworkPose(1, ARTWORK_START)).toEqual({
      opacity: 1,
      scale: 1,
      translateX: 0,
      translateY: 0,
    })
  })

  test('snaps the artwork to the final pose under reduced motion', () => {
    expect(getExpandArtworkPose(0, ARTWORK_START, true)).toEqual({
      opacity: 1,
      scale: 1,
      translateX: 0,
      translateY: 0,
    })
  })
})

describe('getExpandTitlePose', () => {
  test('stays hidden at its start pose before the title window opens', () => {
    expect(getExpandTitlePose(0)).toEqual({
      opacity: 0,
      scale: 0.85,
      translateX: 0,
      translateY: 20,
    })
    expect(getExpandTitlePose(EXPAND_TITLE_START)).toEqual({
      opacity: 0,
      scale: 0.85,
      translateX: 0,
      translateY: 20,
    })
  })

  test('fades, scales and rises into place, then lands final', () => {
    const mid = getExpandTitlePose((EXPAND_TITLE_START + EXPAND_TITLE_END) / 2)

    expect(mid.opacity).toBeCloseTo(0.5, 10)
    expect(mid.scale).toBeCloseTo(0.925, 10)
    expect(mid.translateX).toBe(0)
    expect(mid.translateY).toBeCloseTo(10, 10)
    expect(getExpandTitlePose(EXPAND_TITLE_END)).toEqual({
      opacity: 1,
      scale: 1,
      translateX: 0,
      translateY: 0,
    })
    expect(getExpandTitlePose(1)).toEqual({
      opacity: 1,
      scale: 1,
      translateX: 0,
      translateY: 0,
    })
  })

  test('snaps the title to the final pose under reduced motion', () => {
    expect(getExpandTitlePose(0, true)).toEqual({
      opacity: 1,
      scale: 1,
      translateX: 0,
      translateY: 0,
    })
  })
})

describe('getExpandTransportPose', () => {
  test('stays hidden until after the titles begin, then follows them into place', () => {
    expect(getExpandTransportPose(0)).toEqual({
      opacity: 0,
      scale: 0.7,
      translateX: 0,
      translateY: 28,
    })
    expect(getExpandTransportPose(EXPAND_TRANSPORT_START)).toEqual({
      opacity: 0,
      scale: 0.7,
      translateX: 0,
      translateY: 28,
    })
  })

  test('fades, scales and shifts into place over its window', () => {
    const mid = getExpandTransportPose((EXPAND_TRANSPORT_START + EXPAND_TRANSPORT_END) / 2)

    expect(mid.opacity).toBeCloseTo(0.5, 10)
    expect(mid.scale).toBeCloseTo(0.85, 10)
    expect(mid.translateX).toBe(0)
    expect(mid.translateY).toBeCloseTo(14, 10)
    expect(getExpandTransportPose(EXPAND_TRANSPORT_END)).toEqual({
      opacity: 1,
      scale: 1,
      translateX: 0,
      translateY: 0,
    })
    expect(getExpandTransportPose(1)).toEqual({
      opacity: 1,
      scale: 1,
      translateX: 0,
      translateY: 0,
    })
  })

  test('snaps the transport to the final pose under reduced motion', () => {
    expect(getExpandTransportPose(0, true)).toEqual({
      opacity: 1,
      scale: 1,
      translateX: 0,
      translateY: 0,
    })
  })
})

describe('getExpandSecondaryOpacity', () => {
  test('stays transparent while the lead elements settle, then fades in quickly', () => {
    expect(getExpandSecondaryOpacity(0)).toBe(0)
    expect(getExpandSecondaryOpacity(EXPAND_SECONDARY_START)).toBe(0)
    expect(getExpandSecondaryOpacity((EXPAND_SECONDARY_START + 1) / 2)).toBeCloseTo(0.5, 10)
    expect(getExpandSecondaryOpacity(1)).toBe(1)
  })

  test('is fully visible under reduced motion', () => {
    expect(getExpandSecondaryOpacity(0, true)).toBe(1)
  })
})

describe('expand staging on the close path', () => {
  test('un-stages secondary controls first, then transport, title and artwork in reverse', () => {
    expect(getExpandSecondaryOpacity(0.9)).toBeLessThan(1)
    expect(getExpandTransportPose(0.9).opacity).toBe(1)
    expect(getExpandTitlePose(0.9).opacity).toBe(1)
    expect(getExpandArtworkPose(0.9, ARTWORK_START)).toEqual({
      opacity: 1,
      scale: 1,
      translateX: 0,
      translateY: 0,
    })

    expect(getExpandSecondaryOpacity(0.7)).toBe(0)
    expect(getExpandTransportPose(0.7).opacity).toBeLessThan(1)
    expect(getExpandTitlePose(0.7).opacity).toBe(1)
    expect(getExpandArtworkPose(0.7, ARTWORK_START).scale).toBe(1)

    expect(getExpandTransportPose(0.5).opacity).toBe(0)
    expect(getExpandTitlePose(0.5).opacity).toBeLessThan(1)
  })
})
