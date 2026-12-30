import mockStore, {mockStoreData} from 'test/mock-store';
import React from 'react';
import {createStore} from 'redux';
import {gql, useQuery} from '@apollo/client';
import {mockChannel} from 'test/data';
import {render, renderHook, screen, waitFor} from 'test/render';
import {useChannelContext} from 'shared/context/channel';
import {useSelector, useStore} from 'react-redux';

const NAME_QUERY = gql`
	query Name {
		name
	}
`;

const useCurrentUserId = () =>
	useSelector((state: typeof mockStoreData) =>
		state.getIn(['currentUser', 'data'])
	);

describe('render', () => {
	it('should render the wrapper inside the app providers', () => {
		render(<span />, {
			wrapper: ({children}) => (
				<>
					{useChannelContext().selectedChannel?.name}

					{children}
				</>
			),
		});

		expect(screen.getByText(mockChannel().name)).toBeInTheDocument();
	});

	it('should use the store over the store data', () => {
		const StoreState = () => <>{useSelector((state: string) => state)}</>;

		render(<StoreState />, {
			store: createStore(() => 'from the store'),
			storeData: mockStoreData,
		});

		expect(screen.getByText('from the store')).toBeInTheDocument();
	});
});

describe('renderHook', () => {
	it('should return the store the hook reads', () => {
		const {result, store} = renderHook(() => useStore());

		expect(result.current).toBe(store);
	});

	it('should build the store from storeData', () => {
		const {result} = renderHook(useCurrentUserId, {
			storeData: mockStoreData.setIn(['currentUser', 'data'], '24'),
		});

		expect(result.current).toBe('24');
	});

	it('should prefer store over storeData', () => {
		const {result} = renderHook(useCurrentUserId, {
			store: mockStore(
				mockStoreData.setIn(['currentUser', 'data'], '25')
			),
			storeData: mockStoreData.setIn(['currentUser', 'data'], '24'),
		});

		expect(result.current).toBe('25');
	});

	it('should select the mock channel unless channel says otherwise', () => {
		const {result: defaultChannel} = renderHook(() => useChannelContext());
		const {result: noChannel} = renderHook(() => useChannelContext(), {
			channel: {
				channelDispatch: jest.fn(),
				channels: [],
				selectedChannel: null,
			},
		});

		expect(defaultChannel.current.selectedChannel?.name).toBe('Channel 1');
		expect(noChannel.current.selectedChannel).toBeNull();
	});

	it('should answer queries from apolloMocks', async () => {
		const {result} = renderHook(() => useQuery(NAME_QUERY), {
			addTypename: false,
			apolloMocks: [
				{request: {query: NAME_QUERY}, result: {data: {name: 'Faro'}}},
			],
		});

		await waitFor(() =>
			expect(result.current.data).toEqual({name: 'Faro'})
		);
	});
});
