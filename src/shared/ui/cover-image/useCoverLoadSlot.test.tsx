import { act, fireEvent, render, renderHook } from '@testing-library/react-native'
import { Pressable, Text } from 'react-native'
import { useCoverLoadSlot } from './useCoverLoadSlot'

const URIS = Array.from({ length: 6 }, (_, index) => `https://example.com/${index}.jpg`)
const REMEMBERED_URI = 'https://example.com/remembered.jpg'
const COLD_URI = 'https://example.com/cold.jpg'

// One hook host with a fixed number of slots: a slot's `enabled` flag going
// false releases it exactly like an unmounting cover does (effect cleanup).
const renderSlots = (enabled: boolean[]) =>
  renderHook(
    ({ flags }: { flags: boolean[] }) =>
      URIS.map((uri, index) => useCoverLoadSlot(flags[index], uri)),
    { initialProps: { flags: enabled } },
  )

const ALL_ON = URIS.map(() => true)

const Probe = ({ testID, uri }: { testID: string; uri: string }) => {
  const slot = useCoverLoadSlot(true, uri)

  return (
    <Pressable testID={testID} onPress={slot.loaded}>
      <Text>{slot.isGranted ? 'granted' : 'waiting'}</Text>
    </Pressable>
  )
}

// The six blockers saturate the shared queue (5 granted, 1 waiting).
const Host = ({
  blockers,
  remembered,
  showCold,
}: {
  blockers: boolean
  remembered: boolean
  showCold: boolean
}) => (
  <>
    {blockers ? URIS.map(uri => <Probe key={uri} uri={uri} testID={`blocker-${uri}`} />) : null}
    {remembered ? <Probe testID='remembered' uri={REMEMBERED_URI} /> : null}
    {showCold ? <Probe testID='cold' uri={COLD_URI} /> : null}
  </>
)

describe('useCoverLoadSlot', () => {
  test('lets at most 5 covers load at once and admits the next one on release', async () => {
    const { result } = await renderSlots(ALL_ON)
    await act(async () => {})

    expect(result.current.map(slot => slot.isGranted)).toEqual([
      true,
      true,
      true,
      true,
      true,
      false,
    ])

    await act(async () => result.current[0].release())

    expect(result.current[5].isGranted).toBe(true)
  })

  test('frees the slot when a cover stops waiting (unmount, uri change)', async () => {
    const { rerender, result } = await renderSlots(ALL_ON)
    await act(async () => {})
    expect(result.current[5].isGranted).toBe(false)

    await rerender({ flags: [false, true, true, true, true, true] })
    await act(async () => {})

    expect(result.current[5].isGranted).toBe(true)
  })

  test('does not request a slot while disabled', async () => {
    const { result } = await renderSlots(URIS.map(() => false))
    await act(async () => {})

    expect(result.current.every(slot => !slot.isGranted)).toBe(true)
  })

  test('renders a cover that already loaded at once on a remount, without a queue slot', async () => {
    // Load the cover once, while the queue is still free.
    const host = await render(<Host remembered blockers={false} showCold={false} />)
    await act(async () => {})
    expect(host.getByTestId('remembered')).toHaveTextContent('granted')
    await act(async () => fireEvent.press(host.getByTestId('remembered')))

    // Remount it with every slot busy: it comes back from the cache at once,
    // while a cold cover has to wait.
    await host.rerender(<Host blockers showCold remembered={false} />)
    await act(async () => {})
    expect(host.getByTestId(`blocker-${URIS[5]}`)).toHaveTextContent('waiting')

    await host.rerender(<Host blockers showCold remembered />)
    await act(async () => {})
    expect(host.getByTestId('remembered')).toHaveTextContent('granted')
    expect(host.getByTestId('cold')).toHaveTextContent('waiting')

    await host.unmount()
  })
})
