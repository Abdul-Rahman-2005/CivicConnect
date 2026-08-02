import io
import requests
from typing import Optional, Tuple
from PIL import Image
import torch
from sentence_transformers import SentenceTransformer, util
from transformers import CLIPProcessor, CLIPModel

from app.utils.config import settings
from app.utils.logger import logger
from app.utils.haversine import calculate_distance_score

class ModelManager:
    def __init__(self):
        self.text_model: Optional[SentenceTransformer] = None
        self.clip_model: Optional[CLIPModel] = None
        self.clip_processor: Optional[CLIPProcessor] = None
        self.is_loaded: bool = False

    def load_models(self):
        if self.is_loaded:
            return

        logger.info(f"Loading SentenceTransformer model: {settings.MODEL_NAME}")
        try:
            self.text_model = SentenceTransformer(settings.MODEL_NAME)
            logger.info("SentenceTransformer loaded successfully.")
        except Exception as e:
            logger.error(f"Failed to load SentenceTransformer model: {e}")

        logger.info(f"Loading CLIP model: {settings.CLIP_MODEL}")
        try:
            self.clip_model = CLIPModel.from_pretrained(settings.CLIP_MODEL)
            self.clip_processor = CLIPProcessor.from_pretrained(settings.CLIP_MODEL)
            self.clip_model.eval()
            logger.info("CLIP model loaded successfully.")
        except Exception as e:
            logger.error(f"Failed to load CLIP model: {e}")

        self.is_loaded = True

model_manager = ModelManager()

def download_image(url: str, timeout: int = 5) -> Optional[Image.Image]:
    """Safely loads an image from HTTP URL, local file path, or base64 data URI."""
    if not url:
        return None

    try:
        if url.startswith("data:image"):
            import base64
            header, encoded = url.split(",", 1)
            data = base64.b64decode(encoded)
            return Image.open(io.BytesIO(data)).convert("RGB")
        elif url.startswith("http://") or url.startswith("https://"):
            headers = {"User-Agent": "CivicConnect-ML/1.0"}
            response = requests.get(url, timeout=timeout, headers=headers)
            if response.status_code == 200:
                return Image.open(io.BytesIO(response.content)).convert("RGB")
            else:
                logger.warning(f"Image HTTP status {response.status_code} for URL: {url}")
        else:
            # Try as local file path
            import os
            if os.path.exists(url):
                return Image.open(url).convert("RGB")
            else:
                logger.warning(f"Image file does not exist locally: {url}")
    except Exception as e:
        logger.warning(f"Failed to load image from {url}: {e}")
    return None

def compute_text_similarity(text1: str, text2: str) -> Tuple[float, bool]:
    """
    Computes cosine similarity between two text descriptions.
    Returns (score_0_to_1, success_flag).
    """
    if not text1 or not text2:
        return 0.0, False

    if model_manager.text_model is None:
        logger.warning("Text model is not loaded.")
        return 0.0, False

    try:
        emb1 = model_manager.text_model.encode(text1, convert_to_tensor=True)
        emb2 = model_manager.text_model.encode(text2, convert_to_tensor=True)
        cosine_sim = util.cos_sim(emb1, emb2).item()
        sim_score = max(0.0, min(1.0, float(cosine_sim)))
        return sim_score, True
    except Exception as e:
        logger.error(f"Text similarity calculation failed: {e}")
        return 0.0, False

def compute_image_similarity(img1: Optional[Image.Image], img2: Optional[Image.Image]) -> Tuple[float, bool]:
    """
    Computes cosine similarity between two PIL images using CLIP.
    Returns (score_0_to_1, success_flag).
    """
    if img1 is None or img2 is None:
        return 0.0, False

    if model_manager.clip_model is None or model_manager.clip_processor is None:
        logger.warning("CLIP model/processor is not loaded.")
        return 0.0, False

    try:
        inputs1 = model_manager.clip_processor(images=img1, return_tensors="pt")
        inputs2 = model_manager.clip_processor(images=img2, return_tensors="pt")

        with torch.no_grad():
            feat1 = model_manager.clip_model.get_image_features(**inputs1)
            feat2 = model_manager.clip_model.get_image_features(**inputs2)

            if hasattr(feat1, "image_embeds"):
                feat1 = feat1.image_embeds
            elif hasattr(feat1, "pooler_output"):
                feat1 = feat1.pooler_output
            elif not isinstance(feat1, torch.Tensor):
                feat1 = feat1[0]

            if hasattr(feat2, "image_embeds"):
                feat2 = feat2.image_embeds
            elif hasattr(feat2, "pooler_output"):
                feat2 = feat2.pooler_output
            elif not isinstance(feat2, torch.Tensor):
                feat2 = feat2[0]

            feat1 = feat1 / feat1.norm(dim=-1, keepdim=True)
            feat2 = feat2 / feat2.norm(dim=-1, keepdim=True)

            cosine_sim = (feat1 @ feat2.T).item()
            sim_score = max(0.0, min(1.0, float(cosine_sim)))
            return sim_score, True
    except Exception as e:
        logger.error(f"Image similarity calculation failed: {e}")
        return 0.0, False

def compute_composite_confidence(
    distance_score: float,
    text_similarity: float,
    text_success: bool,
    image_similarity: float,
    image_success: bool
) -> float:
    """
    Calculates final confidence percentage using weighted formula.
    Standard weights:
    - Distance: 0.30
    - Text: 0.35
    - Image: 0.35

    Adjusts weights dynamically if text or image processing fails/missing.
    """
    w_dist = settings.DISTANCE_WEIGHT
    w_text = settings.TEXT_WEIGHT
    w_img = settings.IMAGE_WEIGHT

    total_weight = w_dist
    weighted_score = distance_score * w_dist

    if text_success:
        total_weight += w_text
        weighted_score += text_similarity * w_text

    if image_success:
        total_weight += w_img
        weighted_score += image_similarity * w_img

    if total_weight <= 0:
        return 0.0

    final_score = weighted_score / total_weight
    confidence_pct = round(final_score * 100.0, 1)
    return max(0.0, min(100.0, confidence_pct))

def evaluate_duplicate_status(confidence_pct: float) -> Tuple[bool, str]:
    """
    Evaluates confidence against configurable thresholds.
    >= 85.0 -> (True, 'Duplicate')
    70.0 - 84.9 -> (False, 'Possible Duplicate')
    < 70.0 -> (False, 'New Issue')
    """
    if confidence_pct >= settings.DUPLICATE_THRESHOLD:
        return True, "Duplicate"
    elif confidence_pct >= settings.POSSIBLE_THRESHOLD:
        return False, "Possible Duplicate"
    else:
        return False, "New Issue"
