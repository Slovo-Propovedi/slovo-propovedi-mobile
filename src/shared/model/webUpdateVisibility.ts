import { atom } from '@reatom/framework'

/**
 * True while the service-worker update modal is on screen. The APK install
 * suggestion reads it so two web dialogs never stack on the first visit.
 */
export const webUpdateModalVisibleAtom = atom(false, 'webUpdateModalVisibleAtom')
