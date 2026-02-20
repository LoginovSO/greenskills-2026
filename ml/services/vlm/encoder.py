import numpy as np


class DummyVLM:
    """
    Интерфейс для CLIP/VideoMAE.
    """

    def encode(self, frame: np.ndarray):
        return np.random.rand(512)
