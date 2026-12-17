import { act, fireEvent, screen } from '@testing-library/react-native'
import { createRef, forwardRef, useImperativeHandle } from 'react'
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
const GUIDE_MISSING = 'focus guide was not rendered'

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
    if (!guide) throw new Error(GUIDE_MISSING)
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
    if (!guide) throw new Error(GUIDE_MISSING)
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

  test('claims a registering primary synchronously once the scope has laid out', async () => {
    isTvSpy.mockReturnValue(true)
    jest.replaceProperty(Platform, 'OS', 'android')
    const probeRef = createRef<{ register: (node: null | ViewInstance) => void }>()

    await renderWithProviders(
      <TvModalFocusScope>
        <Text>{CONTENT}</Text>
        <RegisterProbe ref={probeRef} />
      </TvModalFocusScope>,
    )
    const guide = findFocusGuide()[0]
    if (!guide) throw new Error(GUIDE_MISSING)
    await fireEvent(guide, 'layout', { nativeEvent: { layout: { height: 120, width: 300 } } })
    const registerPrimary = probeRef.current?.register
    if (!registerPrimary) throw new Error('register probe was not attached')
    const primary = { accessibilityLabel: 'late-primary' } as unknown as ViewInstance

    let callsAtRegistration = 0
    await act(async () => {
      registerPrimary(primary)
      // The claim happens inside the ref callback itself — no render/effect tick in between.
      callsAtRegistration = mockedRequestNativeFocus.mock.calls.length
    })

    expect(callsAtRegistration).toBe(1)
    expect(mockedRequestNativeFocus).toHaveBeenCalledWith(primary)
    expect(mockedRequestNativeFocus).toHaveBeenCalledTimes(1)
  })

  test('re-claims the primary when the claim key changes without a remount', async () => {
    isTvSpy.mockReturnValue(true)
    jest.replaceProperty(Platform, 'OS', 'android')
    const { rerender } = await renderWithProviders(
      <TvModalFocusScope claimKey='step-a'>
        <LatePrimary />
      </TvModalFocusScope>,
    )

    const guide = findFocusGuide()[0]
    if (!guide) throw new Error(GUIDE_MISSING)
    await fireEvent(guide, 'layout', { nativeEvent: { layout: { height: 120, width: 300 } } })
    expect(mockedRequestNativeFocus).toHaveBeenCalledTimes(1)

    await act(async () => {
      rerender(
        <TvModalFocusScope claimKey='step-b'>
          <LatePrimary />
        </TvModalFocusScope>,
      )
    })

    expect(mockedRequestNativeFocus).toHaveBeenCalledTimes(2)
    expect(mockedRequestNativeFocus.mock.calls[1][0]).toBe(
      mockedRequestNativeFocus.mock.calls[0][0],
    )
  })

  test('does not re-claim on a re-render with the same claim key', async () => {
    isTvSpy.mockReturnValue(true)
    jest.replaceProperty(Platform, 'OS', 'android')
    const { rerender } = await renderWithProviders(
      <TvModalFocusScope claimKey='step-a'>
        <LatePrimary />
      </TvModalFocusScope>,
    )

    const guide = findFocusGuide()[0]
    if (!guide) throw new Error(GUIDE_MISSING)
    await fireEvent(guide, 'layout', { nativeEvent: { layout: { height: 120, width: 300 } } })
    expect(mockedRequestNativeFocus).toHaveBeenCalledTimes(1)

    await act(async () => {
      rerender(
        <TvModalFocusScope claimKey='step-a'>
          <LatePrimary />
        </TvModalFocusScope>,
      )
    })

    expect(mockedRequestNativeFocus).toHaveBeenCalledTimes(1)
  })
})

const LatePrimary = () => {
  const setPrimaryRef = useTvModalFocusRole<ViewInstance>('primary')

  return <View ref={setPrimaryRef} accessibilityLabel='late-primary' />
}

const RegisterProbe = forwardRef<{ register: (node: null | ViewInstance) => void }>(
  function RegisterProbeBody(_props, ref) {
    const register = useTvModalFocusRole<ViewInstance>('primary')
    useImperativeHandle(ref, () => ({ register }), [register])
    return null
  },
)
