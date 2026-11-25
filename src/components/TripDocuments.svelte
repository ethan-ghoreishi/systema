<script lang="ts" module>
  /** Documents chosen for something not saved yet: new files, and ones already kept. */
  export interface DocDraft {
    files: File[];
    link: string[];
    unlink: string[];
  }
</script>

<script lang="ts">
  import { liveQuery } from 'dexie';
  import { db, type City, type Photo, type Trip } from '../lib/db';
  import {
    addDocuments,
    deleteDocument,
    documentsFor,
    linkDocument,
    targetsOf,
    tripDocLinks,
    tripDocuments,
    unlinkDocument,
    type DocTarget,
  } from '../lib/attachments';
  import { needDocRef, tripNeeds } from '../lib/needs';
  import { PhotoBatchError, photoRef } from '../lib/photos';
  import { photoFormats, type PhotoFormat } from '../lib/photo-format';
  import { realExpenses } from '../lib/expenses';
  import { formatAmount, formatGBP } from '../lib/money';
  import { instantToWall, wallLabel } from '../lib/tz';
  import { focusOpener } from '../lib/ui-memory';
  import AttachmentViewer from './AttachmentViewer.svelte';
  import Icon from './Icon.svelte';

  /**
   * A trip's tickets, receipts and screenshots. They are saved to the trip the
   * moment they are picked — knowing what they are for can wait — and matched
   * to any number of bookings and payments later without being picked again.
   *
   * Three places show the same rows: the trip (everything, with matching and
   * deleting), one booking (its own, saved as they are added), and an expense
   * being edited (a draft, saved or dropped with it).
   */
  let {
    trip,
    cities,
    target,
    draft = $bindable(),
    disabled = false,
  }: {
    trip: Trip;
    cities: City[];
    target?: DocTarget;
    draft?: DocDraft;
    disabled?: boolean;
  } = $props();

  const docsQ = liveQuery(() => tripDocuments(trip.id));
  const linksQ = liveQuery(() => tripDocLinks(trip.id));
  const expensesQ = liveQuery(() => db.expenses.where('tripId').equals(trip.id).sortBy('order'));
  const stopsQ = liveQuery(() => db.stops.where('tripId').equals(trip.id).toArray());
  const docs = $derived($docsQ ?? []);
  const links = $derived($linksQ ?? []);
  const expenses = $derived(realExpenses($expensesQ ?? []));
  const needs = $derived(
    tripNeeds(trip, cities, $expensesQ ?? [], $stopsQ ?? []).filter(
      // The ticket home is filed under the place it leaves, so it needs one.
      (n) => n.book && !n.coveredBy && (n.key !== 'flight:inbound' || n.docKey),
    ),
  );

  const own = $derived(target ? documentsFor(docs, links, target) : []);
  const shown = $derived.by(() => {
    if (!target && !draft) return docs;
    if (!draft) return own;
    return docs.filter(
      (d) => (own.includes(d) && !draft!.unlink.includes(d.id)) || draft!.link.includes(d.id),
    );
  });
  const others = $derived(target || draft ? docs.filter((d) => !shown.includes(d)) : []);

  let formats = $state<Record<string, PhotoFormat>>({});
  let urls = $state<Record<string, string>>({});
  $effect(() => {
    const list = docs;
    let live = true;
    const made: string[] = [];
    void photoFormats(list).then((f) => {
      if (!live) return;
      formats = f;
      const next: Record<string, string> = {};
      for (const d of list)
        if (f[d.id]?.mime.startsWith('image/')) {
          next[d.id] = URL.createObjectURL(d.blob);
          made.push(next[d.id]);
        }
      urls = next;
    });
    return () => {
      live = false;
      made.forEach((u) => URL.revokeObjectURL(u));
    };
  });
  let noPreview = $state<Record<string, boolean>>({});

  const title = (d: Photo) =>
    d.name?.trim() || `Saved ${wallLabel(instantToWall(d.createdAt), { weekday: false })}`;

  const needLabel = (ref: string) => {
    const n = needs.find((x) => needDocRef(x) === ref || x.key === ref);
    return n ? n.label : 'A booking no longer in the trip';
  };
  const expenseLabel = (id: string) => {
    const e = expenses.find((x) => x.id === id);
    if (!e) return '';
    const amount = e.fxPending ? formatAmount(e.amountLocal, e.currency) : formatGBP(e.amountGBP);
    return `${e.description || e.subcategory}, ${amount}`;
  };
  const targetLabel = (t: DocTarget) =>
    t.kind === 'need' ? needLabel(t.ref) : expenseLabel(t.ref);
  // A payment deleted elsewhere leaves nothing to name: not shown as a match.
  const matches = (d: Photo) => targetsOf(d, links).filter((t) => targetLabel(t));

  let opened = $state<Photo | null>(null);
  let matching = $state<string | null>(null);
  let status = $state('');
  let error = $state('');
  let busy = $state(false);
  let waiting = $state.raw<Blob[]>([]);

  async function act(task: () => Promise<string>) {
    busy = true;
    error = '';
    status = '';
    try {
      status = await task();
    } catch (err) {
      error = err instanceof Error ? err.message : String(err);
    } finally {
      busy = false;
    }
  }

  async function save(files: Blob[]) {
    busy = true;
    error = '';
    status = '';
    try {
      const { ids, refused } = await addDocuments(trip.id, files, target ? [target] : []);
      waiting = [];
      if (ids.length) status = `${ids.length} saved with the trip.`;
      if (refused.length) error = `Not saved: ${refused.join('; ')}.`;
    } catch (err) {
      waiting = err instanceof PhotoBatchError ? err.remaining : files;
      error = `Not saved: ${err instanceof Error ? err.message : String(err)}. ${waiting.length} still to save.`;
    } finally {
      busy = false;
    }
  }

  function picked(e: Event) {
    const input = e.currentTarget as HTMLInputElement;
    const files = [...(input.files ?? [])];
    input.value = '';
    if (!files.length) return;
    if (draft) draft.files = [...draft.files, ...files];
    else void save(files);
  }

  function chooseOther(e: Event) {
    const select = e.currentTarget as HTMLSelectElement;
    const id = select.value;
    select.value = '';
    if (!id) return;
    if (draft) {
      draft.unlink = draft.unlink.filter((x) => x !== id);
      if (!own.some((d) => d.id === id)) draft.link = [...draft.link, id];
    } else if (target) void act(async () => (await linkDocument(id, target!), 'Added.'));
  }

  function takeOff(d: Photo) {
    if (draft) {
      draft.link = draft.link.filter((x) => x !== d.id);
      if (own.includes(d)) draft.unlink = [...draft.unlink, d.id];
    } else if (target)
      void act(
        async () => (await unlinkDocument(d.id, target!), 'Taken off. It stays with the trip.'),
      );
  }

  function addMatch(d: Photo, e: Event) {
    const select = e.currentTarget as HTMLSelectElement;
    const value = select.value;
    select.value = '';
    if (!value) return;
    const kind = value.startsWith('need:') ? 'need' : 'expense';
    const t: DocTarget = { kind, ref: value.slice(kind.length + 1) };
    void act(async () => (await linkDocument(d.id, t), `Matched to ${targetLabel(t)}.`));
  }

  function removeOriginal(d: Photo) {
    const used = matches(d);
    if (
      !confirm(
        `Delete ${title(d)} permanently? ${used.length ? `It is used by ${used.map(targetLabel).join(' and ')}. ` : ''}It goes from every synced device and from later backups. Save a separate copy first if you may need it.`,
      )
    )
      return;
    void act(async () => {
      await deleteDocument(d.id);
      if (matching === d.id) matching = null;
      return 'Document deleted.';
    });
  }
