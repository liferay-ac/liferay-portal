/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

package com.liferay.osb.faro.web.internal.util;

import com.liferay.petra.string.StringBundler;
import com.liferay.portal.kernel.test.util.RandomTestUtil;
import com.liferay.portal.kernel.util.HashMapBuilder;
import com.liferay.portal.kernel.util.SetUtil;

import java.util.Arrays;
import java.util.Collections;
import java.util.Map;
import java.util.Set;

import org.junit.Assert;
import org.junit.Test;

/**
 * @author Riccardo Ferrari
 */
public class GraphQLUtilTest {

	@Test
	public void testGetChannelIds() {
		String channelId1 = String.valueOf(RandomTestUtil.randomLong());
		String channelId2 = String.valueOf(RandomTestUtil.randomLong());

		_assertChannelIds(
			Collections.singleton(channelId1),
			StringBundler.concat(
				"query q($a: String = \"", channelId1,
				"\") { ...f } fragment f on Query { page(channelId: $a) { id ",
				"} }"),
			Collections.emptyMap());
		_assertChannelIds(
			Collections.singleton(channelId2),
			StringBundler.concat(
				"query q($a: String = \"", channelId1,
				"\") { page(channelId: $a) { id } }"),
			HashMapBuilder.<String, Object>put(
				"a", channelId2
			).build());
		_assertChannelIds(
			Collections.emptySet(),
			"query q($a: String) { page(channelId: $a) { id } " +
				"site(channelId: null) { id } }",
			Collections.singletonMap("a", null));
		_assertChannelIds(
			SetUtil.fromArray(channelId1, channelId2),
			"query q($a: String, $b: String) { page(channelId: $a) { id } " +
				"site(channelId: $b) { id } }",
			HashMapBuilder.<String, Object>put(
				"a", channelId1
			).put(
				"b", channelId2
			).build());
		_assertChannelIds(
			SetUtil.fromArray(channelId1, channelId2),
			"query q($a: [String]) { page(channelId: $a) { id } }",
			HashMapBuilder.<String, Object>put(
				"a", Arrays.asList(channelId1, channelId2)
			).build());
		_assertChannelIds(
			SetUtil.fromArray(channelId1, channelId2),
			StringBundler.concat(
				"query { page(channelId: \"", channelId1,
				"\") { id } site(channelId: ", channelId2, ") { id } }"),
			null);
		_assertChannelIds(
			Collections.emptySet(),
			StringBundler.concat(
				"query { page(", RandomTestUtil.randomString(), ": \"",
				channelId1, "\") { id } }"),
			null);
	}

	@Test(expected = IllegalArgumentException.class)
	public void testGetChannelIdsWithUnsupportedValue() {
		GraphQLUtil.getChannelIds(
			"query { page(channelId: {id: \"" + RandomTestUtil.randomLong() +
				"\"}) { id } }",
			null);
	}

	private void _assertChannelIds(
		Set<String> expectedChannelIds, String query,
		Map<String, Object> variablesMap) {

		Assert.assertEquals(
			expectedChannelIds, GraphQLUtil.getChannelIds(query, variablesMap));
	}

}