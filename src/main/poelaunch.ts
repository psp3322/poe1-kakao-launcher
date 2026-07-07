import { app, BrowserWindow, dialog } from 'electron'
import * as fs from 'fs'
import { spawn } from 'child_process'
import * as path from 'path'
import { download, CancelError } from 'electron-dl'

const POE_INSTALL_PATH_CONFIG = 'poe-install-path.json'
const POE_DRIVE_LETTERS = 'CDEFGHIJKLMNOPQRSTUVWXYZ'.split('')
const POE_FAST_SCAN_DRIVE_LETTERS = POE_DRIVE_LETTERS.filter((drive) => drive !== 'Z')
const POE_INSTALL_PATH_SUFFIXES = [
  'Kakaogames\\Path of Exile',
  'kakaogames\\Path of Exile',
  'Daum Games\\Path of Exile',
  'Kakao Games\\Path of Exile'
]
const POE_FAST_SCAN_CHILD_PATHS = [
  '',
  'Path of Exile',
  'Kakaogames\\Path of Exile',
  'kakaogames\\Path of Exile',
  'Daum Games\\Path of Exile',
  'Kakao Games\\Path of Exile'
]

export async function poeLaunch(win: BrowserWindow, url: string): Promise<void> {
  // Url Unescape
  const unescapedUrl = decodeURIComponent(url).replace('kakaogamesstarter://', '')
  console.log('Unescaped Url:', unescapedUrl)

  // '|' Split
  const [gameCode, gameStatus, execute, token, userCode] = unescapedUrl.split('|')
  console.log('Game Code:', gameCode)
  console.log('Game Status:', gameStatus)
  console.log('Execute:', execute)
  console.log('Token:', token)
  console.log('User Code:', userCode)

  const executeKakao64 = 'PathOfExile_KG.exe'
  const gamePath = await resolvePoeInstallPath(win, executeKakao64)

  if (gamePath) {
    dialog
      .showMessageBox(win, {
        type: 'question',
        buttons: [executeKakao64, `${executeKakao64} (글로벌 버전)`],
        defaultId: 0,
        title: 'Path of Exile',
        message: '어떤 클라이언트로 실행할까요?'
      })
      .then((response) => {
        if (response.response === 0) {
          spawn(`${path.win32.join(gamePath, executeKakao64)}`, ['--kakao', token, userCode], {
            cwd: gamePath
          })
        }
        if (response.response === 1) {
          spawn(`${path.win32.join(gamePath, executeKakao64)}`, {
            cwd: gamePath
          })
        }
      })
  }
}

async function resolvePoeInstallPath(win: BrowserWindow, execute: string): Promise<string | null> {
  const gamePath = findPoeInstallPath(execute)

  if (gamePath) {
    return gamePath
  }

  const response = await dialog.showMessageBox(win, {
    type: 'question',
    buttons: ['실행 파일 선택', '설치 프로그램 실행', '취소'],
    defaultId: 0,
    cancelId: 2,
    title: 'Path of Exile',
    message: 'Path of Exile 설치 경로를 찾지 못했습니다.',
    detail: `${execute} 파일을 직접 선택하면 다음 실행부터 해당 경로를 사용합니다.`
  })

  if (response.response === 0) {
    return selectPoeInstallPath(win, execute)
  }

  if (response.response === 1) {
    try {
      await poeSetup(win)
      dialog.showMessageBox(win, {
        type: 'info',
        title: 'Path of Exile',
        message: '설치 프로그램이 표시될것입니다. 설치 완료 후 게임 시작 버튼을 다시 클릭하세요'
      })
    } catch (error) {
      dialog.showMessageBox(win, {
        type: 'error',
        title: 'Path of Exile',
        message: '설치 중 오류가 발생했습니다. 다시 시도해주세요\n\n' + getErrorMessage(error)
      })
    }
  }

  return null
}

