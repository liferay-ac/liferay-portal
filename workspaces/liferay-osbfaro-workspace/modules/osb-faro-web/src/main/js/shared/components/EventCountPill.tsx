import ClayIcon from 'shared/components/Icon';
import ClayLabel from '@clayui/label';
import React, {FC} from 'react';
import {sub} from 'shared/util/lang';

const COUNT_LABELS: {[symbol: string]: () => string} = {
	click: () => Liferay.Language.get('x-events'),
	comments: () => Liferay.Language.get('x-touches'),
};

const EventCountPill: FC<{symbol?: string; totalEvents?: number}> = ({
	symbol = 'click',
	totalEvents,
}) =>
	totalEvents === undefined ? null : (
		<ClayLabel
			className="event-count-pill flex-shrink-0 m-0"
			displayType="secondary"
			inverse
			withClose={false}
		>
			<ClayLabel.ItemBefore>
				<ClayIcon symbol={symbol} />
			</ClayLabel.ItemBefore>

			<ClayLabel.ItemExpand>
				<span aria-hidden="true">{totalEvents}</span>

				<span className="sr-only">
					{sub((COUNT_LABELS[symbol] ?? COUNT_LABELS.click)(), [
						totalEvents,
					])}
				</span>
			</ClayLabel.ItemExpand>
		</ClayLabel>
	);

export default EventCountPill;
