import { fireEvent } from '@testing-library/react-native'
import { type PreacherItem, usePreachers } from 'entities/preacher'
import { type APITypes } from 'shared/api'
import { preachersMocks } from 'shared/api/generated'
import { renderWithProviders } from 'shared/mocks'
import { PreacherPicker } from './PreacherPicker'

jest.mock('entities/preacher', () => ({ usePreachers: jest.fn() }))
jest.mock('expo-router', () => ({ useIsFocused: () => true }))

const mockedUsePreachers = usePreachers as jest.MockedFunction<typeof usePreachers>
const IVAN_AVATAR = 'https://cdn.test/ivan.png'
const SEARCH_LABEL = 'Поиск проповедников'

const buildPreacher = (
  id: string,
  name: string,
  avatar: null | string = null,
): APITypes.PreacherEntity =>
  preachersMocks.getPreacherControllerFindOneResponseMock({ avatar, id, name })

const makeState = (
  overrides: Partial<ReturnType<typeof usePreachers>> = {},
): ReturnType<typeof usePreachers> => ({
  hasMore: false,
  isError: false,
  isLoading: false,
  isLoadingMore: false,
  isRefreshing: false,
  loadMore: jest.fn(),
  preachers: [],
  refresh: jest.fn(),
  ...overrides,
})

const renderPicker = (selected: PreacherItem[], onToggle = jest.fn()) =>
  renderWithProviders(<PreacherPicker selected={selected} onToggle={onToggle} />)

describe('<PreacherPicker>', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockedUsePreachers.mockReturnValue(makeState())
  })

  test('lists catalog preachers with selection markers and selected preachers with remove affordance', async () => {
    const ivan = buildPreacher('p1', 'Иван', IVAN_AVATAR)
    const petr = buildPreacher('p2', 'Пётр')
    mockedUsePreachers.mockReturnValue(makeState({ preachers: [ivan, petr] }))

    const { getAllByRole, getAllByText, getByLabelText } = await renderPicker([ivan])

    expect(getAllByText('Иван').length).toBeGreaterThan(0)
    expect(getAllByRole('checkbox')[0]).toBeChecked()
    expect(getAllByRole('checkbox')[1]).not.toBeChecked()
    expect(getByLabelText('Убрать Иван')).toBeTruthy()
  })

  test('toggles a catalog preacher on press', async () => {
    const petr = buildPreacher('p2', 'Пётр')
    mockedUsePreachers.mockReturnValue(makeState({ preachers: [petr] }))
    const onToggle = jest.fn()

    const { getByText } = await renderPicker([], onToggle)
    fireEvent.press(getByText('Пётр'))

    expect(onToggle).toHaveBeenCalledWith(petr)
  })

  test('removes a selected preacher through the selected row button', async () => {
    const ivan = buildPreacher('p1', 'Иван', IVAN_AVATAR)
    mockedUsePreachers.mockReturnValue(makeState({ preachers: [ivan] }))
    const onToggle = jest.fn()

    const { getByLabelText } = await renderPicker([ivan], onToggle)
    fireEvent.press(getByLabelText('Убрать Иван'))

    expect(onToggle).toHaveBeenCalledWith(ivan)
  })

  test('passes the search text to usePreachers', async () => {
    mockedUsePreachers.mockReturnValue(makeState())
    const { getByLabelText } = await renderPicker([])

    await fireEvent.changeText(getByLabelText(SEARCH_LABEL), 'Пётр')

    expect(mockedUsePreachers).toHaveBeenLastCalledWith('Пётр')
  })

  test('shows the empty search state without phantom selected rows when the query matches nothing', async () => {
    const ivan = buildPreacher('p1', 'Иван', IVAN_AVATAR)
    mockedUsePreachers.mockReturnValue(makeState({ preachers: [] }))
    const { getByLabelText, queryByRole, queryByText } = await renderPicker([ivan])

    await fireEvent.changeText(getByLabelText(SEARCH_LABEL), 'Пётр')

    expect(queryByText('Ничего не найдено')).toBeTruthy()
    expect(queryByRole('checkbox')).toBeNull()
  })

  test('loads the next catalog page on demand', async () => {
    const ivan = buildPreacher('p1', 'Иван')
    const loadMore = jest.fn()
    mockedUsePreachers.mockReturnValue(makeState({ hasMore: true, loadMore, preachers: [ivan] }))

    const { getByText } = await renderPicker([])
    fireEvent.press(getByText('Показать ещё'))

    expect(loadMore).toHaveBeenCalledTimes(1)
  })
})
