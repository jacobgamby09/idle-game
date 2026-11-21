// Skal importeres før spillet: fortæller game.svelte.ts, at dette er en skitse, så gemmet hverken læses eller skrives.
(globalThis as { __wardenSketch?: boolean }).__wardenSketch = true;
export {};
