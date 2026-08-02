import pytest
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def test_health_endpoint():
    response = client.get("/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "ok"

def test_detect_duplicate_schema():
    payload = {
        "description": "Large pothole on main road causing traffic",
        "category": "roads",
        "latitude": 16.506,
        "longitude": 80.648
    }
    response = client.post("/detect-duplicate", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert "isDuplicate" in data
    assert "duplicateStatus" in data
    assert "confidence" in data
