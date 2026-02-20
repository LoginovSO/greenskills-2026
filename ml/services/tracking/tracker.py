import numpy as np
import supervision as sv


class ByteTrackTracker:
    """
    Трекер на основе ByteTrack через supervision.
    """

    def __init__(self):
        self.tracker = sv.ByteTrack()

    def update(self, detections):
        """
        detections: list[dict] из YOLODetector
        """

        if len(detections) == 0:
            return []

        xyxy = np.array([det["bbox"] for det in detections])
        conf = np.array([det["confidence"] for det in detections])
        class_ids = np.arange(len(detections))  # просто индексы

        sv_detections = sv.Detections(
            xyxy=xyxy,
            confidence=conf,
            class_id=class_ids,
        )

        tracks = self.tracker.update_with_detections(sv_detections)

        output = []
        for i in range(len(tracks.xyxy)):
            x1, y1, x2, y2 = tracks.xyxy[i]
            track_id = int(tracks.tracker_id[i])

            output.append(
                {
                    "track_id": track_id,
                    "bbox": [x1, y1, x2, y2],
                    "label": detections[i]["label"],
                }
            )

        return output
