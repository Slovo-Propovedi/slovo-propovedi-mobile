import Ionicons from '@expo/vector-icons/Ionicons'
import { type ComponentType, type ReactElement, type ReactNode, useEffect } from 'react'
import { ActivityIndicator, BackHandler, FlatList, Text, View } from 'react-native'
import { IconButton } from 'shared/ui/icon-button'
import { Modal } from 'shared/ui/modal'
import { COLORS, useTheme } from 'shared/ui/theme'
import { styles } from './styles'

const LOAD_ERROR = 'Не удалось загрузить элементы'
const CLOSE_LABEL = 'Закрыть'

// Общая модалка выбора из библиотеки: заголовок с кнопкой закрытия, опциональная
// шапка (поиск), состояния загрузки/ошибки/пустоты и сетка элементов. По
// умолчанию закрывается по тапу на фон; вызывающий код может оставить только
// явное закрытие (X / системный «назад» / Escape на web).
export const LibraryModal = <T,>({
  dismissOnBackdrop = true,
  emptyMessage = 'Файлов нет',
  header,
  isError,
  isLoading,
  items,
  itemSeparator,
  keyExtractor,
  numColumns = 1,
  onClose,
  renderItem,
  title,
  visible,
}: {
  dismissOnBackdrop?: boolean
  emptyMessage?: string
  header?: ReactNode
  isError: boolean
  isLoading: boolean
  items: T[]
  itemSeparator?: ComponentType
  keyExtractor: (item: T) => string
  numColumns?: number
  onClose: () => void
  renderItem: (item: T) => ReactElement
  title: string
  visible: boolean
}) => {
  const { currentTheme } = useTheme()

  // Android hardware back должен закрывать модалку, а не уводить со всего экрана.
  useEffect(() => {
    if (!visible) return undefined

    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      onClose()
      return true
    })

    return () => subscription.remove()
  }, [onClose, visible])

  return (
    <Modal
      visible={visible}
      onEscape={onClose}
      onBackdropPress={dismissOnBackdrop ? onClose : undefined}
    >
      <View style={styles.libraryHeader}>
        <Text numberOfLines={1} style={[styles.modalTitle, { color: currentTheme.text }]}>
          {title}
        </Text>
        <IconButton
          onPress={onClose}
          accessibilityLabel={CLOSE_LABEL}
          Icon={<Ionicons size={24} name='close' color={currentTheme.text} />}
        />
      </View>
      {header}
      {isLoading ? (
        <View style={styles.state}>
          <ActivityIndicator color={COLORS.primary} />
        </View>
      ) : isError ? (
        <Text style={[styles.hint, { color: currentTheme.textMuted }]}>{LOAD_ERROR}</Text>
      ) : items.length === 0 ? (
        <Text style={[styles.hint, { color: currentTheme.textMuted }]}>{emptyMessage}</Text>
      ) : (
        <FlatList
          data={items}
          numColumns={numColumns}
          keyExtractor={keyExtractor}
          ItemSeparatorComponent={itemSeparator}
          contentContainerStyle={styles.libraryList}
          renderItem={({ item }) => renderItem(item)}
          columnWrapperStyle={numColumns > 1 ? styles.libraryRow : undefined}
        />
      )}
    </Modal>
  )
}
