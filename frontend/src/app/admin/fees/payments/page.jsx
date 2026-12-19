"use client";

import { Box } from "@mui/material";

import PaymentsTable from "@/components/admin/fees/PaymentTable";

export default function PaymentsPage() {
  // title + filters + cards sab PaymentsTable ke andar hain — yahan sirf page padding
  return (
    <Box sx={{ width: "100%", px: { xs: 1.5, sm: 2, md: 2.5 }, py: 0 }}>
      <PaymentsTable />
    </Box>
  );
}