export function shuffleCards(cards: HTMLElement[]) {
  return cards
    .map((card) => ({
      card,
      weight: ("favorite" in card.dataset ? 0.6 : 0.4) * Math.random(),
    }))
    .sort((a, b) => b.weight - a.weight)
    .map(({ card }) => card);
}
