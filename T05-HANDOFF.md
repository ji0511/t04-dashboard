# T05 AI A 인수인계 문서

## 1. 목표
환율 조회 실패 시 마지막 정상 환율 데이터를 유지하고, 데이터가 오래되었음을 별도 안내 영역으로 표시한다.

## 2. 현재 상태
- 프로젝트: T04 Dashboard
- 작업 브랜치: `t05-handoff`
- 기준 커밋: `78dab1b`
- AI A 작업 완료 커밋: `15446ba`
- 원격 저장소: `https://github.com/ji0511/t04-dashboard`
- 주요 수정 파일:
  - `src/App.jsx`
  - `src/App.css`
- 추가 문서: `T05-BASELINE.md`
- stale 안내 영역과 마지막 정상 조회 시각 표시 구현
- 정상 조회 성공 시 이전 오류 메시지 제거 구현

## 3. 실행 명령
새 작업 디렉터리에서 실행:

```powershell
git clone -b t05-handoff https://github.com/ji0511/t04-dashboard.git
cd t04-dashboard
npm ci
npm.cmd run lint
npm.cmd run build
npm.cmd run dev
```

주의:
- `.env`는 Git에 포함되지 않는다.
- 실제 Supabase 연결이 필요한 경우 로컬 `.env`에 다음 환경변수를 설정해야 한다.
  - `VITE_SUPABASE_URL`
  - `VITE_SUPABASE_PUBLISHABLE_KEY`
- 실제 키 값은 인수인계 문서에 기록하지 않는다.

## 4. 통과한 검사
AI A 작업 후 실제 실행 기록:
- `npm.cmd run build`: 성공
- `npm.cmd run lint`: 오류 0개, 경고 1개
- `git diff --check`: 오류 없음

Lint 경고:
- `src/App.jsx` 101행
- `react(set-state-in-effect)`
- 초기 useEffect에서 `loadLatestReading()`을 호출하는 기존 코드 관련 경고

주의: T05 고정 검사 10개는 전체 실행 결과가 아직 확인되지 않았다.

## 5. 남은 문제
- 고정 검사 10개 실제 실행 및 결과 기록
- AI A 실제 작업 시간 및 요청·도구 호출 수 확인
- 새 작업 디렉터리 재현 확인
- 인수인계 문서와 저장소 버전 ID 대조
- AI B 작업 및 비교 진행

## 6. 다음 작업
1. 고정 검사 10개를 실행한다.
2. 결과를 기록한다.
3. 새 작업 디렉터리에서 실행 명령을 재현한다.
4. 저장소 버전 ID를 확인한다.
5. AI B에게 저장소와 본 인수인계 문서만 제공한다.
6. AI B가 동일한 검사 10개를 실행하도록 한다.

## 7. 변경 금지 범위
- `T05-BASELINE.md`에 정의한 검사 10개와 사용량 상한을 변경하지 않는다.
- 검사 조건을 AI A와 AI B에 동일하게 적용한다.
- 기존 정상 환율 데이터 유지 기능을 훼손하지 않는다.
- 실제 환율 데이터와 합성 Fixture 테스트 데이터를 혼합하지 않는다.
- `.env` 및 비밀 키를 Git에 커밋하거나 외부에 공개하지 않는다.
- AI A의 기존 작업 커밋을 임의로 수정하거나 삭제하지 않는다.