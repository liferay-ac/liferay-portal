import * as API from 'shared/api';
import React from 'react';
import {
	ActionType,
	UnassignedSegmentsContext,
} from 'shared/context/unassignedSegments';
import {renderHook, waitFor} from 'test/render';
import {useUnassignedSegmentsModal} from 'shared/hooks/useUnassignedSegmentsModal';

jest.mock(
	'shared/components/modals/unassigned-segments-modal',
	() =>
		({groupId}) => <div data-testid="unassigned-modal">{groupId}</div>
);

const SEGMENTS = [{id: '1', name: 'Unassigned Segment'}];

const renderUseUnassignedSegmentsModal = (unassignedSegmentsDispatch) =>
	renderHook(() => useUnassignedSegmentsModal({groupId: '23'}), {
		wrapper: ({children}) => (
			<UnassignedSegmentsContext.Provider
				value={{
					unassignedSegments: [],
					unassignedSegmentsDispatch,
				}}
			>
				{children}
			</UnassignedSegmentsContext.Provider>
		),
	});

describe('useUnassignedSegmentsModal', () => {
	beforeEach(() => {
		jest.clearAllMocks();

		API.individualSegment.searchUnassigned.mockReturnValue(
			Promise.resolve({items: SEGMENTS, total: SEGMENTS.length})
		);
	});

	it('shares the unassigned segments through their context', async () => {
		const unassignedSegmentsDispatch = jest.fn();

		renderUseUnassignedSegmentsModal(unassignedSegmentsDispatch);

		await waitFor(() =>
			expect(unassignedSegmentsDispatch).toHaveBeenCalledWith({
				payload: SEGMENTS,
				type: ActionType.setSegments,
			})
		);
	});

	it('returns the unassigned segments modal when the user has not seen it', async () => {
		API.preferences.fetchUpgradeModalSeen.mockReturnValueOnce(
			Promise.resolve(false)
		);

		const {result} = renderUseUnassignedSegmentsModal(jest.fn());

		await waitFor(() => expect(result.current).not.toBeNull());

		expect(result.current.props.groupId).toBe('23');
	});

	it('does not return the unassigned segments modal when the user has seen it', async () => {
		API.preferences.fetchUpgradeModalSeen.mockReturnValueOnce(
			Promise.resolve(true)
		);

		const unassignedSegmentsDispatch = jest.fn();

		const {result} = renderUseUnassignedSegmentsModal(
			unassignedSegmentsDispatch
		);

		await waitFor(() =>
			expect(unassignedSegmentsDispatch).toHaveBeenCalled()
		);

		expect(result.current).toBeNull();
	});
});
