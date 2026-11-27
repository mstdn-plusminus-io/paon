import type { AxiosResponse } from 'axios';

import api, { getLinks } from 'mastodon/api';
import type {
  ApiNotificationJSON,
  ApiNotificationRequestJSON,
} from 'mastodon/api_types/notifications';

const resultWithLinks = <T>(response: AxiosResponse<T>) => ({
  data: response.data,
  links: getLinks(response),
});

export const apiFetchNotificationRequests = async (
  params?: { since_id?: string },
  url?: string,
) =>
  resultWithLinks(
    await api().get<ApiNotificationRequestJSON[]>(
      url ?? '/api/v1/notifications/requests',
      { params },
    ),
  );

export const apiFetchNotificationRequest = async (id: string) =>
  (
    await api().get<ApiNotificationRequestJSON>(
      `/api/v1/notifications/requests/${encodeURIComponent(id)}`,
    )
  ).data;

export const apiFetchNotificationsForAccount = async (
  accountId: string,
  url?: string,
) =>
  resultWithLinks(
    await api().get<ApiNotificationJSON[]>(url ?? '/api/v1/notifications', {
      params: url
        ? undefined
        : { account_id: accountId, include_filtered: true },
    }),
  );

export const apiAcceptNotificationRequest = (id: string) =>
  api().post(`/api/v1/notifications/requests/${encodeURIComponent(id)}/accept`);

export const apiDismissNotificationRequest = (id: string) =>
  api().post(
    `/api/v1/notifications/requests/${encodeURIComponent(id)}/dismiss`,
  );

export const apiAcceptNotificationRequests = (ids: string[]) =>
  api().post('/api/v1/notifications/requests/accept', { id: ids });

export const apiDismissNotificationRequests = (ids: string[]) =>
  api().post('/api/v1/notifications/requests/dismiss', { id: ids });

export const apiNotificationRequestsMerged = async () =>
  (
    await api().get<{ merged: boolean }>(
      '/api/v1/notifications/requests/merged',
    )
  ).data.merged;
