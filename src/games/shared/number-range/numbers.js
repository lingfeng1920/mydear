export const numberRanges = [
  { min: 1, max: 3 },
  { min: 4, max: 6 },
  { min: 7, max: 10 },
];

export const numberClips = [
  "math-zero", "one", "two", "three", "four", "five",
  "six", "seven", "eight", "nine", "ten",
];

export function numbersInRange({ min, max }) {
  return Array.from({ length: max - min + 1 }, (_, index) => min + index);
}
