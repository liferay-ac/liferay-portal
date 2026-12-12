import * as mock from 'shared/api/overview-metrics-mock';
import sendRequest from 'shared/util/request';
import {buildSortString, NAME} from 'shared/util/pagination';
import {ENABLE_LIFECYCLE_METRICS_MOCK_DATA} from 'shared/util/feature-flags';
import {getOverviewMetricName} from 'lifecycle/utils/lifecycleLabels';
import {OrderByDirections} from 'shared/util/constants';
import ValidationError from 'shared/util/ValidationError';
import {OverviewMetricKey, OverviewMetricSource} from 'lifecycle/utils/types';

export interface IOverviewMetricLifecycle {
	externalReferenceCode: string;
	id: string;
	name: string;
}

export interface IOverviewMetricDefinition {
	authorId?: string | null;
	authorName?: string | null;
	createDate?: number | null;
	description: string;
	externalReferenceCode?: string;
	filterMetadata?: string | null;
	filterString?: string;
	id: string;
	key?: OverviewMetricKey;
	lifecycles: IOverviewMetricLifecycle[];
	modifiedDate?: number | null;
	name: string;
	source: OverviewMetricSource;
}

export interface IOverviewMetricDraft {
	description: string;
	filterMetadata?: string | null;
	filterString?: string;
	id?: string;
	name: string;
}

export interface IOverviewMetricsPage {
	items: IOverviewMetricDefinition[];
	lastPage: number;
	page: number;
	pageSize: number;
	totalCount: number;
}

export interface IFetchOverviewMetricsPage {
	channelId: string;
	groupId: string;
	page: number;
	pageSize: number;
	search?: string;
	source?: OverviewMetricSource;
}

export interface IDeleteOverviewMetric {
	groupId: string;
	metricId: string;
	replacementMetricId: string;
}

const buildPayload = ({
	description,
	filterMetadata,
	filterString,
	name,
}: IOverviewMetricDraft) => ({
	description: description.trim(),
	filterMetadata,
	filterString,
	name: name.trim(),
});

const NAME_IS_ALREADY_USED = 'name-is-already-used';

const getPath = (groupId: string) =>
	`contacts/${groupId}/account-lifecycle-metric`;

const toNameError = (error: Error): never => {
	if (error.message === NAME_IS_ALREADY_USED) {
		throw new ValidationError(
			'name',
			Liferay.Language.get(
				'a-metric-already-exists-with-that-name.-please-enter-a-different-name'
			)
		);
	}

	throw error;
};

const filterSuggestedMetrics = (
	page: IOverviewMetricsPage,
	search: string
): IOverviewMetricsPage => {
	const term = search.trim().toLowerCase();

	if (!term) {
		return page;
	}

	const items = page.items.filter(
		(metric) =>
			metric.source !== OverviewMetricSource.Suggested ||
			getOverviewMetricName(metric).toLowerCase().includes(term)
	);

	const totalCount = page.totalCount - (page.items.length - items.length);

	return {
		...page,
		items,
		lastPage: Math.max(1, Math.ceil(totalCount / page.pageSize)),
		totalCount,
	};
};

export const fetchOverviewMetricsPage = ({
	channelId,
	groupId,
	page,
	pageSize,
	search = '',
	source,
}: IFetchOverviewMetricsPage): Promise<IOverviewMetricsPage> => {
	const request: Promise<IOverviewMetricsPage> =
		ENABLE_LIFECYCLE_METRICS_MOCK_DATA
			? mock.fetchPage({page, pageSize, search, source})
			: sendRequest({
					data: {
						channelId,
						page,
						pageSize,
						...(search.trim() && {search: search.trim()}),
						sort: buildSortString({
							field: NAME,
							sortOrder: OrderByDirections.Ascending,
						}),
						...(source && {source}),
					},
					method: 'GET',
					path: getPath(groupId),
				});

	return request.then((metricsPage) =>
		filterSuggestedMetrics(metricsPage, search)
	);
};

export const createOverviewMetric = (
	groupId: string,
	channelId: string,
	draft: IOverviewMetricDraft
): Promise<IOverviewMetricDefinition> => {
	if (ENABLE_LIFECYCLE_METRICS_MOCK_DATA) {
		return mock.create(draft);
	}

	return sendRequest({
		data: {accountLifecycleMetric: buildPayload(draft)},
		method: 'POST',
		path: `${getPath(groupId)}?channelId=${channelId}`,
	}).catch(toNameError);
};

export const updateOverviewMetric = (
	groupId: string,
	draft: IOverviewMetricDraft & {id: string}
): Promise<IOverviewMetricDefinition> => {
	if (ENABLE_LIFECYCLE_METRICS_MOCK_DATA) {
		return mock.update(draft);
	}

	return sendRequest({
		data: {accountLifecycleMetric: buildPayload(draft)},
		method: 'PUT',
		path: `${getPath(groupId)}/${draft.id}`,
	}).catch(toNameError);
};

export const deleteOverviewMetric = ({
	groupId,
	metricId,
	replacementMetricId,
}: IDeleteOverviewMetric): Promise<unknown> => {
	if (ENABLE_LIFECYCLE_METRICS_MOCK_DATA) {
		return mock.remove(metricId, replacementMetricId);
	}

	return sendRequest({
		data: {replacementMetricId},
		method: 'DELETE',
		path: `${getPath(groupId)}/${metricId}`,
	});
};
