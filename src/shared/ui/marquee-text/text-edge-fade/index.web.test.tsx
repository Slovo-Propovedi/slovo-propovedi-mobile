import { readdirSync } from 'node:fs'
import { render, screen, within } from '@testing-library/react-native'
import { StyleSheet, Text } from 'react-native'
import { EDGE_FADE_WIDTH } from '../marquee-styles'
import { EdgeFadeContainer } from './index.web'

const TEST_ID = 'edge-fade-container'
const CHILD_TEXT = 'Очень длинный заголовок'
const CONTENT_BACKGROUND = 'rgb(10, 20, 30)'
const CONTENT_STYLE = { backgroundColor: CONTENT_BACKGROUND }

const renderContainer = (fading: boolean) =>
  render(
    <EdgeFadeContainer enabled fading={fading} testID={TEST_ID}>
      <Text>{CHILD_TEXT}</Text>
    </EdgeFadeContainer>,
  )

// The inner wrapper is the only node carrying `contentStyle`; finding it by its
// marker colour keeps the assert independent of the surrounding tree.
const getContentStyleNodes = () =>
  screen.root?.queryAll(
    node => StyleSheet.flatten(node.props.style)?.backgroundColor === CONTENT_BACKGROUND,
    { includeSelf: true },
  ) ?? []

describe('<EdgeFadeContainer /> (web)', () => {
  test('applies a right-edge alpha mask while the text overflows', async () => {
    await renderContainer(true)

    const style = StyleSheet.flatten(screen.getByTestId(TEST_ID).props.style)

    expect(style?.maskImage).toContain('linear-gradient')
    expect(style?.maskImage).toContain(`calc(100% - ${EDGE_FADE_WIDTH}px)`)
  })

  test('leaves the container unmasked when the text fits', async () => {
    await renderContainer(false)

    const style = StyleSheet.flatten(screen.getByTestId(TEST_ID).props.style)

    expect(style?.maskImage).toBeUndefined()
  })

  test('renders the children inside the container', async () => {
    await renderContainer(true)

    expect(screen.getByText(CHILD_TEXT)).toBeTruthy()
  })

  test('applies contentStyle to the inner wrapper', async () => {
    await render(
      <EdgeFadeContainer fading enabled testID={TEST_ID} contentStyle={CONTENT_STYLE}>
        <Text>{CHILD_TEXT}</Text>
      </EdgeFadeContainer>,
    )

    const contentNodes = getContentStyleNodes()

    expect(contentNodes).toHaveLength(1)
    expect(contentNodes[0]?.parent).toBe(screen.getByTestId(TEST_ID))
    expect(within(contentNodes[0] as never).getByText(CHILD_TEXT)).toBeTruthy()
  })

  test('applies contentStyle even when the consumer does not opt in', async () => {
    await render(
      <EdgeFadeContainer
        fading={false}
        enabled={false}
        testID={TEST_ID}
        contentStyle={CONTENT_STYLE}
      >
        <Text>{CHILD_TEXT}</Text>
      </EdgeFadeContainer>,
    )

    const contentNodes = getContentStyleNodes()

    expect(contentNodes).toHaveLength(1)
    expect(contentNodes[0]?.parent).toBe(screen.getByTestId(TEST_ID))
    expect(within(contentNodes[0] as never).getByText(CHILD_TEXT)).toBeTruthy()
  })

  test('keeps the Metro fallback named index.tsx', () => {
    // Regression (web: mini-player text completely invisible). Metro resolves a
    // directory by iterating `sourceExts` in order — `ts` comes BEFORE `tsx`, so
    // a fallback `index.ts` was picked on web before `index.web.tsx` was ever
    // considered. The native MaskedView fallback then rendered its mask element
    // instead of the text (MaskedView.web.js does not mask). The fallback must
    // stay `.tsx` so the web implementation wins.
    const entries = readdirSync(__dirname)

    expect(entries).toContain('index.tsx')
    expect(entries).not.toContain('index.ts')
  })
})
