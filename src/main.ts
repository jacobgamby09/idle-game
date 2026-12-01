// Kontakten til Core Loop 2.0 tændes, før App og resten af UI'et indlæses (importer kører i rækkefølge).
import './ui/loop2-on';
import { mount } from 'svelte';
import App from './App.svelte';
import './ui/theme.css';

const target = document.getElementById('app');
if (!target) throw new Error('Mangler #app');

export default mount(App, { target });
