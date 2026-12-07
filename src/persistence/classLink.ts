/**
 * The teacher's class link (mvp-plan M8, the maintainer 2026-12-06). Accounts are out of the MVP, so the
 * class settings travel in the link itself: `#class=` and a base64url JSON object. Opening it
 * stores them with the student's local data; nothing is sent anywhere.
 */
import { readClass, type ClassSettings } from "./records";

const PREFIX = "#class=";

const toBase64Url = (s: string) => {
  const bytes = new TextEncoder().encode(s);
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};

const fromBase64Url = (s: string) => {
  const bin = atob(s.replace(/-/g, "+").replace(/_/g, "/"));
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
};

/** The hash part of a class link. */
export function classHash(c: ClassSettings): string {
  return (
    PREFIX +
    toBase64Url(JSON.stringify({ v: 1, t: c.title, p: c.profileId, m: c.mode, x: c.exercises }))
  );
}

/** The class settings in a location hash, or null if there are none or they cannot be read. */
export function readClassHash(hash: string): ClassSettings | null {
  if (!hash.startsWith(PREFIX)) return null;
  try {
    const o = JSON.parse(fromBase64Url(hash.slice(PREFIX.length))) as Record<string, unknown>;
    if (o.v !== 1) return null;
    return readClass({ title: o.t, profileId: o.p, mode: o.m, exercises: o.x });
  } catch {
    return null;
  }
}
