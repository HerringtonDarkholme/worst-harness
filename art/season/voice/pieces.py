import json, wave, sys
import numpy as np
def load(i):
    w = wave.open(f"take{i}.wav"); return np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768, w.getframerate()
def pieces(x, sr, db=-44, gap=0.22):
    n = sr // 100; e = np.sqrt((x[: len(x) // n * n].reshape(-1, n) ** 2).mean(1)); on = e > 10 ** (db / 20); out = []
    for k in np.flatnonzero(on):
        if out and (k - out[-1][1]) / 100 <= gap: out[-1][1] = k + 1
        else: out.append([k, k + 1])
    return [(a / 100, b / 100, 20 * np.log10(np.abs(x[a * n : b * n]).max() + 1e-9), 20 * np.log10(np.sqrt((x[a * n : b * n] ** 2).mean()) + 1e-9)) for a, b in out if b - a >= 4]
if __name__ == "__main__":
    for i in (1, 2, 3):
        x, sr = load(i); words = [w for s in json.load(open(f"take{i}.json")) for w in s["words"]]; ps = pieces(x, sr); heard = [""] * len(ps)
        for w in words:
            m = (w["start"] + w["end"]) / 2; best = max(range(len(ps)), key=lambda k: (min(ps[k][1], w["end"]) - max(ps[k][0], w["start"]), -abs((ps[k][0] + ps[k][1]) / 2 - m))); heard[best] += w["word"].strip()
        print(f"== take{i}"); print("\n".join(f"{a:.2f}-{b:.2f} rms{r:.0f} pk{p:.0f} {h or '.'}" for (a, b, p, r), h in zip(ps, heard)))
