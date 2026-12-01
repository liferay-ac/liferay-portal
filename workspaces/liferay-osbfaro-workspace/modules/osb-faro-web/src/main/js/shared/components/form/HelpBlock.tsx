import getCN from 'classnames';
import React from 'react';
import {ErrorMessage} from 'formik';

export const helpBlockId = (name: string) => `${name}-help`;

const HelpBlock: React.FC<React.ComponentProps<typeof ErrorMessage>> = ({
	className,
	...otherProps
}) => {
	const classes = getCN('help-block', 'form-feedback-item', className);

	return (
		<ErrorMessage
			{...otherProps}
			render={(message) => (
				<div className={classes} id={helpBlockId(otherProps.name)}>
					{message}
				</div>
			)}
		/>
	);
};

export default HelpBlock;
