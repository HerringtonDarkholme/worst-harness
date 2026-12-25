// The large faces: which of them a text asks for
import assert from "node:assert/strict"; import { existsSync, readFileSync } from "node:fs"; import { test } from "node:test";
const { facesFor } = await import("../src/engine/fonts.js");
test("everyday letters do not read the rare ones", () => {
  assert.deepEqual(facesFor("请帮我修复登录页面的错误", "zh"), ["Rounded Han"]); assert.deepEqual(facesFor("請幫我修復登入頁面的錯誤", "zh"), ["Rounded Han"]);
  assert.deepEqual(facesFor("ログインの不具合を直してください", "ja"), ["Zen Maru"]); assert.deepEqual(facesFor("ログインの不具合", "ja", true), ["Code J"]); assert.deepEqual(facesFor("로그인 오류를 고쳐 주세요", "ko"), ["Jua K"]);
});
test("one rare letter reads its own piece, and nothing more", () => {
  assert.deepEqual(facesFor("这个字：龘", "zh"), ["Rounded Han", "Rounded Han Rare"]); assert.deepEqual(facesFor("憂鬱な薔薇", "ja"), ["Zen Maru", "Zen Maru Rare"]); assert.deepEqual(facesFor("憂鬱な薔薇", "ja", true), ["Code J"]); assert.deepEqual(facesFor("𠮷野家", "ja"), ["Zen Maru", "Zen Maru Rare", "Rounded Han", "Rounded Han Rare"]);
  assert.deepEqual(facesFor("这是", "ja"), ["Zen Maru", "Zen Maru Rare", "Rounded Han"]); // a Chinese letter in a Japanese message
});
test("every file that is asked for lies there", () => { for (const [, f] of readFileSync(new URL("../src/engine/fonts.js", import.meta.url), "utf8").matchAll(/"([\w-]+\.woff2)"/g)) assert.ok(existsSync(new URL(`../assets/fonts/season/${f}`, import.meta.url)), f); });
