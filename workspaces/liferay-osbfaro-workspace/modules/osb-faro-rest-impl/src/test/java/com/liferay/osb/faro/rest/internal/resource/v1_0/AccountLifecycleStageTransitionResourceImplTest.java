/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

package com.liferay.osb.faro.rest.internal.resource.v1_0;

import com.liferay.osb.faro.engine.client.ContactsEngineClient;
import com.liferay.osb.faro.model.FaroProject;
import com.liferay.osb.faro.rest.internal.helper.AccountLifecycleHelper;
import com.liferay.osb.faro.service.FaroProjectLocalService;
import com.liferay.portal.kernel.test.ReflectionTestUtil;
import com.liferay.portal.kernel.test.util.RandomTestUtil;

import jakarta.ws.rs.NotFoundException;

import org.junit.Assert;
import org.junit.Before;
import org.junit.Test;

import org.mockito.Mockito;

/**
 * @author Drew Hoffer
 */
public class AccountLifecycleStageTransitionResourceImplTest {

	@Before
	public void setUp() throws Exception {
		Mockito.when(
			_faroProjectLocalService.getFaroProjectByGroupId(_GROUP_ID)
		).thenReturn(
			_faroProject
		);

		ReflectionTestUtil.setFieldValue(
			_accountLifecycleStageTransitionResourceImpl,
			"_accountLifecycleHelper", _accountLifecycleHelper);
		ReflectionTestUtil.setFieldValue(
			_accountLifecycleStageTransitionResourceImpl,
			"_contactsEngineClient", _contactsEngineClient);
		ReflectionTestUtil.setFieldValue(
			_accountLifecycleStageTransitionResourceImpl,
			"_faroProjectLocalService", _faroProjectLocalService);
	}

	@Test
	public void testGetWorkspaceGroupAccountLifecycleStageTransitionsPageWithAccountLifecycleOfAnotherChannel()
		throws Exception {

		String accountLifecycleId = RandomTestUtil.randomString();
		String channelId = RandomTestUtil.randomString();

		Mockito.when(
			_accountLifecycleHelper.getAccountLifecycle(
				accountLifecycleId, channelId, _faroProject)
		).thenThrow(
			new NotFoundException()
		);

		try {
			_accountLifecycleStageTransitionResourceImpl.
				getWorkspaceGroupAccountLifecycleStageTransitionsPage(
					_GROUP_ID, accountLifecycleId, channelId, null, null, null,
					null, null, null, null, null, null, null);

			Assert.fail();
		}
		catch (NotFoundException notFoundException) {
			Mockito.verifyNoInteractions(_contactsEngineClient);
		}
	}

	private static final long _GROUP_ID = RandomTestUtil.randomLong();

	private final AccountLifecycleHelper _accountLifecycleHelper = Mockito.mock(
		AccountLifecycleHelper.class);
	private final AccountLifecycleStageTransitionResourceImpl
		_accountLifecycleStageTransitionResourceImpl =
			new AccountLifecycleStageTransitionResourceImpl();
	private final ContactsEngineClient _contactsEngineClient = Mockito.mock(
		ContactsEngineClient.class);
	private final FaroProject _faroProject = Mockito.mock(FaroProject.class);
	private final FaroProjectLocalService _faroProjectLocalService =
		Mockito.mock(FaroProjectLocalService.class);

}