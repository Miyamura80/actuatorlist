"""Record the narration in story.py with the local Kokoro voice.

    python narrate.py MODEL.onnx VOICES.bin OUT_DIR

Writes one WAV and cues.json, and keeps each spoken line in OUT_DIR/lines, so a
changed line is the only one recorded again.
"""

import hashlib
import json
import pathlib
import sys

import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro
from story import BEATS, shown, spoken

RATE, LEAD, GAP = 24000, 0.55, 0.34
VOICE, SPEED = "am_michael", 1.05


def record(voice, text, store):
    path = store / f"{hashlib.sha1(f'{VOICE}{SPEED}{text}'.encode()).hexdigest()[:16]}.wav"
    if not path.exists():
        audio, rate = voice.create(text, voice=VOICE, speed=SPEED, lang="en-us")
        assert rate == RATE
        loud = np.flatnonzero(np.abs(audio) > 0.01)
        sf.write(path, audio[max(0, loud[0] - 600) : loud[-1] + 1800], RATE)
    return sf.read(path, dtype="float32")[0]


def main():
    model, voices, out = sys.argv[1], sys.argv[2], pathlib.Path(sys.argv[3])
    store = out / "lines"
    store.mkdir(parents=True, exist_ok=True)
    voice = Kokoro(model, voices)
    track, cues, clock = [], {}, 0.0

    def push(samples):
        nonlocal clock
        track.append(samples)
        clock += len(samples) / RATE

    def rest(seconds):
        push(np.zeros(int(seconds * RATE), np.float32))

    for beat in BEATS:
        start, marks = clock, []
        rest(LEAD)
        for text, *_ in beat["lines"]:
            audio = record(voice, spoken(text), store)
            begin = clock - start
            marks.append([round(begin, 3), round(begin + len(audio) / RATE, 3), shown(text)])
            push(audio)
            rest(GAP)
        rest(beat["tail"])
        cues[beat["name"]] = {"start": round(start, 3), "length": round(clock - start, 3), "lines": marks}
    sf.write(out / "voice.wav", np.concatenate(track), RATE)
    (out / "cues.json").write_text(json.dumps(cues, indent=1))
    print(f"{clock:.1f}s")


if __name__ == "__main__":
    main()
