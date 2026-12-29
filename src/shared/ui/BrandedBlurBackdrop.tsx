import { BlurTargetView, BlurView } from 'expo-blur'
import { useRef } from 'react'
import { StyleSheet, View, type ViewInstance } from 'react-native'
import { CoverImage } from './cover-image/cover-image'
import { COLORS } from './theme/colors'
import { useTheme } from './theme/ThemeContext/useTheme'
import { withAlpha } from './theme/withAlpha'

const BLUR_INTENSITY = 50
const LIGHT_SCRIM_OPACITY = 0.6
const DARK_SCRIM_OPACITY = 0.5

/**
 * Брендовая обложка под нативным блюром и тематической вуалью — общий фон
 * плиток без обложки (`PlaylistLetterAvatar` и брендовая заглушка
 * `AvatarArtwork`). Вуаль высветляет светлую тему под тёмную букву и затемняет
 * тёмную под светлую.
 * @param root0 - Пропсы фона.
 * @param root0.testID - Тестовый идентификатор брендовой обложки.
 */
export const BrandedBlurBackdrop = ({ testID }: { testID?: string }) => {
  const { isLight } = useTheme()
  const blurTargetRef = useRef<ViewInstance>(null)
  const scrimColor = isLight
    ? withAlpha(COLORS.white, LIGHT_SCRIM_OPACITY)
    : withAlpha(COLORS.black, DARK_SCRIM_OPACITY)

  return (
    <>
      <BlurTargetView ref={blurTargetRef} style={StyleSheet.absoluteFill}>
        <CoverImage testID={testID} style={StyleSheet.absoluteFill} />
      </BlurTargetView>
      <BlurView
        intensity={BLUR_INTENSITY}
        blurTarget={blurTargetRef}
        style={StyleSheet.absoluteFill}
        tint={isLight ? 'light' : 'dark'}
        blurMethod='dimezisBlurViewSdk31Plus'
      />
      <View style={[StyleSheet.absoluteFill, { backgroundColor: scrimColor }]} />
    </>
  )
}
