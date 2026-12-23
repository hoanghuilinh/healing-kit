// Cho script dùng lại hàm trong lib. File ở đó viết cho Next: import không ghi đuôi, JSON không khai kiểu.
// Import file này trước, rồi mới `await import("../lib/….ts")`.
import { registerHooks } from "node:module";
import path from "node:path";

registerHooks({
  resolve(name, context, next) {
    const found = next(name.startsWith(".") && !path.extname(name) ? `${name}.ts` : name, context);
    return found.url.endsWith(".json") ? { ...found, importAttributes: { type: "json" } } : found;
  },
});
