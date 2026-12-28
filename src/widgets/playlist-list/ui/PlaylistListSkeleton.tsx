import { StatusBar, type StatusBarStyle } from 'expo-status-bar'
import { Fragment } from 'react'
import { StyleSheet, View } from 'react-native'
import { FONT_SIZES, INDENTS, RADIUSES, useTheme } from 'shared/ui/theme'
import { TITLE_TOP_GAP, useCollapsingHeader } from '../lib/useCollapsingHeader'
import { PlaylistListItem } from './PlaylistListItem'
import { PlaylistListSeparator } from './PlaylistListSeparator'

const DEFAULT_ROW_COUNT = 6

// Плейсхолдер тела списка плейлистов: тот же верхний отступ хедера, заголовок
// с full-bleed hairline и ритм строк, что у `PlaylistList`, только строки —
// пульсирующие скелетоны.
export const PlaylistListSkeleton = ({ rowCount = DEFAULT_ROW_COUNT }: { rowCount?: number }) => {
  const { currentTheme, isLight } = useTheme()
  const { headerHeight } = useCollapsingHeader()
  const statusBarStyle: StatusBarStyle = isLight ? 'dark' : 'light'

  return (
    <View style={[styles.container, { backgroundColor: currentTheme.background }]}>
      <StatusBar style={statusBarStyle} />
      <View style={{ paddingTop: headerHeight + TITLE_TOP_GAP }}>
        <View style={styles.titleContainer}>
          <View style={[styles.titleBar, { backgroundColor: currentTheme.card }]} />
        </View>
        <View style={[styles.topHairline, { borderTopColor: currentTheme.surface }]} />
      </View>
      {Array.from({ length: rowCount }, (_, index) => (
        <Fragment key={index}>
          {index > 0 && <PlaylistListSeparator />}
          <PlaylistListItem.Skeleton />
        </Fragment>
      ))}
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  titleBar: {
    borderRadius: RADIUSES.low,
    height: FONT_SIZES.h1,
    width: '50%',
  },
  titleContainer: {
    alignItems: 'center',
    paddingBottom: INDENTS.high,
    paddingHorizontal: INDENTS.high,
  },
  topHairline: { borderTopWidth: StyleSheet.hairlineWidth },
})
