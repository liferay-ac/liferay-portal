/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

package com.liferay.oauth2.provider.shortcut.internal.model.listener;

import com.liferay.analytics.settings.rest.manager.AnalyticsSettingsManager;
import com.liferay.oauth2.provider.model.OAuth2Application;
import com.liferay.portal.kernel.exception.ModelListenerException;
import com.liferay.portal.kernel.log.Log;
import com.liferay.portal.kernel.log.LogFactoryUtil;
import com.liferay.portal.kernel.model.BaseModelListener;
import com.liferay.portal.kernel.model.ModelListener;
import com.liferay.portal.kernel.util.StringUtil;

import org.osgi.service.component.annotations.Component;
import org.osgi.service.component.annotations.Reference;

/**
 * @author Nilton Vieira
 */
@Component(service = ModelListener.class)
public class OAuth2ApplicationModelListener
	extends BaseModelListener<OAuth2Application> {

	@Override
	public void onBeforeRemove(OAuth2Application oAuth2Application)
		throws ModelListenerException {

		try {
			if (!_isAnalyticsEnabled(oAuth2Application.getCompanyId()) ||
				!StringUtil.equals(
					oAuth2Application.getExternalReferenceCode(),
					"ANALYTICS-CLOUD")) {

				return;
			}

			throw new ModelListenerException(
				"Unable to delete OAuth 2 application " +
					oAuth2Application.getOAuth2ApplicationId());
		}
		catch (Exception exception) {
			_log.error(exception);
		}
	}

	@Override
	public void onBeforeUpdate(
			OAuth2Application originalOAuth2Application,
			OAuth2Application oAuth2Application)
		throws ModelListenerException {

		try {
			if (!StringUtil.equals(
					originalOAuth2Application.getExternalReferenceCode(),
					"ANALYTICS-CLOUD")) {

				return;
			}

			if (_oAuth2ApplicationChanged(
					originalOAuth2Application, oAuth2Application)) {

				throw new ModelListenerException(
					"Unable to update OAuth 2 application" +
						oAuth2Application.getOAuth2ApplicationId());
			}
		}
		catch (Exception exception) {
			_log.error(exception);
		}
	}

	private boolean _isAnalyticsEnabled(long companyId) {
		try {
			if (_analyticsSettingsManager.isAnalyticsEnabled(companyId)) {
				return true;
			}
		}
		catch (Exception exception) {
			_log.error(exception);
		}

		return false;
	}

	private boolean _oAuth2ApplicationChanged(
		OAuth2Application originalOAuth2Application,
		OAuth2Application oAuth2Application) {

		if (!StringUtil.equals(
				originalOAuth2Application.getClientAuthenticationMethod(),
				oAuth2Application.getClientAuthenticationMethod()) ||
			(originalOAuth2Application.getClientCredentialUserId() !=
				oAuth2Application.getClientCredentialUserId()) ||
			(originalOAuth2Application.getClientProfile() !=
				oAuth2Application.getClientProfile()) ||
			!StringUtil.equals(
				originalOAuth2Application.getHomePageURL(),
				oAuth2Application.getHomePageURL()) ||
			(originalOAuth2Application.getOAuth2ApplicationScopeAliasesId() !=
				oAuth2Application.getOAuth2ApplicationScopeAliasesId()) ||
			!StringUtil.equals(
				originalOAuth2Application.getRedirectURIs(),
				oAuth2Application.getRedirectURIs())) {

			return true;
		}

		return false;
	}

	private static final Log _log = LogFactoryUtil.getLog(
		OAuth2ApplicationModelListener.class);

	@Reference
	private AnalyticsSettingsManager _analyticsSettingsManager;

}