# 공간 비품 관리

공간을 일러스트로 보여주고, 칸을 눌러 비품 재고를 함께 관리하는 웹앱입니다. (React + Vite + Supabase)

- 일러스트와 클릭 영역(`<polygon>`)은 같은 좌표계의 별도 레이어입니다. 이미지를 바꿔도 "영역 편집 모드"(개발 서버)로 영역만 다시 맞추면 됩니다.
- 로그인은 이름 + 숫자 4자리, 관리자(마스터)가 승인합니다. 권한은 Supabase RLS로 DB에서 검증합니다.
- 이 저장소에는 **예시 구조만** 있습니다. 실제 공간 도면·이름은 비공개 `private/` 폴더(저장소에 포함되지 않음)에 두면 우선 사용됩니다.

## 실행

```bash
npm install
cp .env.example .env.local   # Supabase URL / anon key 입력 (없으면 예시 데이터로 동작)
npm run dev
```

## Supabase 설정 (SQL Editor에서 순서대로)

1. `supabase/schema.sql` → 2. `supabase/functions.sql` → 3. `supabase/seed.sample.sql`(또는 본인 공간 목록) → 4. `supabase/rls.sql`
2. Authentication → Email → **Confirm email 끄기**
3. 앱에서 가입 후 `supabase/make_admin.sql`로 첫 마스터 지정

`supabase/rls_dev_temp.sql`은 로그인 도입 전 개발용 임시 권한이므로 사용하지 않습니다.

## 비공개 파일 (`private/`)

`private/room.svg`, `private/hotspots.js`가 모두 있으면 예시 대신 사용됩니다. 앱 이름은 `.env.local`의 `VITE_APP_TITLE`로 바꿉니다.
