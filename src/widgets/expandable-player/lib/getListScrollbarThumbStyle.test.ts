import { getListScrollbarThumbStyle } from './getListScrollbarThumbStyle'

describe('getListScrollbarThumbStyle', () => {
  test('hides the thumb before the list is measured or when the content fits', () => {
    expect(getListScrollbarThumbStyle({ contentHeight: 0, scrollY: 0, viewportHeight: 0 })).toEqual(
      { height: 0, opacity: 0, translateY: 0 },
    )
    expect(
      getListScrollbarThumbStyle({ contentHeight: 400, scrollY: 0, viewportHeight: 400 }),
    ).toEqual({ height: 0, opacity: 0, translateY: 0 })
  })

  test('sizes and positions a normal-list thumb from the scroll ratio', () => {
    expect(
      getListScrollbarThumbStyle({ contentHeight: 800, scrollY: 0, viewportHeight: 400 }),
    ).toEqual({ height: 200, opacity: 1, translateY: 0 })
    expect(
      getListScrollbarThumbStyle({ contentHeight: 800, scrollY: 200, viewportHeight: 400 }),
    ).toEqual({ height: 200, opacity: 1, translateY: 100 })
    expect(
      getListScrollbarThumbStyle({ contentHeight: 800, scrollY: 400, viewportHeight: 400 }),
    ).toEqual({ height: 200, opacity: 1, translateY: 200 })
  })

  test('anchors the inverted history thumb at the bottom anchor and moves it up with scroll', () => {
    expect(
      getListScrollbarThumbStyle({
        contentHeight: 800,
        inverted: true,
        scrollY: 0,
        viewportHeight: 400,
      }),
    ).toEqual({ height: 200, opacity: 1, translateY: 200 })
    expect(
      getListScrollbarThumbStyle({
        contentHeight: 800,
        inverted: true,
        scrollY: 400,
        viewportHeight: 400,
      }),
    ).toEqual({ height: 200, opacity: 1, translateY: 0 })
  })

  test('clamps overscroll and keeps the thumb at a minimum height', () => {
    expect(
      getListScrollbarThumbStyle({ contentHeight: 4000, scrollY: -50, viewportHeight: 400 }),
    ).toEqual({ height: 40, opacity: 1, translateY: 0 })
    expect(
      getListScrollbarThumbStyle({ contentHeight: 4000, scrollY: 9999, viewportHeight: 400 }),
    ).toEqual({ height: 40, opacity: 1, translateY: 360 })
    expect(
      getListScrollbarThumbStyle({ contentHeight: 8000, scrollY: 0, viewportHeight: 100 }),
    ).toEqual({ height: 24, opacity: 1, translateY: 0 })
  })
})
