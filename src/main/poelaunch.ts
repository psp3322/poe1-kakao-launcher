import { app, BrowserWindow, dialog } from 'electron'
import * as fs from 'fs'
import { spawn } from 'child_process'
import * as path from 'path'
import { download, CancelError } from 'electron-dl'
import { GAME } from './gameconfig'

const POE_INSTALL_PATH_CONFIG = 'poe-install-path.json'
const POE_DRIVE_LETTERS = 'CDEFGHIJKLMNOPQRSTUVWXYZ'.split('')
// Z: 는 Wine 이 리눅스 루트 전체를 매핑하는 드라이브라 전체 스캔에서 제외
// (아래 compatdata 스캔에서 알려진 경로만 좁혀서 확인한다)
const POE_FAST_SCAN_DRIVE_LETTERS = POE_DRIVE_LETTERS.filter((drive) => drive !== 'Z')

// 스팀덱: 다른 Proton 프리픽스(다른 스팀 게임 항목)에 이미 설치된 게임을
// 찾기 위한 compatdata 루트 후보. Z: 드라이브를 통해 리눅스 경로에 접근한다.
const STEAM_COMPATDATA_ROOTS = [
  'Z:\\home\\deck\\.local\\share\\Steam\\steamapps\\compatdata'
]
const STEAM_REMOVABLE_MEDIA_ROOT = 'Z:\\run\\media'

export async function poeLaunch(win: BrowserWindow, url: string): Promise<void> {
  // Url Unescape
  let unescapedUrl = decodeURIComponent(url)
  for (const prefix of GAME.schemePrefixes) {
    unescapedUrl = unescapedUrl.replace(prefix, '')
  }
  console.log('Unescaped Url:', unescapedUrl)

  // '|' Split
  const [gameCode, gameStatus, execute, token, userCode] = unescapedUrl.split('|')
  console.log('Game Code:', gameCode)
  console.log('Game Status:', gameStatus)
  console.log('Execute:', execute)
  console.log('Token:', token)
  console.log('User Code:', userCode)

  const gamePath = await resolvePoeInstallPath(win)

  if (gamePath) {
    const executable = findPoeExecutable(gamePath) ?? GAME.executeCandidates[0]
    dialog
      .showMessageBox(win, {
        type: 'question',
        buttons: [executable, `${executable} (글로벌 버전)`],
        defaultId: 0,
        title: GAME.displayName,
        message: '어떤 클라이언트로 실행할까요?'
      })
      .then((response) => {
        if (response.response === 0) {
          spawn(`${path.win32.join(gamePath, executable)}`, ['--kakao', token, userCode], {
            cwd: gamePath
          })
        }
        if (response.response === 1) {
          spawn(`${path.win32.join(gamePath, executable)}`, {
            cwd: gamePath
          })
        }
      })
  }
}

async function resolvePoeInstallPath(win: BrowserWindow): Promise<string | null> {
  const gamePath = findPoeInstallPath()

  if (gamePath) {
    return gamePath
  }

  const response = await dialog.showMessageBox(win, {
    type: 'question',
    buttons: ['실행 파일 선택', '설치 프로그램 실행', '취소'],
    defaultId: 0,
    cancelId: 2,
    title: GAME.displayName,
    message: `${GAME.displayName} 설치 경로를 찾지 못했습니다.`,
    detail: `${GAME.executeCandidates[0]} 파일을 직접 선택하면 다음 실행부터 해당 경로를 사용합니다.`
  })

  if (response.response === 0) {
    return selectPoeInstallPath(win)
  }

  if (response.response === 1) {
    try {
      await poeSetup(win)
      dialog.showMessageBox(win, {
        type: 'info',
        title: GAME.displayName,
        message: '설치 프로그램이 표시될것입니다. 설치 완료 후 게임 시작 버튼을 다시 클릭하세요'
      })
    } catch (error) {
      dialog.showMessageBox(win, {
        type: 'error',
        title: GAME.displayName,
        message: '설치 중 오류가 발생했습니다. 다시 시도해주세요\n\n' + getErrorMessage(error)
      })
    }
  }

  return null
}

