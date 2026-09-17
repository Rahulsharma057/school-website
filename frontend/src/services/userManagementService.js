import api from "./api";

export const createUser = (data) => {
  return api.post("/user-management", data);
};

export const getAllUsers = ({ search, role, page = 1, limit = 10 } = {}) => {
  return api.get("/user-management", {
    params: { search, role, page, limit },
  });
};

export const changeUserRole = (id, role) => {
  return api.patch(`/user-management/${id}/role`, { role });
};

export const changeUserStatus = (id, isActive) => {
  return api.patch(`/user-management/${id}/status`, { isActive });
};

export const updateUserCoreInfo = (id, data) => {
  return api.patch(`/user-management/${id}/core-info`, data);
};

export const deleteUser = (id) => {
  return api.delete(`/user-management/${id}`);
};

export const bulkDeleteUsers = (ids) => {
  return api.delete("/user-management/bulk", { data: { ids } });
};