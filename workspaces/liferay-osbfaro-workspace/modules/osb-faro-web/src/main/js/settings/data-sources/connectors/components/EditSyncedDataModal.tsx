import ClayButton from '@clayui/button';
import ClayIcon from 'shared/components/Icon';
import ClayModal from '@clayui/modal';
import NoResultsDisplay from 'shared/components/NoResultsDisplay';
import React, {useState} from 'react';
import SyncedDataTree from './SyncedDataTree';
import {ClayInput} from '@clayui/form';
import {filterEntities} from '../utils/syncedDataSelection';
import {SyncedDataEntity, SyncedDataSelection} from '../utils/types';

interface IEditSyncedDataModalProps {
	entities: SyncedDataEntity[];
	initialSelection: SyncedDataSelection;
	observer: React.ComponentProps<typeof ClayModal>['observer'];
	onCancel: () => void;
	onSelect: (selection: SyncedDataSelection) => void;
}

export const EditSyncedDataModal: React.FC<IEditSyncedDataModalProps> = ({
	entities,
	initialSelection,
	observer,
	onCancel,
	onSelect,
}) => {
	const [searchTerm, setSearchTerm] = useState('');
	const [selection, setSelection] = useState(initialSelection);

	const visibleEntities = filterEntities({entities, searchTerm});

	return (
		<ClayModal observer={observer}>
			<ClayModal.Header>
				{Liferay.Language.get('edit-synced-data')}
			</ClayModal.Header>

			<ClayModal.Body scrollable>
				<ClayInput.Group className="mb-3">
					<ClayInput.GroupItem>
						<ClayInput
							aria-label={Liferay.Language.get('search')}
							insetAfter
							onChange={({target}) => setSearchTerm(target.value)}
							placeholder={Liferay.Language.get('search')}
							type="text"
							value={searchTerm}
						/>

						<ClayInput.GroupInsetItem after tag="span">
							<ClayIcon className="mx-2" symbol="search" />
						</ClayInput.GroupInsetItem>
					</ClayInput.GroupItem>
				</ClayInput.Group>

				{visibleEntities.length ? (
					<SyncedDataTree
						entities={entities}
						isSearching={!!searchTerm.trim()}
						onSelectionChange={setSelection}
						selection={selection}
						visibleEntities={visibleEntities}
					/>
				) : (
					<NoResultsDisplay
						title={Liferay.Language.get('no-results-were-found')}
					/>
				)}
			</ClayModal.Body>

			<ClayModal.Footer
				first={
					<ClayButton
						borderless
						displayType="secondary"
						onClick={() => setSelection({})}
					>
						{Liferay.Language.get('clear-all')}
					</ClayButton>
				}
				last={
					<ClayButton.Group spaced>
						<ClayButton displayType="secondary" onClick={onCancel}>
							{Liferay.Language.get('cancel')}
						</ClayButton>

						<ClayButton onClick={() => onSelect(selection)}>
							{Liferay.Language.get('select')}
						</ClayButton>
					</ClayButton.Group>
				}
			/>
		</ClayModal>
	);
};

export default EditSyncedDataModal;
