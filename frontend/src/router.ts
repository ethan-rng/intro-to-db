import { useEffect, useState } from "react";

/** Tiny hash router: #/page or #/page/<id> (the id opens that page's detail drawer). */
export type Page = "overview" | "presentations" | "teams" | "judges" | "sponsors" | "organizers" | "reports" | "judge-view" | "sponsor-view" | "competitor-view";
const PAGES: Page[] = ["overview", "presentations", "teams", "judges", "sponsors", "organizers", "reports", "judge-view", "sponsor-view", "competitor-view"];

/** Who the console is being viewed as. The judge and sponsor views use the id as "the signed-in account". */
export type Role = "organizer" | "judge" | "sponsor" | "competitor";
export type RolePage = "judge-view" | "sponsor-view" | "competitor-view";
export const roleOf = (page: Page): Role =>
  page === "judge-view" ? "judge" : page === "sponsor-view" ? "sponsor" : page === "competitor-view" ? "competitor" : "organizer";

/** Remember the last judge / sponsor picked so switching roles returns to them (per browser, best effort). */
export function rememberId(page: RolePage, id: number) {
  try {
    localStorage.setItem(`hw:${page}`, String(id));
  } catch {
    /* storage unavailable */
  }
}
export function recalledId(page: RolePage): number | null {
  try {
    const v = localStorage.getItem(`hw:${page}`);
    return v && /^\d+$/.test(v) ? Number(v) : null;
  } catch {
    return null;
  }
}

export type Route = { page: Page; id: number | null };

export function parseHash(hash: string): Route {
  const [, page, id] = hash.replace(/^#/, "").split("/");
  return {
    page: PAGES.includes(page as Page) ? (page as Page) : "overview",
    id: id && /^\d+$/.test(id) ? Number(id) : null,
  };
}

export function navigate(page: Page, id?: number | null) {
  window.location.hash = id ? `/${page}/${id}` : `/${page}`;
}

export function useRoute(): Route {
  const [route, setRoute] = useState(() => parseHash(window.location.hash));
  useEffect(() => {
    const onChange = () => setRoute(parseHash(window.location.hash));
    window.addEventListener("hashchange", onChange);
    return () => window.removeEventListener("hashchange", onChange);
  }, []);
  return route;
}
