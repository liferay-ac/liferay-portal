import * as mock from 'shared/api/overview-metrics-mock';
import sendRequest from 'shared/util/request';
import {buildSortString, NAME} from 'shared/util/pagination';
import {ENABLE_LIFECYCLE_METRICS_MOCK_DATA} from 'shared/util/feature-flags';
import {OrderByDirections} from 'shared/util/constants';
import {
	IOverviewMetricDefinition,
	IOverviewMetricDraft,
	OverviewMetricSource,
} from 'lifecycle/utils/types';

export interface IOverviewMetricsPage {
	items: IOverviewMetricDefinition[];
	lastPage: number;
	page: number;
	pageSize: number;
	totalCount: number;
}

export interface IFetchOverviewMetricsPage {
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

const getPath = (groupId: string) =>
	`contacts/${groupId}/account-lifecycle-metric`;

export const fetchOverviewMetricsPage = ({
	groupId,
	page,
	pageSize,
	search = '',
	source,
}: IFetchOverviewMetricsPage): Promise<IOverviewMetricsPage> => {
	if (ENABLE_LIFECYCLE_METRICS_MOCK_DATA) {
		return mock.fetchPage({page, pageSize, search, source});
	}

	return sendRequest({
		data: {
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
};

export const createOverviewMetric = (
	groupId: string,
	draft: IOverviewMetricDraft
): Promise<IOverviewMetricDefinition> => {
	if (ENABLE_LIFECYCLE_METRICS_MOCK_DATA) {
		return mock.create(draft);
	}

	return sendRequest({
		data: {overviewMetric: buildPayload(draft)},
		method: 'POST',
		path: getPath(groupId),
	});
};

export const updateOverviewMetric = (
	groupId: string,
	draft: IOverviewMetricDraft & {id: string}
): Promise<IOverviewMetricDefinition> => {
	if (ENABLE_LIFECYCLE_METRICS_MOCK_DATA) {
		return mock.update(draft);
	}

	return sendRequest({
		data: {overviewMetric: buildPayload(draft)},
		method: 'PUT',
		path: `${getPath(groupId)}/${draft.id}`,
	});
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
