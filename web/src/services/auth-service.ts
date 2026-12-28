import {
  confirmRegistration,
  login,
  type PendingRegistration,
  register,
  type Registration,
  resendCode as resend,
  type Session,
} from '@chat/shared';
import { API_URL } from './config';

export interface Credentials {
  username: string;
  password: string;
}

export const signIn = (credentials: Credentials): Promise<Session> =>
  login(API_URL, credentials);

export const signUp = (
  registration: Registration,
): Promise<PendingRegistration> => register(API_URL, registration);

export const confirmSignUp = (id: string, code: string): Promise<Session> =>
  confirmRegistration(API_URL, { id, code });

export const resendCode = (id: string): Promise<PendingRegistration> =>
  resend(API_URL, id);
