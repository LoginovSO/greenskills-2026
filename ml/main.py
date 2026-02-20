import json
import shutil
import os
import time
from pathlib import Path
from datetime import datetime

from workers.video_worker import VideoWorker


INBOX_DIR = Path("/app/inbox")         
VIDEOS_DIR = Path("/app/inbox")        
POLL_SECONDS = 2.0                   
SHOW = False                         
CAMERA_ID_PREFIX = "cam_"            


def is_empty_dir(p: Path) -> bool:
    if not p.is_dir():
        return False
    for child in p.iterdir():
        name = child.name
        if name in {".DS_Store", "userSearch.json"}:
            continue
        return False
    return True


def find_mp4(job_name: str) -> Path | None:
    direct = VIDEOS_DIR / f"{job_name}.mp4"
    if direct.exists():
        return direct
    return None


def write_outputs(dst_folder: Path, src_video: Path) -> None:
    dst_folder.mkdir(parents=True, exist_ok=True)
    out_video = dst_folder / 'clip_1.mp4'
    if not out_video.exists():
        shutil.copy2(src_video, out_video)
    mock_events = [
        {
            "id": "clip_1",
            "type": "mock_event",
            "timestamp_start": 1.2,
            "timestamp_end": 3.8,
            "description": "Мок"
        },
    ]

    out_json = dst_folder / "result.json"
    payload = {
        "source_video": src_video.name,
        "status": "success",
        "created_at": datetime.utcnow().isoformat() + "Z",
        "events": mock_events,
    }
    out_json.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")


def process_job_folder(job_folder: Path) -> None:
    job_name = job_folder.name
    lock_file = job_folder / ".lock"
    done_file = job_folder / ".done"
    error_file = job_folder / ".error"

    if done_file.exists() or error_file.exists() or lock_file.exists():
        return

    src_video = find_mp4(job_name)
    if src_video is None:
        error_file.write_text(
            f"MP4 not found for job '{job_name}'. Expected in {VIDEOS_DIR}\n",
            encoding="utf-8",
        )
        return

    try:
        lock_file.write_text(str(datetime.utcnow()), encoding="utf-8")
        try:
            with open(os.path.join(job_folder, "userSearch.json"), "r", encoding="utf-8") as f:
                data = json.load(f)

            user_search = data.get("userSearch")
            worker = VideoWorker(
                source=str(src_video),
                camera_id=f"{CAMERA_ID_PREFIX}{job_name}",
                show=SHOW,
                user_search=user_search,
            )
        except:
            worker = VideoWorker(
                source=str(src_video),
                camera_id=f"{CAMERA_ID_PREFIX}{job_name}",
                show=SHOW,
            )
        worker.run(job_folder)
        # write_outputs(job_folder, src_video)

        done_file.write_text(str(datetime.utcnow()), encoding="utf-8")

    except Exception as e:
        error_file.write_text(f"{type(e).__name__}: {e}\n", encoding="utf-8")
        raise
    finally:
        if lock_file.exists():
            try:
                lock_file.unlink()
            except Exception:
                pass


def main() -> None:
    INBOX_DIR.mkdir(parents=True, exist_ok=True)

    while True:
        items = list(INBOX_DIR.iterdir())
        print("INBOX CONTENT:", [p.name for p in items], flush=True)

        for job_folder in sorted(INBOX_DIR.iterdir()):
            if job_folder.is_dir() and is_empty_dir(job_folder):
                process_job_folder(job_folder)

        time.sleep(POLL_SECONDS)


if __name__ == "__main__":
    main()
