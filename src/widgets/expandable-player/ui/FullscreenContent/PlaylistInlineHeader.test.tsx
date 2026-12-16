import { act } from '@testing-library/react-native'
import { useEffect } from 'react'
import { Platform, Text } from 'react-native'
import { type PlaylistData } from 'entities/playlist'
import { useFocusTargetRegistration } from 'shared/lib/list-navigation'
import { type DpadFocusTarget } from 'shared/lib/tv'
import { renderWithProviders } from 'shared/mocks/renderWithProviders'
import { PlaylistInlineHeader } from './PlaylistInlineHeader'

jest.mock('expo-router', () => ({
  useIsFocused: () => true,
}))

jest.mock('shared/ui', () => ({
  ...jest.requireActual('shared/ui'),
  useListFocusTargetId: () => 77,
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
const MENU_TAG = 88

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

const renderHeader = () =>
  renderWithProviders(
    <>
      <ActionProbe />
      <PlaylistInlineHeader playlist={PLAYLIST} playlistMenuComponent={MenuStub} />
    </>,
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

    expect(focus).toMatchObject({ nextFocusDown: 77, nextFocusUp: ACTION_TAG })
  })
})
