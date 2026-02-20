import os

class Settings:
    VIDEO_SOURCE = os.getenv("VIDEO_SOURCE", "rtsp://example")
    DEVICE = os.getenv("DEVICE", "cuda")
    FRAME_SKIP = int(os.getenv("FRAME_SKIP", 3))


settings = Settings()
