"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createAcademicSession,
  getAllAcademicSessions,
  getActiveAcademicSession,
  getAcademicSessionById,
  updateAcademicSession,
  activateAcademicSession,
  archiveAcademicSession,
  unarchiveAcademicSession,
  deleteAcademicSession,
} from "@/services/academicSessionService";
import { toast } from "react-toastify";

export function useAcademicSessions(params = {}) {
  return useQuery({
    queryKey: ["academic-sessions", params],
    queryFn: async () => {
      const res = await getAllAcademicSessions(params);
      return res.data.data;
    },
  });
}

export function useActiveAcademicSession(school) {
  return useQuery({
    queryKey: ["academic-sessions", "active", school],
    queryFn: async () => {
      const res = await getActiveAcademicSession(school);
      return res.data.data;
    },
    retry: false,
  });
}

export function useAcademicSessionById(id) {
  return useQuery({
    queryKey: ["academic-sessions", id],
    queryFn: async () => {
      const res = await getAcademicSessionById(id);
      return res.data.data;
    },
    enabled: !!id,
  });
}

export function useCreateAcademicSession() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data) => createAcademicSession(data),
    onSuccess: () => {
      toast.success("Academic session created");
      queryClient.invalidateQueries({ queryKey: ["academic-sessions"] });
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || "Failed to create session");
    },
  });
}

export function useUpdateAcademicSession() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => updateAcademicSession(id, data),
    onSuccess: () => {
      toast.success("Academic session updated");
      queryClient.invalidateQueries({ queryKey: ["academic-sessions"] });
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || "Failed to update session");
    },
  });
}

export function useActivateAcademicSession() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => activateAcademicSession(id),
    onSuccess: () => {
      toast.success("Academic session activated");
      queryClient.invalidateQueries({ queryKey: ["academic-sessions"] });
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || "Failed to activate session");
    },
  });
}

export function useArchiveAcademicSession() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => archiveAcademicSession(id),
    onSuccess: () => {
      toast.success("Academic session archived");
      queryClient.invalidateQueries({ queryKey: ["academic-sessions"] });
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || "Failed to archive session");
    },
  });
}

export function useUnarchiveAcademicSession() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => unarchiveAcademicSession(id),
    onSuccess: () => {
      toast.success("Academic session unarchived — it's now Closed and can be edited or activated again");
      queryClient.invalidateQueries({ queryKey: ["academic-sessions"] });
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || "Failed to unarchive session");
    },
  });
}

export function useDeleteAcademicSession() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => deleteAcademicSession(id),
    onSuccess: () => {
      toast.success("Academic session deleted");
      queryClient.invalidateQueries({ queryKey: ["academic-sessions"] });
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || "Failed to delete session");
    },
  });
}