"""Record narration.json with the local Kokoro voice; write one WAV and its cue sheet.

    python narrate.py MODEL.onnx VOICES.bin OUT_DIR
"""

import json
import pathlib
import sys

import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro

RATE, LEAD, GAP = 24000, 0.5, 0.28
TAIL = {"hero": 0.3, "wrap": 1.8, "curve": 1.6, "metals": 1.8, "explode": 0.9, "maker": 0.7, "plates": 1.2, "make": 0.9, "heat": 1.0, "alu": 1.6, "loss": 0.8, "joints": 1.2, "coating": 1.4, "tooling": 1.4, "layout": 1.0, "warm": 0.8,
    "loss_use": 1.0, "joints_use": 1.0, "coating_use": 1.0, "tooling_use": 1.2, "layout_use": 1.2, "warm_use": 1.0,
    "verdict": 2.0, "close": 5.5}

model, voices, out = sys.argv[1], sys.argv[2], pathlib.Path(sys.argv[3])
script = json.loads((pathlib.Path(__file__).parent / "narration.json").read_text())
voice = Kokoro(model, voices)
track, cues, clock = [], {}, 0.0


def push(samples):
    global clock
    track.append(samples)
    clock += len(samples) / RATE


for beat, lines in script.items():
    start, marks = clock, []
    push(np.zeros(int(LEAD * RATE), np.float32))
    for line in lines:
        audio, rate = voice.create(line, voice="am_michael", speed=1.05, lang="en-us")
        assert rate == RATE
        loud = np.flatnonzero(np.abs(audio) > 0.01)
        audio = audio[max(0, loud[0] - 600) : loud[-1] + 1800].astype(np.float32)
        marks.append([round(clock - start, 3), round(clock - start + len(audio) / RATE, 3), line])
        push(audio)
        push(np.zeros(int(GAP * RATE), np.float32))
    push(np.zeros(int(TAIL.get(beat, 0.6) * RATE), np.float32))
    cues[beat] = {"start": round(start, 3), "length": round(clock - start, 3), "lines": marks}

sf.write(out / "voice.wav", np.concatenate(track), RATE)
(out / "cues.json").write_text(json.dumps(cues, indent=1))
print(f"{clock:.1f}s")
