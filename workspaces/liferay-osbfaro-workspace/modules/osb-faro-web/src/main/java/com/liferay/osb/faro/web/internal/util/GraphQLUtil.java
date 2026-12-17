/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

package com.liferay.osb.faro.web.internal.util;

import graphql.language.Argument;
import graphql.language.ArrayValue;
import graphql.language.IntValue;
import graphql.language.Node;
import graphql.language.NullValue;
import graphql.language.StringValue;
import graphql.language.Value;
import graphql.language.VariableDefinition;
import graphql.language.VariableReference;

import graphql.parser.Parser;

import java.util.ArrayList;
import java.util.Collection;
import java.util.Collections;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * @author Riccardo Ferrari
 */
public class GraphQLUtil {

	public static Set<String> getChannelIds(
		String query, Map<String, Object> variablesMap) {

		List<Argument> arguments = new ArrayList<>();
		Map<String, List<Value<?>>> defaultValuesMap = new HashMap<>();

		_collect(arguments, defaultValuesMap, Parser.parse(query));

		Set<String> channelIds = new HashSet<>();

		for (Argument argument : arguments) {
			_addChannelIds(
				channelIds, defaultValuesMap, argument.getValue(),
				variablesMap);
		}

		return channelIds;
	}

	private static void _addChannelIds(
		Set<String> channelIds, Map<String, List<Value<?>>> defaultValuesMap,
		Value<?> value, Map<String, Object> variablesMap) {

		if (value instanceof ArrayValue) {
			ArrayValue arrayValue = (ArrayValue)value;

			for (Value<?> curValue : arrayValue.getValues()) {
				_addChannelIds(
					channelIds, defaultValuesMap, curValue, variablesMap);
			}
		}
		else if (value instanceof IntValue) {
			IntValue intValue = (IntValue)value;

			channelIds.add(String.valueOf(intValue.getValue()));
		}
		else if (value instanceof StringValue) {
			StringValue stringValue = (StringValue)value;

			channelIds.add(stringValue.getValue());
		}
		else if (value instanceof VariableReference) {
			VariableReference variableReference = (VariableReference)value;

			String name = variableReference.getName();

			if ((variablesMap != null) && variablesMap.containsKey(name)) {
				_addChannelIds(channelIds, variablesMap.get(name));

				return;
			}

			for (Value<?> defaultValue :
					defaultValuesMap.getOrDefault(
						name, Collections.emptyList())) {

				_addChannelIds(
					channelIds, defaultValuesMap, defaultValue, variablesMap);
			}
		}
		else if (!(value instanceof NullValue)) {
			throw new IllegalArgumentException(
				"Unsupported channel ID value " + value);
		}
	}

	private static void _addChannelIds(Set<String> channelIds, Object value) {
		if (value == null) {
			return;
		}

		if (value instanceof Collection) {
			for (Object curValue : (Collection<?>)value) {
				_addChannelIds(channelIds, curValue);
			}

			return;
		}

		channelIds.add(String.valueOf(value));
	}

	private static void _collect(
		List<Argument> arguments, Map<String, List<Value<?>>> defaultValuesMap,
		Node<?> node) {

		if (node instanceof Argument) {
			Argument argument = (Argument)node;

			if (_CHANNEL_ID.equals(argument.getName())) {
				arguments.add(argument);
			}
		}
		else if (node instanceof VariableDefinition) {
			VariableDefinition variableDefinition = (VariableDefinition)node;

			if (variableDefinition.getDefaultValue() != null) {
				List<Value<?>> defaultValues = defaultValuesMap.computeIfAbsent(
					variableDefinition.getName(), key -> new ArrayList<>());

				defaultValues.add(variableDefinition.getDefaultValue());
			}
		}

		for (Node<?> childNode : node.getChildren()) {
			_collect(arguments, defaultValuesMap, childNode);
		}
	}

	private static final String _CHANNEL_ID = "channelId";

}