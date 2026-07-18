import { useEffect } from 'react';
import * as WebBrowser from 'expo-web-browser';
import * as Google from 'expo-auth-session/providers/google';
import { GOOGLE_AUTH, isGoogleConfigured } from '../config/env';

WebBrowser.maybeCompleteAuthSession();

export function useGoogleSignIn(onSuccess: (idToken: string) => void, onError: (message: string) => void) {
  const [request, response, promptAsync] = Google.useIdTokenAuthRequest({
    webClientId: GOOGLE_AUTH.webClientId,
    androidClientId: GOOGLE_AUTH.androidClientId || undefined,
    iosClientId: GOOGLE_AUTH.iosClientId || undefined,
  });

  useEffect(() => {
    if (response?.type === 'success') {
      const idToken = response.params.id_token;
      if (idToken) {
        onSuccess(idToken);
      } else {
        onError('Google did not return a sign-in token');
      }
    } else if (response?.type === 'error') {
      onError(response.error?.message ?? 'Google sign-in failed');
    }
  }, [response, onSuccess, onError]);

  const signIn = async () => {
    if (!isGoogleConfigured) {
      onError('Google Sign-In is not configured. Add client IDs to mobile .env');
      return;
    }
    await promptAsync();
  };

  return {
    signIn,
    isReady: Boolean(request),
    isConfigured: isGoogleConfigured,
  };
}
