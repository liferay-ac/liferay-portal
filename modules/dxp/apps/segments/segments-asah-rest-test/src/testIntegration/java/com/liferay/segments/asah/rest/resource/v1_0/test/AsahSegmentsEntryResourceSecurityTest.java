/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

package com.liferay.segments.asah.rest.resource.v1_0.test;

import com.liferay.analytics.settings.rest.manager.AnalyticsSettingsManager;
import com.liferay.analytics.settings.security.constants.AnalyticsSecurityConstants;
import com.liferay.arquillian.extension.junit.bridge.junit.Arquillian;
import com.liferay.petra.string.StringPool;
import com.liferay.portal.kernel.json.JSONFactoryUtil;
import com.liferay.portal.kernel.json.JSONUtil;
import com.liferay.portal.kernel.model.Company;
import com.liferay.portal.kernel.model.Role;
import com.liferay.portal.kernel.model.User;
import com.liferay.portal.kernel.model.role.RoleConstants;
import com.liferay.portal.kernel.security.auth.PrincipalException;
import com.liferay.portal.kernel.service.CompanyLocalService;
import com.liferay.portal.kernel.service.RoleLocalService;
import com.liferay.portal.kernel.service.UserLocalService;
import com.liferay.portal.kernel.test.rule.DeleteAfterTestRun;
import com.liferay.portal.kernel.test.util.RandomTestUtil;
import com.liferay.portal.kernel.test.util.ServiceContextTestUtil;
import com.liferay.portal.kernel.test.util.TestPropsValues;
import com.liferay.portal.kernel.test.util.UserTestUtil;
import com.liferay.portal.kernel.util.Base64;
import com.liferay.portal.kernel.util.ContentTypes;
import com.liferay.portal.kernel.util.HashMapBuilder;
import com.liferay.portal.kernel.util.Http;
import com.liferay.portal.kernel.util.LocaleUtil;
import com.liferay.portal.kernel.util.PortalUtil;
import com.liferay.portal.search.test.util.IdempotentRetryAssert;
import com.liferay.portal.test.log.LogCapture;
import com.liferay.portal.test.log.LogEntry;
import com.liferay.portal.test.log.LoggerTestUtil;
import com.liferay.portal.test.rule.Inject;
import com.liferay.portal.test.rule.LiferayIntegrationTestRule;
import com.liferay.segments.asah.rest.dto.v1_0.AsahSegmentsEntry;
import com.liferay.segments.asah.rest.dto.v1_0.Membership;
import com.liferay.segments.asah.rest.resource.v1_0.AsahSegmentsEntryResource;
import com.liferay.segments.model.SegmentsEntry;
import com.liferay.segments.service.SegmentsEntryLocalService;
import com.liferay.segments.service.SegmentsEntryRelLocalService;

import java.net.HttpURLConnection;

import java.nio.charset.StandardCharsets;

import java.security.KeyPair;
import java.security.KeyPairGenerator;
import java.security.PublicKey;
import java.security.Signature;

import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.TimeUnit;

import org.junit.Assert;
import org.junit.Before;
import org.junit.ClassRule;
import org.junit.Rule;
import org.junit.Test;
import org.junit.runner.RunWith;

/**
 * @author Nilton Vieira
 */
@RunWith(Arquillian.class)
public class AsahSegmentsEntryResourceSecurityTest {

	@ClassRule
	@Rule
	public static final LiferayIntegrationTestRule liferayIntegrationTestRule =
		new LiferayIntegrationTestRule();

	@Before
	public void setUp() throws Exception {
		_company = _companyLocalService.getCompany(
			TestPropsValues.getCompanyId());

		_analyticsAdministratorUser = UserTestUtil.addUser();

		Role role = _roleLocalService.getRole(
			_company.getCompanyId(), RoleConstants.ANALYTICS_ADMINISTRATOR);

		_userLocalService.addRoleUser(
			role.getRoleId(), _analyticsAdministratorUser);

		_asahSegmentsEntryResource.setContextCompany(_company);
	}

