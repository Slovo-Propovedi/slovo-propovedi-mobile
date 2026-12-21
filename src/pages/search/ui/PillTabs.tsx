import { Fragment, type ReactElement } from 'react'
import { ScrollView, View } from 'react-native'
import { webScrollHostProps } from 'shared/ui'
import { INDENTS } from 'shared/ui/theme'
import { createScopeInsetStyle, styles, TRACK_HEIGHT, TRACK_PADDING } from './PillTabs.styles'
import { PillTabSegment } from './PillTabSegment'
import { PillTabsScopeTrack } from './PillTabsScopeTrack'
import { usePillTabsFocusRegistration } from './usePillTabsFocusRegistration'
import { usePillTabsResultsKeys } from './usePillTabsResultsKeys'

export interface PillTabItem {
  disabled?: boolean
  key: string
  label: string
}

interface PillTabsProps {
  /** Overrides the page-gutter horizontal padding of the row content. */
  horizontalInset?: number
  items: PillTabItem[]
  /** Explicit D-pad Down target of every segment. */
  nextFocusDown?: number
  /** Explicit D-pad Left target of every segment (e.g. The search field tag). */
  nextFocusLeft?: number
  /** Explicit D-pad Up target of every segment. */
  nextFocusUp?: number
  onChange: (key: string) => void
  onDisabledPress?: () => void
  /** Results variant: publish the first segment in the page `pageTabs` chain slot. */
  registerFocusTarget?: boolean
  /** Scope only: full-width track with equal segments instead of a hugging one. */
  stretch?: boolean
  /** Whether the row's segments are part of the native tab order (visible pose). */
  tabStopsActive?: boolean
  /** Scope only: overrides the track height (segments derive from it). */
  trackHeight?: number
  value: string
  /** `scope` — glass pill track; `results` — trackless row of standalone labels. */
  variant?: 'results' | 'scope'
  /** Overrides the row's vertical breathing padding (inline field pill). */
  verticalInset?: number
  /** Page-owned wrapper around a single pill (e.g. An onboarding target). */
  wrapItem?: (item: PillTabItem, pill: ReactElement) => ReactElement
}

export const PillTabs = ({
  horizontalInset = INDENTS.high,
  items,
  nextFocusDown,
  nextFocusLeft,
  nextFocusUp,
  onChange,
  onDisabledPress,
  registerFocusTarget = false,
  stretch = false,
  tabStopsActive = true,
  trackHeight = TRACK_HEIGHT,
  value,
  variant = 'scope',
  verticalInset,
  wrapItem,
}: PillTabsProps) => {
  const isResults = variant === 'results'
  const registerFirstSegment = usePillTabsFocusRegistration(registerFocusTarget && tabStopsActive)
  const handleResultsKeyDown = usePillTabsResultsKeys(isResults && tabStopsActive)
  const segmentHeight = trackHeight - 2 * TRACK_PADDING
  const scopeInsetStyle = createScopeInsetStyle(horizontalInset, verticalInset)

  const content = items.map((item, index) => {
    const pill = (
      <PillTabSegment
        stretch={stretch}
        label={item.label}
        isResults={isResults}
        disabled={item.disabled}
        nextFocusUp={nextFocusUp}
        nextFocusDown={nextFocusDown}
        nextFocusLeft={nextFocusLeft}
        segmentHeight={segmentHeight}
        selected={item.key === value}
        tabIndex={tabStopsActive ? undefined : -1}
        onKeyDown={isResults ? handleResultsKeyDown : undefined}
        onPress={item.disabled ? onDisabledPress : () => onChange(item.key)}
        segmentRef={isResults && index === 0 ? registerFirstSegment : undefined}
      />
    )

    return <Fragment key={item.key}>{wrapItem ? wrapItem(item, pill) : pill}</Fragment>
  })

  if (isResults)
    return (
      <ScrollView
        {...webScrollHostProps()}
        horizontal
        testID='pill-tabs-scroll'
        // 'handled' keeps the first category tap from being eaten by the keyboard.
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
      {...webScrollHostProps(styles.scopeScroll)}
      horizontal
      testID='pill-tabs-scroll'
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={[styles.scopeScrollContent, scopeInsetStyle]}
    >
      {track}
    </ScrollView>
  )
}
