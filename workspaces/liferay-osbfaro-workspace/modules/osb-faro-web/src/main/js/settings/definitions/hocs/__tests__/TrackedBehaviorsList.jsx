import React from 'react';
import TrackedBehaviorsList from '../TrackedBehaviorsList';
import {render} from '@testing-library/react';

describe('TrackedBehaviorsList', () => {
	it('should render', () => {
		const {container} = render(<TrackedBehaviorsList authorized />);

		jest.runAllTimers();

		expect(container).toMatchSnapshot();
	});

	it('should render with disabled restrict access checkboxes if the user is not authorized', () => {
		const {container} = render(
			<TrackedBehaviorsList authorized={false} />
		);

		jest.runAllTimers();

		expect(
			container.querySelectorAll('input[type=checkbox]:disabled').length
		).toEqual(4);
	});

	it('should render the restrict access checkbbox in a checked state if the behavior has restricted access', () => {
		const {container} = render(
			<TrackedBehaviorsList authorized />
		);

		jest.runAllTimers();

		expect(
			container.querySelectorAll('input[type=checkbox]')[0].checked
		).toBeTrue();
	});
});
