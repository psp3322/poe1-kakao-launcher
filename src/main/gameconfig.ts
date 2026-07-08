// 빌드 시점에 electron.vite.config.ts 의 define 으로 주입된다 (POE_GAME 환경변수)
declare const __POE_GAME__: string

export type PoeGameId = 'poe1' | 'poe2'

export interface PoeGameConfig {
  id: PoeGameId
  displayName: string
  /** 런처가 처음 띄우는 게임 홈페이지 */
  startUrl: string
  /** 게임 시작 시 웹페이지가 발생시키는 커스텀 스킴 (구 다음게임 스킴 포함) */
  schemePrefixes: string[]
  /** 실행 파일 후보 (설치에 따라 이름이 다른 경우가 있어 순서대로 탐색) */
  executeCandidates: string[]
  /** 드라이브 루트 기준 알려진 설치 경로 */
  installPathSuffixes: string[]
  /** 빠른 스캔에서 1단계 폴더 아래로 확인할 하위 경로 */
  fastScanChildPaths: string[]
  /** 공식 설치 프로그램 다운로드 URL */
  setupUrl: string
  setupFileName: string
  /** 이 레포 릴리즈의 latest.yml 은 POE1 빌드 기준이므로 POE1 만 자동 업데이트 */
  autoUpdate: boolean
}

const POE1: PoeGameConfig = {
  id: 'poe1',
  displayName: 'Path of Exile',
  startUrl: 'https://poe.kakaogames.com',
  schemePrefixes: ['kakaogamesstarter://', 'daumgamestarter://'],
  executeCandidates: ['PathOfExile_KG.exe', 'PathOfExile_x64_KG.exe'],
  installPathSuffixes: [
    'Kakaogames\\Path of Exile',
    'kakaogames\\Path of Exile',
    'Daum Games\\Path of Exile',
    'Kakao Games\\Path of Exile'
  ],
  fastScanChildPaths: [
    '',
    'Path of Exile',
    'Kakaogames\\Path of Exile',
    'kakaogames\\Path of Exile',
    'Daum Games\\Path of Exile',
    'Kakao Games\\Path of Exile'
  ],
  setupUrl: 'https://poe.gdn.gamecdn.net/kg_live/Game/poe/Install/PathOfExile_Setup.exe',
  setupFileName: 'PathOfExile_Setup.exe',
  autoUpdate: true
}

const POE2: PoeGameConfig = {
  id: 'poe2',
  displayName: 'Path of Exile 2',
  startUrl: 'https://pathofexile2.kakaogames.com/main',
  schemePrefixes: ['kakaogamesstarter://', 'daumgamestarter://'],
  executeCandidates: ['PathOfExile_x64_KG.exe', 'PathOfExile_KG.exe'],
  installPathSuffixes: [
    'Daum Games\\Path of Exile2',
    'Daum Games\\Path of Exile 2',
    'Kakaogames\\Path of Exile2',
    'Kakao Games\\Path of Exile2'
  ],
  fastScanChildPaths: [
    '',
    'Path of Exile2',
    'Path of Exile 2',
    'Daum Games\\Path of Exile2',
    'Daum Games\\Path of Exile 2',
    'Kakaogames\\Path of Exile2',
    'Kakao Games\\Path of Exile2'
  ],
  setupUrl: 'https://patch.poe2.kakaogames.com/kg_live/Game/poe2/Install/PathOfExile2_Setup.exe',
  setupFileName: 'PathOfExile2_Setup.exe',
  autoUpdate: false
}

export const GAME: PoeGameConfig = __POE_GAME__ === 'poe2' ? POE2 : POE1
