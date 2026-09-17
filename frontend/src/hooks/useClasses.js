"use client";

import {
  useQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";

import {
  getAllClasses,
  createClass,
  updateClass,
  deleteClass,
} from "@/services/classService";

import { toast } from "react-toastify";

/* =========================================================
   GET ALL CLASSES

   `params` is passed straight through to getAllClasses, e.g.
   useClasses({ school: schoolId }) -> GET /classes?school=...
   which matches the backend's optional ?school= filter.
========================================================= */

export function useClasses(params = {}) {
  return useQuery({
    queryKey: ["classes", params],

    queryFn: async () => {
      const res = await getAllClasses(params);

      return res.data?.data || [];
    },

    staleTime: 1000 * 60 * 5,

    refetchOnWindowFocus: false,
  });
}

/* =========================================================
   CREATE CLASS
========================================================= */

export function useCreateClass() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data) => createClass(data),

    onSuccess: () => {
      toast.success("Class created successfully");

      queryClient.invalidateQueries({
        queryKey: ["classes"],
      });
    },

    onError: (error) => {
      toast.error(
        error?.response?.data?.message ||
          "Failed to create class"
      );
    },
  });
}

/* =========================================================
   UPDATE CLASS
========================================================= */

export function useUpdateClass() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }) =>
      updateClass(id, data),

    onSuccess: () => {
      toast.success("Class updated successfully");

      queryClient.invalidateQueries({
        queryKey: ["classes"],
      });
    },

    onError: (error) => {
      toast.error(
        error?.response?.data?.message ||
          "Failed to update class"
      );
    },
  });
}

/* =========================================================
   DELETE CLASS
========================================================= */

export function useDeleteClass() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id) => deleteClass(id),

    onSuccess: () => {
      toast.success("Class deleted successfully");

      queryClient.invalidateQueries({
        queryKey: ["classes"],
      });
    },

    onError: (error) => {
      toast.error(
        error?.response?.data?.message ||
          "Failed to delete class"
      );
    },
  });
}