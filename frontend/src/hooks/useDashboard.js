"use client";

import { useQuery } from "@tanstack/react-query";
import { getAdminDashboardStats } from "@/services/dashboardService";

export function useAdminDashboardStats() {
  return useQuery({
    queryKey: ["admin-dashboard-stats"],
    queryFn: async () => {
      const res = await getAdminDashboardStats();
      return res.data.data;
    },
    staleTime: 1000 * 60,
  });
}
