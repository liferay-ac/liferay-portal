import * as API from 'shared/api';
import React from 'react';
import SelectMetricModal from '../SelectMetricModal';
import {fireEvent, render, screen, waitFor} from '@testing-library/react';
import {
	IOverviewMetricDefinition,
	OverviewMetricSource,
} from 'lifecycle/utils/types';
import {MemoryRouter, Route, Routes} from 'react-router-dom';

jest.mock('shared/api');

jest.mock('shared/util/alerts', () => ({
	addAlert: jest.fn(),
}));

const SUGGESTED: IOverviewMetricDefinition[] = [
	{
		description: '',
		id: 'suggested-total',
		key: 'total-accounts',
		lifecycles: [],
		name: '',
		source: OverviewMetricSource.Suggested,
	},
	{
		description: '',
		id: 'suggested-new',
		key: 'new-accounts',
		lifecycles: [],
		name: '',
		source: OverviewMetricSource.Suggested,
	},
];

const CUSTOM: IOverviewMetricDefinition[] = [
	{
		author: {id: 'author-1', name: 'Anneta Smith'},
		createDate: '2026-10-28T16:12:00.000Z',
		description: 'Enterprise customers',
		id: 'custom-1',
		lifecycles: [],
		name: 'Enterprise Accounts',
		source: OverviewMetricSource.Custom,
	},
];

const page = (items: IOverviewMetricDefinition[]) => ({
	items,
	lastPage: 1,
	page: 1,
	pageSize: 20,
	totalCount: items.length,
});

const fetchMock = API.overviewMetrics
	.fetchOverviewMetricsPage as unknown as jest.Mock;

const renderModal = (
	props: Partial<React.ComponentProps<typeof SelectMetricModal>> = {}
) => {
	const onClose = jest.fn();
	const onSelect = jest.fn();

	render(
		<MemoryRouter initialEntries={['/123']}>
			<Routes>
				<Route
					element={
						<SelectMetricModal
							cardNumber={2}
							currentMetricId="suggested-total"
							onClose={onClose}
							onSelect={onSelect}
							{...props}
						/>
					}
					path=":groupId"
				/>
			</Routes>
		</MemoryRouter>
	);

	return {onClose, onSelect};
};

