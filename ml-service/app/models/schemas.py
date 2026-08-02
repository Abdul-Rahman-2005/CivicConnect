from typing import Optional
from pydantic import BaseModel, Field

class DuplicateDetectionRequest(BaseModel):
    id: Optional[str] = Field(None, description="Optional ID of current issue being evaluated")
    title: Optional[str] = Field("", description="Title of the issue")
    description: str = Field(..., description="Description text of the issue")
    category: str = Field(..., description="Category of the issue (e.g., garbage, drainage, roads)")
    latitude: float = Field(..., description="Latitude coordinate")
    longitude: float = Field(..., description="Longitude coordinate")
    imageUrl: Optional[str] = Field(None, description="URL of the uploaded image")

class DuplicateDetectionResponse(BaseModel):
    isDuplicate: bool = Field(..., description="True if confidence >= 85%")
    duplicateStatus: str = Field(..., description="Duplicate | Possible Duplicate | New Issue")
    confidence: float = Field(..., description="Final confidence percentage (0-100)")
    matchedIssueId: Optional[str] = Field(None, description="ID of matched duplicate issue")
    matchedIssueTitle: Optional[str] = Field(None, description="Title/Category/Description of matched issue")
    distance: float = Field(0.0, description="Distance in meters to matched issue")
    textSimilarity: float = Field(0.0, description="Text similarity score (0.0 to 1.0)")
    imageSimilarity: float = Field(0.0, description="Image similarity score (0.0 to 1.0)")
    distanceScore: float = Field(0.0, description="Normalized distance score (0.0 to 1.0)")

class HealthResponse(BaseModel):
    status: str
    modelsLoaded: bool
