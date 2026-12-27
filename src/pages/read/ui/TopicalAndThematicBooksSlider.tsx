import { useAction, useAtom, useCtx } from '@reatom/npm-react'
import { useCallback, useEffect } from 'react'
import { OnboardingTarget } from 'features/onboarding'
import { isPlayerExpandedAtom } from 'entities/player/@x/sheet'
import { type BookData } from 'entities/sermon'
import {
  Slider,
  SliderItemSize,
  SliderItemTextBackgroundStyle,
  SliderItemTransform,
  WhereIsSlideTitleLocated,
} from 'shared/ui'
import { useReadNavigation } from '../lib/useReadNavigation'
import {
  getTopicalAndThematicBooksSlider,
  topicalAndThematicBooksSliderAtom,
} from '../model-topicalAndThematic'

export const TopicalAndThematicBooksSlider = ({
  onboardingTargetId,
}: {
  onboardingTargetId?: string
}) => {
  const title = 'Актуальные и тематические'

  const { navigateToBookReader, navigateToBooksList } = useReadNavigation()

  const topicalAndThematicBooks = useAtom(topicalAndThematicBooksSliderAtom)[0]
  const ctx = useCtx()
  const isKeyboardNavigationSuspended = useCallback(() => ctx.get(isPlayerExpandedAtom), [ctx])
  const fetchTopicalAndThematicBooks = useAction(getTopicalAndThematicBooksSlider)

  const onItemPress = async (bookList: BookData) => {
    navigateToBookReader(bookList)
  }

  const onPressTitle = (params: BookData[]) => {
    navigateToBooksList(params, title)
  }

  useEffect(() => {
    void fetchTopicalAndThematicBooks()
  }, [fetchTopicalAndThematicBooks])

  return (
    <OnboardingTarget id={onboardingTargetId}>
      <Slider
        title={title}
        titleTextAlign='center'
        onPressItem={onItemPress}
        itemsSize={SliderItemSize.Large}
        transform={SliderItemTransform.High}
        whereIsSlideTitleLocated={WhereIsSlideTitleLocated.On}
        isKeyboardNavigationSuspended={isKeyboardNavigationSuspended}
        descriptionBackgroundStyle={SliderItemTextBackgroundStyle.DarkBlur}
        onPressTitle={() => {
          onPressTitle(topicalAndThematicBooks)
        }}
        items={topicalAndThematicBooks.map(item => ({
          artwork: item.artwork,
          data: item,
          title: item.title,
        }))}
      />
    </OnboardingTarget>
  )
}
