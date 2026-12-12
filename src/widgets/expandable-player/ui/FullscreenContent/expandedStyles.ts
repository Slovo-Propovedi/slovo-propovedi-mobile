import { type ThemeColors } from 'shared/ui/theme'
import { expandedBoundaryHintStyles } from './expandedBoundaryHintStyles'
import { expandedControlsStyles } from './expandedControlsStyles'
import { expandedDescriptionStyles } from './expandedDescriptionStyles'
import { expandedLayoutStyles } from './expandedLayoutStyles'
import { expandedProgressStyles } from './expandedProgressStyles'
import { expandedTrackStyles } from './expandedTrackStyles'
import { grabberStyles } from './grabberStyles'

export const createExpandedStyles = (_theme: ThemeColors) => ({
  ...expandedBoundaryHintStyles,
  ...expandedControlsStyles,
  ...expandedDescriptionStyles,
  ...expandedLayoutStyles,
  ...expandedProgressStyles,
  ...expandedTrackStyles,
  ...grabberStyles,
})
