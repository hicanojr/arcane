<script lang="ts">
	import type { ClassValue } from 'svelte/elements';

	import { metricColorClass, type MetricRingVariant } from '#lib/components/metric-ring.svelte';
	import type { IconType } from '#lib/icons/index.js';
	import { cn } from '#lib/utils.js';

	import { getUsageTone } from '../../containers/container-table.helpers';

	interface Props {
		title: string;
		value: string;
		label: string;
		icon: IconType;
		variant: MetricRingVariant;
		meterValue?: number | null;
		labelClass?: ClassValue;
	}

	let { title, value, label, icon: Icon, variant, meterValue = null, labelClass }: Props = $props();

	const meterPercent = $derived.by(() => {
		if (meterValue === null) return 0;
		return Math.max(0, Math.min(100, meterValue));
	});

	const tone = $derived(getUsageTone(meterPercent));
</script>

<div class="min-w-0 px-2.5 py-2.5">
	<div class="flex items-start justify-between gap-2">
		<p class="flex items-center gap-1 text-xs-plus font-medium text-foreground">
			<Icon class="size-3.5 text-muted-foreground" />
			{title}
		</p>
		<p class="text-base font-semibold tracking-tight tabular-nums">{value}</p>
	</div>
	<p class={cn('mt-0.5 text-xs text-muted-foreground tabular-nums', labelClass)}>{label}</p>

	{#if meterValue !== null}
		<div class="mt-2.5">
			<div class={cn('relative h-1.5 overflow-hidden rounded-full bg-muted/45', metricColorClass(variant, tone))}>
				<div class="pointer-events-none absolute inset-0">
					{#each [25, 50, 75] as tick (tick)}
						<span class="absolute top-0 left-(--tick) h-full w-px bg-foreground/15 opacity-60" style={`--tick: ${tick}%`}></span>
					{/each}
				</div>
				<div
					class="meter-motion absolute inset-0 origin-left rounded-full bg-gradient-to-r from-current/65 to-current duration-700 ease-out"
					style:--meter-transform={`scaleX(${meterPercent / 100})`}
				></div>
				{#if meterPercent > 0}
					<div
						class="meter-motion pointer-events-none absolute inset-0 duration-700 ease-out"
						style:--meter-transform={`translateX(${meterPercent}%)`}
					>
						<span
							class="absolute top-1/2 left-0 size-2 -translate-x-1 -translate-y-1/2 rounded-full bg-current ring-2 ring-background"
						></span>
					</div>
				{/if}
			</div>
		</div>
	{/if}
</div>

<style>
	.meter-motion {
		transform: var(--meter-transform);
		transition-property: none;
	}

	@media (prefers-reduced-motion: no-preference) {
		.meter-motion {
			transition-property: transform;
		}
	}
</style>
