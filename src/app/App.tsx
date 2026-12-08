import { useEffect, useState } from "react";
import { startup, type Boot } from "./boot";
import { Learn } from "./Learn";
import { Icon } from "./icons";
import type { SheetName } from "./Sheet";
import { Workspace } from "./Workspace";

type View = { kind: "practice" } | { kind: "learn"; lesson: string | null };

/** `#learn` and `#learn/1.2` open the Learn section; anything else (including a class link) is Practice. */
function viewFromHash(hash: string): View {
  const m = /^#learn(?:\/([\d.]+))?$/.exec(hash);
  return m ? { kind: "learn", lesson: m[1] ?? null } : { kind: "practice" };
}

export function App() {
  const [boot, setBoot] = useState<Boot | null>(null);
  const [view, setView] = useState<View>(() => viewFromHash(location.hash));
  const [sheet, setSheet] = useState<SheetName | null>(null);
  useEffect(() => {
    let live = true;
    void startup().then((b) => {
      if (live) setBoot(b);
    });
    return () => {
      live = false;
    };
  }, []);
  useEffect(() => {
    const sync = () => setView(viewFromHash(location.hash));
    window.addEventListener("hashchange", sync);
    window.addEventListener("popstate", sync);
    return () => {
      window.removeEventListener("hashchange", sync);
      window.removeEventListener("popstate", sync);
    };
  }, []);

  const go = (v: View) => {
    const hash = v.kind === "learn" ? (v.lesson ? `#learn/${v.lesson}` : "#learn") : "";
    if (location.hash !== hash)
      history.pushState(null, "", `${location.pathname}${location.search}${hash}`);
    setView(v);
    window.scrollTo(0, 0);
  };

  const learning = view.kind === "learn";
  return (
    <>
      <header className="topbar">
        <div className="topbar-inner">
          <a
            className="wordmark"
            href="#"
            onClick={(e) => {
              e.preventDefault();
              go({ kind: "practice" });
            }}
          >
            <span className="wordmark-name">Punctus</span>
            <span className="wordmark-rule" aria-hidden="true" />
            <span className="wordmark-sub">The art of counterpoint</span>
          </a>
          <nav className="top-nav" aria-label="Sections">
            <button
              type="button"
              aria-current={!learning ? "page" : undefined}
              onClick={() => go({ kind: "practice" })}
            >
              Practice
            </button>
            <button
              type="button"
              aria-current={learning ? "page" : undefined}
              onClick={() => go({ kind: "learn", lesson: null })}
            >
              Learn
            </button>
            <button
              type="button"
              aria-haspopup="dialog"
              aria-expanded={sheet === "progress"}
              disabled={!boot}
              onClick={() => setSheet("progress")}
            >
              Progress
            </button>
            <button
              type="button"
              className="icon"
              aria-haspopup="dialog"
              aria-expanded={sheet === "settings"}
              aria-label="Settings"
              title="Settings"
              disabled={!boot}
              onClick={() => setSheet("settings")}
            >
              <Icon name="gear" />
            </button>
          </nav>
        </div>
      </header>
      {learning && (
        <Learn
          lessonId={view.lesson}
          onOpen={(lesson) => go({ kind: "learn", lesson })}
          onPractice={() => go({ kind: "practice" })}
          store={boot?.store ?? null}
        />
      )}
      {/* the workspace stays mounted while learning, so an exercise in progress keeps its place */}
      <div hidden={learning}>
        {boot ? (
          <Workspace boot={boot} sheet={sheet} onSheet={setSheet} />
        ) : (
          <main className="workspace">
            <p className="hint" role="status">
              Opening Punctus…
            </p>
          </main>
        )}
      </div>
    </>
  );
}
