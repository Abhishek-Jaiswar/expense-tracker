from httpx import AsyncClient

from tests.conftest import USER_PAYLOAD


async def test_register_sets_cookie_and_seeds_categories(client: AsyncClient) -> None:
    response = await client.post("/api/v1/auth/register", json=USER_PAYLOAD)
    assert response.status_code == 201
    body = response.json()
    assert body["email"] == USER_PAYLOAD["email"]
    assert "password" not in body and "hashed_password" not in body
    assert "access_token" in response.cookies

    categories = await client.get("/api/v1/categories")
    assert categories.status_code == 200
    assert len(categories.json()) == 8


async def test_register_duplicate_email_is_case_insensitive(client: AsyncClient) -> None:
    await client.post("/api/v1/auth/register", json=USER_PAYLOAD)
    dup = {**USER_PAYLOAD, "email": USER_PAYLOAD["email"].upper()}
    response = await client.post("/api/v1/auth/register", json=dup)
    assert response.status_code == 409
    assert response.json()["error"]["code"] == "conflict"


async def test_register_rejects_short_password(client: AsyncClient) -> None:
    response = await client.post(
        "/api/v1/auth/register", json={**USER_PAYLOAD, "password": "short"}
    )
    assert response.status_code == 422


async def test_login_logout_flow(client: AsyncClient) -> None:
    await client.post("/api/v1/auth/register", json=USER_PAYLOAD)
    await client.post("/api/v1/auth/logout")
    client.cookies.clear()
    assert (await client.get("/api/v1/auth/me")).status_code == 401

    bad = await client.post(
        "/api/v1/auth/login", json={"email": USER_PAYLOAD["email"], "password": "wrong-password"}
    )
    assert bad.status_code == 401

    good = await client.post(
        "/api/v1/auth/login",
        json={"email": USER_PAYLOAD["email"], "password": USER_PAYLOAD["password"]},
    )
    assert good.status_code == 200
    me = await client.get("/api/v1/auth/me")
    assert me.json()["full_name"] == USER_PAYLOAD["full_name"]


async def test_bearer_token_header_works(client: AsyncClient) -> None:
    response = await client.post("/api/v1/auth/register", json=USER_PAYLOAD)
    token = response.cookies["access_token"]
    client.cookies.clear()
    me = await client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert me.status_code == 200


async def test_invalid_token_rejected(client: AsyncClient) -> None:
    me = await client.get("/api/v1/auth/me", headers={"Authorization": "Bearer not-a-jwt"})
    assert me.status_code == 401


async def test_update_profile(auth_client: AsyncClient) -> None:
    response = await auth_client.patch("/api/v1/auth/me", json={"currency": "INR"})
    assert response.status_code == 200
    assert response.json()["currency"] == "INR"
