import axios from "axios";
import Cookies from "js-cookie";

export const API_BASE_URL = "http://localhost:5173";    
// export const API_BASE_URL = "https://app.runanalytic.com";

export const api = axios.create({
    baseURL: API_BASE_URL,
    headers: {
        "Content-Type": "application/json",
    },
});

// Add a request interceptor to automatically add the Bearer token
api.interceptors.request.use(
    (config) => {
        const token = Cookies.get("token");
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

// Add marketplace identity only to data/settings APIs. OAuth and marketplace
// discovery are account-level operations and must never inherit activeSellerId.
api.interceptors.request.use(
    (config) => {
        const url = config.url || '';
        const isMarketplaceScoped =
            url.includes('/api/aws/orders') ||
            url.includes('/api/aws/invoices') ||
            url.includes('/api/settings');
        if (isMarketplaceScoped) {
            const sellerId = localStorage.getItem('activeSellerId');
            if (sellerId) {
                config.params = { ...config.params, sellerId };
                config.headers['X-Seller-Id'] = sellerId;
            }
        }
        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);
