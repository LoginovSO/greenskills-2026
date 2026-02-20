from collections import defaultdict, deque
from dataclasses import dataclass
import math


def _get_cls(track: dict):
    for k in ("class_name", "label", "cls_name", "name"):
        if k in track and track[k] is not None:
            return str(track[k])
    for k in ("class_id", "cls", "class"):
        if k in track and track[k] is not None:
            return int(track[k])
    return None


def _bbox_center(b):
    x1, y1, x2, y2 = b
    return (0.5 * (x1 + x2), 0.5 * (y1 + y2))


def _iou(a, b):
    ax1, ay1, ax2, ay2 = a
    bx1, by1, bx2, by2 = b
    ix1, iy1 = max(ax1, bx1), max(ay1, by1)
    ix2, iy2 = min(ax2, bx2), min(ay2, by2)
    iw, ih = max(0.0, ix2 - ix1), max(0.0, iy2 - iy1)
    inter = iw * ih
    if inter <= 0:
        return 0.0
    a_area = max(0.0, (ax2 - ax1)) * max(0.0, (ay2 - ay1))
    b_area = max(0.0, (bx2 - bx1)) * max(0.0, (by2 - by1))
    denom = a_area + b_area - inter
    return float(inter / denom) if denom > 0 else 0.0


@dataclass
class _OpenEvent:
    start_ts: float
    peak_ts: float
    peak_score: float
    labels: set


