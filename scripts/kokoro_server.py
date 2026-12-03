import io
import json
import os
import re
import sys
import threading
import urllib.request
from collections import OrderedDict
from pathlib import Path

# Guard against detached Windows spawn (stdio="ignore" / pythonw) where stdout/stderr are None
if sys.stdout is None:
    sys.stdout = open(os.devnull, "w", encoding="utf-8")
if sys.stderr is None:
    sys.stderr = open(os.devnull, "w", encoding="utf-8")

import numpy as np
import soundfile as sf
import uvicorn
from fastapi import FastAPI, HTTPException
from fastapi.responses import Response
from kokoro_onnx import Kokoro
from pydantic import BaseModel

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
HOME = Path.home()

MODEL_URL = "https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/kokoro-v1.0.onnx"
VOICES_URL = "https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/voices-v1.0.bin"

IPA_VOWELS = set("iɪeɛæɑɒɔoʊuʌəɜɝɚɐa")
IPA_CONSONANTS = set("pbtdkgmnszfvθðʃʒŋlrwjɹh")


def find_existing_file(env_key: str, filenames: list[str]) -> str | None:
    env_val = os.environ.get(env_key, "").strip()
    if env_val and "path\\to" not in env_val.lower() and Path(env_val).is_file():
        return str(Path(env_val).resolve())

    search_dirs = [
        HERE,
        ROOT,
        HOME / "Downloads",
        HOME / "Desktop",
        HOME / "Documents",
        HOME,
    ]
    for base in search_dirs:
        if not base.is_dir():
            continue
        for fname in filenames:
            direct = base / fname
            if direct.is_file():
                return str(direct.resolve())
        try:
            for sub in base.iterdir():
                if sub.is_dir() and not sub.name.startswith(".") and sub.name != "node_modules":
                    for fname in filenames:
                        cand = sub / fname
                        if cand.is_file():
                            return str(cand.resolve())
        except PermissionError:
            continue
    return None


def download_with_progress(url: str, dest: Path) -> str:
    dest.parent.mkdir(parents=True, exist_ok=True)
    tmp = dest.with_suffix(dest.suffix + ".part")
    print(f"[Kokoro TTS] Downloading {dest.name} ...")

    def reporthook(block_num: int, block_size: int, total_size: int):
        downloaded = block_num * block_size
        if total_size > 0:
            pct = min(100.0, downloaded * 100.0 / total_size)
            mb_done = downloaded / (1024 * 1024)
            mb_tot = total_size / (1024 * 1024)
            sys.stdout.write(f"\r  -> {mb_done:6.1f} / {mb_tot:6.1f} MB ({pct:5.1f}%)")
            sys.stdout.flush()

    urllib.request.urlretrieve(url, str(tmp), reporthook=reporthook)
    print()
    tmp.replace(dest)
    return str(dest.resolve())


model_path = find_existing_file(
    "KOKORO_MODEL_PATH",
    ["kokoro-v1.0.onnx", "kokoro-v0_19.onnx", "kokoro.onnx"],
)
if not model_path:
    model_path = download_with_progress(MODEL_URL, HERE / "kokoro-v1.0.onnx")

voices_path = find_existing_file(
    "KOKORO_VOICES_PATH",
    ["voices-v1.0.bin", "voices.bin", "voices.json"],
)
if not voices_path:
    voices_path = download_with_progress(VOICES_URL, HERE / "voices-v1.0.bin")

VOICE = os.environ.get("KOKORO_VOICE", "af_heart")
SPEED = float(os.environ.get("KOKORO_SPEED", "1.05"))

print(f"[Kokoro TTS] Model : {model_path}")
print(f"[Kokoro TTS] Voices: {voices_path} (voice={VOICE}, speed={SPEED})")
kokoro = Kokoro(model_path, voices_path)
synth_lock = threading.Lock()
wav_cache: OrderedDict[tuple[str, str, float], tuple[bytes, str]] = OrderedDict()
MAX_CACHE_ITEMS = 64

# Warm up ONNX runtime once at boot so the very first line is fast
try:
    kokoro.create("Ready.", voice=VOICE, speed=SPEED, lang="en-us")
except Exception:
    pass


def _word_ipa_weight(ipa: str) -> float:
    if not ipa:
        return 0.6
    w = 0.0
    for ch in ipa:
        if ch in "ˈˌ":
            w += 0.32
        elif ch == "ː":
            w += 0.65
        elif ch in IPA_VOWELS:
            w += 1.25
        elif ch in IPA_CONSONANTS:
            w += 0.72
    return max(0.55, w)


