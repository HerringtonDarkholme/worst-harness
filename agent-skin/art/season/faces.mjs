import { defs, head, MOODS } from "./sonnet.mjs"; import { group } from "./ink.mjs"; const only = process.argv[2];
process.stdout.write(`<defs>${defs}</defs>` + (only ? group(head(only), { x: 450, y: 480, scale: 2.4 }) : Object.keys(MOODS).map((m, i) => group(head(m), { x: 230 + (i % 3) * 430, y: 300 + Math.floor(i / 3) * 440, scale: 1.25 })).join("")));
