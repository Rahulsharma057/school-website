import api from "./api";

export const addHoliday = (data) => api.post("/holidays", data);
export const getHolidaysByYear = (year) => api.get(`/holidays/${year}`);
export const updateHoliday = (id, data) => api.patch(`/holidays/${id}`, data);
export const deleteHoliday = (id) => api.delete(`/holidays/${id}`);
export const checkHolidayOnDate = (date) => api.get("/holidays/check", { params: { date } });