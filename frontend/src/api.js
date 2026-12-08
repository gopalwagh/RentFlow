
import axios from "axios";

let accessToken = null;

export const setAccessToken = (token) => {
  accessToken = token;
};

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use((config) => {
  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }

  return config;
});

export default api;

/// get dashboard api
export const getDashboard = async() => {
  const response = await api.get("/dashboard");
  return response.data.data;
}

// allocation service api

export const getAllocations = async (page = 1, limit = 9) => {
  const response = await api.get("/allocations/", {
    params: { page, limit },
  });

  return response.data.data;
};

export const createAllocation = async (allocationData) => {
  const response = await api.post("/allocations/", allocationData);
  return response.data.data;
};

export const getAllocation = async (allocationId) => {
  const response = await api.get(`/allocations/${allocationId}`);
  return response.data.data;
};

export const moveOutTenant = async (allocationId, moveOutData) => {
  const response = await api.post(
    `/allocations/${allocationId}/move-out`,
    moveOutData
  );

  return response.data.data;
};

//  invoice service api
export const getInvoices = async (page = 1, limit = 10) => {
  const response = await api.get("/invoices/", {
    params: { page, limit },
  });

  return response.data.data;
};

export const createInvoice = async (invoiceData) => {
  const response = await api.post("/invoices/", invoiceData);
  return response.data.data;
};

export const getInvoice = async (invoiceId) => {
  const response = await api.get(`/invoices/${invoiceId}`);
  return response.data.data;
};

// paymnets service api
export const createPayment = async (paymentData) => {
  const response = await api.post("/payments/", paymentData);
  return response.data.data;
};

//  this isa  room service api
export const getRooms = async (page = 1, limit = 9) => {
  const response = await api.get("/rooms/", {
    params: { page, limit },
  });

  return response.data.data;
};

export const createRoom = async (roomData) => {
  const response = await api.post("/rooms/", roomData);
  return response.data.data;
};

export const updateRoom = async (roomId, roomData) => {
  const response = await api.put(`/rooms/${roomId}`, roomData);
  return response.data.data;
};

export const deleteRoom = async (roomId) => {
  const response = await api.delete(`/rooms/${roomId}`);
  return response.data;
};

