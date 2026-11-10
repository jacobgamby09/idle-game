// Signaler fra banen til resten af UI'et: tællere, der stiger, når en belønning "lander".
// Komponenterne lytter på dem og giver et lille blink (guld i HUD'en, XP-bjælken, Last drop, level up).
export const signals = $state({
  /** Mønter, der er fløjet op til Gold i HUD'en. */
  gold: 0,
  /** Pr. helt: XP-gnister, der har ramt XP-bjælken. */
  xp: {} as Record<string, number>,
  /** Pr. helt: drops, der er landet i "Last drop". */
  drop: {} as Record<string, number>,
  /** Pr. helt: level ups. */
  level: {} as Record<string, number>,
});

export function bump(map: Record<string, number>, id: string): void {
  map[id] = (map[id] ?? 0) + 1;
}
