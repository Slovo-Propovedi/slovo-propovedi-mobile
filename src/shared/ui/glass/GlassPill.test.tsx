import { render } from '@testing-library/react-native'
import { type ComponentRef, createRef, type RefObject } from 'react'
import { StyleSheet, Text, type View } from 'react-native'
import { RADIUSES } from '../theme/themed'
import { GlassPill } from './GlassPill'

const mockGlassSurface = jest.fn()

jest.mock('./GlassSurface', () => {
  const { View: MockView } = jest.requireActual('react-native')

  return {
    GlassSurface: (props: unknown) => {
      mockGlassSurface(props)

      return <MockView testID='glass-surface' />
    },
  }
})

const createBlurTarget = () =>
  createRef<ComponentRef<typeof View>>() as RefObject<ComponentRef<typeof View> | null>

describe('<GlassPill>', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  test('capsule: full-round host that leaves its content layout to the consumer', async () => {
    const { getByTestId } = await render(
      <GlassPill isLight testID='pill' shape='capsule'>
        <Text>content</Text>
      </GlassPill>,
    )

    const hostStyle = StyleSheet.flatten(getByTestId('pill').props.style)

    expect(hostStyle).toMatchObject({ borderRadius: RADIUSES.round })
    expect(hostStyle.alignItems).toBeUndefined()
    expect(hostStyle.overflow).toBeUndefined()
    expect(mockGlassSurface).toHaveBeenCalledWith(
      expect.objectContaining({ isLight: true, radius: RADIUSES.round }),
    )
  })

  test('circle: full-round host that centres its control without clipping its ring', async () => {
    const { getByTestId } = await render(
      <GlassPill isLight testID='pill' shape='circle'>
        <Text>content</Text>
      </GlassPill>,
    )

    expect(StyleSheet.flatten(getByTestId('pill').props.style)).toMatchObject({
      alignItems: 'center',
      borderRadius: RADIUSES.round,
      justifyContent: 'center',
    })
    expect(StyleSheet.flatten(getByTestId('pill').props.style).overflow).toBeUndefined()
    expect(mockGlassSurface).toHaveBeenCalledWith(
      expect.objectContaining({ isLight: true, radius: RADIUSES.round }),
    )
  })

  test('inherits the provider blur target when no blurTarget is given', async () => {
    await render(<GlassPill isLight shape='capsule' />)

    expect(mockGlassSurface.mock.calls[0][0].blurTarget).toBeUndefined()
  })

  test('passes an explicit blurTarget through, including the null opt-out', async () => {
    await render(<GlassPill isLight shape='circle' blurTarget={null} />)
    expect(mockGlassSurface).toHaveBeenLastCalledWith(expect.objectContaining({ blurTarget: null }))

    const target = createBlurTarget()

    await render(<GlassPill isLight shape='circle' blurTarget={target} />)
    expect(mockGlassSurface).toHaveBeenLastCalledWith(
      expect.objectContaining({ blurTarget: target }),
    )
  })

  test('keeps the consumer size and renders the glass under its children', async () => {
    const { getByTestId, getByText } = await render(
      <GlassPill isLight testID='pill' shape='circle' style={{ height: 60, width: 60 }}>
        <Text>icon</Text>
      </GlassPill>,
    )

    expect(StyleSheet.flatten(getByTestId('pill').props.style)).toMatchObject({
      height: 60,
      width: 60,
    })
    expect(getByText('icon')).toBeTruthy()
  })
})
