import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from fastapi.testclient import TestClient
from app import app

client = TestClient(app)


# -------------------------
# Health endpoint
# -------------------------

def test_health_endpoint():
    response = client.get("/health")

    assert response.status_code == 200
    assert response.json()["success"] is True
    assert response.json()["service"] == "MarketSphere Python Services"


# -------------------------
# Pricing API
# -------------------------

def test_pricing_calculation():
    response = client.post(
        "/pricing/calculate",
        json={
            "price": 1000,
            "discount_percent": 20,
            "commission_percent": 10,
        },
    )

    assert response.status_code == 200

    data = response.json()

    assert data["original_price"] == 1000
    assert data["discount_amount"] == 200
    assert data["final_price"] == 800
    assert data["commission_amount"] == 80
    assert data["seller_amount"] == 720


def test_pricing_without_discount():
    response = client.post(
        "/pricing/calculate",
        json={"price": 1000},
    )

    assert response.status_code == 200

    data = response.json()

    assert data["final_price"] == 1000
    assert data["discount_amount"] == 0
    assert data["commission_amount"] == 100
    assert data["seller_amount"] == 900


def test_pricing_with_100_percent_discount():
    response = client.post(
        "/pricing/calculate",
        json={
            "price": 1000,
            "discount_percent": 100,
            "commission_percent": 10,
        },
    )

    assert response.status_code == 200

    data = response.json()

    assert data["final_price"] == 0
    assert data["commission_amount"] == 0
    assert data["seller_amount"] == 0


def test_pricing_rejects_zero_price():
    response = client.post(
        "/pricing/calculate",
        json={"price": 0},
    )

    assert response.status_code == 422


def test_pricing_rejects_invalid_discount():
    response = client.post(
        "/pricing/calculate",
        json={
            "price": 1000,
            "discount_percent": 150,
        },
    )

    assert response.status_code == 422


def test_pricing_rejects_negative_commission():
    response = client.post(
        "/pricing/calculate",
        json={
            "price": 1000,
            "commission_percent": -5,
        },
    )

    assert response.status_code == 422


# -------------------------
# Recommendation API
# -------------------------

def test_recommendations_without_user_history():
    response = client.post(
        "/recommendations",
        json={},
    )

    assert response.status_code == 200

    data = response.json()

    assert data["success"] is True
    assert len(data["recommendations"]) == 5
    assert "Popular products" in data["reason"]


def test_recommendations_based_on_category():
    response = client.post(
        "/recommendations",
        json={
            "viewed_categories": ["Electronics"],
            "limit": 5,
        },
    )

    assert response.status_code == 200

    data = response.json()

    assert data["success"] is True

    categories = [
        product["category"]
        for product in data["recommendations"]
    ]

    assert categories[:3] == [
        "Electronics",
        "Electronics",
        "Electronics",
    ]


def test_recommendations_respect_limit():
    response = client.post(
        "/recommendations",
        json={"limit": 3},
    )

    assert response.status_code == 200
    assert len(response.json()["recommendations"]) == 3


def test_recommendations_reject_invalid_limit():
    response = client.post(
        "/recommendations",
        json={"limit": 25},
    )

    assert response.status_code == 422


def test_recommendations_reject_zero_limit():
    response = client.post(
        "/recommendations",
        json={"limit": 0},
    )

    assert response.status_code == 422