# 라벨 인식 Worker (Cloudflare Workers AI)

위스키 다이어리에서 라벨 사진을 보내면 AI(`@cf/meta/llama-3.2-11b-vision-instruct`)가 라벨 글자를 읽어 돌려줍니다.
앱은 읽은 영문 이름으로 위스키 정보 목록을 찾아 정보와 최저가를 채웁니다. 사진은 저장하지 않습니다.

## 만드는 순서 (Cloudflare 대시보드, 한 번만)
1. dash.cloudflare.com 에 로그인합니다.
2. **Workers & Pages → Create → Worker**, 이름 `whisky-label` → Deploy → **Edit code**에 `index.js` 내용을 통째로 붙여 넣고 Deploy.
3. Worker의 **Settings → Bindings → Add → Workers AI**, 변수 이름 `AI`.
4. **Storage & Databases → KV**에서 네임스페이스를 하나 만들고(예 `whisky-limits`), Worker의 **Bindings → Add → KV namespace**, 변수 이름 `LIMITS`로 연결.
5. **Settings → Variables and Secrets → Add**, 종류 Secret, 이름 `CLUB_KEY`, 값은 취미반 비밀번호.
6. 모델 사용 조건(Meta Llama 3.2 라이선스·사용 정책)을 읽고 동의하면, 브라우저에서
   `https://whisky-label.<내 계정>.workers.dev/agree?key=<취미반 비밀번호>` 를 한 번 엽니다. `{"ok":true}`가 나오면 끝.
   조건은 https://developers.cloudflare.com/workers-ai/models/llama-3.2-11b-vision-instruct/ 의 Terms and License 링크에 있어요.
7. Worker 주소를 앱의 `SCAN_URL`에 넣습니다.

## 바꿀 수 있는 값 (Variables, 선택)
- `PER_DAY`: 한 사람(기기)이 하루에 쓸 수 있는 횟수, 기본 20
- `TOTAL_DAY`: 취미반 전체 하루 횟수, 기본 200
- `ORIGINS`: 요청을 받을 앱 주소, 기본 `https://exodusy5351-lgtm.github.io`

## 무료 한도
Workers AI는 무료로 하루 10,000 뉴런까지 씁니다. 응답의 `usage`(입력·출력 토큰)로 사진 한 장이 쓰는 양을 잴 수 있어요.
이 모델 요금표: 입력 100만 토큰당 4,410 뉴런, 출력 100만 토큰당 61,493 뉴런.

## 바꾼 내용 다시 올리기
`index.js`를 고친 뒤에는 Worker를 다시 배포해야 앱에 반영돼요.
- PC에서: 이 `worker` 폴더에서 `npx wrangler deploy` (비밀값 `CLUB_KEY`와 KV 연결은 그대로 남아요)
- 또는 대시보드 **Edit code**에 `index.js`를 통째로 붙여 넣고 Deploy

2026-12-13: 사진에서 병에 남은 양(`fill_percent`, 25% 단위, 술이 안 보이면 null)도 함께 어림해 돌려줘요. 다시 배포하기 전 Worker도 앱과 그대로 같이 동작해요(남은 양만 비어 있음).
