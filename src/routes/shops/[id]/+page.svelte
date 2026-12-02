<script lang="ts">
	import { flip } from 'svelte/animate';
	import { dragHandle, dragHandleZone, type DndEvent } from 'svelte-dnd-action';
	import type { SubmitFunction } from '@sveltejs/kit';
	import { deserialize, enhance } from '$app/forms';
	import ArrowLeftIcon from '$lib/components/icons/ArrowLeftIcon.svelte';
	import GripIcon from '$lib/components/icons/GripIcon.svelte';
	import PencilIcon from '$lib/components/icons/PencilIcon.svelte';
	import TrashIcon from '$lib/components/icons/TrashIcon.svelte';
	import Button from '$lib/components/ui/Button.svelte';
	import Dialog from '$lib/components/ui/Dialog.svelte';
	import TextField from '$lib/components/ui/TextField.svelte';
	import { pl } from '$lib/i18n/pl';
	import type { ShopSection } from '$lib/shops';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	const shop = $derived(data.shop);

	/** The error of the form that posted last, if it is `action` (and `sectionId`). */
	function errorFor(action: string, sectionId?: number): string | undefined {
		if (form?.action !== action) return undefined;
		if (sectionId !== undefined && form.sectionId !== sectionId) return undefined;
		return form.error;
	}

	let renameOpen = $state(false);
	let deleteOpen = $state(false);
	/** The section whose rename or delete dialog is open. */
	let renaming = $state<ShopSection | null>(null);
	let deleting = $state<ShopSection | null>(null);
	let renameSectionOpen = $state(false);
	let deleteSectionOpen = $state(false);

	/** Closes the dialog after a successful submit; a failed one stays open with its error. */
	const closeOnSuccess =
		(close: () => void): SubmitFunction =>
		() =>
		async ({ result, update }) => {
			await update();
			if (result.type === 'success') close();
		};

	const flipDurationMs = 150;

	/** The last order the server confirmed; `items` is what the list shows while dragging. */
	let order = $derived(shop.sections);
	let items = $derived(order);
	let reordering = $state(false);
	let reorderError = $state<string | null>(null);

	function consider(event: CustomEvent<DndEvent<ShopSection>>) {
		items = event.detail.items;
	}

	async function finalize(event: CustomEvent<DndEvent<ShopSection>>) {
		items = event.detail.items;
		const ids = items.map((s) => s.id);
		if (ids.every((id, i) => id === order[i]?.id)) return;

		reordering = true;
		reorderError = null;
		const body = new FormData();
		body.set('ids', JSON.stringify(ids));
		try {
			const response = await fetch('?/reorder', {
				method: 'POST',
				body,
				headers: { 'x-sveltekit-action': 'true' }
			});
			const result = deserialize(await response.text());
			if (result.type !== 'success') throw new Error(`Reorder failed: ${result.type}`);
			// No invalidation: the list already shows the new order.
			order = items;
		} catch {
			items = order;
			reorderError = pl.shops.reorderFailed;
		} finally {
			reordering = false;
		}
	}
</script>

<svelte:head>
	<title>{shop.name} · {pl.shops.title} · {pl.appName}</title>
</svelte:head>

<header class="header">
	<Button href="/shops" variant="ghost" iconOnly aria-label={pl.common.back}>
		<ArrowLeftIcon />
	</Button>
	<h1>{shop.name}</h1>
	<Button
		variant="ghost"
		iconOnly
		aria-label={pl.shops.renameShop(shop.name)}
		onclick={() => (renameOpen = true)}
	>
		<PencilIcon size={20} />
	</Button>
	<Button
		variant="ghost"
		iconOnly
		aria-label={pl.shops.deleteShop(shop.name)}
		onclick={() => (deleteOpen = true)}
	>
		<TrashIcon size={20} />
	</Button>
</header>

