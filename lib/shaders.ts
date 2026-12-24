import { gzipSync } from "node:zlib";

import type { Control, Spots, Tag } from "./controls";
import details from "./generated/shader-details.json";
import data from "./generated/shaders.json";
import type { Live } from "./live";
import type { MixStart } from "./mix-link";
import { groupKeys, shaderGroups, type ShaderEntry } from "./shader-groups";

export * from "./shader-groups";

export interface Shader extends ShaderEntry {
  slug: string;
  /** Tên component trong file. */
  own: string;
  description: string;
  src?: string;
  to?: string;
  /** Tên video mẫu mà nó chạy. */
  film?: string;
  scene?: "cut" | "pointer" | "press" | "html" | "camera";
  pointer: boolean;
  /** Tên trong thư mục ví dụ của bản gốc, khi cả mã shader nằm trong file. */
  origin?: string;
}
export interface ShaderDetail {
  uses: string[];
  controls: Control[];
  spots: Spots;
  tag: Tag;
  props: { name: string; type: string; default?: string; description: string }[];
  code: string;
  usage: string;
  usageTag: Tag;
  /** Vài shader không làm lớp trong Shader Mixer được thì không có. */
  mix?: MixStart;
  /** Mã shader nằm hết trong file thì sửa được ngay trên trang. */
  live?: Live;
}

const place = ({ id, group }: ShaderEntry) => {
  const at = shaderGroups[group].first.indexOf(id);
  return groupKeys.indexOf(group) * 100 + (at < 0 ? 99 : at);
};
/** Tất cả shader, theo nhóm, món đẹp đứng trước. */
export const shaders = (data as unknown as Shader[]).toSorted((a, b) => place(a) - place(b) || a.title.localeCompare(b.title));
for (const key of groupKeys) for (const id of shaderGroups[key].first) if (!shaders.some((s) => s.id === id && s.group === key)) throw new Error(`lib/shader-groups.ts: nhóm ${key} không có shader "${id}"`);

export const shaderDetail = (id: string) => (details as unknown as Record<string, ShaderDetail>)[id];
/** Phần đủ để hiện trong danh sách và tìm kiếm. */
export const shaderEntry = ({ id, title, kind, group, tags }: Shader): ShaderEntry => ({ id, title, kind, group, tags });
export const shaderSize = (id: string) => `${(gzipSync(shaderDetail(id).code).length / 1024).toFixed(1)} KB`;
/** Chỗ đọc mã gốc của shader này. */
export const originalOf = ({ own, origin }: Shader) => `https://github.com/shader-effects-inc/shaders/${origin ? `blob/main/packages/core/examples/agent/${origin}.ts` : `tree/main/packages/core/src/shaders/${own.replace(/Shader$/, "")}`}`;
