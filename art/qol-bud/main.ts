// QoL-skitsen (21. nov. 2026): spillets egne skærme (mob-arket og unlock-kortet er siden bygget ind i spillet)
// og et panel til at starte forskellige steder i spillet og vise kortene. Intet gemmes.
import './flag';
import { mount } from 'svelte';
import '../../src/ui/theme.css';
import Sketch from './Sketch.svelte';

const target = document.getElementById('app');
if (!target) throw new Error('Mangler #app');
mount(Sketch, { target });
