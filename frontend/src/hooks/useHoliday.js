"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { addHoliday, getHolidaysByYear, updateHoliday, deleteHoliday, checkHolidayOnDate } from "@/services/holidayService";
import { toast } from "react-toastify";

export function useHolidaysByYear(year) {
  return useQuery({
    queryKey: ["holidays", year],
    queryFn: async () => {
      const res = await getHolidaysByYear(year);
      return res.data.data;
    },
    enabled: !!year,
  });
}

export function useAddHoliday() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data) => addHoliday(data),
    onSuccess: () => {
      toast.success("Holiday added successfully");
      queryClient.invalidateQueries({ queryKey: ["holidays"] });
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || "Failed to add holiday");
    },
  });
}

export function useUpdateHoliday() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }) => updateHoliday(id, data),
    onSuccess: () => {
      toast.success("Holiday updated");
      queryClient.invalidateQueries({ queryKey: ["holidays"] });
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || "Failed to update holiday");
    },
  });
}

// Read-only check for a single date — used by attendance-marking
// screens to show "Holiday — attendance not required" up front.
export function useCheckHoliday(date, options = {}) {
  return useQuery({
    queryKey: ["holiday-check", date],
    queryFn: async () => {
      const res = await checkHolidayOnDate(date);
      return res.data.data;
    },
    enabled: Boolean(date) && options.enabled !== false,
  });
}

export function useDeleteHoliday() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id) => deleteHoliday(id),
    onSuccess: () => {
      toast.success("Holiday deleted");
      queryClient.invalidateQueries({ queryKey: ["holidays"] });
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || "Failed to delete");
    },
  });
}