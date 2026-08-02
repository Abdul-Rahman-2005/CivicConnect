import pytest
from app.services.similarity import (
    compute_text_similarity,
    compute_image_similarity,
    download_image
)

def test_download_image_invalid():
    assert download_image(None) is None
    assert download_image("") is None
    assert download_image("http://invalid.url.that.does.not.exist.domain/img.jpg") is None

def test_text_similarity_empty():
    score, success = compute_text_similarity("", "Some text")
    assert score == 0.0
    assert success is False
