<script lang="ts">
  import { liveQuery } from 'dexie';
  import { db, type City, type Photo, type Trip } from '../lib/db';
  import { documentsFor, tripDocLinks, tripDocuments } from '../lib/attachments';
  import {
    STATE_WORD,
    needDocRef,
    outstanding,
    setCheckedIn,
    tripIsOver,
    tripNeeds,
    type Need,
  } from '../lib/needs';
  import { focusOpener } from '../lib/ui-memory';
  import AttachmentViewer from './AttachmentViewer.svelte';
  import BookNeed from './BookNeed.svelte';
  import Icon from './Icon.svelte';
  import PersonalPrep from './PersonalPrep.svelte';
  import { prepItems, watchClock } from '../lib/prep';

  /**
   * What is still unresolved before this trip — worked out, not ticked.
   *
   * Every line is derived from the trip itself: a booking reference on the
   * flight, a transport mode on the departure, a hotel on the leg, a plan for
   * the city, a payment in the ledger. So the list shrinks as the trip comes
   * together and empties itself at the end, instead of being the twenty-five
   * identical items that get copied from the last trip.
   *
   * Under them, in the same card, the traveller's own list (PersonalPrep): the
   * card shows while either half has something to say.
   */
  let { trip, cities }: { trip: Trip; cities: City[] } = $props();

  const expensesQ = liveQuery(() => db.expenses.where('tripId').equals(trip.id).toArray());
  const stopsQ = liveQuery(() => db.stops.where('tripId').equals(trip.id).toArray());

  // Once a minute: only check-in appears on a clock, and it appears calmly.
  let now = $state(Date.now());
  $effect(() => watchClock((t) => (now = t)));

  const over = $derived(tripIsOver(trip, cities, now));
  const needs = $derived(tripNeeds(trip, cities, $expensesQ ?? [], $stopsQ ?? [], now));
  const todo = $derived(outstanding(needs));
  const done = $derived(needs.filter((n) => n.done));
  // On a ticket nobody has bought yet: not a second thing to sort out, but
  // still a journey, and still changeable.
  const riding = $derived(needs.filter((n) => n.kind === 'flight' && n.coveredBy && !n.done));

  // The saved original is one tap from the line it answers for — including on
  // a journey another ticket covers, where it is that ticket's.
  const docsQ = liveQuery(() => tripDocuments(trip.id));
  const linksQ = liveQuery(() => tripDocLinks(trip.id));
  const docsOf = (need: Need): Photo[] =>
    documentsFor($docsQ ?? [], $linksQ ?? [], { kind: 'need', ref: needDocRef(owner(need)) });
  let opened = $state<{ doc: Photo; label: string } | null>(null);

  let booking = $state<Need | null>(null);
  let status = $state('');
  // A journey held on the other direction's ticket is edited through the
  // purchase that covers it, so that sheet is also what the button offers to
  // do: pressing "Price it" on a ride already paid for was the wrong promise.
  const owner = (need: Need) => needs.find((n) => n.key === need.coveredBy) ?? need;
  const action = (need: Need) => {
    // Which ticket a flight is on is said on the flight, not on that ticket.
    if (need.kind === 'flight' && need.coveredBy) return 'Change';
    const o = owner(need);
    return o.state === 'paid' ? 'Edit' : o.done ? 'Price it' : 'Book it';
  };
  function openBooking(need: Need) {
    booking = need.kind === 'flight' ? need : owner(need);
  }
</script>

{#snippet originals(need: Need)}
  {#each docsOf(need) as d (d.id)}
    <button
      class="icon-btn icon-btn--sm"
      aria-label={`Open ${d.name?.trim() || 'document'} for ${need.label}`}
      onclick={(e) => {
        focusOpener(e);
        opened = { doc: d, label: need.label };
      }}><Icon name="plan" size={18} /></button
    >
  {/each}
{/snippet}

{#if trip.status !== 'done' && (!over || prepItems(trip, cities).length)}
  <section class="card before" aria-labelledby="before-title">
    <div class="card-head">
      <span class="section-title" id="before-title">Before you go</span>
      {#if !over}<span class="before-count"
          >{todo.length ? `${todo.length} to sort out` : 'Nothing outstanding'}</span
        >{/if}
    </div>

    {#if status}<p class="hint hint--ok" role="status">{status}</p>{/if}

    <!-- Once the trip is over the derived lines are gone, as they always were;
         only the personal list can keep the card. -->
    {#if !over}
      {#each todo as need (need.key)}
        <div class="need">
          <span class="need-main">
            <span class="need-label">{need.label}</span>
            <span class="need-detail">{need.detail}</span>
          </span>
          {@render originals(need)}
          {#if need.kind === 'checkin'}
            <button
              class="btn btn--ghost btn--sm"
              onclick={() => void setCheckedIn(trip, need.departureKey!, true)}>Checked in</button
            >
          {:else if need.href}
            <a class="btn btn--ghost btn--sm" href={need.href}>Research</a>
          {:else if need.book}
            <button
              class="btn btn--ghost btn--sm"
              aria-label={`${need.label}: ${action(need)}`}
              onclick={() => openBooking(need)}>{action(need)}</button
            >
          {/if}
        </div>
      {/each}

      {#each riding as need (need.key)}
        <div class="need need--done">
          <span class="need-main">
            <span class="need-label">{need.label}</span>
            <span class="need-detail">{need.detail}</span>
          </span>
          {@render originals(need)}
          <button
            class="btn btn--ghost btn--sm"
            aria-label={`${need.label}: ${action(need)}`}
            onclick={() => openBooking(need)}>{action(need)}</button
          >
        </div>
      {/each}

      {#if done.length}
        <details class="before-done">
          <summary class="section-title">{done.length} already sorted</summary>
          {#each done as need (need.key)}
            <div class="need need--done">
              <span class="need-main">
                <span class="need-label">{need.label}</span>
                <span class="need-detail"
                  >{need.evidence ?? need.detail}{#if need.state === 'planned'}<small>
                      · {STATE_WORD[need.state]}</small
                    >{/if}</span
                >
              </span>
              {@render originals(need)}
              {#if need.kind === 'checkin'}
                <button
                  class="btn btn--ghost btn--sm"
                  onclick={() => void setCheckedIn(trip, need.departureKey!, false)}>Undo</button
                >
              {:else if need.book}
                <!-- Sorted is not paid. The coach you bought last week belongs in
                   the ledger, and hunting for it in Expenses is the friction
                   this card exists to remove. -->
                <button
                  class="btn btn--ghost btn--sm"
                  aria-label={`${need.label}: ${action(need)}`}
                  onclick={() => openBooking(need)}>{action(need)}</button
                >
              {/if}
            </div>
          {/each}
        </details>
      {/if}

      {#if !todo.length && needs.length}
        <p class="hint">
          Everything this trip needs is in place. Nothing here is a reminder to tick — each line
          watches the trip's own details.
        </p>
      {/if}
    {/if}

    <PersonalPrep {trip} {cities} />
  </section>
{/if}

{#if booking}
  <BookNeed {trip} need={booking} onClose={() => (booking = null)} onDone={(m) => (status = m)} />
{/if}

{#if opened}
  <AttachmentViewer photo={opened.doc} label={opened.label} onClose={() => (opened = null)} />
{/if}
