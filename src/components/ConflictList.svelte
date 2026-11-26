<script lang="ts">
  import { liveQuery } from 'dexie';
  import {
    conflictsQuery,
    fieldLabel,
    keepCurrent,
    showValue,
    useOtherVersion,
    type Conflict,
  } from '../lib/conflicts';
  import { same } from '../lib/sync';

  /** Edits made to the same thing on two devices: choose which one stays. */
  const conflictsQ = liveQuery(conflictsQuery);
  const conflicts = $derived($conflictsQ ?? []);
  let busy = $state(false);
  // A refusal belongs beside the conflict it is about.
  let errors = $state<Record<string, string>>({});

  async function act(fn: (c: Conflict) => Promise<void>, c: Conflict) {
    busy = true;
    delete errors[c.key];
    try {
      await fn($state.snapshot(c) as Conflict);
    } catch (err) {
      errors[c.key] = err instanceof Error ? err.message : String(err);
    } finally {
      busy = false;
    }
  }
</script>

{#if conflicts.length}
  <div class="card" id="conflicts">
    <h2 class="section-title">Edits made on two devices</h2>
    <p class="hint">
      The same thing was changed on two devices before they synced, and the two changes couldn't be
      combined. What the device that saved last had is in place; the other version is kept here
      until you choose, so neither is lost. Changes to different things, and to different parts of
      the same thing, were combined without asking.
    </p>
    {#each conflicts as c (c.key)}
      <div class="conflict">
        <span class="conflict-label">{c.label}</span>
        <!-- Parts of a group that were the same on both are on record, not shown. -->
        {#each Object.entries(c.fields).filter(([, v]) => !same(v.kept, v.other)) as [field, v] (field)}
          <span class="hint">
            {fieldLabel(field)}: {c.keptDevice}’s version is in place ({new Date(
              c.at,
            ).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })})
          </span>
          <details class="pack-details">
            <summary>{c.otherDevice}’s version</summary>
            <pre class="pack-preview">{showValue(v.other)}</pre>
          </details>
          <details class="pack-details">
            <summary>Version in place</summary>
            <pre class="pack-preview">{showValue(v.kept)}</pre>
          </details>
        {/each}
        {#if errors[c.key]}<p class="hint hint--warn" role="alert">{errors[c.key]}</p>{/if}
        <div class="cluster cluster--wrap">
          <button
            class="btn btn--ghost btn--sm"
            disabled={busy}
            onclick={() => act(useOtherVersion, c)}>Use {c.otherDevice}’s version</button
          >
          <button class="btn btn--ghost btn--sm" disabled={busy} onclick={() => act(keepCurrent, c)}
            >Keep the one in place</button
          >
        </div>
      </div>
    {/each}
  </div>
{/if}
