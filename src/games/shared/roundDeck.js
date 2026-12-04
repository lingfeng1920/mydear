export function cycleDecks(decks) {
  let nextDeck = 0;

  return () => {
    const deck = decks[nextDeck];
    nextDeck = (nextDeck + 1) % decks.length;
    return deck;
  };
}

export function shuffled(items) {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const other = Math.floor(Math.random() * (index + 1));
    [result[index], result[other]] = [result[other], result[index]];
  }
  return result;
}
