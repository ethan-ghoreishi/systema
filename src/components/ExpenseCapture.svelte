<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import { liveQuery } from 'dexie';
  import { db, type City, type Expense, type Trip } from '../lib/db';
  import { ecbPublishes, getRate } from '../lib/fx';
  import {
    addExpense,
    deleteExpense,
    updateExpense,
    priceEntry,
    resolvePendingFx,
    withFxNote,
  } from '../lib/expenses';
  import {
    TEMPLATES,
    findDuplicate,
    isManualGBP,
    isShared,
    lastPaymentMethod,
    likelySubcategory,
    recentDescriptions,
    sharedDestination,
    type ExpenseTemplate,
  } from '../lib/expense-defaults';
  import { categories, subcategories, paymentMethods } from '../lib/vocab';
  import { formatAmount, formatGBP, perPersonNote, parseMoney, MONEY_HINT } from '../lib/money';
  import { expenseForNeed, isPayment, needForRow, needWords, tripNeeds } from '../lib/needs';
  import { quoteMatchesParty } from '../lib/quotes';
  import { todayIso } from '../lib/sheet';
  import { activeLegId } from '../lib/trip-shape';
  import { linkDocument, prepareDocuments, putDocuments, unlinkDocument } from '../lib/attachments';
  import Keypad from './Keypad.svelte';
  import Icon from './Icon.svelte';
  import TripDocuments, { type DocDraft } from './TripDocuments.svelte';

  let {
    trip,
    cities,
    expense,
    onClose,
    onBooking,
  }: {
    trip: Trip;
    cities: City[];
    expense: Expense | null;
    onClose: () => void;
    /** Open the booking this row pays for, where its reference and times are kept. */
    onBooking?: (needKey: string) => void;
  } = $props();

  function round2(n: number): number {
    return Math.round((n + Number.EPSILON) * 100) / 100;
  }

  // A native <dialog> in the top layer: it paints above every stacking context
  // and escapes ancestor scrollers. (position:fixed inside an overflow scroller
  // paints contained in iOS standalone mode — the modal rendered *between* the
  // top bar and tab bar on the phone while still eating their taps.)
  let dialogEl: HTMLDialogElement;
  onMount(() => dialogEl.showModal());

  // Every expense, for payment defaults and duplicate checks on new entries.
  const allQ = liveQuery(() => db.expenses.toArray());
  const all = $derived($allQ ?? []);

  // Snapshot props once on mount — the parent remounts this modal per open, so
  // these are deliberately initial-only (untrack avoids the reactive warning).
  const { currencyOptions, init } = untrack(() => {
    const here = cities.find((c) => c.id === activeLegId(cities)) ?? cities[0] ?? null;
    const ex = expense;
    const codes: string[] = [];
    for (const c of cities) {
      const code = c.currency?.trim().toUpperCase();
      if (code && !codes.includes(code)) codes.push(code);
    }
    if (!codes.includes('GBP')) codes.push('GBP');
    const shared = ex ? isShared(ex) : false;
    return {
      currencyOptions: codes,
      init: {
        amountStr:
          ex && !ex.skeleton
            ? String(ex.currency === 'GBP' ? ex.amountGBP : ex.amountLocal)
            : quoteMatchesParty(ex?.quote, trip.partySize) && ex?.quote
              ? String(ex.quote.amountGBP)
              : '',
        currency:
          ex?.skeleton && ex.quote
            ? 'GBP'
            : ex?.currency || here?.currency?.trim().toUpperCase() || 'GBP',
        category: ex?.category ?? '',
        subcategory: ex?.subcategory ?? '',
        paymentMethod: ex?.paymentMethod ?? '',
        description: ex?.description ?? '',
        notes: ex?.notes ?? '',
        date: ex?.date || todayIso(),
        cityId: ex ? ex.cityId : (here?.id ?? null),
        shared,
        destination: ex?.destination || here?.name || '',
      },
    };
  });

  let amountStr = $state(init.amountStr);
  let currency = $state(init.currency);
  let category = $state(init.category);
  let subcategory = $state(init.subcategory);
  let paymentMethod = $state(init.paymentMethod);
  let description = $state(init.description);
  let notes = $state(init.notes);
  let date = $state(init.date);
  let cityId = $state<string | null>(init.cityId);
  let shared = $state(init.shared);
  let destination = $state(init.destination);
  let destinationTouched = $state(untrack(() => !!expense));
  // A £ typed by hand stays in the override field, so editing the date or the
  // amount can never swap it for a rate. A row already in pounds has no
  // override: its amount is the £.
  const original = untrack(() => (expense ? $state.snapshot(expense) : undefined));
  const manualGBP = untrack(() => !!expense && expense.currency !== 'GBP' && isManualGBP(expense));
  let overrideGBP = $state(untrack(() => (manualGBP ? String(expense!.amountGBP) : '')));
  const initOverride = untrack(() => overrideGBP);
  let saving = $state(false);
  let saveError = $state('');
  let docs = $state<DocDraft>({ files: [], link: [], unlink: [] });
  let duplicateOf = $state<Expense | null>(null);

  // What this pays for, of the things the trip is still waiting on — so a
  // ticket entered here isn't asked for again, and never entered twice.
  const stopsQ = liveQuery(() => db.stops.where('tripId').equals(trip.id).toArray());
  const mine = $derived(all.filter((e) => e.tripId === trip.id));
  const needsNow = $derived(tripNeeds(trip, cities, mine, $stopsQ ?? []));
  // What this row pays or waits for, found by the row itself (see needForRow).
  const own = $derived(expense ? needForRow(needsNow, expense) : undefined);
  const payable = $derived(
    needsNow.filter((n) => n.book && !n.coveredBy && (n.state !== 'paid' || n === own)),
  );
  // Null while it is as it was: a save then leaves the stored link alone.
  let paysFor = $state<string | null>(null);
  // The departure that choice was about: the same key can come to mean
  // another flight (a city added after the last) before this is saved.
  let paysForDeparture = $state<string | undefined>(undefined);
  const paysForNow = $derived(paysFor ?? (own && payable.includes(own) ? own.key : ''));

  // What was bought under this heading before. Tapping one copies its words —
  // and changing the heading takes them back out, since the box that shows
  // them may be closed. Words typed or edited since are the traveller's, and stay.
  let reused = '';
  function dropReused() {
    if (reused && description === reused) description = '';
    reused = '';
  }
  const used = $derived(
    subcategory
      ? recentDescriptions(
          all.filter((e) => e.id !== expense?.id),
          subcategory,
        )
      : [],
  );

  // The last payment method, once the ledger has loaded (new expenses only).
  $effect(() => {
    if (!expense && !paymentMethod && $allQ) paymentMethod = lastPaymentMethod(all, trip.id);
  });

  let rate = $state<number | null>(null);
  let rateDate = $state<string | null>(null);
  let rateStale = $state(false);
  let rateMissing = $state(false);

  $effect(() => {
    const c = currency;
    if (c === 'GBP') {
      rate = 1;
      rateStale = false;
      rateMissing = false;
      return;
    }
    rate = null;
    rateStale = false;
    rateMissing = true;
    if (!ecbPublishes(c)) return;
    let cancelled = false;
    getRate(c, date).then((r) => {
      if (cancelled) return;
      if (r) {
        rate = r.rate;
        rateDate = r.date;
        rateStale = r.stale;
        rateMissing = false;
      } else {
        rate = null;
        rateMissing = true;
      }
    });
    return () => {
      cancelled = true;
    };
  });

  const isGBP = $derived(currency === 'GBP');
  /** No rate for this currency is ever coming, so asking for the £ is the honest move. */
  const noRateEver = $derived(!isGBP && !ecbPublishes(currency));
  const localNum = $derived(parseMoney(amountStr) ?? 0);
  const computedGBP = $derived(isGBP ? localNum : rate != null ? round2(localNum * rate) : null);
  const overrideNum = $derived(!isGBP ? parseMoney(overrideGBP) : null);
  const invalidOverride = $derived(!isGBP && !!overrideGBP.trim() && !(overrideNum! > 0));
  // One pure decision (expenses.ts) for what the row's £ becomes: the amount in
  // pounds, the rate, or a £ typed by hand — and the £ already recorded when
  // nothing that decided it has moved.
  const priced = $derived(
    priceEntry({
      amount: localNum,
      currency,
      date,
      overrideGBP: overrideNum,
      rate,
      ...(expense && !expense.skeleton
        ? {
            recorded: {
              amount: Number(init.amountStr) || 0,
              amountGBP: expense.amountGBP,
              currency: init.currency,
              date: init.date,
              fxRate: expense.fxRate,
              fxPending: expense.fxPending,
              skeleton: expense.skeleton,
            },
          }
        : {}),
    }),
  );
  const keepRecorded = $derived(priced.keepRecorded);
  const finalGBP = $derived(priced.amountGBP);
  const subOptions = $derived(category ? (subcategories[category] ?? []) : []);

  // Only currencies with a published rate may wait for automatic pricing.
  const canSave = $derived(
    !saving &&
      !invalidOverride &&
      Number.isFinite(localNum) &&
      localNum > 0 &&
      !(noRateEver && priced.fxPending) &&
      (overrideNum == null || overrideNum > 0) &&
      category !== '' &&
      subcategory !== '' &&
      paymentMethod !== '' &&
      destination.trim() !== '',
  );

  function pickCategory(c: string) {
    dropReused();
    category = c;
    subcategory = likelySubcategory(c, all);
    duplicateOf = null;
  }

  function pickTemplate(t: ExpenseTemplate) {
    if (t.subcategory !== subcategory) dropReused();
    category = t.category;
    subcategory = t.subcategory;
    if (t.description) description = t.description;
    if (t.paymentMethod) paymentMethod = t.paymentMethod;
    if (t.shared && cities.length) setShared(true);
    duplicateOf = null;
  }

  function setCurrency(c: string) {
    if (c === currency) return;
    currency = c;
    // The £ belonged to the old currency, and after the switch this field may
    // be inside the collapsed "More details" — a hidden figure deciding the row.
    overrideGBP = '';
  }

  function pickCity(id: string) {
    shared = false;
    cityId = id;
    const c = cities.find((x) => x.id === id);
    if (c) {
      if (!destinationTouched) destination = c.name;
      if (c.currency) setCurrency(c.currency.trim().toUpperCase());
    }
  }

  function setShared(on: boolean) {
    shared = on;
    if (on) {
      cityId = null;
      if (!destinationTouched) destination = sharedDestination(cities) || destination;
    } else if (cities.length) pickCity(cityId ?? cities[0].id);
  }

  function addPerPerson() {
    const base = isGBP ? finalGBP : localNum;
    if (base <= 0) return;
    const note = perPersonNote(trip.partySize, base, isGBP ? 'GBP' : currency);
    notes = notes.trim() ? `${notes.trim()} · ${note}` : note;
  }

  async function save() {
    if (!canSave) return;

    const usingAutoRate = priced.autoRate != null;
    const fields = {
      cityId: shared ? null : cityId,
      shared,
      destination: destination.trim(),
      date,
      category,
      subcategory,
      description: description.trim() || (expense && !expense.skeleton ? '' : subcategory),
      paymentMethod,
      amountGBP: priced.amountGBP,
      amountLocal: priced.amountLocal,
      currency: priced.currency,
      fxRate: priced.fxRate,
      ...(keepRecorded
        ? {}
        : {
            fxDate: usingAutoRate ? (rateDate ?? date) : undefined,
            gbpManual: priced.gbpManual,
          }),
      fxPending: priced.fxPending,
      notes: keepRecorded
        ? notes.trim()
        : withFxNote(notes, currency, usingAutoRate ? priced.autoRate : null),
    };

    // A likely double entry: say so once, then save if asked again.
    const dup =
      !expense || expense.skeleton
        ? findDuplicate({ tripId: trip.id, ...fields }, all, expense?.id)
        : undefined;
    if (dup && duplicateOf?.id !== dup.id) {
      duplicateOf = dup;
      return;
    }

    saving = true;
    saveError = '';
    try {
      // Read and hash the documents first: that can't happen inside the write.
      const picked = await prepareDocuments(trip.id, docs.files);
      const need =
        paysFor === null
          ? {}
          : {
              need: paysFor,
              needLeg: paysFor === 'flight:inbound' ? paysForDeparture : undefined,
            };
      const tables = [db.expenses, db.photos, db.kv, db.trips, db.cities, db.stops];
      await db.transaction('rw', tables, async () => {
        let expenseId: string;
        // One row per purchase: what it now pays for may already have one —
        // the row waiting for it (filled, never joined by a second), or a
        // payment entered meanwhile (refused: it is that one to edit).
        const chosen = paysFor || (paysFor === null && expense?.need) ? await needNow() : undefined;
        if (paysFor && !chosen) throw new Error('That booking is no longer part of the trip');
        if (paysFor && chosen?.need.departureKey !== paysForDeparture)
          throw new Error(
            'That journey changed since it was chosen. Choose what this pays for again',
          );
        if (chosen?.need.coveredBy)
          throw new Error(
            'That journey is on a shared ticket. Open that ticket to change the purchase',
          );
        // Left alone, "Pays for" claims nothing new: this row keeps the booking it has.
        const settled = paysFor ? chosen?.row : undefined;
        if (settled && settled.id !== expense?.id && isPayment(settled))
          throw new Error(
            `${needWords(paysFor!) || 'that booking'} already has a payment in Expenses — open that one to change it`,
          );
        const waiting =
          settled && settled.id !== expense?.id && settled.skeleton ? settled : undefined;
        if (expense) {
          await updateExpense(
            expense.id,
            {
              ...fields,
              ...need,
              skeleton: false,
              ...(waiting?.quote && !expense.quote ? { quote: waiting.quote } : {}),
            },
            original,
          );
          expenseId = expense.id;
          // Its place-holder has done its job: no longer a thing to add.
          if (waiting) await deleteExpense(waiting.id);
        } else if (waiting) {
          await updateExpense(waiting.id, { ...fields, ...need, skeleton: false }, waiting);
          expenseId = waiting.id;
        } else {
          expenseId = await addExpense(trip.id, {
            ...fields,
            ...(paysFor ? need : {}),
          });
        }
        const target = { kind: 'expense' as const, ref: expenseId };
        await putDocuments(picked, [target]);
        for (const id of docs.link) await linkDocument(id, target);
        for (const id of docs.unlink) await unlinkDocument(id, target);
      });

      // If this was saved without a rate, price it now while we're online.
      if (navigator.onLine) void resolvePendingFx(trip.id);
      onClose();
    } catch (err) {
      saveError = `Not saved: ${err instanceof Error ? err.message : String(err)}. Your entry is still here; try again.`;
    } finally {
      saving = false;
    }
  }

  /** A booking as it stands, with the payment or waiting row it has; read inside the save. */
  async function needNow() {
    const [t, legs, rows, stops] = await Promise.all([
      db.trips.get(trip.id),
      db.cities.where('tripId').equals(trip.id).toArray(),
      db.expenses.where('tripId').equals(trip.id).toArray(),
      db.stops.where('tripId').equals(trip.id).toArray(),
    ]);
    if (!t) return;
    const needs = tripNeeds(t, legs, rows, stops);
    const need = paysFor
      ? needs.find((x) => x.key === paysFor && x.book)
      : expense && needForRow(needs, expense);
    return need ? { need, row: expenseForNeed(rows, need) } : undefined;
  }

  // Anything on this sheet that is not what was opened: leaving for the
  // booking's own editor drops it, so that is asked first.
  const changed = $derived(
    amountStr !== init.amountStr ||
      currency !== init.currency ||
      overrideGBP !== initOverride ||
      category !== init.category ||
      subcategory !== init.subcategory ||
      paymentMethod !== init.paymentMethod ||
      description !== init.description ||
      notes !== init.notes ||
      date !== init.date ||
      cityId !== init.cityId ||
      shared !== init.shared ||
      destination !== init.destination ||
      paysFor !== null ||
      docs.files.length + docs.link.length + docs.unlink.length > 0,
  );

  function openBooking() {
    if (!own || !onBooking) return;
    if (changed && !confirm('Leave this expense without saving the changes here?')) return;
    onBooking(own.key);
  }

  async function remove() {
    if (!expense) return;
    const msg = expense.skeleton
      ? 'Remove this row from the list of things to add?'
      : own && needWords(own.key)
        ? `Delete this payment for ${needWords(own.key)}? Booking references, journey details and documents are kept.`
        : 'Delete this expense? Its documents stay with the trip.';
    if (confirm(msg)) {
      saving = true;
      saveError = '';
      try {
        await deleteExpense(expense.id);
        onClose();
      } catch (err) {
        saveError = `Not deleted: ${err instanceof Error ? err.message : String(err)}`;
      } finally {
        saving = false;
      }
    }
  }
