import { act, renderHook } from '@testing-library/react-native'
import * as Reanimated from 'react-native-reanimated'
import { makeMutable } from 'react-native-reanimated'
import { usePrecommittedGlassLayout } from './usePrecommittedGlassLayout'

type Reaction<T> = (current: T, previous?: T) => void

const setup = async ({
  expanded,
  mixValue = 0,
  progressValue = 0,
  settledExpanded,
}: {
  expanded: boolean
  mixValue?: number
  progressValue?: number
  settledExpanded: boolean
}) => {
  const reactions: Array<Reaction<never>> = []
  const spy = jest.spyOn(Reanimated, 'useAnimatedReaction').mockImplementation(((
    _prepare: unknown,
    react: Reaction<never>,
  ) => {
    reactions.push(react)
  }) as unknown as typeof Reanimated.useAnimatedReaction)
  const progress = makeMutable(progressValue)
  const mix = makeMutable(mixValue)
  const rendered = await renderHook(
    (props: { expanded: boolean; settledExpanded: boolean }) =>
      usePrecommittedGlassLayout(props.expanded, props.settledExpanded, progress, mix),
    { initialProps: { expanded, settledExpanded } },
  )
  const hidden = (current: boolean, previous?: boolean) =>
    (reactions.at(-2) as Reaction<boolean> | undefined)?.(current, previous)
  const endpoint = (current: boolean | null, previous?: boolean | null) =>
    (reactions.at(-1) as Reaction<boolean | null> | undefined)?.(current, previous)

  return { ...rendered, endpoint, hidden, mix, progress, spy }
}

describe('usePrecommittedGlassLayout', () => {
  test('pre-commits the collapsed destination once the flight glass hides the blur', async () => {
    const { hidden, rerender, result, spy } = await setup({
      expanded: true,
      settledExpanded: true,
    })
    expect(result.current).toBe(true)

    // Blur still visible while the expanded atom already flipped: keep the start pose.
    await rerender({ expanded: false, settledExpanded: true })
    expect(result.current).toBe(true)

    await act(async () => {
      hidden(true)
    })
    expect(result.current).toBe(false)
    spy.mockRestore()
  })

  test('pre-commits the expanded destination once the flight glass hides the blur', async () => {
    const { hidden, rerender, result, spy } = await setup({
      expanded: false,
      settledExpanded: false,
    })
    expect(result.current).toBe(false)

    await rerender({ expanded: true, settledExpanded: false })
    expect(result.current).toBe(false)

    await act(async () => {
      hidden(true)
    })
    expect(result.current).toBe(true)
    spy.mockRestore()
  })

  test('pre-commits the destination atom when the blur is already hidden before the flip', async () => {
    const { hidden, rerender, result, spy } = await setup({
      expanded: true,
      settledExpanded: true,
    })

    await act(async () => {
      hidden(true)
    })
    await rerender({ expanded: false, settledExpanded: true })

    expect(result.current).toBe(false)
    spy.mockRestore()
  })

  test('pre-commits a rest endpoint the sheet is already sitting at', async () => {
    const { endpoint, progress, result, spy } = await setup({
      expanded: true,
      progressValue: 0.4,
      settledExpanded: true,
    })

    await act(async () => {
      progress.value = 0
      endpoint(false)
    })
    expect(result.current).toBe(false)

    await act(async () => {
      endpoint(null)
    })
    expect(result.current).toBe(false)

    await act(async () => {
      progress.value = 1
      endpoint(true)
    })
    expect(result.current).toBe(true)
    spy.mockRestore()
  })

  test('does not pre-commit while the blur is visible', async () => {
    const { hidden, rerender, result, spy } = await setup({
      expanded: true,
      settledExpanded: true,
    })

    await act(async () => {
      hidden(false)
    })
    await rerender({ expanded: false, settledExpanded: true })

    expect(result.current).toBe(true)
    spy.mockRestore()
  })

  test('falls back to the settled state when no flight glass was shown', async () => {
    const { rerender, result, spy } = await setup({ expanded: true, settledExpanded: true })

    await rerender({ expanded: false, settledExpanded: false })

    expect(result.current).toBe(false)
    spy.mockRestore()
  })
})
