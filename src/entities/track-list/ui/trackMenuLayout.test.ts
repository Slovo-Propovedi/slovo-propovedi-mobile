import { getCacheActionItem } from './trackMenuCacheAction'
import { buildTrackMenuLayout } from './trackMenuLayout'
import { type MenuActionItem } from './types'

const ADD_TO_PLAYLIST_TEXT = 'Добавить в плейлист'
const SHARE_SERMON = { id: 'sermon-1', title: 'Проповедь' }

const addToPlaylistAction = (): MenuActionItem => ({
  icon: 'add-circle',
  onPress: jest.fn(),
  primaryLabel: 'Добавить',
  section: 'playlist',
  text: ADD_TO_PLAYLIST_TEXT,
})

const favoriteAction = (): MenuActionItem => ({
  icon: 'heart-outline',
  onPress: jest.fn(),
  primaryLabel: 'Избранное',
  text: 'Добавить в избранное',
})

const buildLayout = (overrides?: Partial<Parameters<typeof buildTrackMenuLayout>[0]>) =>
  buildTrackMenuLayout({
    cacheAction: getCacheActionItem('cloud', false),
    cacheActionOnboardingTargetId: undefined,
    isCacheDisabled: false,
    isSermonCachingEnabled: true,
    leadingMenuActions: [favoriteAction()],
    menuActions: [addToPlaylistAction()],
    onShare: jest.fn(),
    onToggleCache: jest.fn(),
    shareSermon: SHARE_SERMON,
    ...overrides,
  })

describe('buildTrackMenuLayout', () => {
  test('orders the primary tiles add-to-playlist, favorite, share', () => {
    const { groups, primaryActions } = buildLayout()

    expect(primaryActions.map(action => action.label)).toEqual([
      'До\u00ADба\u00ADвить',
      'Из\u00ADбран\u00ADное',
      'По\u00ADде\u00ADлить\u00ADся',
    ])
    expect(groups.flat().map(action => action.text)).not.toContain(ADD_TO_PLAYLIST_TEXT)
  })

  test('promotes the add action carrying its onboarding target id', () => {
    const onAdd = jest.fn()
    const addAction: MenuActionItem = {
      ...addToPlaylistAction(),
      onboardingTargetId: 'playlist.row-menu-add',
      onPress: onAdd,
    }

    const { primaryActions } = buildLayout({ menuActions: [addAction] })

    expect(primaryActions[0]).toMatchObject({
      label: 'До\u00ADба\u00ADвить',
      onboardingTargetId: 'playlist.row-menu-add',
    })
    primaryActions[0].onPress()
    expect(onAdd).toHaveBeenCalledTimes(1)
  })

  test.each([
    ['cloud', false, 'Добавить в офлайн'],
    ['cached', true, 'Удалить из офлайн'],
    ['downloading', false, 'Остановить добавление в офлайн'],
    ['queued', false, 'Убрать из очереди'],
  ] as const)(
    'keeps the offline action as a row in the %s state',
    (visualState, isCached, text) => {
      const cacheAction = getCacheActionItem(visualState, isCached)

      const { groups, primaryActions } = buildLayout({
        cacheAction,
        cacheActionOnboardingTargetId: 'row.cache',
        leadingMenuActions: [],
        menuActions: [],
        shareSermon: undefined,
      })

      expect(primaryActions).toEqual([])
      expect(groups).toEqual([
        [
          {
            disabled: false,
            icon: cacheAction.icon,
            onboardingTargetId: 'row.cache',
            onPress: expect.any(Function),
            text,
          },
        ],
      ])
    },
  )

  test('demotes overflow primary actions back to rows past three tiles', () => {
    const overflow: MenuActionItem = {
      icon: 'star-outline',
      onPress: jest.fn(),
      primaryLabel: 'Ещё',
      text: 'Ещё действие',
    }

    const { groups, primaryActions } = buildLayout({
      leadingMenuActions: [favoriteAction(), overflow],
    })

    expect(primaryActions).toHaveLength(3)
    expect(groups.flat().map(action => action.text)).toContain('Поделиться проповедью')
  })
})
