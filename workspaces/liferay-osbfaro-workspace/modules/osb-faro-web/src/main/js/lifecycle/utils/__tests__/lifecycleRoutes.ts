import {
	EDIT_LIFECYCLE_ORIGIN,
	getOverviewMetricCardIndex,
	OVERVIEW_METRICS_VIEW,
	toEditOverviewMetricsURL,
} from '../lifecycleRoutes';

describe('toEditOverviewMetricsURL', () => {
	it('links to a card of the overview metrics editor of a lifecycle', () => {
		const url = new URL(
			toEditOverviewMetricsURL({
				card: 2,
				editLifecycleURL: '/web/workspace/edit-lifecycle',
				lifecycleId: '9',
			}),
			'http://localhost'
		);

		expect(url.pathname).toBe('/web/workspace/edit-lifecycle');
		expect(Object.fromEntries(url.searchParams)).toEqual({
			card: '2',
			lifecycleId: '9',
			view: OVERVIEW_METRICS_VIEW,
		});
	});

	it('carries the Edit Lifecycle origin so the editor can go back there', () => {
		const url = new URL(
			toEditOverviewMetricsURL({
				card: 1,
				editLifecycleURL: '/web/workspace/edit-lifecycle',
				lifecycleId: '9',
				origin: EDIT_LIFECYCLE_ORIGIN,
			}),
			'http://localhost'
		);

		expect(url.searchParams.get('origin')).toBe(EDIT_LIFECYCLE_ORIGIN);
		expect(url.searchParams.get('card')).toBe('1');
	});
});

describe('getOverviewMetricCardIndex', () => {
	it('reads the card from its param', () => {
		expect(getOverviewMetricCardIndex('3')).toBe(2);
	});

	it('opens the first card when the card is missing or unknown', () => {
		expect(getOverviewMetricCardIndex()).toBe(0);
		expect(getOverviewMetricCardIndex('7')).toBe(0);
	});
});
