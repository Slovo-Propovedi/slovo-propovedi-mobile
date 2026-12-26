import { type NonGeometricStyle } from './ContainerViewProps'

describe('NonGeometricStyle', () => {
  test('keeps non-geometric consumer styles allowed', () => {
    const style: NonGeometricStyle = { backgroundColor: 'transparent', opacity: 0.5 }

    expect(style).toEqual({ backgroundColor: 'transparent', opacity: 0.5 })
  })

  test('bans container layout geometry keys', () => {
    // @ts-expect-error - width is container geometry, owned by the player
    const width: NonGeometricStyle = { width: 100 }
    // @ts-expect-error - height is container geometry, owned by the player
    const height: NonGeometricStyle = { height: 100 }
    // @ts-expect-error - top is container geometry, owned by the player
    const top: NonGeometricStyle = { top: 0 }
    // @ts-expect-error - left is container geometry, owned by the player
    const left: NonGeometricStyle = { left: 0 }
    // @ts-expect-error - bottom is container geometry, owned by the player
    const bottom: NonGeometricStyle = { bottom: 0 }

    expect([width, height, top, left, bottom]).toHaveLength(5)
  })

  test('bans the transform-model geometry keys', () => {
    // @ts-expect-error - transform carries the container flight geometry from M3
    const transform: NonGeometricStyle = { transform: [{ translateX: 0 }] }
    // @ts-expect-error - transformOrigin is pinned by the static container style
    const transformOrigin: NonGeometricStyle = { transformOrigin: 'top left' }

    expect([transform, transformOrigin]).toHaveLength(2)
  })
})
