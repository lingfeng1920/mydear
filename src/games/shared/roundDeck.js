export function cycleDecks(decks) {
  let nextDeck = 0;

  return () => {
    const deck = decks[nextDeck];
    nextDeck = (nextDeck + 1) % decks.length;
    return deck;
  };
}
