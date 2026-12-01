import { act, fireEvent, screen } from '@testing-library/react-native'
import { useState } from 'react'
import { Platform, StyleSheet } from 'react-native'
import * as Reanimated from 'react-native-reanimated'
import { type SharedValue, withTiming } from 'react-native-reanimated'
import { renderWithProviders } from '../../mocks/renderWithProviders'
import { usePersistentSharedValue } from '../../mocks/usePersistentSharedValue'
import { type MarqueeCycle } from './marquee-cycle'
import { CONTAINER_FALLBACK_TEST_ID, EDGE_FADE_GRADIENT_TEST_ID } from './marquee-styles'
import { MarqueeText } from './marquee-text'
import * as marqueeAnimation from './useMarqueeAnimation'

const TEST_ID = 'marquee-text'
const FLEX_START = 'flex-start'

const propsStub = {
  testID: TEST_ID,
  text: 'Hello World',
}

// Flushers of the async-write shared values created by the mock below.
const pendingSharedValueWrites: Array<() => void> = []

// Models Reanimated 4's native guest shared value (`mutables.native.ts`): a JS
// write is queued (`setAsync`), while a JS read synchronously pulls the current
// UI-runtime value (`getSync`). Reading straight after a write consequently
// returns the PREVIOUS value — the real-device behavior the jest mock hides.
const useAsyncWriteSharedValue = <Value,>(initial: Value) => {
  const [holder] = useState(() => {
    let uiValue = initial
    let nextValue = initial
    let dirty = false

    pendingSharedValueWrites.push(() => {
      if (!dirty) return
      uiValue = nextValue
      dirty = false
    })

    return {
      get value(): Value {
        return uiValue
      },
      set value(value: Value) {
        nextValue = value
        dirty = true
      },
    }
  })

  return holder as unknown as SharedValue<Value>
}

const flushSharedValueWrites = () => {
  for (const flush of pendingSharedValueWrites) flush()
}

const createCycle = (): MarqueeCycle => ({
  leaderOverflows: { value: false } as SharedValue<boolean>,
  msPerPx: { value: 0 } as SharedValue<number>,
  partnerLoopDistance: { value: 0 } as SharedValue<number>,
  scrollElapsed: { value: 0 } as SharedValue<number>,
  scrollMs: { value: 0 } as SharedValue<number>,
  startToken: { value: 0 } as SharedValue<number>,
})

// The native container receives a Reanimated worklet event (nativeEvent fields
// flattened); the web fallback receives the plain RN event. Both shapes are
// provided so the same helper drives either branch.
const fireContainerLayout = async (width: number) => {
  await fireEvent(screen.getByTestId(TEST_ID), 'layout', {
    layout: { width },
    nativeEvent: { layout: { width } },
  })
}

const fireTextLayout = async (text: string, width: number) => {
  const texts = screen.getAllByText(text)
  // The hidden measurer is the last Text node with the same content
  await fireEvent(texts[texts.length - 1], 'textLayout', {
    nativeEvent: { lines: [{ width }] },
  })
}

const fireMeasurerLayout = async (text: string, width: number) => {
  const texts = screen.getAllByText(text)
  await fireEvent(texts[texts.length - 1], 'layout', {
    nativeEvent: { layout: { width } },
  })
}

// The hidden measurer is the last Text node with the same content.
const getMeasurerOpacity = (text: string) => {
  const texts = screen.getAllByText(text)

  return StyleSheet.flatten(texts[texts.length - 1].props.style)?.opacity
}

// Matches the hook's 400 * (attempt + 1) backoff: 400/800/1200/1600/2000.
const RETRY_STEPS_MS = [400, 800, 1200, 1600, 2000]

const advanceRetryCycle = async () => {
  for (const delay of RETRY_STEPS_MS)
    await act(async () => {
      jest.advanceTimersByTime(delay)
    })
}

