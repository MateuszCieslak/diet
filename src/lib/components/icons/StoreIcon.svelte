<script lang="ts">
	import Icon from './Icon.svelte';

	let { size }: { size?: number } = $props();
</script>

<Icon {size}>
	<path d="M3 9l1.5-5h15L21 9" />
	<path d="M3 9h18v1.5a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0Z" />
	<path d="M5 13v7h14v-7" />
	<path d="M10 20v-4h4v4" />
</Icon>
