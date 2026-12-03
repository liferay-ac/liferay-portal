jest.mock('shared/util/request');

import sendRequest from 'shared/util/request';
import {OverviewMetricSource} from 'lifecycle/utils/types';

const METRIC = {
	description: 'Accounts with annual revenue above 1,000M.',
	filterMetadata: '{}',
	filterString: '((account.annualRevenue gt 1000))',
	name: 'Big Accounts',
};

const GROUP_ID = '23';

const loadApi = (mockDataEnabled: boolean) => {
	let api!: typeof import('shared/api/overview-metrics');
	let mock!: typeof import('shared/api/overview-metrics-mock');

	jest.isolateModules(() => {
		jest.doMock('shared/util/feature-flags', () => ({
			ENABLE_LIFECYCLE_METRICS_MOCK_DATA: mockDataEnabled,
		}));

		api = require('shared/api/overview-metrics');
		mock = require('shared/api/overview-metrics-mock');
	});

	return {api, mock};
};

describe('overview metrics API with the mock flag off', () => {
	beforeEach(() => {
		(sendRequest as jest.Mock).mockClear();
	});

	it('requests a page of metrics sorted by name', () => {
		const {api} = loadApi(false);

		api.fetchOverviewMetricsPage({groupId: '23', page: 2, pageSize: 20});

		expect(sendRequest).toHaveBeenCalledWith({
			data: {page: 2, pageSize: 20, sort: 'name:asc'},
			method: 'GET',
			path: 'contacts/23/account-lifecycle-metric',
		});
	});

	it('narrows the page to a trimmed search and a source', () => {
		const {api} = loadApi(false);

		api.fetchOverviewMetricsPage({
			groupId: '23',
			page: 1,
			pageSize: 20,
			search: '  inactive ',
			source: OverviewMetricSource.Custom,
		});

		expect(sendRequest).toHaveBeenCalledWith(
			expect.objectContaining({
				data: {
					page: 1,
					pageSize: 20,
					search: 'inactive',
					sort: 'name:asc',
					source: 'custom',
				},
			})
		);
	});

	it('creates a metric', () => {
		const {api} = loadApi(false);

		api.createOverviewMetric(GROUP_ID, METRIC);

		expect(sendRequest).toHaveBeenCalledWith({
			data: {overviewMetric: METRIC},
			method: 'POST',
			path: 'contacts/23/account-lifecycle-metric',
		});
	});

	it('updates a metric', () => {
		const {api} = loadApi(false);

		api.updateOverviewMetric(GROUP_ID, {...METRIC, id: 'm1'});

		expect(sendRequest).toHaveBeenCalledWith(
			expect.objectContaining({
				method: 'PUT',
				path: 'contacts/23/account-lifecycle-metric/m1',
			})
		);
	});

	it('deletes a metric with its replacement', () => {
		const {api} = loadApi(false);

		api.deleteOverviewMetric({
			groupId: '23',
			metricId: 'm1',
			replacementMetricId: 'm2',
		});

		expect(sendRequest).toHaveBeenCalledWith({
			data: {replacementMetricId: 'm2'},
			method: 'DELETE',
			path: 'contacts/23/account-lifecycle-metric/m1',
		});
	});
});

