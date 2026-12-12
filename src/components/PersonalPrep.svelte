<script lang="ts">
  import { untrack } from 'svelte';
  import { liveQuery } from 'dexie';
  import { db, type City, type Trip } from '../lib/db';
  import { recall, remember } from '../lib/ui-memory';
  import {
    GROUPS,
    bookedRide,
    GROUP_LABEL,
    PREP_DRAFTS,
    ownPrepSuggestions,
    prepIsDue,
    prepItems,
    renameOwnPrep,
    setOwnPrep,
    setPrepDone,
    setPrepSkipped,
    tripUnderway,
    watchClock,
    type PrepDraft,
    type PrepGroup,
    type PrepItem,
  } from '../lib/prep';
  import type { Need } from '../lib/needs';
  import { tripDisplayName } from '../lib/trip-shape';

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
  let { trip, cities, needs }: { trip: Trip; cities: City[]; needs: Need[] } = $props();

  let now = $state(Date.now());
  $effect(() => watchClock((t) => (now = t)));

  const tripsQ = liveQuery(() => db.trips.toArray());
  const suggestions = $derived(ownPrepSuggestions($tripsQ ?? [], trip.id));

  const booked = $derived(bookedRide(needs, 'transfer-uk:out'));
  const due = $derived(prepIsDue(trip, cities, now, booked));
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

  // What you have typed and not saved stays for the session (see PrepDraft):
  // back on this screen it is where you left it, and a sync that deletes the
  // trip leaves it on the trip list to copy.
  const drafts = () => recall<Record<string, PrepDraft>>(PREP_DRAFTS, {});
  const kept = untrack(() => drafts()[trip.id]);
  let adding = $state(kept?.add != null);
  let text = $state(kept?.add ?? '');
  let group = $state<PrepGroup>(kept?.group ?? 'other');
  let editing = $state<string | null>(kept?.from != null ? `own:${kept.from}` : null);
  let editText = $state(kept?.reword ?? '');
  let editGroup = $state(kept?.fromGroup);
  let replaced = $state(kept?.orphan ?? false);
  let error = $state('');
  let editingSave = $state(false);
  $effect(() => {
    const all = { ...drafts() };
    // A sync deleting the trip takes its cities first: keep the name they gave.
    const name = tripDisplayName(trip, cities);
    const draft: PrepDraft = { trip: cities.length ? name : (all[trip.id]?.trip ?? name) };
    if (adding && text.trim()) Object.assign(draft, { add: text, group });
    if (editing)
      Object.assign(draft, {
        from: editing.slice(4),
        fromGroup: editGroup,
        reword: editText,
        orphan,
      });
    if (draft.add != null || draft.from != null) all[trip.id] = draft;
    else delete all[trip.id];
    remember(PREP_DRAFTS, all);
  });
  // The line being reworded was changed, put aside or removed elsewhere (a
  // sync, another tab): the words can't replace it, but they are never dropped.
  const orphan = $derived(
    !!editing && (replaced || !items.some((i) => i.key === editing && i.group === editGroup)),
  );
  $effect(() => {
    if (orphan) replaced = true;
  });

  const foldKey = $derived(`prep-open:${trip.id}`);
  let choices = $state<Record<string, boolean>>({});
  // A line just added is shown, unless you folded the list yourself: that
  // choice stands. Showing it is not a choice of yours, so it lasts only until
  // you next come back to the app or the trip starts; then the list folds as
  // it would have. A reword under way keeps its line in view.
  let added = $state(false);
  const underway = $derived(tripUnderway(trip, cities, now, booked));
  let wasUnderway = untrack(() => underway);
  $effect(() => {
    if (underway && !wasUnderway) added = false;
    wasUnderway = underway;
  });
  $effect(() => {
    const back = () => {
      if (document.visibilityState === 'visible') added = false;
    };
    document.addEventListener('visibilitychange', back);
    return () => document.removeEventListener('visibilitychange', back);
  });
  const open = $derived(
    choices[foldKey] ??
      recall<boolean | null>(foldKey, null) ??
      (added || (!!editing && !orphan) || (due && !underway)),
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

  async function add() {
    const submitted = text;
    const section = group;
    if (editingSave) return;
    editingSave = true;
    const ok = await write(() => setOwnPrep(trip, submitted, true, section));
    editingSave = false;
    if (!ok) return;
    if (text === submitted && group === section) {
      text = '';
      adding = false;
    }
    added = true;
  }

  async function addSuggestion(line: string) {
    if (await write(() => setOwnPrep(trip, line, true))) added = true;
  }

  async function saveReword(from?: string) {
    if (editingSave) return;
    const line = editing;
    const submitted = editText;
    const section = editGroup;
    editingSave = true;
    const ok = await write(() =>
      from ? renameOwnPrep(trip, from, submitted, section) : setOwnPrep(trip, submitted, true),
    );
    editingSave = false;
    if (ok && editing === line && editText === submitted && editGroup === section) editing = null;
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
          {#if editing === item.key && !orphan}
            <div class="need">
              <input
                class="field"
                aria-label="Reword this line"
                bind:value={editText}
                onkeydown={(e) => e.key === 'Enter' && void saveReword(item.label)}
              />
              <button
                class="btn btn--primary btn--sm"
                onclick={() => void saveReword(item.label)}
                disabled={editingSave || !editText.trim()}>Save</button
              >
              <button
                class="btn btn--ghost btn--sm"
                disabled={editingSave}
                onclick={() => (editing = null)}>Cancel</button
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
                    void write(() => setPrepDone(trip, item.key, value, item.group));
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
                  disabled={editing !== null || editingSave}
                  onclick={() => {
                    editing = item.key;
                    editGroup = item.group;
                    replaced = false;
                    editText = item.label;
                  }}>Edit</button
                >
                <button
                  class="btn btn--ghost btn--sm"
                  aria-label={`Delete ${item.label}`}
                  onclick={() => void write(() => setOwnPrep(trip, item.label, false, item.group))}
                  >Delete</button
                >
              {:else}
                <button
                  class="btn btn--ghost btn--sm"
                  aria-label={`Not for this trip: ${item.label}`}
                  onclick={() => void write(() => setPrepSkipped(trip, item.key, true, item.group))}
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
                  onclick={() =>
                    void write(() => setPrepSkipped(trip, item.key, false, item.group))}
                  >Restore</button
                >
              {:else}
                <button
                  class="btn btn--ghost btn--sm"
                  onclick={() =>
                    void write(() => setPrepSkipped(trip, item.key, false, item.group))}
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

  {#if orphan}
    <p class="hint hint--warn">
      “{editing!.slice(4)}” was changed elsewhere while you were rewording it, so your words can't
      replace it. They are kept: add them as a line of their own, or cancel.
    </p>
    <input class="field" aria-label="Reword this line" bind:value={editText} />
    <div class="cluster">
      <button
        class="btn btn--primary btn--sm"
        onclick={() => void saveReword()}
        disabled={editingSave || !editText.trim()}>Add as a new line</button
      >
      <button class="btn btn--ghost btn--sm" disabled={editingSave} onclick={() => (editing = null)}
        >Cancel</button
      >
    </div>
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
      <button
        class="btn btn--primary btn--sm"
        onclick={() => void add()}
        disabled={editingSave || !text.trim()}>Add</button
      >
      <button class="btn btn--ghost btn--sm" disabled={editingSave} onclick={() => (adding = false)}
        >Cancel</button
      >
    </div>
    {#if suggestions.length}
      <span class="section-title">From your other trips</span>
      <div class="chips">
        {#each suggestions.slice(0, 8) as s (s)}
          <button class="chip chip--sm" onclick={() => void addSuggestion(s)}>+ {s}</button>
        {/each}
      </div>
    {/if}
  {:else}
    <button class="btn btn--ghost btn--sm" onclick={() => (adding = true)}>Add your own</button>
  {/if}
</div>
