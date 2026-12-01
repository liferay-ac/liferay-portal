import ClayLoadingIndicator from '@clayui/loading-indicator';
import getCN from 'classnames';
import React from 'react';

export enum Align {
	Left = 'left',
	Right = 'right',
}

const inlineClassName = {
	[Align.Left]: 'mr-2',
	[Align.Right]: 'ml-2',
};

export interface ILoadingProps extends React.HTMLAttributes<HTMLElement> {
	center?: boolean;
	align?: Align;
	overlay?: boolean;
	spacer?: boolean;
}

// Clay always renders the indicator aria-hidden, which would silence the status.

const statusProps = () => ({
	'aria-hidden': undefined,
	'aria-live': 'polite' as const,
	children: (
		<span className="sr-only">{Liferay.Language.get('loading')}</span>
	),
	role: 'status',
});

const Loading: React.FC<ILoadingProps> = ({
	align,
	center = true,
	className,
	overlay = false,
	spacer = false,
}) => {
	if (align) {
		return (
			<ClayLoadingIndicator
				{...statusProps()}
				className={getCN(
					className,
					'loading-root',
					'd-inline-block',
					inlineClassName[align]
				)}
			/>
		);
	}

	if (overlay) {
		return (
			<div className={getCN(className, 'loading-root', {overlay})}>
				<ClayLoadingIndicator
					{...statusProps()}
					className={getCN('loading-root', {
						center,
					})}
				/>
			</div>
		);
	}

	if (spacer) {
		return (
			<ClayLoadingIndicator
				{...statusProps()}
				className={getCN(className, 'loading-root', {
					spacer,
				})}
			/>
		);
	}

	return (
		<ClayLoadingIndicator
			{...statusProps()}
			className={getCN(className, 'loading-root', {
				center,
			})}
		/>
	);
};

export default Loading;
