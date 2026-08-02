const ML_SERVICE_URL = process.env.ML_SERVICE_URL || 'http://localhost:8000';

/**
 * Calls the FastAPI ML microservice to detect if an issue is a duplicate.
 * Non-blocking: returns null or fallback object on failure so issue creation never fails.
 *
 * @param {Object} payload
 * @param {string} [payload.id]
 * @param {string} [payload.title]
 * @param {string} payload.description
 * @param {string} payload.category
 * @param {number} payload.latitude
 * @param {number} payload.longitude
 * @param {string} [payload.imageUrl]
 * @returns {Promise<Object>}
 */
async function detectDuplicate(payload) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 5000); // 5 second timeout

  try {
    const response = await fetch(`${ML_SERVICE_URL}/detect-duplicate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: payload.id ? String(payload.id) : undefined,
        title: payload.title || '',
        description: payload.description || '',
        category: payload.category || '',
        latitude: parseFloat(payload.latitude),
        longitude: parseFloat(payload.longitude),
        imageUrl: payload.imageUrl || '',
      }),
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      console.warn(`[ML Service Warning] HTTP ${response.status} from ${ML_SERVICE_URL}/detect-duplicate`);
      return { mlProcessed: false, duplicateStatus: 'Unprocessed' };
    }

    const data = await response.json();
    return {
      mlProcessed: true,
      mlProcessedAt: new Date(),
      isDuplicate: data.isDuplicate,
      duplicateStatus: data.duplicateStatus,
      duplicateConfidence: data.confidence,
      matchedIssueId: data.matchedIssueId || null,
      matchedIssueTitle: data.matchedIssueTitle || null,
      distance: data.distance || 0,
      textSimilarity: data.textSimilarity || 0,
      imageSimilarity: data.imageSimilarity || 0,
      distanceScore: data.distanceScore || 0,
    };
  } catch (err) {
    clearTimeout(timeoutId);
    console.error(`[ML Service Error] Duplicate detection call failed: ${err.message}`);
    return {
      mlProcessed: false,
      mlProcessedAt: null,
      duplicateStatus: 'Unprocessed',
      duplicateConfidence: 0,
      matchedIssueId: null,
    };
  }
}

module.exports = {
  detectDuplicate,
};
