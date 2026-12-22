import { Ionicons } from '@expo/vector-icons'
import { OnboardingTarget } from 'features/onboarding'
import { getListItemCardArtworkSize, ListItemBase } from 'entities/list-item'
import { type ListFocusGate } from 'shared/lib/list-navigation'
import { useLayoutBaseWidth } from 'shared/ui/layout'
import { INDENTS, useTheme } from 'shared/ui/theme'
import { MyPlaylistsMarkerAvatar } from './MyPlaylistsMarkerAvatar'

const CREATE_ICON = 'add'
const CREATE_TITLE = 'Создать плейлист'
// Card rows carry no own bottom margin (the server list spaces them with a
// separator); this list has none, so the row keeps the previous rhythm. The
// normal-view list content has no horizontal padding, so the row self-margins
// to the 24dp gutter like the playlist rows above it.
const ROW_STYLE = { marginBottom: INDENTS.medium, marginHorizontal: INDENTS.middle }

// Строка «Создать плейлист»: завершает список (футер), не перетаскивается.
// Плюс лежит в слоте обложки `card`-строки серверного списка плейлистов
// (`PlaylistListItem`), поэтому кнопка совпадает по размеру со строками
// плейлистов.
export const MyPlaylistsCreateRow = ({
  listFocus,
  onboardingTargetId,
  onPress,
}: {
  listFocus?: ListFocusGate
  onboardingTargetId?: string
  onPress: () => void
}) => {
  const { currentTheme } = useTheme()
  const baseWidth = useLayoutBaseWidth()

  return (
    <OnboardingTarget id={onboardingTargetId}>
      <ListItemBase
        onPress={onPress}
        style={ROW_STYLE}
        title={CREATE_TITLE}
        listFocus={listFocus}
        artworkNode={
          <MyPlaylistsMarkerAvatar
            size={getListItemCardArtworkSize(baseWidth)}
            renderIcon={iconSize => (
              <Ionicons size={iconSize} name={CREATE_ICON} color={currentTheme.primary} />
            )}
          />
        }
      />
    </OnboardingTarget>
  )
}
