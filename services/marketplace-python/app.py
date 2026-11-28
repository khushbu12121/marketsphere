from fastapi import FastAPI
from pydantic import BaseModel, Field
from typing import List

app = FastAPI(
    title="MarketSphere Python Services",
    description="Pricing engine and product recommendation service",
    version="1.0.0",
)


class PricingRequest(BaseModel):
    price: float = Field(gt=0)
    discount_percent: float = Field(default=0, ge=0, le=100)
    commission_percent: float = Field(default=10, ge=0, le=100)


class RecommendationRequest(BaseModel):
    viewed_categories: List[str] = Field(default_factory=list)
    purchased_categories: List[str] = Field(default_factory=list)
    limit: int = Field(default=5, ge=1, le=20)


PRODUCTS = [
    {"id": 1, "name": "Wireless Headphones", "category": "Electronics", "price": 1999},
    {"id": 2, "name": "Smart Watch", "category": "Electronics", "price": 2999},
    {"id": 3, "name": "Running Shoes", "category": "Fashion", "price": 1499},
    {"id": 4, "name": "Cotton T-Shirt", "category": "Fashion", "price": 599},
    {"id": 5, "name": "Coffee Maker", "category": "Home", "price": 2499},
    {"id": 6, "name": "Desk Lamp", "category": "Home", "price": 899},
    {"id": 7, "name": "Laptop Stand", "category": "Electronics", "price": 999},
    {"id": 8, "name": "Backpack", "category": "Fashion", "price": 1299},
]


@app.get("/health")
def health():
    return {"success": True, "service": "MarketSphere Python Services"}


@app.post("/pricing/calculate")
def calculate_pricing(payload: PricingRequest):
    discount_amount = payload.price * payload.discount_percent / 100
    final_price = payload.price - discount_amount
    commission = final_price * payload.commission_percent / 100
    seller_amount = final_price - commission

    return {
        "original_price": round(payload.price, 2),
        "discount_amount": round(discount_amount, 2),
        "final_price": round(final_price, 2),
        "commission_percent": payload.commission_percent,
        "commission_amount": round(commission, 2),
        "seller_amount": round(seller_amount, 2),
    }


@app.post("/recommendations")
def recommend_products(payload: RecommendationRequest):
    user_categories = set(
        payload.viewed_categories + payload.purchased_categories
    )

    if not user_categories:
        recommendations = PRODUCTS[:payload.limit]
        reason = "Popular products recommended because no user history is available."
    else:
        matching = [
            product for product in PRODUCTS
            if product["category"] in user_categories
        ]

        other_products = [
            product for product in PRODUCTS
            if product["category"] not in user_categories
        ]

        recommendations = (matching + other_products)[:payload.limit]
        reason = "Recommendations based on viewed and purchased categories."

    return {
        "success": True,
        "reason": reason,
        "recommendations": recommendations,
    }