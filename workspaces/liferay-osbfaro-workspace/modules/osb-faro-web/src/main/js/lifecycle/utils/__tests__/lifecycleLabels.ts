import {
	getMaxTimeInStageLabel,
	getOverviewMetricDescription,
	getOverviewMetricName,
	getStageCountLabel,
} from '../lifecycleLabels';

describe('getStageCountLabel', () => {
	it('reads a single stage in the singular', () => {
		expect(getStageCountLabel(1)).toMatch(/^1 stage$/i);
	});

	it('reads several stages in the plural', () => {
		expect(getStageCountLabel(5)).toMatch(/^5 stages$/i);
	});

	it('reads no stages in the plural', () => {
		expect(getStageCountLabel(0)).toMatch(/^0 stages$/i);
	});
});

describe('getMaxTimeInStageLabel', () => {
	it('reads a single day in the singular', () => {
		expect(getMaxTimeInStageLabel(1)).toMatch(/^enabled, 1 day$/i);
	});

	it('reads several days in the plural', () => {
		expect(getMaxTimeInStageLabel(90)).toMatch(/^enabled, 90 days$/i);
	});

	it('reads a stage without a maximum as disabled', () => {
		expect(getMaxTimeInStageLabel(null)).toMatch(/^disabled$/i);
	});
});

describe('overview metric text', () => {
	it.each([
		[
			'new-accounts',
			'New Accounts',
			/entered this lifecycle within the selected timeframe/i,
		],
		['stalled-accounts', 'Stalled Accounts', /max time in stage/i],
		[
			'total-accounts',
			'Total Accounts',
			/all accounts in this lifecycle within the selected timeframe/i,
		],
	] as const)(
		'localizes the suggested metric %s',
		(key, name, description) => {
			const metric = {description: 'ignored', key, name: 'ignored'};

			expect(getOverviewMetricName(metric)).toBe(name);
			expect(getOverviewMetricDescription(metric)).toMatch(description);
		}
	);

	it('returns the own text of a custom metric', () => {
		const metric = {
			description: 'Inactive for 30 days.',
			name: 'Inactive Accounts',
		};

		expect(getOverviewMetricName(metric)).toBe('Inactive Accounts');
		expect(getOverviewMetricDescription(metric)).toBe(
			'Inactive for 30 days.'
		);
	});

	it('returns the own text when the key is unknown', () => {
		const metric = {
			description: 'Accounts that left.',
			key: 'churned-accounts' as never,
			name: 'Churned Accounts',
		};

		expect(getOverviewMetricName(metric)).toBe('Churned Accounts');
		expect(getOverviewMetricDescription(metric)).toBe(
			'Accounts that left.'
		);
	});
});
