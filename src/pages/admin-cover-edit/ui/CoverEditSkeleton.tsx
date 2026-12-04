import { StyleSheet, View } from 'react-native'
import { SkeletonBar } from 'shared/ui/admin-skeleton'
import { FONT_SIZES, INDENTS, RADIUSES, useTheme } from 'shared/ui/theme'
import { COLOR_ACTION_SIZE, HEX_INPUT_WIDTH, styles, SWATCH_SIZE } from './styles'

const COLOR_ROW_KEYS = ['primary', 'bottom']

// Loading placeholder shaped like the real cover editor: preview, file caption
// and dimensions, the label island, the two colour rows and the BlurHash island
// with its component row and preview.
export const CoverEditSkeleton = () => {
  const { currentTheme } = useTheme()
  const cardStyle = [styles.sectionCard, { backgroundColor: currentTheme.surface }]

  return (
    <View style={styles.listContent}>
      <View testID='cover-edit-skeleton-preview'>
        <SkeletonBar style={styles.image} />
      </View>
      <SkeletonBar style={skeletonStyles.caption} />
      <SkeletonBar style={skeletonStyles.dimensions} />
      <View style={cardStyle} testID='cover-edit-skeleton-label'>
        <SkeletonBar style={skeletonStyles.sectionTitle} />
        <SkeletonBar style={skeletonStyles.labelInput} />
      </View>
      <View style={cardStyle} testID='cover-edit-skeleton-colors'>
        <SkeletonBar style={skeletonStyles.sectionTitle} />
        {COLOR_ROW_KEYS.map(key => (
          <View key={key} style={skeletonStyles.colorRow} testID='cover-edit-skeleton-color-row'>
            <SkeletonBar style={skeletonStyles.rowLabel} />
            <SkeletonBar style={skeletonStyles.swatch} />
            <SkeletonBar style={skeletonStyles.hexField} />
            <SkeletonBar style={skeletonStyles.actionButton} />
            <SkeletonBar style={skeletonStyles.actionButton} />
          </View>
        ))}
      </View>
      <View style={cardStyle} testID='cover-edit-skeleton-blurhash'>
        <View style={skeletonStyles.titleRow}>
          <SkeletonBar style={skeletonStyles.sectionTitleInline} />
          <SkeletonBar style={skeletonStyles.actionButton} />
        </View>
        <View style={skeletonStyles.colorRow}>
          <SkeletonBar style={skeletonStyles.rowLabel} />
          <SkeletonBar style={skeletonStyles.componentInput} />
          <SkeletonBar style={skeletonStyles.componentInput} />
          <SkeletonBar style={skeletonStyles.actionButton} />
        </View>
        <SkeletonBar style={skeletonStyles.blurhashPreview} />
      </View>
    </View>
  )
}

const skeletonStyles = StyleSheet.create({
  actionButton: {
    height: COLOR_ACTION_SIZE,
    width: COLOR_ACTION_SIZE,
  },
  blurhashPreview: {
    borderRadius: RADIUSES.middle,
    height: 120,
    marginTop: INDENTS.low,
    width: '100%',
  },
  caption: {
    alignSelf: 'center',
    height: FONT_SIZES.sm,
    marginTop: INDENTS.low,
    width: '45%',
  },
  colorRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: INDENTS.low,
    marginTop: INDENTS.low,
  },
  componentInput: { height: 32, width: 48 },
  dimensions: {
    alignSelf: 'center',
    height: FONT_SIZES.sm,
    marginTop: INDENTS.lowest,
    width: '18%',
  },
  hexField: {
    height: 24,
    width: HEX_INPUT_WIDTH + INDENTS.low * 2 + 8,
  },
  labelInput: { height: 40, marginTop: INDENTS.low, width: '100%' },
  rowLabel: { flex: 1, height: FONT_SIZES.base },
  sectionTitle: {
    height: FONT_SIZES.lg,
    marginBottom: INDENTS.low,
    width: '45%',
  },
  sectionTitleInline: { height: FONT_SIZES.lg, width: '45%' },
  swatch: { height: SWATCH_SIZE, width: SWATCH_SIZE },
  titleRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: INDENTS.low,
  },
})
