import { readdirSync } from 'node:fs'
import { render, screen } from '@testing-library/react-native'
import { StyleSheet, Text } from 'react-native'
import { PanelEdgeFade } from './index.web'
import { getPanelFadeMaskImage } from './panelFadeMask'

const TEST_ID = 'panel-edge-fade'
const CHILD_TEXT = 'Строка очереди'
const END_INSET = 80
const FADE_HEIGHT = 64

describe('<PanelEdgeFade /> (web)', () => {
  test('applies a bottom alpha mask that fades out at the end inset', async () => {
    await render(
      <PanelEdgeFade testID={TEST_ID} endInset={END_INSET} fadeHeight={FADE_HEIGHT}>
        <Text>{CHILD_TEXT}</Text>
      </PanelEdgeFade>,
    )

    const style = StyleSheet.flatten(screen.getByTestId(TEST_ID).props.style)

    expect(style?.maskImage).toBe(getPanelFadeMaskImage(END_INSET, FADE_HEIGHT))
    expect(style?.maskImage).toContain('linear-gradient(to bottom')
    expect(style?.maskImage).toContain(`calc(100% - ${END_INSET + FADE_HEIGHT}px)`)
    expect(style?.maskImage).toContain(`calc(100% - ${END_INSET}px)`)
  })

  test('renders the masked children inside the container', async () => {
    await render(
      <PanelEdgeFade testID={TEST_ID} endInset={END_INSET} fadeHeight={FADE_HEIGHT}>
        <Text>{CHILD_TEXT}</Text>
      </PanelEdgeFade>,
    )

    expect(screen.getByText(CHILD_TEXT)).toBeTruthy()
  })

  test('keeps the Metro fallback named index.tsx', () => {
    const entries = readdirSync(__dirname)

    expect(entries).toContain('index.tsx')
    expect(entries).not.toContain('index.ts')
  })
})
