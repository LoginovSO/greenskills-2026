from __future__ import annotations

import base64
import os
from dataclasses import dataclass
from typing import Optional

import cv2
import numpy as np
from openai import OpenAI


@dataclass
class QwenVLConfig:
    model_name: str = "Qwen/Qwen3-VL-8B-Instruct:together"

    # HF Router OpenAI-compatible endpoint
    base_url: str = "http://host.docker.internal:8000/v1"

    # токен можно прокинуть напрямую или взять из env
    # generation params
    max_tokens: int = 512
    temperature: float = 0.2

    # prompt
    prompt: str = "Describe the scene in one short sentence."

    # JPEG quality for frame -> base64
    jpeg_quality: int = 85


class QwenVL:
    def __init__(self, cfg: QwenVLConfig = QwenVLConfig()):
        self.cfg = cfg

        self.client = OpenAI(
            api_key="EMPTY",
            base_url="http://host.docker.internal:8000/v1"
        )

    def _frame_to_data_url(self, frame_bgr: np.ndarray) -> str:
        if frame_bgr is None or frame_bgr.size == 0:
            raise ValueError("Empty frame provided")

        encode_params = [int(cv2.IMWRITE_JPEG_QUALITY), int(self.cfg.jpeg_quality)]
        ok, buf = cv2.imencode(".jpg", frame_bgr, encode_params)
        if not ok:
            raise RuntimeError("cv2.imencode(.jpg) failed")

        b64 = base64.b64encode(buf.tobytes()).decode("utf-8")
        return f"data:image/jpeg;base64,{b64}"

    def caption(self, frame_bgr: np.ndarray, prompt: Optional[str] = None) -> str:
        prompt = prompt or self.cfg.prompt
        data_url = self._frame_to_data_url(frame_bgr)

        completion = self.client.chat.completions.create(
            model=self.cfg.model_name,
            messages=[
                {
                    "role": "user",
                    "content": [
                        {"type": "text", "text": prompt},
                        {"type": "image_url", "image_url": {"url": data_url}},
                    ],
                }
            ],
            max_tokens=self.cfg.max_tokens,
            temperature=self.cfg.temperature,
        )

        # OpenAI-compatible: текст лежит здесь
        text = completion.choices[0].message.content or ""
        return text.strip()




@dataclass
class HFQwenLLMConfig:
    model_name: str = "Qwen/Qwen3.5-397B-A17B:together"
    base_url: str = "https://router.huggingface.co/v1"

    hf_token: Optional[str] = None
    max_tokens: int = 256
    temperature: float = 0.2
    system_prompt: Optional[str] = "You are a helpful assistant."

class HFQwenLLM:
    def __init__(self, cfg: HFQwenLLMConfig = HFQwenLLMConfig()):
        self.cfg = cfg
        token = "."

        self.client = OpenAI(
            base_url=cfg.base_url,
            api_key=token,
        )

    def chat(self, messages) -> str:
        completion = self.client.chat.completions.create(
            model=self.cfg.model_name,
            messages=messages,
            max_tokens=self.cfg.max_tokens,
            temperature=self.cfg.temperature,
            extra_body={"chat_template_kwargs": {"enable_thinking": False},}, 
        )
        text = completion.choices[0].message.content or ""
        return text.strip()

    def generate(self, prompt: str, system_prompt: Optional[str] = None) -> str:
        msgs = []
        sys = system_prompt if system_prompt is not None else self.cfg.system_prompt
        if sys:
            msgs.append({"role": "system", "content": sys})
        msgs.append({"role": "user", "content": prompt})
        return self.chat(msgs)

    def generate_json(self, prompt: str, json_schema_hint: Optional[str] = None) -> str:
        """
        Простой хелпер: просим вернуть STRICT JSON.
        Возвращает строку (можно потом json.loads()).
        """
        extra = ""
        if json_schema_hint:
            extra = f"\nReturn STRICT JSON only using this schema:\n{json_schema_hint}\n"
        strict_prompt = prompt + "\n\nReturn STRICT JSON only. No extra text." + extra
        return self.generate(strict_prompt)