function findPoeInstallPath(): string | null {
  const cachedInstallPath = readCachedPoeInstallPath()
  if (cachedInstallPath) {
    console.log(`Found ${GAME.displayName} at cached install path:`, cachedInstallPath)
    return cachedInstallPath
  }

  for (const installPath of getKnownPoeInstallPaths()) {
    if (isPoeInstallPath(installPath)) {
      console.log(`Found ${GAME.displayName} at known install path:`, installPath)
      return installPath
    }
  }

  for (const drive of POE_FAST_SCAN_DRIVE_LETTERS) {
    const driveRoot = getDriveRoot(drive)
    try {
      if (!fs.existsSync(driveRoot)) {
        continue
      }

      const entries = fs.readdirSync(driveRoot, { withFileTypes: true })
      for (const entry of entries) {
        if (!entry.isDirectory()) {
          continue
        }

        const foundPath = findPoeInstallPathInFirstLevelDirectory(driveRoot, entry.name)
        if (foundPath) {
          console.log(`Found ${GAME.displayName} in ${drive}:`, foundPath)
          return foundPath
        }
      }
    } catch (error) {
      console.warn(`Unable to scan ${driveRoot}:`, error)
    }
  }

  const compatdataPath = findPoeInstallPathInSteamPrefixes()
  if (compatdataPath) {
    console.log(`Found ${GAME.displayName} in another Steam prefix:`, compatdataPath)
    return compatdataPath
  }

  console.log(`${GAME.displayName} is not installed`)
  return null
}

// 스팀덱: 모든 Proton 프리픽스의 drive_c 에서 알려진 설치 경로를 확인한다.
// 다른 런처(예: poe1/poe2 각각의 스팀 항목)로 설치한 게임도 찾을 수 있다.
function findPoeInstallPathInSteamPrefixes(): string | null {
  for (const root of getSteamCompatdataRoots()) {
    let entries: fs.Dirent[]
    try {
      entries = fs.readdirSync(root, { withFileTypes: true })
    } catch {
      continue
    }

    for (const entry of entries) {
      if (!entry.isDirectory() || !/^\d+$/.test(entry.name)) {
        continue
      }

      const driveC = path.win32.join(root, entry.name, 'pfx', 'drive_c')
      for (const suffix of GAME.installPathSuffixes) {
        const candidate = path.win32.join(driveC, suffix)
        if (isPoeInstallPath(candidate)) {
          return candidate
        }
      }
    }
  }

  return null
}

function getSteamCompatdataRoots(): string[] {
  const roots: string[] = []

  for (const root of STEAM_COMPATDATA_ROOTS) {
    if (fs.existsSync(root)) {
      roots.push(root)
    }
  }

  // SD카드 등 외장 라이브러리: /run/media/<이름>[/<이름>]/steamapps/compatdata
  try {
    const entries = fs.readdirSync(STEAM_REMOVABLE_MEDIA_ROOT)
    for (const entry of entries) {
      const direct = path.win32.join(STEAM_REMOVABLE_MEDIA_ROOT, entry, 'steamapps', 'compatdata')
      if (fs.existsSync(direct)) {
        roots.push(direct)
        continue
      }
      try {
        const nested = fs.readdirSync(path.win32.join(STEAM_REMOVABLE_MEDIA_ROOT, entry))
        for (const inner of nested) {
          const candidate = path.win32.join(
            STEAM_REMOVABLE_MEDIA_ROOT,
            entry,
            inner,
            'steamapps',
            'compatdata'
          )
          if (fs.existsSync(candidate)) {
            roots.push(candidate)
          }
        }
      } catch {
        // 마운트 안 된 항목 무시
      }
    }
  } catch {
    // /run/media 없음 (일반 Windows 등)
  }

  return roots
}

function getKnownPoeInstallPaths(): string[] {
  return POE_DRIVE_LETTERS.flatMap((drive) =>
    GAME.installPathSuffixes.map((suffix) => path.win32.join(getDriveRoot(drive), suffix))
  )
}

function getDriveRoot(drive: string): string {
  return `${drive}:\\`
}

