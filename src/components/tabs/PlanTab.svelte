<script lang="ts">
  import { chosenOption, linkedDestination } from '../../lib/opportunities';
  import { untrack } from 'svelte';
  import { liveQuery } from 'dexie';
  import { db, type Trip } from '../../lib/db';
  import { renderPlan } from '../../lib/markdown';
  import { plansByCity } from '../../lib/headings';
  import { researchCities } from '../../lib/prompt';
  import { updateTrip } from '../../lib/trips';
  import { recall, remember } from '../../lib/ui-memory';
  import JournalView from '../JournalView.svelte';
  import NextDeparture from '../NextDeparture.svelte';
  import BeforeYouGo from '../BeforeYouGo.svelte';
  import PlanRevision from '../PlanRevision.svelte';
  import { fragmentId, samePlanPlaces } from '../../lib/plan-revision';
  import TripDocuments from '../TripDocuments.svelte';
  import { tripNeeds } from '../../lib/needs';
  import { bookedRide, tripUnderway, watchClock } from '../../lib/prep';
  import { safeLink } from '../../lib/options';
  import { tripDepartures } from '../../lib/readiness';
  import { shortDateSpan, tripEndIso, tripStartIso } from '../../lib/trip-shape';
  import { wallLabel } from '../../lib/tz';

  let { trip }: { trip: Trip } = $props();

  const expensesQ = liveQuery(() => db.expenses.where('tripId').equals(trip.id).toArray());
  const citiesQ = liveQuery(() => db.cities.where('tripId').equals(trip.id).sortBy('order'));
  const cities = $derived($citiesQ ?? []);

  // The research this trip came out of. Choosing an option must not make the
  // alternatives, the dates that lost and what was learned about the place
  // vanish: they live on the opportunity, one tap away, for as long as it does.
  const researchQ = liveQuery(async () =>
    trip.opportunityId ? ((await db.opportunities.get(trip.opportunityId)) ?? null) : null,
  );
  const research = $derived($researchQ && linkedDestination(trip, $researchQ) ? $researchQ : null);

  const linkedOption = $derived(research && chosenOption(trip, research));

  // A trip with no time on it yet: what is known so far, and the way to add more.
  const isDraft = $derived(
    trip.status === 'planning' && !!$citiesQ && tripDepartures(trip, cities).length === 0,
  );
  const start = $derived(tripStartIso(trip, cities));
  const dateLabel = $derived(
    start && !tripEndIso(trip, cities) ? wallLabel(start) : shortDateSpan(trip, cities),
  );
  const places = $derived(
    cities
      .map((c) => c.name.trim())
      .filter(Boolean)
      .join(' → '),
  );

  type Field = 'planText' | 'journalText';
  let editing = $state<Field | null>(null);
  let draft = $state('');

  const hasJournal = $derived((trip.journalText ?? '').trim() !== '');

  // Past trips with a journal open on the journal — the trip's record of
  // itself — with the plan one tap away. Everything else opens on the plan.
  const viewKey = untrack(() => `plan:${trip.id}:view`);
  let view = $state<'plan' | 'journal'>(
    recall(
      viewKey,
      untrack(() =>
        trip.status === 'done' && (trip.journalText ?? '').trim() ? 'journal' : 'plan',
      ),
    ),
  );
  $effect(() => remember(viewKey, view));
  const showing = $derived(view === 'journal' && hasJournal ? 'journal' : 'plan');

  // A multi-city plan (a `# City` block per city, or per visit to a city the
  // trip returns to) can be filtered to one city at a time — all its blocks —
  // for separate spaces and a shorter contents list for long plans.
  const citySegments = $derived(
    plansByCity(
      trip.planText,
      researchCities(cities).map((c) => c.name),
    ),
  );
  const multiCityPlan = $derived(citySegments.length > 1);
  const filterKey = untrack(() => `plan:${trip.id}:city`);
  let cityFilter = $state<string | null>(recall(filterKey, null));
  $effect(() => remember(filterKey, cityFilter));
  const shownMarkdown = $derived(
    multiCityPlan && cityFilter
      ? (citySegments.find((s) => s.city === cityFilter)?.text ?? trip.planText)
      : trip.planText,
  );
  const rendered = $derived(shownMarkdown.trim() ? renderPlan(shownMarkdown) : null);

  // Emptying a journal is a deliberate act, not a keystroke: autosave leaves
  // the saved one alone until Done confirms it (as the Export tab does).
  const clearingJournal = $derived(
    editing === 'journalText' && !draft.trim() && (trip.journalText ?? '').trim() !== '',
  );

  let revising = $state(false);
  const stopsQ = liveQuery(() => db.stops.where('tripId').equals(trip.id).sortBy('order'));
  // Plan text is saved only once its Stops have been reviewed, so the draft
  // itself has to survive leaving this tab (device-local, this session).
  const draftKey = untrack(() => `plan:${trip.id}:draft`);
  $effect(() => {
    if (editing === 'planText') remember(draftKey, { base: original, draft });
  });
  let saveError = $state('');
  async function scheduleSave(force = false) {
    if (editing === 'planText' || (clearingJournal && !force)) return true;
    try {
      await updateTrip(
        trip.id,
        editing === 'journalText' ? { journalText: draft } : { planText: draft },
      );
      saveError = '';
      return true;
    } catch (err) {
      saveError = `Not saved: ${err instanceof Error ? err.message : String(err)}. Copy your text before leaving.`;
      return false;
    }
  }

  // The text when this edit began: autosave is per keystroke, so this is the
  // way back from an accidental select-all-and-paste.
  let original = $state('');
  const staleDraft = $derived(
    editing === 'planText' && draft !== original && trip.planText !== original,
  );
  async function undoEdits() {
    const what = editing === 'journalText' ? 'journal' : 'plan';
    if (confirm(`Undo every change made since you started editing this ${what}?`)) {
      draft = original;
      await scheduleSave();
    }
  }

  function startEdit(field: Field) {
    const text = (field === 'journalText' ? trip.journalText : trip.planText) ?? '';
    original = text;
    draft = text;
    if (field === 'planText') {
      view = 'plan';
      const kept = recall<{ base: string; draft: string } | null>(draftKey, null);
      if (kept && kept.draft !== kept.base) {
        original = kept.base;
        draft = kept.draft;
      }
    }
    editing = field;
  }

  async function done() {
    if (
      clearingJournal &&
      !confirm('Clear the saved journal for this trip? This also clears it on your synced devices.')
    )
      return;
    if (editing === 'planText') {
      if (staleDraft) return;
      if (draft !== original) revising = true;
      else {
        remember(draftKey, null);
        editing = null;
      }
      return;
    }
    if (await scheduleSave(clearingJournal)) editing = null;
  }

  // Folded from the trip's start, when Next departure already carries the
  // next ticket; open before it. A fold or unfold of your own wins.
  const docsKey = $derived(`docs-open:${trip.id}`);
  let docsChoice = $state<Record<string, boolean>>({});
  let now = $state(Date.now());
  $effect(() => watchClock((t) => (now = t)));
  const needs = $derived(tripNeeds(trip, cities, $expensesQ ?? [], $stopsQ ?? [], now));
  const docsOpen = $derived(
    docsChoice[docsKey] ??
      recall<boolean | null>(docsKey, null) ??
      !tripUnderway(trip, cities, now, bookedRide(needs, 'transfer-uk:out')),
  );
  function docsToggled(e: Event) {
    const o = (e.currentTarget as HTMLDetailsElement).open;
    if (o === docsOpen) return;
    docsChoice[docsKey] = o;
    remember(docsKey, o);
  }

  // The plan's or journal's own heading, never an app element that shares its id.
  let planView = $state<HTMLElement>();
  function scrollTo(id: string) {
    [...(planView?.querySelectorAll('article.prose [id]') ?? [])]
      .find((el) => el.id === id)
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  // A jump written in the plan stays in it: the address's # belongs to the app's router.
  $effect(() => {
    const view = planView;
    if (!view) return;
    const jump = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)
        return;
      const link = (e.target as Element).closest('article.prose a[href]');
      const id = link
        ? fragmentId(link.getAttribute('href')!, document.URL.split('#')[0])
        : undefined;
      if (id === undefined || id.startsWith('/')) return;
      e.preventDefault();
      if (id) scrollTo(id);
    };
    view.addEventListener('click', jump);
    return () => view.removeEventListener('click', jump);
  });
