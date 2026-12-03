import ConditionChip from 'shared/components/condition-chip/ConditionChip';
import ConditionsPanel from '../ConditionsPanel';
import ConditionsSection from '../ConditionsSection';
import React, {useEffect} from 'react';
import {fireEvent, render, screen} from '@testing-library/react';
import {useAnnounce} from 'shared/components/condition-chip/AnnounceContext';

const Announcer = ({message}) => {
	const announce = useAnnounce();

	useEffect(() => announce(message), [announce, message]);

	return <span>{message}</span>;
};

describe('ConditionsPanel', () => {
	it('renders the title and its content', () => {
		render(
			<ConditionsPanel
				dragTypes={['stage-condition-chip']}
				title="Lifecycle Conditions"
			>
				<span>Structure</span>
			</ConditionsPanel>
		);

		expect(
			screen.getByRole('heading', {name: /lifecycle conditions/i})
		).toBeInTheDocument();
		expect(screen.getByText(/structure/i)).toBeInTheDocument();
	});

	it('announces the messages of its content', () => {
		render(
			<ConditionsPanel
				dragTypes={['stage-condition-chip']}
				title="Lifecycle Conditions"
			>
				<Announcer message="Stage 1 placed on 2 of 3" />
			</ConditionsPanel>
		);

		expect(screen.getByRole('status')).toHaveTextContent(
			/stage 1 placed/i
		);
	});

	it('renders plain condition chips without drag types', () => {
		const onSelect = jest.fn();

		const {container} = render(
			<ConditionsPanel title="Overview Metrics">
				<ConditionsSection title="Metric Cards">
					<ConditionChip
						label="Total Accounts"
						name="Metric Card 1"
						onSelect={onSelect}
						overline="Metric Card 1"
						selected
						sticker={{
							displayType: 'success',
							symbol: 'check-circle',
						}}
					/>

					<ConditionChip
						label="New Metric"
						name="Metric Card 2"
						onSelect={onSelect}
						overline="Metric Card 2"
						sticker={{
							displayType: 'warning',
							symbol: 'exclamation-circle',
						}}
					/>
				</ConditionsSection>
			</ConditionsPanel>
		);

		expect(
			screen.getByRole('heading', {name: /overview.metrics/i})
		).toBeInTheDocument();

		const firstChip = screen.getByRole('group', {name: /metric.card.1/i});
		const secondChip = screen.getByRole('group', {name: /metric.card.2/i});

		expect(firstChip).toHaveTextContent(/total.accounts/i);
		expect(firstChip).toHaveAttribute('aria-current', 'true');
		expect(secondChip).toHaveTextContent(/new.metric/i);

		expect(
			container.querySelector(
				'.sticker-success .lexicon-icon-check-circle'
			)
		).toBeInTheDocument();
		expect(
			container.querySelector(
				'.sticker-warning .lexicon-icon-exclamation-circle'
			)
		).toBeInTheDocument();

		expect(screen.queryByRole('button')).not.toBeInTheDocument();
		expect(
			container.querySelector('.condition-chip-draggable')
		).not.toBeInTheDocument();

		fireEvent.click(secondChip);

		expect(onSelect).toHaveBeenCalledTimes(1);

		fireEvent.keyDown(firstChip, {key: 'Enter'});

		expect(onSelect).toHaveBeenCalledTimes(2);
	});
});
