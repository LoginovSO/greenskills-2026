import cv2
import time
from typing import Generator, Tuple, Union


def frame_generator(
    source: Union[str, int],
    loop_video: bool = False,
) -> Generator[Tuple[float, any], None, None]:
    """
    source:
        - путь к видеофайлу
        - rtsp/http
        - индекс камеры (0)

    loop_video:
        зациклить видео (удобно для теста)
    """

    cap = cv2.VideoCapture(source)

    if not cap.isOpened():
        raise RuntimeError(f"Cannot open video source: {source}")

    while True:
        ret, frame = cap.read()

        if not ret:
            if loop_video:
                cap.set(cv2.CAP_PROP_POS_FRAMES, 0)
                continue
            else:
                break

        yield time.time(), frame

    cap.release()
