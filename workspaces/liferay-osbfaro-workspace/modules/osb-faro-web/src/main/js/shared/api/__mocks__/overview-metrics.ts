export const createOverviewMetric = jest.fn(() =>
	Promise.resolve({
		description: '',
		id: 'custom-1',
		lifecycles: [],
		name: '',
		source: 'custom',
	})
);

export const deleteOverviewMetric = jest.fn(() => Promise.resolve({}));

export const fetchOverviewMetricsPage = jest.fn(() =>
	Promise.resolve({
		items: [],
		lastPage: 1,
		page: 1,
		pageSize: 20,
		totalCount: 0,
	})
);

export const updateOverviewMetric = jest.fn(() =>
	Promise.resolve({
		description: '',
		id: 'custom-1',
		lifecycles: [],
		name: '',
		source: 'custom',
	})
);
