"use client";

import * as React from "react";

const EVENT = "kit:url";
const subscribe = (notify: () => void) => {
  const back = () => {
    draft = null;
    notify();
  };
  window.addEventListener("popstate", back);
  window.addEventListener(EVENT, notify);
  return () => {
    window.removeEventListener("popstate", back);
    window.removeEventListener(EVENT, notify);
  };
};

// Safari chỉ cho đổi thanh địa chỉ 100 lần trong 30 giây, mà kéo một núm là vài chục lần mỗi giây.
// Nên trang đổi ngay theo bản nháp, còn thanh địa chỉ viết theo sau, cách nhau ít nhất 350 ms.
const PACE = 350;
let draft: { path: string; search: string } | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;
let last = -PACE;
const current = () => (draft?.path === location.pathname ? draft.search : location.search);
function write() {
  clearTimeout(timer);
  timer = undefined;
  if (draft?.path === location.pathname) window.history.replaceState(window.history.state, "", location.pathname + draft.search + location.hash);
  draft = null;
  last = performance.now();
}

/** Trạng thái trên URL. HTML dựng sẵn luôn là mặc định, giá trị thật có ngay sau khi hydrate. */
export function useUrl() {
  const search = React.useSyncExternalStore(subscribe, current, () => "");
  const params = React.useMemo(() => new URLSearchParams(search), [search]);
  return [params, patch] as const;
}
/** Sửa vài mục trong địa chỉ, những mục khác giữ nguyên. */
export function patch(changes: Record<string, string | null | undefined>) {
  const next = new URLSearchParams(current());
  for (const [key, value] of Object.entries(changes)) {
    if (value === null || value === undefined) next.delete(key);
    else next.set(key, value);
  }
  const text = next.toString();
  draft = { path: location.pathname, search: text ? `?${text}` : "" };
  const wait = last + PACE - performance.now();
  if (wait <= 0) write();
  else timer ??= setTimeout(write, wait);
  window.dispatchEvent(new Event(EVENT));
}

/** Giá trị nhớ trong trình duyệt, đồng bộ giữa các phần của trang. */
export function useStored<T extends string>(key: string, fallback: T) {
  const read = () => {
    try {
      return (localStorage.getItem(key) as T | null) ?? fallback;
    } catch {
      return fallback;
    }
  };
  const value = React.useSyncExternalStore(
    (notify) => {
      window.addEventListener("storage", notify);
      window.addEventListener(`kit:${key}`, notify);
      return () => {
        window.removeEventListener("storage", notify);
        window.removeEventListener(`kit:${key}`, notify);
      };
    },
    read,
    () => fallback,
  );
  const set = (next: T) => {
    try {
      localStorage.setItem(key, next);
    } catch {}
    window.dispatchEvent(new Event(`kit:${key}`));
  };
  return [value, set] as const;
}

/** Những component người dùng đã copy hoặc cài: dán chấm đỏ như tranh đã có người mua. */
export function useTaken() {
  const [list, set] = useStored<string>("taken", "");
  const slugs = React.useMemo(() => new Set(list.split(",").filter(Boolean)), [list]);
  const take = (slug: string) => {
    if (!slugs.has(slug)) set([...slugs, slug].join(","));
  };
  const takeAll = (list: string[]) => set([...new Set([...slugs, ...list])].join(","));
  return [slugs, take, takeAll] as const;
}

/** Trang đang sáng hay tối. */
export function useDark() {
  return React.useSyncExternalStore(
    (notify) => {
      const watch = new MutationObserver(notify);
      watch.observe(document.documentElement, { attributeFilter: ["class"] });
      return () => watch.disconnect();
    },
    () => document.documentElement.classList.contains("dark"),
    () => false,
  );
}

export const useHydrated = () => React.useSyncExternalStore(() => () => {}, () => true, () => false);
