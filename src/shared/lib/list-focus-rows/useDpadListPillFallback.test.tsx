import { act } from '@testing-library/react-native'
import { renderHookWithProviders } from '../../mocks/renderWithProviders'
import { useDpadListPillFallback } from './useDpadListPillFallback'

interface TVRemoteEventLike {
  eventKeyAction?: number
  eventType: string
}

type TVRemoteHandler = (event: TVRemoteEventLike) => void

const mockPillNode = { requestTVFocus: jest.fn() }

jest.mock('../list-navigation', () => ({
  ...jest.requireActual('../list-navigation'),
  useFocusTargetNode: (slot: string) => (slot === 'miniPill' ? mockPillNode : null),
}))

jest.mock('react-native/Libraries/Components/TV/useTVEventHandler', () => ({
  __esModule: true,
  default: jest.fn(),
}))

const mockUseTVEventHandler = (
  jest.requireMock('react-native/Libraries/Components/TV/useTVEventHandler') as {
    default: jest.Mock<void, [TVRemoteHandler]>
  }
).default

const ACTION_UP = 1

const fireTVEvent = async (event: TVRemoteEventLike) => {
  const handler = mockUseTVEventHandler.mock.calls.at(-1)?.[0]

  if (!handler) throw new Error('useTVEventHandler was not called')
  await act(async () => {
    handler(event)
  })
}

const renderFallback = async ({
  enabled = true,
  isContainerFocused = true,
  isEntered = false,
}: {
  enabled?: boolean
  isContainerFocused?: boolean
  isEntered?: boolean
} = {}) =>
  renderHookWithProviders(
    (props: { isContainerFocused: boolean; isEntered: boolean }) =>
      useDpadListPillFallback({ enabled, ...props }),
    { initialProps: { isContainerFocused, isEntered } },
  )

describe('useDpadListPillFallback', () => {
  beforeEach(() => {
    mockPillNode.requestTVFocus.mockClear()
    mockUseTVEventHandler.mockClear()
  })

  test('moves focus to the pill when Down released while the closed container still holds focus', async () => {
    await renderFallback()

    await fireTVEvent({ eventKeyAction: ACTION_UP, eventType: 'down' })

    expect(mockPillNode.requestTVFocus).toHaveBeenCalledTimes(1)
  })

  test('stays out of the way once the list is entered', async () => {
    await renderFallback({ isEntered: true })

    await fireTVEvent({ eventKeyAction: ACTION_UP, eventType: 'down' })

    expect(mockPillNode.requestTVFocus).not.toHaveBeenCalled()
  })

  test('does nothing when the container does not hold focus', async () => {
    await renderFallback({ isContainerFocused: false })

    await fireTVEvent({ eventKeyAction: ACTION_UP, eventType: 'down' })

    expect(mockPillNode.requestTVFocus).not.toHaveBeenCalled()
  })

  test('ignores other keys and the key-down phase', async () => {
    await renderFallback()

    await fireTVEvent({ eventKeyAction: ACTION_UP, eventType: 'up' })
    await fireTVEvent({ eventKeyAction: 0, eventType: 'down' })

    expect(mockPillNode.requestTVFocus).not.toHaveBeenCalled()
  })
})
