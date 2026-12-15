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

function alerts(events, ages = []) {
	const activities = ages.map((age, index) => ({
		id: String(index),
		type: 'job_run',
		resourceId: 'job',
		status: 'failed',
		environmentId: 'a',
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
	expect(alerts([], [1, 2, 1440, 1441])[0].count).toBe(3);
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
