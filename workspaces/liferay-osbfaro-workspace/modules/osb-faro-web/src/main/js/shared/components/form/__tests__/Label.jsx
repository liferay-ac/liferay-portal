import Label from '../Label';
import React from 'react';
import {render, screen} from '@testing-library/react';

describe('Label', () => {
	it('should render', () => {
		const {container} = render(<Label />);

		expect(container).toMatchSnapshot();
	});

	it('should render as required', () => {
		const {container} = render(<Label required />);

		expect(container.querySelector('.required')).toBeTruthy();
	});

	it('should render with a popover component', () => {
		render(<Label popover={{content: 'foo bar baz', title: 'Help'}} />);

		expect(screen.getByRole('button', {name: 'Help'})).toBeInTheDocument();
	});
});
