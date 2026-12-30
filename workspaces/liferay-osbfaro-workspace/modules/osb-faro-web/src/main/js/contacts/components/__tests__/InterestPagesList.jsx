import InterestPagesList from '../InterestPagesList';
import React from 'react';
import {render, screen} from '@testing-library/react';
import {WorkspacePage} from 'test/mock-page-context';

describe('InterestPagesList', () => {
	it('should render', async () => {
		render(
			<WorkspacePage><InterestPagesList dataSourceParams={{active: true}} /></WorkspacePage>
		);

		expect(
			await screen.findByRole('row', {name: /page visited title/i})
		).toBeInTheDocument();
	});
});
