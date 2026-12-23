// The made-up project of the demo: a web shop. Names only, as `git ls-files` would give them. A real project sends its own list.
import { dice } from "../../engine/weave.js";
const SHAPE = {
  "src/payments": [22, "retry checkout queue refund mock-server ledger currency tax intent webhook receipt split limits fraud card wallet"], "src/payments/providers": [9, "card bank wallet voucher invoice"], "src/search": [14, "query index rank tokens suggest facets synonyms"],
  "src/auth": [16, "session passkey login token roles invite guard"], "src/billing": [13, "total lines invoice plan discount"], "src/cart": [15, "cart line merge stock price shipping"], "src/catalog": [19, "product variant image category price import"],
  "src/ui": [18, "theme layout router toast modal"], "src/ui/components": [46, "button field card table list menu tabs badge avatar slider dialog panel picker"], "src/ui/icons": [38, "arrow cart star lock user search heart truck bell leaf"], "src/ui/pages": [22, "home product checkout account orders help"],
  "src/api": [17, "router client errors schema limits health"], "src/api/routes": [28, "orders carts users products payments search images"], "src/db": [12, "pool schema seed tenant"], "src/db/migrations": [52, "add-orders add-index split-users add-refunds drop-old"], "src/jobs": [13, "mail cleanup export sync"], "src/mail": [16, "welcome receipt reset shipped"],
  test: [18, "checkout refund search login cart tax"], "test/fixtures": [30, "order user cart product webhook"], "test/e2e": [16, "buy return signup browse"], docs: [15, "payments setup search deploy style"], "docs/guides": [18, "refunds imports themes roles"], scripts: [13, "build release seed check"],
  "packages/money": [14, "add round format parse"], "packages/logger": [9, "line sink level"], "packages/ui-kit": [34, "button input grid tokens colors space"], "public/images": [40, "hero shoe lamp chair cup shelf"], "public/fonts": [8, "text title"], ".github/workflows": [6, "test release lint"], config: [11, "base local test staging"],
};
const ENDS = { test: ".test.ts", "test/fixtures": ".json", "test/e2e": ".spec.ts", docs: ".md", "docs/guides": ".md", scripts: ".mjs", "public/images": ".webp", "public/fonts": ".woff2", ".github/workflows": ".yml", config: ".json", "src/db/migrations": ".sql", "src/ui/components": ".tsx", "src/ui/icons": ".svg", "src/ui/pages": ".tsx" };
const FIXED = ["package.json", "README.md", "tsconfig.json", "LICENSE", ".gitignore", "CHANGELOG.md", "src/index.ts", "src/router.ts", "test/checkout.test.ts", "docs/payments.md", "src/payments/retry.ts", "src/payments/checkout.ts", "src/payments/queue.ts", "src/auth/session.ts", "src/billing/total.ts", "src/search/query.ts", "notes.md"];
export const demoFiles = () => {
  const all = new Set(FIXED), d = dice("shop"), more = ["", "-list", "-item", "-form", "-types", "-helpers", "-store", "-view", "-small", "-new"];
  for (const [dir, [n, words]] of Object.entries(SHAPE)) { const w = words.split(" "); for (let i = 0; i < n; i++) { const name = dir.endsWith("migrations") ? `${String(i + 1).padStart(4, "0")}-${w[i % w.length]}` : `${w[i % w.length]}${more[Math.floor(i / w.length) % more.length]}`; all.add(`${dir}/${name}${ENDS[dir] ?? ".ts"}`); if (i % 5 === 4 && dir.startsWith("src/") && !ENDS[dir]) d(); } }
  return [...all].sort();
};
