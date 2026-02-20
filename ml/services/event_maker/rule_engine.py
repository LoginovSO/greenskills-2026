class RuleEngine:
    """
    Проверяет нахождение объектов в зонах
    """

    def __init__(self, zones):
        self.zones = zones

    def process(self, camera_id, timestamp, tracks):
        events = []

        for track in tracks:
            for zone in self.zones:
                if zone.contains(track["bbox"]):
                    events.append(
                        {
                            "camera_id": camera_id,
                            "timestamp": timestamp,
                            "event_type": f"{track['label']}_in_{zone.name}",
                            "confidence": 0.95,
                            "track_id": track["track_id"],
                        }
                    )

        return events
