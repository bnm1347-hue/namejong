# 초록하루

권역(지역)별로 무엇을 언제 심으면 좋은지 알려 주고, 직접 심은 작물과 수확 시기를 정리해 주는 텃밭 달력 웹앱입니다.

- 주소: https://bnm1347-hue.github.io/namejong/
- 날씨는 서버 api(`api/weather`)를 통해 불러오며, GitHub Pages처럼 서버가 없는 정적 호스팅에서는 날씨만 빠지고 권역 기준 일정·검색·정렬·직접 심기·수확 정리는 그대로 동작합니다.
- 설치 없이 브라우저에서 바로 열립니다. 고른 지역과 심은 작물은 브라우저(localStorage)에 저장됩니다.

## AI 텃밭 상담 (말하기 버튼)

오른쪽 아래 말하기 버튼을 누르면 **화면을 넘기지 않고** 지금 보던 탭 위에 작은 말풍선이 열립니다.
말이 끝나면 바로 물어보고, 답(요약 + 할 일 2~3개)을 그 자리에서 보여 주고 읽어 줍니다. 텃밭·농사뿐 아니라
일상 질문(요리·건강·상식)도 답합니다. 사진까지 붙여 정밀하게 볼 때는 말풍선 아래 「📷 사진 붙여 물어보기」로
전체 화면(`#photoSheet`)을 엽니다.

- Gemini 키는 앱에 넣지 않습니다. Cloudflare Worker `chorokharu-advisor`가 키를 쥐고 중계합니다.
  - 주소: `https://chorokharu-advisor.bnm1347-hue.workers.dev` — `GET /health`, `POST /advise`
  - 무료 한도 보호: Worker 안에서 하루 호출 수를 세고(KV `AI_LIMITS`), 같은 질문·사진은 6시간 재사용,
    기본 모델 `gemini-3.5-flash-lite`(실패 시 `gemini-3.1-flash-lite`).
  - 출처(CORS)는 `https://bnm1347-hue.github.io`·`localhost`만 허용.
- 피클 미니앱은 페이지가 바깥 네트워크로 나갈 수 없어, 앱 뒤에 붙은 다리 `POST api/advise`(`app.py`)를 거칩니다.
  그 다리는 받은 사진·질문을 Worker로 그대로 넘기고 답만 돌려주며 아무것도 저장하지 않습니다.
  (미니앱 요청 본문 제한 192KB 아래로 들어가게 사진은 긴 변 1024→800→640→520px 순서로 줄여 보냅니다.)
- 실패·하루 한도(429)·오프라인이면 그 자리에서 안내하고, 기존 「증상으로 직접 찾아보기」(22종 자가진단)를 그대로 쓸 수 있습니다.

### Worker 다시 배포하기 (노드 없이)

```bash
set -a; . work-tmp/blogrank-worker/.deploy.env; set +a    # CF_TOKEN, CF_ACCOUNT
curl -s -X PUT "https://api.cloudflare.com/client/v4/accounts/$CF_ACCOUNT/workers/scripts/chorokharu-advisor" \
  -H "Authorization: Bearer $CF_TOKEN" \
  -F "metadata=@work-tmp/ai-advisor/cf-meta.json;type=application/json" \
  -F "index.js=@work-tmp/ai-advisor/worker/index.js;type=application/javascript+module"
```

시크릿(GEMINI_API_KEY)은 `PUT /workers/scripts/chorokharu-advisor/secrets` 로만 넣습니다(저장소·앱 코드에 두지 않음).
