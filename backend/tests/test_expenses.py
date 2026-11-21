from typing import Any

from httpx import AsyncClient

from tests.conftest import USER_PAYLOAD


async def _first_category_id(client: AsyncClient) -> int:
    categories = (await client.get("/api/v1/categories")).json()
    return int(categories[0]["id"])


async def _create_expense(client: AsyncClient, **overrides: Any) -> dict[str, Any]:
    payload = {"amount": "12.50", "description": "Lunch", "spent_on": "2026-11-10", **overrides}
    response = await client.post("/api/v1/expenses", json=payload)
    assert response.status_code == 201, response.text
    data: dict[str, Any] = response.json()
    return data


async def test_requires_auth(client: AsyncClient) -> None:
    assert (await client.get("/api/v1/expenses")).status_code == 401


async def test_crud_cycle(auth_client: AsyncClient) -> None:
    cat_id = await _first_category_id(auth_client)
    created = await _create_expense(auth_client, category_id=cat_id)
    assert created["amount"] == "12.50"  # Decimal serialised as an exact string
    assert created["category"]["id"] == cat_id

    updated = await auth_client.patch(
        f"/api/v1/expenses/{created['id']}", json={"amount": "20.00", "category_id": None}
    )
    assert updated.status_code == 200
    assert updated.json()["amount"] == "20.00"
    assert updated.json()["category"] is None

    deleted = await auth_client.delete(f"/api/v1/expenses/{created['id']}")
    assert deleted.status_code == 204
    assert (await auth_client.get(f"/api/v1/expenses/{created['id']}")).status_code == 404


async def test_rejects_non_positive_amount(auth_client: AsyncClient) -> None:
    response = await auth_client.post(
        "/api/v1/expenses", json={"amount": "0", "description": "x", "spent_on": "2026-11-01"}
    )
    assert response.status_code == 422


async def test_filters_and_pagination(auth_client: AsyncClient) -> None:
    await _create_expense(auth_client, description="Coffee", spent_on="2026-10-01")
    await _create_expense(auth_client, description="Coffee beans", spent_on="2026-11-01")
    await _create_expense(auth_client, description="Taxi", spent_on="2026-11-02")

    page = (await auth_client.get("/api/v1/expenses", params={"limit": 2})).json()
    assert page["total"] == 3 and len(page["items"]) == 2
    assert page["items"][0]["description"] == "Taxi"  # newest first

    search = (await auth_client.get("/api/v1/expenses", params={"search": "coffee"})).json()
    assert search["total"] == 2

    dated = (await auth_client.get("/api/v1/expenses", params={"date_from": "2026-11-01"})).json()
    assert dated["total"] == 2


async def test_users_cannot_see_each_others_data(auth_client: AsyncClient) -> None:
    """IDOR protection: user B must get 404 (not 403, which would confirm the id exists)."""
    expense = await _create_expense(auth_client)
    auth_client.cookies.clear()
    await auth_client.post(
        "/api/v1/auth/register", json={**USER_PAYLOAD, "email": "mallory@example.com"}
    )
    assert (await auth_client.get(f"/api/v1/expenses/{expense['id']}")).status_code == 404
    assert (await auth_client.get("/api/v1/expenses")).json()["total"] == 0


async def test_summary(auth_client: AsyncClient) -> None:
    cat_id = await _first_category_id(auth_client)
    await _create_expense(auth_client, amount="10.10", category_id=cat_id, spent_on="2026-10-05")
    await _create_expense(auth_client, amount="0.20", category_id=cat_id, spent_on="2026-11-05")
    await _create_expense(auth_client, amount="5.00", spent_on="2026-11-06")

    response = await auth_client.get(
        "/api/v1/expenses/summary", params={"date_from": "2026-10-01", "date_to": "2026-11-30"}
    )
    assert response.status_code == 200
    data = response.json()
    assert data["total"] == "15.30"  # exact, no float rounding errors
    assert data["count"] == 3
    assert [m["month"] for m in data["by_month"]] == ["2026-10", "2026-11"]
    assert data["by_category"][0]["total"] == "10.30"
    assert any(c["name"] == "Uncategorised" for c in data["by_category"])


async def test_deleting_category_keeps_expenses(auth_client: AsyncClient) -> None:
    cat_id = await _first_category_id(auth_client)
    expense = await _create_expense(auth_client, category_id=cat_id)
    assert (await auth_client.delete(f"/api/v1/categories/{cat_id}")).status_code == 204
    reloaded = (await auth_client.get(f"/api/v1/expenses/{expense['id']}")).json()
    assert reloaded["category"] is None


async def test_duplicate_category_name_conflicts(auth_client: AsyncClient) -> None:
    response = await auth_client.post("/api/v1/categories", json={"name": "Transport"})
    assert response.status_code == 409
