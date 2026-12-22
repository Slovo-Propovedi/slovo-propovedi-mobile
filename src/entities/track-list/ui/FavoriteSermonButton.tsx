import { Ionicons } from '@expo/vector-icons'
import { type FocusEvent, type StyleProp, type ViewStyle } from 'react-native'
import { useFavoriteSermon } from 'entities/playlist/@x/track-list'
import { type ListFocusStopBindings } from 'shared/lib/list-navigation'
import { isDpadNavigationPlatform } from 'shared/lib/tv'
import { type SermonShape } from 'shared/model'
import { IconButton } from 'shared/ui/icon-button'
import { useTheme } from 'shared/ui/theme'

const ADD_TO_FAVORITES_LABEL = 'Добавить в избранное'
const REMOVE_FROM_FAVORITES_LABEL = 'Убрать из избранного'
const HEART_ICON_SIZE = 22

/**
 * Сердечко «в избранном» для строки проповеди.
 *
 * Состояние и переключение берутся из `useFavoriteSermon`: клик пишет проповедь
 * в локальный плейлист «Избранные» (или убирает её оттуда).
 * @param root0 - Свойства кнопки.
 * @param root0.focus - Its roving member-stop bindings when the row lists the
 *   heart as a stop (row → ⋯ → ♥); undefined keeps the heart out of the D-pad chain.
 * @param root0.sermon - Проповедь строки.
 * @param root0.style - Внешние стили кнопки (например, отступы строки).
 */
export const FavoriteSermonButton = ({
  focus,
  sermon,
  style,
}: {
  focus?: ListFocusStopBindings
  sermon: SermonShape
  style?: StyleProp<ViewStyle>
}) => {
  const { currentTheme } = useTheme()
  const { isFavorite, toggleFavorite } = useFavoriteSermon(sermon)
  const handleFocus =
    focus === undefined
      ? undefined
      : (event: FocusEvent) => {
          // A native focus event must not bubble to the row stop and overwrite
          // the heart's ordinal; on web the list re-anchors on the stop too.
          if (focus.native != null) event?.stopPropagation?.()
          focus.onFocus?.()
        }

  return (
    <IconButton
      style={style}
      ref={focus?.ref}
      onFocus={handleFocus}
      onBlur={focus?.onBlur}
      onPress={toggleFavorite}
      tabIndex={focus?.tabIndex}
      {...focus?.native}
      accessibilityLabel={isFavorite ? REMOVE_FROM_FAVORITES_LABEL : ADD_TO_FAVORITES_LABEL}
      focusable={focus?.native?.focusable ?? (isDpadNavigationPlatform() ? false : undefined)}
      Icon={
        <Ionicons
          size={HEART_ICON_SIZE}
          name={isFavorite ? 'heart' : 'heart-outline'}
          color={isFavorite ? currentTheme.primary : currentTheme.textMuted}
        />
      }
    />
  )
}
