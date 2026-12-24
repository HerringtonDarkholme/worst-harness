// "Save as video": the film of a session (src/film.js) plays once more, and what is seen and heard becomes a file. All of it happens in this page; nothing is sent anywhere.
//   createSaver({ root, canvas, film, kit, seat, font })     seat(on)   gives the picture the size of the video, and back; the promise is kept when the picture is ready     kit()   the sound of the theme (src/engine/sound.js), or null
//   place(y, size)   where the button stands and how large its letters are, in pixels; null: it is not there
// X takes MP4 only. Chrome, Edge and Safari can write it; another browser makes WebM, and then the button says so.
const TYPES = ["video/mp4;codecs=avc1.640028,mp4a.40.2", "video/mp4;codecs=avc1,mp4a.40.2", "video/mp4", "video/webm;codecs=vp9,opus", "video/webm"], MOST = 20e6, SOUND = 128_000, SHARE = 0.47; // bytes of the whole file; bits of sound in a second; how much of it the encoder is asked for: at 60 pictures in a second Chrome writes twice what it is told
export const videoType = () => (globalThis.MediaRecorder && HTMLCanvasElement.prototype.captureStream ? TYPES.find((t) => MediaRecorder.isTypeSupported(t)) ?? null : null);

export function createSaver({ root, canvas, film, kit, seat, font }) {
  const type = videoType(), button = document.createElement("button"); let running = null, note = "", shown = null, told = ""; button.type = "button"; button.className = "save"; button.hidden = true;
  button.style.cssText = `position:absolute;left:50%;transform:translateX(-50%);padding:.55em 1.2em;border:1px solid rgba(150,212,240,.35);border-radius:4px;background:rgba(10,16,26,.88);color:#c3d6e2;font-family:${font};font-weight:600;cursor:pointer;white-space:nowrap;z-index:3`; root.append(button);
  const say = () => { const left = running && Math.max(0, Math.ceil(film.length - film.time)), text = running ? (running.ready ? `Recording, ${left} s left. Keep this window in front. Click to stop` : "Getting ready") : note || (type?.startsWith("video/mp4") ? "Save as video" : "Save as video (WebM, X takes only MP4)"); if (text !== told) button.textContent = told = text; };
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const record = async () => {
    const run = (running = { stop: "", ready: false }); let tape = null, tap = null, blob = null; note = ""; say(); const hidden = () => { if (document.hidden) run.stop = "The window was in the background. Once more?"; }; document.addEventListener("visibilitychange", hidden);
    try {
      film.rewind(); await seat(true); if (run.stop) return;
      const stream = canvas.captureStream(60), k = kit(); if (k) { await k.ctx.resume(); const to = k.ctx.createMediaStreamDestination(); tap = k.gain(0); k.tail.connect(tap); tap.connect(to); tap.gain.setTargetAtTime(1, k.ctx.currentTime, 0.12); stream.addTrack(to.stream.getAudioTracks()[0]); }
      const parts = [], bits = Math.floor(((MOST * 8) / (film.length + 0.5)) * SHARE) - SOUND; tape = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: Math.min(12e6, bits), audioBitsPerSecond: SOUND }); tape.ondataavailable = (e) => { if (e.data.size) parts.push(e.data); }; const over = new Promise((done, fail) => { tape.onstop = done; tape.onerror = (e) => fail(e.error ?? new Error("The recording stopped.")); }); over.catch(() => {});
      tape.start(1000); run.ready = true; film.release(); let soft = false; while (!film.over && !run.stop && tape.state === "recording") { if (!soft && tap && film.length - film.time < 0.8) { soft = true; tap.gain.setTargetAtTime(0, k.ctx.currentTime, 0.22); } say(); await wait(60); }
      if (tape.state === "recording") tape.stop(); await over; if (!run.stop) blob = new Blob(parts, { type: type.split(";")[0] });
    } catch (e) { run.stop = "The video could not be made. Once more?"; console.error(e); }
    finally { document.removeEventListener("visibilitychange", hidden); if (tape?.state === "recording") tape.stop(); if (tap) { kit()?.tail.disconnect(tap); tap.disconnect(); } film.release(); film.finish(); await seat(false); running = null; note = run.stop; say(); }
    if (blob) { const a = document.createElement("a"), name = `worst-harness-session.${/mp4/.test(type) ? "mp4" : "webm"}`; a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60_000); note = `Saved, ${(blob.size / 1e6).toFixed(0)} MB. Look in your downloads`; api.last = blob; say(); }
  };
  button.addEventListener("click", (e) => { e.stopPropagation(); if (running) { running.stop = "Stopped. Save as video?"; say(); } else record(); }); for (const n of ["pointerdown", "pointerup", "keydown"]) button.addEventListener(n, (e) => e.stopPropagation());
  const api = {
    last: null, get running() { return !!running; },
    place(at) { const on = !!type && (!!at || !!running), key = on ? (running ? "low" : at.map(Math.round).join()) : ""; say(); if (key === shown) return; shown = key; button.hidden = !on; if (!on) return; if (running) Object.assign(button.style, { top: "", bottom: "10px", fontSize: "13px" }); else Object.assign(button.style, { top: `${at[0]}px`, bottom: "", fontSize: `${Math.max(13, at[1])}px` }); },
    dispose() { if (running) running.stop = "Stopped"; button.remove(); },
  };
  return api;
}
