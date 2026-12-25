import wave, os, numpy as np
from pieces import load, pieces
C = {  # start and end in seconds for take 1, 2, 3
 "start-1": [(0, 1.86), (0, 2.24), (.07, 1.91)], "start-2": [(2.42, 5.15), (2.84, 6.61), (2.35, 5.54)], "start-3": [(6.75, 9.31), (8.08, 11.71), (7.26, 9.27)],
 "done-1": [(9.87, 11.30), (14.04, 15.92), (11.13, 13.19)], "done-2": [(12.36, 13.93), (17.30, 18.58), (16.46, 17.80)], "done-3": [(17.02, 19.15), (20.90, 22.83), (21.49, 23.46)],
 "fail-1": [(21.24, 26.05), (26.08, 28.99), (26.33, 29.40)], "fail-2": [(27.49, 31.45), (30.43, 33.57), (31.69, 34.94)], "fail-3": [(34.44, 37.34), (35.76, 38.19), (37.15, 39.29)],
 "rest-1": [(40.99, 46.25), (40.77, 45.10), (43.31, 49.08)], "rest-2": [(50.79, 53.89), (46.96, 50.39), (51.40, 54.87)], "wake-1": [(54.54, 61.48), (51.07, 57.79), (55.63, 61.91)],
 "goal-1": [(62.06, 65.02), (58.42, 62.00), (63.52, 66.15)], "finale-1": [(65.64, 70.45), (62.83, 67.07), (69.76, 73.23)], "finale-2": [(71.06, 74.19), (67.70, 70.26), (75.13, 77.92)],
 "ask-1": [(74.79, 75.78), (71.02, 72.37), (79.99, 81.24)], "ask-2": [(77.07, 83.94), (73.99, 76.59), (83.03, 86.33)], "pick-1": [(87.74, 88.60), (78.31, 78.95), (88.28, 89.06)] }
def rms(v): v = v[np.abs(v) > 10 ** (-40 / 20)]; return 20 * np.log10(np.sqrt((v ** 2).mean()) + 1e-9)
def clip(x, sr, a, b, longest=.42):
    a, b = max(0, a - .04), min(len(x) / sr, b + .12); y = x[int(a * sr): int(b * sr)].copy(); out, last = [], 0
    ps = pieces(y, sr, gap=longest)
    for p, q in zip(ps, ps[1:]):  # shorten long silences inside a line, cut in the middle of them
        hole = q[0] - p[1]; s, e = int((p[1] + longest / 2) * sr), int((q[0] - longest / 2) * sr)
        if e > s: f = min(120, (e - s) // 2 + 1, s - last); part = y[last:s].copy(); part[-f:] *= np.linspace(1, 0, f); out.append(part); y[e:e + f] *= np.linspace(0, 1, f); last = e
    out.append(y[last:]); y = np.concatenate(out); y *= 10 ** (np.clip((-18 - rms(y)) * .7, -8, 8) / 20)
    top = np.abs(y).max(); y *= min(1, .84 / top); i, o = int(.012 * sr), int(.07 * sr); y[:i] *= np.linspace(0, 1, i); y[-o:] *= np.linspace(1, 0, o)
    return np.concatenate([np.zeros(int(.03 * sr), np.float32), y, np.zeros(int(.08 * sr), np.float32)])
def f0(x, sr):
    r = []
    for k in range(0, len(x) - 1200, 600):
        v = x[k:k + 1200]
        if np.sqrt((v ** 2).mean()) < .05: continue
        c = np.correlate(v, v, "full")[1199:]; lo, hi = sr // 500, sr // 120; j = lo + c[lo:hi].argmax()
        if c[j] > .5 * c[0]: r.append(sr / j)
    return np.percentile(r, [10, 50, 90]).round()
if __name__ == "__main__":
    for i in (1, 2, 3):
        x, sr = load(i); os.makedirs(f"cut{i}", exist_ok=True); print(f"take{i} pitch low/mid/high Hz", f0(x, sr), "clipped samples", int((np.abs(x) > .999).sum()))
        for n, t in C.items():
            y = clip(x, sr, *t[i - 1]); w = wave.open(f"cut{i}/{n}.wav", "w"); w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes((y * 32767).astype(np.int16).tobytes()); w.close()