class SimpleIntervalAggregator:
    """
    Быстрый агрегатор: сигналы -> score(t) -> интервалы hysteresis.
    Домены тут условные; если захочешь — легко развести на dtp/fight/industry.
    """

    def __init__(
        self,
        th_on: float = 0.65,
        th_off: float = 0.45,
        smooth_window: int = 5,          # сглаживание по N кадрам
        merge_gap_sec: float = 1.5,
        min_duration_sec: float = 0.7,
        max_pair_checks: int = 120,      # ограничение на пары (анти O(n^2) если толпа)
    ):
        self.th_on = th_on
        self.th_off = th_off
        self.merge_gap_sec = merge_gap_sec
        self.min_duration_sec = min_duration_sec
        self.max_pair_checks = max_pair_checks

        self._smooth = deque(maxlen=max(1, smooth_window))
        self._open: _OpenEvent | None = None
        self._last_closed: dict | None = None

        # для jerk по track_id
        self._prev_center = {}   # track_id -> (cx, cy)
        self._prev_speed = {}    # track_id -> speed

        # для dt (если timestamp не ровный)
        self._prev_ts: float | None = None

    def _compute_signals(self, tracks: list[dict], timestamp: float, clip_events: list[dict]):
        """
        Возвращает:
          score (0..1 примерно), labels(set[str]), details(dict)
        """
        labels = set()
        details = {}

        # dt
        dt = 0.0
        if self._prev_ts is not None:
            dt = max(1e-3, float(timestamp - self._prev_ts))
        self._prev_ts = float(timestamp)

        # --- CLIP метка (если EventEngine уже вернул что-то)
        if clip_events:
            # берём первые 1-2 типа, чтобы не спамить
            types = []
            for e in clip_events:
                et = e.get("event_type") or e.get("type") or "event"
                types.append(str(et))
                if len(types) >= 2:
                    break
            labels.add("clip:" + ",".join(types))

        # --- JERK: изменение скорости по track bbox center
        max_jerk = 0.0
        if dt > 0 and tracks:
            for tr in tracks:
                tid = tr.get("track_id", None)
                if tid is None:
                    continue
                bbox = tr.get("bbox", None)
                if not bbox:
                    continue
                cx, cy = _bbox_center(bbox)
                if tid in self._prev_center:
                    px, py = self._prev_center[tid]
                    speed = math.hypot(cx - px, cy - py) / dt
                    if tid in self._prev_speed:
                        jerk = abs(speed - self._prev_speed[tid])
                        if jerk > max_jerk:
                            max_jerk = jerk
                    self._prev_speed[tid] = speed
                self._prev_center[tid] = (cx, cy)

        jerk_score = min(1.0, max_jerk / 700.0) if max_jerk > 0 else 0.0
        if jerk_score >= 0.55:
            labels.add("рывок")
        details["jerk"] = max_jerk

        max_iou = 0.0
        min_dist_norm = 1.0  
        pair_checks = 0

        centers = []
        for tr in tracks:
            bbox = tr.get("bbox", None)
            if not bbox:
                continue
            cls = _get_cls(tr)
            centers.append((tr.get("track_id"), cls, bbox, _bbox_center(bbox)))

        n = len(centers)
        for i in range(n):
            for j in range(i + 1, n):
                pair_checks += 1
                if pair_checks > self.max_pair_checks:
                    break

                _, ci, bi, (cxi, cyi) = centers[i]
                _, cj, bj, (cxj, cyj) = centers[j]

                v_iou = _iou(bi, bj)
                if v_iou > max_iou:
                    max_iou = v_iou

                
                dx, dy = (cxi - cxj), (cyi - cyj)
                dist = math.hypot(dx, dy)
                wi = max(1.0, bi[2] - bi[0])
                hi = max(1.0, bi[3] - bi[1])
                wj = max(1.0, bj[2] - bj[0])
                hj = max(1.0, bj[3] - bj[1])
                norm = 0.5 * (math.hypot(wi, hi) + math.hypot(wj, hj))
                dist_norm = dist / max(1.0, norm)
                if dist_norm < min_dist_norm:
                    min_dist_norm = dist_norm

            if pair_checks > self.max_pair_checks:
                break

        iou_score = min(1.0, max_iou / 0.35) 
        if max_iou >= 0.18:
            labels.add("пересечение")

        close_score = min(1.0, max(0.0, (1.3 - min_dist_norm) / 1.3)) if n >= 2 else 0.0
        if close_score >= 0.55:
            labels.add("близость")

        details["max_iou"] = max_iou
        details["min_dist_norm"] = min_dist_norm

        phys_score = 0.55 * iou_score + 0.30 * close_score + 0.15 * jerk_score
        phys_score = float(min(1.0, max(0.0, phys_score)))

        clip_score = 1.0 if clip_events else 0.0

        return phys_score, clip_score, labels, details

    def update(self, timestamp: float, tracks: list[dict], clip_events: list[dict], mode: str = "phys"):
        """
        mode:
        - "phys": агрегируем физические сигналы (iou/close/jerk)
        - "clip": агрегируем семантический триггер (clip_score 0/1)
        Возвращает список "закрытых" событий (обычно 0 или 1).
        """

        phys_score, clip_score, labels, details = self._compute_signals(tracks, timestamp, clip_events)

        if mode == "clip":
            score = clip_score
            # оставим только clip-метки
            labels = {l for l in labels if str(l).startswith("clip:")}
            if not labels and clip_events:
                # на случай если labels не проставились
                types = []
                for e in clip_events[:2]:
                    et = e.get("event_type") or e.get("type") or "event"
                    types.append(str(et))
                labels = {f"clip:{','.join(types)}"} if types else {"clip:event"}
        else:
            score = phys_score
            # оставим только физические метки
            labels = {l for l in labels if not str(l).startswith("clip:")}

        self._smooth.append(float(score))
        smooth_score = sum(self._smooth) / len(self._smooth)

        closed = []

        # open/close logic (hysteresis)
        if self._open is None:
            if smooth_score >= self.th_on:
                self._open = _OpenEvent(
                    start_ts=float(timestamp),
                    peak_ts=float(timestamp),
                    peak_score=float(smooth_score),
                    labels=set(labels),
                )
        else:
            # обновляем peak + метки
            if smooth_score > self._open.peak_score:
                self._open.peak_score = float(smooth_score)
                self._open.peak_ts = float(timestamp)
            self._open.labels |= set(labels)

            # закрытие
            if smooth_score <= self.th_off:
                end_ts = float(timestamp)
                dur = end_ts - self._open.start_ts

                if dur >= self.min_duration_sec:
                    ev = {
                        "start_ts": self._open.start_ts,
                        "end_ts": end_ts,
                        "peak_ts": self._open.peak_ts,
                        "peak_score": self._open.peak_score,
                        "labels": sorted(list(self._open.labels)),
                        "prelim_label": "+".join(sorted(self._open.labels)) if self._open.labels else mode,
                        "source": mode,  # <-- чтобы в выводе было ясно
                        "debug": {"smooth_score": smooth_score, **details},
                    }

                    # merge с предыдущим, если рядом (и только в том же mode)
                    if (
                        self._last_closed is not None
                        and self._last_closed.get("source") == mode
                        and ev["start_ts"] - self._last_closed["end_ts"] <= self.merge_gap_sec
                    ):
                        self._last_closed["end_ts"] = ev["end_ts"]
                        # peak
                        if ev["peak_score"] > self._last_closed["peak_score"]:
                            self._last_closed["peak_score"] = ev["peak_score"]
                            self._last_closed["peak_ts"] = ev["peak_ts"]
                        # labels
                        merged = set(self._last_closed.get("labels", [])) | set(ev.get("labels", []))
                        self._last_closed["labels"] = sorted(list(merged))
                        self._last_closed["prelim_label"] = "+".join(sorted(list(merged))) if merged else mode
                    else:
                        self._last_closed = ev
                        closed.append(ev)

                self._open = None

        return closed
