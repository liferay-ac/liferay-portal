jest.mock('shared/util/request');

import * as api from 'shared/api/overview-metrics';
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

describe('overview metrics API', () => {
	beforeEach(() => {
		requestMock.mockClear();
	});

	afterEach(() => {
		requestMock.clearResponseData();
	});

	it('keeps every suggested metric when there is no search', async () => {
		requestMock.setResponseData(serverPage);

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
		api.createOverviewMetric(GROUP_ID, CHANNEL_ID, METRIC);

		expect(sendRequest).toHaveBeenCalledWith({
			data: {accountLifecycleMetric: METRIC},
			method: 'POST',
			path: 'contacts/23/account-lifecycle-metric?channelId=45',
		});
	});

	it('turns a taken name into a name error on create', async () => {
		requestMock.mockRejectedValueOnce(new Error('name-is-already-used'));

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

		await expect(
			api.updateOverviewMetric(GROUP_ID, {...METRIC, id: 'm1'})
		).rejects.toEqual(expect.objectContaining({field: 'name'}));
	});

	it('passes any other error through unchanged', async () => {
		const failure = Object.assign(new Error('Request error'), {
			status: 500,
		});

		requestMock.mockRejectedValueOnce(failure);

		await expect(
			api.createOverviewMetric(GROUP_ID, CHANNEL_ID, METRIC)
		).rejects.toBe(failure);
	});

	it('updates a metric', () => {
		api.updateOverviewMetric(GROUP_ID, {...METRIC, id: 'm1'});

		expect(sendRequest).toHaveBeenCalledWith(
			expect.objectContaining({
				method: 'PUT',
				path: 'contacts/23/account-lifecycle-metric/m1',
			})
		);
	});

	it('deletes a metric with its replacement', () => {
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
