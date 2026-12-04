# 청년부실 비품 관리

공간 일러스트에서 칸을 눌러 비품 재고를 함께 관리하는 웹앱입니다.

![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-DB%20%2B%20Auth-3ECF8E?logo=supabase&logoColor=white)

## 주요 기능

| 기능 | 설명 |
|---|---|
| 일러스트 지도 | 공간 그림 위의 칸(`<polygon>`)을 눌러 해당 칸의 비품을 확인·수정 |
| 영역 편집 모드 | 개발 서버에서 클릭 영역만 다시 맞출 수 있음 (이미지를 바꿔도 영역 레이어는 별도) |
| 로그인·승인 | 이름 + 숫자 4자리로 가입, 관리자(마스터)가 승인해야 사용 가능 |
| 권한 검증 | 권한은 화면이 아니라 Supabase RLS(DB 규칙)에서 검증 |

> 이 저장소에는 **예시 구조만** 들어 있습니다. 실제 공간 도면·이름은 비공개 `private/` 폴더에 두며 저장소에 포함되지 않습니다.

## 빠른 시작

```bash
npm install
cp .env.example .env.local   # Supabase URL / anon key 입력 (없으면 예시 데이터로 동작)
npm run dev
```

| 명령 | 용도 |
|---|---|
| `npm run dev` | 개발 서버 |
| `npm run build` | 배포용 빌드 |
| `npm run preview` | 빌드 결과 미리보기 |

## Supabase 설정

SQL Editor에서 아래 순서대로 실행합니다.

1. `supabase/schema.sql` : 테이블
2. `supabase/functions.sql` : 함수
3. `supabase/seed.sample.sql` : 예시 데이터 (또는 본인 공간 목록)
4. `supabase/rls.sql` : 권한 규칙

그다음 두 가지를 합니다.

- Authentication → Email → **Confirm email 끄기**
- 앱에서 가입한 뒤 `supabase/make_admin.sql` 로 첫 마스터 지정

> `supabase/rls_dev_temp.sql` 은 로그인 도입 전 개발용 임시 권한입니다. 사용하지 마세요.

## 비공개 파일 (`private/`)

| 파일 | 역할 |
|---|---|
| `private/room.svg` | 실제 공간 일러스트 |
| `private/hotspots.js` | 클릭 영역 좌표 |

두 파일이 모두 있으면 예시 대신 사용됩니다. 앱 이름은 `.env.local` 의 `VITE_APP_TITLE` 로 바꿉니다.

## 폴더 구조

```
src/        React 화면·로직
public/     아이콘 등 정적 파일
supabase/   DB 스키마·함수·권한(RLS)·예시 데이터 SQL
private/    실제 도면·데이터 (저장소 제외)
```
