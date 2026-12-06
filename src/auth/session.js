import * as SecureStore from 'expo-secure-store';

export const TOKEN_KEY = "couponx_mobile_token";
export const USER_KEY = "couponx_mobile_user";

export const readSession = async () => {
  try {
    const [token, userJson] = await Promise.all([
      SecureStore.getItemAsync(TOKEN_KEY),
      SecureStore.getItemAsync(USER_KEY)
    ]);

    let user = null;
    if (userJson) {
      try {
        user = JSON.parse(userJson);
      } catch {
        await SecureStore.deleteItemAsync(TOKEN_KEY);
        await SecureStore.deleteItemAsync(USER_KEY);
        return { token: null, user: null };
      }
    }

    return { token, user };
  } catch (error) {
    return { token: null, user: null };
  }
};

export const saveSession = async ({ token, user }) => {
  if (token) {
    await SecureStore.setItemAsync(TOKEN_KEY, token);
  }
  if (user) {
    await SecureStore.setItemAsync(USER_KEY, JSON.stringify(user));
  }
};

export const clearSession = async () => {
  await SecureStore.deleteItemAsync(TOKEN_KEY);
  await SecureStore.deleteItemAsync(USER_KEY);
};
