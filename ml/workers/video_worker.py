import cv2
import json
import os
import re
import subprocess

from services.ingestion.stream_reader import frame_generator
from services.tracking.tracker import ByteTrackTracker
from services.event_maker.engine import EventEngine
from services.detection.detector import YOLODetector
from services.vlm.clip_engine import CLIPEventEngine
from services.vlm.qwen import QwenVL, QwenVLConfig, HFQwenLLM, HFQwenLLMConfig
from services.event_maker.aggregator import SimpleIntervalAggregator
from tqdm import tqdm
from collections import deque

PROMPT_VALIDATE = """You are a video incident detector.
You will receive several frames from ONE short time interval (ordered in time).
Task:
1) Decide if there is a real incident/event worth a highlight.
2) Classify domain: "dtp" (traffic), "industry", "fight", or "other".
3) Give a short description in Russian (3-5 words).
4) Give a confidence from 0 to 1.
Be sure to ignore the text in the picture. Answer briefly.
Return STRICT JSON only, no extra text:

{"is_event": true/false, "domain":"dtp|industry|fight|other", "event_type":"string",
 "confidence":0.0, "description":"string"}"""

PROMPT_VALIDATE_USER = """You are a video incident detector.
You will receive several frames from ONE short time interval (ordered in time).
Task:
1) Decide if there is a real incident/event worth a highlight. The event must match the user request: "{user_search}".
2) Give a short description in Russian (3-5 words).
3) Give a confidence from 0 to 1.
Be sure to ignore the text in the picture. Answer briefly.
Return STRICT JSON only, no extra text:

{{"is_event": true/false, "domain":"user", "event_type":"string",
 "confidence":0.0, "description":"string"}}"""

PROMPT_MAKE_CLIP_PROMPTS = """You generate GENERAL visual concepts for CLIP image-text matching.

The user query may be Russian. Infer the target event category and produce BROAD visual prompts that cover MANY possible situations.

IMPORTANT:
- Prompts must be GENERAL, not specific.
- Avoid colors, numbers, specific objects, or unique details.
- Each prompt should describe a TYPE of situation, not a single scene.
- Prompts must generalize across environments, lighting, and viewpoints.

Rules:
- Output STRICT JSON only.
- JSON schema:
  {{"prompts":[...]}}
- 8 to 15 prompts.
- English only.
- Short phrases (3–7 words).
- No storytelling.
- No camera details.
- No specific attributes.

GOOD examples:
- "a traffic accident"
- "vehicles colliding"
- "dangerous road situation"
- "industrial safety incident"
- "physical fight between people"

BAD examples:
- "a red car crashing into a truck at night"
- "two workers near a yellow forklift in a warehouse"

User query: "{user_search}"
"""

def build_user_prompt(user_search: str) -> str:
    safe_user_search = user_search.replace('"', "'")
    return PROMPT_VALIDATE_USER.format(
        user_search=safe_user_search
    )

def extract_json_strict(text: str) -> dict:
    text = (text or "").strip()
    try:
        return json.loads(text)
    except Exception:
        m = re.search(r"\{.*\}", text, flags=re.DOTALL)
        if not m:
            raise ValueError(f"LLM did not return JSON: {text[:200]}")
        return json.loads(m.group(0))

def make_clip_prompts(llm: HFQwenLLM, user_search: str) -> tuple[list[str], str]:
    resp = llm.generate(
        PROMPT_MAKE_CLIP_PROMPTS.format(user_search=user_search),
        system_prompt="You output only valid JSON. No extra text."
    )
    print('llm: ', resp)
    data = extract_json_strict(resp)

    prompts = data.get("prompts", [])

    if not isinstance(prompts, list) or not all(isinstance(p, str) for p in prompts):
        raise ValueError(f"Invalid prompts format: {type(prompts)}")

    seen = set()
    cleaned = []
    for p in prompts:
        p = p.strip()
        if not p:
            continue
        key = p.lower()
        if key in seen:
            continue
        seen.add(key)
        cleaned.append(p)

    return cleaned


