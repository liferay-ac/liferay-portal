jest.mock('shared/util/request');

import sendRequest from 'shared/util/request';
import {
	createLifecycle,
	fetchOverviewMetricValues,
	updateLifecycleOverviewMetrics,
} from '../lifecycle';

const newLifecycle = {
	channelId: '123',
	description: 'Qualified accounts',
	groupId: '23',
	name: 'Hub',
	stages: [],
};

describe('Lifecycle metrics API', () => {
	beforeEach(() => {
		(sendRequest as jest.Mock).mockClear();
	});

	it('creates a lifecycle with the chosen metrics', () => {
		createLifecycle({
			...newLifecycle,
			overviewMetricIds: ['1', '2', '3'],
		});

		expect(sendRequest).toHaveBeenCalledWith(
			expect.objectContaining({
				data: {
					accountLifecycle: expect.objectContaining({
						overviewMetricIds: ['1', '2', '3'],
					}),
				},
				method: 'POST',
			})
		);
	});

	it('leaves the metrics out of a lifecycle created without them', () => {
		createLifecycle(newLifecycle);

		expect(
			(sendRequest as jest.Mock).mock.calls[0][0].data.accountLifecycle
		).not.toHaveProperty('overviewMetricIds');
	});

	it('saves the metrics of a lifecycle without its stages', () => {
		updateLifecycleOverviewMetrics({
			groupId: '23',
			lifecycleId: '9',
			overviewMetricIds: ['1', '2', '3'],
		});

		expect(sendRequest).toHaveBeenCalledWith({
			data: {overviewMetricIds: ['1', '2', '3']},
			method: 'PUT',
			path: 'contacts/23/account-lifecycle/9/overview-metrics',
		});
	});

	it('reads the card values filtered by country and industry', () => {
		fetchOverviewMetricValues({
			country: 'Brazil',
			groupId: '23',
			industry: 'Banking',
			lifecycleId: '9',
		});

		expect(sendRequest).toHaveBeenCalledWith({
			data: {country: 'Brazil', industry: 'Banking'},
			method: 'GET',
			path: 'contacts/23/account-lifecycle/9/overview',
		});
	});
});
