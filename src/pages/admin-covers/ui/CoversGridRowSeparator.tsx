import { View } from 'react-native'
import { styles } from './styles'

/**
 * Vertical gap between covers grid rows. `columnWrapperStyle` spaces the
 * columns only, so the row gap comes from the list item separator.
 */
export const CoversGridRowSeparator = () => (
  <View style={styles.gridRowSeparator} testID='covers-grid-row-separator' />
)
