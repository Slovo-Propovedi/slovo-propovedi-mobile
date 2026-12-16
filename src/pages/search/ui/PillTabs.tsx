import { Fragment, type ReactElement } from 'react'
import { ScrollView, View } from 'react-native'
import { INDENTS } from 'shared/ui/theme'
import { styles, TRACK_HEIGHT, TRACK_PADDING } from './PillTabs.styles'
import { PillTabSegment } from './PillTabSegment'
import { PillTabsScopeTrack } from './PillTabsScopeTrack'

export interface PillTabItem {
  disabled?: boolean
  key: string
  label: string
}

interface PillTabsProps {
  /** Overrides the page-gutter horizontal padding of the row content. */
  horizontalInset?: number
  items: PillTabItem[]
  /** Explicit D-pad Left target of every segment (e.g. The search field tag). */
  nextFocusLeft?: number
  onChange: (key: string) => void
  onDisabledPress?: () => void
  /** Scope only: full-width track with equal segments instead of a hugging one. */
  stretch?: boolean
  /** Scope only: overrides the track height (segments derive from it). */
  trackHeight?: number
  value: string
  /**
   * `scope` — glass pill track with a gray selection.
   * `results` — trackless row of standalone labels; the selected item is an accent pill.
   */
  variant?: 'results' | 'scope'
  /** Overrides the row's vertical breathing padding (inline field pill). */
  verticalInset?: number
  /** Page-owned wrapper around a single pill (e.g. An onboarding target). */
  wrapItem?: (item: PillTabItem, pill: ReactElement) => ReactElement
}

export const PillTabs = ({
  horizontalInset = INDENTS.high,
  items,
  nextFocusLeft,
  onChange,
  onDisabledPress,
  stretch = false,
  trackHeight = TRACK_HEIGHT,
  value,
  variant = 'scope',
  verticalInset,
  wrapItem,
}: PillTabsProps) => {
  const isResults = variant === 'results'
  const segmentHeight = trackHeight - 2 * TRACK_PADDING
  const scopeInsetStyle = {
    paddingHorizontal: horizontalInset,
    ...(verticalInset === undefined
      ? {}
      : { paddingBottom: verticalInset, paddingTop: verticalInset }),
  }

  const content = items.map(item => {
    const pill = (
      <PillTabSegment
        stretch={stretch}
        label={item.label}
        isResults={isResults}
        disabled={item.disabled}
        nextFocusLeft={nextFocusLeft}
        segmentHeight={segmentHeight}
        selected={item.key === value}
        onPress={item.disabled ? onDisabledPress : () => onChange(item.key)}
      />
    )

    return <Fragment key={item.key}>{wrapItem ? wrapItem(item, pill) : pill}</Fragment>
  })

  if (isResults)
    return (
      <ScrollView
        horizontal
        testID='pill-tabs-scroll'
        // The page is driven by the bottom search field, so the keyboard is up
        // while the user picks a category. The default 'never' would make this
        // ScrollView capture that first tap to dismiss the keyboard and swallow
        // the press; 'handled' lets the tapped pill fire.
        keyboardShouldPersistTaps='handled'
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={[styles.resultsRow, { paddingHorizontal: horizontalInset }]}
      >
        {content}
      </ScrollView>
    )

  const track = (
    <PillTabsScopeTrack stretch={stretch} trackHeight={trackHeight}>
      {content}
    </PillTabsScopeTrack>
  )

  if (stretch)
    return (
      <View testID='pill-tabs-stretch-row' style={[styles.scopeRow, scopeInsetStyle]}>
        {track}
      </View>
    )

  return (
    <ScrollView
      horizontal
      testID='pill-tabs-scroll'
      style={styles.scopeScroll}
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={[styles.scopeScrollContent, scopeInsetStyle]}
    >
      {track}
    </ScrollView>
  )
}
