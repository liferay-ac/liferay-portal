/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

package com.liferay.osb.faro.web.internal.servlet;

import com.liferay.osb.faro.model.FaroChannel;
import com.liferay.osb.faro.model.FaroProject;
import com.liferay.osb.faro.service.FaroChannelLocalService;
import com.liferay.osb.faro.util.FaroPermissionChecker;
import com.liferay.osb.faro.web.internal.util.FaroProjectThreadLocal;
import com.liferay.portal.json.JSONFactoryImpl;
import com.liferay.portal.kernel.json.JSONFactoryUtil;
import com.liferay.portal.kernel.json.JSONUtil;
import com.liferay.portal.kernel.test.util.RandomTestUtil;

import jakarta.servlet.ReadListener;
import jakarta.servlet.ServletInputStream;
import jakarta.servlet.ServletRequest;
import jakarta.servlet.ServletResponse;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import java.io.ByteArrayInputStream;

import java.nio.charset.StandardCharsets;

import org.junit.After;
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
public class GraphQLAsahServletTest {

	@Before
	public void setUp() throws Exception {
		MockitoAnnotations.openMocks(this);

		JSONFactoryUtil jsonFactoryUtil = new JSONFactoryUtil();

		jsonFactoryUtil.setJSONFactory(new JSONFactoryImpl());

		ReflectionTestUtils.setField(
			_graphQLAsahServlet, "_faroChannelLocalService",
			_faroChannelLocalService);

		Mockito.when(
			_faroProject.getGroupId()
		).thenReturn(
			_GROUP_ID
		);

		FaroProjectThreadLocal.setFaroProject(_faroProject);
	}

	@After
	public void tearDown() {
		FaroProjectThreadLocal.removeFaroProject();
	}

	@Test
	public void testDoPost() throws Exception {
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

			_post(
				JSONUtil.put(
					"query",
					"query q($p: String) { page(channelId: $p) { id } }"
				).put(
					"variables", JSONUtil.put("p", channelId)
				).toString());
			_post(
				JSONUtil.put(
					"query",
					"query { page(channelId: " + channelId + ") { id } }"
				).toString());
		}

		Mockito.verify(
			_httpServletResponse, Mockito.times(2)
		).sendError(
			Mockito.eq(HttpServletResponse.SC_FORBIDDEN), Mockito.anyString()
		);
	}

	@Test
	public void testService() throws Exception {
		Mockito.when(
			_httpServletRequest.getMethod()
		).thenReturn(
			"GET"
		);

		Mockito.when(
			_httpServletRequest.getProtocol()
		).thenReturn(
			"HTTP/1.1"
		);

		_graphQLAsahServlet.service(
			(ServletRequest)_httpServletRequest,
			(ServletResponse)_httpServletResponse);

		Mockito.verify(
			_httpServletResponse
		).sendError(
			Mockito.eq(HttpServletResponse.SC_METHOD_NOT_ALLOWED),
			Mockito.anyString()
		);
	}

	private void _post(String content) throws Exception {
		ByteArrayInputStream byteArrayInputStream = new ByteArrayInputStream(
			content.getBytes(StandardCharsets.UTF_8));

		Mockito.when(
			_httpServletRequest.getInputStream()
		).thenReturn(
			new ServletInputStream() {

				@Override
				public boolean isFinished() {
					if (byteArrayInputStream.available() == 0) {
						return true;
					}

					return false;
				}

				@Override
				public boolean isReady() {
					return true;
				}

				@Override
				public int read() {
					return byteArrayInputStream.read();
				}

				@Override
				public void setReadListener(ReadListener readListener) {
				}

			}
		);

		_graphQLAsahServlet.doPost(_httpServletRequest, _httpServletResponse);
	}

	private static final long _GROUP_ID = RandomTestUtil.randomLong();

	@Mock
	private FaroChannelLocalService _faroChannelLocalService;

	@Mock
	private FaroProject _faroProject;

	private final GraphQLAsahServlet _graphQLAsahServlet =
		new GraphQLAsahServlet();

	@Mock
	private HttpServletRequest _httpServletRequest;

	@Mock
	private HttpServletResponse _httpServletResponse;

}