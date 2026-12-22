"use client";

import * as React from "react";

const EVENT = "kit:url";
const subscribe = (notify: () => void) => {
  window.addEventListener("popstate", notify);
  window.addEventListener(EVENT, notify);
  return () => {
    window.removeEventListener("popstate", notify);
    window.removeEventListener(EVENT, notify);
  };
};

/** Trạng thái trên URL. HTML dựng sẵn luôn là mặc định, giá trị thật có ngay sau khi hydrate. */
export function useUrl() {
  const search = React.useSyncExternalStore(subscribe, () => location.search, () => "");
  const params = React.useMemo(() => new URLSearchParams(search), [search]);
  const patch = React.useCallback((changes: Record<string, string | null | undefined>) => {
    const next = new URLSearchParams(location.search);
    for (const [key, value] of Object.entries(changes)) {
      if (value === null || value === undefined || value === "") next.delete(key);
      else next.set(key, value);
    }
    const text = next.toString();
    window.history.replaceState(window.history.state, "", location.pathname + (text ? `?${text}` : "") + location.hash);
    window.dispatchEvent(new Event(EVENT));
  }, []);
  return [params, patch] as const;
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
