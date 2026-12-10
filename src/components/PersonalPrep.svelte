<script lang="ts">
  import { liveQuery } from 'dexie';
  import { db, type City, type Trip } from '../lib/db';
  import { recall, remember } from '../lib/ui-memory';
  import {
    GROUPS,
    GROUP_LABEL,
    ownPrepSuggestions,
    prepIsDue,
    prepItems,
    renameOwnPrep,
    setOwnPrep,
    setPrepDone,
    setPrepSkipped,
    tripUnderway,
    watchClock,
    type PrepGroup,
    type PrepItem,
  } from '../lib/prep';

  /**
   * Getting yourself ready: the food, the charging, the bag, the flat.
   *
   * Each line carries the fact about *this* trip that earned it, so a list
   * that does not fit is obvious at a glance rather than merely unticked — the
   * failing of the note it replaces, which was the last trip's list every time.
   *
   * And it is yours to change: a line that does not apply is put aside (kept,
   * so it comes back if the trip changes), a line of your own goes in the
   * section you choose and can be reworded, and anything you have added on a
   * previous trip is offered here in one tap.
   *
   * It is the second half of Before you go, under the derived lines and never
   * touching them: a tick here is yours, not a booking. Add is always in reach;
   * the list itself opens the week before and folds away once you have left,
   * unless you have opened or folded it yourself.
   */
  let { trip, cities }: { trip: Trip; cities: City[] } = $props();

  let now = $state(Date.now());
  $effect(() => watchClock((t) => (now = t)));

  const tripsQ = liveQuery(() => db.trips.toArray());
  const suggestions = $derived(ownPrepSuggestions($tripsQ ?? [], trip.id));

  const due = $derived(prepIsDue(trip, cities, now));
  const all = $derived(prepItems(trip, cities));
  const items = $derived(all.filter((i) => !i.skipped));
  const aside = $derived(all.filter((i) => i.skipped));
  const left = $derived(items.filter((i) => !i.done).length);
  const groups = $derived(
    GROUPS.map((g) => [g, items.filter((i) => i.group === g)] as const).filter(
      ([, list]) => list.length,
    ),
  );

  // A step whose own step is still open says so in words. It is not disabled:
  // you may well have bought the food yesterday without ticking it.
  const waitingOn = (i: PrepItem) =>
    i.after && !items.find((x) => x.key === i.after)?.done ? i.afterLabel : '';

  const foldKey = $derived(`prep-open:${trip.id}`);
  let choices = $state<Record<string, boolean>>({});
  // A line just added is shown, unless you folded the list yourself: that
  // choice stands, and is not replaced by one you didn't make.
  let added = $state(false);
  const open = $derived(
    choices[foldKey] ??
      recall<boolean | null>(foldKey, null) ??
      (added || (due && !tripUnderway(trip, cities, now))),
  );
  function choose(o: boolean) {
    choices[foldKey] = o;
    remember(foldKey, o);
  }
  // A details element reports its first render as a toggle too: only a change
  // from what is shown is the traveller's choice.
  function toggled(e: Event) {
    const o = (e.currentTarget as HTMLDetailsElement).open;
    if (o !== open) choose(o);
  }

  let adding = $state(false);
  let text = $state('');
  let group = $state<PrepGroup>('other');
  let editing = $state<string | null>(null);
  let editText = $state('');
  let error = $state('');

  // A refused or failed write says why and leaves what was typed where it was.
  async function write(run: () => Promise<void>): Promise<boolean> {
    error = '';
    try {
      await run();
      return true;
    } catch (err) {
      error = `Not saved: ${err instanceof Error ? err.message : String(err)}.`;
      return false;
    }
  }

  async function add(line = text, into: PrepGroup = group) {
    if (!(await write(() => setOwnPrep(trip, line, true, into)))) return;
    text = '';
    adding = false;
    added = true;
  }

  async function saveRename(from: string) {
    if (await write(() => renameOwnPrep(trip, from, editText))) editing = null;
  }
</script>

