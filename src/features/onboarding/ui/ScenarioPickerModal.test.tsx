import { act, fireEvent, screen } from '@testing-library/react-native'
import { Platform, StyleSheet } from 'react-native'
import { renderWithProviders } from 'shared/mocks'
import { FOCUS_RING_TEST_ID } from 'shared/ui'
import { DarkTheme, INDENTS } from 'shared/ui/theme'
import { type ScenarioScope } from '../lib/scenarios'
import { onboardingTourAtom } from '../model/tour'
import { ScenarioPickerModal } from './ScenarioPickerModal'

const SCENARIO_ITEM_SELECTOR = '[role="button"]'
const CLOSE_LABEL = 'Закрыть'
const TITLE = 'Что посмотреть?'
const mockMenuRef = jest.fn()
const mockMenuKeyDown = jest.fn()
const mockUseMenuArrowFocus = jest.fn((_options: unknown) => ({
  containerRef: { current: null },
  menuProps: { onKeyDown: mockMenuKeyDown, ref: mockMenuRef },
}))

jest.mock('shared/lib/arrow-group', () => ({
  useMenuArrowFocus: (options: unknown) => mockUseMenuArrowFocus(options),
}))

const WHATS_NEW_TITLE = 'Что нового'
const WELCOME_TITLE = 'Добро пожаловать'
const SEARCH_RESULTS_TITLE = 'Результаты поиска'
const BACKUP_TITLE = 'Резервное копирование'
const SHARE_APP_TITLE = 'Поделиться приложением'

const SCREEN_GROUP_TITLE = 'На этом экране'
const GLOBAL_GROUP_TITLE = 'Глобальные'
const PLAYER_GROUP_TITLE = 'Плеер'

const mockPathname = jest.fn(() => '/listen')
const mockIsWideLayout = jest.fn(() => true)
let mockIsNonTouch = false

jest.mock('expo-router', () => ({
  usePathname: () => mockPathname(),
}))

jest.mock('shared/ui/layout', () => ({ useIsWideLayout: () => mockIsWideLayout() }))

jest.mock('shared/lib/tv', () => {
  const actual = jest.requireActual('shared/lib/tv')

  return {
    ...actual,
    isNonTouchPlatform: () => mockIsNonTouch || actual.isNonTouchPlatform(),
    useNonTouchPlatform: () => mockIsNonTouch,
  }
})

jest.mock('entities/feature-flags', () => ({
  useFeatureFlag: () => true,
}))

const renderPicker = (scope?: ScenarioScope, onClose: () => void = jest.fn()) =>
  renderWithProviders(<ScenarioPickerModal visible scope={scope} onClose={onClose} />)

const getChoiceRows = () =>
  screen.getAllByRole('button').filter(row => row.props.accessibilityLabel !== CLOSE_LABEL)

// Rows render in document order: the screen group first, then the global one.
const expectRowTitles = (titles: string[]) => {
  const rows = getChoiceRows()

  expect(rows).toHaveLength(titles.length)
  titles.forEach((title, index) => {
    expect(rows[index]).toHaveTextContent(title, { exact: false })
  })
}

