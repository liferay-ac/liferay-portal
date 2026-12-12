import {IOverviewMetricDefinition} from 'shared/api/overview-metrics';
import {act, renderHook} from '@testing-library/react';
import {getDefaultOverviewMetrics} from 'lifecycle/utils/overviewMetrics';
import {OverviewMetricSource} from 'lifecycle/utils/types';
import {useOverviewMetricsEditor} from '../useOverviewMetricsEditor';

const custom: IOverviewMetricDefinition = {
	description: 'Accounts in Brazil.',
	id: '7',
	lifecycles: [],
	name: 'Brazilian Accounts',
	source: OverviewMetricSource.Custom,
};

const renderEditor = (card = 0) =>
	renderHook(() =>
		useOverviewMetricsEditor({card, slots: getDefaultOverviewMetrics()})
	);

describe('useOverviewMetricsEditor', () => {
	it('starts closed when no metrics are given', () => {
		const {result} = renderHook(() => useOverviewMetricsEditor());

		expect(result.current.isOpen).toBe(false);
	});

	it('opens on the given card', () => {
		const {result} = renderEditor(2);

		expect(result.current.selectedIndex).toBe(2);
		expect(result.current.selectedMetric).toMatchObject({
			key: 'stalled-accounts',
		});
	});

	it('opens the first unopened card instead of saving', () => {
		const {result} = renderEditor();

		let valid = true;

		act(() => {
			valid = result.current.validate();
		});

		expect(valid).toBe(false);
		expect(result.current.selectedIndex).toBe(1);
		expect(result.current.alertMessages).toEqual([]);

		act(() => {
			valid = result.current.validate();
		});

		expect(valid).toBe(false);
		expect(result.current.selectedIndex).toBe(2);

		act(() => {
			valid = result.current.validate();
		});

		expect(valid).toBe(true);
	});

	it('blocks saving an incomplete new metric and lists its errors', () => {
		const {result} = renderEditor();

		act(() => {
			result.current.select(1);
			result.current.select(2);
			result.current.createMetric();
		});

		act(() => result.current.select(0));

		expect(result.current.complete).toEqual([true, true, false]);
		expect(result.current.errorCards).toEqual([false, false, false]);
		expect(result.current.isFieldErrorVisible('overviewMetricName')).toBe(
			false
		);

		let valid = true;

		act(() => {
			valid = result.current.validate();
		});

		expect(valid).toBe(false);
		expect(result.current.selectedIndex).toBe(2);
		expect(result.current.alertCount).toBe(1);
		expect(result.current.errorCards).toEqual([false, false, true]);
		expect(result.current.isFieldErrorVisible('overviewMetricName')).toBe(
			true
		);
		expect(result.current.alertMessages).toEqual([
			expect.stringMatching(/metric.name.field.is.required/i),
			expect.stringMatching(/metric.description.field.is.required/i),
			expect.stringMatching(/at.least.one.criterion.is.required/i),
		]);

		act(() =>
			result.current.updateDraft({description: '', name: 'Inactive'})
		);

		expect(result.current.alertMessages).toHaveLength(2);

		act(() => result.current.dismissAlert());

		expect(result.current.alertMessages).toEqual([]);
		expect(result.current.errorCards).toEqual([false, false, true]);
	});

	it('blocks saving while the form reports a card as incomplete', () => {
		const {result} = renderHook(() =>
			useOverviewMetricsEditor({
				slots: [
					custom,
					getDefaultOverviewMetrics()[1],
					getDefaultOverviewMetrics()[2],
				],
			})
		);

		act(() => {
			result.current.select(1);
			result.current.select(2);
			result.current.select(0);
			result.current.setComplete(false);
		});

		let valid = true;

		act(() => {
			valid = result.current.validate();
		});

		expect(valid).toBe(false);
		expect(result.current.alertMessages).toEqual([]);
	});

	it('shows a blurred field error only on its own card', () => {
		const {result} = renderEditor();

		act(() => result.current.blurField('overviewMetricName'));

		expect(result.current.isFieldErrorVisible('overviewMetricName')).toBe(
			true
		);

		act(() => result.current.select(1));

		expect(result.current.isFieldErrorVisible('overviewMetricName')).toBe(
			false
		);
	});

	it('reports changes only when a card holds another metric', () => {
		const {result} = renderEditor();

		act(() => result.current.select(1));

		expect(result.current.changed).toBe(false);

		act(() => result.current.selectMetric(custom));

		expect(result.current.changed).toBe(true);
		expect(result.current.slots?.[1]).toBe(custom);
	});

	it('puts the replacement on every card holding a deleted metric', () => {
		const {result} = renderHook(() =>
			useOverviewMetricsEditor({
				slots: [custom, getDefaultOverviewMetrics()[1], custom],
			})
		);

		const [replacement] = getDefaultOverviewMetrics();

		act(() => result.current.replaceDeletedMetric('7', replacement));

		expect(result.current.slots?.map(({id}) => id)).toEqual([
			'suggested-total-accounts',
			'suggested-new-accounts',
			'suggested-total-accounts',
		]);
	});

	it('closes and reopens with fresh state', () => {
		const {result} = renderEditor();

		act(() => result.current.close());

		expect(result.current.isOpen).toBe(false);

		act(() =>
			result.current.open({card: 1, slots: getDefaultOverviewMetrics()})
		);

		expect(result.current.selectedIndex).toBe(1);
		expect(result.current.changed).toBe(false);
	});
});