function findPoeInstallPathInFirstLevelDirectory(
  driveRoot: string,
  directoryName: string
): string | null {
  for (const childPath of GAME.fastScanChildPaths) {
    const installPath = path.win32.join(driveRoot, directoryName, childPath)
    if (isPoeInstallPath(installPath)) {
      return installPath
    }
  }

  return null
}

function findPoeExecutable(installPath: string): string | null {
  for (const execute of GAME.executeCandidates) {
    if (fs.existsSync(path.win32.join(installPath, execute))) {
      return execute
    }
  }
  return null
}

function isPoeInstallPath(installPath: string): boolean {
  return findPoeExecutable(installPath) !== null
}

function readCachedPoeInstallPath(): string | null {
  try {
    const config = JSON.parse(fs.readFileSync(getPoeInstallPathConfigPath(), 'utf-8'))
    if (typeof config.installPath !== 'string') {
      return null
    }

    if (isPoeInstallPath(config.installPath)) {
      return config.installPath
    }

    console.warn(`Cached ${GAME.displayName} install path is invalid:`, config.installPath)
  } catch (error) {
    if (error && typeof error === 'object' && 'code' in error && error.code === 'ENOENT') {
      return null
    }

    console.warn(`Unable to read ${GAME.displayName} install path config:`, error)
  }

  return null
}

function saveCachedPoeInstallPath(installPath: string): void {
  const configPath = getPoeInstallPathConfigPath()
  fs.mkdirSync(path.dirname(configPath), { recursive: true })
  fs.writeFileSync(configPath, JSON.stringify({ installPath }, null, 2))
}

function getPoeInstallPathConfigPath(): string {
  return path.join(app.getPath('userData'), POE_INSTALL_PATH_CONFIG)
}

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

async function selectPoeInstallPath(win: BrowserWindow): Promise<string | null> {
  const result = await dialog.showOpenDialog(win, {
    properties: ['openFile'],
    filters: [{ name: `${GAME.displayName} 실행 파일`, extensions: ['exe'] }],
    title: `${GAME.displayName} 실행 파일 선택`,
    buttonLabel: '선택',
    defaultPath: path.win32.join(`C:\\${GAME.installPathSuffixes[0]}`, GAME.executeCandidates[0])
  })

  const selectedPath = (result.filePaths && result.filePaths[0]) || ''
  if (result.canceled || selectedPath === '') {
    return null
  }

  const selectedFileName = path.win32.basename(selectedPath).toLowerCase()
  const isKnownExecutable = GAME.executeCandidates.some(
    (execute) => execute.toLowerCase() === selectedFileName
  )
  if (!isKnownExecutable) {
    await dialog.showMessageBox(win, {
      type: 'error',
      title: GAME.displayName,
      message: `${GAME.executeCandidates.join(' 또는 ')} 파일을 선택해주세요.`
    })
    return null
  }

  const installPath = path.win32.dirname(selectedPath)
  if (!isPoeInstallPath(installPath)) {
    await dialog.showMessageBox(win, {
      type: 'error',
      title: GAME.displayName,
      message: '선택한 실행 파일을 확인할 수 없습니다.'
    })
    return null
  }

  try {
    saveCachedPoeInstallPath(installPath)
    console.log(`Saved ${GAME.displayName} install path:`, installPath)
  } catch (error) {
    console.warn(`Unable to save ${GAME.displayName} install path config:`, error)
  }

  return installPath
}

async function poeSetup(win: BrowserWindow): Promise<void> {
  const url = GAME.setupUrl

  const targetDir = app.getPath('temp')
  console.log('Target Directory:', targetDir)

  if (!fs.existsSync(targetDir)) {
    fs.mkdirSync(targetDir, { recursive: true })
  }

  try {
    await download(win, url, {
      directory: targetDir,
      filename: GAME.setupFileName
    })

    const setupPath = path.join(targetDir, GAME.setupFileName)
    console.log('Setup Path:', setupPath)
    spawn(setupPath)
  } catch (error) {
    if (error instanceof CancelError) {
      console.log('Download is canceled')
    } else {
      console.error('Download error:', error)
    }

    throw error
  }
}
