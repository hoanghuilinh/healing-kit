import type { Entry } from "./categories";
import data from "./generated/catalog.json";

export * from "./categories";

export const catalog = (data as Entry[]).filter((entry) => entry.status === "stable");
