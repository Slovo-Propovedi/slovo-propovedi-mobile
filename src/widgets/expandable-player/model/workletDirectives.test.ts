import { readFileSync } from 'node:fs'
import { join } from 'node:path'

// Same contract as the tab-bar/search/marquee worklet tests: the reanimated
// babel plugin strips the directive from transpiled output and jest runs on the
// JS thread, so only the source can prove a helper is callable from a worklet.
// A helper without the directive captured by a gesture worklet becomes a remote
// function on native and throws "Tried to synchronously call a Remote Function"
// on the UI runtime — the queue pager pull crashed there on native only.
const WORKLET_HELPERS: Array<[string, string[]]> = [
  [
    'queuePager.ts',
    [
      'getQueuePagerTranslateYPercent',
      'isQueuePagerAtTop',
      'revealDirection',
      'getPagerGestureDecision',
      'getPagerDragProgress',
      'getPagerPullDecision',
      'getPagerRestProgress',
      'getPagerSwitchTarget',
    ],
  ],
  ['queuePagerControls.ts', ['animateQueuePagerTo', 'switchQueuePager', 'springBackQueuePager']],
  ['../ui/FullscreenContent/queueRowEntrance.ts', ['getQueueRowEntranceDelay']],
  [
    '../lib/expandStages.ts',
    [
      'clamp01',
      'isFlightActive',
      'interpolate',
      'ramp',
      'finalPose',
      'finalArtworkPose',
      'getExpandSecondaryOpacity',
      'getExpandPillContentOpacity',
    ],
  ],
  ['../lib/expandArtworkFlight.ts', ['getExpandArtworkFlight']],
  [
    '../lib/expandArtworkStage.ts',
    [
      'getArtworkMidProgress',
      'normalizeZero',
      'getRestRadius',
      'getExpandArtworkSheetRide',
      'toContainerPose',
      'restPose',
      'getExpandArtworkPose',
    ],
  ],
  ['../lib/expandArtworkLocalPose.ts', ['getExpandArtworkLocalPose']],
  ['../lib/getBandCopyShift.ts', ['getBandCopyShift']],
  ['../lib/getMorphPoses.ts', ['getListEnterPose']],
  ['../ui/ExpandablePlayer/queueCoverPose.ts', ['getQueueCoverLocalPose']],
  ['../lib/queueMorphGeometry.ts', ['getQueueCompactSlots', 'getFullscreenFavoritesRect']],
  ['../lib/queueClipWindow.ts', ['getQueueClipWindow']],
  ['../lib/pillGroupPose.ts', ['getPillGroupReveal', 'blendPillGroupValue', 'getPillTuckScreenY']],
  ['../lib/queueMorphPose.ts', ['getQueueMorphWindowProgress']],
  ['../lib/queueFlightOffset.ts', ['getQueueFlightOffset']],
  [
    '../lib/wideFullscreenPlayerLayout.ts',
    [
      'getWidePlayerComposition',
      'getWideQueuePanelWidth',
      'getWideQueuePanelWindowX',
      'getWideFullscreenColumnWidth',
      'getWideArtworkFitCap',
      'getWideQueueContentShiftX',
      'getWideQueuePanelTranslateX',
      'getWideQueueLayerShiftX',
    ],
  ],
  ['../ui/ExpandablePlayer/queueFavoritesPose.ts', ['getQueueFavoritesLocalPose']],
  ['../ui/ExpandablePlayer/getTitleQueueViewportWidth.ts', ['getTitleQueueViewportWidth']],
  ['../lib/getBackdropCrossfadeOpacity.ts', ['getBackdropCrossfadeOpacity']],
  ['../lib/getContainerGeometryStyle.ts', ['getContainerGeometryStyle']],
  [
    '../lib/getContainerTransformStyle.ts',
    [
      'getRestRectFromGeometry',
      'getContainerRestRect',
      'getContainerCollapseTravel',
      'getContainerTransformStyle',
    ],
  ],
  ['../lib/getFlightSheetRect.ts', ['getFlightSheetRect']],
  ['../lib/getFlightTransformStyle.ts', ['getFlightTransformStyle']],
  ['../lib/getGlassCrossfadeOpacity.ts', ['getGlassCrossfadeOpacity']],
  ['../lib/getGlassFlightState.ts', ['getGlassFlightState']],
  [
    '../lib/getContainerLocalPose.ts',
    ['getContainerLocalPoseX', 'getContainerLocalPoseY', 'getContainerLocalScale'],
  ],
  [
    '../ui/FullscreenContent/useFullscreenCollapseStyles.ts',
    ['getBottomControlsContentHeight', 'getFullscreenMiddleArea'],
  ],
  ['../lib/fullscreenArtworkFit.ts', ['getFullscreenArtworkSize', 'getFullscreenArtworkTopInset']],
  ['../lib/fullscreenArtworkLayout.ts', ['getFullscreenArtworkFit']],
  [
    '../ui/ExpandablePlayer/miniArtworkSlot.ts',
    ['getMiniArtworkSize', 'getMiniArtworkCenterXOffset'],
  ],
  ['../lib/getFlightEndOpacity.ts', ['getFlightEndOpacity']],
  ['../lib/trackTextMetrics.ts', ['getTrackTextHeight']],
  ['../ui/FullscreenContent/playerLateralGutter.ts', ['playerLateralGutterEdge']],
  [
    '../ui/ExpandablePlayer/getExpandArtworkFlightFromChannels.ts',
    ['getExpandArtworkFlightFromChannels'],
  ],
  [
    '../ui/ExpandablePlayer/expandTitlePose.ts',
    [
      'ratio',
      'interpolate',
      'clamp01',
      'finalTitlePose',
      'restTitlePose',
      'getExpandTitlePose',
      'getTitleMarqueeViewportWidth',
    ],
  ],
  ['../ui/ExpandablePlayer/getExpandTitleFullRect.ts', ['getExpandTitleFullRect']],
  ['../ui/ExpandablePlayer/expandTitleScreenRect.ts', ['getExpandTitleScreenRect']],
  ['../ui/ExpandablePlayer/expandFavoritesPose.ts', ['getExpandFavoritesPose']],
  [
    '../ui/ExpandablePlayer/expandActionsPose.ts',
    ['finalSlotPose', 'getActionsRestScreenY', 'getExpandActionsPose'],
  ],
  ['../ui/FullscreenContent/useActionsRowStageStyles.ts', ['getSlotStyle']],
  ['../ui/ExpandablePlayer/expandTitleColor.ts', ['getTitleColorProgress']],
  ['../ui/ExpandablePlayer/expandTransportColor.ts', ['getTransportIconColorProgress']],
  [
    '../ui/ExpandablePlayer/expandTitleEase.ts',
    ['getExpandTitleEase', 'invertExpandTitleEase', 'getExpandTitleScaleEase'],
  ],
  ['../ui/ExpandablePlayer/expandTitleLocalPose.ts', ['getLocalExpandTitlePose']],
  ['../ui/ExpandablePlayer/expandQueueTitleLocalPose.ts', ['getLocalQueueTitlePose']],
  [
    '../ui/ExpandablePlayer/getExpandTitleFlightFromChannels.ts',
    ['getCompactMiniRect', 'getWideMiniRect', 'getExpandTitleFlightFromChannels'],
  ],
  ['../ui/ExpandablePlayer/getFullscreenTransportGeometry.ts', ['getFullscreenTransportGeometry']],
  ['../ui/ExpandablePlayer/expandTransportPhase.ts', ['smoothstep', 'phase', 'buttonPose']],
  [
    '../ui/ExpandablePlayer/expandTransportPose.ts',
    ['restPose', 'finalPose', 'getExpandTransportPose'],
  ],
  [
    '../ui/ExpandablePlayer/solveTransportWaitProgress.ts',
    ['getTitleTopAtProgress', 'bisectTitleTop', 'solveTransportWaitProgress'],
  ],
  [
    '../ui/ExpandablePlayer/expandTransportLocalPose.ts',
    ['getLocalExpandTransportPose', 'getTransportSlotStyle'],
  ],
  [
    '../ui/ExpandablePlayer/getExpandTransportFlightFromChannels.ts',
    ['compactMiniPose', 'wideMiniPose', 'getExpandTransportFlightFromChannels'],
  ],
  ['../ui/ExpandablePlayer/getMiniContentRightInset.ts', ['getMiniContentRightInset']],
  ['../../../shared/ui/theme/withAlpha.ts', ['parseHex', 'parseRgb', 'parseColor', 'withAlpha']],
  ['../../../pages/admin-cover-edit/lib/zoomGestures.ts', ['clampScale']],
]

const readSource = (file: string) => readFileSync(join(__dirname, file), 'utf8')

const getDeclaration = (source: string, name: string) => {
  const constStart = source.indexOf(`const ${name} = `)
  const functionStart = source.lastIndexOf(`function ${name}(`)
  const start = Math.max(constStart, functionStart)
  if (start === -1) throw new Error(`No declaration found for ${name}`)

  const rest = source.slice(start)
  const stops = [rest.indexOf('\nexport const ', 1), rest.indexOf('\n/**', 1)].filter(
    index => index > 0,
  )
  const end = stops.length > 0 ? Math.min(...stops) : rest.length

  return rest.slice(0, end)
}

describe('queue pager worklet directives', () => {
  test.each(WORKLET_HELPERS)('%s declares its UI-thread helpers as worklets', (file, names) => {
    const source = readSource(file)

    for (const name of names) expect(getDeclaration(source, name)).toMatch(/'worklet'/)
  })
})
