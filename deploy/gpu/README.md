# 캡처 줄 읽기 GPU 서버

Budger가 카드 이용내역 캡처를 읽을 때, 폰 글자 인식이 나눈 **줄 조각**(가게 이름 칸 + 왼쪽 업종 아이콘, 날짜·카드 번호 줄은 폰에서 하얗게 지움)을 이 서버에서 다시 읽어 서로 맞춰 봐요.

- `/ocr` PaddleOCR-VL(0.9B): 가게 이름 글자
- `/vlm` Qwen(4B): 가게 이름 + 업종 아이콘
- 서버가 꺼져 있으면 앱은 폰에서 읽은 그대로 써요. 이미지를 외부 AI(Gemini 등)로 보내지 않아요.
- 서버는 아무것도 저장하지 않아요(vLLM 기본, 요청 로그에 이미지 안 남김).

2026-12-20 실제 캡처 5장(50줄) 비교: 가게 이름 PaddleOCR-VL 45/50, Qwen3-VL-4B 42/50(업종 아이콘 16/19), 웹 글자 인식 27/50. 셋을 맞춰 보면 46/50, 자동 46줄 중 틀린 2줄은 줄바꿈 꼬리('.CO' vs '.COM')뿐.

## 1. 띄우기 (NVIDIA 드라이버 + Docker + nvidia-container-toolkit)

```bash
cp .env.example .env    # LOCAL_AI_KEY 바꾸기, GPU에 맞게 모델 고르기
docker compose up -d
curl -s localhost:8080/vlm/v1/models -H "authorization: Bearer $(grep LOCAL_AI_KEY .env | cut -d= -f2)"
```

| GPU | 올릴 것 | 캡처 한 장(10줄) 예상 |
|---|---|---|
| RTX 5090 32GB | PaddleOCR-VL + Qwen3-VL-4B (또는 Qwen3-VL-8B) | 1초 안팎 |
| RTX 4090 24GB | PaddleOCR-VL + Qwen3-VL-4B | 1~1.5초 |
| RTX 4060 8GB | PaddleOCR-VL + Qwen3-VL-4B-Instruct-FP8 | 2~3초 |

(예상치. CPU에서 잰 값은 줄당 Paddle 1.6초·Qwen 4B 7초)

## 2. 밖에서 부를 주소 (포트 안 열기)

둘 중 하나:
- **Tailscale Funnel**(도메인 없어도 됨): `tailscale funnel --bg 8080` → `https://<기기>.<tailnet>.ts.net`
- **Cloudflare Tunnel**(도메인 있을 때): `cloudflared tunnel --url http://localhost:8080` 또는 이름 있는 터널로 `vlm.내도메인`

## 3. Vercel 환경변수 (budger 프로젝트)

```
LOCAL_OCR_URL = https://<주소>/ocr/v1
LOCAL_VLM_URL = https://<주소>/vlm/v1
LOCAL_AI_KEY  = (.env와 같은 값)
LOCAL_OCR_MODEL = paddleocr-vl
LOCAL_VLM_MODEL = budger-vlm
```

넣고 다시 배포하면 켜져요. `LOCAL_AI_URL`은 넣지 마세요: 그건 분류·질문까지 이 서버로 돌리는 옛 자리예요. 가게 업종 분류는 작은 모델이 약해서(25곳 중 최대 13) 지금처럼 Gemini에 가게 이름 글자만 보내요.
서버가 꺼져 있으면 첫 줄에서 8초 안에 포기하고 폰 결과를 써요(앱은 10분 동안 다시 안 불러요).
