import pytest
from app.services.similarity import compute_composite_confidence, evaluate_duplicate_status

def test_composite_confidence_all_high():
    # distance score = 0.97, text = 0.94, img = 0.90
    # 0.30 * 0.97 + 0.35 * 0.94 + 0.35 * 0.90 = 0.291 + 0.329 + 0.315 = 0.935 -> 93.5%
    conf = compute_composite_confidence(0.97, 0.94, True, 0.90, True)
    assert conf == 93.5
    is_dup, status = evaluate_duplicate_status(conf)
    assert is_dup is True
    assert status == "Duplicate"

def test_composite_confidence_possible_duplicate():
    # e.g. 75%
    conf = compute_composite_confidence(0.80, 0.70, True, 0.75, True)
    assert 70.0 <= conf < 85.0
    is_dup, status = evaluate_duplicate_status(conf)
    assert is_dup is False
    assert status == "Possible Duplicate"

def test_composite_confidence_new_issue():
    conf = compute_composite_confidence(0.50, 0.20, True, 0.10, True)
    assert conf < 70.0
    is_dup, status = evaluate_duplicate_status(conf)
    assert is_dup is False
    assert status == "New Issue"

def test_composite_confidence_missing_image():
    # If image similarity fails, weight is dynamically distributed across distance and text
    conf = compute_composite_confidence(0.95, 0.95, True, 0.0, False)
    assert conf == 95.0
    is_dup, status = evaluate_duplicate_status(conf)
    assert is_dup is True
    assert status == "Duplicate"