def _detect_voiced_intervals(
    samples: np.ndarray,
    sr: int,
    min_sil_sec: float = 0.105,
) -> tuple[list[tuple[float, float]], np.ndarray]:
    hop = max(1, int(sr * 0.01))  # 10ms resolution
    n_frames = len(samples) // hop
    dur = len(samples) / max(1, sr)
    if n_frames == 0:
        return [(0.0, dur)], np.array([0.0], dtype=np.float32)

    frames = samples[: n_frames * hop].reshape(n_frames, hop)
    rms = np.sqrt(np.mean(frames ** 2, axis=1))
    is_voiced = rms > 0.014

    min_sil_frames = max(1, int(min_sil_sec / 0.01))
    filled = is_voiced.copy()
    i = 0
    while i < len(filled):
        if not filled[i]:
            j = i
            while j < len(filled) and not filled[j]:
                j += 1
            if i > 0 and j < len(filled) and (j - i) < min_sil_frames:
                filled[i:j] = True
            i = j
        else:
            i += 1

    intervals: list[tuple[float, float]] = []
    i = 0
    while i < len(filled):
        if filled[i]:
            j = i
            while j < len(filled) and filled[j]:
                j += 1
            if (j - i) >= 3:
                intervals.append((i * 0.01, j * 0.01))
            i = j
        else:
            i += 1

    if not intervals:
        intervals = [(0.0, dur)]
    return intervals, rms


def _align_text_to_audio(text: str, samples: np.ndarray, sr: int) -> str:
    """
    Forced-aligns Kokoro's synthesized PCM waveform against punctuation clauses
    and per-word IPA phonemizations so text reveal and 3D mouth visemes stay
    locked to every real word and breath pause.
    Returns compact JSON string: {"d": dur, "w": [[start, end, charEnd, ipa], ...]}.
    """
    dur = round(len(samples) / max(1, sr), 4)
    raw_clauses = re.split(r"([—–,;:.!?]+)", text)
    clauses: list[str] = []
    cur = ""
    for part in raw_clauses:
        if not part:
            continue
        if re.fullmatch(r"[—–,;:.!?]+", part):
            cur += part
            if cur.strip():
                clauses.append(cur)
                cur = ""
        else:
            cur += part
    if cur.strip():
        clauses.append(cur)
    if not clauses:
        clauses = [text]

    clause_objs = []
    cursor = 0
    for c_text in clauses:
        c_start = text.find(c_text, cursor)
        if c_start == -1:
            c_start = cursor
        c_end = c_start + len(c_text)
        cursor = c_end

        words = []
        for m in re.finditer(r"[^\s—–,;:.!?]+", c_text):
            w_str = m.group(0)
            abs_end = c_start + m.end()
            ipa = kokoro.tokenizer.phonemize(w_str, "en-us").strip()
            words.append({
                "ipa": ipa,
                "weight": _word_ipa_weight(ipa),
                "charEnd": abs_end,
            })

        if words:
            clause_objs.append({
                "charEnd": c_end,
                "words": words,
                "weight": sum(w["weight"] for w in words),
            })

    if not clause_objs:
        return json.dumps({"d": dur, "w": []}, separators=(",", ":"))

    intervals, rms = _detect_voiced_intervals(samples, sr, min_sil_sec=0.105)

    # 1) If more voiced islands than clauses, merge the smallest internal silence gaps
    while len(intervals) > len(clause_objs) and len(intervals) > 1:
        gaps = [intervals[i + 1][0] - intervals[i][1] for i in range(len(intervals) - 1)]
        min_idx = int(np.argmin(gaps))
        merged = (intervals[min_idx][0], intervals[min_idx + 1][1])
        intervals = intervals[:min_idx] + [merged] + intervals[min_idx + 2:]

    # 2) If fewer voiced islands than clauses (e.g. Kokoro didn't pause at a short comma),
    #    distribute clauses across intervals by cumulative phonetic weight!
    clause_spans: list[tuple[float, float]] = []
    if len(intervals) == len(clause_objs):
        clause_spans = intervals
    else:
        # Map each interval into a contiguous group of clauses proportionally
        total_w = sum(c["weight"] for c in clause_objs) or 1.0
        total_iv = sum(max(0.05, b - a) for a, b in intervals) or 1.0
        n_iv = len(intervals)
        n_cl = len(clause_objs)

        # Partition clauses greedily across intervals while ensuring >= 1 clause per interval
        groups: list[list[int]] = [[] for _ in range(n_iv)]
        cl_idx = 0
        cum_iv = 0.0
        cum_cl = 0.0
        for iv_idx, (a, b) in enumerate(intervals):
            iv_target = (cum_iv + max(0.05, b - a)) / total_iv
            cum_iv += max(0.05, b - a)
            remaining_iv = n_iv - 1 - iv_idx
            while cl_idx < n_cl - remaining_iv:
                groups[iv_idx].append(cl_idx)
                cum_cl += clause_objs[cl_idx]["weight"]
                cl_idx += 1
                if (cum_cl / total_w) >= iv_target and len(groups[iv_idx]) >= 1:
                    break
        while cl_idx < n_cl:
            groups[-1].append(cl_idx)
            cl_idx += 1

        for iv_idx, grp in enumerate(groups):
            iv_a, iv_b = intervals[iv_idx]
            iv_dur = max(0.05, iv_b - iv_a)
            grp_w = sum(clause_objs[g]["weight"] for g in grp) or 1.0
            cur_t = iv_a
            for g in grp:
                share = iv_dur * (clause_objs[g]["weight"] / grp_w)
                clause_spans.append((cur_t, cur_t + share))
                cur_t += share

    # 3) Distribute words within each clause proportionally by IPA weight,
    #    snapping internal word boundaries slightly toward nearby RMS energy dips!
    aligned_words = []
    n_rms = len(rms)
    for cl, (c_a, c_b) in zip(clause_objs, clause_spans):
        c_dur = max(0.04, c_b - c_a)
        tot_w = cl["weight"] or 1.0
        n_words = len(cl["words"])

        boundaries = [c_a]
        acc_t = c_a
        for w_idx, w in enumerate(cl["words"]):
            acc_t += c_dur * (w["weight"] / tot_w)
            if w_idx < n_words - 1 and n_rms > 6:
                # Snap word boundary within ±45ms to lowest local RMS energy valley
                center_f = int(round(acc_t / 0.01))
                lo_f = max(1, center_f - 4)
                hi_f = min(n_rms - 2, center_f + 4)
                if hi_f > lo_f:
                    best_f = lo_f + int(np.argmin(rms[lo_f : hi_f + 1]))
                    snapped = best_f * 0.01
                    if boundaries[-1] + 0.04 < snapped < c_b - 0.04:
                        acc_t = acc_t * 0.35 + snapped * 0.65
            boundaries.append(acc_t)
        boundaries[-1] = c_b

        for w_idx, w in enumerate(cl["words"]):
            w_start = round(boundaries[w_idx], 4)
            w_end = round(max(w_start + 0.03, boundaries[w_idx + 1]), 4)
            c_end = cl["charEnd"] if w_idx == n_words - 1 else w["charEnd"]
            aligned_words.append([w_start, w_end, c_end, w["ipa"]])

    return json.dumps({"d": dur, "w": aligned_words}, ensure_ascii=True, separators=(",", ":"))


