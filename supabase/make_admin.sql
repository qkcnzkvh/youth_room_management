-- 첫 마스터(관리자) 지정: 앱에서 먼저 가입한 뒤, 아래 '이름'을 본인 이름으로 바꿔 SQL 편집기에서 실행한다.
update public.profiles
   set role = 'admin', status = 'approved'
 where name = '김새봄';