	@Test
	public void testPostAsahSegmentsEntry() throws Exception {
		_testPostAsahSegmentsEntryWithAnalyticsAdministratorScreenName();
		_testPostAsahSegmentsEntryWithAnalyticsAdministratorUser();
		_testPostAsahSegmentsEntryWithUnauthorizedUser();
		_testPostAsahSegmentsEntryWithUnknownMembershipUserId();
	}

	@Test
	public void testPostAsahSegmentsEntryWithAnalyticsCloudSignature()
		throws Exception {

		KeyPairGenerator keyPairGenerator = KeyPairGenerator.getInstance("DSA");

		keyPairGenerator.initialize(1024);

		KeyPair keyPair = keyPairGenerator.generateKeyPair();

		_analyticsSettingsManager.updateCompanyConfiguration(
			_company.getCompanyId(),
			HashMapBuilder.<String, Object>put(
				"hostsAllowed", "[]"
			).put(
				"liferayAnalyticsDataSourceId", RandomTestUtil.randomString()
			).put(
				"publicKey",
				() -> {
					PublicKey publicKey = keyPair.getPublic();

					return Base64.encode(publicKey.getEncoded());
				}
			).put(
				"token", RandomTestUtil.randomString()
			).build());

		IdempotentRetryAssert.retryAssert(
			5, TimeUnit.SECONDS, 1, TimeUnit.SECONDS,
			() -> {
				Assert.assertNotNull(
					_userLocalService.fetchUserByScreenName(
						_company.getCompanyId(),
						AnalyticsSecurityConstants.
							SCREEN_NAME_ANALYTICS_ADMIN));

				return null;
			});

		try {
			Signature signature = Signature.getInstance("DSA");

			signature.initSign(keyPair.getPrivate());

			String path = "/o/segments-asah/v1.0/asah-segments-entry";
			String timestamp = String.valueOf(System.currentTimeMillis());

			String content =
				path + "Liferay-Analytics-Cloud-Security-Timestamp" + timestamp;

			signature.update(content.getBytes(StandardCharsets.UTF_8));

			Http.Options options = new Http.Options();

			options.addHeader("Content-Type", ContentTypes.APPLICATION_JSON);
			options.addHeader(
				"Liferay-Analytics-Cloud-Security-Signature",
				Base64.encode(signature.sign()));
			options.addHeader(
				"Liferay-Analytics-Cloud-Security-Timestamp", timestamp);

			String segmentsEntryKey = RandomTestUtil.randomString();

			options.setBody(
				JSONUtil.put(
					"id", segmentsEntryKey
				).put(
					"memberships", JSONFactoryUtil.createJSONArray()
				).put(
					"name", segmentsEntryKey
				).toString(),
				ContentTypes.APPLICATION_JSON, StringPool.UTF8);

			options.setLocation(
				"http://localhost:" + PortalUtil.getPortalServerPort(false) +
					path);
			options.setPost(true);

			_http.URLtoString(options);

			Http.Response response = options.getResponse();

			Assert.assertEquals(
				HttpURLConnection.HTTP_FORBIDDEN, response.getResponseCode());

			Assert.assertNull(
				_segmentsEntryLocalService.fetchSegmentsEntry(
					_company.getGroupId(), segmentsEntryKey));
		}
		finally {
			_analyticsSettingsManager.deleteCompanyConfiguration(
				_company.getCompanyId());
		}
	}

	private SegmentsEntry _postAsahSegmentsEntry(
			Membership membership, User user)
		throws Exception {

		AsahSegmentsEntry asahSegmentsEntry = new AsahSegmentsEntry();

		asahSegmentsEntry.setActive(true);

		String segmentsEntryKey = RandomTestUtil.randomString();

		asahSegmentsEntry.setId(segmentsEntryKey);

		asahSegmentsEntry.setMemberships(new Membership[] {membership});
		asahSegmentsEntry.setName(segmentsEntryKey);

		_asahSegmentsEntryResource.setContextUser(user);

		_asahSegmentsEntryResource.postAsahSegmentsEntry(asahSegmentsEntry);

		SegmentsEntry segmentsEntry =
			_segmentsEntryLocalService.fetchSegmentsEntry(
				_company.getGroupId(), segmentsEntryKey);

		if (segmentsEntry != null) {
			_segmentsEntries.add(segmentsEntry);
		}

		return segmentsEntry;
	}

