!include "FileFunc.nsh"

!macro preInit
  SetRegView 64
  WriteRegExpandStr HKLM "${INSTALL_REGISTRY_KEY}" InstallLocation "C:\POE1Launcher"
  WriteRegExpandStr HKCU "${INSTALL_REGISTRY_KEY}" InstallLocation "C:\POE1Launcher"
  SetRegView 32
  WriteRegExpandStr HKLM "${INSTALL_REGISTRY_KEY}" InstallLocation "C:\POE1Launcher"
  WriteRegExpandStr HKCU "${INSTALL_REGISTRY_KEY}" InstallLocation "C:\POE1Launcher"
!macroend

; 설치파일을 스팀 바로가기 그대로 다시 실행하면, 이미 설치된 런처를 감지해서
; 재설치 대신 런처를 바로 실행한다. 스팀덱에서 compatdata (랜덤숫자) 폴더를 찾아
; 대상/시작 위치를 수정하는 수작업을 없애기 위한 처리다.
; 예외: electron-updater 자동 업데이트는 --updated 인자(또는 /S 무음 설치)로
; 설치파일을 실행하므로, 이 경우에는 반드시 설치를 그대로 진행해야 한다.
; (그렇지 않으면 업데이트가 영원히 적용되지 않는 무한 루프에 빠진다)
!macro customInit
  IfSilent poe1DoInstall
  ${GetParameters} $R0
  ClearErrors
  ${GetOptions} $R0 "--updated" $R1
  IfErrors 0 poe1DoInstall
  SetRegView 64
  ReadRegStr $R2 HKCU "${INSTALL_REGISTRY_KEY}" InstallLocation
  StrCmp $R2 "" 0 +2
    StrCpy $R2 "C:\POE1Launcher"
  IfFileExists "$R2\poe1-kakao-launcher.exe" 0 poe1DoInstall
  SetOutPath "$R2"
  Exec '"$R2\poe1-kakao-launcher.exe"'
  Quit
poe1DoInstall:
!macroend
