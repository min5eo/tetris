def main() -> None:
    import uvicorn

    uvicorn.run("tetris.main:app", host="0.0.0.0", port=8000)
