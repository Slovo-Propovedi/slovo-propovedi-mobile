import { act, fireEvent, screen } from '@testing-library/react-native'
import { Platform, Text, View, type ViewInstance } from 'react-native'
import { requestNativeFocus } from '../../lib/tv/requestNativeFocus'
import { renderWithProviders } from '../../mocks/renderWithProviders'
import { useTvModalFocusRole } from './tvModalFocusContext'
import { TvModalFocusScope } from './TvModalFocusScope'

jest.mock('../../lib/tv/requestNativeFocus', () => ({
  requestNativeFocus: jest.fn(),
}))

const mockedRequestNativeFocus = requestNativeFocus as jest.Mock
const CONTENT = 'modal content'

const findFocusGuide = () =>
  screen.root?.queryAll(
    node =>
      node.props.trapFocusUp === true &&
      node.props.trapFocusDown === true &&
      node.props.trapFocusLeft === true &&
      node.props.trapFocusRight === true,
  ) ?? []

describe('<TvModalFocusScope>', () => {
  let isTvSpy: jest.SpyInstance

  beforeEach(() => {
    isTvSpy = jest.spyOn(Platform, 'isTV', 'get').mockReturnValue(false)
    mockedRequestNativeFocus.mockClear()
  })

  afterEach(() => {
    isTvSpy.mockRestore()
    jest.restoreAllMocks()
  })

  test('leaves the modal content untouched on phones and web', async () => {
    jest.replaceProperty(Platform, 'OS', 'ios')
    await renderWithProviders(
      <TvModalFocusScope>
        <Text>{CONTENT}</Text>
      </TvModalFocusScope>,
    )

    expect(screen.getByText(CONTENT)).toBeTruthy()
    expect(findFocusGuide()).toHaveLength(0)
  })

  test('traps D-pad focus inside the modal and arms focus after layout on TV', async () => {
    isTvSpy.mockReturnValue(true)
    jest.replaceProperty(Platform, 'OS', 'android')
    await renderWithProviders(
      <TvModalFocusScope>
        <Text>{CONTENT}</Text>
      </TvModalFocusScope>,
    )

    const guide = findFocusGuide()[0]
    expect(guide).toBeTruthy()
    expect(guide?.props.autoFocus).toBe(true)
    expect(guide?.props.hasTVPreferredFocus).toBe(false)

    await fireEvent(guide, 'layout', { nativeEvent: { layout: { height: 120, width: 300 } } })

    expect(findFocusGuide()[0]?.props.hasTVPreferredFocus).toBe(true)
  })

  test('claims an explicit primary action instead of the first focusable child on TV', async () => {
    isTvSpy.mockReturnValue(true)
    jest.replaceProperty(Platform, 'OS', 'android')
    const primaryAction = { requestTVFocus: jest.fn() } as unknown as ViewInstance
    const initialFocusRef = { current: primaryAction }
    await renderWithProviders(
      <TvModalFocusScope initialFocusRef={initialFocusRef}>
        <Text>{CONTENT}</Text>
      </TvModalFocusScope>,
    )

    const guide = findFocusGuide()[0]
    if (!guide) throw new Error('focus guide was not rendered')
    expect(guide.props.hasTVPreferredFocus).toBe(false)

    await fireEvent(guide, 'layout', { nativeEvent: { layout: { height: 120, width: 300 } } })

    expect(guide.props.hasTVPreferredFocus).toBe(false)
    expect(mockedRequestNativeFocus).toHaveBeenCalledTimes(1)
    expect(mockedRequestNativeFocus).toHaveBeenCalledWith(primaryAction)
  })

  test('re-arms from the scope fallback when a primary registers after layout', async () => {
    isTvSpy.mockReturnValue(true)
    jest.replaceProperty(Platform, 'OS', 'android')
    const { rerender } = await renderWithProviders(
      <TvModalFocusScope>
        <Text>{CONTENT}</Text>
      </TvModalFocusScope>,
    )

    const guide = findFocusGuide()[0]
    if (!guide) throw new Error('focus guide was not rendered')
    await fireEvent(guide, 'layout', { nativeEvent: { layout: { height: 120, width: 300 } } })
    expect(guide.props.hasTVPreferredFocus).toBe(true)
    expect(mockedRequestNativeFocus).not.toHaveBeenCalled()

    await act(async () => {
      rerender(
        <TvModalFocusScope>
          <Text>{CONTENT}</Text>
          <LatePrimary />
        </TvModalFocusScope>,
      )
    })

    expect(mockedRequestNativeFocus).toHaveBeenCalledTimes(1)
    expect(findFocusGuide()[0]?.props.hasTVPreferredFocus).toBe(false)
  })
})

const LatePrimary = () => {
  const setPrimaryRef = useTvModalFocusRole<ViewInstance>('primary')

  return <View ref={setPrimaryRef} accessibilityLabel='late-primary' />
}
