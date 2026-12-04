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

// Soft brand tint shared by every cold-start block: the brand orange at low
// alpha so light mode reads as a pale peach and dark mode as a dim ember —
// the same value in both themes keeps the cold start recognizably branded.
// The literal is deliberate: `withAlpha(COLORS.primary, 0.2)` returns the
// value unchanged under Material You (a PlatformColor cannot be dimmed in JS),
// which would paint a solid block instead of the pale tint.
export const LISTEN_SKELETON_TINT = 'rgba(241, 96, 49, 0.2)'

export const SectionsSkeleton = () => (
  <>
    {SKELETON_SECTIONS.map((section, index) => (
      <Slider.Skeleton key={index} blockColor={LISTEN_SKELETON_TINT} {...section} />
    ))}
  </>
)
