import { act, fireEvent, screen } from '@testing-library/react-native'
import { Platform } from 'react-native'
import { requestNativeFocus } from 'shared/lib/tv/requestNativeFocus'
import { renderWithProviders } from 'shared/mocks'
import { type OnboardingStep } from '../lib/scenarios'
import { TourSpotlight } from './TourSpotlight'

jest.mock('shared/lib/tv/requestNativeFocus', () => ({ requestNativeFocus: jest.fn() }))

jest.mock('react-native-svg', () => {
  const { View } = jest.requireActual('react-native')

  return {
    __esModule: true,
    default: (props: object) => <View {...props} />,
    Mask: (props: object) => <View {...props} />,
    Rect: (props: object) => <View {...props} />,
  }
})

const mockedRequestNativeFocus = requestNativeFocus as jest.Mock

const STEP: OnboardingStep = { text: 'text', title: 'title' }

const extractText = (value: unknown): string => {
  if (typeof value === 'string') return value
  if (Array.isArray(value)) return value.map(extractText).join(' ')
  if (value !== null && typeof value === 'object' && 'props' in value)
    return extractText((value as { props: { children?: unknown } }).props.children)
  return ''
}

const nodeText = (instance: unknown): string =>
  extractText((instance as { props?: { children?: unknown } } | null)?.props?.children)

const spotlight = (overrides: Partial<Parameters<typeof TourSpotlight>[0]> = {}) => (
  <TourSpotlight
    holes={[]}
    step={STEP}
    width={400}
    height={800}
    isFirstVisible
    isWaitSatisfied
    displayIndex={0}
    displayTotal={2}
    stepKey='step-a'
    anchorRect={null}
    onNext={jest.fn()}
    onPrev={jest.fn()}
    onClose={jest.fn()}
    isLastVisible={false}
    highlightAreas={false}
    isWaitingForTarget={false}
    {...overrides}
  />
)

const findFocusGuide = () =>
  screen.root?.queryAll(
    node =>
      node.props.trapFocusUp === true &&
      node.props.trapFocusDown === true &&
      node.props.trapFocusLeft === true &&
      node.props.trapFocusRight === true,
  )[0]

describe('<TourSpotlight> TV focus', () => {
  let restoreIsTV: ReturnType<typeof jest.spyOn>
  let restorePlatform: ReturnType<typeof jest.replaceProperty>

  beforeEach(() => {
    mockedRequestNativeFocus.mockClear()
    restoreIsTV = jest.spyOn(Platform, 'isTV', 'get').mockReturnValue(true)
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'android')
  })

  afterEach(() => {
    restoreIsTV.mockRestore()
    restorePlatform.restore()
  })

  const layoutGuide = async (guide: ReturnType<typeof findFocusGuide>) => {
    if (!guide) throw new Error('the tour focus guide was not rendered')
    await act(async () => {
      fireEvent(guide, 'layout', { nativeEvent: { layout: { height: 800, width: 400 } } })
    })
  }

  test('traps focus inside the tour card and claims the primary Next button', async () => {
    await renderWithProviders(spotlight())
    const guide = findFocusGuide()
    expect(guide?.props.autoFocus).toBe(true)

    await layoutGuide(guide)

    expect(mockedRequestNativeFocus).toHaveBeenCalledTimes(1)
    expect(nodeText(mockedRequestNativeFocus.mock.calls[0][0])).toContain('Далее')
  })

  test('claims the Next button when the first card mounts after its target registers', async () => {
    const { rerender } = await renderWithProviders(spotlight({ isWaitingForTarget: true }))
    const waitingGuide = findFocusGuide()
    await layoutGuide(waitingGuide)
    expect(mockedRequestNativeFocus).not.toHaveBeenCalled()
    expect(waitingGuide?.props.hasTVPreferredFocus).toBe(false)

    await act(async () => {
      rerender(spotlight({ isWaitingForTarget: false }))
    })

    expect(mockedRequestNativeFocus).toHaveBeenCalledTimes(1)
    expect(nodeText(mockedRequestNativeFocus.mock.calls[0][0])).toContain('Далее')
    expect(findFocusGuide()?.props.hasTVPreferredFocus).toBe(false)
  })

  test('claims the finish button on the last card', async () => {
    await renderWithProviders(
      spotlight({ displayIndex: 1, isLastVisible: true, stepKey: 'step-last' }),
    )
    const guide = findFocusGuide()

    await layoutGuide(guide)

    expect(mockedRequestNativeFocus).toHaveBeenCalledTimes(1)
    expect(nodeText(mockedRequestNativeFocus.mock.calls[0][0])).toContain('Готово')
  })

  test('keeps focus trapped when the tour advances to the next card', async () => {
    const { rerender } = await renderWithProviders(spotlight())
    await layoutGuide(findFocusGuide())

    await act(async () => {
      rerender(spotlight({ displayIndex: 1, isLastVisible: true, stepKey: 'step-last' }))
    })

    const guide = findFocusGuide()
    expect(guide?.props.trapFocusUp).toBe(true)
    expect(guide?.props.trapFocusDown).toBe(true)
    expect(guide?.props.trapFocusLeft).toBe(true)
    expect(guide?.props.trapFocusRight).toBe(true)
    expect(screen.getByRole('button', { name: 'Завершить обзор' })).toBeTruthy()
  })

  test('re-claims the Next then Done primary when the card swaps in place', async () => {
    const { rerender } = await renderWithProviders(spotlight())
    await layoutGuide(findFocusGuide())
    expect(mockedRequestNativeFocus).toHaveBeenCalledTimes(1)
    expect(nodeText(mockedRequestNativeFocus.mock.calls[0][0])).toContain('Далее')

    await act(async () => {
      rerender(spotlight({ displayIndex: 1, stepKey: 'step-b' }))
    })
    expect(mockedRequestNativeFocus).toHaveBeenCalledTimes(2)
    expect(nodeText(mockedRequestNativeFocus.mock.calls[1][0])).toContain('Далее')

    await act(async () => {
      rerender(spotlight({ displayIndex: 2, isLastVisible: true, stepKey: 'step-last' }))
    })
    expect(mockedRequestNativeFocus).toHaveBeenCalledTimes(3)
    expect(nodeText(mockedRequestNativeFocus.mock.calls[2][0])).toContain('Готово')
    expect(
      mockedRequestNativeFocus.mock.calls.every(
        call => call[0] === mockedRequestNativeFocus.mock.calls[0][0],
      ),
    ).toBe(true)
  })
})
