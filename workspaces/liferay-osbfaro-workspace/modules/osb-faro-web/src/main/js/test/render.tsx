import mockStore from 'test/mock-store';
import React from 'react';
import {MockedProvider, MockedResponse} from '@apollo/client/testing';
import {ChannelContext} from 'shared/context/channel';
import {mockChannelContext} from 'test/mock-channel-context';
import {Provider} from 'react-redux';
import {
	render as testingLibraryRender,
	renderHook as testingLibraryRenderHook,
	RenderHookOptions,
	RenderHookResult,
	RenderOptions,
	RenderResult,
} from '@testing-library/react';
import {Store} from 'redux';

export * from '@testing-library/react';

type ChannelContextValue = React.ContextType<typeof ChannelContext>;

interface IProviderOptions {
	addTypename?: boolean;
	apolloMocks?: ReadonlyArray<MockedResponse>;
	channel?: ChannelContextValue;
	store?: Store<unknown>;
	storeData?: unknown;
	wrapper?: RenderOptions['wrapper'];
}

export interface IRenderOptions
	extends IProviderOptions,
		Omit<RenderOptions, 'wrapper'> {}

export interface IRenderHookOptions<Props>
	extends IProviderOptions,
		Omit<RenderHookOptions<Props>, 'wrapper'> {}

function buildProviderOptions<Options extends IProviderOptions>({
	addTypename,
	apolloMocks = [],
	channel = mockChannelContext() as unknown as ChannelContextValue,
	store: storeOption,
	storeData,
	wrapper: InnerWrapper = React.Fragment,
	...options
}: Options) {
	const store: Store<unknown> = storeOption ?? mockStore(storeData);

	const Wrapper = ({children}: {children: React.ReactNode}) => (
		<Provider store={store}>
			<MockedProvider addTypename={addTypename} mocks={apolloMocks}>
				<ChannelContext.Provider value={channel}>
					<InnerWrapper>{children}</InnerWrapper>
				</ChannelContext.Provider>
			</MockedProvider>
		</Provider>
	);

	return {options: {...options, wrapper: Wrapper}, store};
}

export function render(
	ui: React.ReactElement,
	renderOptions: IRenderOptions = {}
): RenderResult & {store: Store<unknown>} {
	const {options, store} = buildProviderOptions(renderOptions);

	return {...testingLibraryRender(ui, options), store};
}

export function renderHook<Result, Props>(
	hook: (props: Props) => Result,
	renderHookOptions: IRenderHookOptions<Props> = {}
): RenderHookResult<Result, Props> & {store: Store<unknown>} {
	const {options, store} = buildProviderOptions(renderHookOptions);

	return {...testingLibraryRenderHook(hook, options), store};
}
