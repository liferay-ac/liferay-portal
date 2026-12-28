/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

package com.liferay.osb.faro.internal.upgrade.v25_3_0;

import com.liferay.petra.string.StringBundler;
import com.liferay.portal.kernel.log.Log;
import com.liferay.portal.kernel.log.LogFactoryUtil;
import com.liferay.portal.kernel.service.GroupLocalService;
import com.liferay.portal.kernel.service.UserGroupRoleLocalService;
import com.liferay.portal.kernel.upgrade.UpgradeProcess;

import java.sql.PreparedStatement;
import java.sql.ResultSet;

/**
 * @author Drew Hoffer
 */
public class FaroChannelGroupUsersUpgradeProcess extends UpgradeProcess {

	public FaroChannelGroupUsersUpgradeProcess(
		GroupLocalService groupLocalService,
		UserGroupRoleLocalService userGroupRoleLocalService) {

		_groupLocalService = groupLocalService;
		_userGroupRoleLocalService = userGroupRoleLocalService;
	}

	@Override
	protected void doUpgrade() throws Exception {
		try (PreparedStatement preparedStatement = connection.prepareStatement(
				StringBundler.concat(
					"select distinct FaroChannelGroupUser.userId, ",
					"OSBFaro_FaroChannel.groupId from OSBFaro_FaroChannel ",
					"inner join (select userId, groupId from Users_Groups ",
					"union select userId, groupId from UserGroupRole) ",
					"FaroChannelGroupUser on FaroChannelGroupUser.groupId = ",
					"OSBFaro_FaroChannel.groupId left join Users_Groups on ",
					"Users_Groups.userId = FaroChannelGroupUser.userId and ",
					"Users_Groups.groupId = ",
					"OSBFaro_FaroChannel.workspaceGroupId where ",
					"Users_Groups.userId is null"))) {

			try (ResultSet resultSet = preparedStatement.executeQuery()) {
				while (resultSet.next()) {
					long groupId = resultSet.getLong("groupId");
					long userId = resultSet.getLong("userId");

					_groupLocalService.deleteUserGroup(userId, groupId);
					_userGroupRoleLocalService.deleteUserGroupRoles(
						userId, new long[] {groupId});

					if (_log.isInfoEnabled()) {
						_log.info(
							StringBundler.concat(
								"Removed user ", userId, " from group ",
								groupId, " because the user does not belong ",
								"to its workspace"));
					}
				}
			}
		}
	}

	private static final Log _log = LogFactoryUtil.getLog(
		FaroChannelGroupUsersUpgradeProcess.class);

	private final GroupLocalService _groupLocalService;
	private final UserGroupRoleLocalService _userGroupRoleLocalService;

}