<script lang="ts">
  import { liveQuery } from 'dexie';
  import { db, type Photo, type Trip } from '../lib/db';
  import { downloadPhoto } from '../lib/photos';
  import { blobFormat, type PhotoFormat } from '../lib/photo-format';
  import { renderPlan } from '../lib/markdown';
  import { splitJournal, assignPhotos } from '../lib/journal';
  import { realExpenses, tripTotalGBP } from '../lib/expenses';
  import { formatGBP } from '../lib/money';
  import { formatDateRange } from '../lib/format';
  import { focusOpener } from '../lib/ui-memory';
  import { tripDisplayName, tripShape } from '../lib/trip-shape';
  import AttachmentViewer from './AttachmentViewer.svelte';
  import StopsMap from './StopsMap.svelte';

  /**
   * The trip journal, rendered as a piece: a stats header, the journal prose
   * with `[photo: …]` placeholders swapped for the real photographs, and a
   * gallery of everything not woven into the text.
   */
  let { trip }: { trip: Trip } = $props();

  const stopsQ = liveQuery(() => db.stops.where('tripId').equals(trip.id).sortBy('order'));
  const citiesQ = liveQuery(() => db.cities.where('tripId').equals(trip.id).sortBy('order'));
  const photosQ = liveQuery(() => db.photos.where('tripId').equals(trip.id).toArray());
  const momentsQ = liveQuery(() => db.moments.where('tripId').equals(trip.id).toArray());
  const expensesQ = liveQuery(() => db.expenses.where('tripId').equals(trip.id).toArray());
  const stops = $derived($stopsQ ?? []);
  const cities = $derived($citiesQ ?? []);
  const photos = $derived(($photosQ ?? []).filter((p) => p.kind === 'stop'));
  const expenses = $derived($expensesQ ?? []);

  const visitedCount = $derived(stops.filter((s) => s.visited).length);
  const total = $derived(tripTotalGBP(realExpenses(expenses)));

  const segments = $derived(splitJournal(trip.journalText ?? ''));

  const stopNameById = $derived(
    Object.fromEntries(stops.map((s) => [s.id, s.name])) as Record<string, string>,
  );
  const momentTitleById = $derived(
    Object.fromEntries(($momentsQ ?? []).map((m) => [m.id, m.title])) as Record<string, string>,
  );

  // Placeholders resolve by stable reference (P-xxxxxx); older journals by stop name.
  const assignment = $derived(assignPhotos(segments, photos, captionFor));

  // Object URLs for every photo shown; revoked when the set changes.
  let urls = $state<Record<string, string>>({});
  $effect(() => {
    const map: Record<string, string> = {};
    for (const p of photos) map[p.id] = URL.createObjectURL(p.blob);
    urls = map;
    return () => {
      for (const u of Object.values(map)) URL.revokeObjectURL(u);
    };
  });

  // Photos this browser can't decode, with their format read ahead of the Save tap.
  let undecodable = $state<Record<string, PhotoFormat>>({});
  function failed(p: Photo) {
    void blobFormat(p.blob).then((f) => {
      undecodable[p.id] = f;
    });
  }

  // The photograph being looked at closely. Closing returns the focus to the
  // one it was opened from, so the journal is where it was.
  let opened = $state<Photo | null>(null);

  function captionFor(p: Photo): string {
    if (p.momentId && momentTitleById[p.momentId]) return momentTitleById[p.momentId];
    return p.stopId ? (stopNameById[p.stopId] ?? '') : '';
  }

  // Anything with a place on it: a moment of its own can be the only pin.
  const mapped = $derived(
    [...stops, ...($momentsQ ?? [])].filter((r) => r.lat != null && r.lng != null),
  );
</script>

{#snippet photo(p: Photo)}
  {#if undecodable[p.id]}
    {@const format = undecodable[p.id]}
    <p class="hint">Preview unavailable in this browser. The original is kept unchanged.</p>
    <button class="btn btn--ghost btn--sm" onclick={() => downloadPhoto(p, format)}
      >Save the original</button
    >
  {:else}
    <button
      class="journal-open"
      aria-label={`Enlarge photo${captionFor(p) ? ` of ${captionFor(p)}` : ''}`}
      onclick={(e) => {
        focusOpener(e);
        opened = p;
      }}
    >
      <img src={urls[p.id]} alt={captionFor(p)} loading="lazy" onerror={() => failed(p)} />
    </button>
  {/if}
{/snippet}

<div class="journal">
  <div class="card journal-meta">
    <span class="journal-trip-name">{tripDisplayName(trip, cities)}</span>
    <div class="journal-stats">
      <span>{formatDateRange(trip.startDate, trip.endDate)}</span>
      <span>{tripShape(trip, cities).label}</span>
      {#if stops.length}<span
          >{visitedCount} places visited · {stops.filter((s) => !s.offPlan).length} in the current plan</span
        >{/if}
      {#if total > 0}<span>{formatGBP(total)} spent</span>{/if}
      {#if photos.length}<span>{photos.length} photograph{photos.length > 1 ? 's' : ''}</span>{/if}
    </div>
  </div>

  {#if mapped.length}
    <div class="journal-map">
      <span class="section-title">The route</span>
      <StopsMap
        {stops}
        moments={$momentsQ ?? []}
        {cities}
        readonly
        memoryKey={`journal:${trip.id}:map-city`}
      />
    </div>
  {/if}

  {#each segments as seg, i (i)}
    {#if seg.kind === 'md'}
      <article class="prose">
        <!-- eslint-disable-next-line svelte/no-at-html-tags -- sanitised in renderPlan() -->
        {@html renderPlan(seg.text).html}
      </article>
    {:else if assignment.photoForSegment[i]}
      {@const p = assignment.photoForSegment[i]!}
      <figure class="journal-photo">
        {@render photo(p)}
        <figcaption>{captionFor(p)}</figcaption>
      </figure>
    {/if}
  {/each}

  {#if assignment.leftovers.length}
    <div class="journal-gallery">
      <span class="section-title">More photographs</span>
      <div class="journal-gallery-grid">
        {#each assignment.leftovers as p (p.id)}
          <figure class="journal-photo journal-photo--small">
            {@render photo(p)}
            <figcaption>{captionFor(p)}</figcaption>
          </figure>
        {/each}
      </div>
    </div>
  {/if}
</div>

{#if opened}
  <AttachmentViewer
    photo={opened}
    label={captionFor(opened) || 'Photograph'}
    onClose={() => (opened = null)}
  />
{/if}

<style>
  .journal-open {
    display: block;
    width: 100%;
    padding: 0;
    border: 0;
    background: transparent;
    cursor: zoom-in;
  }
</style>
