<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import type { Photo } from '../lib/db';
  import { downloadPhoto, originalName } from '../lib/photos';
  import { blobFormat, photoFormat, type PhotoFormat } from '../lib/photo-format';
  import { shareOrDownload } from '../lib/download';

  /**
   * One original, enlarged: a photograph, a screenshot or a PDF. It sits above
   * everything (a native dialog in the top layer), closes on Escape, and puts
   * the focus — and so the page — back where it was opened from. Everything it
   * shows comes from this device, so it works with no connection.
   *
   * What a file *is* comes from its bytes, never its name: only real PDF bytes
   * are ever opened as a document, and everything else is an image or is
   * offered to save. A file that can run script in this app's own origin
   * cannot get past that.
   */
  let { photo, label, onClose }: { photo: Photo; label: string; onClose: () => void } = $props();

  let dialogEl: HTMLDialogElement;
  onMount(() => dialogEl.showModal());

  // Read before the tap that needs it: a download or share started after an
  // await can be dropped.
  let format = $state<PhotoFormat>(untrack(() => photoFormat(new Uint8Array(), photo.blob.type)));
  let sniffed = $state(false);
  $effect(() => {
    let live = true;
    void blobFormat(photo.blob).then((f) => {
      if (!live) return;
      format = f;
      sniffed = true;
    });
    return () => (live = false);
  });
  const isPdf = $derived(sniffed && format.ext === 'pdf');

  let url = $state('');
  $effect(() => {
    const made = URL.createObjectURL(
      // Typed by its bytes: one that came back through an older version isn't.
      isPdf ? photo.blob.slice(0, photo.blob.size, 'application/pdf') : photo.blob,
    );
    url = made;
    return () => URL.revokeObjectURL(made);
  });

  let unavailable = $state(false);
  let zoomed = $state(false);
  let note = $state('');
  const size = $derived(
    photo.blob.size >= 1e6
      ? `${(photo.blob.size / 1e6).toFixed(1)} MB`
      : `${Math.max(1, Math.round(photo.blob.size / 1e3))} KB`,
  );
  const inlinePdf =
    typeof navigator !== 'undefined' &&
    (navigator as Navigator & { pdfViewerEnabled?: boolean }).pdfViewerEnabled === true;

  function share() {
    const file = new File([photo.blob], originalName(photo, format), { type: format.mime });
    void shareOrDownload(file).then((r) => {
      if (r === 'downloaded') note = 'Saved to your downloads.';
    });
  }
</script>

<dialog
  class="modal"
  aria-label={isPdf ? 'Document' : 'Photograph'}
  bind:this={dialogEl}
  onclose={(e) => {
    e.stopPropagation();
    onClose();
  }}
  oncancel={(e) => e.stopPropagation()}
>
  <div class="modal-sheet">
    <header class="modal-head">
      <button class="btn btn--ghost btn--sm" onclick={() => dialogEl.close()}
        >{isPdf ? 'Close document' : 'Close photo'}</button
      >
      <h2 class="modal-title">{label}</h2>
    </header>
    <div class="modal-body">
      {#if photo.name}<p class="hint viewer-name">
          {photo.name === label ? '' : `${photo.name} · `}{format.ext.toUpperCase()}, {size}
        </p>{/if}
      {#if isPdf}
        {#if inlinePdf}
          <object class="viewer-pdf" data={url} type="application/pdf" aria-label={label}></object>
        {/if}
        <a class="btn btn--primary" href={url} target="_blank" rel="noopener">Open the PDF</a>
        <button class="btn btn--ghost" onclick={share}>Share or save the original</button>
        <p class="hint">
          Kept on this device, so it opens with no connection. Sharing offers Files, Print and other
          apps.
        </p>
      {:else if !sniffed}
        <p class="hint" role="status">Opening…</p>
      {:else if unavailable}
        <p class="hint hint--warn" role="status">
          This browser can't show this photo. The original is kept unchanged; save it to open it in
          another app.
        </p>
        <button class="btn btn--primary" onclick={() => downloadPhoto(photo, format)}
          >Save the original</button
        >
      {:else if url}
        <div class="viewer-scroll">
          <img
            class="photo-full"
            class:photo-full--zoom={zoomed}
            src={url}
            alt={label}
            onerror={() => (unavailable = true)}
          />
        </div>
        <div class="cluster cluster--wrap">
          <button
            class="btn btn--ghost btn--sm"
            aria-pressed={zoomed}
            onclick={() => (zoomed = !zoomed)}>{zoomed ? 'Fit to screen' : 'Zoom in'}</button
          >
          <button class="btn btn--ghost btn--sm" onclick={share}>Share or save the original</button>
        </div>
      {/if}
      {#if note}<p class="hint hint--ok" role="status">{note}</p>{/if}
    </div>
  </div>
</dialog>

<style>
  .viewer-name {
    overflow-wrap: anywhere;
  }

  .viewer-scroll {
    overflow: auto;
    /* Its own pane for panning a zoomed picture. */
    max-width: 100%;
  }

  .photo-full {
    display: block;
    width: 100%;
    height: auto;
    margin-inline: auto;
  }

  .photo-full--zoom {
    width: 250%;
    max-width: none;
    margin-inline: 0;
  }

  .viewer-pdf {
    width: 100%;
    height: min(60vh, 640px);
    border: 1px solid var(--hairline);
    border-radius: var(--r-sm);
  }
</style>
