/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

package com.liferay.analytics.settings.rest.resource.v1_0.test;

import com.liferay.analytics.settings.rest.client.dto.v1_0.SDKConfiguration;
import com.liferay.analytics.settings.rest.manager.AnalyticsSettingsManager;
import com.liferay.arquillian.extension.junit.bridge.junit.Arquillian;
import com.liferay.portal.kernel.test.util.RandomTestUtil;
import com.liferay.portal.test.rule.Inject;

import org.junit.Assert;
import org.junit.Ignore;
import org.junit.Test;
import org.junit.runner.RunWith;

/**
 * @author Adriano Interaminense
 */
@RunWith(Arquillian.class)
public class SDKConfigurationResourceTest
	extends BaseSDKConfigurationResourceTestCase {

	@Override
	@Test
	public void testGetSdkConfiguration() throws Exception {
		SDKConfiguration sdkConfiguration =
			sdkConfigurationResource.getSdkConfiguration();

		Assert.assertEquals("latest", sdkConfiguration.getSdkVersion());

		Assert.assertArrayEquals(
			_analyticsSettingsManager.getSDKVersions(),
			sdkConfiguration.getSdkVersions());
	}

	@Ignore
	@Override
	@Test
	public void testGraphQLGetSdkConfiguration() {
	}

	@Ignore
	@Override
	@Test
	public void testGraphQLGetSdkConfigurationNotFound() {
	}

	@Override
	@Test
	public void testPutSdkConfiguration() throws Exception {
		String[] sdkVersions = _analyticsSettingsManager.getSDKVersions();

		String sdkVersion = sdkVersions[0];

		try {
			sdkConfigurationResource.putSdkConfiguration(
				new SDKConfiguration() {
					{
						setSdkVersion(sdkVersion);
					}
				});

			SDKConfiguration sdkConfiguration =
				sdkConfigurationResource.getSdkConfiguration();

			Assert.assertEquals(sdkVersion, sdkConfiguration.getSdkVersion());

			assertHttpResponseStatusCode(
				400,
				sdkConfigurationResource.putSdkConfigurationHttpResponse(
					new SDKConfiguration() {
						{
							setSdkVersion(RandomTestUtil.randomString());
						}
					}));

			sdkConfiguration = sdkConfigurationResource.getSdkConfiguration();

			Assert.assertEquals(sdkVersion, sdkConfiguration.getSdkVersion());
		}
		finally {
			_analyticsSettingsManager.deleteCompanyConfiguration(
				testCompany.getCompanyId());
		}
	}

	@Inject
	private AnalyticsSettingsManager _analyticsSettingsManager;

}