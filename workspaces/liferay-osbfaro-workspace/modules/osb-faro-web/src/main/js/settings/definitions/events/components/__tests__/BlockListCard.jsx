import * as data from 'test/data';
import BlockListCard from '../BlockListCard';
import mockStore from 'test/mock-store';
import React from 'react';
import {render, screen} from '@testing-library/react';
import {mockBlockedCustomEventDefinitionsReq} from 'test/graphql-data';
import {MockedProvider} from '@apollo/client/testing';
import {Provider} from 'react-redux';
import {waitForLoadingToBeRemoved} from 'test/helpers';
import {WorkspacePage} from 'test/mock-page-context';

const mockGroupId = '23';

const Wrapper = ({children, mocks = []}) => (
	<Provider store={mockStore()}>
		<WorkspacePage groupId={mockGroupId} params={{tab: 'block-list'}}>
			<MockedProvider addTypename={false} mocks={mocks}>
				{children}
			</MockedProvider>
		</WorkspacePage>
	</Provider>
);

describe('BlockListCard', () => {
	it('should render', async () => {
		const mocks = [
			mockBlockedCustomEventDefinitionsReq(
				[
					data.mockBlockedCustomEventDefinition(0),
					data.mockBlockedCustomEventDefinition(1)
				],
				{
					keyword: '',
					page: 0,
					size: 2,
					sort: {column: 'name', type: 'ASC'}
				}
			)
		];

		const {container} = render(
			<Wrapper mocks={mocks}>
				<BlockListCard groupId={mockGroupId} />
			</Wrapper>
		);

		await waitForLoadingToBeRemoved(container);

		expect(container).toMatchSnapshot();
	});

	it('should render when the state is empty', async () => {
		const mocks = [
			mockBlockedCustomEventDefinitionsReq([], {
				keyword: '',
				page: 0,
				size: 2,
				sort: {column: 'name', type: 'ASC'}
			})
		];

		const {container} = render(
			<Wrapper mocks={mocks}>
				<BlockListCard groupId={mockGroupId} />
			</Wrapper>
		);

		await waitForLoadingToBeRemoved(container);

		expect(
			screen.getByText(/^there are no events blocked\.$/i)
		).toBeInTheDocument();

		expect(
			screen.getByText(
				/^to block events, select one from the events' table\.$/i
			)
		).toBeInTheDocument();

		expect(
			screen.getByText(
				/^access our documentation to learn how to manage custom events\.$/i
			)
		).toBeInTheDocument();
	});

});
