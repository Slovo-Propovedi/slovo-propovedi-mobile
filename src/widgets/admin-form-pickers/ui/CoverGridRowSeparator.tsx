import { View } from 'react-native'
import { styles } from './styles'

/**
 * Вертикальный зазор между рядами сетки обложек. `columnWrapperStyle` задаёт
 * только промежуток между колонками, поэтому зазор строк идёт через
 * `ItemSeparatorComponent` (после последнего ряда он не рендерится).
 */
export const CoverGridRowSeparator = () => (
  <View style={styles.gridRowSeparator} testID='cover-picker-row-separator' />
)
