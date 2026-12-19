"use client";

import { Box } from "@mui/material";

import FeeDashboard from "@/components/admin/fees/FeeDashboard";

export default function FeeDashboardPage() {
  // title + filters + cards sab FeeDashboard ke andar hain — yahan sirf page padding
  return (
    <Box sx={{ width: "100%", px: { xs: 1.5, sm: 2, md: 2.5 }, py: 0 }}>
      <FeeDashboard />
    </Box>
  );
}