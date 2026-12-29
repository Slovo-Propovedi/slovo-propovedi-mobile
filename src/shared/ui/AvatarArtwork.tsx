import { StyleSheet, Text } from 'react-native'
import { BRAND_PLACEHOLDER_BLURHASH } from '../brand'
import { APP_ICON_URI } from '../lib/app-icon'
import { CoverImage } from './cover-image/cover-image'
import { AVATAR_CONTENT_SIZE_RATIO } from './PlaylistLetterAvatar'
import { useTheme } from './theme/ThemeContext/useTheme'
import { RADIUSES } from './theme/themed'

/**
 * Аватарка или брендовая заглушка квадратной плитки. `uri` нет — рисуется
 * брендовое изображение (`APP_ICON_URI` + `BRAND_PLACEHOLDER_BLURHASH`), поверх
 * которого можно вывести декоративную подпись (инициалы). Форму задаёт
 * `borderRadius`: `size / 2` — круг.
 * @param root0 - Пропсы плитки.
 * @param root0.borderRadius - Скругление плитки (по умолчанию `RADIUSES.low`).
 * @param root0.label - Декоративная подпись поверх заглушки, скрытая от скринридера.
 * @param root0.size - Сторона плитки в пикселях (база для размера подписи).
 * @param root0.uri - URL аватарки; `null`/`undefined` дают брендовую заглушку.
 */
export const AvatarArtwork = ({
  borderRadius = RADIUSES.low,
  label,
  size,
  uri,
}: {
  borderRadius?: number
  label?: string
  size: number
  uri?: null | string
}) => {
  const { currentTheme } = useTheme()
  const hasAvatar = uri != null

  return (
    <CoverImage
      uri={hasAvatar ? uri : APP_ICON_URI}
      blurhash={hasAvatar ? undefined : BRAND_PLACEHOLDER_BLURHASH}
      style={[styles.tile, { borderRadius, height: size, width: size }]}
    >
      {label ? (
        <Text
          accessible={false}
          style={[
            styles.label,
            { color: currentTheme.text, fontSize: size * AVATAR_CONTENT_SIZE_RATIO },
          ]}
        >
          {label}
        </Text>
      ) : null}
    </CoverImage>
  )
}

const styles = StyleSheet.create({
  label: {
    fontWeight: '600',
  },
  tile: {
    alignItems: 'center',
    justifyContent: 'center',
  },
})
