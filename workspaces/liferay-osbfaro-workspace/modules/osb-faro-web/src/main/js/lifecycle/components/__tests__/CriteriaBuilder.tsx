import CriteriaBuilder from '../CriteriaBuilder';
import React from 'react';
import {
	createStageCondition,
	ICriteria,
	MatchLogic,
} from 'lifecycle/utils/stageConfiguration';
import {fireEvent, render, screen} from '@testing-library/react';

const renderBuilder = (value: ICriteria) => {
	const onChange = jest.fn();

	render(
		<CriteriaBuilder
			addLabel="Add Criterion"
			matchLabel="{0} of these criteria are met."
			onChange={onChange}
			value={value}
		/>
	);

	return {onChange};
};

const buildCriteria = (
	count: number,
	matchLogic = MatchLogic.All
): ICriteria => ({
	conditions: Array.from({length: count}, () => createStageCondition()),
	matchLogic,
});

describe('CriteriaBuilder', () => {
	it('shows the match sentence with the current match logic', () => {
		renderBuilder(buildCriteria(2, MatchLogic.Any));

		expect(screen.getByText(/of these criteria are met/i)).toBeTruthy();
		expect(screen.getByLabelText(/match.logic/i).textContent).toMatch(
			/any/i
		);
	});

	it('disables the match logic with a single criterion', () => {
		renderBuilder(buildCriteria(1));

		expect(screen.getByLabelText(/match.logic/i)).toBeDisabled();
	});

	it('enables the match logic with several criteria', () => {
		renderBuilder(buildCriteria(2));

		expect(screen.getByLabelText(/match.logic/i)).toBeEnabled();
	});

	it('shows the connector between criteria for the match logic', () => {
		const {rerender} = render(
			<CriteriaBuilder
				addLabel="Add Criterion"
				matchLabel="{0} of these criteria are met."
				onChange={jest.fn()}
				value={buildCriteria(2, MatchLogic.All)}
			/>
		);

		expect(screen.getByText('And')).toBeTruthy();

		rerender(
			<CriteriaBuilder
				addLabel="Add Criterion"
				matchLabel="{0} of these criteria are met."
				onChange={jest.fn()}
				value={buildCriteria(2, MatchLogic.Any)}
			/>
		);

		expect(screen.getByText('Or')).toBeTruthy();
	});

	it('adds a criterion', () => {
		const value = buildCriteria(1);

		const {onChange} = renderBuilder(value);

		fireEvent.click(screen.getByRole('button', {name: /add criterion/i}));

		const [next] = onChange.mock.calls[0];

		expect(next.conditions).toHaveLength(2);
		expect(next.conditions[0]).toBe(value.conditions[0]);
		expect(next.matchLogic).toBe(MatchLogic.All);
	});

	it('does not offer to remove the first criterion', () => {
		renderBuilder(buildCriteria(1));

		expect(screen.queryByRole('button', {name: /remove/i})).toBeNull();
	});

	it('removes a criterion other than the first', () => {
		const value = buildCriteria(3);

		const {onChange} = renderBuilder(value);

		fireEvent.click(screen.getAllByRole('button', {name: /remove/i})[0]);

		const [next] = onChange.mock.calls[0];

		expect(next.conditions).toEqual([
			value.conditions[0],
			value.conditions[2],
		]);
	});

	it('offers the value options of a field as a picker', () => {
		const onChange = jest.fn();

		render(
			<CriteriaBuilder
				addLabel="Add Criterion"
				fieldValueOptions={{stage: ['Prospect', 'Customer']}}
				matchLabel="{0} of these criteria are met."
				onChange={onChange}
				value={{
					conditions: [
						{
							...createStageCondition(),
							conditionValue: 'Customer',
							field: 'stage',
							fieldDataCategory: 'Text',
							fieldDataType: 'STRING',
							operator: 'is',
						},
					],
					matchLogic: MatchLogic.All,
				}}
			/>
		);

		expect(
			screen.getByLabelText(/value for condition 1/i).textContent
		).toBe('Customer');
		expect(screen.queryByRole('textbox')).toBeNull();
	});
});
