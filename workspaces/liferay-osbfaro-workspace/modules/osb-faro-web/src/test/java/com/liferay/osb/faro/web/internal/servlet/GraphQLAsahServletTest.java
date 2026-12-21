/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

package com.liferay.osb.faro.web.internal.servlet;

import com.liferay.osb.faro.constants.FaroUserConstants;
import com.liferay.osb.faro.engine.client.util.EngineServiceURLUtil;
import com.liferay.osb.faro.model.FaroProject;
import com.liferay.osb.faro.model.FaroUser;
import com.liferay.osb.faro.service.FaroUserLocalServiceUtil;
import com.liferay.osb.faro.web.internal.util.FaroProjectThreadLocal;
import com.liferay.osb.faro.web.internal.util.JSONUtil;
import com.liferay.portal.kernel.model.Role;
import com.liferay.portal.kernel.model.RoleConstants;
import com.liferay.portal.kernel.security.permission.PermissionChecker;
import com.liferay.portal.kernel.security.permission.PermissionThreadLocal;
import com.liferay.portal.kernel.service.RoleLocalServiceUtil;
import com.liferay.portal.kernel.servlet.ServletInputStreamAdapter;
import com.liferay.portal.kernel.test.util.RandomTestUtil;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import java.io.ByteArrayInputStream;

import java.nio.charset.StandardCharsets;

import java.util.Collections;

import org.junit.After;
import org.junit.Before;
import org.junit.Test;

import org.mockito.MockedStatic;
import org.mockito.Mockito;

/**
 * @author Caio Pinheiro
 */
public class GraphQLAsahServletTest {

	@Before
	public void setUp() throws Exception {
		_setUpEngineServiceURLUtil();
		_setUpFaroProject();
		_setUpFaroUser();
		_setUpPermissionChecker();
	}

	@After
	public void tearDown() {
		FaroProjectThreadLocal.removeFaroProject();

		_engineServiceURLUtilMockedStatic.close();
		_faroUserLocalServiceUtilMockedStatic.close();
		_permissionThreadLocalMockedStatic.close();
		_roleLocalServiceUtilMockedStatic.close();
	}

	@Test
	public void testDoPost() throws Exception {
		_testDoPostWithGroupAdmin();
		_testDoPostWithGroupMember();
	}

	private void _assertAllowed(String query) throws Exception {
		Mockito.verify(
			_post(query), Mockito.never()
		).sendError(
			Mockito.anyInt(), Mockito.anyString()
		);

		_engineServiceURLUtilMockedStatic.verify(
			() -> EngineServiceURLUtil.getBackendURL(_faroProject, "/graphql"));
	}

	private void _assertForbidden(String query) throws Exception {
		Mockito.verify(
			_post(query)
		).sendError(
			HttpServletResponse.SC_FORBIDDEN,
			"You do not have the required permissions"
		);

		_engineServiceURLUtilMockedStatic.verifyNoInteractions();
	}

	private HttpServletResponse _post(String query) throws Exception {
		_engineServiceURLUtilMockedStatic.clearInvocations();

		String bodyJSON = JSONUtil.writeValueAsString(
			Collections.singletonMap("query", query));

		HttpServletRequest httpServletRequest = Mockito.mock(
			HttpServletRequest.class);

		Mockito.when(
			httpServletRequest.getInputStream()
		).thenReturn(
			new ServletInputStreamAdapter(
				new ByteArrayInputStream(
					bodyJSON.getBytes(StandardCharsets.UTF_8)))
		);

		HttpServletResponse httpServletResponse = Mockito.mock(
			HttpServletResponse.class);

		_graphQLAsahServlet.doPost(httpServletRequest, httpServletResponse);

		return httpServletResponse;
	}

	private void _setUpEngineServiceURLUtil() {
		_engineServiceURLUtilMockedStatic.when(
			() -> EngineServiceURLUtil.getBackendURL(_faroProject, "/graphql")
		).thenReturn(
			"http://invalid url"
		);
	}

	private void _setUpFaroProject() {
		Mockito.when(
			_faroProject.getGroupId()
		).thenReturn(
			_GROUP_ID
		);

		FaroProjectThreadLocal.setFaroProject(_faroProject);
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

	private void _testDoPostWithGroupAdmin() throws Exception {
		_setUpRole(RoleConstants.SITE_ADMINISTRATOR);

		_assertAllowed("mutation {preference(key: $key, value: $value) {key}}");
	}

	private void _testDoPostWithGroupMember() throws Exception {
		_setUpRole(RoleConstants.SITE_MEMBER);

		_assertAllowed("query {preference(key: $key) {value}}");

		_assertForbidden(
			"mutation {preference(key: $key, value: $value) {key}}");
	}

	private static final long _GROUP_ID = RandomTestUtil.randomLong();

	private static final long _ROLE_ID = RandomTestUtil.randomLong();

	private static final long _USER_ID = RandomTestUtil.randomLong();

	private final MockedStatic<EngineServiceURLUtil>
		_engineServiceURLUtilMockedStatic = Mockito.mockStatic(
			EngineServiceURLUtil.class);
	private final FaroProject _faroProject = Mockito.mock(FaroProject.class);
	private final FaroUser _faroUser = Mockito.mock(FaroUser.class);
	private final MockedStatic<FaroUserLocalServiceUtil>
		_faroUserLocalServiceUtilMockedStatic = Mockito.mockStatic(
			FaroUserLocalServiceUtil.class);
	private final GraphQLAsahServlet _graphQLAsahServlet =
		new GraphQLAsahServlet();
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