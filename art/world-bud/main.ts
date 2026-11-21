// World-buddene (21. nov. 2026): fire klikbare bud på en world-oversigt, der er nemmere at overskue end overworld-kortet
// og tager flere zoner. World 1 læses fra spillets kerne, og World 2 er en pladsholder (se model.svelte.ts).
import { mount } from 'svelte';
import '../../src/ui/theme.css';
import World from './World.svelte';

const target = document.getElementById('app');
if (!target) throw new Error('Mangler #app');
mount(World, { target });
