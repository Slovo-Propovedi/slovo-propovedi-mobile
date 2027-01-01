import { type ViewInstance } from 'react-native'

export interface AnchorRect {
  height: number
  width: number
  x: number
  y: number
}

interface MeasurableRef {
  current: null | Pick<ViewInstance, 'measureInWindow'>
}

/**
 * Measures a view into a viewport anchor rect; nothing is reported while the ref
 * is empty. `measureInWindow` stays viewport-relative on web, matching menu placement.
 * @param ref - Ref of the view to measure.
 * @param onMeasured - Receives the measured rect.
 */
export const measureAnchorRect = (ref: MeasurableRef, onMeasured: (rect: AnchorRect) => void) => {
  ref.current?.measureInWindow((x, y, width, height) => onMeasured({ height, width, x, y }))
}
