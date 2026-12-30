"""Record script.txt with the local Kokoro voice; write one WAV and its cue sheet.

    python narrate.py MODEL.onnx VOICES.bin OUT_DIR

Sentences are cached in OUT_DIR/takes, so only changed ones are spoken again.
"""

import hashlib
import json
import pathlib
import sys

import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro
from script import parse

RATE, LEAD, TAIL = 24000, 0.45, 0.65
SENTENCE, LINE = 0.2, 0.42  # pauses
EXTRA = {"intro": 0.8, "explode": 1.6, "cut": 1.2, "why": 1.8, "roadmap": 1.6, "heat": 1.4, "catch-supply": 1.4, "verdict": 2.2, "close": 1.2, "sources": 9.0}

model, voices, out = sys.argv[1], sys.argv[2], pathlib.Path(sys.argv[3])
takes = out / "takes"
takes.mkdir(parents=True, exist_ok=True)
voice = None
track, sheet, clock = [], [], 0.0


def push(samples):
    global clock
    track.append(samples)
    clock += len(samples) / RATE


def say(words):
    global voice
    path = takes / f"{hashlib.sha1(words.encode()).hexdigest()[:16]}.npy"
    if not path.exists():
        voice = voice or Kokoro(model, voices)
        audio, rate = voice.create(words, voice="am_michael", speed=1.05, lang="en-us")
        assert rate == RATE
        loud = np.flatnonzero(np.abs(audio) > 0.01)
        np.save(path, audio[max(0, loud[0] - 600) : loud[-1] + 1800].astype(np.float32))
    return np.load(path)


for beat in parse():
    start, spoken, cues = clock, [], []
    push(np.zeros(int(LEAD * RATE), np.float32))
    for line in beat["lines"]:
        for words, marks in line:
            audio = say(words)
            a, b = clock - start, clock - start + len(audio) / RATE
            spoken.append([round(a, 3), round(b, 3), words])
            cues += [[round(a + (b - a) * at, 3), kind, args] for kind, args, at in marks]
            push(audio)
            push(np.zeros(int(SENTENCE * RATE), np.float32))
        push(np.zeros(int((LINE - SENTENCE) * RATE), np.float32))
    push(np.zeros(int((TAIL + EXTRA.get(beat["id"], 0)) * RATE), np.float32))
    sheet.append({"id": beat["id"], "clip": beat["clip"], "chapter": beat["chapter"], "start": round(start, 3), "length": round(clock - start, 3), "lines": spoken, "cues": cues})

sf.write(out / "voice.wav", np.concatenate(track), RATE)
(out / "cues.json").write_text(json.dumps(sheet, indent=1))
print(f"{clock / 60:.1f} min, {len(sheet)} beats")
