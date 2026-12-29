"use client";

import { Box, Typography } from "@mui/material";
import CollectFeeStudentList from "@/components/admin/fees/CollectFeeStudentList";

export default function CollectFeePage() {
  return (
    <Box>
      <Typography variant="h5" fontWeight={700} sx={{ color: "#18181b", mb: 0.5,px:1 }}>Collect Fee</Typography>
      <Typography sx={{ fontSize: 13, color: "#71717a", mb: 3,px:1  }}>
        Pick a class (and section) to see every student — fee assigned or not — and open their record to collect payment.
      </Typography>
      <CollectFeeStudentList />
    </Box>
  );
}
