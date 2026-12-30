import { ActivityIndicator, View } from 'react-native'
import { KeyboardInsetPadding } from 'shared/ui'
import { useTheme } from 'shared/ui/theme'
import { styles } from './styles'

// Подвал сетки обложек: индикатор подгрузки следующей страницы и клавиатурный
// отступ для прокрутки сфокусированного поля над клавиатурой.
export const CoversListFooter = ({ isLoadingMore }: { isLoadingMore: boolean }) => {
  const { currentTheme } = useTheme()

  return (
    <>
      {isLoadingMore ? (
        <View style={styles.footer}>
          <ActivityIndicator color={currentTheme.primary} />
        </View>
      ) : null}
      <KeyboardInsetPadding />
    </>
  )
}
