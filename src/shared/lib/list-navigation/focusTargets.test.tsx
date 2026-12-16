import { createCtx } from '@reatom/framework'
import { act } from '@testing-library/react-native'
import { Platform, Text } from 'react-native'
import { renderWithProviders } from '../../mocks/renderWithProviders'
import { usePageDownFocusTarget } from './focusTargetQueries'
import { type FocusTargetSlot, useFocusTargetRegistration } from './focusTargets'

const PAGE_LIST_TEST_ID = 'target-pageList'

jest.mock('react-native/Libraries/ReactNative/RendererProxy', () => ({
  ...jest.requireActual('react-native/Libraries/ReactNative/RendererProxy'),
  findNodeHandle: (node: unknown) => (node as { id?: number } | null)?.id ?? null,
}))

const Probe = ({ id, slot }: { id?: number; slot: FocusTargetSlot }) => {
  const register = useFocusTargetRegistration(slot)
  const down = usePageDownFocusTarget()

  return (
    <Text
      testID={`target-${slot}`}
      onLayout={() => {
        if (id !== undefined) register({ id } as never)
      }}
    >
      {down === undefined ? 'none' : down}
    </Text>
  )
}

const mountProbe = (slot: FocusTargetSlot, id: number) => <Probe id={id} slot={slot} />

const focusTarget = async (
  getByTestId: (id: string) => { props: { onLayout?: () => void } },
  slot: FocusTargetSlot,
) => {
  await act(async () => {
    getByTestId(`target-${slot}`).props.onLayout?.()
  })
}

describe('focus target chain', () => {
  let restorePlatform: ReturnType<typeof jest.replaceProperty>

  beforeEach(() => {
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'android')
  })

  afterEach(() => {
    restorePlatform.restore()
  })

  test('registers page targets and exposes the newest mounted action as the Down target', async () => {
    const ctx = createCtx()
    const { getByTestId, rerender } = await renderWithProviders(
      <>
        {mountProbe('pageList', 55)}
        {mountProbe('pageAction', 66)}
      </>,
      { ctx },
    )

    await focusTarget(getByTestId, 'pageList')
    await focusTarget(getByTestId, 'pageAction')
    expect(getByTestId(PAGE_LIST_TEST_ID)).toHaveTextContent('66')

    await rerender(<>{mountProbe('pageList', 55)}</>)

    expect(getByTestId(PAGE_LIST_TEST_ID)).toHaveTextContent('55')
  })

  test('a mounted list is the Down target before the action row registers', async () => {
    const ctx = createCtx()
    const { getByTestId } = await renderWithProviders(mountProbe('pageList', 55), { ctx })

    await focusTarget(getByTestId, 'pageList')

    expect(getByTestId(PAGE_LIST_TEST_ID)).toHaveTextContent('55')
  })

  test('the page search field wins the Down target over the action row and list', async () => {
    const ctx = createCtx()
    const { getByTestId, rerender } = await renderWithProviders(
      <>
        {mountProbe('pageList', 55)}
        {mountProbe('pageAction', 66)}
        {mountProbe('pageSearch', 77)}
      </>,
      { ctx },
    )

    await focusTarget(getByTestId, 'pageList')
    await focusTarget(getByTestId, 'pageAction')
    await focusTarget(getByTestId, 'pageSearch')
    expect(getByTestId(PAGE_LIST_TEST_ID)).toHaveTextContent('77')
    expect(getByTestId('target-pageSearch')).toHaveTextContent('77')

    // Hiding the pill releases its slot and falls back to the action row.
    await rerender(
      <>
        {mountProbe('pageList', 55)}
        {mountProbe('pageAction', 66)}
      </>,
    )

    expect(getByTestId(PAGE_LIST_TEST_ID)).toHaveTextContent('66')
  })

  test('unmounting a target removes it from the chain', async () => {
    const ctx = createCtx()
    const { getByTestId, rerender } = await renderWithProviders(mountProbe('pageList', 55), {
      ctx,
    })

    await focusTarget(getByTestId, 'pageList')
    expect(getByTestId(PAGE_LIST_TEST_ID)).toHaveTextContent('55')

    await rerender(<Text>gone</Text>)
    await rerender(<Probe slot='pageList' />)

    expect(getByTestId(PAGE_LIST_TEST_ID)).toHaveTextContent('none')
  })
})
