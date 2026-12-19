import { useEffect, useRef, useState } from "react";

export function useInteractionNotice() {
  const [notice, updateNotice] = useState('');
  const dismissTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  function setNotice(message: string) {
    if (dismissTimer.current !== null) clearTimeout(dismissTimer.current);
    dismissTimer.current = null;
    updateNotice(message);
  }
  useEffect(() => {
    if (!notice) return;
    const dismiss = () => {
      if (dismissTimer.current !== null) return;
      dismissTimer.current = setTimeout(() => {
        dismissTimer.current = null;
        updateNotice('');
      }, 0);
    };
    // Capture catches interactions throughout the app, including nested scrollers.
    // The action that creates a notice has already passed this capture phase.
    // Wait until clicks/key actions finish before collapsing the message space.
    // A new notice from that action cancels dismissal of the previous one.
    const events = ['click', 'keyup', 'input', 'change', 'scroll', 'wheel', 'touchmove'];
    for (const event of events) document.addEventListener(event, dismiss, { capture: true, passive: true });
    return () => {
      if (dismissTimer.current !== null) clearTimeout(dismissTimer.current);
      dismissTimer.current = null;
      for (const event of events) document.removeEventListener(event, dismiss, true);
    };
  }, [notice]);
  return [notice, setNotice] as const;
}

export function useTimedNotice(duration: number) {
  const [notice, setNotice] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (timer.current !== null) clearTimeout(timer.current);
  }, []);

  function show(message: string) {
    if (timer.current !== null) clearTimeout(timer.current);
    setNotice(message);
    timer.current = message ? setTimeout(() => setNotice(""), duration) : null;
  }

  return [notice, show] as const;
}
