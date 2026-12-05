import { render } from '@testing-library/react-native'
import { LISTEN_SKELETON_TINT, SectionsSkeleton } from './skeleton'

interface SkeletonSectionStub {
  blockColor?: string
  itemsCount?: number
  itemsSize?: string
  transform?: string
  whereIsSlideTitleLocated?: string
}

jest.mock('shared/ui', () => {
  const { Text: RNText } = jest.requireActual('react-native')

  return {
    Slider: {
      Skeleton: (props: SkeletonSectionStub) => (
        <RNText testID='section-skeleton'>{JSON.stringify(props)}</RNText>
      ),
    },
    SliderItemSize: { Large: 'large', Middle: 'middle', Small: 'small', XLarge: 'xLarge' },
    SliderItemTransform: { High: 'high', Short: 'short' },
    WhereIsSlideTitleLocated: { Both: 'bothOnAndUnder', On: 'on', Under: 'under' },
  }
})

const readSkeletonSections = (view: Awaited<ReturnType<typeof render>>) =>
  view
    .getAllByTestId('section-skeleton')
    .map(node => JSON.parse(String(node.props.children)) as SkeletonSectionStub)

describe('<SectionsSkeleton>', () => {
  test('renders one block per configured section', async () => {
    const view = await render(<SectionsSkeleton />)

    expect(readSkeletonSections(view)).toHaveLength(4)
  })

  test('the first section is the tall xLarge hero from production', async () => {
    const view = await render(<SectionsSkeleton />)

    expect(readSkeletonSections(view)[0]).toEqual(
      expect.objectContaining({
        itemsSize: 'xLarge',
        transform: 'high',
        whereIsSlideTitleLocated: 'bothOnAndUnder',
      }),
    )
  })

  test('the second section is a large square block', async () => {
    const view = await render(<SectionsSkeleton />)

    const second = readSkeletonSections(view)[1]

    expect(second.itemsSize).toBe('large')
    expect(second.transform).toBeUndefined()
  })

  test('the trailing sections keep the generic size mix', async () => {
    const view = await render(<SectionsSkeleton />)

    const [, , third, fourth] = readSkeletonSections(view)

    expect(third.itemsSize).toBe('xLarge')
    expect(fourth).toEqual(expect.objectContaining({ itemsSize: 'middle', transform: 'short' }))
  })

  test('every block is painted in the brand tint instead of grey', async () => {
    const view = await render(<SectionsSkeleton />)

    for (const section of readSkeletonSections(view))
      expect(section.blockColor).toBe(LISTEN_SKELETON_TINT)
  })
})
