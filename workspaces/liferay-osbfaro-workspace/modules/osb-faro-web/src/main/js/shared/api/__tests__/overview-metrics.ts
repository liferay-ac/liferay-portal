jest.mock('shared/util/request');

import sendRequest from 'shared/util/request';
import {OverviewMetricSource} from 'lifecycle/utils/types';

const METRIC = {
	description: 'Accounts with annual revenue above 1,000M.',
	filterMetadata: '{}',
	filterString: '((account.annualRevenue gt 1000))',
	name: 'Big Accounts',
};

const CHANNEL_ID = '45';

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

const requestMock = sendRequest as unknown as jest.Mock & {
	clearResponseData: () => void;
	setResponseData: (data: unknown) => void;
};

const serverPage = {
	items: [
		{
			description: '',
			id: 'suggested-total-accounts',
			key: 'total-accounts',
			lifecycles: [],
			name: '',
			source: OverviewMetricSource.Suggested,
		},
		{
			description: '',
			id: 'suggested-new-accounts',
			key: 'new-accounts',
			lifecycles: [],
			name: '',
			source: OverviewMetricSource.Suggested,
		},
		{
			description: '',
			id: 'suggested-stalled-accounts',
			key: 'stalled-accounts',
			lifecycles: [],
			name: '',
			source: OverviewMetricSource.Suggested,
		},
		{
			description: 'Accounts with no activity.',
			id: '7',
			lifecycles: [],
			name: 'Stalled Prospects',
			source: OverviewMetricSource.Custom,
		},
	],
	lastPage: 1,
	page: 1,
	pageSize: 20,
	totalCount: 4,
};

