// the same server as ../serve.mjs, and a place for the pictures that the checks take
import { mkdirSync } from "node:fs"; mkdirSync("look", { recursive: true }); export { serve } from "../serve.mjs";
