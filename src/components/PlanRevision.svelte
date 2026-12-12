<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import type { City, Stop, Trip } from '../lib/db';
  import { extractStopsFromPlan, legLabel } from '../lib/stops';
  import {
    planChoices,
    planCityId,
    planRetained,
    prepareCityRevision,
    reviewMatches,
    samePlanPlaces,
    savePlanRevision,
    scopedCandidates,
    scopePool,
    scopeSummary,
    UNDECIDED,
  } from '../lib/plan-revision';
  import { researchCities } from '../lib/prompt';

  let {
    trip,
    cities,
    stops,
    initialText = '',
    previousText = trip.planText,
    city: givenCity,
    mode,
    onSaved,
    onClose,
  }: {
    trip: Trip;
    cities: City[];
    stops: Stop[];
    initialText?: string;
    previousText?: string;
    city?: string;
    mode: 'answer' | 'edit' | 'saved';
    onSaved: () => void;
    onClose: () => void;
  } = $props();
  // A fixed review: any sync/write during it is detected in the transaction.
  const snapshot = untrack(() => ({
    trip: $state.snapshot(trip),
    cities: $state.snapshot(cities),
    stops: $state.snapshot(stops),
  }));
  let text = $state(untrack(() => initialText));
  const WHOLE = '\u0000whole';
  const legNames = researchCities(snapshot.cities).map((c) => c.name.trim());
  const names = snapshot.cities.map((c) => c.name);
  let chosen = $state(untrack(() => givenCity ?? ''));
  const chooseScope = $derived(mode === 'answer' && (legNames.length > 1 || !!givenCity));
  const mustChoose = $derived(chooseScope && !chosen);
  const scope = $derived(chooseScope && chosen && chosen !== WHOLE ? chosen : null);
  const textOnly = $derived(mode === 'edit' && samePlanPlaces(previousText, text, snapshot.cities));
  const prepared = $derived.by(() => {
    if (snapshot.trip.planText !== previousText)
      return {
        text,
        problem:
          'The saved plan changed after this text was started from it. Copy your text, then start again from the saved plan',
      };
    try {
      return {
        text: scope && text.trim() ? prepareCityRevision(previousText, scope, text, names) : text,
      };
    } catch (err) {
      return { text, problem: err instanceof Error ? err.message : String(err) };
    }
  });
  const problem = $derived(prepared.problem);
  let reviewing = $state(
    untrack(
      () =>
        !!initialText.trim() &&
        !mustChoose &&
        (!problem || snapshot.trip.planText !== previousText),
    ),
  );
  let saving = $state(false);
  let error = $state('');
  let dialog: HTMLDialogElement;
  // Long routes are mostly unchanged: each place states what will happen to it,
  // and only the rows the traveller opens carry the full list of places.
  let openRows = $state<number[]>([]);
  const name = (s: string) => s.trim().toLocaleLowerCase();
  const legName = (id: string | null) => snapshot.cities.find((c) => c.id === id)?.name ?? '';
  const cityName = (id: string | null | undefined) => {
    const city = snapshot.cities.find((c) => c.id === id);
    return city && legLabel(city, snapshot.cities);
  };
  const recordLabel = (s: { name: string; cityId: string | null; visited: boolean }) =>
    `${s.name}${cityName(s.cityId) ? ` · ${cityName(s.cityId)}` : ''}${s.visited ? ' · visited' : ''}`;
  const candidates = $derived(
    textOnly ? [] : scopedCandidates(extractStopsFromPlan(prepared.text, names), scope),
  );
  let matches = $state<string[]>(
    untrack(() => reviewMatches(candidates, snapshot.stops, snapshot.cities, scope)),
  );
  const retained = $derived(
    planRetained(snapshot.stops, matches, previousText, snapshot.cities, scope),
  );
  // Only the places this revision speaks for can be chosen as matches.
  const pool = $derived(scopePool(snapshot.stops, snapshot.cities, scope));
  const picked = $derived(matches.filter((id) => id && id !== UNDECIDED));
  const valid = $derived(new Set(picked).size === picked.length);
  // Places two or more existing records could be: each needs the traveller's choice.
  const choices = $derived(planChoices(candidates, snapshot.stops, snapshot.cities, scope));
  const undecided = $derived(matches.filter((id) => id === UNDECIDED).length);
  onMount(() => dialog.showModal());
  function review() {
    matches = reviewMatches(candidates, snapshot.stops, snapshot.cities, scope);
    openRows = [];
    reviewing = true;
  }
  async function save() {
    if ((mustChoose && !chosen) || problem) return;
    saving = true;
    error = '';
    try {
      await savePlanRevision(
        snapshot.trip,
        text,
        candidates,
        matches,
        snapshot.stops,
        snapshot.cities,
        previousText,
        scope,
        textOnly,
      );
      onSaved();
      dialog.close();
    } catch (err) {
      error = `Not saved: ${err instanceof Error ? err.message : String(err)}. Your plan is still here.`;
    } finally {
      saving = false;
    }
  }
