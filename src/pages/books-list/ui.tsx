import { useLocalSearchParams, useRouter } from 'expo-router'
import { ScrollView, StyleSheet, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { type BookData, booksArraySchema } from 'entities/sermon'
import { useThemedScrollThumbRef } from 'shared/lib/scrollbar-tint'
import { getParseJsonWithSchema } from 'shared/model'
import { ListItemSize, type OnPressTouchableListItem, TouchableListItem } from 'shared/ui'
import { FONT_SIZES, INDENTS, useTheme } from 'shared/ui/theme'

const parseBooks = getParseJsonWithSchema(booksArraySchema)

export const BooksListScreen = () => {
  const { top } = useSafeAreaInsets()
  const { currentTheme } = useTheme()
  const router = useRouter()
  const params = useLocalSearchParams<{ books: string; title: string }>()

  const books = parseBooks(params.books ?? null) ?? []
  const title = params.title || ''
  const scrollThumbRef = useThemedScrollThumbRef()

  const onPressListItem: OnPressTouchableListItem<BookData> = data => {
    router.push({
      params: { book: JSON.stringify(data) },
      pathname: '/read/book-reader',
    })
  }

  return (
    <ScrollView
      ref={scrollThumbRef}
      style={[styles.container, { backgroundColor: currentTheme.background }]}
    >
      <View style={[styles.titleContainer, { top }]}>
        <Text style={[styles.title, { color: currentTheme.text }]}>{title}</Text>
      </View>

      <View style={styles.list}>
        {books.map(book => (
          <TouchableListItem
            data={book}
            key={book.id}
            onPress={onPressListItem}
            size={ListItemSize.Middle}
          />
        ))}
      </View>
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  list: { paddingLeft: INDENTS.high },
  title: {
    fontSize: FONT_SIZES.h1,
    paddingVertical: INDENTS.high,
  },
  titleContainer: {
    alignItems: 'center',
    paddingBottom: INDENTS.high,
  },
})
