import { useLayoutEffect, useRef, useState } from "react";

export function useGameState(initialGame) {
  const [game, setGame] = useState(initialGame);
  const focusRequest = useRef(null);

  useLayoutEffect(() => {
    if (!focusRequest.current) return;
    const { id, resetScroll } = focusRequest.current;
    focusRequest.current = null;
    if (resetScroll) window.scrollTo(0, 0);
    document.getElementById(id)?.focus({ preventScroll: resetScroll });
  }, [game]);

  function update(next, id, resetScroll = false) {
    focusRequest.current = { id, resetScroll };
    setGame(next);
  }

  return [game, update];
}