describe('SelectMetricModal', () => {
	beforeEach(() => {
		fetchMock.mockImplementation(({search = '', source}) => {
			const items =
				source === OverviewMetricSource.Custom ? CUSTOM : SUGGESTED;

			return Promise.resolve(
				page(
					items.filter(({author, name}) =>
						`${name} ${author?.name ?? ''}`
							.toLowerCase()
							.includes(search.toLowerCase())
					)
				)
			);
		});
	});

	afterEach(() => {
		fetchMock.mockReset();
	});

	it('shows the suggested metrics and tags the current one', async () => {
		renderModal();

		expect(await screen.findByText('Total Accounts')).toBeTruthy();
		expect(screen.getByText('New Accounts')).toBeTruthy();
		expect(screen.getByText('Current')).toBeTruthy();
		expect(screen.getAllByText('Provided by Liferay')).toHaveLength(2);
		expect(
			screen.getByText(/select a metric for metric card 2/i)
		).toBeTruthy();
	});

	it('requests the custom metrics from the Custom tab', async () => {
		renderModal();

		await screen.findByText('Total Accounts');

		fireEvent.click(screen.getByRole('tab', {name: /custom metrics/i}));

		expect(await screen.findByText('Enterprise Accounts')).toBeTruthy();
		expect(screen.getByText(/2026.* by Anneta Smith/)).toBeTruthy();
		expect(fetchMock).toHaveBeenLastCalledWith(
			expect.objectContaining({source: OverviewMetricSource.Custom})
		);
	});

	it('searches by name or author', async () => {
		renderModal();

		await screen.findByText('Total Accounts');

		fireEvent.click(screen.getByRole('tab', {name: /custom metrics/i}));

		await screen.findByText('Enterprise Accounts');

		fireEvent.change(
			screen.getByPlaceholderText(/search by name or author/i),
			{
				target: {value: 'anneta'},
			}
		);

		await waitFor(() =>
			expect(fetchMock).toHaveBeenLastCalledWith(
				expect.objectContaining({
					search: 'anneta',
					source: OverviewMetricSource.Custom,
				})
			)
		);
	});

	it('shows the empty state when nothing matches', async () => {
		fetchMock.mockImplementation(() => Promise.resolve(page([])));

		renderModal();

		expect(await screen.findByText(/^no results found$/i)).toBeTruthy();
	});

	it('selects a metric with the mouse', async () => {
		const {onSelect} = renderModal();

		fireEvent.click(await screen.findByText('New Accounts'));
		fireEvent.click(screen.getByRole('button', {name: /^select$/i}));

		expect(onSelect).toHaveBeenCalledWith(SUGGESTED[1]);
	});

	it('selects a metric with the keyboard', async () => {
		const {onSelect} = renderModal();

		await screen.findByText('Total Accounts');

		const options = screen.getAllByRole('option');

		fireEvent.keyDown(options[0], {key: 'ArrowDown'});

		expect(document.activeElement).toBe(options[1]);

		fireEvent.keyDown(options[1], {key: 'Enter'});
		fireEvent.click(screen.getByRole('button', {name: /^select$/i}));

		expect(onSelect).toHaveBeenCalledWith(SUGGESTED[1]);
	});

	it('offers Delete only on custom metrics', async () => {
		renderModal();

		await screen.findByText('Total Accounts');

		expect(screen.queryByRole('button', {name: /menu/i})).toBeNull();

		fireEvent.click(screen.getByRole('tab', {name: /custom metrics/i}));

		await screen.findByText('Enterprise Accounts');

		fireEvent.click(screen.getByRole('button', {name: /menu/i}));
		fireEvent.click(await screen.findByText('Delete'));

		expect(
			await screen.findByText('Delete \u201cEnterprise Accounts\u201d?')
		).toBeTruthy();
		expect(screen.getByLabelText(/replacement metric/i)).toBeTruthy();
	});

	it('keeps the chosen metric when the tab changes', async () => {
		const {onSelect} = renderModal();

		fireEvent.click(await screen.findByText('New Accounts'));

		fireEvent.click(screen.getByRole('tab', {name: /custom metrics/i}));

		await screen.findByText('Enterprise Accounts');

		fireEvent.click(screen.getByRole('button', {name: /^select$/i}));

		expect(onSelect).toHaveBeenCalledWith(SUGGESTED[1]);
	});

	it('selects the replacement and moves the Current tag after a delete', async () => {
		const onMetricDeleted = jest.fn();

		const {onSelect} = renderModal({
			currentMetricId: 'custom-1',
			onMetricDeleted,
		});

		fireEvent.click(
			await screen.findByRole('tab', {name: /custom metrics/i})
		);

		await screen.findByText('Enterprise Accounts');

		fireEvent.click(screen.getByRole('button', {name: /menu/i}));
		fireEvent.click(await screen.findByText('Delete'));

		await screen.findByLabelText(/replacement metric/i);

		fireEvent.click(screen.getByRole('button', {name: 'Delete'}));

		await waitFor(() =>
			expect(onMetricDeleted).toHaveBeenCalledWith(
				'custom-1',
				SUGGESTED[0]
			)
		);

		fireEvent.click(screen.getByRole('tab', {name: /suggested/i}));

		expect(await screen.findByText('Current')).toBeTruthy();

		fireEvent.click(screen.getByRole('button', {name: /^select$/i}));

		expect(onSelect).toHaveBeenCalledWith(SUGGESTED[0]);
	});

	it('starts again at page 1 when the tab changes', async () => {
		fetchMock.mockImplementation(({page: requested}) =>
			Promise.resolve({
				items: SUGGESTED,
				lastPage: 2,
				page: requested,
				pageSize: 20,
				totalCount: 25,
			})
		);

		renderModal();

		await screen.findByText('Total Accounts');

		fireEvent.click(screen.getByLabelText('Go to page, 2'));

		await waitFor(() =>
			expect(fetchMock).toHaveBeenLastCalledWith(
				expect.objectContaining({
					page: 2,
					source: OverviewMetricSource.Suggested,
				})
			)
		);

		fetchMock.mockClear();

		fireEvent.click(screen.getByRole('tab', {name: /custom metrics/i}));

		await waitFor(() =>
			expect(fetchMock).toHaveBeenCalledWith(
				expect.objectContaining({
					page: 1,
					source: OverviewMetricSource.Custom,
				})
			)
		);

		expect(fetchMock).not.toHaveBeenCalledWith(
			expect.objectContaining({
				page: 2,
				source: OverviewMetricSource.Custom,
			})
		);
	});

	it('shows an error with a reload action', async () => {
		fetchMock.mockImplementation(() => Promise.reject(new Error('fail')));

		renderModal();

		expect(
			await screen.findByText(/unexpected error occurred/i)
		).toBeTruthy();
	});
});
