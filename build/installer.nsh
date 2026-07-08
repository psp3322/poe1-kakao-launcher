!include "FileFunc.nsh"

; 설치파일을 스팀 바로가기 그대로 다시 실행하면, 이미 설치된 런처를 감지해서
; 재설치 대신 런처를 바로 실행한다. 스팀덱에서 compatdata (랜덤숫자) 폴더를 찾아
; 대상/시작 위치를 수정하는 수작업을 없애기 위한 처리다.
; 반드시 preInit(온갖 검사보다 앞) 단계에서 처리해야 설치기의 "앱 실행 중"
; 검사에 걸리지 않는다.
; 예외: electron-updater 자동 업데이트는 --updated 인자(또는 /S 무음 설치)로
; 설치파일을 실행하므로, 이 경우에는 반드시 설치를 그대로 진행해야 한다.
; (그렇지 않으면 업데이트가 영원히 적용되지 않는 무한 루프에 빠진다)
!macro preInit
  IfSilent poe1StubDone
  ${GetParameters} $R0
  ClearErrors
  ${GetOptions} $R0 "--updated" $R1
  IfErrors 0 poe1StubDone
  SetRegView 64
  ReadRegStr $R2 HKCU "${INSTALL_REGISTRY_KEY}" InstallLocation
  StrCmp $R2 "" 0 +2
    StrCpy $R2 "C:\POE1Launcher"
  IfFileExists "$R2\poe1-kakao-launcher.exe" 0 poe1StubDone
  SetOutPath "$R2"
  Exec '"$R2\poe1-kakao-launcher.exe"'
  Quit
poe1StubDone:

  SetRegView 64
  WriteRegExpandStr HKLM "${INSTALL_REGISTRY_KEY}" InstallLocation "C:\POE1Launcher"
  WriteRegExpandStr HKCU "${INSTALL_REGISTRY_KEY}" InstallLocation "C:\POE1Launcher"
  SetRegView 32
  WriteRegExpandStr HKLM "${INSTALL_REGISTRY_KEY}" InstallLocation "C:\POE1Launcher"
  WriteRegExpandStr HKCU "${INSTALL_REGISTRY_KEY}" InstallLocation "C:\POE1Launcher"
!macroend

; electron-builder 기본 "앱 실행 중" 검사는 nsProcess 플러그인으로 프로세스를
; 찾고 죽이는데, Wine/Proton(스팀덱)에서 종료가 실패하면 "cannot be closed"
; 재시도 대화상자에 갇힌다 (게임 모드에선 보이지도 않음). Wine에도 있는
; taskkill 로 조용히 종료만 시도하고 절대 블로킹하지 않게 교체한다.
!macro customCheckAppRunning
  DetailPrint "Closing running instance if any..."
  nsExec::Exec 'taskkill /F /IM "${APP_EXECUTABLE_FILENAME}" /T'
  Pop $R9
  Sleep 1000
!macroend
