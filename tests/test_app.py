import asyncio

import httpx

from tetris.main import app


async def request(path: str) -> httpx.Response:
    async with httpx.AsyncClient(
        transport=httpx.ASGITransport(app=app), base_url="http://test"
    ) as client:
        return await client.get(path)


def test_homepage_serves_single_page_game():
    response = asyncio.run(request("/"))

    assert response.status_code == 200
    assert "10 × 20" in response.text
    assert 'id="game-board"' in response.text


def test_game_script_is_served():
    response = asyncio.run(request("/static/game.js"))

    assert response.status_code == 200
    assert "localStorage" in response.text


def test_stylesheet_is_served():
    response = asyncio.run(request("/static/style.css"))

    assert response.status_code == 200
    assert ".game-board" in response.text
