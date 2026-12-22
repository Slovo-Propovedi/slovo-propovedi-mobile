import { backupScenario } from './scenarioData/backup'
import { favoritesScenario } from './scenarioData/favorites'
import { historyScenario } from './scenarioData/history'
import { listenScenario } from './scenarioData/listen'
import { offlineScenario } from './scenarioData/offline'
import { playerScenario } from './scenarioData/player'
import { playerActionsScenario } from './scenarioData/player-actions'
import { playerChevronsScenario } from './scenarioData/player-chevrons'
import { playerDescriptionScenario } from './scenarioData/player-description'
import { playerIntroScenario } from './scenarioData/player-intro'
import { playerSoundScenario } from './scenarioData/player-sound'
import { playerSpeedScenario } from './scenarioData/player-speed'
import { playlistAddScenario } from './scenarioData/playlist-add'
import { playlistMenuScenario } from './scenarioData/playlist-menu'
import { playlistOfflineScenario } from './scenarioData/playlist-offline'
import { playlistSearchScenario } from './scenarioData/playlist-search'
import { playlistShareScenario } from './scenarioData/playlist-share'
import { playlistsScenario } from './scenarioData/playlists'
import { readScenario } from './scenarioData/read'
import { searchScenario } from './scenarioData/search'
import { searchHeartScenario } from './scenarioData/search-heart'
import { settingsScenario } from './scenarioData/settings'
import { shareScenario } from './scenarioData/share'
import { welcomeScenario } from './scenarioData/welcome'
import { whatsNewScenario } from './scenarioData/whatsNew'
import { type OnboardingScenarioId } from './scenarioId'
import { type OnboardingScenario } from './scenarios'

export const scenarios: OnboardingScenario[] = [
  listenScenario,
  playerScenario,
  playerChevronsScenario,
  playerIntroScenario,
  playerDescriptionScenario,
  playerSpeedScenario,
  playerSoundScenario,
  playerActionsScenario,
  playlistsScenario,
  searchScenario,
  searchHeartScenario,
  playlistMenuScenario,
  playlistAddScenario,
  favoritesScenario,
  playlistOfflineScenario,
  playlistShareScenario,
  playlistSearchScenario,
  historyScenario,
  offlineScenario,
  settingsScenario,
  backupScenario,
  readScenario,
  shareScenario,
  welcomeScenario,
  whatsNewScenario,
]

export const scenariosById: Record<OnboardingScenarioId, OnboardingScenario> = {
  backup: backupScenario,
  favorites: favoritesScenario,
  history: historyScenario,
  listen: listenScenario,
  offline: offlineScenario,
  player: playerScenario,
  'player-actions': playerActionsScenario,
  'player-chevrons': playerChevronsScenario,
  'player-description': playerDescriptionScenario,
  'player-intro': playerIntroScenario,
  'player-sound': playerSoundScenario,
  'player-speed': playerSpeedScenario,
  'playlist-add': playlistAddScenario,
  'playlist-menu': playlistMenuScenario,
  'playlist-offline': playlistOfflineScenario,
  'playlist-search': playlistSearchScenario,
  'playlist-share': playlistShareScenario,
  playlists: playlistsScenario,
  read: readScenario,
  search: searchScenario,
  'search-heart': searchHeartScenario,
  settings: settingsScenario,
  share: shareScenario,
  welcome: welcomeScenario,
  whatsNew: whatsNewScenario,
}
