import math

def haversine_distance(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """
    Calculate the great circle distance between two points 
    on the earth (specified in decimal degrees).
    Returns distance in meters.
    """
    R = 6371000.0  # Earth radius in meters

    dlat = math.radians(lat2 - lat1)
    dlon = math.radians(lon2 - lon1)
    
    a = (math.sin(dlat / 2.0) ** 2 +
         math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) *
         math.sin(dlon / 2.0) ** 2)
    
    c = 2.0 * math.atan2(math.sqrt(a), math.sqrt(1.0 - a))
    distance = R * c
    return distance

def calculate_distance_score(distance: float, max_radius: float = 200.0) -> float:
    """
    Normalizes distance to a 0.0 to 1.0 score.
    - 0m -> 1.0
    - 5m -> ~0.99
    - 20m -> ~0.95
    - 100m -> ~0.75
    - 200m -> 0.50
    - > 200m -> 0.0
    """
    if distance < 0:
        return 1.0
    if distance > max_radius:
        return 0.0
    
    # Linear decay from 1.0 at 0m down to 0.50 at max_radius (200m)
    score = 1.0 - (0.50 * (distance / max_radius))
    return max(0.0, min(1.0, score))
