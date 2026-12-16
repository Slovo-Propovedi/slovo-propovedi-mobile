import * as RN from 'react-native'
import type * as ReactModule from 'react'
import { renderWithProviders } from '../../mocks/renderWithProviders'
import { useHeaderFocusEscape, useHeaderFocusEscapeTargets } from './headerFocusEscape'

const { Platform, View } = RN

const mockFocusContext = jest.requireActual<typeof ReactModule>('react').createContext(true)

jest.mock('expo-router', () => {
  const React = jest.requireActual<typeof ReactModule>('react')

  return { useIsFocused: () => React.useContext(mockFocusContext) }
})

const mockFindNodeHandle = jest.fn<null | number, [unknown]>(() => null)

jest.mock('react-native/Libraries/ReactNative/RendererProxy', () => ({
  ...jest.requireActual('react-native/Libraries/ReactNative/RendererProxy'),
  findNodeHandle: (node: unknown) => mockFindNodeHandle(node),
}))

const Probe = ({ showEnd = true }: { showEnd?: boolean }) => {
  const startRef = useHeaderFocusEscape('start')
  const endRef = useHeaderFocusEscape('end')

  return (
    <>
      <View ref={startRef} />
      {showEnd ? <View ref={endRef} /> : null}
    </>
  )
}

const Readout = () => {
  const targets = useHeaderFocusEscapeTargets()

  return (
    <RN.Text testID='readout'>
      {`${targets.up ?? 'none'}|${targets.left ?? 'none'}|${targets.right ?? 'none'}`}
    </RN.Text>
  )
}

const renderEscape = async (showEnd = true) =>
  renderWithProviders(
    <>
      <Probe showEnd={showEnd} />
      <Readout />
    </>,
  )

describe('header focus escape', () => {
  let restorePlatform: ReturnType<typeof jest.replaceProperty> | undefined

  beforeEach(() => {
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'android')
    mockFindNodeHandle.mockReset()
    mockFindNodeHandle.mockReturnValue(null)
  })

  afterEach(() => {
    restorePlatform?.restore()
  })

  test('registers the header islands as the arrow escape targets', async () => {
    mockFindNodeHandle.mockReturnValueOnce(101).mockReturnValueOnce(102)

    const { getByTestId } = await renderEscape()

    expect(getByTestId('readout')).toHaveTextContent('101|101|102')
  })

  test('drops a popped header target and exposes the previous screen island again', async () => {
    mockFindNodeHandle.mockReturnValueOnce(101).mockReturnValueOnce(102)
    const { getByTestId, rerender } = await renderEscape()

    await rerender(
      <>
        <Probe showEnd={false} />
        <Readout />
      </>,
    )

    expect(getByTestId('readout')).toHaveTextContent('101|101|none')
  })

  test('keeps only the focused screen header islands and restores them on refocus', async () => {
    mockFindNodeHandle
      .mockReturnValueOnce(101)
      .mockReturnValueOnce(102)
      .mockReturnValueOnce(201)
      .mockReturnValueOnce(202)
    const twoHeaders = (isFirstFocused: boolean) => (
      <>
        <mockFocusContext.Provider value={isFirstFocused}>
          <Probe showEnd />
        </mockFocusContext.Provider>
        <mockFocusContext.Provider value={!isFirstFocused}>
          <Probe showEnd />
        </mockFocusContext.Provider>
        <Readout />
      </>
    )
    const { getByTestId, rerender } = await renderWithProviders(twoHeaders(true))

    // The hidden screen never even resolves its native nodes.
    expect(mockFindNodeHandle).toHaveBeenCalledTimes(2)
    expect(getByTestId('readout')).toHaveTextContent('101|101|102')

    await rerender(twoHeaders(false))

    expect(getByTestId('readout')).toHaveTextContent('201|201|202')
  })

  test('stays inert off the Android D-pad platforms', async () => {
    restorePlatform?.restore()
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')

    const { getByTestId } = await renderEscape()

    expect(mockFindNodeHandle).not.toHaveBeenCalled()
    expect(getByTestId('readout')).toHaveTextContent('none|none|none')
  })
})