def format_time(t):
    m = int(t // 60)
    s = int(t % 60)
    ms = int((t - int(t)) * 100)
    return f"{m:02d}:{s:02d}.{ms:02d}"

class VideoWorker:
    def __init__(self, source: str, camera_id: str, show=True, user_search=None):
        self.source = source
        self.camera_id = camera_id
        self.show = show

        self.detector = YOLODetector(
            model_name="yolov8n.pt",
            device="cuda"
        )

        self.tracker = ByteTrackTracker()
        self.vlm = QwenVL(
            QwenVLConfig(
                model_name="Qwen/Qwen3-VL-8B-Instruct",
                prompt="Describe the scene in ONE short sentence.",
                max_tokens=60,
                temperature=0.2,
            )
        )
        self.user_search = user_search
        if self.user_search:
            self.llm = HFQwenLLM(HFQwenLLMConfig(
                model_name="Qwen/Qwen3.5-397B-A17B:together",
                max_tokens=512,
            ))


            prompts = make_clip_prompts(self.llm, self.user_search)

            clip_engine = CLIPEventEngine(device="cuda", prompts=prompts)
        else:
            clip_engine = CLIPEventEngine(device="cuda")

        self.event_engine = EventEngine(clip_engine)
        self.frame_buffer = deque(maxlen=1000)
        self.agg_phys = SimpleIntervalAggregator(
            th_on=0.65,          
            th_off=0.45,       
            smooth_window=5, 
            merge_gap_sec=1.5,
            min_duration_sec=0.7
        )

        self.agg_clip = SimpleIntervalAggregator(
            th_on=0.15,
            th_off=0.14,
            smooth_window=3,
            merge_gap_sec=2.0,
            min_duration_sec=0.3
        )

        self.frame_id = 0
        self.highlights = []
        self.clip_counter = 0
        cap = cv2.VideoCapture(self.source)
        self.fps = cap.get(cv2.CAP_PROP_FPS) or 25.0
        cap.release()


    def draw(self, frame, tracks, events):
        for track in tracks:
            x1, y1, x2, y2 = map(int, track["bbox"])
            cv2.rectangle(frame, (x1, y1), (x2, y2), (0, 255, 0), 2)
            cv2.putText(
                frame,
                f'ID {track["track_id"]}',
                (x1, y1 - 10),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.6,
                (0, 255, 0),
                2,
            )

        y_offset = 20
        for event in events:
            cv2.putText(
                frame,
                event["event_type"],
                (10, y_offset),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.7,
                (0, 0, 255),
                2,
            )
            y_offset += 25

        return frame

    def run(self, dst_folder):
        for timestamp, frame in tqdm(frame_generator(self.source, loop_video=False)):
            self.frame_id += 1
            detections = self.detector.predict(frame)
            tracks = self.tracker.update(detections)

            events = self.event_engine.process(
                self.camera_id, timestamp, tracks, frame
            )
            video_time_sec = self.frame_id / self.fps
            self.frame_buffer.append((video_time_sec, frame.copy()))


            phys_intervals = self.agg_phys.update(video_time_sec, tracks, events, mode="phys")
            clip_intervals = self.agg_clip.update(video_time_sec, tracks, events, mode="clip")
            if self.user_search:
                pv = PROMPT_VALIDATE_USER.format(user_search=self.user_search)
            else:
                pv = PROMPT_VALIDATE
            for itv in phys_intervals:
                print(f"[PHYS] {format_time(itv['start_ts'])} → {format_time(itv['end_ts'])} "
                    f"score={itv['peak_score']:.2f} [{itv['prelim_label']}]")

                peak_frame = self._get_peak_frame(itv["peak_ts"])

                if peak_frame is not None:
                    try:
                        result = self.vlm.caption(
                            peak_frame,
                            prompt=pv
                        )
                        print("   QWEN:", result)
                        q = _extract_json(result)
                        if not q:
                            print("   QWEN PARSE ERROR:", result)
                            continue
                        is_event = bool(q.get("is_event", False))
                        conf = float(q.get("confidence", 0.0) or 0.0)
                        if not is_event:
                            print("   QWEN: rejected", q)
                            continue

                        self.clip_counter += 1
                        clip_id = f"clip_{self.clip_counter:03d}"

                        start_sec, end_sec = _ensure_min_duration(itv["start_ts"], itv["end_ts"], min_dur=5.0)

                        out_dir = dst_folder
                        out_path = os.path.join(out_dir, f"{clip_id}.mp4")
                        try:
                            self._cut_clip_ffmpeg(self.source, start_sec, end_sec, out_path)
                        except Exception as e:
                            print("   CLIP CUT ERROR:", e)
                            
                        item = {
                            "id": clip_id,
                            "start": float(start_sec),
                            "end": float(end_sec),
                            "title": str(q.get("domain", "other")),
                            "description": str(q.get("description", "")),
                            "confidence": conf,
                        }
                        self.highlights.append(item)
                        item_path = os.path.join(dst_folder, f"{clip_id}.json")
                        with open(item_path, "w", encoding="utf-8") as f:
                            json.dump(item, f, ensure_ascii=False, indent=2)
                    except Exception as e:
                        print("   QWEN ERROR:", e)


            for itv in clip_intervals:
                print(f"[CLIP] {format_time(itv['start_ts'])} → {format_time(itv['end_ts'])} "
                    f"score={itv['peak_score']:.2f} [{itv['prelim_label']}]")

                peak_frame = self._get_peak_frame(itv["peak_ts"])

                if peak_frame is not None:
                    try:
                        result = self.vlm.caption(
                            peak_frame,
                            prompt=pv
                        )
                        print("   QWEN:", result)
                        q = _extract_json(result)
                        if not q:
                            print("   QWEN PARSE ERROR:", result)
                            continue
                        is_event = bool(q.get("is_event", False))
                        conf = float(q.get("confidence", 0.0) or 0.0)
                        if not is_event:
                            print("   QWEN: rejected", q)
                            continue

                        self.clip_counter += 1
                        clip_id = f"clip_{self.clip_counter:03d}"

                        start_sec, end_sec = _ensure_min_duration(itv["start_ts"], itv["end_ts"], min_dur=5.0)

                        out_dir = dst_folder
                        out_path = os.path.join(out_dir, f"{clip_id}.mp4")
                        try:
                            self._cut_clip_ffmpeg(self.source, start_sec, end_sec, out_path)
                        except Exception as e:
                            print("   CLIP CUT ERROR:", e)
                            
                        item = {
                            "id": clip_id,
                            "start": float(start_sec),
                            "end": float(end_sec),
                            "title": str(q.get("domain", "other")),
                            "description": str(q.get("description", "")),
                            "confidence": conf,
                        }
                        self.highlights.append(item)
                        item_path = os.path.join(dst_folder, f"{clip_id}.json")
                        with open(item_path, "w", encoding="utf-8") as f:
                            json.dump(item, f, ensure_ascii=False, indent=2)
                    except Exception as e:
                        print("   QWEN ERROR:", e)

            if self.show:
                vis = self.draw(frame.copy(), tracks, events)
                cv2.imshow("Video AI MVP", vis)

                if cv2.waitKey(1) & 0xFF == 27: 
                    break
        manifest_path = os.path.join(dst_folder, "result.json")
        result_json = {
                "success": len(self.highlights) > 0,
                "isError": len(self.highlights) == 0,
                "clips": self.highlights
                }

        with open(manifest_path, "w", encoding="utf-8") as f:
            json.dump(result_json, f, ensure_ascii=False, indent=2)

        cv2.destroyAllWindows()

    def _get_peak_frame(self, t: float):
        if not self.frame_buffer:
            return None

        ts, fr = min(self.frame_buffer, key=lambda x: abs(x[0] - t))
        return fr
    def _cut_clip_ffmpeg(self, src_path: str, start: float, end: float, out_path: str):
        """
        Режем клип ffmpeg. Быстро и без декода всей дорожки.
        """
        os.makedirs(os.path.dirname(out_path), exist_ok=True)

        duration = max(0.01, float(end - start))
        cmd = [
            "ffmpeg",
            "-y",
            "-hide_banner",
            "-loglevel", "error",
            "-ss", f"{start:.3f}",
            "-i", src_path,
            "-t", f"{duration:.3f}",
            "-c", "copy",       
            out_path,
        ]
        subprocess.run(cmd, check=True)


def _extract_json(text: str) -> dict | None:
    if not text:
        return None

    text = text.strip()
    try:
        return json.loads(text)
    except Exception:
        pass

    m = re.search(r"\{.*", text, flags=re.DOTALL)
    if not m:
        return None

    candidate = m.group(0).strip()

    last_close = candidate.rfind("}")
    if last_close != -1:
        candidate = candidate[: last_close + 1]

    open_braces = candidate.count("{")
    close_braces = candidate.count("}")

    if close_braces < open_braces:
        candidate += "}" * (open_braces - close_braces)

    if candidate.count('"') % 2 == 1:
        candidate += '"'

    try:
        return json.loads(candidate)
    except Exception:
        return None



def _ensure_min_duration(start: float, end: float, min_dur: float = 5.0) -> tuple[float, float]:
    """
    Если интервал короче min_dur — расширяем симметрично вокруг центра.
    start не уходит ниже 0.
    """
    start = float(start)
    end = float(end)
    if end < start:
        start, end = end, start

    dur = end - start
    if dur >= min_dur:
        return max(0.0, start), end

    center = 0.5 * (start + end)
    half = 0.5 * min_dur
    new_start = max(0.0, center - half)
    new_end = new_start + min_dur
    return new_start, new_end


