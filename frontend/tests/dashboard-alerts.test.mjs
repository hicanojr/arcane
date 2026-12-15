import { expect, mock, test } from 'bun:test';

import 'temporal-polyfill/global';

mock.module('$app/paths', () => ({ resolve: (path) => path }));
mock.module('#lib/components/activity/activity-labels.js', () => ({ activityTarget: () => '', activityTitle: () => 'Job' }));
mock.module('#lib/components/job-card/job-status.js', () => ({ jobNameLabel: () => 'Job' }));
mock.module('#lib/stores/environment.store.svelte.js', () => ({ LOCAL_DOCKER_ENVIRONMENT_ID: 'local' }));
mock.module('#lib/utils/docker.js', () => ({ isEnvironmentOnline: () => true, resolveEnvironmentStatus: () => 'online' }));
mock.module('#lib/utils/formatting.js', () => ({
	parseInstant: (value) => (value ? Temporal.Instant.from(value) : null),
	formatRelativeTime: String,
	formatDateTime: String,
	bytes: {}
}));
mock.module('#lib/paraglide/messages.js', () => ({
	name_with_short_id: ({ name }) => name,
	name_exited_with_code: () => 'exit',
	name_ran_out_of_memory: () => 'oom',
	common_logs: () => 'logs',
	job_failed: () => 'failed',
	common_view: () => 'view'
}));

const { buildAttentionItems, collapseActivities } = await import('../src/routes/(app)/dashboard/overview.helpers.ts');
const now = Temporal.Instant.from('2026-12-14T00:00:00Z');
const ago = (minutes) => now.subtract({ minutes }).toString();

function alerts(events, ages = [], error) {
	const activities = ages.map((age, index) => ({
		id: String(index),
		type: 'job_run',
		resourceId: 'job',
		status: 'failed',
		environmentId: 'a',
		error,
		endedAt: ago(age)
	}));
	return buildAttentionItems({
		now,
		events,
		activityGroups: collapseActivities(activities),
		environments: [],
		jobs: [],
		findings: [],
		expiringApiKeys: []
	});
}
function event(type, age, environmentId = 'a') {
	return { environmentId, event: { type, resourceId: 'same', timestamp: ago(age), metadata: { exitCode: 137 } } };
}
test('only failures inside the 24-hour window count', () => {
	expect(alerts([], [1, 1600, 1700])).toHaveLength(0);
	expect(alerts([], [1, 2, 1440, 1441])[0]).toMatchObject({ count: 3, countWindowHours: 24 });
	for (const [stored, displayed] of [
		['1 errors, 1 tag policy errors', '1 error, 1 tag policy error'],
		['0 errors, 11 tag policy errors', '0 errors, 11 tag policy errors'],
		['2 errors', '2 errors'],
		['11 errors', '11 errors'],
		['1 error', '1 error']
	]) {
		const prefix = 'Image update check completed: 44 checked, ';
		expect(alerts([], [1, 2, 3], prefix + stored)[0].detail).toBe(prefix + displayed);
	}
});
test('OOM stays critical through its exit in either delivery order', () => {
	const events = [event('container.oom', 2), event('container.die', 1)];
	for (const order of [events, [...events].reverse()]) {
		expect(alerts(order)).toMatchObject([{ severity: 'critical', title: 'oom' }]);
	}
});
test('restart clears the previous OOM and later exits stand alone', () => {
	const recovered = [event('container.oom', 20), event('container.die', 19), event('container.restart', 15)];
	expect(alerts(recovered)).toHaveLength(0);
	expect(alerts([...recovered, event('container.die', 1)])[0].severity).toBe('warning');
});
test('identical container IDs in separate environments remain independent', () => {
	const events = [event('container.oom', 3), event('container.die', 2, 'b'), event('container.start', 1, 'b')];
	expect(alerts(events)).toMatchObject([{ environmentId: 'a', severity: 'critical' }]);
});

test('future recovery events cannot hide a real exit', () => {
	for (const type of ['container.start', 'container.restart']) {
		expect(alerts([event('container.die', 2), event(type, -120)])).toMatchObject([{ severity: 'warning' }]);
	}
});

test('future failures are ignored and both boundaries of the hour are included', () => {
	expect(alerts([event('container.die', -1), event('container.oom', -2)])).toHaveLength(0);
	expect(alerts([event('container.die', 0), event('container.die', 60), event('container.die', 61)])).toMatchObject([
		{ count: 2 }
	]);
});

test('simultaneous OOM, exit and restart always preserve critical severity', () => {
	const events = [event('container.oom', 1), event('container.die', 1), event('container.restart', 1)];
	for (const first of events) {
		const rest = events.filter((entry) => entry !== first);
		for (const order of [rest, [...rest].reverse()]) {
			expect(alerts([first, ...order])).toMatchObject([{ severity: 'critical', title: 'oom' }]);
		}
	}
});

test('a restart a nanosecond after an OOM clears it', () => {
	const restart = event('container.restart', 1);
	restart.event.timestamp = Temporal.Instant.from(restart.event.timestamp).add({ nanoseconds: 1 }).toString();
	expect(alerts([event('container.oom', 1), restart])).toHaveLength(0);
});
