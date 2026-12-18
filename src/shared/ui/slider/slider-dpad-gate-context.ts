import { createContext, useContext } from 'react'
import { type SliderDpadChain } from './lib/sliderDpadChain.types'

export interface SliderDpadGateContextValue {
  /** Android D-pad: explicit ordered slider chain for entry and boundary routes. */
  chain?: SliderDpadChain
  /** Android D-pad: inner headers/cards accept focus only after the container enters. */
  isEntered: boolean
}

export const SliderDpadGateContext = createContext<null | SliderDpadGateContextValue>(null)

export const useSliderDpadGate = (): null | SliderDpadGateContextValue =>
  useContext(SliderDpadGateContext)
