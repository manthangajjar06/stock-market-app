import axios from 'axios';
import { getApiUrl } from '../config';
import { getCachedSessionId } from './session';

export const getHeaders = (): Record<string, string> => {
    const sessionId = getCachedSessionId();
    const headers: Record<string, string> = {};
    if (sessionId) {
        headers['X-Session-Id'] = sessionId;
    }
    return headers;
};

export const apiGet = async <T = any>(path: string): Promise<{ data: T }> => {
    const url = getApiUrl(path);
    return axios.get<T>(url, {
        headers: getHeaders()
    });
};

export const apiPost = async <T = any>(path: string, body?: any, isFormData: boolean = false): Promise<Response> => {
    const url = getApiUrl(path);
    const headers: Record<string, string> = getHeaders();
    
    // NOTE: For FormData, we DO NOT set Content-Type header so fetch auto-generates boundary
    return fetch(url, {
        method: 'POST',
        headers,
        body
    });
};