describe('<MarqueeText />', () => {
  afterEach(() => {
    jest.useRealTimers()
    jest.restoreAllMocks()
    pendingSharedValueWrites.length = 0
  })
  test('returns null when text is empty', async () => {
    const { queryByTestId } = await renderWithProviders(<MarqueeText text='' />)
    expect(queryByTestId(TEST_ID)).toBeNull()
  })

  test('returns null when text is undefined', async () => {
    const { queryByTestId } = await renderWithProviders(
      // @ts-expect-error - testing undefined text
      <MarqueeText text={undefined} />,
    )
    expect(queryByTestId(TEST_ID)).toBeNull()
  })

  test('renders text content', async () => {
    await renderWithProviders(<MarqueeText text={propsStub.text} />)
    expect(screen.getAllByText(propsStub.text).length).toBeGreaterThanOrEqual(1)
  })

  test('testID is applied to container', async () => {
    await renderWithProviders(<MarqueeText text={propsStub.text} testID={propsStub.testID} />)
    expect(screen.getByTestId(propsStub.testID)).toBeTruthy()
  })

  test('stretches the container so a centering parent cannot shrink-wrap it', async () => {
    // Regression (fullscreen native): a parent with alignItems:'center' used to
    // shrink-wrap the container to the marquee row's explicit width, measuring a
    // huge containerWidth (maxOffset=0) and overflowing both screen edges.
    await renderWithProviders(<MarqueeText testID={TEST_ID} text={propsStub.text} />)

    const style = StyleSheet.flatten(screen.getByTestId(TEST_ID).props.style)
    expect(style.alignSelf).toBe('stretch')
  })

  test('renders a Text node with the title', async () => {
    await renderWithProviders(<MarqueeText text={propsStub.text} />)

    const titleTexts = screen.getAllByText(propsStub.text)
    const titleText = titleTexts[0]
    expect(titleText.type).toBe('Text')
    expect(titleText.children[0]).toBe(propsStub.text)
  })

  test('renders a single copy when the text fits the container', async () => {
    await renderWithProviders(<MarqueeText testID={TEST_ID} text={propsStub.text} />)

    await fireContainerLayout(300)
    await fireTextLayout(propsStub.text, 100)

    expect(screen.getAllByText(propsStub.text)).toHaveLength(2)
  })

  test('centers the static text when centerWhenStatic is set', async () => {
    await renderWithProviders(
      <MarqueeText centerWhenStatic testID={TEST_ID} text={propsStub.text} />,
    )

    await fireContainerLayout(300)
    await fireTextLayout(propsStub.text, 100)

    const animatedView = screen.getAllByText(propsStub.text)[0].parent
    const style = StyleSheet.flatten(animatedView?.props.style)
    expect(style.alignSelf).toBe('center')
  })

  test('switches from centered static to scrolling when the text overflows', async () => {
    const shortText = 'Короткий'
    const longText = 'Очень длинный текст, который не помещается в контейнер'

    const { rerender } = await renderWithProviders(
      <MarqueeText centerWhenStatic testID={TEST_ID} text={shortText} />,
    )

    await fireContainerLayout(300)
    await fireTextLayout(shortText, 100)
    expect(
      StyleSheet.flatten(screen.getAllByText(shortText)[0].parent?.props.style).alignSelf,
    ).toBe('center')

    await rerender(<MarqueeText text={longText} centerWhenStatic testID={TEST_ID} />)
    await fireContainerLayout(100)
    await fireTextLayout(longText, 300)
    expect(StyleSheet.flatten(screen.getAllByText(longText)[0].parent?.props.style).alignSelf).toBe(
      FLEX_START,
    )
  })

  test('keeps the static text left-aligned by default', async () => {
    await renderWithProviders(<MarqueeText testID={TEST_ID} text={propsStub.text} />)

    await fireContainerLayout(300)
    await fireTextLayout(propsStub.text, 100)

    const animatedView = screen.getAllByText(propsStub.text)[0].parent
    const style = StyleSheet.flatten(animatedView?.props.style)
    expect(style.alignSelf).toBe(FLEX_START)
  })

  test('renders a duplicate copy when the text overflows the container', async () => {
    await renderWithProviders(<MarqueeText testID={TEST_ID} text={propsStub.text} />)

    await fireContainerLayout(100)
    await fireTextLayout(propsStub.text, 300)

    expect(screen.getAllByText(propsStub.text)).toHaveLength(3)
  })

  test('measures the container via the plain fallback when the worklet path is silent', async () => {
    // Some OEM builds never dispatch the Reanimated worklet onLayout (Xiaomi /
    // Android 15 confirmed). The plain View probe still reports, so the
    // duplicate copy and the frame clock must arm from it alone.
    await renderWithProviders(
      <MarqueeText fadeEdge autoStart testID={TEST_ID} text={propsStub.text} />,
    )

    await fireEvent(screen.getByTestId(CONTAINER_FALLBACK_TEST_ID), 'layout', {
      nativeEvent: { layout: { width: 100 } },
    })
    await fireTextLayout(propsStub.text, 300)

    expect(screen.getAllByText(propsStub.text)).toHaveLength(3)
    expect(screen.getByTestId(EDGE_FADE_GRADIENT_TEST_ID)).toBeTruthy()
  })

  test('keeps working when both container paths report', async () => {
    await renderWithProviders(<MarqueeText testID={TEST_ID} text={propsStub.text} />)

    await fireContainerLayout(100)
    await fireEvent(screen.getByTestId(CONTAINER_FALLBACK_TEST_ID), 'layout', {
      nativeEvent: { layout: { width: 100 } },
    })
    await fireTextLayout(propsStub.text, 300)

    expect(screen.getAllByText(propsStub.text)).toHaveLength(3)
  })

  test('measures a narrowed fallback box from the layout event, not a stale readback', async () => {
    // Reanimated's native shared value applies JS writes asynchronously while a
    // JS read pulls the UI runtime's current value, so `containerWidth.value`
    // right after assigning the layout width still reports the PREVIOUS box.
    // Evaluating overflow from that readback missed a collapsed pill that only
    // barely overflows: no duplicate copy, no scroll, no edge fade.
    jest
      .spyOn(Reanimated, 'useSharedValue')
      .mockImplementation(useAsyncWriteSharedValue as unknown as typeof Reanimated.useSharedValue)

    await renderWithProviders(<MarqueeText fadeEdge testID={TEST_ID} text={propsStub.text} />)

    // Expanded pose: the box and the text are both 300dp, so the text fits.
    await fireEvent(screen.getByTestId(CONTAINER_FALLBACK_TEST_ID), 'layout', {
      nativeEvent: { layout: { width: 300 } },
    })
    await fireTextLayout(propsStub.text, 300)
    flushSharedValueWrites()
    expect(screen.getAllByText(propsStub.text)).toHaveLength(2)

    // Collapsed pose: the box narrows to 100dp. The event's own width must drive
    // the evaluation; a readback would still see 300 and report a fit.
    await fireEvent(screen.getByTestId(CONTAINER_FALLBACK_TEST_ID), 'layout', {
      nativeEvent: { layout: { width: 100 } },
    })

    expect(screen.getAllByText(propsStub.text)).toHaveLength(3)
    expect(screen.getByTestId(EDGE_FADE_GRADIENT_TEST_ID)).toBeTruthy()
  })

  test('resets to static when the fallback reports a fitting width', async () => {
    await renderWithProviders(<MarqueeText testID={TEST_ID} text={propsStub.text} />)

    await fireEvent(screen.getByTestId(CONTAINER_FALLBACK_TEST_ID), 'layout', {
      nativeEvent: { layout: { width: 400 } },
    })
    await fireTextLayout(propsStub.text, 300)

    expect(screen.getAllByText(propsStub.text)).toHaveLength(2)
  })

  test('renders a duplicate copy for a short overflowing title (geometric eligibility)', async () => {
    // The reported bug: a title with few characters but wide glyphs overflows
    // geometrically (maxOffset > 0) yet never marqueed because its character
    // length was below the old animation threshold. Eligibility is now purely
    // geometric — overflow alone arms the duplicate copy, regardless of length.
    const shortWideText = 'Короткий'

    await renderWithProviders(<MarqueeText testID={TEST_ID} text={shortWideText} />)

    await fireContainerLayout(100)
    await fireTextLayout(shortWideText, 300)

    expect(screen.getAllByText(shortWideText)).toHaveLength(3)
  })

  test('keeps the title static before any drag', async () => {
    await renderWithProviders(<MarqueeText testID={TEST_ID} text={propsStub.text} />)

    await fireContainerLayout(100)
    await fireTextLayout(propsStub.text, 300)

    const animatedView = screen.getAllByText(propsStub.text)[0].parent
    const style = StyleSheet.flatten(animatedView?.props.style)
    expect(style.transform).toEqual([{ translateX: 0 }])
    expect(withTiming).not.toHaveBeenCalled()
  })

  test('defaults autoStart to the drag-gated behavior', async () => {
    const spy = jest.spyOn(marqueeAnimation, 'useMarqueeAnimation')
    await renderWithProviders(<MarqueeText testID={TEST_ID} text={propsStub.text} />)

    expect(spy).toHaveBeenCalled()
    expect(spy.mock.calls.at(-1)?.[6]).toBe(false)
  })

  test('forwards autoStart to the animation hook when set', async () => {
    const spy = jest.spyOn(marqueeAnimation, 'useMarqueeAnimation')
    await renderWithProviders(<MarqueeText autoStart testID={TEST_ID} text={propsStub.text} />)

    expect(spy).toHaveBeenCalled()
    expect(spy.mock.calls.at(-1)?.[6]).toBe(true)
  })

  test('re-evaluates the need for a duplicate when the text changes', async () => {
    const shortText = 'Short'
    const longText = 'A much longer text that overflows the container'

    const { rerender } = await renderWithProviders(
      <MarqueeText text={shortText} testID={TEST_ID} />,
    )

    await fireContainerLayout(300)
    await fireTextLayout(shortText, 100)
    expect(screen.getAllByText(shortText)).toHaveLength(2)

    await rerender(<MarqueeText text={longText} testID={TEST_ID} />)

    // The reanimated mock recreates shared values on re-render, so the
    // container measurement must be re-established before the new text is measured
    await fireContainerLayout(300)
    await fireTextLayout(longText, 400)
    expect(screen.getAllByText(longText)).toHaveLength(3)
  })

  test('re-evaluates the need for a duplicate when the container resizes', async () => {
    await renderWithProviders(<MarqueeText testID={TEST_ID} text={propsStub.text} />)

    await fireContainerLayout(100)
    await fireTextLayout(propsStub.text, 300)
    expect(screen.getAllByText(propsStub.text)).toHaveLength(3)

    await fireContainerLayout(400)
    await fireTextLayout(propsStub.text, 300)
    expect(screen.getAllByText(propsStub.text)).toHaveLength(2)
  })

  test('re-measures after a settle-driven restatement of the container width', async () => {
    // The mini pill's width is animated on the UI thread, so after a bar morph
    // the player commits a restated container width for the landed pose. Yoga
    // then re-lays this box out and the delivered onLayout must update the
    // measurement WITHOUT a fresh text measurement — the measured text width is
    // unchanged, only the box it fits into is.
    jest
      .spyOn(Reanimated, 'useSharedValue')
      .mockImplementation(usePersistentSharedValue as unknown as typeof Reanimated.useSharedValue)

    const { rerender } = await renderWithProviders(
      <MarqueeText testID={TEST_ID} text={propsStub.text} style={{ width: 340 }} />,
    )

    await fireContainerLayout(340)
    await fireTextLayout(propsStub.text, 300)
    expect(screen.getAllByText(propsStub.text)).toHaveLength(2)

    // Collapsed pose restatement: the committed box narrows; the already
    // measured title now overflows it.
    await rerender(<MarqueeText testID={TEST_ID} text={propsStub.text} style={{ width: 216 }} />)
    await fireContainerLayout(216)
    expect(screen.getAllByText(propsStub.text)).toHaveLength(3)

    // The next restatement (expanded pose) returns the row to static.
    await rerender(<MarqueeText testID={TEST_ID} text={propsStub.text} style={{ width: 340 }} />)
    await fireContainerLayout(340)
    expect(screen.getAllByText(propsStub.text)).toHaveLength(2)
  })

  test('re-evaluates overflow when the text width lands on the UI thread', async () => {
    // The container worklet can handle its onLayout before the JS-written text
    // width is visible to the UI runtime, latching needsRepeat=false with no
    // further container event to correct it. The measurement hook mirrors the
    // width on the UI thread and re-runs the JS evaluation once it lands.
    const reactionSpy = jest.spyOn(Reanimated, 'useAnimatedReaction')
    await renderWithProviders(<MarqueeText testID={TEST_ID} text={propsStub.text} />)

    await fireContainerLayout(100)
    expect(screen.getAllByText(propsStub.text)).toHaveLength(2)

    // The textWidth mirror is the reaction whose prepare reads a plain number;
    // the other marquee reactions derive geometry objects.
    const mirrorReaction = reactionSpy.mock.calls.find(([prepare]) => {
      try {
        return typeof prepare() === 'number'
      } catch {
        return false
      }
    })
    const react = mirrorReaction?.[1] as ((width: number, previous: number) => void) | undefined
    if (!react) throw new Error('textWidth mirror reaction was not registered')

    await act(async () => {
      react(300, 0)
    })

    expect(screen.getAllByText(propsStub.text)).toHaveLength(3)
  })

  test('hides the stale duplicate copy while the JS state still says it repeats', async () => {
    // Reported bug: the pill width animates on the UI thread, but the duplicate
    // was mounted by delayed JS state and could be dragged into the wider clip
    // box. Visibility is gated by the UI-thread `needsMarquee` flag, so a
    // still-mounted copy is invisible the moment the text fits. Re-rendering
    // keeps `needsRepeat` (JS state) while the measurements are re-evaluated.
    const { rerender } = await renderWithProviders(
      <MarqueeText testID={TEST_ID} text={propsStub.text} />,
    )

    await fireContainerLayout(100)
    await fireTextLayout(propsStub.text, 300)
    const overflowingCopies = screen.getAllByText(propsStub.text)
    expect(overflowingCopies).toHaveLength(3)

    await rerender(<MarqueeText testID={TEST_ID} text={propsStub.text} />)

    const staleCopies = screen.getAllByText(propsStub.text)
    expect(staleCopies).toHaveLength(3)
    expect(StyleSheet.flatten(staleCopies[1].parent?.props.style)?.opacity).toBe(0)
  })

  test('measures text width via onLayout on web', async () => {
    jest.replaceProperty(Platform, 'OS', 'web')
    await renderWithProviders(<MarqueeText testID={TEST_ID} text={propsStub.text} />)

    await fireContainerLayout(100)
    await fireMeasurerLayout(propsStub.text, 300)

    expect(screen.getAllByText(propsStub.text)).toHaveLength(3)
  })

  test('uses max-content width for the web measurer', async () => {
    // Regression: an absolutely positioned element's shrink-to-fit width clamps
    // to the container, so the measurer reported ~containerWidth and overflowing
    // titles never became marquee-eligible. width: 'max-content' makes the
    // measurer report the full text width.
    jest.replaceProperty(Platform, 'OS', 'web')
    await renderWithProviders(<MarqueeText testID={TEST_ID} text={propsStub.text} />)

    const texts = screen.getAllByText(propsStub.text)
    const measurer = texts[texts.length - 1]
    const style = StyleSheet.flatten(measurer.props.style)
    expect(style.width).toBe('max-content')
    expect(style.whiteSpace).toBe('nowrap')
  })

  test('keeps the full container width for centered static text on web', async () => {
    // The default static path reuses the marquee geometry (2*textWidth +
    // REPEAT_SPACER) on every platform; only centerWhenStatic keeps the web
    // static row at '100%' (staticWidth) so the centered text spans the
    // container.
    jest.replaceProperty(Platform, 'OS', 'web')
    await renderWithProviders(
      <MarqueeText centerWhenStatic testID={TEST_ID} text={propsStub.text} />,
    )

    const animatedView = screen.getAllByText(propsStub.text)[0].parent
    const style = StyleSheet.flatten(animatedView?.props.style)
    expect(style.width).toBe('100%')
  })

  test('centers static text on web when centerWhenStatic is set', async () => {
    jest.replaceProperty(Platform, 'OS', 'web')
    await renderWithProviders(
      <MarqueeText centerWhenStatic testID={TEST_ID} text={propsStub.text} />,
    )

    const animatedView = screen.getAllByText(propsStub.text)[0].parent
    const style = StyleSheet.flatten(animatedView?.props.style)
    expect(style.justifyContent).toBe('center')
  })

  test('visible copies never ellipsize on web (no line-clamp, nowrap, clip)', async () => {
    // The reported bug: RNW maps numberOfLines={1} to textOverflow: 'ellipsis',
    // so a scrolling copy whose allocated width is a hair smaller than the
    // rendered text shows "…". On web the copies must drop numberOfLines
    // entirely — whiteSpace: 'nowrap' forces the single line, the container's
    // overflow: 'hidden' does the clipping.
    jest.replaceProperty(Platform, 'OS', 'web')
    await renderWithProviders(<MarqueeText testID={TEST_ID} text={propsStub.text} />)

    const visible = screen.getAllByText(propsStub.text)[0]
    expect(visible.props.numberOfLines).toBeUndefined()
    expect(visible.props.ellipsizeMode).toBe('clip')
    expect(StyleSheet.flatten(visible.props.style).whiteSpace).toBe('nowrap')
  })

  test('marquee copies never ellipsize on web', async () => {
    jest.replaceProperty(Platform, 'OS', 'web')
    await renderWithProviders(<MarqueeText testID={TEST_ID} text={propsStub.text} />)

    await fireContainerLayout(100)
    await fireMeasurerLayout(propsStub.text, 300)

    const texts = screen.getAllByText(propsStub.text)
    expect(texts).toHaveLength(3)
    for (const copy of texts.slice(0, 2)) {
      expect(copy.props.numberOfLines).toBeUndefined()
      expect(copy.props.ellipsizeMode).toBe('clip')
      expect(StyleSheet.flatten(copy.props.style).whiteSpace).toBe('nowrap')
    }
  })

  test('visible copies clip without ellipsis on native', async () => {
    await renderWithProviders(<MarqueeText testID={TEST_ID} text={propsStub.text} />)

    const visible = screen.getAllByText(propsStub.text)[0]
    expect(visible.props.numberOfLines).toBe(1)
    expect(visible.props.ellipsizeMode).toBe('clip')
  })

  test('renders the trailing-edge fade only while the text overflows', async () => {
    await renderWithProviders(<MarqueeText fadeEdge testID={TEST_ID} text={propsStub.text} />)

    await fireContainerLayout(300)
    await fireTextLayout(propsStub.text, 100)
    expect(screen.queryByTestId(EDGE_FADE_GRADIENT_TEST_ID)).toBeNull()

    await fireContainerLayout(100)
    await fireTextLayout(propsStub.text, 400)
    expect(screen.getByTestId(EDGE_FADE_GRADIENT_TEST_ID)).toBeTruthy()
  })

  test('keeps the fade on a follower when the leader fits but it overflows', async () => {
    // The fade belongs to the row's own overflow: a subtitle that overflows
    // while the title fits must show its right-edge fade (and scroll), not be
    // gated by the leader's static cycle.
    await renderWithProviders(
      <MarqueeText fadeEdge testID={TEST_ID} text={propsStub.text} followCycle={createCycle()} />,
    )

    await fireContainerLayout(100)
    await fireTextLayout(propsStub.text, 400)

    expect(screen.getByTestId(EDGE_FADE_GRADIENT_TEST_ID)).toBeTruthy()
  })

  test('skips the edge-fade container when the consumer does not opt in', async () => {
    await renderWithProviders(<MarqueeText testID={TEST_ID} text={propsStub.text} />)

    await fireContainerLayout(100)
    await fireTextLayout(propsStub.text, 300)

    expect(screen.queryByTestId(EDGE_FADE_GRADIENT_TEST_ID)).toBeNull()
  })

  test('stops the loop and returns to static when the container grows to fit', async () => {
    // The reported bug: a fitting title scrolled because needsMarquee stayed
    // true while maxOffset dropped to ~0 (transient layout / sub-pixel). When
    // the container grows past the text, the duplicate copy must disappear and
    // the static branch (centered) must be restored.
    await renderWithProviders(
      <MarqueeText centerWhenStatic testID={TEST_ID} text={propsStub.text} />,
    )

    await fireContainerLayout(200)
    await fireTextLayout(propsStub.text, 250)
    expect(screen.getAllByText(propsStub.text)).toHaveLength(3)
    expect(
      StyleSheet.flatten(screen.getAllByText(propsStub.text)[0].parent?.props.style).alignSelf,
    ).toBe(FLEX_START)

    await fireContainerLayout(260)
    expect(screen.getAllByText(propsStub.text)).toHaveLength(2)
    expect(
      StyleSheet.flatten(screen.getAllByText(propsStub.text)[0].parent?.props.style).alignSelf,
    ).toBe('center')
  })

  test('keeps the measurer fully transparent before any retry', async () => {
    await renderWithProviders(<MarqueeText testID={TEST_ID} text={propsStub.text} />)

    expect(getMeasurerOpacity(propsStub.text)).toBe(0)
  })

  test('remounts and de-hides the measurer when the width never lands', async () => {
    jest.useFakeTimers({ doNotFake: ['setImmediate'] })
    await renderWithProviders(<MarqueeText testID={TEST_ID} text={propsStub.text} />)

    await act(async () => {
      jest.advanceTimersByTime(400)
    })
    await act(async () => {
      jest.advanceTimersByTime(1600)
    })

    expect(getMeasurerOpacity(propsStub.text)).toBe(0.02)
  })

  test('stops retrying once a measurement lands', async () => {
    jest.useFakeTimers({ doNotFake: ['setImmediate'] })
    await renderWithProviders(<MarqueeText testID={TEST_ID} text={propsStub.text} />)

    await fireContainerLayout(100)
    await fireTextLayout(propsStub.text, 300)
    await act(async () => {
      jest.advanceTimersByTime(6000)
    })

    expect(getMeasurerOpacity(propsStub.text)).toBe(0)
  })

  test('warns once when the width never lands', async () => {
    jest.useFakeTimers({ doNotFake: ['setImmediate'] })
    const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {})
    await renderWithProviders(<MarqueeText testID={TEST_ID} text={propsStub.text} />)

    await advanceRetryCycle()

    expect(warnSpy).toHaveBeenCalledTimes(1)
  })

  test('re-arms the retry episode when the text changes', async () => {
    jest.useFakeTimers({ doNotFake: ['setImmediate'] })
    const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {})
    const { rerender } = await renderWithProviders(
      <MarqueeText testID={TEST_ID} text='First title' />,
    )

    await advanceRetryCycle()
    expect(warnSpy).toHaveBeenCalledTimes(1)

    await rerender(<MarqueeText testID={TEST_ID} text='Second title' />)
    expect(getMeasurerOpacity('Second title')).toBe(0)

    await advanceRetryCycle()
    expect(warnSpy).toHaveBeenCalledTimes(2)
  })

  test('stops pending retries when the width lands mid-cycle', async () => {
    jest.useFakeTimers({ doNotFake: ['setImmediate'] })
    const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {})
    await renderWithProviders(<MarqueeText testID={TEST_ID} text={propsStub.text} />)

    await act(async () => {
      jest.advanceTimersByTime(400)
    })
    expect(getMeasurerOpacity(propsStub.text)).toBe(0.02)

    await fireContainerLayout(100)
    await fireTextLayout(propsStub.text, 300)
    await act(async () => {
      jest.advanceTimersByTime(10000)
    })

    expect(getMeasurerOpacity(propsStub.text)).toBe(0.02)
    expect(warnSpy).not.toHaveBeenCalled()
  })

  test('latches a fitting width and never retries', async () => {
    jest.useFakeTimers({ doNotFake: ['setImmediate'] })
    await renderWithProviders(<MarqueeText testID={TEST_ID} text={propsStub.text} />)

    await fireContainerLayout(300)
    await fireTextLayout(propsStub.text, 100)
    await act(async () => {
      jest.advanceTimersByTime(6000)
    })

    expect(getMeasurerOpacity(propsStub.text)).toBe(0)
  })

  test('never retries on web', async () => {
    jest.replaceProperty(Platform, 'OS', 'web')
    jest.useFakeTimers({ doNotFake: ['setImmediate'] })
    await renderWithProviders(<MarqueeText fadeEdge testID={TEST_ID} text={propsStub.text} />)

    await act(async () => {
      jest.advanceTimersByTime(6000)
    })

    expect(getMeasurerOpacity(propsStub.text)).toBe(0)
  })

  test('keeps the native measurer out of touch hit-testing', async () => {
    await renderWithProviders(<MarqueeText testID={TEST_ID} text={propsStub.text} />)

    const texts = screen.getAllByText(propsStub.text)
    const style = StyleSheet.flatten(texts[texts.length - 1].props.style)

    expect(style?.pointerEvents).toBe('none')
  })
})
