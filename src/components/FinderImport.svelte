<script lang="ts">
  import { onMount } from 'svelte';
  import { liveQuery } from 'dexie';
  import { db } from '../lib/db';
  import {
    FINDER_DEST_TRANSFER_PP,
    FINDER_HOTEL_PER_NIGHT,
    OptionParseError,
    finderConfigFor,
    optionDates,
    optionLeg,
    parseFinderConfig,
    parseFinderCsv,
    pounds,
    type FinderAssumptions,
    type ParsedRow,
  } from '../lib/options';
  import { addFinderRows, listedOption } from '../lib/opportunities';
  import { DEFAULT_PARTY_SIZE } from '../lib/trips';

  /**
   * Taking a search straight from the Cheap-Trip Finder: pick the files the
   * search saved, or paste the table (from the file, the notebook or a
   * spreadsheet: which it is never has to be said). Nothing is retyped, and nothing is
   * imported without being chosen — a whole search is a hundred rows, and a
   * hundred destinations under consideration is a backlog, not a decision.
   *
   * The search saves its results beside a `.config.json` holding what it priced
   * for. Taking both means a re-priced figure is measured against that run
   * rather than against numbers copied from the finder's source, which drift
   * the moment its defaults change. Without it the usual allowances are used,
   * and said out loud rather than assumed quietly.
   */
  let { onClose, onDone }: { onClose: () => void; onDone: (message: string) => void } = $props();

  let dialogEl: HTMLDialogElement;
  let text = $state('');
  let error = $state('');
  let saving = $state(false);
  let parsed = $state<ParsedRow[] | null>(null);
  let skipped = $state(0);
  let assumptions = $state<FinderAssumptions | null>(null);
  let picked = $state<string[]>([]);
  /** The settings file came, and could not be read. */
  let badConfig = $state(false);
  let ambiguousConfig = $state(false);
  /** Settings files that came with the table and are another search's, by name. */
  let otherConfig = $state('');
  /** A settings file is still being read: nothing is priced until it is. */
  let configPending = $state(false);
  // Each pick or paste is its own attempt. A file still being read when the
  // next one starts must not price that one.
  let attempt = 0;
  const oppsQ = liveQuery(() => db.opportunities.toArray());
  onMount(() => dialogEl.showModal());

  // Small searches are all worth a look; a big one starts with nothing ticked.
  const AUTO_PICK_MAX = 8;

  // Every attempt starts clean: settings from a search tried a moment ago must
  // never price the next one.
  function reset() {
    attempt += 1;
    error = '';
    parsed = null;
    skipped = 0;
    picked = [];
    assumptions = null;
    badConfig = false;
    ambiguousConfig = false;
    otherConfig = '';
    configPending = false;
  }

  function read(source: string) {
    error = '';
    try {
      const search = parseFinderCsv(source);
      parsed = search.rows;
      skipped = search.skipped;
      picked = search.rows.length <= AUTO_PICK_MAX ? search.rows.map((r) => r.option.id) : [];
    } catch (err) {
      parsed = null;
      error = err instanceof OptionParseError ? err.message : `Could not read that: ${String(err)}`;
    }
  }

  async function pickFiles(e: Event) {
    const input = e.currentTarget as HTMLInputElement;
    const files = [...(input.files ?? [])];
    input.value = '';
    if (!files.length) return;
    reset();
    const mine = attempt;
    const current = () => mine === attempt;
    const configs = files.filter((f) => /\.json$/i.test(f.name));
    configPending = configs.length > 0;
    // A search saves its results, its price map and its settings side by side,
    // and picking all three is the obvious thing to do. The results are
    // whichever table reads as trips, so each is tried rather than trusting the
    // order the files arrive in — the price map last, since it never is.
    const tables = files
      .filter((f) => !/\.json$/i.test(f.name))
      .sort(
        (a, b) =>
          Number(/_price_map\.csv$/i.test(a.name)) - Number(/_price_map\.csv$/i.test(b.name)),
      );
    let from = '';
    for (const f of tables) {
      const source = await f.text();
      if (!current()) return;
      read(source);
      from = f.name;
      if (parsed) break;
    }
    // The settings this table was written with: the one saying it wrote this
    // file, or beside it by name and saying nothing of another. Another
    // search's settings never price it, and two claiming it price it neither way.
    const texts = await Promise.all(configs.map((f) => f.text()));
    if (!current()) return;
    const own = finderConfigFor(
      from,
      configs.map((f, i) => ({ name: f.name, text: texts[i] })),
    );
    if (parsed && own === 'ambiguous') ambiguousConfig = true;
    else if (parsed && own && own !== 'ambiguous') {
      assumptions = parseFinderConfig(own.text);
      badConfig = !assumptions;
    } else if (parsed && configs.length) otherConfig = configs.map((f) => f.name).join(', ');
    configPending = false;
    if (!tables.length) error = 'That is the search’s settings on its own. Pick its .csv as well.';
  }

  function readPasted() {
    const source = text;
    reset();
    text = source;
    read(source);
  }

  function toggle(id: string) {
    picked = picked.includes(id) ? picked.filter((x) => x !== id) : [...picked, id];
  }

  const chosen = $derived((parsed ?? []).filter((r) => picked.includes(r.option.id)));
  const cityCount = $derived(
    new Set(chosen.map((r) => `${r.city.toLowerCase()}|${r.country?.toLowerCase() ?? ''}`)).size,
  );

  const fareOf = (o: ParsedRow['option']) => {
    const fare =
      o.finderFarePP ??
      (o.outFarePP != null && o.backFarePP != null
        ? Math.round((o.outFarePP + o.backFarePP) * 100) / 100
        : null);
    return fare == null ? 'fare incomplete' : `fare ${pounds(fare)} each`;
  };

  const priced = $derived({
    travellers: assumptions?.travellers ?? DEFAULT_PARTY_SIZE,
    dest: assumptions?.destTransferPP ?? FINDER_DEST_TRANSFER_PP,
    hotel: assumptions?.hotelPerNight ?? FINDER_HOTEL_PER_NIGHT,
  });
  // Which of those the search's own settings say, and which are the usual
  // allowances standing in for what they leave out.
  const basis = $derived.by(() => {
    const words = {
      travellers: `${priced.travellers} travellers`,
      dest: `${pounds(priced.dest)} a transfer`,
      hotel: `${pounds(priced.hotel)} a hotel night`,
    };
    const has = {
      travellers: assumptions?.travellers != null,
      dest: assumptions?.destTransferPP != null,
      hotel: assumptions?.hotelPerNight != null,
    };
    const keys = ['travellers', 'dest', 'hotel'] as const;
    return {
      recorded: keys.filter((k) => has[k]).map((k) => words[k]),
      usual: keys.filter((k) => !has[k]).map((k) => words[k]),
    };
  });

  async function save() {
    if (!chosen.length) return;
    saving = true;
    error = '';
    try {
      // Out of Svelte's reactive proxies before IndexedDB sees them: a proxy
      // cannot be structured-cloned, and the write would fail at the store.
      const assume = assumptions ? ($state.snapshot(assumptions) as FinderAssumptions) : null;
      const rows = ($state.snapshot(chosen) as ParsedRow[]).map((r) =>
        assume ? { ...r, option: { ...r.option, finderAssumptions: assume } } : r,
      );
      const r = await addFinderRows(rows);
      const bits = [
        `${r.added + r.refreshed} option${r.added + r.refreshed === 1 ? '' : 's'}`,
        `${cityCount} destination${cityCount === 1 ? '' : 's'}`,
      ];
      onDone(
        `Added ${bits[0]} across ${bits[1]}${r.refreshed ? `, ${r.refreshed} with a fresher fare` : ''}.`,
      );
      dialogEl.close();
    } catch (err) {
      error = `Not saved: ${err instanceof Error ? err.message : String(err)}. Your text is still here.`;
    } finally {
      saving = false;
    }
  }
