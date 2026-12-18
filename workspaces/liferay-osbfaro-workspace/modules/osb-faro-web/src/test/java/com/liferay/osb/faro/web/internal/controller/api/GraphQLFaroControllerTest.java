/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

package com.liferay.osb.faro.web.internal.controller.api;

import com.liferay.osb.faro.model.FaroChannel;
import com.liferay.osb.faro.model.FaroProject;
import com.liferay.osb.faro.service.FaroChannelLocalService;
import com.liferay.osb.faro.service.FaroProjectLocalService;
import com.liferay.osb.faro.util.FaroPermissionChecker;
import com.liferay.osb.faro.util.FaroPropsValues;
import com.liferay.osb.faro.web.internal.context.GroupInfo;
import com.liferay.portal.json.JSONFactoryImpl;
import com.liferay.portal.kernel.json.JSONFactoryUtil;
import com.liferay.portal.kernel.json.JSONUtil;
import com.liferay.portal.kernel.test.ReflectionTestUtil;
import com.liferay.portal.kernel.test.util.RandomTestUtil;

import jakarta.ws.rs.WebApplicationException;
import jakarta.ws.rs.core.Response;

import org.junit.After;
import org.junit.Assert;
import org.junit.Before;
import org.junit.Test;

import org.mockito.Mock;
import org.mockito.MockedStatic;
import org.mockito.Mockito;
import org.mockito.MockitoAnnotations;

import org.springframework.test.util.ReflectionTestUtils;

/**
 * @author Riccardo Ferrari
 */
public class GraphQLFaroControllerTest {

	@Before
	public void setUp() throws Exception {
		MockitoAnnotations.openMocks(this);

		JSONFactoryUtil jsonFactoryUtil = new JSONFactoryUtil();

		jsonFactoryUtil.setJSONFactory(new JSONFactoryImpl());

		ReflectionTestUtil.setFieldValue(
			FaroPropsValues.class, "GRAPHQL_API_ENABLED", true);

		ReflectionTestUtils.setField(
			_graphQLFaroController, "_faroChannelLocalService",
			_faroChannelLocalService);

		ReflectionTestUtils.setField(
			_graphQLFaroController, "faroProjectLocalService",
			_faroProjectLocalService);

		Mockito.when(
			_faroProject.getGroupId()
		).thenReturn(
			_GROUP_ID
		);

		Mockito.when(
			_faroProjectLocalService.getFaroProjectByGroupId(_GROUP_ID)
		).thenReturn(
			_faroProject
		);

		Mockito.when(
			_groupInfo.getGroupId()
		).thenReturn(
			_GROUP_ID
		);
	}

	@After
	public void tearDown() {
		ReflectionTestUtil.setFieldValue(
			FaroPropsValues.class, "GRAPHQL_API_ENABLED", false);
	}

	@Test
	public void testPost() throws Exception {
		String channelId = String.valueOf(RandomTestUtil.randomLong());
		FaroChannel faroChannel = Mockito.mock(FaroChannel.class);

		Mockito.when(
			_faroChannelLocalService.fetchFaroChannel(channelId, _GROUP_ID)
		).thenReturn(
			faroChannel
		);

		try (MockedStatic<FaroPermissionChecker>
				faroPermissionCheckerMockedStatic = Mockito.mockStatic(
					FaroPermissionChecker.class)) {

			faroPermissionCheckerMockedStatic.when(
				() -> FaroPermissionChecker.hasFaroChannelAccessPermission(
					faroChannel)
			).thenReturn(
				false
			);

			_assertForbidden(
				JSONUtil.put(
					"query",
					"query q($p: String) { page(channelId: $p) { id } }"
				).put(
					"variables", JSONUtil.put("p", channelId)
				).toString());
			_assertForbidden(
				JSONUtil.put(
					"query",
					"query { page(channelId: " + channelId + ") { id } }"
				).toString());
		}
	}

	private void _assertForbidden(String requestBody) throws Exception {
		try {
			_graphQLFaroController.post(_groupInfo, requestBody);

			Assert.fail();
		}
		catch (WebApplicationException webApplicationException) {
			Response response = webApplicationException.getResponse();

			Assert.assertEquals(
				Response.Status.FORBIDDEN.getStatusCode(),
				response.getStatus());
		}
	}

	private static final long _GROUP_ID = RandomTestUtil.randomLong();

	@Mock
	private FaroChannelLocalService _faroChannelLocalService;

	@Mock
	private FaroProject _faroProject;

	@Mock
	private FaroProjectLocalService _faroProjectLocalService;

	private final GraphQLFaroController _graphQLFaroController =
		new GraphQLFaroController();

	@Mock
	private GroupInfo _groupInfo;

}