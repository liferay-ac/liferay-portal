/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

package com.liferay.osb.faro.web.internal.controller.api;

import com.liferay.osb.faro.constants.FaroUserConstants;
import com.liferay.osb.faro.engine.client.util.EngineServiceURLUtil;
import com.liferay.osb.faro.model.FaroProject;
import com.liferay.osb.faro.model.FaroUser;
import com.liferay.osb.faro.service.FaroProjectLocalService;
import com.liferay.osb.faro.service.FaroUserLocalServiceUtil;
import com.liferay.osb.faro.util.FaroPropsValues;
import com.liferay.osb.faro.web.internal.context.GroupInfo;
import com.liferay.osb.faro.web.internal.util.JSONUtil;
import com.liferay.portal.kernel.model.Role;
import com.liferay.portal.kernel.model.RoleConstants;
import com.liferay.portal.kernel.security.permission.PermissionChecker;
import com.liferay.portal.kernel.security.permission.PermissionThreadLocal;
import com.liferay.portal.kernel.service.RoleLocalServiceUtil;
import com.liferay.portal.kernel.test.ReflectionTestUtil;
import com.liferay.portal.kernel.test.util.RandomTestUtil;

import jakarta.ws.rs.WebApplicationException;
import jakarta.ws.rs.core.Response;

import java.util.Collections;

import org.junit.After;
import org.junit.Assert;
import org.junit.Before;
import org.junit.Test;

import org.mockito.MockedStatic;
import org.mockito.Mockito;

import org.springframework.test.util.ReflectionTestUtils;

/**
 * @author Caio Pinheiro
 */
public class GraphQLFaroControllerTest {

	@Before
	public void setUp() throws Exception {
		_setUpEngineServiceURLUtil();
		_setUpFaroProject();
		_setUpFaroUser();
		_setUpPermissionChecker();

		ReflectionTestUtil.setFieldValue(
			FaroPropsValues.class, "GRAPHQL_API_ENABLED", true);
	}

	@After
	public void tearDown() {
		ReflectionTestUtil.setFieldValue(
			FaroPropsValues.class, "GRAPHQL_API_ENABLED", _GRAPHQL_API_ENABLED);

		_engineServiceURLUtilMockedStatic.close();
		_faroUserLocalServiceUtilMockedStatic.close();
		_permissionThreadLocalMockedStatic.close();
		_roleLocalServiceUtilMockedStatic.close();
	}

	@Test
	public void testPost() throws Exception {
		_testPostWithGroupAdmin();
		_testPostWithGroupMember();
	}

	private void _assertAllowed(String query) throws Exception {
		Assert.assertEquals(
			Response.Status.BAD_REQUEST.getStatusCode(), _post(query));

		_engineServiceURLUtilMockedStatic.verify(
			() -> EngineServiceURLUtil.getBackendURL(_faroProject, "/graphql"));
	}

	private void _assertForbidden(String query) throws Exception {
		Assert.assertEquals(
			Response.Status.FORBIDDEN.getStatusCode(), _post(query));

		_engineServiceURLUtilMockedStatic.verifyNoInteractions();
	}

	private int _post(String query) throws Exception {
		_engineServiceURLUtilMockedStatic.clearInvocations();

		try {
			_graphQLFaroController.post(
				new GroupInfo(_GROUP_ID),
				JSONUtil.writeValueAsString(
					Collections.singletonMap("query", query)));
		}
		catch (WebApplicationException webApplicationException) {
			Response response = webApplicationException.getResponse();

			return response.getStatus();
		}

		throw new AssertionError();
	}

	private void _setUpEngineServiceURLUtil() {
		_engineServiceURLUtilMockedStatic.when(
			() -> EngineServiceURLUtil.getBackendURL(_faroProject, "/graphql")
		).thenReturn(
			"http://invalid url"
		);
	}

	private void _setUpFaroProject() throws Exception {
		Mockito.when(
			_faroProjectLocalService.getFaroProjectByGroupId(_GROUP_ID)
		).thenReturn(
			_faroProject
		);

		Mockito.when(
			_faroProject.getGroupId()
		).thenReturn(
			_GROUP_ID
		);

		ReflectionTestUtils.setField(
			_graphQLFaroController, "faroProjectLocalService",
			_faroProjectLocalService);
	}

	private void _setUpFaroUser() {
		_faroUserLocalServiceUtilMockedStatic.when(
			() -> FaroUserLocalServiceUtil.fetchFaroUser(_GROUP_ID, _USER_ID)
		).thenReturn(
			_faroUser
		);

		Mockito.when(
			_faroUser.getRoleId()
		).thenReturn(
			_ROLE_ID
		);

		Mockito.when(
			_faroUser.getStatus()
		).thenReturn(
			FaroUserConstants.STATUS_APPROVED
		);
	}

	private void _setUpPermissionChecker() {
		_permissionThreadLocalMockedStatic.when(
			PermissionThreadLocal::getPermissionChecker
		).thenReturn(
			_permissionChecker
		);

		Mockito.when(
			_permissionChecker.getUserId()
		).thenReturn(
			_USER_ID
		);
	}

	private void _setUpRole(String roleName) {
		_roleLocalServiceUtilMockedStatic.when(
			() -> RoleLocalServiceUtil.fetchRole(_ROLE_ID)
		).thenReturn(
			_role
		);

		Mockito.when(
			_role.getName()
		).thenReturn(
			roleName
		);
	}

	private void _testPostWithGroupAdmin() throws Exception {
		_setUpRole(RoleConstants.SITE_ADMINISTRATOR);

		_assertAllowed("mutation {preference(key: $key, value: $value) {key}}");
	}

	private void _testPostWithGroupMember() throws Exception {
		_setUpRole(RoleConstants.SITE_MEMBER);

		_assertAllowed("query {preference(key: $key) {value}}");

		_assertForbidden(
			"mutation {preference(key: $key, value: $value) {key}}");
	}

	private static final boolean _GRAPHQL_API_ENABLED =
		FaroPropsValues.GRAPHQL_API_ENABLED;

	private static final long _GROUP_ID = RandomTestUtil.randomLong();

	private static final long _ROLE_ID = RandomTestUtil.randomLong();

	private static final long _USER_ID = RandomTestUtil.randomLong();

	private final MockedStatic<EngineServiceURLUtil>
		_engineServiceURLUtilMockedStatic = Mockito.mockStatic(
			EngineServiceURLUtil.class);
	private final FaroProject _faroProject = Mockito.mock(FaroProject.class);
	private final FaroProjectLocalService _faroProjectLocalService =
		Mockito.mock(FaroProjectLocalService.class);
	private final FaroUser _faroUser = Mockito.mock(FaroUser.class);
	private final MockedStatic<FaroUserLocalServiceUtil>
		_faroUserLocalServiceUtilMockedStatic = Mockito.mockStatic(
			FaroUserLocalServiceUtil.class);
	private final GraphQLFaroController _graphQLFaroController =
		new GraphQLFaroController();
	private final PermissionChecker _permissionChecker = Mockito.mock(
		PermissionChecker.class);
	private final MockedStatic<PermissionThreadLocal>
		_permissionThreadLocalMockedStatic = Mockito.mockStatic(
			PermissionThreadLocal.class);
	private final Role _role = Mockito.mock(Role.class);
	private final MockedStatic<RoleLocalServiceUtil>
		_roleLocalServiceUtilMockedStatic = Mockito.mockStatic(
			RoleLocalServiceUtil.class);

}