</script>

<!-- Escape triggers the dialog's native cancel → close → onClose. -->
<dialog
  class="modal"
  aria-labelledby="expense-title"
  bind:this={dialogEl}
  onclose={onClose}
  oncancel={(e) => {
    if (saving) e.preventDefault();
  }}
>
  <div class="modal-sheet">
    <!-- Action bar pinned at the top: Cancel (left), Save (right). Always
         reachable, keyboard or not — the native iOS form pattern. -->
    <header class="modal-head">
      <button class="btn btn--ghost btn--sm modal-cancel" onclick={onClose} disabled={saving}
        >Cancel</button
      >
      <h2 class="modal-title" id="expense-title">
        {expense && !expense.skeleton ? 'Edit expense' : 'Add expense'}
      </h2>
      <button class="btn btn--primary btn--sm modal-save" onclick={save} disabled={!canSave}
        >{duplicateOf ? 'Save anyway' : 'Save'}</button
      >
    </header>

    <div class="modal-body">
      {#if saveError}<p role="alert" class="hint hint--warn">{saveError}</p>{/if}
      {#if duplicateOf}
        <p role="alert" class="hint hint--warn">
          Looks like one already saved: {duplicateOf.description || duplicateOf.subcategory},
          {duplicateOf.currency === 'GBP'
            ? formatGBP(duplicateOf.amountGBP)
            : formatAmount(duplicateOf.amountLocal, duplicateOf.currency)} on this day. Tap “Save anyway”
          if it's a second one.
        </p>
      {/if}
      <div class="amount-display">
        <span class="amount-local"
          >{amountStr.trim() && parseMoney(amountStr) == null
            ? 'Check amount'
            : formatAmount(localNum, currency)}</span
        >
        {#if !isGBP}
          <span class="amount-gbp">
            {#if rateMissing && overrideNum == null}
              {noRateEver
                ? `No ${currency} rate is available. Enter the GBP total below.`
                : 'no rate right now — saves anyway, prices itself when online'}
            {:else}
              = {formatGBP(finalGBP)}{rateStale ? ' (cached rate)' : ''}
            {/if}
          </span>
        {/if}
      </div>

      <div class="chips ccy-chips">
        {#each currencyOptions as c (c)}
          <button class="chip" class:chip--on={currency === c} onclick={() => setCurrency(c)}
            >{c}</button
          >
        {/each}
      </div>

      <label class="label" for="expense-amount">Amount ({currency})</label>
      <input
        id="expense-amount"
        class="field"
        inputmode="decimal"
        bind:value={amountStr}
        aria-describedby="expense-amount-hint"
      />
      {#if amountStr.trim() && (parseMoney(amountStr) == null || localNum <= 0)}
        <p id="expense-amount-hint" class="hint hint--warn" role="alert">
          Enter an amount above zero. {MONEY_HINT}
        </p>
      {/if}
      <Keypad bind:value={amountStr} />

      {#if noRateEver}
        <div>
          <label class="label" for="gbp-required">Amount (GBP)</label>
          <input
            id="gbp-required"
            class="field"
            type="text"
            inputmode="decimal"
            bind:value={overrideGBP}
          />
          {#if overrideGBP.trim() && !(overrideNum != null && overrideNum > 0)}<p
              class="hint hint--warn"
              role="alert"
            >
              Enter the GBP total from your statement — £0 would leave this payment out of every
              total. {MONEY_HINT}
            </p>{:else if manualGBP}<p class="hint">
              The £ was entered by hand and is kept; change it here if needed.
            </p>{/if}
        </div>
      {/if}

      <div>
        <span class="label">Quick pick</span>
        <div class="chips quick-picks">
          {#each TEMPLATES as t (t.key)}
            <button
              class="chip chip--sm"
              class:chip--on={category === t.category &&
                subcategory === t.subcategory &&
                (!t.description || description === t.description)}
              onclick={() => pickTemplate(t)}>{t.label}</button
            >
          {/each}
        </div>
      </div>

      <div>
        <span class="label">Category</span>
        <div class="chips">
          {#each categories as c (c)}
            <button class="chip" class:chip--on={category === c} onclick={() => pickCategory(c)}
              >{c}</button
            >
          {/each}
        </div>
      </div>

      {#if subOptions.length}
        <div>
          <span class="label">Subcategory</span>
          <div class="chips">
            {#each subOptions as sc (sc)}
              <button
                class="chip"
                class:chip--on={subcategory === sc}
                onclick={() => {
                  if (sc !== subcategory) dropReused();
                  subcategory = sc;
                  duplicateOf = null;
                }}>{sc}</button
              >
            {/each}
          </div>
        </div>
      {/if}

      {#if used.length}
        <div>
          <span class="label">Used before</span>
          <div class="chips" role="group" aria-label="Used before">
            {#each used as d (d)}
              <button
                type="button"
                class="chip chip--sm"
                class:chip--on={description === d}
                aria-pressed={description === d}
                onclick={() => {
                  description = description === d ? '' : d;
                  reused = description;
                  duplicateOf = null;
                }}>{d}</button
              >
            {/each}
          </div>
        </div>
      {/if}

      <div>
        <span class="label">Payment</span>
        <div class="chips">
          {#each paymentMethods as pm (pm)}
            <button
              class="chip"
              class:chip--on={paymentMethod === pm}
              onclick={() => (paymentMethod = pm)}>{pm}</button
            >
          {/each}
        </div>
      </div>

      {#if cities.length > 1}
        <div>
          <span class="label">For</span>
          <div class="chips">
            {#each cities as c (c.id)}
              <button
                class="chip"
                class:chip--on={!shared && cityId === c.id}
                onclick={() => pickCity(c.id)}>{c.name}</button
              >
            {/each}
            <button class="chip" class:chip--on={shared} onclick={() => setShared(true)}
              >Whole trip</button
            >
          </div>
        </div>
      {/if}

      <details class="more-details" open={!!expense && !expense.skeleton}>
        <summary>More details</summary>
        <div>
          <label class="label" for="desc">Description</label>
          <input
            id="desc"
            class="field"
            type="text"
            placeholder={subcategory || 'e.g. Museum ticket'}
            bind:value={description}
          />
          <p class="hint">
            What you paid for.{!expense || expense.skeleton
              ? ' Leave blank to use the subcategory.'
              : ' Notes hold optional context.'}
          </p>
        </div>

        <div>
          <label class="label" for="dest">Destination</label>
          <input
            id="dest"
            class="field"
            type="text"
            placeholder="City (the sheet's Destination column)"
            bind:value={destination}
            oninput={() => (destinationTouched = true)}
          />
        </div>

        {#if cities.length <= 1}
          <label class="switch">
            <input type="checkbox" checked={shared} onchange={() => setShared(!shared)} />
            <span>Trip-wide (not this city's spend)</span>
          </label>
        {/if}

        <div>
          <label class="label" for="exp-date">Date</label>
          <input id="exp-date" class="field" type="date" bind:value={date} />
        </div>

        {#if !isGBP && !noRateEver}
          <div class="field-row">
            <label class="label" for="gbp-override"
              >Amount (GBP){rateMissing ? '' : ' override'}</label
            >
            <input
              id="gbp-override"
              class="field gbp-override"
              type="text"
              inputmode="decimal"
              placeholder={computedGBP != null ? formatGBP(computedGBP) : '£'}
              bind:value={overrideGBP}
            />
          </div>
          {#if overrideGBP.trim() && !(overrideNum != null && overrideNum > 0)}
            <p class="hint hint--warn" role="alert">
              Type a £ amount above zero, or leave it blank for the rate. {MONEY_HINT}
            </p>
          {:else if manualGBP}
            <p class="hint">The £ was entered by hand and is kept; change it here if needed.</p>
          {:else if rate != null && overrideNum == null && !keepRecorded}
            <p class="hint">
              ECB rate{rateDate ? ` for ${rateDate}` : ''}: 1 {currency} = £{rate}. Type a £ amount
              to use your own; it's never re-priced.
            </p>
          {/if}
        {/if}

        <div>
          <div class="notes-head">
            <label class="label" for="notes">Notes</label>
            <button class="btn btn--ghost btn--sm" onclick={addPerPerson} type="button">
              + {trip.partySize}× per person
            </button>
          </div>
          <textarea
            id="notes"
            class="field"
            rows="2"
            placeholder="Optional details: shop, who it covered, or why the price changed"
            bind:value={notes}></textarea>
        </div>

        {#if payable.length}
          <div>
            <label class="label" for="pays-for">Pays for</label>
            <select
              id="pays-for"
              class="field"
              value={paysForNow}
              onchange={(e) => {
                paysFor = (e.currentTarget as HTMLSelectElement).value;
                paysForDeparture = payable.find((n) => n.key === paysFor)?.departureKey;
              }}
            >
              <option value="">Nothing on Before you go</option>
              {#each payable as n (n.key)}<option value={n.key}>{n.label}</option>{/each}
            </select>
            <p class="hint">
              Choosing one settles that line, so it isn't asked for (or paid for) twice.
            </p>
          </div>
        {/if}
      </details>

      <div>
        <span class="label">Tickets and receipts</span>
        <TripDocuments
          {trip}
          {cities}
          {...expense ? { target: { kind: 'expense' as const, ref: expense.id } } : {}}
          bind:draft={docs}
          disabled={saving}
        />
      </div>

      <!-- Only for a booking the row still answers for: a ticket for a journey
           that has gone opens no other ticket in its place. -->
      {#if own && needWords(own.key)}
        <p class="hint">
          This row answers for {needWords(own.key)} on Before you go. Change the amount here and that
          line follows; delete it and the trip asks for it again — the booking reference stays on the
          flight or the journey it belongs to.
        </p>
        {#if onBooking && own.book}
          <button class="btn btn--ghost btn--sm" type="button" onclick={openBooking}
            >Reference and journey details</button
          >
        {/if}
      {/if}

      {#if expense}
        <button class="btn btn--danger delete-expense" onclick={remove}>
          <Icon name="trash" size={18} /> Delete {expense.skeleton ? 'row' : 'expense'}
        </button>
      {/if}
    </div>
  </div>
</dialog>