</script>

{#snippet documents()}
  <!-- An id with a capital, which no plan heading's generated id can be. -->
  <section class="card" aria-labelledby="docsTitle">
    <details class="docs-fold" open={docsOpen} ontoggle={docsToggled}>
      <summary class="card-head prep-summary">
        <h2 class="section-title" id="docsTitle">Tickets and documents</h2>
        <span class="prep-count" aria-hidden="true">{docsOpen ? 'Hide' : 'Show'}</span>
      </summary>
      <p class="hint">
        Screenshots and PDFs, saved now and matched to a booking or payment whenever you like.
        Private: never in the journal, covers or anything you export or share.
      </p>
      <TripDocuments {trip} {cities} />
    </details>
  </section>
{/snippet}

<div class="plan" bind:this={planView}>
  {#if isDraft}
    <section class="card" aria-label="What you know so far">
      <span class="section-title">So far</span>
      <p>
        {[
          places || 'No place yet',
          trip.outbound?.hub ? `from ${trip.outbound.hub}` : '',
          dateLabel || 'no dates yet',
        ]
          .filter(Boolean)
          .join(' · ')}
      </p>
      <div class="cluster cluster--wrap">
        <a class="btn btn--primary btn--sm" href={`#/trip/${trip.id}/edit`}
          >Add a place, dates or a flight</a
        >
        {#if safeLink(trip.outbound?.link)}
          <a
            class="btn btn--ghost btn--sm"
            href={safeLink(trip.outbound?.link)}
            target="_blank"
            rel="noreferrer">Open the flight link</a
          >
        {/if}
      </div>
    </section>
  {/if}

  {#if trip.status !== 'done'}
    <NextDeparture {trip} {cities} />
    <BeforeYouGo {trip} {cities} {needs} {now} />
    {@render documents()}
  {/if}

  {#if research}
    <a class="hint plan-research" href={`#/opp/${research.id}`}
      >What you know about {research.city}{#if linkedOption && research.options.length > 1}, and the
        {research.options.length - 1} other way{research.options.length === 2 ? '' : 's'} of getting there{/if}
      →</a
    >
  {/if}

  {#if editing}
    <label class="label" for="plan-text"
      >{editing === 'journalText' ? 'Journal (Markdown)' : 'Itinerary (Markdown)'}</label
    >
    <textarea
      id="plan-text"
      class="field plan-textarea"
      rows="18"
      placeholder={editing === 'journalText'
        ? 'Write the journal, or paste the one you had written…'
        : 'Paste the plan you generated…'}
      bind:value={draft}
      oninput={() => void scheduleSave()}></textarea>
    {#if editing === 'journalText'}
      <p class="hint">
        A line of its own like <code>[photo: P-3f9a1c]</code> shows that photograph there; the rest appear
        below the text. Leave the references as they are to keep the photographs in place.
      </p>
    {/if}
    {#if saveError}<p role="alert" class="hint hint--warn">{saveError}</p>{/if}
    {#if staleDraft}
      <p role="alert" class="hint hint--warn">
        The saved plan changed. Copy any text you want to keep before loading the saved plan.
      </p>
    {/if}
    <div class="save-bar">
      <button class="btn btn--primary" disabled={staleDraft} onclick={done}
        >{editing !== 'planText' || draft === original
          ? 'Done'
          : samePlanPlaces(original, draft, cities)
            ? 'Review Stops'
            : 'Review Stops for whole trip'}</button
      >
      {#if staleDraft}
        <button
          class="btn btn--ghost"
          onclick={() => {
            original = trip.planText;
            draft = original;
          }}
        >
          Discard draft and load saved plan
        </button>
      {:else if draft !== original}
        <button class="btn btn--ghost" onclick={undoEdits}>Undo changes</button>
      {/if}
      <span class="hint"
        >{editing === 'journalText'
          ? 'Saved automatically as you type.'
          : 'Plan changes save after review. Your draft is kept if you leave this tab.'}</span
      >
    </div>
  {:else}
    {#if hasJournal || rendered}
      <div class="plan-toolbar">
        {#if hasJournal}
          <div class="segmented" role="tablist" aria-label="Plan or journal">
            <button
              class="segment"
              class:segment--on={view === 'journal'}
              role="tab"
              aria-selected={view === 'journal'}
              onclick={() => (view = 'journal')}>Journal</button
            >
            <button
              class="segment"
              class:segment--on={view === 'plan'}
              role="tab"
              aria-selected={view === 'plan'}
              onclick={() => (view = 'plan')}>Plan</button
            >
          </div>
        {/if}
        {#if showing === 'plan'}
          <a class="btn btn--ghost" href={`#/trip/${trip.id}/prompt`}>Research prompt</a>
          <button class="btn btn--ghost" onclick={() => startEdit('planText')}>Edit plan</button>
          <button
            class="btn btn--primary"
            onclick={() => {
              original = trip.planText;
              draft = '';
              revising = true;
            }}>Paste revised plan</button
          >
        {:else}
          <button class="btn btn--ghost" onclick={() => startEdit('journalText')}
            >Edit journal</button
          >
        {/if}
      </div>
    {/if}

    {#if showing === 'journal'}
      <JournalView {trip} />
    {:else if rendered}
      {#if multiCityPlan}
        <div class="chips city-filter">
          <button
            class="chip"
            class:chip--on={cityFilter === null}
            onclick={() => (cityFilter = null)}>All cities</button
          >
          {#each citySegments as seg (seg.city)}
            <button
              class="chip"
              class:chip--on={cityFilter === seg.city}
              onclick={() => (cityFilter = seg.city)}>{seg.city}</button
            >
          {/each}
        </div>
      {/if}
      {#if rendered.toc.length > 1}
        <nav class="toc card" aria-label="Contents">
          <span class="section-title">Contents</span>
          {#each rendered.toc as item (item.slug)}
            <button
              class="toc-item"
              style={`--toc-depth:${item.depth}`}
              onclick={() => scrollTo(item.slug)}>{item.text}</button
            >
          {/each}
        </nav>
      {/if}
      <article class="prose">
        <!-- eslint-disable-next-line svelte/no-at-html-tags -- sanitised in renderPlan() -->
        {@html rendered.html}
      </article>
    {:else}
      <div class="card empty-state">
        <p class="empty-title">No plan yet</p>
        <p class="hint">
          Build a research prompt from this trip's details, run it in your AI assistant, then paste
          the result here. It renders cleanly offline, and the Stops tab can extract the route
          automatically.
        </p>
        <div class="cluster">
          <a class="btn btn--primary" href={`#/trip/${trip.id}/prompt`}>Build research prompt</a>
          <button
            class="btn btn--ghost"
            onclick={() => {
              original = trip.planText;
              draft = '';
              revising = true;
            }}>Paste plan</button
          >
        </div>
      </div>
    {/if}
  {/if}
  {#if trip.status === 'done'}
    <!-- The original is what a refund or an insurer asks for afterwards. -->
    {@render documents()}
  {/if}
</div>

{#if revising && $stopsQ && $citiesQ}
  <PlanRevision
    {trip}
    {cities}
    stops={$stopsQ}
    initialText={draft}
    previousText={original}
    mode={editing === 'planText' ? 'edit' : 'answer'}
    onSaved={() => {
      // Only Edit plan's own revision settles its draft: a paste leaves it to
      // reopen against the plan it was written on.
      if (editing === 'planText') remember(draftKey, null);
      editing = null;
    }}
    onClose={() => (revising = false)}
  />
{/if}
