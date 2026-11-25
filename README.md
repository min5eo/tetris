# 블록 낙하 (Tetris)

FastAPI가 정적 HTML/CSS/JavaScript SPA를 제공하는 10×20 테트리스 게임입니다.

## 실행

```bash
uv sync
uv run tetris
```

또는 개발 모드로 실행:

```bash
uv run uvicorn tetris.main:app --host 0.0.0.0 --port 8000 --reload
```

브라우저에서 http://localhost:8000 을 여세요.

## 조작

- ← / →: 이동
- ↑ 또는 X: 시계 방향 회전, Z: 반시계 방향 회전
- ↓: 빠르게 낙하
- Space: 즉시 낙하
- P 또는 Esc: 일시정지 / 계속

최고 점수는 브라우저의 localStorage에 저장됩니다.

## 테스트

```bash
uv run pytest -q
```
