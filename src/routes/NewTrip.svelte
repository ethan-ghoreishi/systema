<script lang="ts">
  import TopBar from '../components/TopBar.svelte';
  import { recall, remember, scrollMemory } from '../lib/ui-memory';
  import { flightLinkFacts, safeLink } from '../lib/options';
  import { tripPresets } from '../lib/presets';
  import { createTrip, startTrip } from '../lib/trips';
  import { wallLabel } from '../lib/tz';
  import { navigate, router } from '../lib/router.svelte';

  /**
   * A trip starts from whatever is known: usually just a place, sometimes a
   * flight someone sent. Nothing else is asked for or made up; the rest is
   * added to the same trip whenever it is known.
   */
  const KEY = 'new-trip:draft';
  const kept = recall(KEY, { where: '', link: '' });
  let where = $state(kept.where);
  let link = $state(kept.link);
  // Typed here and left without saving: still here on the way back.
  $effect(() => remember(KEY, { where, link }));

  let confirmed = $state(false);
  const badLink = $derived(!!link.trim() && !safeLink(link));
  const facts = $derived(flightLinkFacts(link));
  const ready = $derived(!badLink && (!!where.trim() || !!safeLink(link)));

  let creating = $state(false);
  let error = $state('');

  async function create(task: () => Promise<string>, to: 'plan' | 'edit') {
    if (creating) return;
    creating = true;
    error = '';
    try {
      const id = await task();
      remember(KEY, { where: '', link: '' });
      // Replaces this chooser in history, so Back from the new trip never
      // lands on it again.
      navigate(`/trip/${id}/${to}`, { replace: true });
    } catch (err) {
      error = `Not saved: ${err instanceof Error ? err.message : String(err)}. What you typed is still here.`;
      creating = false;
    }
  }

  const start = () => ({
    city: where,
    link,
    ...(facts && confirmed ? { facts } : {}),
  });
  function save() {
    if (ready) void create(() => startTrip('custom', start()), 'plan');
  }
  function choose(key: string) {
    void create(() => (ready ? startTrip(key, start()) : createTrip(key)), 'edit');
  }
</script>

<div class="screen-frame">
  <TopBar title="New trip" onBack={() => router.back('/')} />

  <div class="screen-body" use:scrollMemory={router.path}>
    <form
      class="card"
      onsubmit={(e) => {
        e.preventDefault();
        save();
      }}
    >
      {#if error}<p class="hint hint--warn" role="alert">{error}</p>{/if}
      <div>
        <label class="label" for="new-where">Where to?</label>
        <input
          id="new-where"
          class="field"
          type="text"
          autocomplete="off"
          placeholder="e.g. Verona"
          bind:value={where}
        />
      </div>
      <div>
        <label class="label" for="new-link">Or a flight you found (a link, optional)</label>
        <input
          id="new-link"
          class="field"
          type="url"
          inputmode="url"
          autocapitalize="off"
          autocomplete="off"
          placeholder="https://"
          bind:value={link}
          oninput={() => (confirmed = false)}
        />
        {#if badLink}
          <p class="hint hint--warn" role="alert">
            That isn't an ordinary web address (https://…).
          </p>
        {:else if facts}
          <label class="switch">
            <input type="checkbox" bind:checked={confirmed} />
            <span
              >The link says {facts.from} → {facts.to}{facts.date
                ? ` on ${wallLabel(facts.date)}`
                : ''}{facts.home ? ' — the flight home' : ''}. Use that.</span
            >
          </label>
        {:else if link.trim()}
          <p class="hint">
            The link is kept with the trip. It doesn't say its airports or date in words, so add
            those when you like.
          </p>
        {/if}
      </div>
      <button class="btn btn--primary" type="submit" disabled={creating || !ready}
        >Save and add the rest later</button
      >
      <p class="hint">
        That is enough for now. Dates, times, money and bookings stay blank until you add them.
      </p>
    </form>

    <span class="section-title">Or start from a pattern</span>
    <p class="hint">
      A pattern seeds its usual expense rows and opens the editor{ready
        ? ', with what you typed above'
        : ''}. The trip's shape, dates and name still come from its cities and times.
    </p>

    {#each tripPresets as preset (preset.key)}
      <button class="card preset-card" onclick={() => choose(preset.key)} disabled={creating}>
        <span class="preset-label">{preset.label}</span>
        <span class="preset-blurb">{preset.blurb}</span>
      </button>
    {/each}
  </div>
</div>
