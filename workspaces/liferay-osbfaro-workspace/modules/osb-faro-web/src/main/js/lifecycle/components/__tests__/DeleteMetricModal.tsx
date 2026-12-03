import * as API from 'shared/api';
import DeleteMetricModal from '../DeleteMetricModal';
import React from 'react';
import {addAlert} from 'shared/util/alerts';
import {Alert} from 'shared/types';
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
		id: 'suggested-new',
		key: 'new-accounts',
		lifecycles: [],
		name: '',
		source: OverviewMetricSource.Suggested,
	},
	{
		description: '',
		id: 'suggested-total',
		key: 'total-accounts',
		lifecycles: [],
		name: '',
		source: OverviewMetricSource.Suggested,
	},
];

const CUSTOM: IOverviewMetricDefinition[] = [
	{
		description: 'Enterprise customers',
		id: 'custom-1',
		lifecycles: [],
		name: 'Enterprise Accounts',
		source: OverviewMetricSource.Custom,
	},
	{
		description: 'No recent activity',
		id: 'custom-2',
		lifecycles: [],
		name: 'Inactive Accounts',
		source: OverviewMetricSource.Custom,
	},
];

const page = (items: IOverviewMetricDefinition[]) => ({
	items,
	lastPage: 1,
	page: 1,
	pageSize: 100,
	totalCount: items.length,
});

const fetchMock = API.overviewMetrics
	.fetchOverviewMetricsPage as unknown as jest.Mock;

const deleteMock = API.overviewMetrics
	.deleteOverviewMetric as unknown as jest.Mock;

const renderModal = () => {
	const onClose = jest.fn();
	const onDeleted = jest.fn();

	render(
		<MemoryRouter initialEntries={['/123']}>
			<Routes>
				<Route
					element={
						<DeleteMetricModal
							metric={CUSTOM[0]}
							onClose={onClose}
							onDeleted={onDeleted}
						/>
					}
					path=":groupId"
				/>
			</Routes>
		</MemoryRouter>
	);

	return {onClose, onDeleted};
};

describe('DeleteMetricModal', () => {
	beforeEach(() => {
		fetchMock.mockImplementation(({source}) =>
			Promise.resolve(
				page(
					source === OverviewMetricSource.Custom ? CUSTOM : SUGGESTED
				)
			)
		);

		deleteMock.mockImplementation(() => Promise.resolve({}));
	});

	afterEach(() => {
		(addAlert as jest.Mock).mockClear();
		deleteMock.mockReset();
		fetchMock.mockReset();
	});

	it('preselects the first option and leaves out the deleted metric', async () => {
		renderModal();

		const select = (await screen.findByLabelText(
			/replacement metric/i
		)) as HTMLSelectElement;

		expect(select.value).toBe('suggested-new');

		expect(
			screen.queryByRole('option', {name: 'Enterprise Accounts'})
		).toBeNull();
		expect(
			screen.getByRole('option', {name: 'Inactive Accounts'})
		).toBeTruthy();
	});

	it('deletes with the chosen replacement and reports it', async () => {
		const {onClose, onDeleted} = renderModal();

		const select = await screen.findByLabelText(/replacement metric/i);

		fireEvent.change(select, {target: {value: 'custom-2'}});

		fireEvent.click(screen.getByRole('button', {name: 'Delete'}));

		await waitFor(() =>
			expect(deleteMock).toHaveBeenCalledWith({
				groupId: '123',
				metricId: 'custom-1',
				replacementMetricId: 'custom-2',
			})
		);

		await waitFor(() => expect(onClose).toHaveBeenCalled());

		expect(onDeleted).toHaveBeenCalledWith('custom-1', CUSTOM[1]);

		expect(addAlert).toHaveBeenCalledWith({
			alertType: Alert.Types.Success,
			message:
				'Enterprise Accounts was deleted and replaced with Inactive Accounts.',
		});
	});

	it('keeps the modal open and shows an error when the delete fails', async () => {
		deleteMock.mockImplementation(() => Promise.reject(new Error('fail')));

		const {onClose, onDeleted} = renderModal();

		await screen.findByLabelText(/replacement metric/i);

		fireEvent.click(screen.getByRole('button', {name: 'Delete'}));

		await waitFor(() =>
			expect(addAlert).toHaveBeenCalledWith(
				expect.objectContaining({alertType: Alert.Types.Error})
			)
		);

		expect(onDeleted).not.toHaveBeenCalled();
		expect(onClose).not.toHaveBeenCalled();
	});
});
