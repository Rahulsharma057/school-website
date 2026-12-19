"use client";

import { Box } from "@mui/material";

import DueListTable from "@/components/admin/fees/DueListTable";

export default function DueListPage() {
  // title + filters + cards sab DueListTable ke andar hain — yahan sirf page padding
  return (
    <Box sx={{ width: "100%", px: { xs: 1.5, sm: 2, md: 2.5 }, py: 0 }}>
      <DueListTable />
    </Box>
  );
}