</script>

{#snippet row(d: Photo)}
  {@const used = matches(d)}
  <li class="doc">
    <button
      class="doc-open"
      aria-label={`Open ${title(d)}`}
      onclick={(e) => {
        focusOpener(e);
        opened = d;
      }}
    >
      <span class="doc-thumb">
        {#if urls[d.id] && !noPreview[d.id]}
          <img
            src={urls[d.id]}
            alt=""
            loading="lazy"
            decoding="async"
            onerror={() => (noPreview[d.id] = true)}
          />
        {:else}
          <Icon name="plan" size={22} />
          <small>{(formats[d.id]?.ext ?? '').toUpperCase()}</small>
        {/if}
      </span>
      <span class="doc-main">
        <span class="doc-name">{title(d)}</span>
        {#if !target && !draft}
          <span class="hint"
            >{used.length ? `For ${used.map(targetLabel).join(' · ')}` : 'Not matched yet'}</span
          >
        {/if}
      </span>
    </button>
    {#if target || draft}
      {#if d.expenseId !== target?.ref}
        <button
          class="btn btn--ghost btn--sm"
          aria-label={`Take off ${title(d)}`}
          disabled={disabled || busy}
          onclick={() => takeOff(d)}>Take off</button
        >
      {/if}
    {:else}
      <button
        class="btn btn--ghost btn--sm"
        aria-expanded={matching === d.id}
        aria-label={`Match ${title(d)}`}
        onclick={() => (matching = matching === d.id ? null : d.id)}>Match</button
      >
    {/if}
  </li>
  {#if matching === d.id && !target && !draft}
    <li class="doc-match">
      {#each used as t (`${t.kind}:${t.ref}`)}
        <div class="doc-used">
          <span>{targetLabel(t)}</span>
          {#if !(t.kind === 'expense' && d.expenseId === t.ref)}
            <button
              class="btn btn--ghost btn--sm"
              aria-label={`Take ${title(d)} off ${targetLabel(t)}`}
              disabled={busy}
              onclick={() =>
                act(
                  async () => (await unlinkDocument(d.id, t), 'Taken off. It stays with the trip.'),
                )}>Take off</button
            >
          {/if}
        </div>
      {/each}
      <label class="label" for={`doc-for-${d.id}`}>What it is for</label>
      <select id={`doc-for-${d.id}`} class="field" disabled={busy} onchange={(e) => addMatch(d, e)}>
        <option value="">Choose a booking or payment…</option>
        <optgroup label="Bookings">
          {#each needs as n (n.key)}<option value={`need:${needDocRef(n)}`}>{n.label}</option
            >{/each}
        </optgroup>
        {#if expenses.length}
          <optgroup label="Payments">
            {#each expenses as e (e.id)}<option value={`expense:${e.id}`}
                >{expenseLabel(e.id)}</option
              >{/each}
          </optgroup>
        {/if}
      </select>
      <button class="btn btn--danger btn--sm" disabled={busy} onclick={() => removeOriginal(d)}
        ><Icon name="trash" size={16} /> Delete document</button
      >
    </li>
  {/if}
{/snippet}

<div class="docs">
  {#if shown.length}
    <ul class="doc-list">
      {#each shown as d (d.id)}{@render row(d)}{/each}
    </ul>
  {/if}
  {#if draft?.files.length}
    <ul class="doc-list">
      {#each draft.files as f, i (i)}
        <li class="doc">
          <span class="doc-main">
            <span class="doc-name">{f.name || photoRef(String(i))}</span>
            <span class="hint">Saved with this expense</span>
          </span>
          <button
            class="btn btn--ghost btn--sm"
            aria-label={`Leave out ${f.name}`}
            {disabled}
            onclick={() => (draft!.files = draft!.files.filter((_, n) => n !== i))}
            >Leave out</button
          >
        </li>
      {/each}
    </ul>
  {/if}
  {#if error}<p class="hint hint--warn" role="alert">{error}</p>{/if}
  {#if status}<p class="hint hint--ok" role="status">{status}</p>{/if}
  {#if waiting.length}
    <button class="btn btn--ghost btn--sm" disabled={busy} onclick={() => save(waiting)}
      >Try the rest again ({waiting.length})</button
    >
  {/if}
  <label class="btn btn--ghost doc-add" class:btn--disabled={disabled || busy}>
    <Icon name="plus" size={18} /> Add a ticket or receipt
    <input
      class="doc-input"
      type="file"
      accept="image/*,application/pdf,.pdf"
      multiple
      disabled={disabled || busy}
      onchange={picked}
    />
  </label>
  {#if others.length}
    <select
      class="field"
      aria-label="Use one already saved"
      disabled={disabled || busy}
      onchange={chooseOther}
    >
      <option value="">Use one already saved with this trip…</option>
      {#each others as d (d.id)}<option value={d.id}>{title(d)}</option>{/each}
    </select>
  {/if}
</div>

{#if opened}
  <AttachmentViewer photo={opened} label={title(opened)} onClose={() => (opened = null)} />
{/if}
