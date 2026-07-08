# poe1-kakao-launcher
이 프로젝트의 원본인 poe2-kakao-launcher를 만들어주신 Dr.Sashimi님께 진심으로 감사의 말씀을 드립니다. 

해당 프로젝트는 Dr.Sashimi님의 앱을 기반으로 Path of Exile 1 (카카오 버전)을 스팀덱에서 실행할 수 있도록 수정한 버전입니다.

스팀덱에 1을 플레이 하겠다는 집념으로 바이브코딩 총동원해서 노력하는 개발 개초보입니다...

> **(v0.2.0 이상) POE2도 지원합니다!** Releases에서 `poe2-kakao-launcher-...-setup.exe`를 받아
> 아래와 똑같은 방법으로 스팀에 추가하면 POE2용 런처가 됩니다. 하나의 코드로 POE1/POE2 두
> 설치파일을 만드는 구조이고, 게임이 다른 스팀 항목(프리픽스)에 이미 설치되어 있으면
> 자동으로 찾아서 사용합니다. (POE2 빌드는 자동 업데이트 미지원 — 새 버전은 Releases에서 받아
> 바로가기 대상만 교체하세요)

## 설치방법

1.스팀덱을 데스크탑 모드로 전환하세요.

2.Firefox, 크롬 등의 웹브라우저로 **Releases 페이지**에서 최신 버전의 설치파일을 받으세요. (링크는 본인 Github에 맞게 수정해주세요)

3.데스크탑 모드의 Steam을 실행하고, 다운받은 설치파일을 "Steam 외부게임 추가" 기능으로 추가하세요.

4.추가한 게임의 호환성 모드를 **Proton 9.0 이상 (혹은 GE-Proton 9.x)**로 변경하세요.

5.추가한 게임을 실행하면 런처 설치가 자동으로 진행되고, 설치가 끝나면 런처(POE 홈페이지)가 실행됩니다.

6.**(v0.1.14 이상)** 여기서 끝입니다! 이후에는 방금 추가한 게임을 그대로 실행하기만 하면 됩니다. 설치파일이 이미 설치된 런처를 감지하면 재설치 대신 런처를 바로 실행해주기 때문에, compatdata (랜덤숫자) 폴더를 찾아 대상/시작 위치를 수정하는 과정이 **더 이상 필요 없습니다.** 스팀덱을 게임 모드로 전환하세요.

<details>
<summary>※ v0.1.13 이하 구버전 수동 설정 방법 (펼치기)</summary>

추가한 게임의 속성 중 다음 부분을 변경하세요.

대상: /home/deck/.local/share/Steam/steamapps/compatdata/(랜덤숫자)/pfx/drive_c/POE1Launcher/poe1-kakao-launcher.exe

시작 위치: /home/deck/.local/share/Steam/steamapps/compatdata/(랜덤숫자)/pfx/drive_c/POE1Launcher/

※ 참고: 랜덤숫자는 덱마다 다르니 최근 수정된 날짜 기준으로 정렬해서 찾으면 편합니다. POE1Launcher 같은 폴더명은 실제 설치된 경로를 직접 확인하고 수정해주세요.

</details>

7.방금 추가한 Path of Exile을 실행하세요.

8.동일하게 POE 홈페이지가 표시되면 로그인을 실행하고 웹페이지에서 게임을 실행하세요.

9.실행 시, "설치 프로그램"이 표시되면 경로 건드리지 않고 그대로 설치 후, 다시 게임을 실행해 주세요.

10.실행 시, "어떤 클라이언트로 실행할까요?" 가 표시되면 첫번째 "PathOfExile_x64_KG.exe" 로 실행해주세요.

## 유의사항

- 런처 업데이트는 실행 중 자동으로 진행됩니다(electron-updater). 새 설치파일을 다시 받을 필요가 없습니다.
- 런처를 강제로 재설치하고 싶다면, 데스크탑 모드에서 `~/.local/share/Steam/steamapps/compatdata/(랜덤숫자)/pfx/drive_c/POE1Launcher` 폴더를 삭제한 뒤 게임을 다시 실행하면 설치가 다시 진행됩니다.
- 지정 PC가 걸려있으면 런쳐 실행이 안됩니다. 우회수단 발견 전까진 지정 PC 자체를 꺼주세요.
- 다음게임 로그인은 되어있는데 게임 시작 버튼이 표시가 안되는 경우가 있습니다. 이럴땐 POE 로고를 터치하여 새로고침 하다보면 됩니다.
- 실행시 "어떤 클라이언트로 실행할까요?" 질문에서 글로벌 버전은 서울 게이트웨이 하다가 **"버전정보가 맞지 않습니다"** 같은 특수상황에서만 사용하세요. 일반적으로는 글로벌 버전을 쓰실 필요가 없습니다.

## 참고 사이트
- 기본적인 설치 방식은 원본 POE2 런처와 거의 동일합니다. 아래 원본 설치 가이드 게시물을 참고하시되, 모든 'POE2'를 'POE1'으로 바꿔서 생각하시면 됩니다.
원본 설치 가이드 (디시인사이드 스팀덱 갤러리):
- https://gall.dcinside.com/mgallery/board/view/?id=steamdeck&no=131576

## 기타참고링크
- https://gall.dcinside.com/mgallery/board/view/?id=steamdeck&no=130959
- https://gist.github.com/tpdns90321/503f83247d8f1cec8fe70d69730b9f2f
- https://gall.dcinside.com/mgallery/board/view/?id=steamdeck&no=131143
