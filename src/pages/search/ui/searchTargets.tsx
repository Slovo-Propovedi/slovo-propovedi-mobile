import { type ReactElement } from 'react'
import { OnboardingTarget } from 'features/onboarding'

// Page-owned onboarding wrappers passed into the sermon-search feature as generic
// props, so the feature never imports features/onboarding (dependency inversion).
export const wrapSearchGroupHeader = (header: ReactElement) => (
  <OnboardingTarget id='search-results.group-sermons'>{header}</OnboardingTarget>
)

export const wrapFirstSearchRow = (row: ReactElement) => (
  <OnboardingTarget id='search-results.first-sermon'>{row}</OnboardingTarget>
)

export const wrapSearchRowFavoriteButton = (button: ReactElement) => (
  <OnboardingTarget id='search-results.first-sermon-favorite'>{button}</OnboardingTarget>
)

export const wrapSearchRowMenuButton = (button: ReactElement) => (
  <OnboardingTarget id='search-results.first-sermon-menu'>{button}</OnboardingTarget>
)

export const wrapSearchPicker = (dialog: ReactElement) => (
  <OnboardingTarget id='search.picker-modal'>{dialog}</OnboardingTarget>
)
