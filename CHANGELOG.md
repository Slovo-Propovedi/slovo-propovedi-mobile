# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Fixed

- Dropdown menus with internal scrolling now start scrolling on the first movement: the rubber-band jelly engages only past the scroll edge on touch and mouse wheel (non-scrolling menus keep the immediate jelly), while the touch glow still follows the finger during the scroll
- Menu opening is now clean on every frame: the scrollbar no longer flashes inside the growing circle, the content no longer reflows and twitches while the top-down menu unfolds (it is laid out at its final width and only clipped), and the fullscreen player menu starts directly from the button circle instead of flashing the fully deployed menu first

## [0.44.0] - 2027-01-01

### Added

- The fullscreen player now has a wide-screen layout on tablets, desktop web and Android TV: the queue opens as a right-side panel while the cover, title and transport shift left, the panel keeps the two-page history/queue pager without the compact cover row, the controls column and cover are capped more compactly, and the playlist toggle reads «Скрыть плейлист» while the panel is open
- While the app stays open, the release check now re-runs every 24 hours, so TV and projector devices receive the update prompt without restarting the app

### Changed

- Update checks and downloads are now served by the project landing page first, with the git mirrors (Forgejo → GitHub) kept as a fallback
- Dropdown menus are redesigned iOS-style: quick-action tiles, compact single-line rows with inset hairline dividers between every item and subtitles where needed, a larger 28px corner radius with a visible gooey corner morph, smooth open and close animations (one glass surface grows from the trigger button — a circle of the button's diameter morphing into the rounded menu, while the button itself stays a transparent dots icon that dissolves under it), and edge rubber-band drag for menus that fit without scrolling (the same jelly also responds to the mouse wheel on web, arrow keys at a menu edge and TV D-pad presses). The primary tile grid sits inset past the dividers with a fixed gap between tiles, long tile labels hyphenate by syllable («До·ба·вить», «Из·бран·ное», «По·де·лить·ся»), and anchored menus align their grid to the visible dots glyph
- Dropdown menus no longer dim the screen: they paint over the content as-is, with only an invisible dismissal backdrop (tap, press haptic, Esc/back) layered on top

### Removed

- The Codeberg mirror was removed from update sources and release CI, as its aggressive anti-bot protection broke release fetching

### Fixed

- The Android keyboard no longer resizes the app window: content stays under the keyboard and the mini player with the tab bar stay anchored at the bottom on every screen (including the admin login), instead of riding a shrunk window and landing mid-page after a redirect. Screens with text inputs now scroll the focused field above the keyboard themselves through one shared focus-scroll hook (admin login, settings server URL, admin lists and invidious, playlist edit and my-playlists drag lists, admin forms), with keyboard padding added to the list footers to give the scroll range.
- The bottom-bar morph is now seamless in both directions: the tab-island glass keeps its true shape and the mini-player glass follows the pill content on every frame, with no snap-back or stale frame when the morph lands; the search button's glass hands over cleanly as the island sweeps over it without ever going bare, and the mini-player content no longer jumps mid-morph. On the admin login the keyboard is dismissed before returning to «Ещё», so it no longer lingers over the tabs and player.
- Fixed endless play/pause flicker when resuming from headphones or Android Auto after a long background pause; manual pause now reliably wins over auto-resume (#80)
- Manual pause/stop now disarms the native focus-resume intent, so playback can no longer restart itself after a paused resume (#80)
- The phone/TV update archive is now chosen by the installed application id (applicationId), so devices running the TV build that do not report themselves as TV — such as projectors — receive the right TV archive and the in-app update works instead of failing with the phone package
- The fullscreen queue pager's web wheel now follows content direction on the history page: wheel-up scrolls the history list toward older entries instead of flipping straight back to the queue, and wheel-down at the list's bottom anchor returns to the queue; the accumulator resets after every page switch, so trackpad momentum no longer chain-switches pages
- Fixed web page tab cycle order — the mini player stop now precedes the tab bar (compact), and the wide top row reads «Назад» → tab bar → cluster; the More menu on Android TV reaches the mini player with the D-pad.
- The fullscreen player's menu now closes from anywhere on the page on desktop web: its invisible dismissal backdrop covers the whole viewport instead of stopping partway across the page
- Focused items in long dropdown menus (height-capped, scrolling internally) now scroll into view on web: arrow keys, Tab and the initial keyboard autofocus reveal the focused item with nearest-edge scrolling, and the menu's 24 px vertical inset moved inside the scroll content so the last item's focus ring is no longer cut off at the menu fold

## [0.43.0] - 2026-12-29

### Added

- The fullscreen player's queue is now a two-page vertical pager: one pull down at the top of the queue (touch drag with an 80 dp switch threshold or the mouse wheel on web at the top edge) slides the queue down and brings in a History page above it — listening history in a chat-style bottom-up list (newest entry at the bottom, opened scrolled to it, older entries above; the current sermon excluded), rows reusing the queue row and the history play flow, a shared backdrop band with «Очистить» (disabled while empty, with «История пуста») and `clearHistoryAction` behind a confirmation dialog. On non-touch platforms focusable «История»/«Очередь» buttons in the bands stand in for the pull; Back/Escape now returns history → queue → cover, and tapping the playlist toggle returns the pager to the queue before morphing. Covered by a «Что нового» card.

- Every modal and dialog now has a close X in its top corner (labelled «Закрыть», closes like Escape/cancel, disabled while a busy update dialog cannot close) and never takes the initial focus, so the first content control or the confirm action keeps the autofocus; on Android TV the X joins the D-pad focus cycle after the initial claim, and the «Поделиться плейлистом»/«Поделиться проповедью» dialogs now focus «Копировать ссылку» when they open (keyboard ring only on keyboard arrival)

- On web and Android TV, editing a local playlist now supports keyboard/D-pad drag: Enter/OK on the drag handle enters drag mode, Up/Down move the sermon one position, Enter/Escape (or Back on a D-pad remote) exit, the hint chip switches between idle and drag-mode wording with a modality-appropriate exit key (Esc for a keyboard, Назад for a D-pad), and the drag list roves row → delete → drag handle with wrapping arrows. Each row has a delete button left of the drag handle with a confirmation dialog; the bottom Save and Delete controls were removed in favour of the top-right save checkmark and a new playlist-delete trash button next to it
- On web, each «Ещё» menu item is now its own Tab stop: Tab walks item → item while the arrow keys still rove the menu and wrap at its ends, and returning from a sub-screen restores focus and the keyboard ring to the item you left from (the documented exception to the one-Tab-stop list rule)
- Keyboard-only autofocus across the fullscreen transition: Enter/Space on the mini pill's expand chevron (or any keyboard activation that opens the fullscreen player) focuses the player's play/pause control, and Escape or a keyboard collapse moves focus back to the pill's expand chevron. Mouse clicks, taps and drag-expand keep their natural focus, and the one-shot request is consumed once; on TV the existing play/pause focus claim is aligned with the same behaviour, and collapsing returns to the pill chevron
- On non-touch platforms (desktop web and Android TV), the playlist search field with its mic and clear controls is permanently visible in its slot instead of a collapsed pill, and TV starts its focus on the field itself; touch devices keep the pull-to-reveal collapsed pill. The feature is covered by a non-touch-only onboarding scenario (`playlist-search`) and a «Что нового» card; touch devices never see these steps (platform-gated onboarding, and the «Что нового» fingerprint hashes only the steps visible on the current platform)
- On non-touch platforms (desktop web and Android TV), the mini player now has a chevron-up «Развернуть плеер» button right of the queue burger (and right of play/pause in the compact non-touch web pill) and the fullscreen player has a top-left chevron-down «Свернуть плеер» button; both join the keyboard/D-pad focus cycles and the fullscreen chevron collapses through the same layer cascade as Escape and hardware Back. On those platforms the pill island itself is no longer a keyboard/Tab stop or a D-pad focus target — focus lives on its buttons (arrows/Left-Right rove them, the chevron expands), while clicking the pill body with a mouse and the drag/swipe-expand gestures still expand on every platform; touch islands stay focusable and Enter/OK-expandable as before. The chevrons are covered by a non-touch-only onboarding scenario (`player-chevrons`) and a «Что нового» card
- On Android TV, the «Слушать» screen now has an «Обновить» button in the top-right actions that runs the same reload as pull-to-refresh; pressing Down from it lands on the sections list
- On web, roving lists and the Listen sliders expose ARIA list semantics: the container is a list and each row is a listitem while the row's link/button role and text-derived name stay intact, so screen readers announce the list and item positions; TV accessibility is unchanged
- Playlist pages now end with a summary footer: the sermon count and total duration (duration only when known for every sermon) plus a pastel «Проповедники в этом плейлисте» slider of round preacher cards; the block title opens a preachers list page, and each preacher has a playlist-layout page with the full name in the title, the branded placeholder cover, no hero buttons and no preachers block, shareable at `/listen/preacher-playlist?artist=…`
- Preachers are now a first-class entity: the admin area has a preachers catalog and editor at `/admin/preachers` where a preacher can be created, edited and deleted with an avatar picked via the cover picker, and the admin sermon form links a sermon to one or more preachers, keeping the sermon-preacher relations in sync
- Search suggestions for preachers now show avatars and open the preacher's page, with preacher results coming from the server catalog; preacher pages open by preacher id (uuid) and fall back to matching by name
- Preacher pages open instantly: the source screen hands over the known preacher identity and a background-refreshed cache serves the sermon list on repeat visits.

### Changed

- The fullscreen player's queue surface is pre-mounted once the expand flight settles, the queue content starts entering earlier (`[0.4, 1]`) while the persistent layers are still flying, and the cold row cascade starts only when the queue actually opens, so the queue morph animates smoothly end-to-end instead of jumping from start to end
- The fullscreen player's queue open/close is now one continuous flight: the persistent cover, the persistent title/subtitle block (shrinking uniformly to the compact font size) and the persistent favorite buttons (#111) fly from their fullscreen slots into the compact queue row slots while following the queue scroll and never disappearing or unmounting; the compact row and TrackInfoRow hold only their layout slots, queue-rest favorite focus keeps the compact-row seams, and the old in-content artwork layer is gone
- The player's transport now flies with the expand flight as one persistently mounted layer: on phones the play button waits on the pill until the titles rise past its height, rises to its fullscreen vertical position, moves left to its final column by the start of the cover/title growth window, then grows with them while the prev/next buttons emerge from under it, fade in and spread to their places; on tablets the whole prev/play/next trio rises from the left through the same staged path and stays visible throughout. The persistent transport is interactive at both rests, keeps the pill's play/pause and fullscreen seek/prev/next behavior (including the TV focus claim and keyboard autofocus), and its touch target stays ≥48dp through the scaled rest
- The fullscreen player's expand/collapse flight now runs the sheet content and its glass silhouette on the same transform (the flight glass is a native surface laid out by a screen-space rect with exact circular corners, so it no longer redraws an SVG view per frame; the hardware-blur glass shows at rest and crossfades over ~100 ms at flight boundaries, the drag follows the finger from a 5 dp activation offset using touch-down travel, and the blur handover waits until the committed resting layout matches the settled state so no fullscreen veil appears during collapse), and the fullscreen content is pre-mounted for the player session so expanding no longer stalls on a heavy mount commit: fullscreen controls keep their natural size through the flight (header clusters pinned to their corners, bottom controls anchored to the bottom edge, the centered cover slot), keyboard lift is folded into the same transform while collapsed, and the sheet settles onto its resting transform after theme flips and remounts; D-pad/TV controls stay unfocusable until the flight settles
- Expanding the player from the mini pill now reveals the fullscreen content in stages instead of popping it in after the sheet grows: one continuously mounted cover rides up with the growing sheet at mini size until it reaches the middle of the screen, then arcs to the fullscreen cover slot while scaling in with an ease-in (never blanking or swapping instances), the sheet's translucent pill-glass base crossfades smoothly into the blurhash backdrop over the whole flight (no white flash), one persistent title block grows and rises from the pill into the fullscreen title slot together with the cover while the pill's remaining content fades out early (the title never disappears); only then the progress bar and header fade in quickly, the [♥][＋] favorites slide out from behind the title block while hidden until clear of the title rect, and the actions row stages in under the landed play button (the playlist-queue button grows and fades out from under play, then repeat and menu spread from the queue slot to their places); collapsing reverses the same path and reduced motion lands the final poses instantly
- The fullscreen queue now fades its rows in one after another on the first queue open of the session (the first render batch is cut to two rows and each row fades in with a 40 ms stagger, capped so rows mounted later do not wait); once that open's morph settles the queue is warmed for the session and later opens render the visible rows immediately without the entrance animation, including after collapsing and re-expanding the player
- Swipe-down in the fullscreen player no longer closes the queue (the old close-pan decision and queue-scroll gate were removed); the queue closes only through the transport playlist toggle and the Back/Escape cascade, while the collapse pan stays on the cover view and is disabled while the queue is open.
- The fullscreen player's inline queue now shows only the continuation: its pinned header reads «Продолжение» with a single-line «Из: …» subtitle, and rows start at the sermon after the current one (the current sermon and the playlist start are no longer in the list; a current sermon outside the playlist falls back to the full list, and the last sermon leaves the header cells only). The playlist menu button was removed from that header (playlist actions stay on the playlist page's own header menu), so the queue opens at the top with no auto-scroll, and the removed header menu no longer joins the TV focus cycle
- Playlist summaries (sermon count, total duration and preachers) for server playlists now come from server aggregates, so they appear instantly and stay consistent with the server; local playlists are unchanged

### Fixed

- В полноэкранном плеере полоса прокрутки списков очереди и «Истории» теперь появляется только когда показана сама очередь или страница «История», и никогда — на обложке или во время полёта разворота/сворачивания; на Android она белая (нативный цвет ползунка через локальный модуль `modules/scrollbar-tint`, без кастомного оверлея), а страничные списки в тёмной теме тоже показывают белый ползунок, в светлой — системный
- The fullscreen expand flight now shows the fullscreen appearance from its first frame: the skip forward/back buttons are white together with play/pause on every flight frame (only the collapsed pill keeps the dark icons), and the title's right-edge overflow fade appears as soon as the flight starts instead of waiting for the settle commit
- The mini-player pill's glass substrate now follows the pill content on every frame of the bottom-bar morph — scrolling the listening list to tuck the pill, tapping the collapsed tab-bar circle to expand it and scrolling back up: the blur glass moves on a compositor transform only (translate + per-axis scale from the same shared flight channels, base layout adopted on the UI thread the moment the morph lands), so there are no per-frame layout or corner-radius rewrites and no BlurView resize, the glass no longer trails the content and the handover at rest is a single frame
- The expand/collapse pill row now moves as one rigid group near the pill: the persistent cover stays locked with the title and transport buttons through the first 20% of the flight (at the moment the pill aligns with the tab bar), then all three blend smoothly to their fullscreen slots, so the cover no longer trails behind the pill content; the title now also receives the shared pill tuck/layout-shift offset
- Closing the queue now mirrors the open: the persistent cover, title/subtitle and favorite buttons stay visible for the whole flight and land exactly on their fullscreen slots (the queue viewport clip is active only at settled queue rest and the layer offset cancels its top edge), so titles/buttons no longer disappear at the end of the close and the cover no longer jumps at the handover
- The pinned queue band's backdrop copy now compensates the pager-column travel (and the History band its own page offset) from the same single queue-flight offset source the persistent cover/title/favorites use, so content and backdrop slices stay pixel-locked during the queue open/close, History swipes and list scroll; the queue flight terms are consolidated into one worklet `getQueueFlightOffset`
- Swiping down from the open queue to the History page now carries the persistent cover, title/subtitle and favorite buttons away with the queue page: their queue poses include the pager-column offset and the queue layers clip at the queue viewport bottom, so the current-sermon block no longer stays pinned above the history page and is fully hidden at history rest
- Rapidly collapsing the player right after closing the queue no longer leaves a stale, shrunken or translucent cover near the mini pill: the queue poses now blend in container-local space and fade out with the expand progress, so an overlapping queue-close and player-collapse chain smoothly and land exactly on the pill
- The fullscreen queue's pinned header band no longer drags its backdrop copy with the enter slide: the copy now compensates the band's enter offset so its frame stays aligned with the window backdrop while only the header content slides, and it no longer trails the flying cover/title/favorites during the queue open/close
- Playlist pages paint cached content on the first frame with a real loading skeleton instead of a bare spinner, and resolve fresh data in the background.
- List pagination spinners render inline in the list content, and playlist list headers keep side gutters for long titles.
- The fullscreen expand/collapse substrate no longer jumps or hangs at the endpoints: the resting glass rect now uses the same explicit `height` and viewport geometry source as the animated flight rect (the wide-layout predicate is shared too), and the flight glass carries the settled resting rect as its plain shadow-tree fallback so a mid-flight commit cannot leave it stuck before fullscreen size
- The fullscreen expand/collapse flight is smooth on native: the moving glass and blurhash backdrop are now one native surface laid out by an animated screen-space rect with exact circular corners (animated `borderRadius` on Android's synchronous prop path) instead of per-frame SVG clip redraws that re-rasterized full-screen bitmaps, and the title/artwork/transport flight geometries are cached per geometry change instead of recomputed by every pose worklet on every frame
- Collapsing the fullscreen player now fades the blurhash backdrop out progressively with the drag, mirroring the expand crossfade, monotonically all the way to the collapsed endpoint (the translucent flight-glass tint stays visible through the forming pill, and the blur-glass handover no longer flashes the blurhash back at the exact endpoint): the blur glass resting layout is pre-committed while it is hidden (or while the sheet sits at a rest endpoint) and the UI-thread settle mirror flips at release, so the handover no longer waits seconds for the heavy settled-state React commit (the next drag also skips a redundant settle timing restarted from a stale JS read)
- Collapsing the fullscreen player by dragging now follows the finger one-to-one: the drag is normalized by the sheet's real travel from the fullscreen top to the resting pill top (the current chrome geometry) instead of a fixed window offset, so the sheet top tracks the finger and lands at the pill level instead of lagging behind and staying taller than the pill
- On Android the fullscreen backdrop now follows the flight capsule and lands square at the settled fullscreen player instead of staying frozen at the resting pill radii (the Android SVG clipPath no longer reuses its first-draw path cache)
- In a short landscape window the fullscreen artwork no longer shrinks into a tiny top-centred square or disappears: when the fitted band drops below 80 dp the cover moves to the left of the title/subtitle block (up to 96 dp, title block shifted right, vertically centred), while portrait and roomy landscape keep the top-centred layout; the placeholder, persistent cover, flight target and title slot all derive from one fit helper
- In a short landscape window the fullscreen artwork is now fitted between the header/grabber zone and a clearance above the title row (centred in that band), and the flight, cover frame, morph fallback and cover slot share the same fit so nothing overlaps the grabber or the title
- Rotating the device now re-lays the fullscreen player out in one commit from the early native frame: the artwork/title/controls arrangement no longer lingers in portrait while the device is already landscape (and vice versa), so there is no stale frame or jump
- The flight glass silhouette now clamps its corner radii to the largest legal circular corner, and the backdrop clip updates on Android instead of holding stale resting radii (no arc-from-the-middle artifact)
- In landscape the fullscreen artwork square is now capped by the available middle-area height (the persistent cover, flight, morph fallback and cover slot share the same capped size), so it no longer fills nearly the whole height and no longer overlaps the title and controls; portrait keeps the width ratio
- On native the mini pill at rest no longer shows the blurhash backdrop instead of the translucent glass; the expanded rest keeps the blurhash and the collapsed rest releases it to 0
- The wide mini player's prev/play/next trio now rests on its three pill transport slots instead of stacking on the play button, and on web the mini pill's buttons respond again: the pre-mounted fullscreen tap layer no longer intercepts pill taps, so play only toggles playback while favorites, repeat, menu, expand and a tap on the pill body work as before
- The player's fullscreen box now always uses the window height on web, so a display reported shorter than the viewport no longer lifts the glass, cover, title and transport above the mini pill
- The flight glass now clips its blurhash backdrop to the same animated capsule silhouette, keeping the rounded corners through the expand/collapse morph
- A slow re-expand started right after a collapse no longer lets the queued collapse settle overwrite the container resting geometry mid-drag, so the persistent title no longer drops below its rest slot or hides while the sheet grows
- Cancelling a player swipe no longer leaves the player stuck out of sync with the sheet: a cancelled collapse closes the player (status bar and next swipe stay correct), a cancelled expand that lands fullscreen opens it, and a swift drag that reaches the resting end commits the resting geometry immediately
- The frosted bottom islands now keep their white/dark theme tone over colorful cards and the tinted startup skeleton instead of picking up a pink cast: a theme-normalizing wash layer sits over the blur and fill in the shared glass recipe, while the player still uses one glass substrate across the expand flight
- The persistent title's centre now follows its fast-start/decelerating path for the whole flight while its scale grows around that centre only in the final ~10%, so slow re-expand no longer drifts the title downward; every collapse writer (animation completion and gesture settle) normalizes progress to exact rest and the fullscreen pan clamps to [0, 1]
- Re-expanding the player after a collapse now always starts from the collapsed rest state (backdrop, edge fades, glass radius, secondary controls, title color/pose and marquee viewport all reset), and the persistent title keeps its mini size until the final ~10% of the flight, then grows to fullscreen with the cover's last growth phase
- Collapsing the fullscreen player no longer leaves a blank surface-colored pill for seconds before the mini player appears: the mini pill now stays mounted (inert) under the fullscreen sheet and the sheet hides on the animation progress alone instead of waiting for the fullscreen React teardown
- Artwork placeholders are prewarmed in the background after app startup (the current track's cover shapes, its playlist hash and recent history covers, chunked per frame and cancellable) so expanding and collapsing the player hit the BlurHash cache instead of decoding synchronously in the first render
- The fullscreen queue now opens and closes without multi-second JS stalls: the History page list is prewarmed only after the queue morph settles (showing the pinned band and an empty list until then, then filling in place), and both pager lists bound their offscreen window so offscreen rows no longer mount in batches right after opening
- On the fullscreen queue's History page, swiping down now scrolls the chat-style list toward older entries instead of switching back, while swiping up at the bottom anchor returns to the queue; the web wheel mirrors it (wheel down scrolls to older entries, wheel up returns), so the history list can be scrolled again
- The fullscreen player's cover ⇄ queue morph no longer flashes or jumps: the queue pager is pinned on the queue page for the whole flight (no history page blink and no page slide under the morph), the shared artwork layer keeps a constant clip anchor so the artwork no longer jumps for a frame at the morph boundaries, and the compact cover stays mounted under the enter fade so the handoff never blanks the slot
- Fixed a startup crash on Android caused by a per-render ref-churn loop in TouchableOpacity
- The fullscreen player's pinned «Продолжение» queue band no longer flashes a solid surface-colored backing behind the header when scrolling back to the top: the backdrop copy now stays aligned with the window at every scroll position instead of switching on at the pin, so a stale scroll frame can no longer show a misaligned solid slice (the blurhash background also reuses a stable source without re-decoding on re-renders or resizes)
- Expanding the player from the mini pill with the queue button no longer shows a solid surface-colored slab behind the «Продолжение» band: the backdrop surface stays transparent until its blurhash decodes (revealing the already-decoded player backdrop behind it), so the band matches the backdrop from the first frame
- On web, the search hint chip now floats in the gap above the search list without covering the first row's content or reserving layout space, and appears only while keyboard focus is inside the suggestions or results list — typing in the field shows no chip, pointer input never shows it, and the wording follows the rendered section; long wording truncates with an ellipsis while key badges keep their width, and the suggestion rows still list only matching preachers and books
- On web the page Tab cycle now follows the canonical visual order — screen content → active tab → mini player → search button, then the trailing back and help controls — with the persistent transport buttons no longer leaking in as separate page stops; arrow roving inside the mini pill and its hint chip are unchanged
- The «Добавить в плейлист» modal now opens with focus on its «+» (create playlist) button on keyboard and Android TV, and its actions form a focus loop — Cancel → Save when enabled → Plus, skipping the disabled Save — with the reverse Shift+Tab/D-pad walk back through Save-or-Cancel
- On web, the first login in a fresh browser now keeps the session after a reload: the encrypted token store creates its key once per store, so parallel token writes no longer race two keys and leave one token undecryptable
- The new-playlist modal now focuses its «Название» field immediately when it opens on web (including mobile web) and provides an «Отмена» button next to «Создать» that closes without saving; «Отмена» and «Создать» both return to the input host with Up on TV, and Escape closes the modal
- On playlist pages with the branded orange fallback background (playlists without artwork and «Избранные»), focus rings are now white instead of invisible orange-on-orange; regular and dark surfaces keep the accent ring, the hero play pill keeps its own surface contrast, and dialogs/menus reset to the theme surface
- On web and Android TV, settings checkbox rows are one focus stop (the row toggles its checkbox), collapsed «Резервная копия данных»/«URL сервера API» groups draw the ring around the whole item with expanded controls as separate stops, the disabled «Сохранить» button is skipped by focus and cannot activate without URL changes, and opening settings with the keyboard focuses «Тема оформления» immediately (mouse/touch opening and touch web do not)
- On web and Android TV, opening a keyboard menu or dialog now reliably focuses its first item even when the menu container mounts a tick later (the fullscreen queue's sermon menu first open, the tour picker modal), and a keyboard-opened tour focuses each card's primary action («Далее»/«Готово»), including the final card, instead of the close control; keyboard activation no longer disarms the keyboard modality via its synthetic `click`, and pointer-opened menus/tours keep the natural focus
- On web, the «Установить приложение?» prompt now focuses «Установить» when it opens (the focus ring stays keyboard-only, so the touch-opened button is focused without a ring and a `Tab` arrival draws it), and confirming it downloads the matching APK — the TV build on Android TV — in the current tab
- On web, opening «Подробнее» in the fullscreen player now collapses the open queue so the details are visible and the queue toggle stops looking active; closing details keeps the queue hidden until it is reopened. Escape closes one layer per press in reverse visual order — menu → sound settings → about → queue → player — so with the queue open the first Escape only collapses the queue and the next closes the player; collapsing the player by any path resets the queue so re-expanding always starts from the cover
- On web, page-level hint chips (arrow-group chips and list/region hints) now hide while the fullscreen player covers the page, and they return when the player collapses; the fullscreen queue's own chip is unaffected
- On web and Android TV, the favorite heart in sermon rows now precedes the row menu in the arrow/D-pad roving chain (`строка → ♥ → ⋯`) across search results, recent searches, listening history and offline rows (the heart is the first member stop, the menu the second), while its focus stays gated until the results list is entered and the duplicate favorite item is gone from the row menu. The heart stop is covered by a non-touch-only onboarding scenario (`search-heart`) and a «Что нового» card
- On web and Android TV, the search page's suggestions are now part of the same roving list as the results: arrow keys move between suggestions (Tab skips the whole list), arrows flow from suggestions into the results and back before submit, and after submit the same list keeps roving the results; suggestions stay visible while typing at any length until the query is submitted, cleared or the scope changes. The keyboard-hints row is tied to typing: from the first keystroke until submit it is visible in the typing state regardless of focus or incoming results, stays pinned above submitted results regardless of focus, is worded dynamically for suggestions only («по подсказкам»), results only («по результатам») or both («по подсказкам и результатам»), and is hidden under the expanded fullscreen player. On TV suggestions and results form one D-pad group (OK enters the flat ribbon)
- On web, the listening-history and offline lists now show their keyboard hint chip («Tab — к кнопке назад · ↑/↓ — по списку») while the list is keyboard-focused and hide it on pointer input or under the expanded player; the offline header caching toggle now draws the shared primary focus ring, and its decorative inner switch is removed from keyboard/D-pad focus and the browser outline
- On web and Android TV, arrow keys now wrap at the ends (last → first, first → last) in roving lists (search results and recent searches, playlist tracks, playlist-list and my-playlists rows, history/offline/preacher rows, the More menu, admin lists and pickers, the fullscreen queue and sheet lists), the Listen sliders block's outer vertical boundaries (first header ↔ last slider last card; Left/Right wrap within one slider — first ↔ last card, never crossing sliders), the tab bar and mini-player button groups, and web menus; native boundary routes point at the opposite end's mounted tag and fall back to a self-clamp while virtualization leaves that end unmounted. Tab/Shift+Tab and the cycle wrap remain the only exits from a list
- On web, the playlist page's list hint chip sits below the header islands with the standard 8 px gap instead of overlapping the back/actions buttons, the open playlist search field no longer draws the browser focus outline (the island keeps its shared focus ring), and the first Tab stop (including the wrap from the playlist menu) is the search slot (the visible field on non-touch platforms, the collapsed «Открыть поиск» button on touch)
- On Android TV, loading skeletons on the Listen screen no longer take D-pad focus stops: skeleton tiles are not focusable and the decorative skeleton rows do not scroll
- On web, keyboard focus rings now appear on the first Tab after clicking into a text input — previously the input swallowed the modality keydown, so the ring only showed up on the second Tab
- On web, keyboard Tab no longer falls into invisible scroll-host stops on tab screens: every scrollable content host (page, lists, search recents, horizontal pill tabs) is excluded from the tab order (web-only `tabIndex=-1`) and drops its UA focus outline, so focus steps straight between real controls
- On web, the keyboard Tab cycle follows one visual order across pages: on mobile (compact) content → mini player (on non-touch its remembered button, the island is skipped; on touch web the island → remembered button) → tab bar (one stop) → Back → top-right island/cluster buttons → wrap to page top, while the wide layout keeps the top row left-to-right (Back → tab bar → cluster) and the merged compact bottom line sorts its stops by screen position. On the playlist page that is search → hero actions → first row → mini player → tab bar → Back → tour → share → menu → search on mobile (Back before the tab bar on wide), with the collapsed «Открыть поиск» slot as the first stop including the wrap from the playlist menu; on playlist-list and stack pages the first row comes first and the tour button last; lists and sliders stay one Tab stop per region, Shift+Tab mirrors the cycle exactly, and inactive screens/hidden morph rows are excluded so focus never leaks to the browser chrome or stops on invisible controls
- On web, keyboard navigation in the narrow compact layout now matches the bottom line on screen: the touch single-button mini player shows no arrow chip and ignores Left/Right (the non-touch compact pill has two buttons — play and expand — and its chip shows), the tab-bar arrow chip appears above the mini player while the bar is expanded, and the merged one-line bottom line drops arrow roving and cycles Tab by visual order — content → tab-bar circle → mini player button → search → top controls (Shift+Tab mirrors it)
- On web, the search page's Tab cycle stays inside the page in every state: collapsed results categories are neither focusable nor published to the page chain until the results pose is submitted, the active screen is scoped by inertness (visiting Listen before Search no longer breaks the wrap), and the empty search state wraps field → mini player → tab bar → field with no leaks to the browser chrome
- On web, the active tab bar button shows its focus ring on the first keyboard entry after navigation, whether the tab bar is reached with Tab or Shift+Tab (the Android focus-restoration heuristic no longer suppresses it on web)
- On web, keyboard focus on a tab bar button or a mini player button shows a small chip with the arrow hint: tab bar buttons «←/→ — по вкладкам» below the tab bar, aligned with the tab content's left edge, mini player buttons «←/→ — по кнопкам» anchored above the left edge of the pill island; both stay put while Left/Right rove between buttons, so a top tab bar never clips the chip, and it hides on blur or pointer press
- On web, the playlist-list page now shows the region hint chip under the tab bar («Tab — к плееру · ↑/↓ — по списку») while the list is keyboard-focused, matching the playlist page
- On web, keyboard-armed focus over content now shows the same hint chip as TV: Listen sliders (one chip — «Tab — к плееру · ↑/↓ — между слайдерами», plus «←/→ — между карточками» when a card is focused), playlist track list («Tab — к плееру · ↑/↓ — по списку»), search results («Tab — к плееру · ↑/↓ — по результатам») and the fullscreen queue («Tab — выход из списка · ↑/↓ — по трекам»); the chip stays visible while content scrolls, pinning just below the top tab bar (in the compact layout — below the page header while the header is visible, then at the viewport top; inside the fullscreen player surface for the queue) instead of scrolling off-screen, and a pointer press or leaving the region hides it
- On web, the «Создать плейлист» footer row in «Мои плейлисты» is now the last roving member of the list (arrows reach it and wrap back to the first row, the list hint chip stays visible on it, and Enter/OK opens the create form), while Tab exits the list past it without scrolling or jumping to the mini player
- On Android TV, the Listen sliders container's Down now focuses the mini player's first button instead of scrolling, OK enters on the first slider's header in one step, and slider Up/Down boundaries resolve strictly by adjacent slider index so no header is skipped
- On web, focus now moves correctly through the fullscreen playlist sheet: opening focuses the queue's first row (not the cover favorite button), leaving and returning while the queue stays open restores the last focused row, closing returns focus to the playlist toggle and resets that memory, and the sheet chrome (favorites, add-to-playlist, menu) no longer has skipped or extra Tab steps
- On web, Space in the fullscreen player toggles play/pause on the player surface without scrolling it, while a focused control or an entered queue keeps Space for its own activation (Space on the queue toggle opens or closes the queue, the expand/collapse chevrons work, and list keys stay with the list)
- On web, the Tab cycle in the expanded fullscreen player stays inside the player: the sermon menu button wraps straight to the header tour button and back, while the covered page, tab bar and a hidden playlist never take focus or show their hint chip; opening the queue adds its chrome and rows back to the player cycle with the chip inside the screen
- Mini-player buttons respond to arrow keys again and the arrows hint chip is back.
- Playlist preachers slider: hint chip on focus, Shift+Tab returns to the sermon list, Tab continues to the mini-player.

## [0.42.0] - 2026-12-17

### Added

- On web, keyboard navigation now follows a hybrid model: Tab and Shift+Tab move between section headers, arrow keys rove within groups (sliders, tab bar, mini player, menus) with clamping at the ends, menus open with focus on the first item, and Tab wraps around the page through the top-right controls; focus rings now match Android TV on every control and appear only after keyboard input, never on a tap or click
- On web, the «Слушать» page sliders use the same keyboard model: Down enters a section's cards, Up returns to its header, Down from the last card moves to the next section, Left/Right rove cards with clamping, and cards no longer take Tab stops
- On Android TV, the «Слушать» sliders block is now an enterable focus container: OK enters on the first slider's first card, arrows move across headers and cards, Back exits to the container, and the container joins the vertical chain between the top buttons and the mini player
- On Android TV, the system screensaver now shows the app splash instead of the stock screensaver (audio keeps playing, any key returns to the app), and the settings screen has a «Заставка экрана» row that opens the system screen saver picker, where the app's screensaver is selected once
- On Android TV, the focused unopened list now shows a container focus ring, an entered list traps D-pad arrows inside itself and shows a sticky «Назад — выйти» hint, and the focused playlist-list container can be reached again from the page header and tab bar
- On Android TV, the playlist page now scrolls the sermon list into view when its container gains focus, and Down/Up follow the full vertical chain between the tab bar, header/hero buttons, list and mini player

### Changed

- OTA updates are now checked when the app returns to the foreground, and periodically during long foreground sessions such as on TV, so a new bundle downloads and applies silently without a restart or device reboot
- OTA updates are now also downloaded when the app goes to the background or is swiped away from recents, so the new bundle is ready to apply at the next start without an extra wait

### Fixed

- On Android TV, the search results page now follows one deterministic focus chain — field and clear/scope controls → result categories → results list → mini player — the focused list enters on OK instead of triggering a row action, the row favorite is a third roving stop reachable only after entry, Back returns to the list container, and the hardware search key keeps focus on the field
- On Android TV, pressing OK on a focused button now plays a single system click sound instead of two, while each press still runs its action once (checkbox rows toggle once, dialog OK confirms once)
- On Android TV, modal form inputs (create-playlist inline form, new-playlist dialog and password dialog) now sit inside a focusable host that is the Up/Down chain target, so Up from Cancel/Create/Save and Down from the form close button land the field immediately without skipping to another control or flashing, and OK on the host enters typing; the fullscreen sheet-close handoff lands one tick after the restore window instead of a copied 32 ms delay
- On Android TV, onboarding tour cards now focus their primary button synchronously when it registers («Далее», and «Готово» on the last card) — including when the target rect is measured after the modal window opens — and advancing re-claims the focus when the button label swaps in place
- On Android TV, checklist rows in the add-to-playlist modal now toggle with OK on the focused row: the decorative checkbox no longer takes focus, so the first attach (favorites only) and newly created playlist rows behave the same
- On Android TV, create/edit forms in modals now autofocus the input field; in the inline create-playlist form Down from the close button reaches the name field, Down from the field reaches the primary action, and Up returns to the close button
- On Android TV, modals now autofocus their primary action by default (or the input in form modals), primary-filled modal buttons draw a contrast focus ring (white in dark, black in light), and the tour viewing-choice list rows draw focus rings
- On Android TV, the onboarding tour card now traps focus and autofocuses the primary button (Done on the last card), and hardware Back finishes the tour at any step without navigating the screen below
- On Android TV, pressing Up from the fullscreen playlist sheet list now focuses the sheet chrome (playlist menu, then favorite/add-to-playlist) instead of the header help button, and Up from those actions leads to the playlist menu
- On Android TV, the fullscreen queue rows now fit the scroll viewport instead of overflowing its edges, so the sermon covers are no longer clipped and the list focus ring ends slightly inside the scroll edges (reads as padding without shifting the covers)
- On Android TV and desktop web, the focus ring on primary-colored buttons is now white in the dark theme and black in the light theme, so it no longer blends into the button
- On Android TV and other slow Android devices, the startup splash now stays on screen until the Listen screen's content and the saved theme are hydrated, so launch no longer shows white or black gaps between the splash and the content; the background behind the splash matches the splash color (brand orange in light mode, black in dark mode)
- On Android TV and other Android devices, the window background between the system splash and the first app frame now uses the splash color in both light and dark themes, so a cold start no longer flashes a light screen before the content appears
- On Android TV, pressing Down from the fullscreen player's playlist menu or current-sermon buttons now focuses the queue container instead of scrolling the list or landing on its scroll view; the queue scroll view is no longer focusable before entry
- On Android TV, the remote MENU key now opens the right menu in every context: a focused queue row wins, an expanded player without a focused row opens the playing-sermon menu even when a playlist page row is focused behind it, and page/search rows still win over their own page menu
- On Android TV, leaving the fullscreen queue with Back scrolls it back to the top while focus stays on the list container; re-entering resumes at the last focused sermon, and closing the sheet or player clears that memory
- On Android TV, re-entering an exited playlist, playlist list or search results list returns focus to the last focused item instead of the first
- On web and Android phones/tablets, focus rings, list highlights and the list key hint now appear only after keyboard or D-pad navigation and disappear on the next touch, so tapping around no longer leaves focus outlines behind; on Android TV they remain always visible
- On desktop web and Android TV, the playlist header buttons (back, help, share and menu) now sit on the same top line as the floating tab bar instead of a different vertical offset
- On web, the app no longer crashes on load from the TV focus machinery calling `findNodeHandle` on DOM nodes; web keyboard navigation stays unchanged
- On Android TV and desktop web, focus rings now match the control's shape (rectangle, pill or circle) and draw inside the control bounds, so rings on round buttons, the mini player pill and the invisible playlist search button stay visible while still sitting above the content
- On Android TV, focusing a playlist hero action now scrolls it out from under the floating tab bar, and focusing the search button returns the page to the top
- On Android TV, the list focus ring and the list key hint are now anchored to the list container itself inside the scroll content instead of the whole scroll area, on both the playlist and playlist-list pages; on the playlist-list page the ring and hint skip the title header above the rows
- On Android TV, the remote MENU key now opens the playlist menu and the focused sermon menu again: stale claims from hidden screens no longer win over the active page's menu, and equal-priority claims resolve to the latest one
- On Android TV, focus landing on the collapsed mini player now highlights the host without sinking into its controls, and exiting the pill returns to the host in one hop
- On Android TV, D-pad focus on the playlist page no longer jumps from the hero or list back to the mini player: the pill enters only while its host actually holds focus, so Down walks hero actions → sermon list (scrolling it into view) → mini player
- On Android TV, holding Down while focus lands on the collapsed mini player no longer sinks into its controls: the landing key release is consumed once regardless of how long the key is held, while OK or a later Down still opens the controls
- On Android TV, the focused tab bar item keeps readable text and a clear pill-shaped focus ring instead of dimming on focus
- On Android TV, the launch focus now lands on the first slider header; Android phones and tablets no longer auto-focus the slider header
- On Android TV, after Back exits the sermon list, D-pad arrows navigate the page again instead of playing a key sound without moving focus
- On Android TV, the playlist and search page search fields are now part of the page's vertical focus chain, so focus always returns to them; focused search fields and the microphone show their focus rings, and the unavailable microphone stays focusable so its explanation remains reachable
- On Android TV, search fields now handle the remote arrows explicitly: Up/Down walk the caret to the start or end of the text and leave the field from that edge through the page focus chain, Right leaves only from the end of the text to the trailing action button (mic or clear), on an empty field all three exit immediately, and Left stays native
- On Android TV, the search results list now works like the playlist lists: the container shows a focus ring and key hint, OK enters the rows, arrows stay trapped inside and Back exits
- On Android TV, the playlist page focus ring and key hint now enclose the sermon rows below the title and description instead of the whole screen
- On Android TV, the fullscreen player controls follow a strict focus sequence (favorites → progress bar → duration → transport → actions), so arrows no longer skip the progress bar or the duration label
- On Android TV, the fullscreen player's playlist queue now renders fully instead of collapsing; its focus ring and key hint wrap only the sermon rows below the cover and playlist header, the current sermon's buttons and the playlist menu join the vertical chain above the list, opening requests focus on the list container, OK enters it, Back first exits to the container and a second Back or closing restores focus to the playlist button. Closing dismisses the list without restoring the unmounting container and hands focus to the latest playlist toggle node, and the list stays reachable from the player controls (progress bar Up returns to it) and from its chrome Down routes
- On Android TV, modals now put D-pad focus on their first button automatically and keep arrows inside the dialog while the backdrop stays non-focusable: shared modals and confirm/error/update dialogs, including the sound settings sheet, are covered and the update release link is focusable
- On Android TV, the info dialog now sizes vertically to its message instead of collapsing into a short scrolling box, its description scrolls only when the message does not fit, and focus lands on the «Понятно» button instead of the description
- On Android TV, pressing Left from the search field's microphone, clear chip, cancel circle or scope tabs now moves focus onto the input field itself instead of an invisible wrapper beside it, so the field ring and arrow semantics engage
- On Android TV, entering a slider row from above or below now focuses the first card when the row is unscrolled, or restores its last focused card (and its scroll position) when the row was scrolled
- On Android TV, the focused slider section title focus ring now wraps only the title text with a small padding instead of the full row width
- On Android TV, the focused slider card focus ring now wraps the card itself instead of extending into the gap before the next card
- On Android TV, the app no longer restarts after sleep when the screen density changes

## [0.41.2] - 2026-12-15

### Added

- On Android TV, the collapsed mini player is now a single focus target: pressing Down enters its controls, Left/Right moves between them, and Up returns focus to the pill
- On Android TV, the remote MENU key now opens the context menu of the focused sermon row, matching touch long-press
- On Android TV, the remote MENU key now opens the playlist menu on the playlist page when no sermon row is focused, and open menus focus their first item, keep D-pad arrows inside the item list and return focus to their trigger after closing
- On Android TV, the remote MENU key in the expanded player now opens the context menu of the playing sermon when no queue row is focused

### Fixed

- On Android TV and desktop web, opening the fullscreen player now moves initial focus onto the play/pause button (spent once on the expand transition, skipped when an overlay is already open); on Android TV the fullscreen player also traps D-pad focus inside itself, so the focused control is always a visible ringed button instead of a hidden page element
- On Android TV, the invisible tap and hold zones of the fullscreen player (middle-area tap-to-toggle, details and menu backdrops, edge seek strips) no longer take D-pad or keyboard focus, so focus roving visits only real controls
- On Android TV, after Back exits the sermon list, D-pad arrows now leave the list container for the header islands and tab bar again instead of being trapped in the list
- On Android TV, the ⋯ menu button of a playlist row is now reachable with D-pad arrows, list highlighting follows the focused stop, and the remote MENU key opens the focused row's menu
- On Android TV, D-pad arrows now leave an unopened playlist/list container for the header islands and tab bar instead of being trapped in the list viewport, so the back button and top navigation are reachable before pressing OK
- On Android TV, the list key hint now sits at the top of the list below the header chrome, above the list content, instead of at the bottom
- On Android TV, the playlist screen now renders its cover, title, controls and sermon rows again, and pressing OK on the list enters it instead of doing nothing
- On Android TV, the list key hint now shows only while an unopened list wrapper is focused; after entering the list the chip no longer stays on screen as an exit reminder
- On Android TV, pressing Down on any playlist hero control (offline, play, scroll-to-list) now moves focus to the list entry target instead of doing nothing
- On Android TV, the playlist search element now takes the first screen focus and shows its focus ring when focused, and the collapsed search pill's hidden field, microphone and clear chip no longer take native focus

## [0.41.1] - 2026-12-14

### Added

- On Android TV, the launcher tile now shows the branded orange banner with the app mark instead of a placeholder square icon

### Fixed

- On Android TV, the app now uses the tablet/desktop wide layout regardless of the panel's reported window size, so TV screens no longer render the phone layout
- On Android TV, the list key hint now sits above the floating tab bar and mini player instead of behind them, so its text is readable
- On Android TV, an empty playlist/list page no longer traps D-pad focus on a list with nothing to open, so the header controls stay reachable
- On Android TV without a speech recognizer, the search microphone is muted up front and explains itself in an info dialog: voice availability is probed programmatically at startup, so the old «Не удалось запустить голосовой ввод» error no longer appears; installs without the new native probe keep the previous behaviour until a fresh build
- On Android TV, a cold start now puts D-pad focus on the active tab of the tab bar («Слушать») instead of the page content, and later navigations never pull the focus back to the bar

## [0.41.0] - 2026-12-14

### Added

- On Android browsers, the web app now offers the native app right away: a closable «Установить приложение?» dialog with a «Больше не показывать» checkbox downloads the latest APK from the landing page (the TV build on Android TV) and falls back to the landing page when the download metadata is unavailable
- The Android TV build is now published as a separate app (`ru.slovopropovedi.tv`, launcher label «Слово.Проповеди ТВ»): it installs next to the phone app, and every release page carries a `slovo-propovedi-tv-v<version>.zip` (one TV APK inside) beside the phone zip, with its own `SHA256SUMS.txt` row

### Fixed

- On Android TV, self-update now downloads the TV release archive (`slovo-propovedi-tv-v<version>.zip`): the phone archive would have installed a second phone app beside the TV app instead of updating it, so the two archive families are matched strictly, with no fallback between them; the update dialog and notification now appear only when the release carries an installable archive for the platform, so a release without one no longer offers a dead-end prompt
- On Android touch phones, swiping over the playlist cover scrolls the list again and a tap on it no longer enters the list: the list focus container is no longer a press target, so touches stay with the scroll view while OK/Enter on a hardware keyboard or D-pad still enters the list
- The «Слушать» tab no longer shows a focus ring after navigating to a nested screen (e.g. the playlist list): the Android focus engine's restoration focus lands on the first tab without any key press, and the tab bar now paints rings only for real keyboard or D-pad focus

## [0.40.0] - 2026-12-13

### Added

- On Android phones, tablets and TV, navigating the sliders with a hardware keyboard or D-pad now uses the same dead-zone scrolling as the web: the row stays put on the leading cards and follows focus only after the card crosses the middle
- Lists now navigate by keyboard and D-pad: Tab enters a list (playlist, section playlist list, fullscreen queue), arrows move between rows and their menus, and Enter/OK activates the focused item
- Android TV support: the same universal APK now appears in the TV launcher, shows an on-screen key hint while a list is focused, and gives phones and tablets with a hardware keyboard the same D-pad list flow
- The playlist search now opens from the keyboard and the remote: Tab reaches an invisible button in the search pill slot that shows its magnifier only while it holds focus, a D-pad OK opens the field with the caret in it, and Escape or hardware Back collapses it and returns focus to the list
- In the fullscreen player the progress bar is a focus stop: arrow keys, the TV remote's left/right and the D-pad seek by ±10 seconds, and holding an arrow past half a second keeps seeking with acceleration instead of stepping once

### Fixed

- Hardware Back now collapses the fullscreen player on Android TV and phones even when the player was opened over a screen with history (a playlist or the search tab): the player's Back layers are now reached before the navigator pops the route, matching web Escape
- Closing the playlist search now clears its query: Escape and hardware Back collapse the pill and reset the filter, so reopening starts from the full list
- In the fullscreen player the remaining-time toggle now sits on the duration label (tap it to show "−m:ss" and tap again for the duration) while the elapsed label stays read-only; the duration label is a proper accessible button with a mode-dependent label and selected state
- Navigation apps such as Yandex Navigator no longer pause the sermon in any of their settings: duck and transient focus requests are ignored, while calls and alarms still pause playback and resume it automatically afterward; another media app now pauses the sermon without auto-resume, so playback stops until you press Play again (on Android older than 8 a transient loss still pauses and resumes as before)
- On web, Enter now activates the focused list row instead of doing nothing
- On web, focus indicators (the slider ring and the list-row tint) now appear only during keyboard navigation; clicking with the mouse focuses the element without painting them
- On web, Tab through the playlist header controls no longer highlights the first list row

## [0.39.0] - 2026-12-12

### Added

- Sermons can be played without a playlist (the picker's first row), shared from the player menu and from every list row menu, and opened from a shared `/listen?sermon=<id>` link right in the fullscreen player

### Changed

- Sermon context menus open with a right-click on desktop web instead of a long mouse press (touch devices keep long-press)
- The playlist now opens inside the fullscreen player as an inline view instead of a bottom sheet: a compact cover row with the favorite buttons, the playlist header with its menu, and a borderless queue list
- The cover now morphs into the inline queue instead of swapping views: the artwork flies to the compact row while the queue slides in, following the system reduce-motion setting
- In list mode the playlist button lights up its white chip (35 px at half opacity) with the cover's palette color
- The inline queue's playlist header pins over a band that carries a copy of the player backdrop: queue rows hard-clip under the pinned header instead of dissolving, so the band reads as see-through while nothing shows through it, and the compact cover block and the rows keep scrolling natively under the top edge; the fullscreen header band with the grabber, help and stop-all buttons no longer hides
- The wide mini-player's queue button now expands the player with the playlist already open instead of opening a collapsed sheet
- The fullscreen progress bar moved its times under the scale (elapsed left, total right), dropped the drag thumb, and the left label toggles to the remaining time on tap; its fills are now three non-overlapping segments — the full-width track, the played part and the buffered part that starts at the played point — on one fixed white-on-dark scale (played 0.55, buffered 0.30, track 0.2), so the alphas no longer stack
- The fullscreen transport trio is now play at 48 px with prev/next at 30, spaced by a 20 px gap to the actions row, whose repeat toggle, playlist button and sermon menu align in the same three columns as prev/play/next — repeat under prev, playlist under play, menu under next; the sermon menu uses the horizontal three-dots glyph; every other fullscreen glyph (the repeat toggle, the playlist button, the ⋮ menu, ♥/＋ and the stop-all icon) is a uniform 25 px, except the three-dot menu glyph at an optical 21 since it reads heavier than the single icons
- The fullscreen player's ♥ (favorite) and ＋ (add to playlist) buttons always sit on a faint white chip (31 px at quarter opacity), while the repeat, playlist and menu chips appear as a brighter 35 px circle only while a repeat mode is on, the queue is open or the menu popover is open; the visible circle wraps just the glyph and the 48 px touch target stays, in both the cover row and the compact queue row
- The fullscreen player's progress block, both control rows, playlist header, compact queue row and queue rows now share one standard 32 px lateral gutter (plus the safe-area inset), so the transport and actions rows sit on the same gutter as the progress bar
- The mini player, the inline queue row and the fullscreen cover render their title and subtitle through one shared text block: both lines share one size per surface (24 px on the cover, 18 px in the mini player and the queue row), scroll on a single marquee clock and fade at the trailing edge, both cover lines are left-aligned, and the queue's compact cover grew to 80 px
- The fullscreen cover's title and subtitle are now left-aligned like the mini player and the queue row (the shared marquee no longer has a centered static variant)
- The tour («?») button in the fullscreen header now sits on the same faint 31 px white chip as the favorite buttons and uses the uniform 25 px glyph
- The fullscreen cover artwork is smaller — 62% of the content width instead of 80% — leaving more air around the square

### Removed

- The next-sermon pill and its helper from the fullscreen player's header, and the header's collapse chevron — the header now shows a 48×4 translucent grabber, the help and the stop-all buttons, and the player closes with a swipe-down pan, hardware back and Escape
- The playlist bottom sheet and its queue-sheet machinery (the queue is inline; the sound-settings sheet stays)

### Fixed

- Downward swipes on the scrolled inline queue now scroll it back to the top instead of collapsing the player: the close gesture only activates while the list is at its top (the cover view keeps the old cascade), so the list scroll always wins
- On web, playback from a shared `/listen?sermon=<id>` link now starts reliably: the service worker no longer pays a cache lookup per audio range request in dev and cannot leave a production audio request hanging in `respondWith`, the cold-start restore element only preloads metadata instead of the whole previous sermon, and a rejected `play()` (blocked autoplay) clears the spinner so a tap starts playback
- The buffering spinner is now tappable: it starts (or pauses) playback through the same guarded toggle, so a web link open whose autoplay was blocked no longer stays stuck on the spinner until the page is reloaded
- On web, background caching now starts only after a track actually plays instead of when its audio element is created, so the sermon restored on a cold start no longer downloads in full and competes for bandwidth with the sermon actually opened
- Navigation apps requesting duck audio focus (e.g. Yandex Maps) no longer pause the sermon: in persistent focus mode the duck request is ignored and playback continues at full volume
- The playlist-less «Open playlist» buttons in the fullscreen player and the wide mini player now read as gray on any background instead of blending in with the normal white icons
- The cover no longer flashes white at either end of the cover ⇄ queue morph: one shared artwork instance stays mounted at both rest states, the views keep only placeholders, the BlurHash decodes on the first commit and the cover's palette colour sits under the image
- Collapsing the fullscreen player now works with the queue open: the list scroll still wins inside its frame, while a drag on the surrounding player surface closes the queue and keeps driving the collapse
- The queue header's menu button now matches the row menu buttons in glyph size and touch target, and uses the themed muted tint by default
- The inline queue's header menu icon is now white on the dark player backdrop; the playlist page keeps its themed tint
- Scrolling the inline queue now slides the compact cover block under the top panel instead of fading it out, so the playlist title no longer shows through and the cover tracks the list scroll without jitter
- Tapping the tour («?») button in the fullscreen player opens the scenario picker again: the middle area's transparent tap surface no longer covers the header chrome
- Admin: form and search fields no longer get lost under the keyboard — focusing a field lifts it above the keyboard, a drag over the content dismisses the keyboard, and the content smoothly returns to place
- The fullscreen progress bar's ends now line up with the elapsed and duration labels
- Coverless playlist pages are painted with the static brand orange (`BRAND_COLOR`) instead of the themed Material You primary, so the backdrop always matches the branded placeholder cover
- The fullscreen cover's subtitle no longer clips at the bottom: the shared text block is content-sized, so the title and subtitle lines grow to their natural height instead of being cut at the row's edge

## [0.38.0] - 2026-12-05

### Changed

- Collapsing the fullscreen player now hides the cover first, then the header, before the rest of the content fades

### Fixed

- The player no longer jumps to the next sermon when playback resumes after the current sermon finished downloading in the background
- Expanding the mini player now reveals the fullscreen content with the drag instead of after the sheet finishes growing, and the player background and square cover paint the artwork BlurHash from the first frame instead of grey
- The fullscreen player background now paints the cover BlurHash for records whose flat artwork hash is not backfilled

## [0.37.0] - 2026-12-05

### Added

- The fullscreen cover and BlurHash previews now show themed scrollbars once the zoomed image overflows the screen (a right bar for height and a bottom bar above the navigation inset), so the user can see their position; both bars hide at 1×
- The admin cover editor opens instantly: the covers catalog hands the full cover over and a bounded per-id snapshot serves repeat opens and deep links, so the image, file name, dimensions, label, colours and BlurHash paint before the network; a successful fetch refreshes the snapshot for next time
- Cover BlurHash placeholders now decode at the original image aspect from the server's `imageWidth`/`imageHeight` (EXIF-aware, with explicit/measured fallbacks), so the blurred preview crops exactly like the real cover instead of following the container shape; the admin cover editor also shows the original dimensions read-only under the file name
- Covers show their server BlurHash while the image loads instead of a grey skeleton: sliders, playlist lists and detail rows/hero, sermon rows in every list (search, preacher, history, offline, player sheet, mini/fullscreen player) and admin cover surfaces decode the hash once per shape and swap to the real image without a shift; the placeholder now stays until the real image actually paints (eager and lazy covers alike), and the BlurHash decodes in the first render so no grey skeleton frame flashes ahead of it; items without a hash keep the theme skeleton
- Adds an admin covers catalog keyed by cover UUID with an upload flow and a cover editor: server-computed colors, editable HEX/palette/eyedropper colours, BlurHash component settings with a local preview and recalculation, and image replacement that keeps the cover id; the old media catalog is split into covers and a tools screen (file search plus orphan cleanup)
- Admin covers gain a human-readable label with search across label and file name: the catalog paginates with infinite scroll, a debounced search and sorting by upload date, name or UUID with an asc/desc direction toggle, tiles show the label with a file-name fallback, the editor can set or clear the label, and sermon/playlist cover pickers can attach an existing cover straight from search
- Playlist screen: pulling the list down from the top reveals a glass search pill under the top-bar islands that filters the tracks by title or artist as you type, keeps the filter while the list scrolls, and clears back to the full list with one tap
- Wide layout (tablet/desktop): the mini-player's «Sermon text» button is no longer inert — tapping it opens the «Coming soon» dialog (the same one the locked Read tab shows), while the button stays dimmed until the reading section ships
- Sermon and playlist forms now attach covers automatically: picking an image from the media library or uploading one creates the cover on the server (idempotent by file name), and its id is saved with the entity — manual URL entry stays artwork-only, and the cover can be detached without clearing the artwork
- The sermon and playlist forms now show the attached cover's server BlurHash in the preview (chosen from the library, found in search or uploaded), while a manual artwork URL keeps the skeleton
- The fullscreen cover eyedropper's glass island now holds confirm and cancel buttons side by side: the checkmark commits the sampled colour and stays disabled until one exists, while the cross closes the overlay and leaves the row colour unchanged
- The bottom-colour eyedropper now shows only the cover's bottom strip, and both sampling modes gain a bottom-centre zoom island (1×–4×) whose scale is honoured by the pixel mapping
- The zoomed cover eyedropper can now be scrolled: draggable custom scrollbars on the right and bottom edges move the enlarged image (the sampling pan stays reserved for colour picking), the thumb length and position mirror the visible viewport, and the pixel mapping accounts for the pan offset so the sampled colour stays under the finger; at zoom the image now grows past its 1× frame to cover the whole screen, and the wider full-span bars sit between the glass islands — full width just above the zoom island — while every covered screen point maps back to the bitmap
- The cover editor regenerates each value on its own: separate circular-arrow buttons on both colour rows and beside the «Блюрхеш» heading recompute only that field, each with its own spinner, while the result stays pending until «Сохранить»

### Changed

- The Listen page skeleton now mirrors the real section layout: its first block is the wide, tall hero slider and the second a large square one, instead of uniform placeholder rows, and every block carries a soft brand tint instead of grey
- While the fresh cover response is in flight, the cover editor shows handed-over or cached data read-only — label, HEX fields, colour actions and BlurHash controls stay visible but disabled, and «Сохранить» stays locked — then swaps to the fetched data and unlocks; a failed refresh keeps the stale content visible but not savable
- The cover editor's HEX fields now keep the fixed width of their six digits with a static «#» prefix outside the input (only the six hex characters are editable, so tapping no longer stretches the field); the eyedropper and regenerate buttons sit tighter, and the regenerate buttons are flush with the right edge of the «Название» field, including the one beside the «Блюрхеш» heading
- The cover editor's change-image action is now an icon-only button overlaid on the preview's top-right corner instead of a labelled row under the image
- The fullscreen cover preview and BlurHash preview close from a round glass island in the top-right, matching the sampling controls instead of a plain dark circle
- Fullscreen cover previews (cover zoom, BlurHash and the eyedropper) now close only via the glass X or `Esc` on web — a tap on the backdrop or the image no longer dismisses them, Android hardware back keeps working; the BlurHash fullscreen preview also gains pinch-zoom, pan and double-tap through the same zoomable base as the cover viewer
- The cover editor's change-image overlay now uses the shared glass island of the sampling controls and the fullscreen X, with a theme-aware icon/spinner instead of a plain dark translucent circle; its glyph grows inside the unchanged touch target
- The eyedropper's bottom zoom island now dodges the finger like the confirm/cancel island: it slides horizontally toward the screen side with more free space and returns to bottom-centre when the finger leaves
- The cover editor's «Линейная интерполяция» toggle now uses the same theme-aware switch recipe as the Offline header caching toggle instead of an orange track with a platform-default thumb
- The admin covers catalog opens from its cached first page instantly and without a spinner, then revalidates in the background: the cache is keyed by the current search and sort (up to 50 combinations), a failed revalidation keeps the cached grid and the first open on the default search shows it too
- Playlists open instantly and return from the «Слушать» tab without refetching: the caller hands the already-loaded cover, colour and sermon list to the detail screen so content paints on the first frame, per-playlist snapshots are cached for later opens and revalidated quietly in the background, and returning from another tab no longer re-reads storage, re-resolves the playlist or re-scans the audio cache
- Focusing the playlist search field with text already in it now selects the whole query (the same mechanism as the search page field), and the first caret move releases the selection so later taps place the caret normally
- Searching inside a playlist keeps the tab-bar island and the mini-player under the keyboard while the pill is focused, on native and web, matching the search page instead of letting the islands rise over the filtered list
- The playlist cover is now a natively blurred artwork (`blurRadius`) with no `BlurView`, tint or darkening scrim: the page background and the hero gradient both use the artwork's bottom colour, so the colour continues upward over the blurred cover and the list below blends without a scrim
- The playlist background palette now comes from the artwork's bottom edge (the last 10 px) instead of the whole cover, so the page behind the hero shows the colour the artwork actually ends with instead of an averaged dominant
- Playlist screen gets an artwork-led hero: the blurred cover fades into the artwork's dominant color, the title sits on that seam, and a controls row adds an icon-only play pill, an offline button with live add/stop/cached states and a button that scrolls straight to the track list; the description expands from two lines with «ЕЩЁ», and the header/list rule became an inset divider aligned with the sliders' rest line
- The playlist screen's top bar is now two floating glass islands over the artwork: back on the left, and help, edit (local playlists), share and the dots menu in one capsule on the right; the share button opens the QR share modal directly (the system share sheet stays one tap away inside it via «Отправить ссылку»), and the dots menu no longer carries a share item
- The playlist screen's islands now match the collapsed bar line: 48 dp tall like the one-line tab-bar island and the folded mini-player pill, while the back chevron (36 dp, nudged a touch left of the circle centre) and the help/edit/share/menu glyphs (34 dp) grow inside unchanged buttons; the hero offline/scroll glyphs now match that same 34 dp size inside the unchanged 60 dp circles, and the play pill between them is narrower
- Playlists with hundreds of sermons open faster: the track list mounts a smaller window (8 initial rows, 8 per batch, a 7-viewport window — the offline list's tuning) and each row reuses its context-menu array instead of allocating a fresh one on every parent render
- Track and playlist rows are flat — the card fill and corner radius are gone — with separators that start at the text column and run flush right, and a full-width rule above each list's first row on the offline and listening-history screens
- Scrolling the recent searches, a preacher's sermons or the Read tab now collapses the floating bar and mini-player just like Listen
- The search screen, track rows and playlist cards share one 24 dp edge gutter: the field, the scope and results pills, the covers and the row menus now line up with the page title instead of each holding its own inset
- The search field and its cancel circle now stand as tall as the expanded tab-bar island, and the field's text is larger and semibold, so the field reads as a sibling of the island instead of a smaller control
- Opening the search tab no longer raises the keyboard by itself: the page field takes focus only when tapped, while the round ✕ shows whenever the field is focused or holds text
- Search page follows a field-first layout: the Listen/Read switch sits under the field, the keyboard's search key morphs it into the results group tabs (the field then shows the query with its scope, e.g. «вера в Слушать»), and matching suggestions appear in a list under the field while typing — tapping one only fills the query; opening the page no longer grabs focus or raises the keyboard on its own (it opens on a tap), the suggestion list folds away smoothly when the field blurs instead of making the results jump, and while the search page is open, the tab island and mini-player stay under the keyboard instead of rising above it
- Tablet (wide) search page: the Listen/Read switch now sits as a pill beside the field instead of under it, the «Поиск» title is gone, and the result covers and separators line up with the field's magnifier
- Playlist track rows get a lighter redesign: tighter cover corners, a larger regular single-line title, a dimmer subtitle and a bigger row-menu button that tints when the menu opens without dimming the row; the favorite toggle moved from the row into the first slot of its menu, and each row now uses its own sermon artwork with the playlist cover as fallback
- The playlist screen's glass now uses the app-wide recipe: the two top-bar islands, both hero circles and the search field share the tab bar/mini-player `GlassSurface`; the back island is a 48 dp circle, the islands derive the 24 dp content gutter from the native header's own inset, and the hero controls grow to 60 dp with the menu's cloud/stop/check icons
- Playlist hero: the solid artwork colour now starts below the play row and the gradient ramps through the title and seam into the lower blurred cover; the title sits directly on the gradient, the description uses the next type size and a 24 dp gap, and the cover takes 65% of the visible area (up to a 600 dp ceiling) and pushes the title, controls and track list down with it; a hidden top reserve lets the pull slide the header without opening a gap above the artwork, and the search pill stays hidden while you drag, then grows from zero height once the pull completes instead of unrolling a strip under the finger — while the field is open the cover stays in that pulled-down pose and only returns to rest when the pill closes; the track dividers stop at the 24 dp gutter and the closed row-menu dots use the palette text colour

### Fixed

- Rotating the phone no longer blanks the playlist or makes its artwork flash white/grey: the hero is sized from the trusted native rotation frame instead of the lagging window dimensions (so it cannot grow past the landscape viewport and hide the title and track list), and the already-painted cover is resized in place with downscaling off and a stable source, so expo-image keeps its decoded bitmap instead of reloading it
- The playlist play button now resizes on the first frame of an orientation change instead of catching up a moment later: its width comes from the same trusted native rotation frame as the hero cover, so turning the phone no longer leaves the pill briefly mis-sized
- The playlist page now re-lays out in one step when the phone rotates instead of leaving white side gutters and a content jump: the side inset strip is painted the page colour, and the visible track row stays anchored while the rest rearranges around it
- Every screen now re-lays out on rotation in a single step: the side padding flips together with the new frame instead of a commit behind it, so content never appears briefly narrow or oversized before settling
- Rotating the phone no longer races the first drawn frame: an early native rotation event, emitted the moment the configuration changes, flips the trusted frame immediately, so the side padding commits from the target orientation's cached insets within ~40–80 ms — before the first post-rotation frame is drawn and before the rotation reveal — instead of waiting for the insets dispatch (+43–153 ms), in both directions; an orientation visited for the very first time still settles once
- The playlist hero now meets the artwork with one smooth fade instead of visible steps: a single 120 dp gradient band lives inside the cover frame, bottom-anchored at the cover seam — transparent over the blurred artwork at its top edge and the solid page colour at its lower edge, where the page fill of the same colour continues, so the cover's primary hue no longer shows as a band between the page and the artwork; the stacked 200 ms gradient crossfade that double-composited its alpha and left the previous colour tinting the fade is gone (an in-place palette change now switches the hero colour instantly)
- Pinching the fullscreen cover or BlurHash preview now continues from the current scale and pan instead of restarting from the initial framing: every new pinch saves the current shared values as its base, and double-tap still toggles against the current scale
- The covers catalog keeps the chosen sort direction when the sort key changes: per-key server defaults apply until the first toggle, and afterwards the explicit direction follows the user everywhere instead of snapping back (for example, picking «По имени» no longer flips the arrow back up)
- Focusing any cover editor field (the label, a HEX field or a BlurHash component) now scrolls it above the keyboard instead of leaving it covered: the form also gets the shared keyboard-avoidance scroll body with the bottom safe-area inset
- The cover editor's loading placeholder now mirrors the real page instead of showing generic cards: a full-width cover preview, the file caption and dimensions, the «Название» island, the «Цвета» island with two swatch/HEX/eyedropper/regenerate rows, and the «Блюрхеш» island with its component row, regenerate button and preview rectangle
- The player sheet's sermon rows no longer paint another sermon's BlurHash under the playlist cover: the sermon cover fallback applies only when the row actually shows the sermon's artwork, so a playlist with a manual URL and no server cover is never paired with a sermon's placeholder or original dimensions
- The BlurHash placeholder no longer disappears the moment the cover queue grants a slot and reappears as a grey skeleton while the network load starts: it stays mounted until the real image paints, so lazy covers keep the blurred preview through the whole load instead of swapping BlurHash → skeleton → image
- Cached covers no longer stay grey when their `onLoad` (a cache-hit resource-ready signal) beats the deferred decode frame: the BlurHash mounts whenever a hash exists and is dropped only by `onDisplay` (the actual paint), so reopening a remembered cover shows its blurred preview instead of a grey rectangle while the bitmap is drawn
- The cover eyedropper's glass islands no longer run away while the finger is on the backdrop: both the confirm/cancel island and the zoom island dodge on every move only while the touch maps onto the drawn image, and return home when the finger leaves the image or the drag ends
- The cover eyedropper reads colours only from the drawn image: a letterbox or off-band touch hides the floating colour square, reads no backdrop colour and cannot commit a stale sample on release
- The zoom scrollbars stay legible over any artwork: the track flips with the theme's image backdrop (dark on white, light on black) and the thumb uses the shared glass surface, so the two layers never melt into each other
- The cover editor's zoom settling no longer crashes the UI thread (`Tried to synchronously call a Remote Function`): the pan re-clamp now runs through the worklet `clampPanToViewport` instead of a plain JS helper
- User passwords are no longer trimmed: creation and the password-change dialog send the value exactly as typed and validate its raw length, so surrounding spaces are part of the credential
- The glass island icons in the cover eyedropper and fullscreen viewers now follow the theme — black in the light theme, white in the dark — instead of disappearing into their own glass
- Preparing the colour for one row no longer spins both pipettes: the busy state is keyed to the row that is actually preparing
- The fullscreen eyedropper no longer crashes on touch: the floating colour square's default finger gap is a literal inside the worklet, so the UI thread no longer throws `Property 'SQUARE_GAP' doesn't exist`
- The admin covers catalog no longer sits on its spinner forever: the debounced search echo on mount no longer invalidates the in-flight first page when the request takes longer than 400 ms, so covers appear as soon as the server answers
- Android https App Links now belong to the production build alone: the verified-domain filter is declared only by the prod flavor, so an installed dev build no longer competes for app.slovo-propovedi.ru links
- The fullscreen cover eyedropper now responds to touch: its gesture surface and the palette's hue/brightness controls are wrapped in a gesture root inside their native modals, so the floating colour square appears while dragging and panning reaches the wheel again — previously a modal opened its own view hierarchy and silently dropped every gesture
- A small brand logo at the bottom of a playlist cover no longer paints the whole hero brand-orange: the hero colour is the cover's server-computed bottom colour, so a small mark only tints the strip it actually occupies, and a cover without a computed colour falls back to the branded orange
- The playlist hero gradient no longer stays black after its colour changes: the crossfade reset and the fade are now one animation, so the incoming colour can never settle invisible until the screen is reopened
- With the playlist search open, the last filtered track can now scroll fully above the mini-player and tab bar instead of staying hidden under the bottom chrome: the frozen pull pose reserves matching scroll room at the list end
- A voice transcript in the playlist search now fills the query, drops the field's focus and hides the keyboard so the filtered results are readable right away
- Scrolling down inside the playlist search now hides the keyboard and drops the field's focus instead of leaving it typing-ready behind the filtered list; with a query set the pinned pill stays and the scroll simply continues
- Scrolling the opened in-playlist search away now hides the search pill instantly instead of shrinking the field over 220 ms before it disappears (the cover and rows still settle back smoothly)
- An empty playlist no longer offers in-playlist search: the pull-down gesture is inert and the search pill stays hidden while there is nothing to search, and an already open pill collapses at once when the last track is removed
- The playlist back island's chevron now sits a touch left of the circle's optical centre instead of a hair right of it: a 0.8 dp wrapper nudge offsets the glyph's ink at 36 dp
- Opening a playlist no longer shifts the hero a moment after the first frame: the cover height is frozen to the frame the screen opened with (a rotation still recomputes), and the native inset event no longer overwrites the safe-area bottom in the per-orientation cache with a zero
- The playlist screen's back island no longer jumps left on open: its gutter is a static per-platform value known before the first frame instead of a measurement that landed after the first paint, so the back button appears in its final place
- The playlist background no longer resets to black once its artwork palette is resolved: opening another playlist over the current one keeps the previous color while the new cover's palette loads, and a color change now blends old-to-new instead of fading through the dark pre-palette base (the dark frame remains only for the very first palette on a fresh screen)
- Playlist rows and their empty state now take every color from the artwork palette: the playing/cache badge, the now-playing title, the closed row-menu dots and the listening progress bar follow the palette instead of the theme, and only near-white/pastel covers switch to dark text — pink, orange, teal and brown covers keep white text and a white play pill; an open row menu still tints its dots with the brand primary
- The playlist hero gradient now crosses the bottom of the controls row by one inset, so the solid artwork color grows out of the ramp instead of meeting it at a visible seam
- The playlist screen no longer shows the dark pre-palette frame for a cover it has already colored: the extracted dominant color is cached per artwork (up to 50 covers), so returning to a playlist — or opening any playlist with that cover — paints its final color on the first frame, while a cover seen for the first time still fades in and a failed extraction is retried on the next visit
- The in-playlist search pill stays hidden while you pull and never moves the page: the drag only yields the cover and the list, and crossing the completion threshold grows the glass field from zero height over 220 ms below the top-bar islands, sitting above the cover without shifting it by a pixel; releasing below the threshold leaves it hidden. Only the active pull gesture reveals it — the momentum and rubber-band overscroll left after a release never opens the field — and a small deadband ignores the micro-overscroll Android reports while the edge effect settles
- Pulling the playlist down to reveal search now slides the sermon rows together with the hero instead of leaving the list in place, so the hero never slides under the rows while the field is open
- The playlist hero gradient now blends the artwork into the artwork's dominant colour instead of reading black: the resolved gradient sits directly on the blurred artwork, and the dark pre-palette gradient is only a veil that fades out once the palette arrives
- The playlist screen no longer flashes white before the artwork palette resolves: the pre-palette frame is a dark neutral with light text, the artwork colour (or the brand orange for playlists without artwork) crossfades in over 200 ms, and the play pill flips its contrast against the brand background
- Search on web: Escape neither jumps back to the Listen tab nor clears the typed query — it only leaves the input, keeping the search route open
- Mobile web now behaves like native while the search field is focused: the keyboard overlays the tab island and mini-player instead of the page shrinking and carrying them above the input (`interactive-widget=overlays-content` viewport, which keeps both viewports unsized while the keyboard is up, plus the same lift suppression `/search` already uses on native); when the field blurs the web lift keeps compensating the Safari toolbar band as before, and Firefox Android (which may not support the keyword) can still shrink the page
- The mini-player subtitle scrolls in the pose that actually needs it: after the bar collapses the marquee measures the collapsed pill instead of the previous expanded box (and the reverse on expand), so text that overflows the one-line slot scrolls while the wider expanded pill keeps it static — switching tabs no longer re-applies the stale measurement, collapsed text is restated by at least a full physical pixel so the layout actually re-flows, and a subtitle that overflows while the title fits now runs its own scroll cycle with its right-edge fade instead of freezing, even when it misses the collapsed width by only a hair (the collapsed field is measured from the layout event, never from the previous box)
- Search history keeps working when local storage fills up: cached searches now share a byte budget, so a few large queries can no longer consume the whole database and block unrelated writes
- Large system fonts no longer clip the search page's morphing rows: the title, scope and group labels (and the submitted query in the field) cap their font scale like the tab bar, so the fixed morph heights keep the text inside instead of cutting it off
- The search page no longer crashes on Android when it opens: the page field, its cancel circle and the scope track draw their glass without a native backdrop blur inside the page's own blur target (a BlurView inside its own BlurTargetView captured itself, recursing the Android render thread into a native stack overflow); the field's right edge now matches the scope pill instead of reserving space for an invisible cancel button, and that circle now appears whenever the field is focused or holds text (so it stays reachable in the submitted pose, where the field is blurred but filled) and morphs in and out with the field instead of snapping; the search field also no longer steals focus when the page opens
- Covers no longer flash gray or replay the crossfade when the phone rotates: a cover that already loaded is remembered across the slider's cell remounts and renders at once from the cache, and a drawable re-requested from the cache skips the fade
- Sub-screens (playlist, playlist list, editor, preacher, settings, history, offline, about, share, admin lists/details/forms) keep their content clear of the side camera cutout and the system navigation bar in landscape: a lateral-only inset wrapper pads the sides, while the top stays under the native stack header with no double padding; the admin media grid measures from the content width so its last column no longer overflows; the fullscreen player keeps its artwork full-bleed but its close/help/stop-all buttons, controls row and description now stay clear of the bars
- Expanding the player keeps the growing sheet fully opaque from the first frame of the drag, and collapsing keeps it opaque until the animation ends, so the mini-player is revealed only after the sheet hides — the gesture no longer starts with a see-through rectangle and the sheet no longer fades out under the pill

## [0.36.0] - 2026-11-30

### Added

- Wide layout on tablet-class screens (at least 768 pt on the long side and 600 pt on the short side), so a phone in landscape keeps the usual look: text-only tabs and an icon-only search slot share one compact floating island at the top that hugs its content instead of spanning the column, and the mini-player becomes a taller bottom pill (64 pt, up to 650 pt wide) with the full control set — repeat, previous/play/next, favorites, sermon menu and the current playlist (a «Sermon text» button is reserved and inactive for now); the bottom island keeps the same safe-area gap as the tab-bar row (20 pt on iPad, 21 pt on iOS web) instead of hugging the screen edge, and screen content starts right under the floating top island without an extra bottom-inset-sized gap
- One traveling tab highlight: the capsule starts gliding on the tab press and moves faster, tinting each icon and label it crosses together and swelling 4% per slot, and it lands with a single soft haptic plus a 10% arrival bounce; per-slot capsules are gone, and the collapsed circle keeps its own highlight
- The compact↔wide layout switch is animated: the tab bar slides up to the top and the mini-player slides down over 400 ms, and the same motion plays in reverse when the window returns to the compact layout
- Wide web: the pull-to-refresh spinner fades in during the pull, sits centred under the top island and switches from gray to the accent colour at the trigger threshold
- Search page: the field moved to the top, under the Listen/Read toggle and above the results, and takes focus when the page opens; the bar stays expanded while searching and collapses again as you scroll, folding the row back to the tab circle and the search circle
- Search page: switching between the home page and the results is one smooth morph — the «Поиск» title and the Listen/Read switch fold away by height and opacity, the field slides up into their place, and the category pills unfold beneath it
- Compact tab bar: the search button tears off the island into its own circle as the row collapses and glues back when it expands — one element travelling between the slot and the circle, with its own glass fading in as it separates, instead of a circle popping in from nowhere

### Changed

- Wide layout: page titles that duplicate the tab labels are not rendered at all, and their actions float in a fixed top-right overlay at the island's vertical middle; the mini-player keeps its full toolbar at every width

### Fixed

- Rotation paints the correct top and side insets from the first post-rotation commit and keeps them there: the native WindowInsets dispatch feeds the per-orientation inset cache as a trusted early source, so the content is repositioned by that commit instead of waiting for the late safe-area delivery, and the cached values take over in the same commit — the content never settles under the camera cutout (a short transient on slow devices is documented) and rotating back no longer over-pads
- The search circle in the collapsed bottom bar responds to taps again (Android): its hit-test host had no height and the touch fell through to the page behind it
- The mini-player pill keeps its position through a rotation: it is centred natively by its host column instead of by a JS-computed screen offset that lagged behind the island
- Wide layout: the mini-player pill takes the compact or wide pose on the first frame after a resize or flip instead of lagging a render behind the tab bar
- Wide layout: the floating top island no longer sits on an opaque full-width band — list content scrolls under the glass instead of being cut at its edge, and the band no longer swallows taps
- Wide layout: playlist screens and the playlist editor start their content below the floating top island instead of under it
- Pauses the sermon while you record a voice message in another app; playback resumes when the recording ends (Android)
- Web (iOS): the page fills the full physical screen height, removing the background band left below the app
- Web (iOS): the floating bottom chrome keeps a guaranteed 21 px gap above the screen bottom that vertically centers the home indicator, even when the safe-area probe reports zero — in the browser and the installed PWA alike
- Web (iOS): the bottom chrome rides above the auto-hiding Safari toolbar and the keyboard via live visual-viewport tracking
- Android split-screen/multi-window: the app resizes to the pane instead of shrinking into a letterboxed portrait window with black side bars
- The mini-player appears on the first frame after launch instead of waiting for the tab bar measurement and the offline startup chain
- Collapsing the player crossfades the fullscreen sheet into the mini-player pill, so the pill is fully visible when the sheet is gone instead of popping in at the end
- Bottom chrome (tab island, search button, mini-player and its highlight) keeps its portrait width through a rotation instead of re-deriving a landscape one a frame behind the native relayout; the chrome is only re-centred
- Rotation is one reflow: slider cards and the detached search circle keep their size instead of resizing and shifting after the native relayout, and the tab-bar height is derived in the same commit as the bar's bottom padding instead of settling through two Android layout passes
- The content's top and bottom paddings settle in one commit on rotation: the bottom reserve is derived from the live safe-area insets instead of waiting for the tab-bar height atom, so the content no longer shifts vertically while the chrome settles
- Launch shows the Listen screen already inset: the splash is held until the first screen has applied its safe-area padding, instead of revealing content under the status bar and camera cutout that then shifted down
- Safe-area insets are cached per orientation: the top and side paddings come from the stored portrait/landscape values, seeded from the native window snapshot at launch and persisted across restarts, so a rotation (or a reload) applies the correct padding on the first frame instead of drawing content under the camera cutout during the two-wave inset delivery, and the first visit to an orientation still settles once; the floating chrome latches the last non-zero bottom inset (never below 12 px), so it clears the system navigation bar on both 3-button and gesture navigation and still never settles a step late
- The playlist header image no longer keeps a stale portrait-era height after rotation; it follows the live window height

## [0.35.1] - 2026-11-24

### Fixed

- Notification seekbar shows the correct position after background auto-advance (Android)
- Background auto-advance no longer goes silent a few seconds into the next track (Android)
- Stop churning the system speakerphone state on every audio mode re-assert (Android)
- Web: auto-advance plays the next sermon again with repeat off and stops only at the last one
- Tab bar is slimmer with tighter icon-label spacing and a smaller mini-player gap; web builds now keep a bottom clearance equal to the side insets, so the bar no longer sticks to the screen edge in mobile browsers (Safari)

## [0.35.0] - 2026-11-21

### Added

- Translucent bottom chrome glass with shade cutouts under the floating tab-bar islands
- Semibold slider section title
- Raised mini-player gap above the islands row
- Search opens as a separate page from the pill; the query clears when you leave
- Web player auto-advances to the next sermon, honoring the repeat setting (repeat track, queue, off)

### Changed

- Align bottom-bar islands and mini-player edges with the slider card line; the collapsed one-line bar uses a 1.5× wider inset
- In the collapsed one-line bar the tab and search buttons shrink to the mini player height (48) instead of the mini player growing; the open search field always matches the tab bar's height
- Bottom-bar islands morph faster (200 ms)
- Tab-bar islands and chrome pills are offset 1 px from the slider cards' rest line in the expanded state, so their edges never coincide with the cards.

### Fixed

- A natural track end no longer re-arms the interruption auto-resume path (spurious source swaps on auto-advance)
- Sermon playback automatically resumes after a phone call ends (Android)
- Web (iOS Safari): the floating bottom chrome (tab bar, player) no longer sticks to the browser's bottom navbar — in browser mode it now has a gap above the safe-area line; installed-PWA behavior is unchanged.
- Web: the context switcher on the search screen casts a properly blurred shadow instead of a hard-edged shape
- Web on iOS: removed the white gap at the bottom of the screen in Safari and in the installed PWA
- Background auto-advance no longer stops playback a couple of seconds into the next track, including with the screen locked (Android)
- Native playback errors now surface and trigger offline reconnect healing (Android)
- Auto-advance no longer restarts the playlist from the first sermon in some cases
- Restore the bottom clearance for the floating bar in mobile browsers
- Keep the listened/progress indication for sermons evicted from the capped listening history (per-sermon progress store; also restored from backups and legacy installs)
- Anchor bottom-bar islands flush to the safe-area line
- Keep the finished marquee line visible and sync the pair to the longer loop
- Unmount the tucked mini-player pill and gate the un-tuck press window
- Blur page content in the bottom chrome glass on the search screen (Android)
- Expand the launch bar pre-paint and snap the launch morph (Android)
- Keep the last active tab visible and selectable in the bar while search is open (press returns to the tab and closes search); the search pill morphs open and closed reliably
- Search: playlists and preachers opened from search results show the top bar again — back button, title and the playlist menu.
- Share playlist: title and actions line up with the QR code.
- Copy toast now shows above open dialogs.
- Bottom bar morphing works again on Android — islands, search pill and the mini player respond to taps and scrolls.
- Search: the active tab icon is centered in its circle while the search field is open.
- Search: tapping anywhere on the open pill focuses the input.
- OTA reload screen in light theme always shows the branded orange background (#f16031), matching the cold-start splash even with Android dynamic colors

## [0.34.0] - 2026-11-12

### Added

- Build web dist on the Forgejo runner
- Verify unsigned APK digest before signing
- Bind dispatched GitHub build to the released commit
- Keep native runtime versions in sync with app version
- Add large screen titles to the user tabs
- Self-contained youtube url in the sermon import accordion
- Rework sermon import as a top accordion with an instance selector
- Restructure admin home header and action groups
- Live pending status and mask-safe run links
- Render GitHub run link in remote job summary
- Sync push mirrors before dispatch
- Build only after the CI gate passes
- Report superseded runs as warning, not failure
- Run Renovate on GitHub-hosted runners
- Add GitHub push-mirror setup script
- Orchestrate heavy checks on GitHub-hosted runners
- Add GitHub-hosted release build workflow
- Add GitHub-hosted CI workflow
- Support workflow_dispatch inputs in orchestrator
- Add Android signing composite action
- Add Forgejo commit-status helper
- Add GitHub dispatch orchestrator with self-test
- Strong theme wash so the pill reads like the islands
- Theme-color wash for the mini pill frost

### Changed

- Mount NavThemeProvider from shared slice instead of app routes
- Icon library/upload buttons beside the media URL fields
- Icon actions on admin tab pages and media orphans
- Move invidious save into the header as an icon button
- Move list-screen actions into the native header
- Delete the study tab and its exclusive code
- Move media, flags and users list screens out of the tab navigator
- Drop media, flags and users tabs from the admin tab bar
- Route builds through GitHub with Forgejo fallback
- Extract web export composite action
- Extract android build composite action
- Extract checks composite action
- Extract Android SDK setup scripts
- Guard useSearchFocusMorph against redundant focus events
- Lag search island resting/focus geometry behind the morph
- Lag tab/search island resting geometry behind the morph
- Memoize resting styles, drop unused alias
- Glass island owns the pill radius from element height
- One GlassIsland frame for every bottom-chrome island

### Fixed

- Ship web on native tags only after android success
- Harden bump atomicity, guard Expo.plist in CI, pin iOS version substitutions
- Gate web publish and deploy on android signing success
- Make commit binding opt-in so CI dispatch keeps its fallback
- Retarget expo-audio and expo-font patches to 58.0.12
- Bump expo packages and register expo-secure-store plugin
- Set up Java before SDK setup in sign-android
- Set up JDK in sign-android (apksigner needs java)
- Read current metadata when rebuilding lock-screen session (#149)
- Rebuild media session after native auto-advance (#149)
- Re-assert playback position after native auto-advance (#149)
- Disarm cold-start resume reassert on stop and unload (#150)
- Refresh media notification metadata on background auto-advance (#149)
- Restore cold-start resume position and clear stuck buffering on web (#150)
- Fall back locally on GitHub startup_failure
- Provide nav theme to expo-router to kill glass islands light flash on back
- Use a plus icon for the sermons header action
- Reserve bottom safe area on admin stack screens
- Drop web-only deps array in useAnimatedReaction
- Patch draggable-flatlist for RN 0.88 InteractionManager removal
- Open the profile menu below its anchor
- Theme the onPrimary token so primary-button labels stay readable in dark
- Drop double top inset on migrated stack screens and harden sign-out
- Anchor tab bar shade to the bar without a mini player
- Use black label on primary create buttons in dark theme
- Handle clipboard copy rejection in error surfaces
- Make console guard immune to restoreAllMocks
- Ignore late download progress ticks after settle
- Migrate setup-java to v6
- Migrate setup-java to v5
- Wire knip jest entries via static import, drop toast file-ignore
- Add missing key prop in DynamicSectionsSlider children
- Remove leftover OTA reload debug log
- Clean up reset timers in useErrorCopy and ServerUrlForm
- Clear pending toast timer between tests (test-support export)
- Mask-safe clickable run links in summaries
- Drop push_mirrors-sync step from build-remote
- Drop push_mirrors-sync step (needs admin token)
- Derive Codeberg API origin from mirror URL
- Align web zip release poll to 60 attempts
- Skip already-attached assets on re-publish
- Accept debug-signed APK from GitHub build, re-signed on Forgejo
- Use upload-artifact v4 on GitHub-hosted workflows
- Fall back on auth errors and mirror-wait timeout
- Check versionCode against package.json
- Bound dispatcher polling when GitHub is unreachable
- Retry dispatch POST on transport errors
- Disable Aliyun maven mirror on GitHub-hosted runners
- Derive EXPO_PUBLIC build vars from plain org vars
- Precise gate status description and fallback URL
- Classify artifact transfer failures as infra (exit 42)
- Degrade to local fallback when dispatch token is unset
- Pass build vars into local web export fallback
- Pass GitHub vars into hosted release build env
- Extract downloaded workflow artifacts
- Compute SDK cache snapshot after builds
- Measure marquee container via plain onLayout fallback (OEM worklet dispatch dead)
- Harden marquee measurer against iOS touch interception
- Self-heal marquee measurement when onTextLayout never lands (OEM Android)
- Log the chosen OTA reload screen icon and theme flag
- Pin bottom-bar islands to settled geometry across glass theme remount
- Draw the player subtree above the tab-bar chrome
- Flat backdrop shade under the pill on Android
- Lift the player subtree above the tab-bar shade
- Pill layer above the elevated tab-bar shade
- Single-gradient shade to kill the mid-pill seam
- Live blur during morphs and always-on backdrop shade

## [0.33.1] - 2026-11-09

### Added

- Gray backdrop shade in dark theme
- White backdrop shade in dark theme
- Milkier glass fill
- Soften the backdrop shade
- Shape the shade after the reference
- Deepen the backdrop shade
- Make the backdrop shade perceptible
- Classic backdrop-filter glassmorphism
- Subtle full-width gradient shade behind the bar
- Haptic feedback when expanding the collapsed bar island

### Changed

- Degrade blur and shadow to static fallback during bar morph
- Voice-input review follow-ups

### Fixed

- Lock the shade to the pill morph driver
- Order islands row above the shade on web
- Render shade inside tab bar layer above screens
- Shade stacking on native + review cleanups
- Hide stale duplicate copy via UI-thread opacity
- Always start expanded on app launch
- Size OTA reload splash icon like the native splash (152dp)
- Allow microphone in Permissions-Policy for voice search
- Align mini player pill height with bar circles
- Stop muting web mic before first recognition attempt
- Fix stale glass comments and drop unused getGlassTint re-export
- Scheme-aware contour marks on the OTA reload screen
- Treat unsupported speech recognition as unavailable
- Strip /manifest suffix when deriving xprem base in cleanup workflow
- Reset bar shape when playback resets
- Keep bar shape while no sermon is active
- Paint browser chrome with theme background via theme-color
- Tint inactive tabs with theme text color

## [0.33.0] - 2026-11-08

### Added

- Single morphing search component (circle⇄pill)
- Lift bottom islands above keyboard
- Blur backdrop on nested tab and admin screens
- Real dimezis blur on android 12+ glass surfaces
- Larger mini player typography
- Equal-speed marquee with title-gated subtitle
- Edge-weighted glass refraction on web
- Mini player title/subtitle typography
- Glass refraction depth
- Search collapses on scroll when query empty and stays visible on all tab screens
- Wider side insets and lower bottom inset for bottom islands
- Fading text edges and subtitle marquee synced to title
- No autofocus for search field
- Frosted glass styling for bottom islands
- External close circle for search pill
- Search pill mic and clear states
- Animate island and search circle growth between bar states
- Retune bottom bar dimensions to reference frames
- Tapping collapsed active tab expands the bar
- Listen screens drive bottom-bar collapse on scroll
- Align listen top row to the right
- Remove study tab from tab bar
- Whatsnew scenario for floating bottom bar
- Search field island in the bottom bar
- Bottom-bar collapse scroll wiring across list screens
- Mini player morphs into collapsed bottom line
- Floating islands tab bar + search circle button
- Shared bottom-bar collapse state and scroll driver
- Scheme-aware contour splash icons
- Show creation date in admin sermon and playlist rows
- Mirror splash styling in OTA reload screen per theme
- Themed accent reload screen for OTA auto-apply
- Play single candidate directly without dialog

### Changed

- Start bottom bar morph from atom change to remove android delay
- Align pan drag distance with real resting bottom
- Cache narrow list projections to cut first-mount parse freeze
- Rename accent splash asset to dark-splash-icon
- Build seed media URLs from the env-configured API host

### Fixed

- Regenerate API client with orval 8.47
- No stale resting geometry frames during player morph on native
- Web pointer events swallowed above mini player
- Web voice input end-to-end (fake-recognizer verified)
- Voice input result handling (crash on recognized text)
- Render magnifier at target size (android clipping)
- Larger magnifier icon in circle state
- Web UI unresponsive under collapsed mini-player (box-none in animated style)
- Single shadow carrier between search pill and circle
- Geometry heal expectation derives from live morph progress
- Geometry heal only at settled bar state, warn once
- Search pill morphs like the tab island
- Glyph-level text edge fade on android (no overlay rectangle)
- Worklet directives for bottom bar morph helpers (device red screen)
- More air in collapsed mini player
- Mini player right padding and monochrome text
- Moderate web glass blur with readability
- Keep listen top row visible while search is open
- No intermediate flash when mini pill morphs on search expand
- First tap lands after search interaction
- OpenSearch lands in field-visible state in one tap from collapsed bar
- Single-tap search open/close transitions without intermediate states
- Expand bar on active-circle tap while search field is visible
- Drop duplicate mini player size export
- Repair collapsed bottom-bar interaction matrix
- Unify island gaps and mini player paddings
- Remove jest expect leak from app bundle
- Keep search input focus while typing
- Tighter outer gap between islands
- Search pill fits content on mobile web
- Mini pill uses glass fill as final background layer
- Mini player text always visible
- Search mic button always visible
- Mini-to-island vertical gap equals outer gap
- Mini player width matches bottom islands row
- Collapse active tab slot width so icon centers
- Resync scroll driver after external bar expand
- Center collapsed active tab icon
- Balance expanded bar paddings
- Tab island internal paddings match reference
- Ignore zero-height layout reports in tab bar measurement
- Mini player first-frame resting position after tab navigation
- Tab island renders full expanded height
- Drop unused exported speech type
- Hide tab capsule in the collapsed circle and gap expanded labels
- Search closes on back press and tab switch
- Center icon in collapsed tab circle and enlarge bar icons
- Drop unused layout exports
- Remove dead exa/kagi MCP references
- Rename projection caches to drop legacy multi-MB records
- Toast when the favorites heart hits the playlist limit
- Only pass local file URIs to the OTA reload screen
- Align dark-splash-icon naming and formatting
- Resolve OTA reload icon to a local file for release
- Update actions/upload-artifact digest to ff15f03
- Update actions/download-artifact digest to 9bc31d5
- Drop stale check:unused env debt entry
- Merge manifest state on migration persist to stop lost commits
- Keep migration budget constant module-private
- Verify legacy cache entries and lock manifest writes across tabs
- Optimistic seek position and honest re-assert comment
- Degrade to snapshot playlist when resolve fails
- Origin-root manifest key and offline fail-fast in SW
- Resolve full playlist on tap and settle queue skip before seek
- Mount safe-area provider on web for real insets
- Clear buffering on media error and re-assert resume seek
- Apply review fixes to reconcile hook and docs
- Reconcile native playback state on foreground
- Update vscode workspace settings
- Gitattributes eol for opencode tools
- Forgejo taskstoissues, skills sync guard, maintenance docs
- Add spec-kit scaffolding (templates, scripts, speckit commands)

## [0.32.0] - 2026-10-28

### Added

- Show refresh card only on desktop web
- Restore data-refresh step and listen-tab entry in tour
- Blink header back button leaving offline in tour
- Visualize screen transitions in whats-new tour
- Refresh whats-new tour for the release
- Gate whats-new tour on content fingerprint
- Label offline list and origin playlist in chooser
- Highlight origin playlist in playback chooser
- Playback chooser on sermon tap
- Playback chooser dialog and play-all menu action
- Silently apply downloaded OTA bundle when player is idle
- Show the backend's WebP previews in cards and lists
- Add PWA search keywords, categories and page metadata
- Add a header refresh button for desktop
- Store AsyncStorage data in IndexedDB instead of localStorage
- Cache admin screens with stale-while-revalidate
- Show «What's new» once per content version

### Changed

- Derive whats-new version from the app version
- Take repository and infra names from org variables

### Fixed

- Update packages and retarget expo-font patch to 58.0.10
- Restore played chain reconcile across repeat wrap
- Reconcile progress and repair completion after background playback
- End tour when a skipped boundary card has no neighbor
- Drop the Latin suffix from the PWA name
- Load covers in batches of 5, only near the viewport on web
- Revalidate cached sections on mount
- Reject non-http(s) media links in forms and on open
- Regenerate client from the published spec
- Commit only rewritten files in bump-version

## [0.31.1] - 2026-10-26

### Added

- Uniform slider spacing based on title height
- Split APK publishing into a separate job

### Fixed

- Pin artifact actions to v3 — v4 unsupported on Forgejo
- Bump zod and follow-redirects to patched versions
- Stop executing YouTube player JS in the InnerTube import
- Drop unsafe-inline/eval from script-src and add HSTS
- Restrict update downloads to our repository release URLs
- Reset admin session when the API server URL changes
- Stabilize admin header options identity to stop setOptions loop
- Return agents model in opencode config
- Push git refs to Codeberg directly

## [0.31.0] - 2026-10-25

### Added

- Adjust slider typography (regular headers, bold card titles)

### Fixed

- Ota url must be the full manifest path

## [0.30.0] - 2026-10-25

### Added

- Bump-version manages RUNTIME_VERSION automatically
- Suppress APK update prompt when OTA is available
- Add silent self-hosted OTA updates via expo-updates

### Changed

- Source OTA config from environment variables

### Fixed

- Stage untracked files before release-mode detection
- Anchor APK zip matching against web export asset
- Detect native releases by content, not version churn
- Correct OTA URL shape and unbreak publish git-tree check
- Skip app.config.ts evaluation in expo-router knip plugin
- Wait for the Codeberg git mirror before release creation

## [0.29.1] - 2026-10-24

### Added

- Prune old Codeberg release zips
- Mirror releases to Codeberg, add update fallback

### Fixed

- Clamp prune keep-count and check jq status
- Probe the seek-interval hunk in check-patches
- Pass explicit 10s lock-screen seek intervals
- Stop fullscreen artwork flicker on expand

## [0.29.0] - 2026-10-24

### Added

- Generate local playlist ids as uuidv7
- Handle session revocation and login throttling
- Mirror api input bounds in admin forms
- Increase Large card ratio to 50% of the layout basis
- Fixed left peek, rest-line snapping, XL/L width ratios
- Verify update APK signature before install
- Verify update APK integrity, gate CI release signing
- Create playlists from the add-to-playlist modal
- Favorites and player-actions tours
- Heart and add-to-playlist buttons in fullscreen player
- Favorites heart on sermon rows
- Add useFavoriteSermon toggle hook
- Early press haptic with scroll cancellation
- Vibrate on long-press actions via shared pressable primitives
- Halo text shadow for on-artwork card titles
- Native-like slider touch physics and eased snap on web
- Snap sliders to peek positions showing partial neighbour cards
- Scale slider title font by card size and cap lines (#133)
- Resurrect bothOnAndUnder as bottom title+description placement (#133)
- Tri-state patch relevance guard in check-patches
- Migrate playlist playback to native audio queue

### Changed

- Relocate create-playlist button to the add-modal header
- Extract useCreateLocalPlaylist hook into entities/playlist
- Fire press haptics on completed taps instead of press-in
- Drop write-only player transitioning mirror (#133)

### Fixed

- Regenerate client from OpenAPI 0.23.0
- Regenerate client from spec 0.22.2 and update docs
- Move Invidious basic-auth to secure storage
- Cap backup import size and playlist share title
- Device-only keychain access for stored tokens
- Never cache authenticated requests in service worker
- Block SYSTEM_ALERT_WINDOW, manage backup rules via plugin
- Complete delegations via session.wait, bind caller agent spelling
- Sanitize reported axios errors, single-flight refresh, https-only server URL
- Repair agent delegation pipeline
- Keep the save button full-width inside its onboarding wrapper
- Dedupe in-flight loadMyPlaylists per context
- Disable standalone playlist create submit while in flight
- Guard useCreateLocalPlaylist against same-frame double submit
- Forward create-playlist onboarding wrapper on the playlist screen
- Intro card for player-actions tour
- Favorites heart on listen search rows
- Fullscreen action buttons in a row at dots icon size
- Never reset the player when un-favoriting from the heart
- Settle pending press pulse inside onPress handler
- Arm long-press haptic only for real long-press actions
- Merge same-gesture press pulses into one vibration
- Cancel early press haptic on touch movement
- Ignore drag presses on fullscreen tap-to-toggle surface
- Recreate expo-audio patch for 58.0.10
- Update expo sdk packages
- Cancel pending web snap on touch start and harden slider touch listeners
- Lock slider touch gesture to its initial direction on web
- Keep web pull-to-refresh from capturing slider drag touches
- Bold the centered on-card title (#133)
- Merge bottom title and description into one scrim container (#133)
- Put bottom-stacked title on the description scrim plate (#133)
- Regenerate client after spec redeploy (#133)
- Cap tab bar and mini player width on large screens (#133)
- Make slider card titles static one-line ellipsis (#133)
- Reduce slider card radius to 9px (#133)
- Scale slider cards from clamped mobile reference side (#133)
- Shape first skeleton section as high middle on-card (#133)
- Render first skeleton section full width (#133)
- Fix on-card text overlay rendering on web and native (#133)
- Cap slider card sizes on large screens (#133)
- Use fixed 16px radius for slider cards (#133)
- Remove continue-listening play button (#133)
- Resolve expo/tsconfig.base via relative path for steiger/tsconfck
- Patch expo-audio loop getter, build expo-audio from source
- Avoid unsafe AudioPlaylist.loop getter, restore seek buttons, exact sheet scroll
- Migrate codebase to react-native 0.88 types, add expo-asset jest mock
- Refresh patches for sdk 58, genericize check-patches guard
- Migrate audio mode to doNotMixPersistent, drop expo-audio patch
- Regenerate android project for expo sdk 58

## [0.28.1] - 2026-10-17

### Fixed

- Show tab and settings tap path in whatsNew tour
- Per-instance spotlight rects stop help-button flicker
- Dynamic section titles in welcome tour, rename More tab step
- Merge service worker type check into check:types

## [0.28.0] - 2026-10-17

### Added

- Estimated byte progress helper for unknown totals
- Share playlist via QR modal instead of immediate share sheet
- Rework the share tour lead-up with a tab blink and screen-local intro
- Open backup tour from «Ещё» with a screen-local intro card
- Show the typing card while the query types
- Same-screen starts skip the lead-up including the intro
- Merge the settings intro and split the theme step
- Merge the offline tour intro with the entry step
- Restore the offline-remove step in the playlist tour
- Rename the playlists tour and spotlight the section title
- Complete the search tour flow
- Highlight the playlist picker window in the tour
- Search tour groups per screen with global fallback
- Tab navigation as entry transitions in search and share
- GlobalFallback for backup and share tours
- Refine the offline playlist tour
- Add offline playlist tour
- Player tour belongs to the listen screen
- Search tour is global
- Global share tour with tab visualization
- Entry transitions attach to the following card
- Make the backup tour global and drop the More-screen step
- Search tour leads to the listen screen
- Share tour leads to the share screen
- Screen-local tours appear only on their screens
- Backup tour with the full path from any screen
- Add backup tour
- Start local tours at the current screen
- Offline tour waits for the cache and clearer entry steps
- Action visualizations leave the step deck
- Intro steps before action-first tours
- Pause button highlight and tour-driven fullscreen expand
- Offer the player tour from every screen
- Present playlist-add steps above the app modal
- Add-tour checks favorites and highlights save
- Tour walks the playlist row menu
- Add add-to-playlist tour on the playlist screen
- Rename playlist tour and add sermon menu steps
- Spotlight the disabled offline-remove row in the playlist tour
- Skip tour steps for hidden menu items
- Spotlight the help button in intro tours
- Playlist menu tour opens the menu and walks its items
- Dim the background around highlighted tour areas
- Interactive tour via inverted onboarding deps
- Show clickable areas in the player tour
- Search tour opens the search and waits for a query
- Tour opens the menu and shows details
- Tour-performed tap actions with auto-advance
- Add playlist menu scenario
- Add search results scenario
- Fullscreen onboarding button and player scenarios
- Scenario scope for the player picker
- Add share app scenario
- Copy link together with app description
- Group picker scenarios by current screen
- Open scenario picker directly and allow replaying auto tours
- Add player scenario with interactive steps
- Simulate taps when the tour navigates
- Scroll off-screen onboarding targets into view
- Auto-start welcome and whats-new tours
- Support multi-screen tours
- Add tours disabled setting with backup support
- Add onboarding targets across user screens
- Add help button to headerless tab screens
- Merge help button into custom header actions
- Add help button to root and listen stack headers
- Add onboarding feature slice with spotlight tour
- Edge-hold scrubbing and double-tap seek in fullscreen player (#123)
- Offer a playlist to continue after removing the active sermon
- Set playlist sermon artworks from the playlist artwork
- Close player when removing the current sermon from its playlist
- Add clear playlist action with player reset
- Add all playlist sermons to a custom playlist from menu
- Apply add-to-playlist changes on save with draft state
- Preserve custom playlist share links and dedupe imports
- Add remove-from-current-playlist item to player menu
- Add confirmed remove-from-playlist item to sermon menu
- Add divider before create row on my playlists screen
- Cache feature flags for offline-first startup

### Changed

- Extract install status errors into a module
- Move local playlist resolve into entities
- Mirror native signature in youtubeSource web stub
- Keep youtubei.js out of the web bundle via platform split
- Extract TOTAL_SIZE into a constants module
- Drop inert entry-step texts and isolate the share return-entry test
- Smooth the cached sermons list rendering
- Move import settings storage to shared model
- Inline player tour actions and add speed/sound
- Drop unused homeRoute field from scenarios
- Declare component targets via onboardingTargetId prop
- Snapshot player menu membership on menu open
- Extract progress buffered color to COLORS and drop unused colors
- Reuse server playlist list UI for my playlists screen

### Fixed

- Marquee title and scripture reference in sermon rows
- Tighten icon follow-up artwork check
- Reset estimated progress guard across download retries
- Re-apply lock screen metadata once the fallback icon resolves
- Estimated upload progress when total is unknown
- Approximate progress for chunked downloads
- Keep edit form reactive to late sections hydration
- Persist zero position when pausing near track end
- Classify install errors by stable native codes
- Resolve id-only playlists on the edit screen
- Web resumeAfterPause rebinds on source mismatch
- Resume after interruption through the cached-source swap
- Abort stalled downloads instead of only an absolute budget
- Proactively prune legacy search cache keys on startup
- Fallback reload when SW activation stalls
- Bump Expo SDK 57 patch versions, regenerate expo-router patch
- Re-measure targets after tour scrolls
- Remove ocx config
- Scroll to tour targets that cannot measure off-screen
- Open playlists tour with section card before title tap
- Type the query into the visible search input
- Register the type-query action and type the full word
- Release target rects on unmount
- Ensure the lead-up tab tap is visualized (only from foreign screens)
- Backup tour intro card and tab entry transition
- Position the playlist-picker card below the modal
- Return to the tab bar before tab visualizations
- Visualize search taps and present the picker step on top
- Visualize the More tab tap in the backup tour
- Settings tour steps follow the screen order
- Cap tour card width on wide screens
- Present the tap visualization above app overlays
- Skip hidden steps instantly when the surface rendered
- Export tour atoms via the public barrel
- Intro step and forward-only actions in the add tour
- Close the playlist menu for the row-menu step
- Real step count in tours with skipped steps
- Make the fullscreen player menu trigger white
- Make the scenario picker list fully scrollable
- Keep pass-through tour card interactive
- Block the app under area-highlight tour steps
- Correct edge seek wording in the tour
- Group playlist menu items with dividers
- Follow the theme for the help icon color
- Defer lock-screen activation until the app is foreground
- Use full app name in the shared message
- First-step tap hint and inset-consistent auto-scroll
- Let users interact during waitFor steps
- Show screen tours on the More screen picker
- Let users interact during the tap phase
- Re-measure active target as the screen settles
- Inherit step routes and reveal navigation transitions
- Scroll to targets above the viewport and animate scrolls
- Keep tour tooltip visible for off-screen targets
- End tour on the final step button
- Keep tour tooltip above the system navigation bar
- Highlight history header menu in tour
- Preserve layout of wrapped onboarding targets
- Harden tour timing and cover flags in tests
- Keep the player queue in sync with removals from the playing playlist
- Fetch sermon memberships for the continue chooser and rename player menu item
- Preserve sermon playlist memberships through persistence
- Overwrite history entry playlist when flush carries explicit playlist
- Keep removed sermon forgotten and collapse fullscreen on reset
- Forget removed sermon in history and resume state on player reset
- Reset player whenever the current sermon leaves its playlist
- Downgrade resolvePlaylistFromApi failure log to warn
- Refetch feature flags after session restore and skip identical writes
- Use fullscreen buffering color for miniplayer strip
- Indent my playlists edit rows like the favorites row
- Detect local playlists by my playlists membership for menus
- Detect admin session loss before download and at upload
- Clear tokens only when refresh endpoint rejects authentication

## [0.27.0] - 2026-10-11

### Added

- Add a header save button
- Idempotent custom imports, server-matching rows
- Edit a local playlist on a dedicated screen
- Guard against double-tap opening a screen twice
- Enforce the custom-playlist sermon limit
- Publish a local playlist to the admin create form
- Include local playlists in search results
- Delete playlists and reorder via the drag handle
- Add create/edit forms, slider plus-card and edit button
- Refresh layout and custom playlist card visuals
- Add local playlist domain, share and import
- Refetch feature flags after sign-in and sign-out
- Replace override buttons with a single effective-state toggle
- Fetch feature flags for anonymous users too
- Show existing overrides in admin flag detail
- Refetch feature flags on app foreground
- Admin UI for feature flags management
- Gate read/study tabs behind feature flags
- Autofocus username field
- Rename backup section and offer folder pick on export
- Add link icon to server URL settings
- Choose backup file on folder import
- Resolve autosync conflict with existing auto backup
- Settings backup export/import
- Sync search query with URL on web
- Listening progress on full results screen
- Switch playlist context when re-playing same sermon
- Offer favorites in sermon playlist picker; quiet web playback noise
- Name-only matches and playlist picker on sermon play
- Grouped results for sermons, playlists and preachers
- Toast rejected file format in system picker
- Drop overlay, upload toasts, admin shell skeleton
- Drag-and-drop image upload on admin media page
- Distribute dropped files to sermon form media fields

### Changed

- Drop dead state exports in admin flag hooks

### Fixed

- Unify no-artwork slider cards and on-card letter
- Treat stored sermonIds as authoritative on load
- Polish search refetch, edit list and hydration guards
- Keep imported members when toggling a sermon
- Keep content scrollable above the system navigation bar
- Keep modal content a sibling of the backdrop on web
- Avoid refetching sections on slider remount
- Show toast instead of global error modal on feature-flags fetch failure
- Sequence overrides refetch and keep list on error
- Remount credential fields to restore Android autofill
- Enable Android system autofill for credential fields
- Guard unmounted state update in forked useLinking
- Apply safe-area top inset via style on shifting screens
- Correct anchored dropdown position in Safari viewports
- Provide initial safe area metrics to SafeAreaProvider
- Respect safe area in AdminShellSkeleton
- Resolve existing SAF document for backup read
- Create SAF backup document with explicit mime
- Add expo-sharing for iOS backup export
- Avoid duplicate fetch on url seed and progress reset on context switch
- Keep committed downloads on commit failure
- Resolve playlist artwork when sermon artwork is empty
- Refresh artwork and metadata on playlist context switch
- Delete partial files on web via web storage
- Include content-matched playlists in playlists group screen
- Pin @react-native/jest-preset to match react-native 0.86.3
- Harden search caches and review fixes
- Single webkitGetAsEntry call and fb2 mime prediction
- Predict dropped fb2 files by extension via webkitGetAsEntry
- Predict fb2 files as text in drop overlay
- Disallow txt attachments for sermon text file
- Drop overlay performance and toast timing
- Harden sermon form file drop handling

## [0.26.1] - 2026-10-07

### Added

- Show toast instead of error dialog on session-restore network errors

### Fixed

- Allow blob: URLs in CSP connect-src for file uploads
- Prefer original audio track when importing from YouTube/Invidious
- Move admin shield buttons into normal-flow header rows

## [0.26.0] - 2026-10-07

### Added

- Reuse player progress bar, polish import block layout and hints
- Pull-to-refresh on Listen and admin screens
- Stale-while-revalidate for Listen sections
- Auto-resume playback after interruption when it was active
- Add admin shield button to the Listen screen
- Rebrand cache and history menu icons
- Validate invidious api on add, restore url marquee, fix row layout
- Backend-driven invidious instance presets and admin management
- Stage import metadata before audio and harden uploads
- Trust release signing key in app links
- Import sermons from invidious instances
- Sign release builds with configurable release keystore
- Accept m4a in admin audio picker
- Import sermon audio and metadata from YouTube or Invidious

### Fixed

- Align More shield with Listen shield position
- Clamp pull distance and center refresh spinner
- Adjust More screen header paddings
- Eager-load slider covers restored from cache
- Move admin shield with pull-to-refresh content
- Update packages
- Restamp patches for installed package versions
- Reset body margin to keep startup splash centered
- Add scrollEventThrottle to Listen ScrollView
- Replace "Еще" with "Ещё" across UI labels and docs
- Align More header with Listen search row and center shield button
- Keep splash size stable and hide app beneath it
- My-playlists scroll, startup splash and Vibration API haptics
- Hide haptics toggle in settings (no-op on web)
- Keep my-playlists content above the mini-player
- Eliminate 1px overflow, stray scrollbars and overscroll flash
- Refresh admin data silently on screen focus
- Rebrand bulk clear actions icons
- Treat browser fetch-block as known invidious failure
- Address review findings for admin lists and release signing
- Refresh admin playlist/sermon lists on focus after edits
- Type native multipart descriptor and add server-processing state
- Classify m4a orphans as audio in admin media
- Fix file uploads on web and native pickers, images-only library
- Route import errors to dialog only for diagnostics, add invidious basic auth
- Use error dialog for import failures, youtube client fallback, instance hints
- Surface upload errors and add import progress bar
- Document release signing env in .env.example
- Harden sermon audio import after review
- Add patch guard script and test for expo-audio audio-focus patch
- Patch expo-audio android audio focus to keep focus and pause others

## [0.25.1] - 2026-10-02

### Added

- Rework section slider card display
- Show sermon form suggestions on field focus
- Use checkmark save icon and hide edit pencil in edit mode

### Fixed

- Regenerate API client from openAPI 0.18.2

## [0.25.0] - 2026-10-01

### Added

- Admin-style edit mode for my playlists screen
- Local section appearance settings for my playlists
- Store sermon snapshots in local playlists
- My playlists screen with header edit mode
- Smart continue-listening play-all in playlist
- Add to playlist menu item in sermon menus
- Add to playlist modal with multi-select
- Playlist membership actions in local playlists domain
- Edit mode for my playlists reordering
- Submit forms with Enter key
- Dnd reordering for my playlists section
- My playlists section on listen screen
- Local playlists domain with favorites entry
- Mirror releases to SourceCraft

### Changed

- Debounce section settings persistence and sync form state
- Compound skeletons, media skeleton fidelity, picker pagination
- List rows use user-style press feedback without animation
- Unify playlist/section/sermon list rows on shared ListItemBase

### Fixed

- Themed colors for offline caching toggle
- Themed cross-platform colors for offline caching toggle
- Block favorites navigation in my playlists edit mode
- Do not reseed local playlists storage on parse failure
- Preserve stored favorites content across hydration
- Favorites playlist shows its sermons
- Use textShadow shorthand to silence deprecation warning
- Disable playlist play-all button when nothing is playable
- Disable offline menu actions for empty playlist
- Commit playlist membership before persist to close lost-update race
- Avoid nested button in draggable list rows on web
- Normalize enter-submit guard and cover form context edge cases
- Picker pagination trigger, load-more retry, review cleanups
- My playlists drag list duplicates and persist error handling
- Normalize playlist persistence via toPersistedPlaylist
- Guard loadMyPlaylists against storage rejections
- Symmetric save/restore contract and startup-guard reset
- Input autofill hints and web scroll/tab-bar clearance
- Use favorites playlist id without local prefix
- Lock file maintenance

## [0.24.0] - 2026-09-30

### Added

- Required field markers and inline validation
- Users screen header with create action
- Media screen header, grid preview and orphans on top
- Scrolling titles in list rows
- Sort select and skeleton loading states
- Navigate between related admin details and show playlist sections
- Disable save button until form is dirty
- Icons on library and upload picker buttons
- User create/edit form with password change
- Users list and detail
- Media library with upload, delete and orphans cleanup
- Sermon create/edit form with uploads
- Sermon detail with media preview and delete
- Sermons list with search, sort and pagination
- Playlist create/edit form
- Playlist detail with sermon reorder and delete
- Playlists list with search, sort and pagination
- Section create/edit form
- Section detail with playlist reorder and delete
- Sections list with drag reorder
- Admin home screen and entry points
- Admin login screen and /admin tab area
- Secure token storage and auth entity
- Add sound settings sheet with EQ, balance and pitch
- Route unexpected update errors to the global error dialog
- Tappable timecodes in sermon description seek the player
- Classify update errors with dedicated error dialog actions
- Add sermon caching toggle (#77)
- Add playlist header menu to playlist bottom sheet

### Changed

- Remove upload tab, create sermons from lists
- Remove active tab background indicator
- Inline all named type imports and ban the standalone form
- Rename config/config to api-url
- Import final files instead of barrels within layers
- Use relative imports inside shared layer
- Derive PlaylistData from schema in fetched types, drop @x ignore
- Drop dead re-export lines from read barrel
- Restore generated api star exports without dead db re-exports
- Keep star exports for generated api barrels (documented exemption)
- Inline single-use props types per agent rules
- Use named re-exports in barrels instead of star exports
- Finish export cleanup in listening-history and offline-cache
- Delete dead state machinery and wire setOnlineStatus
- Prune unused exports across slices
- Make useDebounce deps-driven and drop its useCallback wrappers
- Delete utilities with no consumers or duplicates
- Adopt useDebounce and isNonNullable instead of inline duplicates
- Delete dead files reported by knip
- Move track-list components into ui segment

### Fixed

- Safe-area on media and users tabs
- Dim placeholders in picker search inputs
- Keyboard-aware form scrolling
- Dim placeholders and primary focus outline on inputs
- Picker order, button label size and group spacing
- Move delete actions into detail screen headers
- Pickers safe-area, close button, back gesture and inline upload buttons
- Detail screens header edit actions and stable shield icon
- Editable URL fields with pencil toggle and muted placeholders
- Floppy save icon, complete headers and group spacing in forms
- Use full form titles in screen headers
- Navigate within admin area from detail screens
- Fix axios comment, tighten itemsRows parsing
- Clear tokens only on 401/403 in restoreSession
- Pin create button, add list bottom inset
- Move underscore hooks out of app/ to stop route warnings
- Settings kebab menu, render loop guard, compact admin entry and login flow
- Show admin panel button only for authenticated admins
- Enforce inline type imports and autofix violations
- Forbid shared alias inside shared, document the rule
- Address review nits (debt entry, docstring, import style)
- Stop evaluating app.config.ts and treat read-tab WIP as entry
- Ignore intentional keeps (generated api, read tab WIP) and stale entries

## [0.23.1] - 2026-09-26

### Changed

- Route cross-entity imports through @x seams
- Move listen navigation into pages and dissolve settings entity
- Move player and track-list domain UI out of shared/ui
- Extract playlist and section domains into entities
- Extract sermon and offline-cache entities from shared

### Fixed

- Ignore expo-dev-client launch URLs in cold-start link recovery
- Add structural predicate for nested playlist sermons validation
- Harden share cancel taxonomy, time-box pending guard, fix triple-scheme path parse
- Recover cold-start deep links lost to expo-router's 150ms race
- Replace built-in Unmatched screen to fix resolveScheme crash
- Prefer share sheet over clipboard when Web Share API exists

## [0.23.0] - 2026-09-26

### Added

- Web share fallback and placeholder guard for playlist sharing
- Add share playlist menu item with web deeplink
- Pin web app id and launch_handler for link capture
- Haptic seek feedback, slider UX and settings improvements
- Collapsible server URL accordion
- Haptic feedback toggle
- Live time preview while dragging seek slider
- Lighter selection haptic for seek slider tick
- Haptic tick while dragging fullscreen seek slider
- Serve android app links verification file on web
- Claim app.slovo-propovedi.ru app links for listen routes
- Resolve playlist by id from api on app link cold start
- Apply native customizations via config plugins
- Auto-start player titles only; sliders keep drag-gated marquee
- Auto-start marquee on overflow, drop drag-arm gate
- Notify session when model failover activates
- Production failover — hard-quota attempt-1 activation via retry+http.response hooks
- Adaptive model failover for profile plugin (quota errors)
- Add pulse animation to all skeleton components
- In-session /profile switcher plugin

### Changed

- Validate playlist id via uuid.validate
- Validate EXPO_PUBLIC env with zod, drop defaults
- Address review minors
- Tighten lint-block guard to own output
- Key prebuild idempotency guards on own output
- Enable Reanimated sync UI-props fast path
- Stabilize marquee against player position re-renders
- Replace react-native-text-ticker with MarqueeText wrapper
- Drive collapsing navbar bg opacity on the UI thread
- Pause glow ring while fullscreen player is expanded or animating
- Pause glow ring animation while scrolling, unfocused, or offscreen
- Virtualize horizontal sliders in shared Slider component

### Fixed

- Actualize generated schemas
- Restore dev-client scheme launch and pin debug keystore across prebuild
- Format gobal mock files
- Per-flavor custom schemes to avoid dev/prod conflict
- Verify dev flavor via multi-package assetlinks
- Ignore micro-movements while dragging seek slider
- Harden playlist deep-link id validation and resolver errors
- Make commit-msg hook sed portable across GNU and BSD
- Resolve ThemeContext casing collision breaking tsc and jest
- Make settings save button follow theme toggles
- Keep box-none overlays pointer-transparent so page and tab bar stay interactive
- Replace deprecated React Native APIs in dev warnings sweep
- Add expo-system-ui package
- Reset details overlay state on collapse and back navigation
- Prevent swipe-to-collapse when details overlay is open
- Resume marquee clock after jitter or cancelled gesture
- Marquee container stretch-invariant; centered fullscreen titles
- Smooth marquee on Android via frame-clock loop
- Restore search toggle position after touch-target change
- Enforce 48x48 minimum touch target for all icon buttons
- Enlarge back and player-collapse tap targets to 48x48
- Clean up stale MarqueeText references after #98
- Make playlist list item title multiline (#98)
- Use section name in player subtitle for single-sermon playlists
- Always open playlist page on tap, even for single-sermon playlists (#96)
- No press dim blink on already active tab
- No haptic feedback on already active tab
- Ignore tap on already playing sermon (#99)
- Hand over playlist-list navbar title at title center like playlist (#108)
- Compute playlist-list title threshold without layout y (#108)
- Change reviewer model in opencode profile configs
- Show playlist-list navbar bg only near title threshold (#108)
- Reset scroll flag on unmount and harden glow pause tests
- Bound failover error-body read to 2KB
- Guard reload failures in failover revert and startup
- Harden profile failover (review fixes)
- Clamp section itemsRows and harden slider flat-list
- Pin markdown-defined subagents via frontmatter, not registry
- Add omc config
- Keep plan/build on switchModel; add /profile-<name> hints
- Migrate config to V2-native schema; move agent permissions to markdown agents
- Ignore kotlin build artifacts
- Use system Virtual_Key haptic on Android
- Add ocx and opencode configs

## [0.22.0] - 2026-09-19

### Added

- Delete superseded partials and re-download stale ones (#109)
- Stream network on seek past partial while downloading (#109)
- Play partial source on offline seek (#109)
- Pause at partial-buffer edge instead of advancing (#109)
- Treat partial downloads as offline-only fallback with full timeline (#109)
- Play partially downloaded tracks offline (#109)
- Auto-resume playback after network restore when stream stalled offline (#109)
- Keep buffered download progress visible while offline (#109)
- Mouse drag scrolling for content slider
- Add tactile feedback to interactive elements
- Context menus close on escape
- Dialogs join the escape stack and backdrops lose focus
- Lifo escape layering via shared escape stack
- Esc closes search regardless of input focus
- Esc clears query before closing search
- Add IconButton and TouchableButton primitives
- Real buttons for Vimium hints and Esc closes modals
- Keyboard controls for fullscreen player (web)
- Add PressableButton and migrate role-button Pressables
- Add reusable useHeaderTitle hook
- Let Listen screen content scroll under nav bar inset
- Transparent Android navigation bar with theme-following glyphs
- Add offline sermons screen with download registry
- Add track list skeleton loading states

### Changed

- Drop unused barrel export and pin web heal ordering (#109)
- Split PlayerService into native and web folders
- Convert service worker promise chains to async/await
- Extract shared escape-key hook and predicate
- Reviewer follow-ups for button primitives
- Drop redundant Text wrapper around control button icon
- Adopt TouchableButton across TouchableOpacity call sites
- Migrate icon-only buttons to IconButton
- Migrate remaining role-buttons to PressableButton and label icon buttons
- Extract seek end-buffer constant and harden unmount test
- Simplify skeleton attachment to single expression
- Inline cache action item literals
- Reuse CACHE_ACTION_ITEMS for playing menu item
- Expose skeletons via composition API
- Gate sheet reveal on scroll convergence
- Make TracksListItem the single base row
- Rebrand cache wording and icons to offline
- Relocate clear-cache action to shared audio-cache
- Extract shared MenuDropdown component

### Fixed

- Hydrate offline registry before startup partial sweep (#109)
- Stop killing in-flight partial downloads on seek and progress flash (#109)
- Swap partial source for cached file on seek (#109)
- Keep full duration stable across partial source swaps (#109)
- Key offline-seek resume on stall flag and playing state (#109)
- Swap partial source for completed file on resume (#109)
- Retain partials across sessions and sweep legacy part files (#109)
- Align stall-flag docs and guard isCached rejection (#109)
- Keep buffering bar alive and auto-recover after network restore (#109)
- Keep download bar monotonic across download restart (#109)
- Allow offline playback of partially buffered sermon (#109)
- Re-assert lock screen metadata after reconnect heal (#109)
- Cap jest workers and linter concurrency for low-resource machines
- Honor internet reachability for online signal and reconnect re-caching (#109)
- Resume auto-caching and heal stream on network restore (#109)
- Keep MarqueeText static row at marquee width to stop word-wrap vanishing
- Resume from cached file when download completed mid-track (#107)
- Cancel stale resume reapply and keep visibility watcher alive (#106)
- Align expo packages with SDK 57 expectations
- Restore position and media session after iOS interruption (#106)
- Harden drag guards and unify marquee web activation
- Make marquee titles draggable with mouse on desktop
- Use vibrator-based light impact on Android
- Mark marquee predicates as worklets
- Document the web:preview port change to 4173
- Strip unused RECORD_AUDIO permission on Android
- Anchor dropdowns in viewport coords and clamp to window
- Gate auto-scroll behind a real drag, geometric eligibility
- Error modal closes on escape instead of copying
- Derive ios.buildNumber in Expo config
- Derive android versionCode in Expo config and assert it in CI
- Guard RNGH pointer release against stale pointer ids
- Un-nest mini player row from inner buttons
- Make modal backdrop a role-less pressable
- Guard RNGH pointer capture against stale pointer ids
- Real button + pan-guard for fullscreen close chevron
- Align fullscreen controls with tab bar bottom padding (#105)

## [0.21.2] - 2026-09-15

### Added

- Source API/landing/web/docs hostnames from env vars

### Fixed

- Restamp patches for installed package versions
- Stop orval overwriting hand-written generated index
- Update api generating script
- Remove unused EAS Cloud build tooling
- Silent playlist caching progress notifications, sound only on completion (#101)
- Lock file maintenance
- Update gradle to v9.7.1

## [0.21.1] - 2026-09-12

### Changed

- Subscribe to download state per row
- Resolve 7 tech debt items and apply review fixes

### Fixed

- Eliminate overlay re-render storm during background download (Issue #100)
- Accept getter-based module exports in notifications guard
- Add update download timeout and centralize reanimated mock
- Use full app name "Слово.Проповеди" in manifest and meta tags
- Close search cache write race and remove dead code
- Restore saved mute volume (0) on app restart
- Re-apply saved volume after track load

## [0.21.0] - 2026-09-09

### Added

- Mark-as-listened/remove-from-history in sermon and playlist menus (#84)
- Global serial queue with cancellation and reactive stop UI (#83)
- Disable add-to-cache actions when offline
- Global info dialog (ConfirmDialog-based) for offline playback guard
- Wire row and fullscreen cache toggles through progress helper
- Unified per-URL download progress protocol for manual caching
- Web MediaSession with metadata, seekbar and ±10s controls

### Changed

- Extract listening-history actions from model/history.ts into lib/
- Confine re-exports to slice-root barrels (#83)
- Show locked-tab notice via global info dialog

### Fixed

- Defer expo-router onUnhandledLinking to silence pre-mount setState warning
- Make immediate history flushes upsert and supersede manual marks
- Eliminate lost-update race between listening-history actions
- Drop deprecated @testing-library/jest-native
- Reactively disable cache clearing while downloads are active (#83)
- Reactive cached-url registry to kill completion flicker and rescan storms (#83)
- Pre-validate batch enqueue and abort-unaware join chokepoint (#83)
- Offline guard for playing uncached tracks (#81)
- Cache track when starting playback on web (#81)
- Theme-aware update modals with accent colors

## [0.20.0] - 2026-09-06

### Added

- Versioned SW precache with user-confirmed static updates

### Changed

- Extract cache summary and scope enumeration guarantee (#78)

### Fixed

- Skip manifest build in web cleanup to avoid bucket enumeration (#78)
- Address review of journal liveness and replay coverage (#78)
- Make web orphan cleanup multi-tab safe via journal liveness (#78)
- Replay inflight progress to late joiners on web (#78)
- Harden sw manifest guard and polish cleanup after review
- Sequence orphan sweep before player restore and harden journal
- Purge orphaned partial downloads after unclean app shutdown (#78)
- Only commit fully downloaded tracks into audio cache (#78)
- Skip cached tracks and recover audio cache bucket on iOS PWA crash (#78)

## [0.19.0] - 2026-09-05

### Added

- Adaptive first-section layout with stacked mode

### Fixed

- Swallow expo-font load timeout rejection
- Wrap long section titles keeping arrow inline

## [0.18.2] - 2026-09-04

### Fixed

- Hide the native-update dialog on web
- Make the cover blur actually blur on Android

## [0.18.1] - 2026-09-04

### Fixed

- Stop continue button from claiming half the row width
- Move continue button after the first section
- Make QR code and URL text open the link on tap
- Add a web app link section
- Drop text from back buttons and unify their icon
- Blur cover artwork behind the header title

## [0.18.0] - 2026-09-04

### Added

- Split share screen into collapsible landing/release links
- Cap the layout to a centered column on desktop
- Offline audio cache, PWA, and build tooling

### Changed

- Pass id-only params instead of full JSON in listen URLs

### Fixed

- Restore back navigation on sub-screens after a page reloadr
- Themed scrollbars, drop the phantom horizontal scrollbar
- Render conditional text via ternaries, not &&
- Drop expo-notifications from the web bundle graph
- Mirror web player state into the shared atoms
- Guard native-only APIs to stop startup crashes

## [0.17.0] - 2026-08-31

### Added

- Redesign continue button as round glowing play/pause (#72)

### Fixed

- Update fsd visualize
- Suppress repeat taps in usePlayNewSermon (#74)
- Update store and README screenshots to current app UI
- Suppress error dialog on background caching network failure (#73)
- Bound queue sheet list frame to screen and guarantee scroll clearance (issue #69)
- Remove obsolete @gorhom/bottom-sheet epsilon patch (issue #48)
- Rework queue sheet gestures and guarantee scroll for short playlists (issue #69)
- Auto-save position every 10s and mark completion on auto-advance (#65)

## [0.16.0] - 2026-08-29

### Added

- Fallback update download to GitHub Releases and mirror releases in CI (closes #68)
- Repeat-aware tap hints and worklets scheduleOnRN migration (#67)
- Scrollable playlist title in playlist list via MarqueeText (#66)
- Add continue listening button to listen screen (#47)
- Open dropdown menus above the button with flip below near screen top (#64)
- Collapsible next-sermon plate in fullscreen player (#57)
- Auto-scroll playlist sheet to current sermon (#48)

### Fixed

- Always-active prev/next with repeat-aware boundary behavior (#67)
- Resume from new position after seek on pause and smooth scrubbing
- Remove first-open dropdown flash and pin menu anchoring with tests (#64)
- Anchor dropdown menus to their trigger buttons (#64)
- Compute next-sermon title reveal height instead of onLayout measurement (#57)
- Avoid maxHeight measurement feedback loop in next-sermon plate (#57)

## [0.15.0] - 2026-08-26

### Added

- Add playback speed control in fullscreen player menu (#62)

## [0.14.3] - 2026-08-25

### Fixed

- Prevent mini-player stretching after app update (#63)
- Restore listening position on track switch via buttons and auto-advance (#46)
- Add .agtents to steiger ignore
- Restore mini-player after long background on Android (#61)
- Prevent track restart after background auto-advance on app open (#60)

## [0.14.2] - 2026-08-24

### Changed

- Eliminate Metro require cycles and ban shared re-exports via higher layers

### Fixed

- Downgrade package for correct running tests
- Fix require cycle in listening-history entity
- Update packages
- Enlarge splash image to ~1/3 screen width (#54)
- Configure splash screen via expo-splash-screen plugin (#54)

## [0.14.1] - 2026-08-24

### Fixed

- Keep media session alive across track switch for background auto-advance (#50)
- Lift tab bar above 3-button navigation using safe-area insets
- Prevent tab bar label wrapping and derive mini-player offset from measured tab bar height
- Retry playlist track downloads on network switch (#49)

## [0.14.0] - 2026-08-24

### Added

- Show update dialog immediately instead of green banner (#55)
- Add 'Share app' screen in 'More' tab (#52)

### Fixed

- Survive native build phase on 4GB runner
- Newline-safe append of kotlin.strategy to gradle.properties
- Prevent release build OOM on 4GB runner
- Module-resolver must not rewrite imports from node_modules

## [0.13.0] - 2026-08-22

### Added

- In-app update flow with permission gate, fix apk cleanup race
- Add russian mapping for native install errors
- Add local apk-installer expo module wrapping PackageInstaller

## [0.12.0] - 2026-08-22

### Added

- Add "Обновить" action button to update push notification

## [0.11.1] - 2026-08-22

### Fixed

- Sanitize lock screen artwork URI to prevent fatal crash
- Add startup crash guard to break restore crash loops
- Cap Metro node heap to prevent release build OOM

## [0.11.0] - 2026-08-22

### Added

- Add global error dialog with reportError imperative API

### Changed

- Make artwork nullable across domain and UI

### Fixed

- Rename dev build to «Dev Слово.Проповеди»
- Null-safe getEntrySermon across history consumers
- Harden auto-advance for Issue #45 — artwork, ordering, crash guards

## [0.10.0] - 2026-08-22

### Added

- Add in-app APK self-update dialog (closes #44)

## [0.9.0] - 2026-08-20

### Added

- Play from history in original playlist with full queue
- Add listening history screen with progress and clear-all
- Show listening progress in sermon lists
- Resume playback from listening history and track progress
- Add listening history entity with local progress persistence

### Changed

- Migrate themed to theme and tighten barrel exports
- Add @x/player cross-import entry point
- Replace hand-rolled validation with Zod schema
- Read player state imperatively in usePlaySermon to stop position-tick re-renders
- Native equalizer animation, atom write guards, stable renderItem
- Split live progress snapshot from catalog writes
- Move slice components into ui folders, one component per file

### Fixed

- Allow backward position saving in progress tracking
- Restore background audio playback and media notification after long inactivity
- Strip playlists on merge and skip writes while paused

## [0.8.1] - 2026-08-18

### Fixed

- Narrow per-track progress subscription to fix crash and re-render storms
- Reset status listeners before replacing audio to prevent stale events
- Adopt in-flight background caching on sermon switch to keep progress visible
- Emit throttled download progress with atomic .part files and single-flight
- Show play/pause during download, move progress to bar and mini-player line

## [0.8.0] - 2026-08-18

### Added

- Resolve playlist list from section id for instant opening
- Cache covers via expo-image with lazy viewport loading

## [0.7.0] - 2026-08-17

### Added

- Fallback app icon artwork for missing covers
- Search suggestions with distinct values
- Support chapter/verse ranges and lists from API 0.15.1

### Fixed

- Render text duplicate only when it doesn't fit
- Uptade generated schemas

## [0.6.0] - 2026-08-14

### Added

- Sermon search on Listen tab with online-first cache
- Generic AsyncStorage cache with zod validation

### Fixed

- Remove msw
- Update schemas and add faker stubs
- Update schemas

## [0.5.0] - 2026-08-13

### Added

- Display sermon bible reference and author across the app

### Changed

- Use generated authControllerRefresh instead of raw axios.post
- Reduce gradle heap to -Xmx2048m to avoid swap thrash

### Fixed

- Update schemas with added search on sermons
- Cap jest workers to prevent OOM (SIGKILL) in CI
- Update openapi cpec version in generated files

## [0.4.1] - 2026-08-12

### Added

- Separate dev/prod via productFlavors

### Changed

- Enable progressive audio streaming

### Fixed

- Remove OTA updates script and references
- Update openapi spec version

## [0.4.0] - 2026-08-11

### Added

- Add notification action button, fix re-entry banner, resize banner

### Changed

- Split changelog generation into pure core and I/O orchestrator

### Fixed

- Insert changelog link references in version-descending order

## [0.3.1] - 2026-08-11

### Changed

- Update validation schemas and decompose mappers into separate files

### Fixed

- Remove unnecessary types from sections data
- Update packages
- Restore seeking and OS notification progress bar

## [0.3.0] - 2026-08-10

### Added

- Add app version check with update notification and green banner
- Add store screenshots for F-Droid listing
- Automate changelog generation from conventional commits
- Add fastlane metadata for F-Droid store listing

### Changed

- Remove expo-updates dependency and manifest metadata

### Fixed

- Remove eas from yarn.lock
- Remove residual expo-updates references from docs and config
- Resolve Gradle metaspace OOM and optimize release build
- Update signing check in commit-msg
- Eliminate Metaspace OOM on runner

## [0.2.1] - 2026-08-07

### Fixed

- Remove mock sermons from listen page

## [0.2.0] - 2026-08-07

### Fixed

- Add section mappers for updated API schemas
- Replace local openapi docs with remote link in orval

## [0.1.6] - 2026-08-07

### Fixed

- Verify tag creation in bump-version.mjs instead of trusting exec status
- Don't let yes's SIGPIPE fail the Android license acceptance step

## [0.1.5] - 2026-08-07

### Fixed

- Match CI commit-status context by prefix, not exact equality

## [0.1.4] - 2026-08-07

### Fixed

- Restore CI polling in release now that runner capacity is 2

## [0.1.3] - 2026-08-07

### Fixed

- Merge dco into ci.yml since workflow_run is unsupported

## [0.1.2] - 2026-08-07

### Fixed

- Enforce dco->ci->release order and fix broken release/dco triggers

## [0.1.1] - 2026-08-07

### Fixed

- Add setup android SDK step in release workflow
- Sign commits in bump-version and enforce DCO trailer via commitlint
- Update packages to supported versions
- Update expo version and modules

## [0.1.0] - 2026-08-06

### Added

- Align OpenAPI spec with backend changes
- Add Forgejo release workflow and improve version bump script
- Add custom notification icon with logo silhouette
- Add version bump script

### Fixed

- Getting sections and update schemas
- Remove unnecessary react imports
- Show server unreachable toast only once per outage
- Remove disabled background on API URL reset link, decompose ServerUrlSettings
- Prevent flicker on data retry

## [0.0.0] - 2026-07-28

### Added

- Add F-Droid build metadata with FCM strip
- User-configurable server URL
- Decouple from EAS proprietary services
- Adopt GPL-3.0-or-later with REUSE compliance
- Update api url
- Add accessibilityRole to touchable components and test touchable-item
- Implement retrying request on internet disconnected
- Redesign playlists list component
- Implement smooth change in title of playlist list when scrolling
- Implement material you theme option
- Add network disconnected island and server error toast
- Implement caching playlists
- Implement lignt/dark theme switching
- Display information about caching in push notification
- Show caching and clear cache progress for all playlist
- Add option for caching all playlist or clearing all playlist cache
- Add license
- Add about screen and momve settings screen to pages
- Implement error boundary and global error handler
- Replace console.error with error modal
- Rename info tab and add settings with clearing cache
- Implement generating schemas for all requests
- Close context menu on back
- Implement gesture handling or click-to-navigation handling to navigate story
- Add displaying playing or pause status in sermon in playlist
- Add seek buttons to player in push
- Implement display player in notification panel
- Implement playlist item context menu on long press
- Implement adding and removing from chache from playlist item and player context menu
- Implement audio files caching
- Implement displaying of sermon description
- Implement play/pause by clicking on middle area
- Add display of following sermon in header of full player
- Implement saving recurrence state in player between sessions
- Enhance progress bar and add repeat modes
- Implement seek forward/backward on hold next/prev sermod buttons
- Add thumb in progressbar
- Implement open botomsheet with playlist on click playlist button in fullscreen player
- Change icons for repeat button and update icons sizes
- Make animation of player transition to full-screen smooth
- Set sermon cover as player background and fix ellipsing player animation
- Add features from audio-player and set dark theme
- Replace old routing with expo-router

### Changed

- Change applicationId to ru.slovopropovedi
- Remove YouTube feature and leaked API key
- Use a11y queries instead of testID in Modal tests
- Move BibleBookName to mock db and add tests for bible domain
- Fix elslint fixme and disabling comments
- Consolidate single-use slices into consuming pages
- Replace simple json parsing with zod schemas and split some files
- Remove default exports from all, exclude app directory
- Split DynamicSectionsSlider component file
- Move skeletons to Skeleton components field
- Split skeletons for listen tab and move components in shared/ui to their directories
- Move collapsing navbar driver to shared
- Remove unnecessary useEffect uses
- Replace deprecated runOnJS with scheduleOnRN
- Remove unnecessary barrel exports
- Change imports iside shared layer
- Replace mock sliders with dynamic sections from backend
- Replace all slovo istiny with slovo propovedi
- Move initializePlayer function to entities/player
- Remove unnecessary from app folder
- Remove unnecessary
- Remove unnecessary and move to separate folder some components
- Decompose PlayerService
- Use ts-pattern library
- Remove unnecessary
- Remove unnecessary
- Remove unused animated player widget
- Main layout
- Remove unused mini player widget
- Decompose tabs route layout
- Remove web specific code

### Fixed

- Set NODE_BINARY in gradle.properties for Gradle daemon
- Update packages
- Fix seek-while-paused snap-back and notification metadata timing
- Resolve jest.mock hoisting error in ErrorDialog test
- Resolve jest.mock hoisting error in PlayingStatusOrChacheIcon test
- Resolve caching reactivity, seek snap-back, and background caching issues
- Replace jest.isolateModules with resetCOLORS helper in colors tests
- Disable max-lines rule for test files
- Decompose player controls component and fix other issues
- Replace view with scrollview for content container on settings and more pages
- Correct paddings in sermons list in playlist page
- Skeleton for listen tab
- Modal sizes if message text is very long
- Playlist title disappearing when scrolling quicly
- Test commit for forgejo runner
- Implement playlist labels scrolling in sliders
- Color icons in statusbar in light mode in playlists page on scroll to bottom
- Decompose PlaylistCacheMenu component
- Link to axios icon in readme
- Update readme file and fix check:unused script
- Lint errors
- Decompose ConfirmDialog component
- Fsd errors
- Cercular dependencies
- Remove unnecessary content from listen screen
- License url
- Remove React imports
- Layout of fullscreen player
- Tests after dependency updates
- Fsd errors
- Disable read and study tabs. Replace info and more tabs
- Update packages
- When switching to another sermon, if current one was not fully cached, sound is superimposed
- Sermons artwork height in playlist silders
- Set porperties for setting slider sizes as required
- Add mock data for sections request
- Update documentation with required fields
- Ipmlement disabling running player in notifications panel only in expo go
- Move hardwareBackPress handler to useEffect in root layout component
- Remove i18next and update README.md
- Pause when incoming call and autoplay when it ends
- Collapse fullscreen player with bottomsheet on swipe down
- Progressbar flies out of screen when switching tracks
- Do not work when switching to next sermon several times
- Repeat one track mode in background, replace previewUrl with artwork
- Start listening to playlist over if appropriate mode is selected
- Unupdate player in push notifications after end of playlist playback and replay
- Background playback and sermon switching
- Implement update content in push when switch sermon
- Change content of push notification when switching sermon
- Display of spinner in miniplayer on downlodaing file
- Add scripts for running android or ios app with build
- Not open in notifications at start of application, states were not synchronized
- Add artist for sermons
- Slow down scrolling through sermon title
- Queue controls text
- Add padding to bottom in playlist screen
- Collapsing header position
- Scroll in playlist view in listen screen
- Rename name app
- Update packages verstion
- Fix track auto-switch at end with repeat modes
- In split view of applications, scale of full-screen pallet was calculated incorrectly
- Implement hide bottomsheet on click backdrop
- Styles in bottomsheet
- Add more magrins for progressbar
- Remove audio player screen and change play button size in fullscreen player
- Increase width of progress bar in player, add swipe position change
- Incorrect menu position in full player
- Update knip config
- Update mime type
- Add reexport in app/(tabs)/stydy route
- Add knip
- Architecture errors
- Overlay overlapped player and it was impossible to click
- Move controls in full audio player down, add gradients
- Opening player on tap on miniplayer after swipe
- Correct expanding and collapsing when sliding on player
- Incorrect animation for backgound of player on collapse
- Add AGENTS.md
- Remove old packages and notifications for correct app running

[0.44.0]: https://git.lightnode.ru/Slovo_Propovedi/slovo-propovedi-mobile/src/tag/v0.44.0
[0.43.0]: https://git.lightnode.ru/Slovo_Propovedi/slovo-propovedi-mobile/src/tag/v0.43.0
[0.42.0]: https://git.lightnode.ru/Slovo_Propovedi/slovo-propovedi-mobile/src/tag/v0.42.0
[0.41.2]: https://git.lightnode.ru/Slovo_Propovedi/slovo-propovedi-mobile/src/tag/v0.41.2
[0.41.1]: https://git.lightnode.ru/Slovo_Propovedi/slovo-propovedi-mobile/src/tag/v0.41.1
[0.41.0]: https://git.lightnode.ru/Slovo_Propovedi/slovo-propovedi-mobile/src/tag/v0.41.0
[0.40.0]: https://git.lightnode.ru/Slovo_Propovedi/slovo-propovedi-mobile/src/tag/v0.40.0
[0.39.0]: https://git.lightnode.ru/Slovo_Propovedi/slovo-propovedi-mobile/src/tag/v0.39.0
[0.38.0]: https://git.lightnode.ru/Slovo_Propovedi/slovo-propovedi-mobile/src/tag/v0.38.0
[0.37.0]: https://git.lightnode.ru/Slovo_Propovedi/slovo-propovedi-mobile/src/tag/v0.37.0
[0.36.0]: https://git.lightnode.ru/Slovo_Propovedi/slovo-propovedi-mobile/src/tag/v0.36.0
[0.35.1]: https://git.lightnode.ru/Slovo_Propovedi/slovo-propovedi-mobile/src/tag/v0.35.1
[0.35.0]: https://git.lightnode.ru/Slovo_Propovedi/slovo-propovedi-mobile/src/tag/v0.35.0
[0.34.0]: https://git.lightnode.ru/Slovo_Propovedi/slovo-propovedi-mobile/src/tag/v0.34.0
[0.33.1]: https://git.lightnode.ru/Slovo_Propovedi/slovo-propovedi-mobile/src/tag/v0.33.1
[0.33.0]: https://git.lightnode.ru/Slovo_Propovedi/slovo-propovedi-mobile/src/tag/v0.33.0
[0.32.0]: https://git.lightnode.ru/Slovo_Propovedi/slovo-propovedi-mobile/src/tag/v0.32.0
[0.31.1]: https://git.lightnode.ru/Slovo_Propovedi/slovo-propovedi-mobile/src/tag/v0.31.1
[0.31.0]: https://git.lightnode.ru/Slovo_Propovedi/slovo-propovedi-mobile/src/tag/v0.31.0
[0.30.0]: https://git.lightnode.ru/Slovo_Propovedi/slovo-propovedi-mobile/src/tag/v0.30.0
[0.29.1]: https://git.lightnode.ru/Slovo_Propovedi/slovo-propovedi-mobile/src/tag/v0.29.1
[0.29.0]: https://git.lightnode.ru/Slovo_Propovedi/slovo-propovedi-mobile/src/tag/v0.29.0
[0.28.1]: https://git.lightnode.ru/Slovo_Propovedi/slovo-propovedi-mobile/src/tag/v0.28.1
[0.28.0]: https://git.lightnode.ru/Slovo_Propovedi/slovo-propovedi-mobile/src/tag/v0.28.0
[0.27.0]: https://git.lightnode.ru/Slovo_Propovedi/slovo-propovedi-mobile/src/tag/v0.27.0
[0.26.1]: https://git.lightnode.ru/Slovo_Propovedi/slovo-propovedi-mobile/src/tag/v0.26.1
[0.26.0]: https://git.lightnode.ru/Slovo_Propovedi/slovo-propovedi-mobile/src/tag/v0.26.0
[0.25.1]: https://git.lightnode.ru/Slovo_Propovedi/slovo-propovedi-mobile/src/tag/v0.25.1
[0.25.0]: https://git.lightnode.ru/Slovo_Propovedi/slovo-propovedi-mobile/src/tag/v0.25.0
[0.24.0]: https://git.lightnode.ru/Slovo_Propovedi/slovo-propovedi-mobile/src/tag/v0.24.0
[0.23.1]: https://git.lightnode.ru/Slovo_Propovedi/slovo-propovedi-mobile/src/tag/v0.23.1
[0.23.0]: https://git.lightnode.ru/Slovo_Propovedi/slovo-propovedi-mobile/src/tag/v0.23.0
[0.22.0]: https://git.lightnode.ru/Slovo_Propovedi/slovo-propovedi-mobile/src/tag/v0.22.0
[0.21.2]: https://git.lightnode.ru/Slovo_Propovedi/slovo-propovedi-mobile/src/tag/v0.21.2
[0.21.1]: https://git.lightnode.ru/Slovo_Propovedi/slovo-propovedi-mobile/src/tag/v0.21.1
[0.21.0]: https://git.lightnode.ru/Slovo_Propovedi/slovo-propovedi-mobile/src/tag/v0.21.0
[0.20.0]: https://git.lightnode.ru/Slovo_Propovedi/slovo-propovedi-mobile/src/tag/v0.20.0
[0.19.0]: https://git.lightnode.ru/Slovo_Propovedi/slovo-propovedi-mobile/src/tag/v0.19.0
[0.18.2]: https://git.lightnode.ru/Slovo_Propovedi/slovo-propovedi-mobile/src/tag/v0.18.2
[0.18.1]: https://git.lightnode.ru/Slovo_Propovedi/slovo-propovedi-mobile/src/tag/v0.18.1
[0.18.0]: https://git.lightnode.ru/Slovo_Propovedi/slovo-propovedi-mobile/src/tag/v0.18.0
[0.17.0]: https://git.lightnode.ru/Slovo_Propovedi/slovo-propovedi-mobile/src/tag/v0.17.0
[0.16.0]: https://git.lightnode.ru/Slovo_Propovedi/slovo-propovedi-mobile/src/tag/v0.16.0
[0.15.0]: https://git.lightnode.ru/Slovo_Propovedi/slovo-propovedi-mobile/src/tag/v0.15.0
[0.14.3]: https://git.lightnode.ru/Slovo_Propovedi/slovo-propovedi-mobile/src/tag/v0.14.3
[0.14.2]: https://git.lightnode.ru/Slovo_Propovedi/slovo-propovedi-mobile/src/tag/v0.14.2
[0.14.1]: https://git.lightnode.ru/Slovo_Propovedi/slovo-propovedi-mobile/src/tag/v0.14.1
[0.14.0]: https://git.lightnode.ru/Slovo_Propovedi/slovo-propovedi-mobile/src/tag/v0.14.0
[0.13.0]: https://git.lightnode.ru/Slovo_Propovedi/slovo-propovedi-mobile/src/tag/v0.13.0
[0.12.0]: https://git.lightnode.ru/Slovo_Propovedi/slovo-propovedi-mobile/src/tag/v0.12.0
[0.11.1]: https://git.lightnode.ru/Slovo_Propovedi/slovo-propovedi-mobile/src/tag/v0.11.1
[0.11.0]: https://git.lightnode.ru/Slovo_Propovedi/slovo-propovedi-mobile/src/tag/v0.11.0
[0.10.0]: https://git.lightnode.ru/Slovo_Propovedi/slovo-propovedi-mobile/src/tag/v0.10.0
[0.9.0]: https://git.lightnode.ru/Slovo_Propovedi/slovo-propovedi-mobile/src/tag/v0.9.0
[0.8.1]: https://git.lightnode.ru/Slovo_Propovedi/slovo-propovedi-mobile/src/tag/v0.8.1
[0.8.0]: https://git.lightnode.ru/Slovo_Propovedi/slovo-propovedi-mobile/src/tag/v0.8.0
[0.7.0]: https://git.lightnode.ru/Slovo_Propovedi/slovo-propovedi-mobile/src/tag/v0.7.0
[0.6.0]: https://git.lightnode.ru/Slovo_Propovedi/slovo-propovedi-mobile/src/tag/v0.6.0
[0.5.0]: https://git.lightnode.ru/Slovo_Propovedi/slovo-propovedi-mobile/src/tag/v0.5.0
[0.4.1]: https://git.lightnode.ru/Slovo_Propovedi/slovo-propovedi-mobile/src/tag/v0.4.1
[0.4.0]: https://git.lightnode.ru/Slovo_Propovedi/slovo-propovedi-mobile/src/tag/v0.4.0
[0.3.1]: https://git.lightnode.ru/Slovo_Propovedi/slovo-propovedi-mobile/src/tag/v0.3.1
[0.3.0]: https://git.lightnode.ru/Slovo_Propovedi/slovo-propovedi-mobile/src/tag/v0.3.0
[0.2.1]: https://git.lightnode.ru/Slovo_Propovedi/slovo-propovedi-mobile/src/tag/v0.2.1
[0.2.0]: https://git.lightnode.ru/Slovo_Propovedi/slovo-propovedi-mobile/src/tag/v0.2.0
[0.1.6]: https://git.lightnode.ru/Slovo_Propovedi/slovo-propovedi-mobile/src/tag/v0.1.6
[0.1.5]: https://git.lightnode.ru/Slovo_Propovedi/slovo-propovedi-mobile/src/tag/v0.1.5
[0.1.4]: https://git.lightnode.ru/Slovo_Propovedi/slovo-propovedi-mobile/src/tag/v0.1.4
[0.1.3]: https://git.lightnode.ru/Slovo_Propovedi/slovo-propovedi-mobile/src/tag/v0.1.3
[0.1.2]: https://git.lightnode.ru/Slovo_Propovedi/slovo-propovedi-mobile/src/tag/v0.1.2
[0.1.1]: https://git.lightnode.ru/Slovo_Propovedi/slovo-propovedi-mobile/src/tag/v0.1.1
[0.1.0]: https://git.lightnode.ru/Slovo_Propovedi/slovo-propovedi-mobile/src/tag/v0.1.0
[0.0.0]: https://git.lightnode.ru/Slovo_Propovedi/slovo-propovedi-mobile/src/tag/v0.0.0
