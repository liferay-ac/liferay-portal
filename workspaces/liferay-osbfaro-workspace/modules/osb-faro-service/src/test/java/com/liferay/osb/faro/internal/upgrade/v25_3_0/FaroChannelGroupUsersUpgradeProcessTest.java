/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

package com.liferay.osb.faro.internal.upgrade.v25_3_0;

import com.liferay.portal.kernel.service.GroupLocalService;
import com.liferay.portal.kernel.service.UserGroupRoleLocalService;
import com.liferay.portal.kernel.test.ReflectionTestUtil;
import com.liferay.portal.kernel.test.util.RandomTestUtil;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;

import org.junit.Test;

import org.mockito.Mockito;

/**
 * @author Drew Hoffer
 */
public class FaroChannelGroupUsersUpgradeProcessTest {

	@Test
	public void testDoUpgrade() throws Exception {
		Mockito.when(
			_connection.prepareStatement(Mockito.anyString())
		).thenReturn(
			_preparedStatement
		);

		Mockito.when(
			_preparedStatement.executeQuery()
		).thenReturn(
			_resultSet
		);

		long groupId = RandomTestUtil.randomLong();

		Mockito.when(
			_resultSet.getLong("groupId")
		).thenReturn(
			groupId
		);

		long userId = RandomTestUtil.randomLong();

		Mockito.when(
			_resultSet.getLong("userId")
		).thenReturn(
			userId
		);

		Mockito.when(
			_resultSet.next()
		).thenReturn(
			true, false
		);

		FaroChannelGroupUsersUpgradeProcess
			faroChannelGroupUsersUpgradeProcess =
				new FaroChannelGroupUsersUpgradeProcess(
					_groupLocalService, _userGroupRoleLocalService);

		ReflectionTestUtil.setFieldValue(
			faroChannelGroupUsersUpgradeProcess, "connection", _connection);

		faroChannelGroupUsersUpgradeProcess.doUpgrade();

		Mockito.verify(
			_groupLocalService
		).deleteUserGroup(
			userId, groupId
		);

		Mockito.verify(
			_userGroupRoleLocalService
		).deleteUserGroupRoles(
			userId, new long[] {groupId}
		);
	}

	private final Connection _connection = Mockito.mock(Connection.class);
	private final GroupLocalService _groupLocalService = Mockito.mock(
		GroupLocalService.class);
	private final PreparedStatement _preparedStatement = Mockito.mock(
		PreparedStatement.class);
	private final ResultSet _resultSet = Mockito.mock(ResultSet.class);
	private final UserGroupRoleLocalService _userGroupRoleLocalService =
		Mockito.mock(UserGroupRoleLocalService.class);

}