</script>

<dialog
  class="modal"
  aria-labelledby="revision-title"
  bind:this={dialog}
  onclose={onClose}
  oncancel={(e) => {
    if (saving) e.preventDefault();
  }}
>
  <div class="modal-sheet">
    <header class="modal-head">
      <button class="btn btn--ghost btn--sm" disabled={saving} onclick={() => dialog.close()}
        >Cancel</button
      >
      <h2 class="modal-title" id="revision-title">
        {reviewing ? 'Review Stops' : mode === 'edit' ? 'Edit plan' : 'Paste plan'}
      </h2>
      {#if reviewing}
        <button
          class="btn btn--primary btn--sm"
          disabled={saving || !valid || !!undecided || !!problem || (mustChoose && !chosen)}
          onclick={save}>Apply plan</button
        >
      {:else}
        <button
          class="btn btn--primary btn--sm"
          disabled={!text.trim() || (mustChoose && !chosen) || !!problem}
          onclick={review}
          >{mode === 'edit' && !textOnly ? 'Review Stops for whole trip' : 'Review Stops'}</button
        >
      {/if}
    </header>
    <div class="modal-body">
      {#if error}<p class="hint hint--warn" role="alert">{error}</p>{/if}
      {#if problem && text.trim() && !(mustChoose && !chosen)}
        <p class="hint hint--warn revision-problem" role="alert">{problem}.</p>
      {/if}
      {#if reviewing}
        <p class="hint revision-scope">
          {scope
            ? scopeSummary(scope, snapshot.cities)
            : mode === 'saved'
              ? 'Reviews the whole saved plan.'
              : textOnly
                ? 'Keeps the existing Stops.'
                : "Replaces the whole trip's plan."}
        </p>
        <p class="hint">
          {candidates.length} places in the new order. Existing places keep their city, personal edits,
          visits, notes, checklists, corrected pins, bookings, photos and linked Moments. Unedited plan
          text updates.
        </p>
        {#each candidates as c, i (i)}
          {@const matched = snapshot.stops.find((s) => s.id === matches[i])}
          {@const matchedCity = cityName(matched?.cityId)}
          {@const deciding = matches[i] === UNDECIDED || choices[i]?.length > 1}
          {@const open = deciding || openRows.includes(i)}
          <div class="revision-row">
            {#if open}
              <label class="label" for={`match-${i}`}
                >{i + 1}. {c.name}{c.city ? ` · ${c.city}` : ''}</label
              >
            {:else}
              <span class="label">{i + 1}. {c.name}{c.city ? ` · ${c.city}` : ''}</span>
            {/if}
            <p class={matches[i] === UNDECIDED ? 'hint hint--warn' : 'hint'}>
              {matches[i] === UNDECIDED
                ? `${choices[i].length} of your places could be this one. Choose which record it is, or add it as a new place.`
                : matched
                  ? `Keeps your record${matched.name === c.name ? '' : ` “${matched.name}”`}${matchedCity ? ` · ${matchedCity}` : ''}${matched.visited ? ' · visited' : ''}`
                  : 'New place'}
            </p>
            {#if matched && matched.lat == null && matched.lng == null && c.lat != null && c.lng != null}
              <p class="hint">
                Missing map pin will be filled from the plan. Check its accuracy before navigating.
              </p>
            {/if}
            {#if matched && c.city && matchedCity && name(legName(matched.cityId)) !== name(c.city)}
              <p class="hint hint--warn">
                This record belongs to {matchedCity} and stays there, even though the plan lists it under
                {c.city}. Match a place from {c.city} instead, or move it in Stops after applying.
              </p>
            {/if}
            {#if !matched && matches[i] !== UNDECIDED && snapshot.cities.length && !planCityId(c, snapshot.cities)}
              <p class="hint">
                City is missing or ambiguous. This new place will be unassigned; choose its leg in
                Stops.
              </p>
            {/if}
            {#if open}
              <select class="field" id={`match-${i}`} bind:value={matches[i]} disabled={saving}>
                {#if deciding}
                  <option value={UNDECIDED} disabled>Choose…</option>
                {/if}
                <option value="">Add as a new place</option>
                {#each deciding ? pool.filter((s) => choices[i].includes(s.id)) : pool as s (s.id)}
                  <option value={s.id}>{recordLabel(s)} · keep this record</option>
                {/each}
              </select>
            {:else}
              <button
                class="btn btn--ghost btn--sm"
                disabled={saving}
                aria-label={`${matched ? 'Change match' : 'Match an existing place'} for ${i + 1}. ${c.name}`}
                onclick={() => (openRows = [...openRows, i])}
                >{matched ? 'Change match' : 'Match an existing place'}</button
              >
            {/if}
          </div>
        {/each}
        {#if undecided}<p class="hint hint--warn" role="alert">
            Choose for {undecided} place{undecided > 1 ? 's' : ''} that more than one of your records
            could be.
          </p>{/if}
        {#if !valid}<p class="hint hint--warn" role="alert">
            Choose each existing place only once.
          </p>{/if}
        {#if candidates.length && retained.offRoute.length}
          <section aria-label="Kept off the route">
            <h3 class="section-title">Kept off the route</h3>
            <p class="hint">
              These stay available in Stops and Visited, with all their information. If a place was
              renamed, match it above.
            </p>
            <ul>
              {#each retained.offRoute as s (s.id)}<li>
                  {s.name}{s.visited ? ' · visited' : ''}
                </li>{/each}
            </ul>
          </section>
        {/if}
        {#if candidates.length && retained.personal.length}
          <section aria-label="Kept on the route">
            <h3 class="section-title">Kept on the route</h3>
            <p class="hint">
              Not in this plan, but not the plan's to drop: places you added by hand, and places you
              put back on the route. Each stays with its own leg.
            </p>
            <ul>
              {#each retained.personal as s (s.id)}<li>
                  {s.name}{s.visited ? ' · visited' : ''}
                </li>{/each}
            </ul>
          </section>
        {/if}
        {#if textOnly}
          <p class="hint">Applying saves the text. No city's Stops change.</p>
        {:else if !candidates.length}
          <p class="hint hint--warn" role="alert">
            No places recognised. Applying saves the text and keeps your existing route. Use a “##
            Route” section with one “### Place name” heading per stop.
          </p>
        {/if}
        {#if mode !== 'saved'}
          <button
            class="btn btn--ghost"
            disabled={saving}
            onclick={() => {
              reviewing = false;
            }}>Edit pasted text</button
          >
        {/if}
      {/if}
      {#if chooseScope && !reviewing}
        <label class="label" for="revision-scope">Which plan does this answer replace?</label>
        <select class="field" id="revision-scope" bind:value={chosen}>
          <option value="" disabled>Choose…</option>
          {#if givenCity && !legNames.includes(givenCity)}
            <option value={givenCity}>{givenCity}'s plan</option>
          {/if}
          {#each legNames as name (name)}
            <option value={name}>{name}'s plan</option>
          {/each}
          <option value={WHOLE}>The whole trip's plan</option>
        </select>
      {/if}
      <label class="label" for="revision-text"
        >{reviewing ? 'Plan text (for copying)' : 'Plan text'}</label
      >
      <textarea
        id="revision-text"
        class="field plan-textarea"
        bind:value={text}
        readonly={reviewing}
        disabled={saving}></textarea>
    </div>
  </div>
</dialog>
