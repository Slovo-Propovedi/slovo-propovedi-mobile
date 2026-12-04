import { Slider, SliderItemSize, SliderItemTransform, WhereIsSlideTitleLocated } from 'shared/ui'

interface SkeletonSectionProps {
  borderRadius?: boolean
  itemsCount?: number
  itemsRows?: number
  itemsSize?: SliderItemSize
  titleFontSize?: number
  transform?: SliderItemTransform
  whereIsSlideTitleLocated?: WhereIsSlideTitleLocated
}

// Mirrors the production section layout (verified against GET /section): the
// first block is the wide, tall hero slider (xLarge + high, title on the card),
// the second a large square one. The trailing blocks keep the generic mix of
// sizes so a longer cold start still reads as a real page.
const SKELETON_SECTIONS: SkeletonSectionProps[] = [
  {
    itemsCount: 6,
    itemsSize: SliderItemSize.XLarge,
    transform: SliderItemTransform.High,
    whereIsSlideTitleLocated: WhereIsSlideTitleLocated.Both,
  },
  { itemsCount: 6, itemsSize: SliderItemSize.Large },
  { itemsCount: 4, itemsSize: SliderItemSize.XLarge },
  { itemsCount: 6, itemsSize: SliderItemSize.Middle, transform: SliderItemTransform.Short },
]

export const SectionsSkeleton = () => (
  <>
    {SKELETON_SECTIONS.map((section, index) => (
      <Slider.Skeleton key={index} {...section} />
    ))}
  </>
)
