// Slim info line shown on data pages when a supervisor has limited what
// this manager can see. Not dismissable.
import { useEffect, useState } from "react";
import { describeLimits, getMyView } from "../lib/myView";
import Icon from "./ui/Icon";

export default function ViewLimitsBanner() {
  const [text, setText] = useState("");

  useEffect(() => {
    let cancelled = false;
    getMyView().then((view) => {
      if (!cancelled) setText(describeLimits(view));
    });
    return () => {
      cancelled = true;
    };
  }, []);

  if (!text) return null;

  return (
    <div className="flex items-start gap-2 rounded-xl border border-sky-200 bg-sky-50 px-3 py-2 text-xs text-sky-800 sm:items-center">
      <Icon name="eye" className="mt-0.5 h-3.5 w-3.5 shrink-0 sm:mt-0" />
      <p className="min-w-0">
        <span className="font-semibold">{text}</span>
        <span className="text-sky-700/80"> · set by a supervisor</span>
      </p>
    </div>
  );
}
