export const capacity = 5;
export const cargoSlots = Array.from({ length: capacity }, (_, slot) => slot);
export const cargoSlotId = (wagon, slot) => `cargo-slot-${wagon}-${slot}`;
export const wagons = [
  { id: "green", name: "绿车厢" },
  { id: "gold", name: "黄车厢" },
];

export const demoTargets = [2, 0];
export const decks = [
  [[1, 1], [2, 1], [2, 3]],
  [[2, 1], [2, 2], [3, 2]],
  [[1, 2], [3, 1], [1, 4]],
];