describe('<ScenarioPickerModal>', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockPathname.mockReturnValue('/listen')
    mockIsWideLayout.mockReturnValue(true)
    mockIsNonTouch = false
  })

  test('offers the whats-new tour in the wide layout', async () => {
    await renderPicker()

    expect(screen.getByText(WHATS_NEW_TITLE)).toBeTruthy()
  })

  test('hides the whats-new tour in the compact layout', async () => {
    mockIsWideLayout.mockReturnValue(false)

    await renderPicker()

    expect(screen.queryByText(WHATS_NEW_TITLE)).toBeNull()
    expect(screen.getByText(WELCOME_TITLE)).toBeTruthy()
  })

  test('splits scenarios into screen and global groups on /listen', async () => {
    await renderPicker()

    expect(screen.getByText(SCREEN_GROUP_TITLE)).toBeTruthy()
    expect(screen.getByText(GLOBAL_GROUP_TITLE)).toBeTruthy()
    expectRowTitles([
      'Как слушать проповеди',
      'Плеер',
      'Плейлисты',
      SEARCH_RESULTS_TITLE,
      BACKUP_TITLE,
      SHARE_APP_TITLE,
      WELCOME_TITLE,
      WHATS_NEW_TITLE,
    ])
  })

  test('offers the non-touch scenario on a non-touch platform', async () => {
    mockIsNonTouch = true

    await renderPicker()

    expect(screen.getByText('Стрелки плеера')).toBeTruthy()
    expect(screen.getByText(SCREEN_GROUP_TITLE)).toBeTruthy()
  })

  test('keeps the five playlist tours local on the playlist screen', async () => {
    mockPathname.mockReturnValue('/listen/playlist')

    await renderPicker()

    expectRowTitles([
      'Экран плейлиста',
      'Добавление в плейлист',
      'Избранное',
      'Прослушивание без интернета',
      'Поделиться плейлистом',
      SEARCH_RESULTS_TITLE,
      BACKUP_TITLE,
      SHARE_APP_TITLE,
      WELCOME_TITLE,
      WHATS_NEW_TITLE,
    ])
  })

  test('groups backup with settings locally on the settings screen while share stays global', async () => {
    mockPathname.mockReturnValue('/settings')

    await renderPicker()

    expectRowTitles([
      'Настройки и резервные копии',
      BACKUP_TITLE,
      SEARCH_RESULTS_TITLE,
      SHARE_APP_TITLE,
      WELCOME_TITLE,
      WHATS_NEW_TITLE,
    ])
  })

  test('starts a screen tour on the current screen, skipping the lead-up', async () => {
    mockPathname.mockReturnValue('/settings')
    const { ctx, getByRole } = await renderPicker()

    await fireEvent.press(getByRole('button', { name: /Настройки и резервные копии/ }))

    expect(ctx.get(onboardingTourAtom)).toEqual({
      deckIndex: 1,
      scenarioId: 'settings',
      skippedDeckIndexes: [0],
    })
  })

  test('shows the share scenario local on the share screen while backup stays global', async () => {
    mockPathname.mockReturnValue('/share')

    await renderPicker()

    expect(screen.getByText(SCREEN_GROUP_TITLE)).toBeTruthy()
    expect(screen.getByText(GLOBAL_GROUP_TITLE)).toBeTruthy()
    expectRowTitles([
      SHARE_APP_TITLE,
      SEARCH_RESULTS_TITLE,
      BACKUP_TITLE,
      WELCOME_TITLE,
      WHATS_NEW_TITLE,
    ])
  })

  test('shows the More screen scenarios, backup and share local on /more', async () => {
    mockPathname.mockReturnValue('/more')

    await renderPicker()

    expectRowTitles([
      'История прослушивания',
      'Офлайн-режим',
      'Настройки и резервные копии',
      BACKUP_TITLE,
      SHARE_APP_TITLE,
      SEARCH_RESULTS_TITLE,
      WELCOME_TITLE,
      WHATS_NEW_TITLE,
    ])
  })

  test('skips the screen group when no scenario matches the route', async () => {
    mockPathname.mockReturnValue('/about')

    await renderPicker()

    expect(screen.queryByText(SCREEN_GROUP_TITLE)).toBeNull()
    expect(screen.getByText(GLOBAL_GROUP_TITLE)).toBeTruthy()
  })

  test('stretches the picker column to the full shell width', async () => {
    await renderPicker()

    const container = StyleSheet.flatten(screen.getByText(TITLE).parent?.parent?.props.style)

    expect(container.width).toBe('100%')
    expect(container.alignSelf).toBeUndefined()
  })

  test('bounds the scroll area and pads the last row above the system nav bar', async () => {
    await renderPicker()

    const scroll = screen.getByTestId('scenario-picker-scroll')

    expect(StyleSheet.flatten(scroll.props.contentContainerStyle)).toMatchObject({
      paddingBottom: INDENTS.low,
    })
  })

  test('renders a close button that calls onClose', async () => {
    const onClose = jest.fn()

    await renderPicker(undefined, onClose)

    await fireEvent.press(screen.getByRole('button', { name: CLOSE_LABEL }))

    expect(onClose).toHaveBeenCalledTimes(1)
  })

  test('player scope shows the player tours plus the global scenarios', async () => {
    await renderPicker('player')

    expect(screen.queryByText(SCREEN_GROUP_TITLE)).toBeNull()
    expect(screen.getByText(PLAYER_GROUP_TITLE)).toBeTruthy()
    expect(screen.getByText(GLOBAL_GROUP_TITLE)).toBeTruthy()
    expectRowTitles([
      'Экран плеера',
      'Подробнее и таймкоды',
      'Скорость прослушивания',
      'Настройка звука',
      'Избранное и плейлисты',
      SEARCH_RESULTS_TITLE,
      BACKUP_TITLE,
      SHARE_APP_TITLE,
      WELCOME_TITLE,
      WHATS_NEW_TITLE,
    ])
  })
})

