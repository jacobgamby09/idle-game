<script lang="ts">
  import { onMount, type Snippet } from 'svelte';

  let { label, children, close, full = false }: {
    label: string; children: Snippet; close: () => void; full?: boolean;
  } = $props();
  let dialog: HTMLDialogElement;
  onMount(() => {
    dialog.showModal();
    return () => dialog.close();
  });
</script>

<dialog bind:this={dialog} class="cs-modal" class:full aria-label={label} closedby={full ? 'closerequest' : 'any'}
  oncancel={e => { e.preventDefault(); close(); }} onclose={e => { if (e.currentTarget.isConnected) close(); }}>
  {#if !full}<button class="dismiss" type="button" aria-label="Close" onclick={close}>×</button>{/if}
  {@render children()}
</dialog>

<style>
  dialog { padding: 0; width: min(440px,100%); max-width: none; margin: auto auto 0; border: 0; border-top: 1px solid var(--rim); border-radius: 17px 17px 0 0; background: var(--sheet); max-height: calc(95dvh - var(--safe-t)); overscroll-behavior: contain; scrollbar-width: thin; container-type: inline-size; }
  dialog::backdrop { background: var(--scrim); }
  dialog.full { border-radius: 0; height: 100%; max-height: 100%; border: 0; background: var(--bg); }
  .dismiss { position: absolute; z-index: 3; right: 4px; top: 5px; width: 44px; color: var(--light); font-size: 24px; }
  @media (prefers-reduced-motion: no-preference) {
    dialog:not(.full) { animation: rise .2s ease-out; }
    @keyframes rise { from { opacity: .3; transform: translateY(28px); } }
  }
</style>
