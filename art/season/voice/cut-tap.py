# Cuts the lines for tapping her from one recording: python3 cut-tap.py recording.wav outdir
import os, sys, wave
import numpy as np
from cut import clip, f0
C = {"tap-hair-1": (0, 4.56), "tap-hair-2": (5.32, 8.81), "tap-cheek-1": (9.66, 13.20), "tap-cheek-2": (14.21, 17.16), "tap-yes-1": (18.11, 19.70), "tap-work-1": (20.65, 23.50), "tap-wait-1": (24.30, 26.11),
     "tap-many-1": (27.04, 30.66), "tap-many-2": (31.53, 35.17), "tap-done-1": (36.12, 38.61), "tap-night-1": (39.37, 44.57), "tap-wake-1": (45.33, 49.22)}
if __name__ == "__main__":
    w = wave.open(sys.argv[1]); sr = w.getframerate(); x = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768; os.makedirs(sys.argv[2], exist_ok=True)
    print("pitch low/mid/high Hz", f0(x, sr), "clipped", int((np.abs(x) > .999).sum()))
    for n, (a, b) in C.items():
        y = clip(x, sr, a, b); o = wave.open(f"{sys.argv[2]}/{n}.wav", "w"); o.setnchannels(1); o.setsampwidth(2); o.setframerate(sr); o.writeframes((y * 32767).astype(np.int16).tobytes()); o.close(); print(n, round(len(y) / sr, 2), "s  edges", *(round(20 * np.log10(np.abs(v).max() + 1e-9)) for v in (y[int(.03*sr):int(.06*sr)], y[-int(.14*sr):-int(.1*sr)])))
