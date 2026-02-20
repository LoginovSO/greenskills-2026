class EventEngine:
    def __init__(self, clip_engine):
        # self.rule_engine = rule_engine
        self.clip_engine = clip_engine

    def process(self, camera_id, timestamp, tracks, frame):
        events = []

        # events += self.rule_engine.process(camera_id, timestamp, tracks)
        events += self.clip_engine.process(camera_id, timestamp, frame)

        return events
