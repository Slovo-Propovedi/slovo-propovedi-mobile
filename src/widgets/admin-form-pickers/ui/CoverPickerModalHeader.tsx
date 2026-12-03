import Ionicons from '@expo/vector-icons/Ionicons'
import { ActivityIndicator, Text, TextInput, View } from 'react-native'
import { INPUT_LIMITS } from 'shared/lib/validation/inputLimits'
import { IconButton } from 'shared/ui/icon-button'
import { useTheme } from 'shared/ui/theme'
import { CoverModeTab } from './CoverModeTab'
import { styles } from './styles'

const SEARCH_LABEL = 'Поиск обложек по названию'
const SEARCH_PLACEHOLDER = 'Название или имя файла'
const UPLOAD_LABEL = 'Загрузить изображение'
const UPLOAD_HINT = 'Или загрузите новый файл'
const MODES = [
  { label: 'Поиск', value: 'search' },
  { label: 'Библиотека', value: 'library' },
] as const

export type CoverModalMode = (typeof MODES)[number]['value']

/**
 * Шапка модалки обложки: вкладки режима, поле поиска в режиме поиска и кнопка
 * загрузки в режиме библиотеки, прогресс и ошибка.
 * @param props - Текущий режим, состояние поиска/загрузки и обработчики.
 * @param props.error - Ошибка привязки/загрузки.
 * @param props.isSearch - Открыт ли режим поиска.
 * @param props.isUploading - Идёт загрузка нового изображения.
 * @param props.mode - Текущий режим модалки.
 * @param props.onModeChange - Переключает режим модалки.
 * @param props.onUpload - Запускает загрузку нового изображения.
 * @param props.progress - Прогресс загрузки нового изображения.
 * @param props.query - Поисковый запрос по обложкам.
 * @param props.setQuery - Меняет поисковый запрос.
 */
export const CoverPickerModalHeader = ({
  error,
  isSearch,
  isUploading,
  mode,
  onModeChange,
  onUpload,
  progress,
  query,
  setQuery,
}: {
  error: null | string
  isSearch: boolean
  isUploading: boolean
  mode: CoverModalMode
  onModeChange: (mode: CoverModalMode) => void
  onUpload: () => void
  progress: number
  query: string
  setQuery: (query: string) => void
}) => {
  const { currentTheme } = useTheme()

  return (
    <View style={styles.coverModalHeader}>
      <View style={styles.modeTabs}>
        {MODES.map(({ label, value }) => (
          <CoverModeTab
            key={value}
            label={label}
            isActive={mode === value}
            onPress={() => onModeChange(value)}
          />
        ))}
      </View>
      {isSearch ? (
        <TextInput
          autoFocus
          value={query}
          onChangeText={setQuery}
          placeholder={SEARCH_PLACEHOLDER}
          accessibilityLabel={SEARCH_LABEL}
          maxLength={INPUT_LIMITS.cover.search}
          placeholderTextColor={currentTheme.placeholder}
          style={[
            styles.searchInput,
            { borderColor: currentTheme.textMuted, color: currentTheme.text },
          ]}
        />
      ) : (
        <View style={styles.libraryActions}>
          <Text style={[styles.hint, { color: currentTheme.textMuted }]}>{UPLOAD_HINT}</Text>
          <IconButton
            onPress={onUpload}
            disabled={isUploading}
            accessibilityLabel={UPLOAD_LABEL}
            accessibilityState={{ disabled: isUploading }}
            Icon={
              isUploading ? (
                <ActivityIndicator color={currentTheme.primary} />
              ) : (
                <Ionicons size={20} name='cloud-upload-outline' color={currentTheme.primary} />
              )
            }
          />
        </View>
      )}
      {isUploading ? (
        <View style={[styles.progressTrack, { backgroundColor: currentTheme.surface }]}>
          <View style={[styles.progressFill, { width: `${progress}%` }]} />
        </View>
      ) : null}
      {error ? <Text style={[styles.hint, { color: currentTheme.primary }]}>{error}</Text> : null}
    </View>
  )
}