</script>

<dialog
  class="modal"
  bind:this={dialogEl}
  onclose={onClose}
  oncancel={(e) => {
    if (saving) e.preventDefault();
  }}
>
  <div class="modal-sheet">
    <header class="modal-head">
      <button class="btn btn--ghost btn--sm" onclick={() => dialogEl.close()} disabled={saving}
        >Cancel</button
      >
      <h2 class="modal-title">From the finder</h2>
      <button
        class="btn btn--primary btn--sm"
        onclick={save}
        disabled={saving || configPending || !chosen.length}>Add {chosen.length || ''}</button
      >
    </header>
    <div class="modal-body">
      {#if !parsed}
        <p class="hint">
          Pick what the search saved — its <code>.csv</code> and, beside it, its
          <code>.config.json</code>. The settings file is what the search actually priced for, so
          taking both means nothing has to be assumed.
        </p>
        {#if error}<p role="alert" class="hint hint--warn">{error}</p>{/if}
        <label class="btn btn--primary">
          Pick the search files
          <input
            type="file"
            accept=".csv,.json,text/csv,application/json"
            multiple
            onchange={pickFiles}
            hidden
          />
        </label>
        <details class="opt-work">
          <summary class="section-title">Or paste the table</summary>
          <p class="hint">
            Header row and all, from the saved file, the notebook or a spreadsheet. A pasted table
            brings no settings with it, so the usual allowances are used.
          </p>
          <textarea
            class="field plan-textarea"
            aria-label="Finder table"
            placeholder="City, Country, Out date, Back date, …"
            bind:value={text}
            oninput={() => (error = '')}></textarea>
          <button class="btn btn--ghost" onclick={readPasted} disabled={!text.trim()}
            >Read the table</button
          >
        </details>
      {:else}
        <p class="hint">
          {parsed.length} trip{parsed.length === 1 ? '' : 's'} found. Tick the ones worth comparing —
          the rest are a search result, not a decision.
        </p>
        {#if skipped}
          <p class="hint">
            {skipped} row{skipped === 1 ? '' : 's'} had no flights yet and {skipped === 1
              ? 'was'
              : 'were'} left out.
          </p>
        {/if}
        <p class="hint">
          {#if configPending}
            Reading the search's settings…
          {:else if assumptions}
            Priced for {basis.recorded.join(', ')} — the search's own settings{basis.usual.length
              ? `; ${basis.usual.join(' and ')}, the usual allowance${basis.usual.length > 1 ? 's' : ''}, since they do not say`
              : ''}.
          {:else}
            {badConfig
              ? 'The settings file picked with this could not be read'
              : ambiguousConfig
                ? 'More than one settings file picked with this says it is this search’s'
                : otherConfig
                  ? `The settings file picked with this (${otherConfig}) is another search's`
                  : 'No settings file came with this'}, so these read as priced for {priced.travellers}
            travellers, {pounds(priced.dest)} a transfer and {pounds(priced.hotel)} a hotel night — the
            usual allowances. Pick the search's <code>.config.json</code> too if its run differed.
          {/if}
        </p>
        {#if error}<p role="alert" class="hint hint--warn">{error}</p>{/if}
        <div class="finder-rows">
          {#each parsed as row (row.option.id)}
            {@const o = row.option}
            <label class="finder-row" class:finder-row--on={picked.includes(o.id)}>
              <input
                type="checkbox"
                checked={picked.includes(o.id)}
                onchange={() => toggle(o.id)}
              />
              <span class="finder-main">
                <span class="finder-city"
                  >{row.city}{#if row.country}<small>, {row.country}</small>{/if}
                  <span class="finder-price">{fareOf(o)}</span></span
                >
                <span class="finder-meta">{optionDates(o)}</span>
                <span class="finder-meta">Out {optionLeg(o, 'out')}</span>
                <span class="finder-meta">Back {optionLeg(o, 'back')}</span>
                <span class="finder-meta">
                  {#if o.finderPP != null}search estimate {pounds(Math.round(o.finderPP))} each ·
                  {/if}
                  {#if o.usableH != null}{o.usableH} h between 08:00 and 20:00{/if}
                  {#if o.groundH != null}· {o.groundH} h on the ground{/if}
                  {#if o.overnight}· {o.overnight}{/if}
                  {#if row.status && row.status !== 'OK'}· {row.status}{/if}
                </span>
                {#if row.notes}<span class="finder-meta">{row.notes}</span>{/if}
                {#if listedOption($oppsQ ?? [], row, chosen.length ? chosen : parsed)}
                  <span class="finder-meta">Already listed: adding it refreshes that one.</span>
                {/if}
              </span>
            </label>
          {/each}
        </div>
        <div class="cluster">
          <button class="btn btn--ghost btn--sm" onclick={reset}>Start again</button>
        </div>
      {/if}
    </div>
  </div>
</dialog>
