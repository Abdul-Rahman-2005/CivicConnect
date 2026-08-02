import pytest
from app.utils.haversine import haversine_distance, calculate_distance_score

def test_haversine_same_point():
    d = haversine_distance(16.506, 80.648, 16.506, 80.648)
    assert round(d, 2) == 0.0
    score = calculate_distance_score(d, max_radius=200.0)
    assert score == 1.0

def test_haversine_known_distance():
    # Approx 111km per degree latitude
    d = haversine_distance(16.0, 80.0, 16.0009, 80.0)  # ~100m
    assert 90 <= d <= 110
    score = calculate_distance_score(d, max_radius=200.0)
    assert 0.70 <= score <= 0.80

def test_distance_score_decay():
    assert calculate_distance_score(0, 200) == 1.0
    assert 0.98 <= calculate_distance_score(5, 200) <= 0.995
    assert 0.94 <= calculate_distance_score(20, 200) <= 0.96
    assert 0.74 <= calculate_distance_score(100, 200) <= 0.76
    assert calculate_distance_score(200, 200) == 0.50
    assert calculate_distance_score(250, 200) == 0.0
