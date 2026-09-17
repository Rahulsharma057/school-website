"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  getSchool,
  getSchoolPublicInfo,
  createSchool,
  updateSchool,
  updateSchoolMetadata,
} from "@/services/schoolService";
import { toast } from "react-toastify";

// Admin — full config (auth required)
export function useSchool() {
  return useQuery({
    queryKey: ["school"],
    queryFn: async () => {
      const res = await getSchool();
      return res.data.data;
    },
    retry: false,
  });
}

// Public — safe for login screen / public site, no auth needed.
// Uses a separate query key so it never collides with (or accidentally
// reuses cache from) the auth-gated admin query above.
export function useSchoolPublicInfo() {
  return useQuery({
    queryKey: ["school-public"],
    queryFn: async () => {
      const res = await getSchoolPublicInfo();
      return res.data.data;
    },
    retry: false,
    staleTime: 1000 * 60 * 10, // branding rarely changes
  });
}

export function useCreateSchool() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data) => createSchool(data),
    onSuccess: () => {
      toast.success("School configuration created");
      queryClient.invalidateQueries({ queryKey: ["school"] });
      queryClient.invalidateQueries({ queryKey: ["school-public"] });
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || "Failed to create school");
    },
  });
}

export function useUpdateSchool() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data) => updateSchool(data),
    onSuccess: () => {
      toast.success("School settings updated");
      queryClient.invalidateQueries({ queryKey: ["school"] });
      queryClient.invalidateQueries({ queryKey: ["school-public"] });
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || "Failed to update school");
    },
  });
}

export function useUpdateSchoolMetadata() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data) => updateSchoolMetadata(data),
    onSuccess: () => {
      toast.success("Settings updated");
      queryClient.invalidateQueries({ queryKey: ["school"] });
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || "Failed to update settings");
    },
  });
}