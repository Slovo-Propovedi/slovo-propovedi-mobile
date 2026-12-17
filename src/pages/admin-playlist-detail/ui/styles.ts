import { StyleSheet } from 'react-native'
import { FONT_SIZES, INDENTS, RADIUSES } from 'shared/ui/theme'

export const styles = StyleSheet.create({
  artwork: {
    borderRadius: RADIUSES.middle,
    height: 140,
    width: '100%',
  },
  artworkWrapper: {
    position: 'relative',
  },
  centered: {
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
  },
  container: {
    flex: 1,
  },
  coverEdit: {
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.55)',
    borderRadius: RADIUSES.round,
    bottom: INDENTS.low,
    height: 32,
    justifyContent: 'center',
    position: 'absolute',
    right: INDENTS.low,
    width: 32,
  },
  description: {
    fontSize: FONT_SIZES.base,
    marginTop: INDENTS.low,
  },
  header: {
    paddingBottom: INDENTS.medium,
  },
  // DraggableFlatList renders its own wrapper without flex; on react-native-web
  // that wrapper sizes to content and the inner ScrollView never scrolls, so the
  // list tail gets clipped by body { overflow: hidden }.
  listContainer: {
    flex: 1,
  },
  listContent: {
    padding: INDENTS.medium,
  },
  listWrapper: {
    flex: 1,
  },
  sermonsHeaderRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: INDENTS.medium,
    marginTop: INDENTS.medium,
  },
  sermonsHeaderTitle: {
    flex: 1,
    fontSize: FONT_SIZES.lg,
    fontWeight: '700',
  },
  sermonsTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '700',
    marginBottom: INDENTS.medium,
    marginTop: INDENTS.medium,
  },
  stat: {
    borderRadius: RADIUSES.low,
    minWidth: 140,
    padding: INDENTS.medium,
  },
  statLabel: {
    fontSize: FONT_SIZES.sm,
  },
  stats: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: INDENTS.medium,
    marginTop: INDENTS.medium,
  },
  statValue: {
    fontSize: FONT_SIZES.md,
    fontWeight: '600',
    marginTop: INDENTS.lowest,
  },
  title: {
    fontSize: FONT_SIZES.h2,
    fontWeight: '700',
    marginTop: INDENTS.medium,
  },
})
