import axios from "axios";
import Toast from "react-native-toast-message";
import { readSession, clearSession } from "../auth/session";
import { API_URL, REMOTE_API_URL, LOCAL_API_URL } from "../config";
import { emitAppRefresh } from "../utils/refreshEvents";

const remoteRetryPrefixes = ["/auth", "/users", "/rewards", "/missions", "/referrals"];
const authRetryPrefixes = ["/auth", "/users"];

let lastUnauthorizedAt = 0;

const shouldRetryAgainstRemote = (config, error) => {
  if (API_URL === REMOTE_API_URL || API_URL !== LOCAL_API_URL) return false;
  const requestUrl = String(config?.url || "");
  if (!remoteRetryPrefixes.some((prefix) => requestUrl.startsWith(prefix))) return false;
  if (config?._retriedWithRemote) return false;

  const status = error?.response?.status;
  if (!error.response) return true;
  if (status === 404) return true;
  if (status === 401 && authRetryPrefixes.some((prefix) => requestUrl.startsWith(prefix))) return true;
  return false;
};

const attachAuth = async (config) => {
  let session = { token: null };

  try {
    session = await readSession();
  } catch {
    session = { token: null };
  }

  if (session?.token) {
    config.headers = config.headers || {};
    config.headers.Authorization = `Bearer ${session.token}`;
  }

  return config;
};

export const api = axios.create({
  baseURL: API_URL,
  timeout: 15000
});

const remoteApi = axios.create({
  baseURL: REMOTE_API_URL,
  timeout: 15000
});

api.interceptors.request.use(attachAuth, (error) => Promise.reject(error));
remoteApi.interceptors.request.use(attachAuth, (error) => Promise.reject(error));

const handleUnauthorized = async (error) => {
  if (!error?.response || error.response.status !== 401) return;

  try {
    const session = await readSession().catch(() => ({ token: null }));
    if (!session?.token) return;

    await clearSession().catch(() => {});
    const now = Date.now();
    if (now - lastUnauthorizedAt > 4000) {
      lastUnauthorizedAt = now;
      emitAppRefresh("auth_expired");
      Toast.show({
        type: "error",
        text1: "Session Expired",
        text2: "Please login again."
      });
    }
  } catch {
    // Never let auth cleanup throw
  }
};

const requestWithRemoteFallback = async (config) => {
  try {
    return await api.request(config);
  } catch (error) {
    if (shouldRetryAgainstRemote(config, error)) {
      try {
        return await remoteApi.request({
          ...config,
          baseURL: REMOTE_API_URL,
          _retriedWithRemote: true
        });
      } catch (remoteError) {
        throw remoteError;
      }
    }
    throw error;
  }
};

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalConfig = error.config || {};

    if (shouldRetryAgainstRemote(originalConfig, error)) {
      try {
        return await remoteApi.request({
          ...originalConfig,
          baseURL: REMOTE_API_URL,
          _retriedWithRemote: true
        });
      } catch (remoteError) {
        error = remoteError;
      }
    }

    await handleUnauthorized(error);
    return Promise.reject(error);
  }
);

remoteApi.interceptors.response.use(
  (response) => response,
  async (error) => {
    await handleUnauthorized(error);
    return Promise.reject(error);
  }
);

export const apiGetWithFallback = (url, config = {}) => requestWithRemoteFallback({ ...config, method: "get", url });
export const apiPostWithFallback = (url, data = {}, config = {}) => requestWithRemoteFallback({ ...config, method: "post", url, data });
export const apiPutWithFallback = (url, data = {}, config = {}) => requestWithRemoteFallback({ ...config, method: "put", url, data });

export const extractError = (error) => {
  if (error?.message === "Network Error") {
    return "Cannot reach the backend API. Please check your network connection.";
  }

  if (error?.code === "ECONNABORTED" || String(error?.message || "").toLowerCase().includes("timeout")) {
    return "Request timed out. Please try again.";
  }

  const serverMessage = error?.response?.data?.message || error?.response?.data?.errors?.[0]?.msg;
  if (serverMessage) {
    return serverMessage;
  }

  if (error?.response?.status >= 500) {
    return "Server is temporarily unavailable. Please try again.";
  }

  return error?.message || "Something went wrong";
};

export const resolveUploadUrl = (path) => {
  if (!path) return "";
  if (/^(https?:\/\/|data:|blob:)/i.test(path)) return path;
  const origin = API_URL.replace(/\/api\/?$/, "");
  return `${origin}${path.startsWith("/") ? path : `/${path}`}`;
};

export const unwrapApiPayload = (response) => response?.data?.data || response?.data || {};
