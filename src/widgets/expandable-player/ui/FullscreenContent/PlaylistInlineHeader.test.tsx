import { act } from '@testing-library/react-native'
import { useEffect } from 'react'
import { Platform, Text } from 'react-native'
import { type PlaylistData } from 'entities/playlist'
import { useFocusTargetRegistration } from 'shared/lib/list-navigation'
import { type DpadFocusTarget } from 'shared/lib/tv'
import { renderWithProviders } from 'shared/mocks/renderWithProviders'
import { ListFocusTargetProvider } from 'shared/ui/list-focus-container/listFocusTarget'
import { PlaylistInlineHeader } from './PlaylistInlineHeader'

jest.mock('expo-router', () => ({
  useIsFocused: () => true,
}))

jest.mock('react-native/Libraries/Components/TV/useTVEventHandler', () => ({
  __esModule: true,
  default: jest.fn(),
}))

jest.mock('react-native/Libraries/ReactNative/RendererProxy', () => ({
  ...jest.requireActual('react-native/Libraries/ReactNative/RendererProxy'),
  findNodeHandle: (node: unknown) => (node as { id?: number } | null)?.id ?? null,
}))

const PLAYLIST: PlaylistData = {
  artwork: null,
  id: 'playlist-1',
  sermons: [],
  title: 'Плейлист',
}

const ACTION_TAG = 66
const LIST_CONTAINER_TAG = 77
const MENU_TAG = 88
const STALE_CONTEXT_TAG = 99

const capturedMenuFocus: Array<DpadFocusTarget | undefined> = []

const MenuStub = ({
  dpadFocus,
  playlist,
}: {
  dpadFocus?: DpadFocusTarget
  playlist: PlaylistData
}) => {
  capturedMenuFocus.push(dpadFocus)

  return <Text>{`menu:${playlist.title}`}</Text>
}

const ActionProbe = () => {
  const register = useFocusTargetRegistration('sheetAction')

  useEffect(() => {
    register({ id: ACTION_TAG } as never)

    return () => register(null)
  }, [register])

  return null
}

const SheetListProbe = () => {
  const register = useFocusTargetRegistration('sheetList')

  useEffect(() => {
    register({ id: LIST_CONTAINER_TAG } as never)

    return () => register(null)
  }, [register])

  return null
}

const renderHeader = () =>
  renderWithProviders(
    // A conflicting context value proves the menu uses the sheetList slot,
    // the same registration source as the progress bar's Up route.
    <ListFocusTargetProvider value={STALE_CONTEXT_TAG}>
      <ActionProbe />
      <SheetListProbe />
      <PlaylistInlineHeader playlist={PLAYLIST} playlistMenuComponent={MenuStub} />
    </ListFocusTargetProvider>,
  )

describe('<PlaylistInlineHeader>', () => {
  let restorePlatform: ReturnType<typeof jest.replaceProperty>

  beforeEach(() => {
    capturedMenuFocus.length = 0
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'android')
  })

  afterEach(() => {
    restorePlatform.restore()
  })

  test('wires the playlist menu into the sheet chain above the list container', async () => {
    await renderHeader()

    const focus = capturedMenuFocus.at(-1)
    const ref = focus?.ref
    expect(ref).toEqual(expect.any(Function))
    await act(async () => {
      if (typeof ref === 'function') ref({ id: MENU_TAG } as never)
    })

    expect(focus).toMatchObject({
      nextFocusDown: LIST_CONTAINER_TAG,
      nextFocusUp: ACTION_TAG,
    })
    expect(focus?.onFocus).toEqual(expect.any(Function))
    expect(focus?.onBlur).toEqual(expect.any(Function))
    expect(focus?.nextFocusDown).not.toBe(STALE_CONTEXT_TAG)
  })
})
