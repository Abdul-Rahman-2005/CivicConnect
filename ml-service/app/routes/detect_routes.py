import time
from fastapi import APIRouter, HTTPException
from app.models.schemas import DuplicateDetectionRequest, DuplicateDetectionResponse
from app.services.db import get_nearby_candidates
from app.services.similarity import (
    download_image,
    compute_text_similarity,
    compute_image_similarity,
    compute_composite_confidence,
    evaluate_duplicate_status
)
from app.utils.haversine import haversine_distance, calculate_distance_score
from app.utils.config import settings
from app.utils.logger import logger

router = APIRouter()

@router.post(
    "/detect-duplicate",
    response_model=DuplicateDetectionResponse,
    summary="Detect duplicate civic issue",
    description="Compares GPS location, issue description, and uploaded image with nearby issues within specified radius to detect duplicates."
)
async def detect_duplicate(req: DuplicateDetectionRequest):
    start_time = time.time()
    logger.info(f"Received duplicate detection request for category '{req.category}' at ({req.latitude}, {req.longitude})")

    try:
        candidates = await get_nearby_candidates(
            latitude=req.latitude,
            longitude=req.longitude,
            category=req.category,
            exclude_id=req.id,
            max_distance_meters=settings.SEARCH_RADIUS
        )

        num_checked = len(candidates)
        logger.info(f"Found {num_checked} candidate issues within {settings.SEARCH_RADIUS}m radius for category '{req.category}'")

        if num_checked == 0:
            elapsed_ms = round((time.time() - start_time) * 1000, 2)
            logger.info(f"No nearby issues found. Processing time: {elapsed_ms}ms. Decision: New Issue.")
            return DuplicateDetectionResponse(
                isDuplicate=False,
                duplicateStatus="New Issue",
                confidence=0.0,
                matchedIssueId=None,
                matchedIssueTitle=None,
                distance=0.0,
                textSimilarity=0.0,
                imageSimilarity=0.0,
                distanceScore=0.0
            )

        target_img = download_image(req.imageUrl) if req.imageUrl else None

        best_match = None
        highest_confidence = -1.0

        for candidate in candidates:
            cand_id = str(candidate["_id"])
            cand_desc = candidate.get("description", "")
            cand_title = candidate.get("title") or candidate.get("category") or cand_desc[:30]
            cand_location = candidate.get("location", {}).get("coordinates", [0, 0])
            cand_lng, cand_lat = cand_location[0], cand_location[1]
            cand_img_url = candidate.get("mediaUrl")

            # 1. Distance & Distance Score
            distance = haversine_distance(req.latitude, req.longitude, cand_lat, cand_lng)
            dist_score = calculate_distance_score(distance, settings.SEARCH_RADIUS)

            # 2. Text Similarity
            text_sim, text_success = compute_text_similarity(req.description, cand_desc)

            # 3. Image Similarity
            cand_img = download_image(cand_img_url) if cand_img_url else None
            img_sim, img_success = compute_image_similarity(target_img, cand_img)

            # 4. Composite Confidence
            confidence = compute_composite_confidence(
                dist_score, text_sim, text_success, img_sim, img_success
            )

            logger.info(
                f"Evaluated candidate {cand_id}: distance={round(distance,1)}m (score={round(dist_score,2)}), "
                f"textSim={round(text_sim,2)}, imgSim={round(img_sim,2)}, confidence={confidence}%"
            )

            if confidence > highest_confidence:
                highest_confidence = confidence
                is_dup, dup_status = evaluate_duplicate_status(confidence)
                best_match = {
                    "isDuplicate": is_dup,
                    "duplicateStatus": dup_status,
                    "confidence": confidence,
                    "matchedIssueId": cand_id,
                    "matchedIssueTitle": cand_title,
                    "distance": round(distance, 1),
                    "textSimilarity": round(text_sim, 2),
                    "imageSimilarity": round(img_sim, 2),
                    "distanceScore": round(dist_score, 2)
                }

        elapsed_ms = round((time.time() - start_time) * 1000, 2)
        if best_match:
            logger.info(
                f"Duplicate Detection Completed in {elapsed_ms}ms: "
                f"Decision={best_match['duplicateStatus']} (Confidence={best_match['confidence']}%), "
                f"MatchedId={best_match['matchedIssueId']}, Nearby Checked={num_checked}"
            )
            return DuplicateDetectionResponse(**best_match)
        else:
            return DuplicateDetectionResponse(
                isDuplicate=False,
                duplicateStatus="New Issue",
                confidence=0.0,
                matchedIssueId=None,
                matchedIssueTitle=None,
                distance=0.0,
                textSimilarity=0.0,
                imageSimilarity=0.0,
                distanceScore=0.0
            )

    except Exception as e:
        logger.error(f"Error during duplicate detection: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"Internal duplicate detection error: {str(e)}")
