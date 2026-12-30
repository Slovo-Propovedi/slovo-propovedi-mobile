import { useRef } from 'react'
import { ActivityIndicator, FlatList, Text, TextInput, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { type APITypes } from 'shared/api'
import { EmptyState, KeyboardInsetPadding } from 'shared/ui'
import { useKeyboardFieldScroll } from 'shared/ui/form'
import { INSET_SYNC_LATERAL_EDGES, InsetSyncView } from 'shared/ui/inset-sync'
import { useTheme } from 'shared/ui/theme'
import { useAdminFiles } from '../lib/useAdminFiles'
import { FileRow } from './FileRow'
import { OrphansSection } from './OrphansSection'
import { styles } from './styles'

const TITLE = 'Инструменты'
const SUBTITLE = 'Поиск по файлам хранилища и очистка осиротевших файлов.'
const SEARCH_LABEL = 'Поиск по файлам'
const SEARCH_PLACEHOLDER = 'Имя файла'
const FILES_TITLE = 'Файлы'
const NO_FILES_MESSAGE = 'Файлы не найдены'

export const AdminToolsScreen = () => {
  const { currentTheme } = useTheme()
  const { filteredFiles, isError, isLoading, query, setQuery } = useAdminFiles()
  const listRef = useRef<FlatList<APITypes.FileMetadataDto>>(null)
  const { listProps, scrollFieldIntoView } = useKeyboardFieldScroll(listRef)

  return (
    <InsetSyncView edges={INSET_SYNC_LATERAL_EDGES}>
      <SafeAreaView
        edges={['bottom']}
        style={[styles.container, { backgroundColor: currentTheme.background }]}
      >
        <FlatList
          ref={listRef}
          {...listProps}
          data={filteredFiles}
          keyboardDismissMode='on-drag'
          keyboardShouldPersistTaps='handled'
          keyExtractor={item => item.fileName}
          contentContainerStyle={styles.listContent}
          ListFooterComponent={<KeyboardInsetPadding />}
          renderItem={({ item }) => <FileRow file={item} />}
          ListEmptyComponent={isLoading ? undefined : <EmptyState message={NO_FILES_MESSAGE} />}
          ListHeaderComponent={
            <View>
              <Text style={[styles.title, { color: currentTheme.text }]}>{TITLE}</Text>
              <Text style={[styles.subtitle, { color: currentTheme.textMuted }]}>{SUBTITLE}</Text>
              <TextInput
                value={query}
                autoCorrect={false}
                autoCapitalize='none'
                onChangeText={setQuery}
                onFocus={scrollFieldIntoView}
                placeholder={SEARCH_PLACEHOLDER}
                accessibilityLabel={SEARCH_LABEL}
                placeholderTextColor={currentTheme.placeholder}
                style={[
                  styles.searchInput,
                  {
                    borderColor: currentTheme.textMuted,
                    color: currentTheme.text,
                    marginTop: 16,
                  },
                ]}
              />
              <OrphansSection />
              <Text style={[styles.sectionTitle, { color: currentTheme.text }]}>{FILES_TITLE}</Text>
              {isLoading ? <ActivityIndicator color={currentTheme.primary} /> : null}
              {isError ? (
                <Text style={[styles.error, { color: currentTheme.textMuted }]}>
                  Не удалось загрузить файлы
                </Text>
              ) : null}
            </View>
          }
        />
      </SafeAreaView>
    </InsetSyncView>
  )
}
