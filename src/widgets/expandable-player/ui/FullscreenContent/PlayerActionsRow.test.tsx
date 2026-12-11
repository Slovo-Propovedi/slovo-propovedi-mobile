import { screen } from '@testing-library/react-native'
import { type ReactNode } from 'react'
import { StyleSheet } from 'react-native'
import { renderWithProviders } from 'shared/mocks'
import { LightTheme } from 'shared/ui/theme'
import { createStyles } from '../ExpandablePlayer/styles'
import { PlayerActionsRow } from './PlayerActionsRow'

jest.mock('features/onboarding', () => ({
  OnboardingTarget: ({ children }: { children: ReactNode }) => children,
}))

const STYLES = createStyles(LightTheme)
const OPEN_PLAYLIST_LABEL = 'Открыть плейлист'
const BACK_TO_COVER_LABEL = 'Показать обложку'
const REPEAT_LABEL = 'Повтор: выключен'
const MENU_LABEL = 'Меню плеера'

const renderRow = (isPlaylistOpen = false) =>
  renderWithProviders(
    <PlayerActionsRow
      styles={STYLES}
      canOpenPlaylist
      onOpenPlaylist={jest.fn()}
      playlistCoverColor='#445566'
      isPlaylistOpen={isPlaylistOpen}
    />,
  )

describe('<PlayerActionsRow>', () => {
  test('keeps only the playlist toggle after repeat and the menu moved up', async () => {
    const { getByRole, queryByLabelText } = await renderRow()

    expect(getByRole('button', { name: OPEN_PLAYLIST_LABEL })).toBeTruthy()
    expect(queryByLabelText(REPEAT_LABEL)).toBeNull()
    expect(queryByLabelText(MENU_LABEL)).toBeNull()
  })

  test('centers the remaining toggle', async () => {
    await renderRow()

    const row = screen.root?.queryAll(node => {
      const style = StyleSheet.flatten(node.props.style)

      return style?.flexDirection === 'row' && style?.justifyContent === 'center'
    })[0]

    expect(row).toBeTruthy()
  })

  test('keeps the back-to-cover state in list mode', async () => {
    const { getByRole } = await renderRow(true)

    expect(getByRole('button', { name: BACK_TO_COVER_LABEL })).toBeTruthy()
  })
})
