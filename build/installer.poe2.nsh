!include "FileFunc.nsh"

; POE2 빌드용 설치 스크립트. 동작은 installer.nsh(POE1)와 동일하고
; 설치 경로(C:\POE2Launcher)와 실행 파일 이름만 다르다.
!macro preInit
  IfSilent poe2StubDone
  ${GetParameters} $R0
  ClearErrors
  ${GetOptions} $R0 "--updated" $R1
  IfErrors 0 poe2StubDone
  SetRegView 64
  ReadRegStr $R2 HKCU "${INSTALL_REGISTRY_KEY}" InstallLocation
  StrCmp $R2 "" 0 +2
    StrCpy $R2 "C:\POE2Launcher"
  IfFileExists "$R2\poe2-kakao-launcher.exe" 0 poe2StubDone
  SetOutPath "$R2"
  Exec '"$R2\poe2-kakao-launcher.exe"'
  Quit
poe2StubDone:

  SetRegView 64
  WriteRegExpandStr HKLM "${INSTALL_REGISTRY_KEY}" InstallLocation "C:\POE2Launcher"
  WriteRegExpandStr HKCU "${INSTALL_REGISTRY_KEY}" InstallLocation "C:\POE2Launcher"
  SetRegView 32
  WriteRegExpandStr HKLM "${INSTALL_REGISTRY_KEY}" InstallLocation "C:\POE2Launcher"
  WriteRegExpandStr HKCU "${INSTALL_REGISTRY_KEY}" InstallLocation "C:\POE2Launcher"
!macroend

!macro customCheckAppRunning
  DetailPrint "Closing running instance if any..."
  nsExec::Exec 'taskkill /F /IM "${APP_EXECUTABLE_FILENAME}" /T'
  Pop $R9
  Sleep 1000
!macroend