function findPoeInstallPath(execute: string): string | null {
  const cachedInstallPath = readCachedPoeInstallPath(execute)
  if (cachedInstallPath) {
    console.log('Found Path of Exile at cached install path:', cachedInstallPath)
    return cachedInstallPath
  }

  for (const installPath of getKnownPoeInstallPaths()) {
    if (isPoeInstallPath(installPath, execute)) {
      console.log('Found Path of Exile at known install path:', installPath)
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

        const foundPath = findPoeInstallPathInFirstLevelDirectory(driveRoot, entry.name, execute)
        if (foundPath) {
          console.log(`Found Path of Exile in ${drive}:`, foundPath)
          return foundPath
        }
      }
    } catch (error) {
      console.warn(`Unable to scan ${driveRoot}:`, error)
    }
  }

  console.log('Path of Exile is not installed')
  return null
}

function getKnownPoeInstallPaths(): string[] {
  return POE_DRIVE_LETTERS.flatMap((drive) =>
    POE_INSTALL_PATH_SUFFIXES.map((suffix) => path.win32.join(getDriveRoot(drive), suffix))
  )
}

function getDriveRoot(drive: string): string {
  return `${drive}:\\`
}

function findPoeInstallPathInFirstLevelDirectory(
  driveRoot: string,
  directoryName: string,
  execute: string
): string | null {
  for (const childPath of POE_FAST_SCAN_CHILD_PATHS) {
    const installPath = path.win32.join(driveRoot, directoryName, childPath)
    if (isPoeInstallPath(installPath, execute)) {
      return installPath
    }
  }

  return null
}

function isPoeInstallPath(installPath: string, execute: string): boolean {
  return fs.existsSync(path.win32.join(installPath, execute))
}

function readCachedPoeInstallPath(execute: string): string | null {
  try {
    const config = JSON.parse(fs.readFileSync(getPoeInstallPathConfigPath(), 'utf-8'))
    if (typeof config.installPath !== 'string') {
      return null
    }

    if (isPoeInstallPath(config.installPath, execute)) {
      return config.installPath
    }

    console.warn('Cached Path of Exile install path is invalid:', config.installPath)
  } catch (error) {
    if (error && typeof error === 'object' && 'code' in error && error.code === 'ENOENT') {
      return null
    }

    console.warn('Unable to read Path of Exile install path config:', error)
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

async function selectPoeInstallPath(win: BrowserWindow, execute: string): Promise<string | null> {
  const result = await dialog.showOpenDialog(win, {
    properties: ['openFile'],
    filters: [{ name: 'Path of Exile 실행 파일', extensions: ['exe'] }],
    title: 'Path of Exile 실행 파일 선택',
    buttonLabel: '선택',
    defaultPath: path.win32.join('C:\\Kakaogames\\Path of Exile', execute)
  })

  const selectedPath = (result.filePaths && result.filePaths[0]) || ''
  if (result.canceled || selectedPath === '') {
    return null
  }

  const selectedFileName = path.win32.basename(selectedPath).toLowerCase()
  if (selectedFileName !== execute.toLowerCase()) {
    await dialog.showMessageBox(win, {
      type: 'error',
      title: 'Path of Exile',
      message: `${execute} 파일을 선택해주세요.`
    })
    return null
  }

  const installPath = path.win32.dirname(selectedPath)
  if (!isPoeInstallPath(installPath, execute)) {
    await dialog.showMessageBox(win, {
      type: 'error',
      title: 'Path of Exile',
      message: '선택한 실행 파일을 확인할 수 없습니다.'
    })
    return null
  }

  try {
    saveCachedPoeInstallPath(installPath)
    console.log('Saved Path of Exile install path:', installPath)
  } catch (error) {
    console.warn('Unable to save Path of Exile install path config:', error)
  }

  return installPath
}

async function poeSetup(win: BrowserWindow): Promise<void> {
  const url = 'https://poe.gdn.gamecdn.net/kg_live/Game/poe/Install/PathOfExile_Setup.exe'

  const targetDir = app.getPath('temp')
  console.log('Target Directory:', targetDir)

  if (!fs.existsSync(targetDir)) {
    fs.mkdirSync(targetDir, { recursive: true })
  }

  try {
    await download(win, url, {
      directory: targetDir,
      filename: 'PathOfExile_Setup.exe'
    })

    const setupPath = path.join(targetDir, 'PathOfExile_Setup.exe')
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
