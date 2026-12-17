import api from "./api";

export const assignTeacher = (data) => api.post("/teacher-assignments", data);

export const getMyAssignments = () => api.get("/teacher-assignments/my-assignments");

export const getAllAssignments = (params = {}) =>
  api.get("/teacher-assignments", { params });

export const updateAssignment = (id, data) =>
  api.patch(`/teacher-assignments/${id}`, data);

export const removeAssignment = (id) =>
  api.put(`/teacher-assignments/${id}/remove`);