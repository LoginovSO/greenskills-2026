import numpy as np


class Zone:
    def __init__(self, name, polygon):
        """
        polygon: список точек [(x,y), ...]
        """
        self.name = name
        self.polygon = np.array(polygon)

    def contains(self, bbox):
        """
        проверяем центр bbox
        """
        x1, y1, x2, y2 = bbox
        cx = (x1 + x2) / 2
        cy = (y1 + y2) / 2

        return self.point_in_polygon(cx, cy)

    def point_in_polygon(self, x, y):
        inside = False
        n = len(self.polygon)
        px, py = self.polygon[:, 0], self.polygon[:, 1]

        j = n - 1
        for i in range(n):
            if ((py[i] > y) != (py[j] > y)) and (
                x < (px[j] - px[i]) * (y - py[i]) / (py[j] - py[i]) + px[i]
            ):
                inside = not inside
            j = i

        return inside
