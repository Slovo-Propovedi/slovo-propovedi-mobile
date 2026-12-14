import * as RN from 'react-native'
import { renderWithProviders } from '../../mocks/renderWithProviders'
import { useHeaderFocusEscape, useHeaderFocusEscapeTargets } from './headerFocusEscape'

const { Platform, View } = RN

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

  test('stays inert off the Android D-pad platforms', async () => {
    restorePlatform?.restore()
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')

    const { getByTestId } = await renderEscape()

    expect(mockFindNodeHandle).not.toHaveBeenCalled()
    expect(getByTestId('readout')).toHaveTextContent('none|none|none')
  })
})
