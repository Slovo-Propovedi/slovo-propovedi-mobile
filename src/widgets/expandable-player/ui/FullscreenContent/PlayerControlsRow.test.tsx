import { act, screen } from '@testing-library/react-native'
import { type ReactNode } from 'react'
import { Platform, StyleSheet } from 'react-native'
import { type DpadFocusTarget } from 'shared/lib/tv'
import { getSharedTestCtx, renderWithProviders } from 'shared/mocks'
import { INDENTS, LightTheme } from 'shared/ui/theme'
import { playerFocusRequestAtom } from '../../model/playerFocusRequest'
import { createStyles } from '../ExpandablePlayer/styles'
import { PlayerControlsRow } from './PlayerControlsRow'
import { playerLateralGutterEdge } from './playerLateralGutter'

const mockTargets: string[] = []
let capturedFocusSlots: { play?: DpadFocusTarget } | undefined

jest.mock('features/onboarding', () => ({
  OnboardingTarget: ({ children, id }: { children: ReactNode; id: string }) => {
    mockTargets.push(id)

    return children
  },
}))

jest.mock('entities/player', () => {
  const { Text } = jest.requireActual('react-native')

  return {
    SermonPlayerControls: ({
      focusSlots,
      variant,
    }: {
      focusSlots?: { play?: DpadFocusTarget }
      variant?: string
    }) => {
      capturedFocusSlots = focusSlots

      return <Text>{`transport-${variant}`}</Text>
    },
  }
})

// The row must not render these any more; the mocks keep the old imports from
// crashing if a sibling is accidentally brought back.
jest.mock('./PlayerMenuAnchor', () => {
  const { Text } = jest.requireActual('react-native')

  return { PlayerMenuAnchor: () => <Text>menu</Text> }
})

const STYLES = createStyles(LightTheme)
// The section now owns the single lateral gutter; the row adds no second copy.
const SECTION_GUTTER = playerLateralGutterEdge(0)

const renderRow = () =>
  renderWithProviders(
    <PlayerControlsRow styles={STYLES} stopSeek={jest.fn()} startSeek={jest.fn()} />,
  )

describe('<PlayerControlsRow> layout', () => {
  beforeEach(() => {
    mockTargets.length = 0
    capturedFocusSlots = undefined
  })

  test('renders the transport trio only', async () => {
    await renderRow()

    expect(screen.getByText('transport-fullscreen')).toBeTruthy()
    expect(screen.queryByText('repeat')).toBeNull()
    expect(screen.queryByText('menu')).toBeNull()
  })

  test('leaves the lateral gutter to the section instead of doubling it', async () => {
    await renderRow()

    const row = screen.root?.queryAll(
      node => StyleSheet.flatten(node.props.style)?.flexDirection === 'row',
    )[0]
    const style = StyleSheet.flatten(row?.props.style)

    expect(row).toBeTruthy()
    expect(style?.paddingLeft).toBeUndefined()
    expect(style?.paddingRight).toBeUndefined()
    expect(SECTION_GUTTER).toBe(INDENTS.highest)
  })

  test('registers only the transport target', async () => {
    await renderRow()

    expect(mockTargets).toEqual(['player-fullscreen.controls'])
  })
})

describe('<PlayerControlsRow> keyboard focus request', () => {
  let restorePlatform: ReturnType<typeof jest.replaceProperty>
  const ctx = getSharedTestCtx()

  const renderWithSlots = () =>
    renderWithProviders(
      <PlayerControlsRow
        styles={STYLES}
        controlFocus={{}}
        stopSeek={jest.fn()}
        startSeek={jest.fn()}
      />,
    )

  const getPlayRef = () => {
    const ref = capturedFocusSlots?.play?.ref

    if (typeof ref !== 'function') throw new Error('Expected a play focus ref callback')

    return ref
  }

  beforeEach(() => {
    restorePlatform = jest.replaceProperty(Platform, 'OS', 'web')
    capturedFocusSlots = undefined
    playerFocusRequestAtom(ctx, null)
  })

  afterEach(() => {
    restorePlatform.restore()
    playerFocusRequestAtom(ctx, null)
  })

  test('web keyboard open focuses the play/pause control and consumes the request', async () => {
    playerFocusRequestAtom(ctx, 'playPause')
    await renderWithSlots()
    const playRef = getPlayRef()
    const node = { focus: jest.fn() }

    await act(async () => {
      playRef(node as never)
    })

    expect(node.focus).toHaveBeenCalledTimes(1)
    expect(ctx.get(playerFocusRequestAtom)).toBeNull()

    const nextNode = { focus: jest.fn() }
    await act(async () => {
      playRef(nextNode as never)
    })
    expect(nextNode.focus).not.toHaveBeenCalled()
  })

  test('a pointer open leaves play/pause unfocused', async () => {
    await renderWithSlots()
    const playRef = getPlayRef()
    const node = { focus: jest.fn() }

    await act(async () => {
      playRef(node as never)
    })

    expect(node.focus).not.toHaveBeenCalled()
  })
})