<div class="content stack">
	{#if errorFor('other')}
		<p class="error" role="alert">{errorFor('other')}</p>
	{/if}
	{#if reorderError}
		<p class="error" role="alert">{reorderError}</p>
	{/if}

	<section class="stack sections" aria-labelledby="sections-title">
		<h2 class="section-label" id="sections-title">{pl.shops.sections}</h2>

		{#if items.length === 0}
			<p class="muted empty">{pl.shops.noSections}</p>
		{:else}
			<!-- The library's built-in screen reader texts are English, so they are turned off. -->
			<ul
				class="card"
				use:dragHandleZone={{
					items,
					flipDurationMs,
					dragDisabled: reordering,
					dropTargetStyle: {},
					autoAriaDisabled: true
				}}
				onconsider={consider}
				onfinalize={finalize}
			>
				{#each items as section (section.id)}
					<li animate:flip={{ duration: flipDurationMs }}>
						<span class="handle" use:dragHandle aria-label={pl.shops.dragHandle}>
							<GripIcon size={20} />
						</span>
						<span class="name">{section.name}</span>
						<Button
							variant="ghost"
							iconOnly
							aria-label={pl.shops.renameSection(section.name)}
							onclick={() => {
								renaming = section;
								renameSectionOpen = true;
							}}
						>
							<PencilIcon size={20} />
						</Button>
						<Button
							variant="ghost"
							iconOnly
							aria-label={pl.shops.deleteSection(section.name)}
							onclick={() => {
								deleting = section;
								deleteSectionOpen = true;
							}}
						>
							<TrashIcon size={20} />
						</Button>
					</li>
				{/each}
			</ul>
		{/if}

		<form method="POST" action="?/addSection" use:enhance class="add" novalidate>
			<TextField
				name="name"
				label={pl.shops.newSection}
				value={form?.action === 'addSection' ? form.name : ''}
				error={errorFor('addSection')}
				autocomplete="off"
				maxlength={120}
			/>
			<Button type="submit">{pl.shops.add}</Button>
		</form>
	</section>
</div>

<Dialog bind:open={renameOpen} title={pl.shops.rename} subtitle={shop.name}>
	{#if renameOpen}
		<form
			method="POST"
			action="?/rename"
			use:enhance={closeOnSuccess(() => (renameOpen = false))}
			class="stack dialog-form"
			novalidate
		>
			<TextField
				name="name"
				label={pl.shops.name}
				value={shop.name}
				error={errorFor('rename')}
				autocomplete="off"
				maxlength={120}
			/>
			<div class="actions">
				<Button variant="outline" onclick={() => (renameOpen = false)}>{pl.common.cancel}</Button>
				<Button type="submit">{pl.common.save}</Button>
			</div>
		</form>
	{/if}
</Dialog>

<Dialog bind:open={deleteOpen} title={pl.shops.deleteShopTitle} subtitle={shop.name}>
	<form method="POST" action="?/delete" use:enhance class="stack dialog-form">
		<p class="note">{pl.shops.deleteShopNote}</p>
		<div class="actions">
			<Button variant="outline" onclick={() => (deleteOpen = false)}>{pl.common.cancel}</Button>
			<Button type="submit" variant="danger">{pl.shops.delete}</Button>
		</div>
	</form>
</Dialog>

<Dialog bind:open={renameSectionOpen} title={pl.shops.rename} subtitle={renaming?.name}>
	{#if renameSectionOpen && renaming}
		<form
			method="POST"
			action="?/renameSection"
			use:enhance={closeOnSuccess(() => (renameSectionOpen = false))}
			class="stack dialog-form"
			novalidate
		>
			<input type="hidden" name="sectionId" value={renaming.id} />
			<TextField
				name="name"
				label={pl.shops.name}
				value={renaming.name}
				error={errorFor('renameSection', renaming.id)}
				autocomplete="off"
				maxlength={120}
			/>
			<div class="actions">
				<Button variant="outline" onclick={() => (renameSectionOpen = false)}>
					{pl.common.cancel}
				</Button>
				<Button type="submit">{pl.common.save}</Button>
			</div>
		</form>
	{/if}
</Dialog>

<Dialog bind:open={deleteSectionOpen} title={pl.shops.deleteSectionTitle} subtitle={deleting?.name}>
	{#if deleting}
		<form
			method="POST"
			action="?/deleteSection"
			use:enhance={closeOnSuccess(() => (deleteSectionOpen = false))}
			class="stack dialog-form"
		>
			<input type="hidden" name="sectionId" value={deleting.id} />
			<p class="note">{pl.shops.deleteSectionNote}</p>
			<div class="actions">
				<Button variant="outline" onclick={() => (deleteSectionOpen = false)}>
					{pl.common.cancel}
				</Button>
				<Button type="submit" variant="danger">{pl.shops.delete}</Button>
			</div>
		</form>
	{/if}
</Dialog>

<style>
	.header {
		display: flex;
		align-items: center;
		gap: var(--space-2);
		padding: var(--space-2) var(--gutter);
		border-bottom: 1px solid var(--color-border);
		background: var(--color-surface);
	}
	h1 {
		flex: 1;
		min-width: 0;
		margin: 0;
		font-size: var(--font-size-subtitle);
		font-weight: 700;
		overflow-wrap: anywhere;
	}
	.content {
		gap: var(--space-4);
		padding: var(--space-4) var(--gutter);
	}
	.sections {
		gap: var(--space-3);
	}
	.empty {
		margin: var(--space-2) 0;
		text-align: center;
	}
	.card {
		margin: 0;
		padding: 0;
		list-style: none;
		border: 1px solid var(--color-border);
		border-radius: var(--radius-lg);
		background: var(--color-surface);
		overflow: hidden;
	}
	li {
		display: flex;
		align-items: center;
		gap: var(--space-1);
		min-height: 56px;
		padding: 0 var(--space-2);
		background: var(--color-surface);
	}
	li + li {
		border-top: 1px solid var(--color-divider);
	}
	.handle {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		width: var(--touch-target);
		height: var(--touch-target);
		border-radius: var(--radius-md);
		color: var(--color-subtle);
		cursor: grab;
		touch-action: none;
	}
	.handle:focus-visible {
		outline: 2px solid var(--color-accent);
		outline-offset: -2px;
	}
	.name {
		flex: 1;
		min-width: 0;
		font-weight: 600;
		overflow-wrap: anywhere;
	}
	.add {
		display: flex;
		align-items: flex-start;
		gap: var(--space-2);
	}
	.add :global(.field) {
		flex: 1;
		min-width: 0;
	}
	.add :global(input) {
		background: var(--color-surface);
	}
	/* Lines the button up with the input under the field label. */
	.add > :global(.button) {
		margin-top: calc(var(--font-size-secondary) * 1.5 + var(--space-1));
	}
	.error {
		margin: 0;
		color: var(--color-danger);
	}
	.dialog-form {
		gap: var(--space-4);
	}
	.note {
		margin: 0;
	}
	.actions {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: var(--space-2);
	}
</style>
