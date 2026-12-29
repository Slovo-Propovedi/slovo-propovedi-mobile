import { StyleSheet, Text, View } from 'react-native'
import { BrandedBlurBackdrop } from './BrandedBlurBackdrop'
import { CoverImage } from './cover-image/cover-image'
import { AVATAR_CONTENT_SIZE_RATIO } from './PlaylistLetterAvatar'
import { useTheme } from './theme/ThemeContext/useTheme'
import { RADIUSES } from './theme/themed'

/**
 * Аватарка или брендовая заглушка квадратной плитки. `uri` нет — рисуется
 * брендовая заглушка как у плитки `PlaylistLetterAvatar`: брендовая обложка под
 * блюром и тематической вуалью, поверх — декоративная подпись (инициалы). Форму
 * задаёт `borderRadius`: `size / 2` — круг.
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
  const tileStyle = [styles.tile, { borderRadius, height: size, width: size }]
  const labelElement = label ? (
    <Text
      accessible={false}
      style={[
        styles.label,
        { color: currentTheme.text, fontSize: size * AVATAR_CONTENT_SIZE_RATIO },
      ]}
    >
      {label}
    </Text>
  ) : null

  if (!hasAvatar)
    return (
      <View style={[...tileStyle, { backgroundColor: currentTheme.skeleton }]}>
        <BrandedBlurBackdrop />
        {labelElement}
      </View>
    )

  return (
    <CoverImage uri={uri} style={tileStyle}>
      {labelElement}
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
    overflow: 'hidden',
  },
})
