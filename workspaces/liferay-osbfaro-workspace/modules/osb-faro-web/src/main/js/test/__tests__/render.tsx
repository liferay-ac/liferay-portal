import React from 'react';
import {createStore} from 'redux';
import {mockStoreData} from 'test/mock-store';
import {render, screen} from 'test/render';
import {useSelector} from 'react-redux';

describe('render', () => {
	it('should use the store over the store data', () => {
		const StoreState = () => <>{useSelector((state: string) => state)}</>;

		render(<StoreState />, {
			store: createStore(() => 'from the store'),
			storeData: mockStoreData,
		});

		expect(screen.getByText('from the store')).toBeInTheDocument();
	});
});
