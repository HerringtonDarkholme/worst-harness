// Live tokens per second.
//
// How accurate it is: the API streams text, not token counts, so tokens are estimated from the number of
// characters. The estimate starts at 2.8 characters a token and is corrected each time a message ends and its
// real count arrives. Hidden thinking uses the running estimate that Claude Code sends, which came within 2% of
// the real count when measured. Expect about 20% error on text in the first message and less after that.
// Tokens arrive in bursts, so the value is an average over the last 3 seconds and still moves around.
// Only the main agent is counted, not subagents. It measures delivery to this machine.
const WINDOW = 3000;

export function createRate() {
  let samples = [], perToken = 2.8, chars = 0;
  return {
    text(count, now = Date.now()) { chars += count; samples.push([now, count / perToken]); },
    hidden(tokens, now = Date.now()) { samples.push([now, tokens]); },
    // Called with the real count of a finished message, without its thinking tokens.
    settle(tokens) {
      if (tokens >= 40 && chars) perToken = Math.min(8, Math.max(1.5, perToken * 0.5 + (chars / tokens) * 0.5));
      chars = 0;
    },
    clear() { samples = []; },
    value(now = Date.now()) {
      samples = samples.filter(([at]) => now - at < WINDOW);
      if (!samples.length) return 0;
      const span = Math.min(WINDOW, Math.max(1000, now - samples[0][0]));
      return Math.round((samples.reduce((sum, [, n]) => sum + n, 0) * 1000) / span);
    },
  };
}
