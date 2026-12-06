const remoteApiUrl = process.env.EXPO_PUBLIC_API_URL || "https://cxbackend-f4bq.onrender.com/api";
const localDevApiUrl = process.env.EXPO_PUBLIC_LOCAL_API_URL || "https://cxbackend-f4bq.onrender.com/api";

export const REMOTE_API_URL = remoteApiUrl;
export const LOCAL_API_URL = localDevApiUrl;
export const API_URL = process.env.EXPO_PUBLIC_API_URL || remoteApiUrl;
