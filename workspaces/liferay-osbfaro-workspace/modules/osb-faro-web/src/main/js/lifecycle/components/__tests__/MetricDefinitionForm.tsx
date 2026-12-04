import * as API from 'shared/api';
import MetricDefinitionForm from '../MetricDefinitionForm';
import React from 'react';
import {createMetricDraft, MetricFormValue} from 'lifecycle/utils/metricForm';
import {fireEvent, render, screen, waitFor} from '@testing-library/react';
import {LIFECYCLE_METRIC_DESCRIPTION_MAX_LENGTH} from 'lifecycle/utils/constants';
import {MemoryRouter, Route, Routes} from 'react-router-dom';
import {OverviewMetricSource} from 'lifecycle/utils/types';

jest.mock('shared/api');

jest.mock('shared/util/alerts', () => ({
	addAlert: jest.fn(),
}));

const fetchMock = API.overviewMetrics
	.fetchOverviewMetricsPage as unknown as jest.Mock;

const emptyPage = (items: unknown[] = []) => ({
	items,
	lastPage: 1,
	page: 1,
	pageSize: 100,
	totalCount: items.length,
});

const renderForm = (
	metric: MetricFormValue = createMetricDraft(),
	props: Partial<React.ComponentProps<typeof MetricDefinitionForm>> = {}
) => {
	const onChange = jest.fn();
	const onCompletenessChange = jest.fn();

	render(
		<MemoryRouter initialEntries={['/123']}>
			<Routes>
				<Route
					element={
						<MetricDefinitionForm
							metric={metric}
							onChange={onChange}
							onCompletenessChange={onCompletenessChange}
							stages={['Prospect', 'Customer']}
							{...props}
						/>
					}
					path=":groupId"
				/>
			</Routes>
		</MemoryRouter>
	);

	return {onChange, onCompletenessChange};
};

describe('MetricDefinitionForm', () => {
	beforeEach(() => {
		fetchMock.mockImplementation(() => Promise.resolve(emptyPage()));
	});

	afterEach(() => {
		fetchMock.mockReset();
	});

	it('reports an incomplete metric', () => {
		const {onCompletenessChange} = renderForm();

		expect(onCompletenessChange).toHaveBeenCalledWith(false);
	});

	it('updates the description', () => {
		const {onChange} = renderForm();

		fireEvent.change(screen.getByRole('textbox', {name: /description/i}), {
			target: {value: 'Text'},
		});

		expect(onChange).toHaveBeenCalledWith(
			expect.objectContaining({description: 'Text'})
		);
	});

	it('limits the description to 150 characters', () => {
		renderForm();

		expect(LIFECYCLE_METRIC_DESCRIPTION_MAX_LENGTH).toBe(150);

		expect(
			screen
				.getByRole('textbox', {name: /description/i})
				.getAttribute('maxlength')
		).toBe('150');
	});

	it('shows the name error from the server', () => {
		renderForm(createMetricDraft(), {nameError: 'Name already taken'});

		expect(screen.getByText('Name already taken')).toBeTruthy();
	});

	it('shows required errors once the field is visited', () => {
		renderForm(createMetricDraft(), {isFieldErrorVisible: () => true});

		expect(screen.getByText(/description field is required/i)).toBeTruthy();
	});

	it('adds a criterion and writes the filter into the metric', () => {
		const {onChange} = renderForm();

		fireEvent.click(screen.getByRole('button', {name: /add criterion/i}));

		const {filterMetadata} = onChange.mock.calls[0][0];

		expect(JSON.parse(filterMetadata).conditions).toHaveLength(2);
	});

	it('reports a taken name as an incomplete metric', async () => {
		fetchMock.mockImplementation(() =>
			Promise.resolve(
				emptyPage([
					{
						description: 'Existing',
						id: 'custom-2',
						lifecycles: [],
						name: 'Enterprise',
						source: OverviewMetricSource.Custom,
					},
				])
			)
		);

		renderForm({
			...createMetricDraft(),
			id: 'custom-1',
			name: 'enterprise',
		});

		expect(
			await screen.findByText(/a metric already exists with that name/i)
		).toBeTruthy();
	});

	it('does not treat the metric itself as a duplicate', async () => {
		fetchMock.mockImplementation(() =>
			Promise.resolve(
				emptyPage([
					{
						description: 'Existing',
						id: 'custom-1',
						lifecycles: [],
						name: 'Enterprise',
						source: OverviewMetricSource.Custom,
					},
				])
			)
		);

		renderForm({
			...createMetricDraft(),
			id: 'custom-1',
			name: 'Enterprise',
		});

		await waitFor(() => expect(fetchMock).toHaveBeenCalled());

		expect(screen.queryByText(/a metric already exists/i)).toBeNull();
	});

	it('does not warn when the metric is not shared', () => {
		renderForm();

		expect(screen.queryByText(/changes apply to all/i)).toBeNull();
	});

	it('lists the other lifecycles and saves as a new metric', () => {
		const {onChange} = renderForm(
			{
				...createMetricDraft(),
				id: 'custom-1',
				lifecycles: [
					{id: 'current', name: 'Current Lifecycle'},
					{id: 'other', name: 'Partner Lifecycle'},
				],
				name: 'Enterprise',
			},
			{lifecycleId: 'current'}
		);

		expect(screen.getByText(/also used in Partner Lifecycle/)).toBeTruthy();
		expect(screen.queryByText(/Current Lifecycle/)).toBeNull();

		fireEvent.click(
			screen.getByRole('button', {name: /save as a new metric/i})
		);

		expect(onChange).toHaveBeenCalledWith(
			expect.objectContaining({id: undefined, name: 'Enterprise (1)'})
		);
	});
});
