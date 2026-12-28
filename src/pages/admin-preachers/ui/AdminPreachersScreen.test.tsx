import { act, fireEvent, screen, waitFor } from '@testing-library/react-native'
import { type APITypes } from 'shared/api'
import { preachersMocks } from 'shared/api/generated'
import { renderWithProviders } from 'shared/mocks'
import { AdminPreachersScreen } from './AdminPreachersScreen'

const mockFindAll = jest.fn()
const mockPush = jest.fn()

// useFocusEffect: capture the latest callback so tests can simulate a re-focus
// (returning to the catalog after editing a preacher).
let mockFocusCallback: () => void = () => {}

jest.mock('shared/api', () => ({
  preachersApi: {
    getPreachers: () => ({ preacherControllerFindAll: mockFindAll }),
  },
}))

jest.mock('expo-router', () => {
  const React = jest.requireActual('react') as {
    createElement: (type: unknown, props: unknown, ...children: unknown[]) => unknown
    Fragment: unknown
  }

  return {
    Stack: {
      Screen: ({ options }: { options?: { headerRight?: () => unknown } }) =>
        options?.headerRight
          ? React.createElement(React.Fragment, null, options.headerRight())
          : null,
    },
    useFocusEffect: (callback: () => () => void | void) => {
      const { useEffect } = jest.requireActual('react') as {
        useEffect: (effect: () => (() => void) | void, deps: unknown[]) => void
      }
      mockFocusCallback = callback
      useEffect(callback, [callback])
    },
    useIsFocused: () => true,
    useRouter: () => ({ push: mockPush }),
  }
})

const CREATE_LABEL = 'Создать проповедника'
const SKELETON_TEST_ID = 'admin-skeleton-row'
const LIST_TEST_ID = 'admin-preachers-list'
const PAGE_SIZE = 20

const buildPreacher = (id: string, overrides: Partial<APITypes.PreacherEntity> = {}) =>
  preachersMocks.getPreacherControllerFindOneResponseMock({
    avatar: null,
    id,
    name: `Проповедник ${id}`,
    ...overrides,
  })

const buildResponse = (preachers: APITypes.PreacherEntity[]) =>
  preachersMocks.getPreacherControllerFindAllResponseMock({
    count: preachers.length,
    preachers,
  })

describe('<AdminPreachersScreen>', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockFocusCallback = () => {}
  })

  test('renders a row per preacher and opens its editor by UUID', async () => {
    const first = buildPreacher('first')
    const second = buildPreacher('second')
    mockFindAll.mockResolvedValue(buildResponse([first, second]))

    await renderWithProviders(<AdminPreachersScreen />)

    expect(await screen.findByText(first.name)).toBeTruthy()
    expect(screen.getByText(second.name)).toBeTruthy()

    await fireEvent.press(screen.getByLabelText(`Открыть проповедника ${first.name}`))

    expect(mockPush).toHaveBeenCalledWith({
      params: { id: first.id },
      pathname: '/admin/preachers/[id]/edit',
    })
  })

  test('opens the editor in create mode from the header button', async () => {
    mockFindAll.mockResolvedValue(buildResponse([]))

    await renderWithProviders(<AdminPreachersScreen />)

    await fireEvent.press(await screen.findByLabelText(CREATE_LABEL))

    expect(mockPush).toHaveBeenCalledWith({
      params: { id: 'new' },
      pathname: '/admin/preachers/[id]/edit',
    })
  })

  test('shows skeleton rows while the catalog loads', async () => {
    mockFindAll.mockReturnValue(new Promise(() => undefined))

    await renderWithProviders(<AdminPreachersScreen />)

    expect(await screen.findByText('Проповедники')).toBeTruthy()
    expect((await screen.findAllByTestId(SKELETON_TEST_ID)).length).toBeGreaterThan(0)
  })

  test('shows the empty state when there are no preachers', async () => {
    mockFindAll.mockResolvedValue(buildResponse([]))

    await renderWithProviders(<AdminPreachersScreen />)

    expect(await screen.findByText('Проповедников пока нет')).toBeTruthy()
  })

  test('shows the load error message when the catalog fails', async () => {
    mockFindAll.mockRejectedValue(new Error('network'))

    await renderWithProviders(<AdminPreachersScreen />)

    expect(await screen.findByText('Не удалось загрузить проповедников')).toBeTruthy()
  })

  test('refetches the catalog when the screen regains focus, keeping rows visible meanwhile', async () => {
    const first = buildPreacher('first')
    const second = buildPreacher('second')
    let resolveRefresh: (response: unknown) => void = () => {}
    mockFindAll.mockResolvedValueOnce(buildResponse([first])).mockReturnValueOnce(
      new Promise(resolve => {
        resolveRefresh = resolve
      }),
    )

    await renderWithProviders(<AdminPreachersScreen />)
    await screen.findByText(first.name)
    expect(mockFindAll).toHaveBeenCalledTimes(1)

    await act(async () => {
      mockFocusCallback()
    })

    expect(screen.getByText(first.name)).toBeTruthy()
    expect(mockFindAll).toHaveBeenCalledTimes(2)

    await act(async () => {
      resolveRefresh(buildResponse([first, second]))
    })

    expect(await screen.findByText(second.name)).toBeTruthy()
  })

  test('reveals the next client-side page on end reach', async () => {
    const preachers = Array.from({ length: PAGE_SIZE + 1 }, (_, index) =>
      buildPreacher(`p${index}`),
    )
    mockFindAll.mockResolvedValue(buildResponse(preachers))

    await renderWithProviders(<AdminPreachersScreen />)
    await screen.findByText(preachers[0].name)
    expect(screen.queryByText(preachers[PAGE_SIZE].name)).toBeNull()

    await fireEvent(screen.getByTestId(LIST_TEST_ID), 'onEndReached')

    await waitFor(() =>
      expect(screen.getByTestId(LIST_TEST_ID).props.data).toHaveLength(PAGE_SIZE + 1),
    )
    expect(screen.getByTestId(LIST_TEST_ID).props.data.at(-1).id).toBe(preachers[PAGE_SIZE].id)
    expect(mockFindAll).toHaveBeenCalledTimes(1)
  })
})
