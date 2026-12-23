// The names of the recordings that are there.
import { readdirSync } from "node:fs"; export const LINES = readdirSync(new URL("../assets/season/voice/", import.meta.url)).filter((f) => /-ja\.\w+$/.test(f)).map((f) => f.replace(/-ja\.\w+$/, ""));
