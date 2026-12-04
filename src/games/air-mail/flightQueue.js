export function createFlightQueue(animate) {
  const pending = [];
  let active = null;
  let generation = 0;

  function start(waypoint) {
    active = waypoint;
    const ticket = ++generation;
    animate(waypoint, () => {
      if (ticket !== generation) return;
      active = null;
      const next = pending.shift();
      if (next) start(next);
    });
  }

  return {
    move(waypoint) {
      const previous = pending.at(-1) ?? active;
      const straight = previous && Math.abs(previous.bearing - waypoint.bearing) < 1e-6;
      // Keep turns as waypoints so quick input cannot cut across blocked tiles.
      if (!active || (straight && !pending.length)) start(waypoint);
      else if (straight) pending[pending.length - 1] = waypoint;
      else pending.push(waypoint);
    },
    clear() {
      generation += 1;
      active = null;
      pending.length = 0;
    },
  };
}
