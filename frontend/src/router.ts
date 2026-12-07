import { useEffect, useState } from "react";

/** Tiny hash router: #/page or #/page/<id> (the id opens that page's detail drawer). */
export type Page = "signin" | "overview" | "presentations" | "teams" | "judges" | "sponsors" | "organizers" | "reports" | "database" | "judge-view" | "sponsor-view" | "competitor-view";
const PAGES: Page[] = ["signin", "overview", "presentations", "teams", "judges", "sponsors", "organizers", "reports", "database", "judge-view", "sponsor-view", "competitor-view"];

/** Who the console is being viewed as. The judge and sponsor views use the id as "the signed-in account". */
export type Role = "organizer" | "judge" | "sponsor" | "competitor";
export type RolePage = "judge-view" | "sponsor-view" | "competitor-view";
export const roleOf = (page: Exclude<Page, "signin">): Role =>
  page === "judge-view" ? "judge" : page === "sponsor-view" ? "sponsor" : page === "competitor-view" ? "competitor" : "organizer";

/** sub: a non-numeric second segment, e.g. the tab in #/database/seed. */
export type Route = { page: Page; id: number | null; sub: string | null };

export function parseHash(hash: string): Route {
  const [, page, id] = hash.replace(/^#/, "").split("/");
  return {
    page: PAGES.includes(page as Page) ? (page as Page) : "signin", // "#/" (the root) is the sign-in page
    id: id && /^\d+$/.test(id) ? Number(id) : null,
    sub: id && !/^\d+$/.test(id) ? id : null,
  };
}

export function navigate(page: Page, id?: number | string | null) {
  window.location.hash = page === "signin" ? "/" : id ? `/${page}/${id}` : `/${page}`;
}

/** Each role's home page. Judge, sponsor and competitor pages carry the signed-in id in the URL. */
export const HOME: Record<Role, Page> = { organizer: "overview", judge: "judge-view", sponsor: "sponsor-view", competitor: "competitor-view" };

/** Organizer pages have no id in the URL, so the signed-in organizer is kept in localStorage. */
export function signedInOrganizer(): number | null {
  try {
    const v = localStorage.getItem("hw:organizer");
    return v && /^\d+$/.test(v) ? Number(v) : null;
  } catch {
    return null;
  }
}

/** Signs in as one person (no credentials: this is a demo of the data, not of auth). */
export function signIn(role: Role, id: number) {
  try {
    localStorage.setItem(role === "organizer" ? "hw:organizer" : `hw:${HOME[role]}`, String(id));
  } catch {
    /* storage unavailable */
  }
  navigate(HOME[role], role === "organizer" ? null : id);
}

export function signOut() {
  try {
    localStorage.removeItem("hw:organizer");
  } catch {
    /* storage unavailable */
  }
  navigate("signin");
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
