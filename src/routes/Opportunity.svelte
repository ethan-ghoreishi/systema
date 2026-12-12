<script lang="ts">
  import { liveQuery } from 'dexie';
  import { db, type TripOption } from '../lib/db';
  import TopBar from '../components/TopBar.svelte';
  import Icon from '../components/Icon.svelte';
  import PastePlanDialog from '../components/PastePlanDialog.svelte';
  import OptionEditor from '../components/OptionEditor.svelte';
  import { router, navigate } from '../lib/router.svelte';
  import { scrollMemory, recall, remember } from '../lib/ui-memory';
  import { copyText } from '../lib/copy.svelte';
  import { buildOpportunityPrompt } from '../lib/prompt';
  import {
    SORT_LABEL,
    STALE_FARE_DAYS,
    describeDifference,
    fareWords,
    firstDay,
    optionDates,
    optionLeg,
    optionRoute,
    pounds,
    safeLink,
    viewOpportunity,
    type OptionSort,
    type PricedOption,
  } from '../lib/options';
  import {
    chosenOption,
    finderCity,
    chooseOption,
    deleteOpportunity,
    linkedDestination,
    measuredFacts,
    putOption,
    removeOption,
    updateOpportunity,
  } from '../lib/opportunities';
  import { tripDisplayName } from '../lib/trip-shape';
  import { wallParts } from '../lib/tz';

  /**
   * One destination, and the realistic ways to reach it side by side.
   *
   * The finder has already ranked the world on cost per usable hour. What it
   * cannot know is what Stansted, a hotel night or a transfer in this city have
   * actually cost *you* — so each figure is the finder's, re-priced against the
   * ledger, with every substitution and every assumption left standing shown in
   * plain words rather than folded into a score. An option typed from a Google
   * Flights search is added up from its own parts instead, and says so.
   *
   * Nothing here is thrown away by choosing. The options that lost, the dates
   * that have gone and what you learned about the place all stay: the next
   * search starts from them, and the trip links back here.
   */
  let { id }: { id: string } = $props();

  const oppsQ = liveQuery(() => db.opportunities.toArray());
  const tripsQ = liveQuery(() => db.trips.toArray());
  const citiesQ = liveQuery(() => db.cities.toArray());
  // Live, because a figure quoted from the ledger has to move with the ledger.
  const factsQ = liveQuery(() => measuredFacts());
  const opp = $derived($oppsQ && ($oppsQ.find((entry) => entry.id === id) ?? null));
  const trips = $derived($tripsQ ?? []);
  const facts = $derived($factsQ ?? null);

  // The fare first: it is what was quoted. Everything else here is worked out.
  let sort = $state<OptionSort>(recall('opp:sort', 'fare') as OptionSort);
  $effect(() => remember('opp:sort', sort));

  const view = $derived(
    opp && facts
      ? viewOpportunity(opp, facts, sort)
      : { rows: [], best: null, leaders: [], reversal: '', past: [], pastCount: 0 },
  );

  // Rows priced for different party sizes cannot be compared on cost, so each
  // one says whose cost it is — and only then, or it is noise on every row.
  const mixedParties = $derived(new Set(view.rows.map((r) => r.party)).size > 1);

  // Chosen is per option, not per destination: a place you have been is a
  // place worth going back to, and the trip that was taken says nothing about
  // whether this week's fares are worth a look.
  const tripFor = (optionId: string) =>
    trips.find((t) => opp && chosenOption(t, opp)?.id === optionId);
  const openTrip = $derived(
    trips.find((t) => opp && linkedDestination(t, opp) && t.status !== 'done'),
  );
  // No trip or leg records a country, and an older device can add one to a
  // destination after its trip was chosen, so a destination with a country
  // never claims a visit. One without claims a completed trip to its city
  // chosen from it or from no destination.
  const visited = $derived(
    !!opp &&
      !opp.country?.trim() &&
      trips.some((trip) => {
        if (trip.status !== 'done') return false;
        const city = finderCity(opp.city).toLowerCase();
        if (
          !($citiesQ ?? []).some(
            (leg) => leg.tripId === trip.id && finderCity(leg.name).toLowerCase() === city,
          )
        )
          return false;
        return !trip.opportunityId || trip.opportunityId === opp.id;
      }),
  );

  let status = $state('');
  let editingResearch = $state(false);
  let draft = $state('');
  let pasting = $state(false);
  let busy = $state(false);
  let editing = $state<{ option?: TripOption } | null>(null);

  function startResearch() {
    draft = opp?.research ?? '';
    editingResearch = true;
  }

  async function saveResearch(text: string) {
    await updateOpportunity(id, { research: text });
  }

  function copyResearchPrompt() {
    if (!opp) return;
    const airports = [
      ...new Set(view.rows.flatMap((r) => [r.option.outRoute.at(-1), r.option.backRoute[0]])),
    ].filter((a): a is string => !!a);
    const months = [
      ...new Set(
        view.rows.map((r) => {
          // Whichever way is dated says the month.
          const day = firstDay(r.option);
          const p = wallParts(day);
          return p ? `${p.month} ${p.y}` : day;
        }),
      ),
    ].filter(Boolean);
    const copied = copyText(
      buildOpportunityPrompt(finderCity(opp.city), opp.country, airports, months, visited),
      `${opp.city} research prompt`,
    );
    void copied.then((ok) => {
      if (ok)
        status = `Prompt copied — run it in your AI assistant, then paste the answer back into what you know about ${opp.city}.`;
    });
  }

  async function choose(row: PricedOption) {
    if (!opp || busy) return;
    busy = true;
    try {
      const { toFill } = await chooseOption(opp, row.option);
      // Staying put: the trip appears above as soon as it is written, and what
      // the finder's row could not say is worth reading before moving on.
      status = toFill.length
        ? `Trip created, with the times and airports the row gave. Still to add: ${toFill.join(', ')}.`
        : 'Trip created, with the times and airports the row gave.';
    } catch (err) {
      status = `Could not make the trip: ${err instanceof Error ? err.message : String(err)}`;
    } finally {
      busy = false;
    }
  }

  async function dropOption(row: PricedOption) {
    const taken = tripFor(row.option.id);
    if (
      !confirm(
        taken
          ? `Remove ${optionDates(row.option)} from the comparison? The trip made from it stays, but this record of why it was chosen goes.`
          : `Remove ${optionDates(row.option)} from the comparison?`,
      )
    )
      return;
    await removeOption(id, row.option.id);
    status = 'Option removed.';
  }

  async function removeIdea() {
    if (!opp) return;
    if (
      !confirm(
        `Delete ${opp.city}, its ${opp.options.length} option${opp.options.length === 1 ? '' : 's'} and what you know about it? Any trip already chosen from it stays.`,
      )
    )
      return;
    await deleteOpportunity(id);
    navigate('/', { replace: true });
  }

  /** An estimate is not a price, and is never written like one. */
  const about = (n: number | null) => (n == null ? '—' : `about ${pounds(Math.round(n))}`);
  const fareBasis = (row: PricedOption) =>
    row.option.finderFarePP != null
      ? 'as the search quoted it'
      : row.basis === 'finder'
        ? 'both legs as the search quoted them'
        : 'both legs as you entered them';
  const ago = (days: number | null) =>
    // A fortnight-old fare has a line of its own, further down.
    days == null || days >= STALE_FARE_DAYS
      ? ''
      : days === 0
        ? ', checked today'
        : `, checked ${days} day${days === 1 ? '' : 's'} ago`;
