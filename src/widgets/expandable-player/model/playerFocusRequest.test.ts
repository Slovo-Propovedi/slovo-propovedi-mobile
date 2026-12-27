import { createCtx } from '@reatom/framework'
import { Platform } from 'react-native'
import { isKeyboardFocusAtom } from 'shared/lib/focus-visibility/isKeyboardFocus'
import {
  consumePlayerFocusRequest,
  playerFocusRequestAtom,
  requestExpandFocusOnKeyboardClose,
  requestPlayPauseFocusOnKeyboardOpen,
  requestQueuePagerBandFocus,
} from './playerFocusRequest'

describe('playerFocusRequest', () => {
  let restorePlatform: ReturnType<typeof jest.replaceProperty>

  beforeEach(() => {
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
  })

  afterEach(() => {
    restorePlatform.restore()
    jest.restoreAllMocks()
  })

  test('keyboard open on desktop web requests play/pause focus', () => {
    const ctx = createCtx()
    isKeyboardFocusAtom(ctx, true)

    requestPlayPauseFocusOnKeyboardOpen(ctx)

    expect(ctx.get(playerFocusRequestAtom)).toBe('playPause')
  })

  test('pointer open does not request play/pause focus', () => {
    const ctx = createCtx()
    isKeyboardFocusAtom(ctx, false)

    requestPlayPauseFocusOnKeyboardOpen(ctx)

    expect(ctx.get(playerFocusRequestAtom)).toBeNull()
  })

  test('keyboard collapse on desktop web requests the pill expand chevron focus', () => {
    const ctx = createCtx()
    isKeyboardFocusAtom(ctx, true)

    requestExpandFocusOnKeyboardClose(ctx)

    expect(ctx.get(playerFocusRequestAtom)).toBe('expand')
  })

  test('pointer collapse does not request the pill expand chevron focus', () => {
    const ctx = createCtx()
    isKeyboardFocusAtom(ctx, false)

    requestExpandFocusOnKeyboardClose(ctx)

    expect(ctx.get(playerFocusRequestAtom)).toBeNull()
  })

  test('TV collapse always requests the pill expand chevron focus', () => {
    restorePlatform.restore()
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'android')
    jest.spyOn(Platform, 'isTV', 'get').mockReturnValue(true)
    const ctx = createCtx()
    isKeyboardFocusAtom(ctx, false)

    requestExpandFocusOnKeyboardClose(ctx)

    expect(ctx.get(playerFocusRequestAtom)).toBe('expand')
  })

  test('requests the counterpart band control for a pager page switch on non-touch platforms', () => {
    const ctx = createCtx()

    requestQueuePagerBandFocus(ctx, 'backToQueue')
    expect(ctx.get(playerFocusRequestAtom)).toBe('backToQueue')

    requestQueuePagerBandFocus(ctx, 'openHistory')
    expect(ctx.get(playerFocusRequestAtom)).toBe('openHistory')
  })

  test('ignores band focus requests on touch platforms', () => {
    restorePlatform.restore()
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'ios')
    const ctx = createCtx()

    requestQueuePagerBandFocus(ctx, 'backToQueue')

    expect(ctx.get(playerFocusRequestAtom)).toBeNull()
  })

  test('consumes only the matching one-shot request', () => {
    const ctx = createCtx()
    playerFocusRequestAtom(ctx, 'playPause')

    consumePlayerFocusRequest(ctx, 'expand')
    expect(ctx.get(playerFocusRequestAtom)).toBe('playPause')

    consumePlayerFocusRequest(ctx, 'playPause')
    expect(ctx.get(playerFocusRequestAtom)).toBeNull()
  })
})
