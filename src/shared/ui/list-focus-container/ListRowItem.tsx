import { type ReactNode } from 'react'
import { Platform, View } from 'react-native'

/**
 * Web-only list-item wrapper for one roving list row. It adds the `listitem`
 * role under the list container while keeping the row's own interactive role
 * (button/link) on the inner control. Native platforms render the row without
 * an extra layout node and leave their accessibility tree untouched.
 * @param props - Row content.
 * @param props.children - The row control.
 */
export const ListRowItem = ({ children }: { children: ReactNode }) =>
  Platform.OS === 'web' ? <View role='listitem'>{children}</View> : <>{children}</>