app = FastAPI(title="Pixy Kokoro TTS Server")


class TTSRequest(BaseModel):
    text: str
    voice: str | None = None
    speed: float | None = None


@app.get("/health")
def health():
    return {"ok": True, "voice": VOICE, "align": True}


@app.post("/tts")
def synthesize(req: TTSRequest):
    text = (req.text or "").strip()
    if not text:
        raise HTTPException(status_code=400, detail="Missing text")

    use_voice = req.voice or VOICE
    use_speed = float(req.speed or SPEED)
    cache_key = (text, use_voice, use_speed)

    cached = wav_cache.get(cache_key)
    if cached is not None:
        wav_cache.move_to_end(cache_key)
        wav_bytes, align_json = cached
        return Response(
            content=wav_bytes,
            media_type="audio/wav",
            headers={"X-Pixy-Align": align_json},
        )

    with synth_lock:
        cached_inner = wav_cache.get(cache_key)
        if cached_inner is not None:
            wav_cache.move_to_end(cache_key)
            wav_bytes, align_json = cached_inner
            return Response(
                content=wav_bytes,
                media_type="audio/wav",
                headers={"X-Pixy-Align": align_json},
            )

        samples, sample_rate = kokoro.create(
            text,
            voice=use_voice,
            speed=use_speed,
            lang="en-us",
        )
        align_json = _align_text_to_audio(text, samples, sample_rate)

    buf = io.BytesIO()
    sf.write(buf, samples, sample_rate, format="WAV")
    wav_bytes = buf.getvalue()

    wav_cache[cache_key] = (wav_bytes, align_json)
    if len(wav_cache) > MAX_CACHE_ITEMS:
        wav_cache.popitem(last=False)

    return Response(
        content=wav_bytes,
        media_type="audio/wav",
        headers={"X-Pixy-Align": align_json},
    )


if __name__ == "__main__":
    print("\n[Kokoro TTS] Ready on http://127.0.0.1:8000/tts\n", flush=True)
    uvicorn.run(app, host="127.0.0.1", port=8000, log_config=None)