describe('overview metrics API with the mock flag off', () => {
	beforeEach(() => {
		requestMock.mockClear();
	});

	afterEach(() => {
		requestMock.clearResponseData();
	});

	it('keeps every suggested metric when there is no search', async () => {
		requestMock.setResponseData(serverPage);

		const {api} = loadApi(false);

		const {items, totalCount} = await api.fetchOverviewMetricsPage({
			channelId: CHANNEL_ID,
			groupId: GROUP_ID,
			page: 1,
			pageSize: 20,
		});

		expect(items).toHaveLength(4);
		expect(totalCount).toBe(4);
	});

	it('filters the suggested metrics by their translated name', async () => {
		requestMock.setResponseData(serverPage);

		const {api} = loadApi(false);

		const {items, totalCount} = await api.fetchOverviewMetricsPage({
			channelId: CHANNEL_ID,
			groupId: GROUP_ID,
			page: 1,
			pageSize: 20,
			search: ' stalled ',
		});

		expect(items.map(({id}) => id)).toEqual([
			'suggested-stalled-accounts',
			'7',
		]);
		expect(totalCount).toBe(2);
	});

	it('leaves only the custom metrics when no suggested name matches', async () => {
		requestMock.setResponseData(serverPage);

		const {api} = loadApi(false);

		const {items, lastPage, totalCount} =
			await api.fetchOverviewMetricsPage({
				channelId: CHANNEL_ID,
				groupId: GROUP_ID,
				page: 1,
				pageSize: 20,
				search: 'prospects',
			});

		expect(items.map(({id}) => id)).toEqual(['7']);
		expect(lastPage).toBe(1);
		expect(totalCount).toBe(1);
	});

	it('requests a page of metrics sorted by name', () => {
		const {api} = loadApi(false);

		api.fetchOverviewMetricsPage({
			channelId: CHANNEL_ID,
			groupId: '23',
			page: 2,
			pageSize: 20,
		});

		expect(sendRequest).toHaveBeenCalledWith({
			data: {channelId: '45', page: 2, pageSize: 20, sort: 'name:asc'},
			method: 'GET',
			path: 'contacts/23/account-lifecycle-metric',
		});
	});

	it('narrows the page to a trimmed search and a source', async () => {
		requestMock.setResponseData(serverPage);

		const {api} = loadApi(false);

		await api.fetchOverviewMetricsPage({
			channelId: CHANNEL_ID,
			groupId: '23',
			page: 1,
			pageSize: 20,
			search: '  inactive ',
			source: OverviewMetricSource.Custom,
		});

		expect(sendRequest).toHaveBeenCalledWith(
			expect.objectContaining({
				data: {
					channelId: '45',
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

		api.createOverviewMetric(GROUP_ID, CHANNEL_ID, METRIC);

		expect(sendRequest).toHaveBeenCalledWith({
			data: {accountLifecycleMetric: METRIC},
			method: 'POST',
			path: 'contacts/23/account-lifecycle-metric?channelId=45',
		});
	});

	it('turns a taken name into a name error on create', async () => {
		requestMock.mockRejectedValueOnce(new Error('name-is-already-used'));

		const {api} = loadApi(false);

		await expect(
			api.createOverviewMetric(GROUP_ID, CHANNEL_ID, METRIC)
		).rejects.toEqual(
			expect.objectContaining({
				field: 'name',
				message: expect.stringMatching(
					/already exists with that name/i
				),
			})
		);
	});

	it('turns a taken name into a name error on update', async () => {
		requestMock.mockRejectedValueOnce(new Error('name-is-already-used'));

		const {api} = loadApi(false);

		await expect(
			api.updateOverviewMetric(GROUP_ID, {...METRIC, id: 'm1'})
		).rejects.toEqual(expect.objectContaining({field: 'name'}));
	});

	it('passes any other error through unchanged', async () => {
		const failure = Object.assign(new Error('Request error'), {
			status: 500,
		});

		requestMock.mockRejectedValueOnce(failure);

		const {api} = loadApi(false);

		await expect(
			api.createOverviewMetric(GROUP_ID, CHANNEL_ID, METRIC)
		).rejects.toBe(failure);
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
			channelId: CHANNEL_ID,
			groupId: '23',
			page: 1,
			pageSize: 20,
		});
		await api.createOverviewMetric(GROUP_ID, CHANNEL_ID, METRIC);

		expect(sendRequest).not.toHaveBeenCalled();
	});

	it('lists suggested and custom metrics', async () => {
		const {api} = loadApi(true);

		const {items, totalCount} = await api.fetchOverviewMetricsPage({
			channelId: CHANNEL_ID,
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
			channelId: CHANNEL_ID,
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
			channelId: CHANNEL_ID,
			groupId: '23',
			page: 1,
			pageSize: 20,
			search: 'stalled',
		});

		const byAuthor = await api.fetchOverviewMetricsPage({
			channelId: CHANNEL_ID,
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
				channelId: CHANNEL_ID,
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
			channelId: CHANNEL_ID,
			groupId: '23',
			page: 1,
			pageSize: 20,
			source: OverviewMetricSource.Custom,
		});

		const enterprise = items.find(
			({id}) => id === 'custom-enterprise-accounts'
		);

		expect(enterprise?.lifecycles).toEqual([
			{
				externalReferenceCode: 'mock-lifecycle-account',
				id: 'mock-lifecycle-account',
				name: 'Account Lifecycle',
			},
			{
				externalReferenceCode: 'mock-lifecycle-partner',
				id: 'mock-lifecycle-partner',
				name: 'Partner Enablement Hub',
			},
		]);
	});

	it('creates a custom metric authored by the current user', async () => {
		const {api, mock} = loadApi(true);

		const created = await api.createOverviewMetric(
			GROUP_ID,
			CHANNEL_ID,
			METRIC
		);

		expect(created).toEqual(
			expect.objectContaining({
				authorId: mock.MOCK_AUTHOR.id,
				authorName: mock.MOCK_AUTHOR.name,
				name: METRIC.name,
				source: OverviewMetricSource.Custom,
			})
		);

		const {totalCount} = await api.fetchOverviewMetricsPage({
			channelId: CHANNEL_ID,
			groupId: '23',
			page: 1,
			pageSize: 20,
		});

		expect(totalCount).toBe(8);
	});

	it('rejects a name that is already taken', async () => {
		const {api} = loadApi(true);

		await expect(
			api.createOverviewMetric(GROUP_ID, CHANNEL_ID, {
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
			api.createOverviewMetric(GROUP_ID, CHANNEL_ID, {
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
			channelId: CHANNEL_ID,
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