</script>

{#snippet optionCard(row: PricedOption, live: boolean)}
  {@const o = row.option}
  {@const taken = tripFor(o.id)}
  <article class="card opt" class:opt--blocked={row.blockers.length || !live}>
    <header class="card-head">
      <span class="opt-dates">{optionDates(o)}</span>
      <span class="opt-total"
        >{row.farePP == null ? '—' : pounds(row.farePP)} <small>each, fare</small></span
      >
    </header>
    {#if row.farePP != null}
      <p class="hint">Fare: {fareBasis(row)}{ago(row.fareAgeDays)}.</p>
    {:else if row.partFarePP != null}
      <p class="hint hint--warn">
        Fare incomplete: {pounds(row.partFarePP)} each for one way, the other not known.
      </p>
    {:else}
      <p class="hint hint--warn">No fare yet.</p>
    {/if}
    <p class="opt-est">
      {#if row.totalPP != null}Estimate {about(row.totalPP)} each, {row.basis === 'finder'
          ? "from the search's own total"
          : 'added up from its parts'}{:else}Estimate not worked out{/if}{#if mixedParties}
        · for {row.party} {row.party === 1 ? 'person' : 'people'}{/if}
    </p>
    {#if row.unknown.length}
      <p class="hint hint--warn">{row.unknown.join(' ')}</p>
      <p class="hint">Choose where you will sleep in Edit before choosing this trip.</p>
    {/if}

    {#if row.blockers.length}
      <p class="opt-route">{optionRoute(o)}</p>
      <p class="hint hint--warn">{row.blockers.join(' ')}</p>
    {:else}
      <ul class="opt-facts">
        <li class="status-row">
          <span class="status-key">Out</span>
          <span class="status-val">{optionLeg(o, 'out') || '—'}</span>
        </li>
        <li class="status-row">
          <span class="status-key">Back</span>
          <span class="status-val">{optionLeg(o, 'back') || '—'}</span>
        </li>
      </ul>
      <!-- The shape of the day, on one line: what the trip is actually like. -->
      <p class="opt-route">
        {[
          row.usableH != null ? `${row.usableH} h between 08:00 and 20:00` : '',
          row.leaveHome
            ? `leave ${row.leaveHome.time}${row.leaveHome.dayBefore ? ' the night before' : ''}`
            : '',
          row.homeBy ? `back ~${row.homeBy.time}${row.homeBy.dayAfter ? ' next day' : ''}` : '',
          o.overnight ?? '',
        ]
          .filter(Boolean)
          .join(' · ')}
      </p>
      {#if o.note}<p class="opt-route">{o.note}</p>{/if}

      {#if taken}
        <a class="opt-diff" href={`#/trip/${taken.id}/plan`}
          >Chosen — {tripDisplayName(
            taken,
            ($citiesQ ?? []).filter((c) => c.tripId === taken.id),
          )}</a
        >
      {:else if live && view.best && o.id !== view.best.option.id}
        {#if view.leaders.includes(o.id)}
          <p class="opt-diff opt-diff--best">Joint: {SORT_LABEL[sort].toLowerCase()} here.</p>
        {:else if sort === 'fare' || !row.unknown.length}
          <!-- The warning above already says this one has no estimate to compare. -->
          <p class="opt-diff">{describeDifference(row, view.best, sort)}</p>
        {/if}
      {:else if live && view.best}
        <p class="opt-diff opt-diff--best">
          {view.leaders.length > 1
            ? `Joint: ${SORT_LABEL[sort].toLowerCase()} here`
            : `${SORT_LABEL[sort]} here`}{sort === 'fare' || sort === 'daylight'
            ? '.'
            : ', using these estimates.'}
        </p>
      {/if}
      {#if row.totalPP != null && (row.assumed.length || row.adjustments.some( (a) => a.basis.includes('allowance'), ))}
        <p class="hint">The estimate includes allowances. Check its breakdown before choosing.</p>
      {/if}

      {#if live && row.fareAgeDays != null && row.fareAgeDays >= STALE_FARE_DAYS}
        <p class="hint hint--warn">
          Fare last checked {row.fareAgeDays} days ago — worth looking again.
        </p>
      {/if}

      <details class="opt-work">
        <summary class="section-title"
          >{row.totalPP == null
            ? 'Cost details'
            : `Where ${about(row.totalPP)} comes from`}</summary
        >
        {#if fareWords(o)}
          <p class="hint">Fares, quoted: {fareWords(o)}.</p>
        {/if}
        {#if row.basis === 'parts'}
          <p class="hint">
            Added up from what you typed — {row.farePP == null
              ? 'no complete fare yet'
              : `${pounds(row.farePP)} of fares`} plus the transfers, nights and allowances below.
          </p>
        {:else if row.finderPP != null}
          <p class="hint">
            The search worked it out at {pounds(row.finderPP)} each; your own costs move it from there.
          </p>
        {/if}
        {#if row.adjustments.length}
          <ul class="opt-adjust">
            {#each row.adjustments as a (a.label)}
              <li class="status-row">
                <span class="status-key"
                  >{a.deltaPP >= 0 ? '+' : '−'}{pounds(
                    Math.abs(Math.round(a.deltaPP * 100) / 100),
                  )}</span
                >
                <span class="status-val"
                  ><small class="opt-tag"
                    >{a.source === 'history' ? 'your history' : 'allowance'}</small
                  >
                  {a.label} — {a.basis}</span
                >
              </li>
            {/each}
          </ul>
        {:else}
          <p class="hint">
            Nothing in your ledger speaks to this one yet, so it stands as it came.
          </p>
        {/if}
        {#if row.assumed.length}
          <p class="hint">Still assumed: {row.assumed.join('; ')}.</p>
        {/if}
        {#if row.groundH}
          <p class="hint">{row.groundH} h on the ground in all.</p>
        {/if}
      </details>
    {/if}

    <div class="cluster cluster--wrap opt-actions">
      {#if live && !openTrip && !row.blockers.length}
        <button
          class="btn btn--primary btn--sm grow"
          onclick={() => choose(row)}
          disabled={busy || row.unknown.length > 0}>Choose this</button
        >
      {/if}
      <button class="btn btn--ghost btn--sm" onclick={() => (editing = { option: o })}>Edit</button>
      {#if safeLink(o.outLink)}<a
          class="btn btn--ghost btn--sm"
          href={safeLink(o.outLink)}
          target="_blank"
          rel="noreferrer">Re-check out</a
        >{/if}
      {#if safeLink(o.backLink)}<a
          class="btn btn--ghost btn--sm"
          href={safeLink(o.backLink)}
          target="_blank"
          rel="noreferrer">…and back</a
        >{/if}
      <button class="btn btn--ghost btn--sm" onclick={() => void dropOption(row)}>Remove</button>
    </div>
  </article>
{/snippet}

{#if opp === undefined}
  <div class="screen-frame">
    <TopBar title="…" onBack={() => router.back('/')} />
    <div class="screen-body"><p class="hint">Loading…</p></div>
  </div>
{:else if opp === null}
  <div class="screen-frame">
    <TopBar title="Considering" onBack={() => router.back('/')} />
    <div class="screen-body">
      <div class="card empty-state">
        <p class="empty-title">Not found</p>
        <a class="btn btn--ghost" href="#/" data-replace>Back to trips</a>
      </div>
    </div>
  </div>
{:else}
  <div class="screen-frame">
    <TopBar title={opp.city} onBack={() => router.back('/')}>
      {#snippet actions()}
        <button class="icon-btn" aria-label="Delete this idea" onclick={removeIdea}
          ><Icon name="trash" /></button
        >
      {/snippet}
    </TopBar>

    <div class="screen-body" use:scrollMemory={router.path}>
      {#if status}<p class="hint hint--ok" role="status">{status}</p>{/if}

      {#if openTrip}
        <a class="card opp-chosen" href={`#/trip/${openTrip.id}/plan`}>
          <span class="opp-chosen-label">Chosen</span>
          <span class="opp-chosen-name"
            >{tripDisplayName(
              openTrip,
              ($citiesQ ?? []).filter((c) => c.tripId === openTrip.id),
            )}</span
          >
          <span class="hint">The trip is where the planning happens now.</span>
        </a>
      {/if}

      {#if view.rows.length}
        {#if mixedParties}
          <p class="hint hint--warn">
            These estimates use different party sizes. Check each option's assumptions.
          </p>
        {/if}
        <div class="chips chips--sort">
          {#each Object.entries(SORT_LABEL) as [key, label] (key)}
            <button
              class="chip"
              class:chip--on={sort === key}
              onclick={() => (sort = key as OptionSort)}>{label}</button
            >
          {/each}
        </div>

        {#if view.reversal}
          <details class="opt-work">
            <summary class="section-title">Why the lowest fare isn't the lowest estimate</summary>
            <p class="opt-reversal">{view.reversal}</p>
          </details>
        {/if}

        <p class="hint">
          Fares are what was quoted, per person. An estimate adds what your own trips have cost, and
          allowances where they can't say; nothing in it is something you must buy. Clock times are
          local to each airport. Leaving home assumes 45 min to the airport and 90 min before the
          flight.
        </p>

        {#each view.rows as row (row.option.id)}
          {@render optionCard(row, true)}
        {/each}
      {:else}
        <div class="card empty-state">
          <p class="empty-title">Nothing still ahead</p>
          <p class="hint">
            {opp.options.length
              ? 'Every option here has been overtaken — they are kept below. What you know about the city is further down, and still true.'
              : 'Add a way of getting here from a Google Flights search, or bring in a Cheap-Trip Finder search from Home.'}
          </p>
        </div>
      {/if}

      <div class="cluster">
        <button class="btn btn--ghost" onclick={() => (editing = {})}>Add an option</button>
      </div>

      {#if view.past.length}
        <details class="opt-work">
          <summary class="section-title"
            >{view.past.length} option{view.past.length === 1 ? '' : 's'} whose dates have gone</summary
          >
          <p class="hint">
            Kept on purpose: what a trip here came to last time is the best guide to what it will
            come to next time.
          </p>
          {#each view.past as row (row.option.id)}
            {@render optionCard(row, false)}
          {/each}
        </details>
      {/if}

      <section class="card">
        <div class="card-head">
          <span class="section-title">What you know about {opp.city}</span>
        </div>
        {#if editingResearch}
          <textarea class="field plan-textarea" rows="10" bind:value={draft}></textarea>
          <div class="cluster">
            <button
              class="btn btn--primary"
              onclick={async () => {
                await saveResearch(draft);
                editingResearch = false;
              }}>Done</button
            >
            <button class="btn btn--ghost" onclick={() => (editingResearch = false)}>Cancel</button>
          </div>
        {:else}
          {#if opp.research?.trim()}
            <p class="opp-research">{opp.research}</p>
          {:else}
            <p class="hint">
              The transfer from the airport, anything closed on those dates, what has to be booked —
              the things that outlive any particular fare. Ask an AI assistant for them, or write
              your own.
            </p>
          {/if}
          <div class="cluster cluster--wrap">
            <button
              class="btn btn--ghost btn--sm"
              disabled={!$tripsQ || !$citiesQ}
              onclick={copyResearchPrompt}>Copy a prompt</button
            >
            <button class="btn btn--ghost btn--sm" onclick={() => (pasting = true)}
              >Paste an answer</button
            >
            <button class="btn btn--ghost btn--sm" onclick={startResearch}>Write it</button>
          </div>
        {/if}
      </section>
    </div>
  </div>

  {#if pasting}
    <PastePlanDialog
      title={`What you know about ${opp.city}`}
      hint="Paste the answer. It replaces what is here, so keep anything you want from it."
      onSave={saveResearch}
      onClose={() => (pasting = false)}
    />
  {/if}

  {#if editing}
    <OptionEditor
      option={editing.option}
      onSave={async (o) => {
        await putOption(id, o, editing?.option);
        status = editing?.option ? 'Option updated.' : 'Option added.';
      }}
      onClose={() => (editing = null)}
    />
  {/if}
{/if}
