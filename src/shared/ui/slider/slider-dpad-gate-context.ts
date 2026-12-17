import { createContext, useContext } from 'react'
import { type ViewInstance } from 'react-native'

export interface SliderDpadGateContextValue {
  /** Android D-pad: inner headers/cards accept focus only after the container enters. */
  isEntered: boolean
  /** Registers the first card host so OK-entry can land on it. */
  registerEntryNode: (node: null | ViewInstance) => void
}

export const SliderDpadGateContext = createContext<null | SliderDpadGateContextValue>(null)

export const useSliderDpadGate = (): null | SliderDpadGateContextValue =>
  useContext(SliderDpadGateContext)
