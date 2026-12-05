import { StyleSheet } from 'react-native'
import { FONT_SIZES, INDENTS, MIN_TOUCH_TARGET, RADIUSES } from 'shared/ui/theme'

export const styles = StyleSheet.create({
  artwork: {
    borderRadius: RADIUSES.middle,
    height: 140,
    width: '100%',
  },
  artworkWrapper: {
    position: 'relative',
  },
  audioProgress: {
    flex: 1,
  },
  audioRow: {
    alignItems: 'center',
    borderRadius: RADIUSES.low,
    flexDirection: 'row',
    gap: INDENTS.medium,
    padding: INDENTS.medium,
  },
  card: {
    borderRadius: RADIUSES.middle,
    marginTop: INDENTS.medium,
    padding: INDENTS.medium,
  },
  cardTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '700',
    marginBottom: INDENTS.medium,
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
    lineHeight: 22,
  },
  header: {
    paddingBottom: INDENTS.medium,
  },
  listContent: {
    padding: INDENTS.medium,
  },
  mediaLink: {
    alignItems: 'center',
    borderRadius: RADIUSES.low,
    flexDirection: 'row',
    gap: INDENTS.low,
    marginTop: INDENTS.low,
    minHeight: MIN_TOUCH_TARGET,
    paddingHorizontal: INDENTS.medium,
  },
  mediaLinkText: {
    flex: 1,
    fontSize: FONT_SIZES.base,
    fontWeight: '600',
  },
  playlistRow: {
    borderRadius: RADIUSES.low,
    borderWidth: 0,
    marginBottom: 0,
    marginTop: INDENTS.low,
  },
  sectionTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: '700',
    marginTop: INDENTS.medium,
  },
  subtitle: {
    fontSize: FONT_SIZES.sm,
    marginTop: INDENTS.lowest,
  },
  timecode: {
    textDecorationLine: 'underline',
  },
  title: {
    fontSize: FONT_SIZES.h2,
    fontWeight: '700',
    marginTop: INDENTS.medium,
  },
})