describe('<ScenarioPickerModal> web keyboard autofocus', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockPathname.mockReturnValue('/listen')
    mockIsWideLayout.mockReturnValue(true)
    mockIsNonTouch = false
  })

  test('wires the open picker list to the shared menu arrow focus', async () => {
    await renderPicker()

    expect(mockUseMenuArrowFocus).toHaveBeenCalledWith({
      selector: SCENARIO_ITEM_SELECTOR,
      visible: true,
    })
    expect(mockMenuRef).toHaveBeenCalled()
  })

  test('re-arms the autofocus on every open in a close-reopen loop', async () => {
    const { rerender } = await renderWithProviders(
      <ScenarioPickerModal visible={false} onClose={jest.fn()} />,
    )

    for (let cycle = 0; cycle < 3; cycle += 1) {
      await act(async () => {
        rerender(<ScenarioPickerModal visible onClose={jest.fn()} />)
      })
      expect(mockUseMenuArrowFocus).toHaveBeenLastCalledWith({
        selector: SCENARIO_ITEM_SELECTOR,
        visible: true,
      })
      expect(mockMenuRef).toHaveBeenCalled()
      await act(async () => {
        rerender(<ScenarioPickerModal visible={false} onClose={jest.fn()} />)
      })
    }
  })
})

describe('<ScenarioPickerModal> TV focus', () => {
  let restoreIsTV: ReturnType<typeof jest.spyOn>
  let restorePlatform: ReturnType<typeof jest.replaceProperty>

  beforeEach(() => {
    restoreIsTV = jest.spyOn(Platform, 'isTV', 'get').mockReturnValue(true)
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'android')
  })

  afterEach(() => {
    restoreIsTV.mockRestore()
    restorePlatform.restore()
  })

  test('draws a focus ring on the focused choice row', async () => {
    await renderPicker()

    const row = getChoiceRows()[0]
    expect(row).toHaveProp('focusable', true)

    await act(async () => {
      fireEvent(row, 'focus')
    })

    const rings = screen.getAllByTestId(FOCUS_RING_TEST_ID)
    expect(rings.length).toBeGreaterThan(0)
    expect(rings[0]).toHaveStyle({ borderColor: DarkTheme.primary })
  })

  test('traps focus in the picker modal and claims the first row after layout', async () => {
    await renderPicker()

    const guide = screen.root?.queryAll(
      node =>
        node.props.trapFocusUp === true &&
        node.props.trapFocusDown === true &&
        node.props.trapFocusLeft === true &&
        node.props.trapFocusRight === true,
    )[0]
    if (!guide) throw new Error('the focus guide was not rendered')
    expect(guide.props.hasTVPreferredFocus).toBe(false)

    await act(async () => {
      fireEvent(guide, 'layout', { nativeEvent: { layout: { height: 300, width: 480 } } })
    })

    expect(guide.props.hasTVPreferredFocus).toBe(true)
  })
})
