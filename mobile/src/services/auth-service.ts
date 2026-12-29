import {
  confirmRegistration,
  login,
  type PendingRegistration,
  register,
  type Registration,
  resendCode as resend,
} from '@chat/shared';
import type { StoredSession } from './session-storage';

export interface Credentials {
  username: string;
  password: string;
}

export const signIn = async (
  serverUrl: string,
  credentials: Credentials,
): Promise<StoredSession> => ({
  ...(await login(serverUrl, credentials)),
  serverUrl,
});

export const signUp = (
  serverUrl: string,
  registration: Registration,
): Promise<PendingRegistration> => register(serverUrl, registration);

export const confirmSignUp = async (
  serverUrl: string,
  id: string,
  code: string,
): Promise<StoredSession> => ({
  ...(await confirmRegistration(serverUrl, { id, code })),
  serverUrl,
});

export const resendCode = (
  serverUrl: string,
  id: string,
): Promise<PendingRegistration> => resend(serverUrl, id);
