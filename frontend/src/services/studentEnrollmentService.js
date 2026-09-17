import axios from "axios";
const client = axios.create({ baseURL: process.env.NEXT_PUBLIC_BASE_URL, withCredentials: true });
const data = r => r.data?.data ?? r.data;
export const getStudentEnrollments = async (params = {}) => data(await client.get("/api/v1/student-enrollments", { params }));
export const createStudentEnrollment = async payload => data(await client.post("/api/v1/student-enrollments", payload));
export const updateStudentEnrollment = async (id, payload) => data(await client.patch(`/api/v1/student-enrollments/${id}`, payload));
export const deleteStudentEnrollment = async id => data(await client.delete(`/api/v1/student-enrollments/${id}`));