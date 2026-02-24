import axios, { AxiosInstance } from "axios";

const API_BASE_URL = import.meta.env.VITE_API_URL || "https://your-api-id.execute-api.us-east-1.amazonaws.com/dev";

// ─── Axios Instance ──────────────────────────────────────────────────
const apiClient: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 30000,
});

// ─── Request Interceptor (attach auth token) ─────────────────────────
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("idToken");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// ─── Response Interceptor (handle errors) ────────────────────────────
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem("idToken");
      localStorage.removeItem("accessToken");
      localStorage.removeItem("refreshToken");
      window.location.href = "/login";
    }
    return Promise.reject(error);
  }
);

// ═══════════════════════════════════════════════════════════════════════
// Product API
// ═══════════════════════════════════════════════════════════════════════
export const productApi = {
  getAll: (params?: { limit?: number; lastKey?: string }) =>
    apiClient.get("/products", { params }),

  getById: (id: string) =>
    apiClient.get(`/products/${id}`),

  getByCategory: (category: string, params?: { minPrice?: number; maxPrice?: number }) =>
    apiClient.get(`/products/category/${category}`, { params }),

  create: (product: {
    name: string;
    description: string;
    category: string;
    price: number;
    imageUrl?: string;
    stock?: number;
  }) => apiClient.post("/products", product),

  update: (id: string, product: Partial<{
    name: string;
    description: string;
    category: string;
    price: number;
    imageUrl: string;
    stock: number;
  }>) => apiClient.put(`/products/${id}`, product),

  delete: (id: string) =>
    apiClient.delete(`/products/${id}`),
};

// ═══════════════════════════════════════════════════════════════════════
// Basket API
// ═══════════════════════════════════════════════════════════════════════
export const basketApi = {
  get: (userId: string) =>
    apiClient.get(`/baskets/${userId}`),

  update: (userId: string, items: Array<{
    productId: string;
    productName: string;
    price: number;
    quantity: number;
    imageUrl?: string;
  }>) => apiClient.post(`/baskets/${userId}`, { items }),

  checkout: (userId: string, checkoutData: {
    shippingAddress?: {
      street: string;
      city: string;
      state: string;
      zipCode: string;
      country: string;
    };
    paymentMethod?: string;
  }) => apiClient.post(`/baskets/${userId}/checkout`, checkoutData),

  delete: (userId: string) =>
    apiClient.delete(`/baskets/${userId}`),
};

// ═══════════════════════════════════════════════════════════════════════
// Order API
// ═══════════════════════════════════════════════════════════════════════
export const orderApi = {
  getAll: (params?: { status?: string }) =>
    apiClient.get("/orders", { params }),

  getByUser: (userId: string, params?: { limit?: number }) =>
    apiClient.get(`/orders/${userId}`, { params }),

  getById: (userId: string, orderId: string) =>
    apiClient.get(`/orders/${userId}/${orderId}`),
};

export default apiClient;
