import { render, type RenderResult } from '@testing-library/react-native'
import { StyleSheet } from 'react-native'
import { DarkScrim } from './DarkScrim'
import { DARK_SCRIM_COLOR, getScrimmedColor } from './darkScrim'

const scrimsOf = (container: RenderResult['container']) =>
  container.queryAll(
    node => StyleSheet.flatten(node.props.style)?.backgroundColor === DARK_SCRIM_COLOR,
  )

describe('<DarkScrim>', () => {
  test('fills its plane with the shared black alpha', async () => {
    const { container } = await render(<DarkScrim />)
    const scrims = scrimsOf(container)

    expect(scrims).toHaveLength(1)
    expect(StyleSheet.flatten(scrims[0].props.style)).toMatchObject({
      backgroundColor: DARK_SCRIM_COLOR,
      bottom: 0,
      left: 0,
      position: 'absolute',
      right: 0,
      top: 0,
    })
    expect(scrims[0].props.pointerEvents).toBe('none')
  })
})

describe('getScrimmedColor', () => {
  test('composites an opaque palette color under the same alpha', () => {
    expect(getScrimmedColor('#123456')).toBe('rgba(13, 36, 60, 1)')
  })

  test('leaves a color it cannot parse unchanged', () => {
    expect(getScrimmedColor('red')).toBe('red')
  })
})
