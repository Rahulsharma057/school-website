"use client";

import {
  useMutation,
  useQuery,
  useQueryClient,
  keepPreviousData,
} from "@tanstack/react-query";

import {
  getAllUsers,
  changeUserRole,
  changeUserStatus,createUser,
  updateUserCoreInfo,
  deleteUser,
  bulkDeleteUsers, // ← ye import missing tha, isi wajah se error aaya
} from "@/services/userManagementService";

import { useTeacherById } from "@/hooks/useTeacher";
import { useStudentById } from "@/hooks/useStudent";

import { toast } from "react-toastify";

// GET ALL USERS — server-side pagination + placeholderData
export function useUsers({ search = "", role = "", page = 1, limit = 10 } = {}) {
  return useQuery({
    queryKey: ["users", search, role, page, limit],

    queryFn: async () => {
      const res = await getAllUsers({ search, role, page, limit });
      return res.data.data;
    },

    placeholderData: keepPreviousData,
    staleTime: 1000 * 60 * 2,
  });
}

// CHANGE ROLE
export function useChangeUserRole() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, role }) => changeUserRole(id, role),

    onSuccess: () => {
      toast.success("Role updated successfully");
      queryClient.invalidateQueries({ queryKey: ["users"] });
    },

    onError: (error) => {
      toast.error(error.response?.data?.message || "Failed to update role");
    },
  });
}


// CHANGE STATUS
export function useChangeUserStatus() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, isActive }) => changeUserStatus(id, isActive),

    onSuccess: () => {
      toast.success("Status updated successfully");
      queryClient.invalidateQueries({ queryKey: ["users"] });
    },

    onError: (error) => {
      toast.error(error.response?.data?.message || "Failed to update status");
    },
  });
}
// CREATE USER
export function useCreateUser() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data) => createUser(data),

    onSuccess: (res) => {
      toast.success(res?.data?.message || "User created successfully");
      queryClient.invalidateQueries({ queryKey: ["users"] });
    },

    onError: (error) => {
      toast.error(error.response?.data?.message || "Failed to create user");
    },
  });
}
// UPDATE CORE INFO
export function useUpdateUserCoreInfo() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }) => updateUserCoreInfo(id, data),

    onSuccess: (res) => {
      toast.success(res?.data?.message || "User information updated successfully");
      queryClient.invalidateQueries({ queryKey: ["users"] });
    },

    onError: (error) => {
      toast.error(error.response?.data?.message || "Failed to update user information");
    },
  });
}

// DELETE SINGLE USER
export function useDeleteUser() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id) => deleteUser(id),

    onSuccess: () => {
      toast.success("User deleted successfully");
      queryClient.invalidateQueries({ queryKey: ["users"] });
    },

    onError: (error) => {
      toast.error(error.response?.data?.message || "Failed to delete user");
    },
  });
}

// BULK DELETE USERS
export function useBulkDeleteUsers() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (ids) => bulkDeleteUsers(ids),

    onSuccess: (res) => {
      toast.success(res?.data?.message || "Users deleted successfully");
      queryClient.invalidateQueries({ queryKey: ["users"] });
    },

    onError: (error) => {
      toast.error(error.response?.data?.message || "Bulk delete failed");
    },
  });
}

// VIEW FULL PROFILE
export function useUserFullProfile(user) {
  const role = user?.role;
  const id = user?._id;

  const teacherQuery = useTeacherById(role === "TEACHER" ? id : null);
  const studentQuery = useStudentById(role === "STUDENT" ? id : null);

  if (role === "TEACHER") return teacherQuery;
  if (role === "STUDENT") return studentQuery;

  return { data: null, isLoading: false, isError: false };
}