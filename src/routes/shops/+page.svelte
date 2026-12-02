<script lang="ts">
	import { enhance } from '$app/forms';
	import ArrowLeftIcon from '$lib/components/icons/ArrowLeftIcon.svelte';
	import ChevronRightIcon from '$lib/components/icons/ChevronRightIcon.svelte';
	import Button from '$lib/components/ui/Button.svelte';
	import TextField from '$lib/components/ui/TextField.svelte';
	import { pl } from '$lib/i18n/pl';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
</script>

<svelte:head>
	<title>{pl.shops.title} · {pl.appName}</title>
</svelte:head>

<header class="header">
	<Button href="/shopping-list" variant="ghost" iconOnly aria-label={pl.common.back}>
		<ArrowLeftIcon />
	</Button>
	<h1>{pl.shops.title}</h1>
</header>

<div class="content stack">
	<form method="POST" action="?/create" use:enhance class="add" novalidate>
		<TextField
			name="name"
			label={pl.shops.newShop}
			value={form?.name ?? ''}
			error={form?.error}
			autocomplete="off"
			maxlength={120}
		/>
		<Button type="submit">{pl.shops.add}</Button>
	</form>

	{#if data.shops.length === 0}
		<p class="muted empty">{pl.shops.empty}</p>
	{:else}
		<ul class="card">
			{#each data.shops as shop (shop.id)}
				<li>
					<a href="/shops/{shop.id}">
						<span class="main">
							<span class="name">{shop.name}</span>
							<span class="muted count">{pl.shops.sectionCount(shop.sections.length)}</span>
						</span>
						<ChevronRightIcon size={20} />
					</a>
				</li>
			{/each}
		</ul>
	{/if}
</div>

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
		margin: 0;
		font-size: var(--font-size-subtitle);
		font-weight: 700;
	}
	.content {
		gap: var(--space-4);
		padding: var(--space-4) var(--gutter);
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
	.empty {
		margin: var(--space-4) 0;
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
	li + li {
		border-top: 1px solid var(--color-divider);
	}
	a {
		display: flex;
		align-items: center;
		gap: var(--space-3);
		min-height: 60px;
		padding: var(--space-3) var(--space-4);
		color: inherit;
		text-decoration: none;
	}
	a:hover,
	a:active {
		background: var(--color-bg);
	}
	a:focus-visible {
		outline: 2px solid var(--color-accent);
		outline-offset: -2px;
	}
	.main {
		display: flex;
		flex: 1;
		flex-direction: column;
		gap: 2px;
		min-width: 0;
	}
	.name {
		font-weight: 600;
		overflow-wrap: anywhere;
	}
	.count {
		font-size: var(--font-size-secondary);
	}
</style>
