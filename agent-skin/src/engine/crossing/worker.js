// The crossing runs here, so that it goes on while the page is busy with building the next theme.
import { createStage } from "./stage.js";
import { VARIANTS } from "./variants.js";
let stage = null, wait = 0, last = 0, on = false, told = false; const frames = [];
const fail = (error) => { on = false; try { stage?.dispose(); } catch {} stage = null; postMessage({ type: "failed", message: `${error?.message ?? error}` }); };
const frame = (now) => {
  if (!on) return; requestAnimationFrame(frame); if (wait > 1) return; // the chip has enough to do
  const gone = Math.max(0, now - last); last = now; try {
    const more = stage.step(frames.length ? Math.min((frames.at(-1) > 50 && frames.length > 1) ? 0.12 : 0.034, gone / 1000) : 0); /* after one stop it goes on where it was, instead of jumping. When the chip is slow all the time, it keeps to the clock */ if (frames.length < 2000) frames.push(gone); wait++; const first = frames.length === 1;
    stage.device.queue.onSubmittedWorkDone().then(() => { wait--; if (first) postMessage({ type: "shown" }); }, () => {}); if (!told && stage.state.since >= 0) { told = true; postMessage({ type: "coming" }); } if (!more) { on = false; postMessage({ type: "done", frames, begun: stage.begun }); }
  } catch (error) { fail(error); }
};
onmessage = async ({ data }) => {
  try {
    if (data.type === "warm") { for (const name of Object.keys(VARIANTS)) { const s = new OffscreenCanvas(64, 40), c = new OffscreenCanvas(64, 40); c.getContext("2d").fillRect(0, 0, 64, 40); const w = await createStage(s, { name, picture: c.transferToImageBitmap(), size: [64, 40] }); w.step(0); await w.device.queue.onSubmittedWorkDone(); w.dispose(); } postMessage({ type: "warm" }); }
    else if (data.type === "open") { stage = await createStage(data.canvas, data); on = true; last = performance.now(); requestAnimationFrame(frame); }
    else if (data.type === "arrive") await stage?.arrive(data.picture); else if (data.type === "close") { on = false; stage?.dispose(); stage = null; postMessage({ type: "closed" }); }
  } catch (error) { fail(error); }
};