<div class="prep">
  {#if all.length}
    <details {open} ontoggle={toggled}>
      <summary class="card-head prep-summary">
        <span class="section-title">Getting ready</span>
        <span class="prep-count">{left ? `${left} to do` : 'All done'}</span>
      </summary>

      {#each groups as [g, list] (g)}
        <span class="section-title">{GROUP_LABEL[g]}</span>
        {#each list as item (item.key)}
          {#if editing === item.key}
            <div class="need">
              <input
                class="field"
                aria-label="Reword this line"
                bind:value={editText}
                onkeydown={(e) => e.key === 'Enter' && void saveRename(item.label)}
              />
              <button
                class="btn btn--primary btn--sm"
                onclick={() => void saveRename(item.label)}
                disabled={!editText.trim()}>Save</button
              >
              <button class="btn btn--ghost btn--sm" onclick={() => (editing = null)}>Cancel</button
              >
            </div>
          {:else}
            <div class="need" class:need--done={item.done}>
              <label class="need-tick">
                <input
                  type="checkbox"
                  checked={item.done}
                  onchange={(e) => {
                    // The box as left, not the list as drawn: quick taps end where you did.
                    const value = e.currentTarget.checked;
                    void write(() => setPrepDone(trip, item.key, value));
                  }}
                />
                <span class="need-main">
                  <span class="need-label">{item.label}</span>
                  <span class="need-detail"
                    >{waitingOn(item) ? `after “${waitingOn(item)}” — ` : ''}{item.because}</span
                  >
                </span>
              </label>
              {#if item.own}
                <button
                  class="btn btn--ghost btn--sm"
                  aria-label={`Reword ${item.label}`}
                  onclick={() => {
                    editing = item.key;
                    editText = item.label;
                  }}>Edit</button
                >
                <button
                  class="btn btn--ghost btn--sm"
                  aria-label={`Delete ${item.label}`}
                  onclick={() => void write(() => setOwnPrep(trip, item.label, false))}
                  >Delete</button
                >
              {:else}
                <button
                  class="btn btn--ghost btn--sm"
                  aria-label={`Not for this trip: ${item.label}`}
                  onclick={() => void write(() => setPrepSkipped(trip, item.key, true))}
                  >Skip</button
                >
              {/if}
            </div>
          {/if}
        {/each}
      {/each}

      {#if aside.length}
        <details class="before-done">
          <summary class="section-title">{aside.length} put aside</summary>
          {#each aside as item (item.key)}
            <div class="need need--done">
              <span class="need-main">
                <span class="need-label">{item.label}</span>
                <span class="need-detail">{item.because}</span>
              </span>
              {#if item.own}
                <button
                  class="btn btn--ghost btn--sm"
                  onclick={() => void write(() => setPrepSkipped(trip, item.key, false))}
                  >Restore</button
                >
              {:else}
                <button
                  class="btn btn--ghost btn--sm"
                  onclick={() => void write(() => setPrepSkipped(trip, item.key, false))}
                  >Bring back</button
                >
              {/if}
            </div>
          {/each}
        </details>
      {/if}

      {#if !due}
        <p class="hint">
          Still a while off — this is here early if you want it, and it comes forward on its own a
          week before you leave.
        </p>
      {/if}
    </details>
  {/if}

  {#if error}<p class="hint hint--warn" role="alert">{error}</p>{/if}
  {#if adding}
    <input
      class="field"
      type="text"
      aria-label="Something else to do"
      placeholder="Pick up the parcel"
      bind:value={text}
      onkeydown={(e) => e.key === 'Enter' && text.trim() && void add()}
    />
    <div class="chips" role="group" aria-label="Which section">
      {#each GROUPS as g (g)}
        <button class="chip chip--sm" class:chip--on={group === g} onclick={() => (group = g)}
          >{GROUP_LABEL[g]}</button
        >
      {/each}
    </div>
    <div class="cluster">
      <button class="btn btn--primary btn--sm" onclick={() => void add()} disabled={!text.trim()}
        >Add</button
      >
      <button class="btn btn--ghost btn--sm" onclick={() => (adding = false)}>Cancel</button>
    </div>
    {#if suggestions.length}
      <span class="section-title">From your other trips</span>
      <div class="chips">
        {#each suggestions.slice(0, 8) as s (s)}
          <button class="chip chip--sm" onclick={() => void add(s, 'other')}>+ {s}</button>
        {/each}
      </div>
    {/if}
  {:else}
    <button class="btn btn--ghost btn--sm" onclick={() => (adding = true)}>Add your own</button>
  {/if}
</div>