	private void _testPostAsahSegmentsEntryWithAnalyticsAdministratorScreenName()
		throws Exception {

		User analyticsAdministratorUser =
			_userLocalService.fetchUserByScreenName(
				_company.getCompanyId(),
				AnalyticsSecurityConstants.SCREEN_NAME_ANALYTICS_ADMIN);

		if (analyticsAdministratorUser != null) {
			return;
		}

		User user = UserTestUtil.addUser(
			_company.getCompanyId(), TestPropsValues.getUserId(),
			AnalyticsSecurityConstants.SCREEN_NAME_ANALYTICS_ADMIN,
			LocaleUtil.getDefault(), RandomTestUtil.randomString(),
			RandomTestUtil.randomString(), new long[0],
			ServiceContextTestUtil.getServiceContext());

		_users.add(user);

		Assert.assertThrows(
			PrincipalException.class,
			() -> _postAsahSegmentsEntry(
				_toMembership(TestPropsValues.getUserId()), user));
	}

	private void _testPostAsahSegmentsEntryWithAnalyticsAdministratorUser()
		throws Exception {

		SegmentsEntry segmentsEntry = _postAsahSegmentsEntry(
			_toMembership(TestPropsValues.getUserId()),
			_analyticsAdministratorUser);

		Assert.assertEquals(
			_analyticsAdministratorUser.getUserId(), segmentsEntry.getUserId());
		Assert.assertEquals(
			1,
			_segmentsEntryRelLocalService.getSegmentsEntryRelsCount(
				segmentsEntry.getSegmentsEntryId()));
	}

	private void _testPostAsahSegmentsEntryWithUnauthorizedUser() {
		Assert.assertThrows(
			PrincipalException.class,
			() -> _postAsahSegmentsEntry(
				_toMembership(TestPropsValues.getUserId()),
				TestPropsValues.getUser()));
	}

	private void _testPostAsahSegmentsEntryWithUnknownMembershipUserId()
		throws Exception {

		try (LogCapture logCapture = LoggerTestUtil.configureLog4JLogger(
				"com.liferay.segments.asah.rest.internal.resource.v1_0." +
					"AsahSegmentsEntryResourceImpl",
				LoggerTestUtil.ERROR)) {

			SegmentsEntry segmentsEntry = _postAsahSegmentsEntry(
				_toMembership(Long.MAX_VALUE), _analyticsAdministratorUser);

			Assert.assertEquals(
				0,
				_segmentsEntryRelLocalService.getSegmentsEntryRelsCount(
					segmentsEntry.getSegmentsEntryId()));

			List<LogEntry> logEntries = logCapture.getLogEntries();

			LogEntry logEntry = logEntries.get(0);

			Assert.assertEquals(
				"Unable to process user ID " + Long.MAX_VALUE,
				logEntry.getMessage());

			Assert.assertEquals(logEntries.toString(), 1, logEntries.size());
		}
	}

	private Membership _toMembership(long userId) {
		Membership membership = new Membership();

		membership.setIndividualPK(RandomTestUtil.randomString());
		membership.setRemoved(false);
		membership.setUserId(userId);

		return membership;
	}

	@DeleteAfterTestRun
	private User _analyticsAdministratorUser;

	@Inject
	private AnalyticsSettingsManager _analyticsSettingsManager;

	@Inject
	private AsahSegmentsEntryResource _asahSegmentsEntryResource;

	private Company _company;

	@Inject
	private CompanyLocalService _companyLocalService;

	@Inject
	private Http _http;

	@Inject
	private RoleLocalService _roleLocalService;

	@DeleteAfterTestRun
	private final List<SegmentsEntry> _segmentsEntries = new ArrayList<>();

	@Inject
	private SegmentsEntryLocalService _segmentsEntryLocalService;

	@Inject
	private SegmentsEntryRelLocalService _segmentsEntryRelLocalService;

	@Inject
	private UserLocalService _userLocalService;

	@DeleteAfterTestRun
	private final List<User> _users = new ArrayList<>();

}