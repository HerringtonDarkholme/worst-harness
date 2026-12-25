// Checks a message from the page before it goes to an agent.
export const MAX_IMAGES = 5, MAX_IMAGE = 5 * 1024 * 1024, MAX_TEXT = 200_000;
// Base64 makes data a third larger; the rest leaves room for the text and the JSON around it.
export const MAX_MESSAGE = MAX_IMAGES * Math.ceil(MAX_IMAGE / 3) * 4 + 4 * MAX_TEXT;

const STARTS = { "image/png": (b) => b.toString("latin1", 0, 8) === "\x89PNG\r\n\x1a\n", "image/jpeg": (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff, "image/gif": (b) => /^GIF8[79]a/.test(b.toString("latin1", 0, 6)), "image/webp": (b) => b.toString("latin1", 0, 4) === "RIFF" && b.toString("latin1", 8, 12) === "WEBP" };

// A message as the person typed it.
export const asTyped = ({ text, shell }) => `${shell ? "! " : ""}${text ?? ""}`;

export const readOrder = ({ text = "", images = [], later, shell }) => {
  if (typeof text !== "string" || text.length > MAX_TEXT) return { problem: "That message is too long to send." };
  if (!Array.isArray(images) || images.length > MAX_IMAGES) return { problem: `A message can carry at most ${MAX_IMAGES} images.` };
  for (const [i, image] of images.entries()) {
    const { media, data } = image ?? {}, nth = `Image ${i + 1}`;
    if (!Object.hasOwn(STARTS, media)) return { problem: `${nth} must be a PNG, JPEG, GIF or WebP.` };
    if (typeof data !== "string" || data.length % 4 || !/^[A-Za-z0-9+/]+={0,2}$/.test(data)) return { problem: `${nth} did not arrive in one piece.` };
    if (Buffer.byteLength(data, "base64") > MAX_IMAGE) return { problem: `${nth} is larger than 5 MB.` };
    if (!STARTS[media](Buffer.from(data.slice(0, 32), "base64"))) return { problem: `${nth} is not really a ${media.slice(6)} file.` };
  }
  if (!text.trim() && !images.length) return {};
  return { order: { text, images: images.map(({ media, data }) => ({ media, data })), later: later === true, ...(shell === true && { shell: true }) } };
};
