import {getConnectorConfig} from 'settings/components/3rd-party-connector/registry';
import {SyncedEntityCounts} from './types';

export async function fetchSyncedEntityCounts({
	groupId,
	id,
	providerType,
}: {
	groupId: string;
	id: string;
	providerType?: string;
}): Promise<SyncedEntityCounts> {
	const entries = await Promise.all(
		(getConnectorConfig(providerType)?.entities ?? []).map(
			async ({entity, fetchCount}) =>
				[entity, (await fetchCount?.({groupId, id})) ?? 0] as const
		)
	);

	return Object.fromEntries(entries);
}