describe('overview metrics API with the mock flag on', () => {
	beforeEach(() => {
		(sendRequest as jest.Mock).mockClear();
	});

	it('never calls the server', async () => {
		const {api} = loadApi(true);

		await api.fetchOverviewMetricsPage({
			groupId: '23',
			page: 1,
			pageSize: 20,
		});
		await api.createOverviewMetric(GROUP_ID, METRIC);

		expect(sendRequest).not.toHaveBeenCalled();
	});

	it('lists suggested and custom metrics', async () => {
		const {api} = loadApi(true);

		const {items, totalCount} = await api.fetchOverviewMetricsPage({
			groupId: '23',
			page: 1,
			pageSize: 20,
		});

		expect(totalCount).toBe(7);
		expect(items.map(({source}) => source).sort()).toEqual([
			'custom',
			'custom',
			'custom',
			'custom',
			'suggested',
			'suggested',
			'suggested',
		]);
	});

	it('filters by source', async () => {
		const {api} = loadApi(true);

		const {items} = await api.fetchOverviewMetricsPage({
			groupId: '23',
			page: 1,
			pageSize: 20,
			source: OverviewMetricSource.Suggested,
		});

		expect(items.map(({key}) => key).sort()).toEqual([
			'new-accounts',
			'stalled-accounts',
			'total-accounts',
		]);
	});

	it('searches by name and by author', async () => {
		const {api} = loadApi(true);

		const byName = await api.fetchOverviewMetricsPage({
			groupId: '23',
			page: 1,
			pageSize: 20,
			search: 'stalled',
		});

		const byAuthor = await api.fetchOverviewMetricsPage({
			groupId: '23',
			page: 1,
			pageSize: 20,
			search: 'joe',
		});

		expect(byName.items.map(({key}) => key)).toEqual(['stalled-accounts']);
		expect(byAuthor.items.map(({id}) => id)).toEqual([
			'custom-inactive-accounts',
		]);
	});

	it('pages the list', async () => {
		const {api} = loadApi(true);

		const {items, lastPage, totalCount} =
			await api.fetchOverviewMetricsPage({
				groupId: '23',
				page: 99,
				pageSize: 3,
			});

		expect(totalCount).toBe(7);
		expect(lastPage).toBe(3);
		expect(items).toHaveLength(1);
	});

	it('lists the lifecycles that use a custom metric', async () => {
		const {api} = loadApi(true);

		const {items} = await api.fetchOverviewMetricsPage({
			groupId: '23',
			page: 1,
			pageSize: 20,
			source: OverviewMetricSource.Custom,
		});

		const enterprise = items.find(
			({id}) => id === 'custom-enterprise-accounts'
		);

		expect(enterprise?.lifecycles).toEqual([
			{id: 'mock-lifecycle-account', name: 'Account Lifecycle'},
			{id: 'mock-lifecycle-partner', name: 'Partner Enablement Hub'},
		]);
	});

	it('creates a custom metric authored by the current user', async () => {
		const {api, mock} = loadApi(true);

		const created = await api.createOverviewMetric(GROUP_ID, METRIC);

		expect(created).toEqual(
			expect.objectContaining({
				author: mock.MOCK_AUTHOR,
				name: METRIC.name,
				source: OverviewMetricSource.Custom,
			})
		);

		const {totalCount} = await api.fetchOverviewMetricsPage({
			groupId: '23',
			page: 1,
			pageSize: 20,
		});

		expect(totalCount).toBe(8);
	});

	it('rejects a name that is already taken', async () => {
		const {api} = loadApi(true);

		await expect(
			api.createOverviewMetric(GROUP_ID, {
				...METRIC,
				name: ' enterprise accounts ',
			})
		).rejects.toEqual(
			expect.objectContaining({
				field: 'name',
				message: expect.stringMatching(
					/already exists with that name/i
				),
			})
		);
	});

	it('rejects a name taken by a suggested metric', async () => {
		const {api} = loadApi(true);

		await expect(
			api.createOverviewMetric(GROUP_ID, {
				...METRIC,
				name: 'Total Accounts',
			})
		).rejects.toEqual(expect.objectContaining({field: 'name'}));
	});

	it('updates a custom metric and keeps its own name valid', async () => {
		const {api} = loadApi(true);

		const updated = await api.updateOverviewMetric(GROUP_ID, {
			...METRIC,
			id: 'custom-enterprise-accounts',
			name: 'Enterprise Accounts',
		});

		expect(updated.description).toBe(METRIC.description);
	});

	it('rejects updating a name used by another metric', async () => {
		const {api} = loadApi(true);

		await expect(
			api.updateOverviewMetric(GROUP_ID, {
				...METRIC,
				id: 'custom-enterprise-accounts',
				name: 'Inactive Accounts',
			})
		).rejects.toEqual(expect.objectContaining({field: 'name'}));
	});

	it('replaces a deleted metric on every card with the chosen one', async () => {
		const {api, mock} = loadApi(true);

		await api.deleteOverviewMetric({
			groupId: '23',
			metricId: 'custom-enterprise-accounts',
			replacementMetricId: 'custom-inactive-accounts',
		});

		expect(mock.getMockLifecycles().map(({slots}) => slots)).toEqual([
			[
				'custom-inactive-accounts',
				'suggested-new-accounts',
				'custom-inactive-accounts',
			],
			[
				'suggested-total-accounts',
				'custom-inactive-accounts',
				'suggested-stalled-accounts',
			],
		]);
	});

	it('removes the deleted metric from the library', async () => {
		const {api} = loadApi(true);

		await api.deleteOverviewMetric({
			groupId: '23',
			metricId: 'custom-enterprise-accounts',
			replacementMetricId: 'suggested-total-accounts',
		});

		const {items} = await api.fetchOverviewMetricsPage({
			groupId: '23',
			page: 1,
			pageSize: 20,
			source: OverviewMetricSource.Custom,
		});

		expect(items.map(({id}) => id)).toEqual([
			'custom-at-risk-accounts',
			'custom-inactive-accounts',
			'custom-net-new-pipeline-generated',
		]);
	});

	it('changes nothing when the delete is rejected', async () => {
		const {api, mock} = loadApi(true);

		const before = mock.getMockLifecycles();

		await expect(
			api.deleteOverviewMetric({
				groupId: '23',
				metricId: 'custom-enterprise-accounts',
				replacementMetricId: 'custom-enterprise-accounts',
			})
		).rejects.toThrow();

		await expect(
			api.deleteOverviewMetric({
				groupId: '23',
				metricId: 'suggested-total-accounts',
				replacementMetricId: 'suggested-new-accounts',
			})
		).rejects.toThrow();

		expect(mock.getMockLifecycles()).toEqual(before);
	});
});
