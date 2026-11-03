"use client";

import { Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { Box, Button, CircularProgress, Stack, Typography } from "@mui/material";
import { Download, Print, ArrowBack } from "@mui/icons-material";

import { useTeacherSalaryHistory } from "@/hooks/useSalary";
import { useAllTeachers } from "@/hooks/useTeacher";
import { useSchoolPublicInfo } from "@/hooks/useSchool";
import SalarySlipDocument from "@/components/salary/SalarySlipDocument";

// Admin/HR counterpart of /portal/salary/slip — views ANY teacher's slip.
// `teacherId` here is the User id (how MonthlySalary stores `teacher`,
// and how admin/salary/page.jsx already keys its teacher selector) —
// so the matching TeacherProfile is looked up via the already-loaded
// teachers list rather than TeacherProfile's own _id.
function SlipContent() {
  const router = useRouter();
  const params = useSearchParams();
  const teacherId = params.get("teacherId");
  const month = Number(params.get("month"));
  const year = Number(params.get("year"));

  const { data: teachers = [] } = useAllTeachers();
  const { data: history = [], isLoading } = useTeacherSalaryHistory(teacherId);
  const { data: school } = useSchoolPublicInfo();

  const teacherProfile = teachers.find((t) => t.user?._id === teacherId);
  const record = history.find((h) => h.month === month && h.year === year);

  if (isLoading) {
    return (
      <Box sx={{ display: "flex", justifyContent: "center", py: 8 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (!record) {
    return (
      <Box sx={{ p: 3 }}>
        <Typography>
          No salary record found for this teacher/month — it may not have been generated yet.
        </Typography>
        <Button startIcon={<ArrowBack />} onClick={() => router.push("/admin/salary")} sx={{ mt: 2 }}>
          Back to Salary
        </Button>
      </Box>
    );
  }

  return (
    <Box sx={{ backgroundColor: "#f4f4f5", minHeight: "100vh", py: 3 }}>
      <Stack direction="row" justifyContent="center" spacing={1} className="no-print" sx={{ mb: 2 }}>
        <Button variant="outlined" startIcon={<ArrowBack />} onClick={() => router.push("/admin/salary")}>
          Back
        </Button>
        <Button variant="contained" startIcon={<Download />} onClick={() => window.print()}>
          Download PDF
        </Button>
        <Button variant="outlined" startIcon={<Print />} onClick={() => window.print()}>
          Print
        </Button>
      </Stack>

      <Box className="pdf-page" sx={{ width: "210mm", minHeight: "297mm", backgroundColor: "#fff", mx: "auto", p: "12mm", boxSizing: "border-box" }}>
        <SalarySlipDocument
          record={record}
          teacherName={teacherProfile?.user?.name}
          teacherProfile={teacherProfile}
          school={school}
        />
      </Box>

      {/* Same print pattern already used by /portal/final-results/pdf and /portal/salary/slip */}
      <style jsx global>{`
        @page { size: A4; margin: 0; }
        @media print {
          html, body { margin: 0 !important; padding: 0 !important; background: white !important; }
          body * { visibility: hidden; }
          .pdf-page, .pdf-page * { visibility: visible; }
          .pdf-page { position: absolute; left: 0; top: 0; width: 100%; min-height: auto !important; padding: 0 !important; margin: 0 !important; background: white !important; }
          .no-print { display: none !important; }
          table { page-break-inside: avoid; }
        }
      `}</style>
    </Box>
  );
}

export default function AdminSalarySlipPage() {
  return (
    <Suspense fallback={<Box sx={{ display: "flex", justifyContent: "center", py: 8 }}><CircularProgress /></Box>}>
      <SlipContent />
    </Suspense>
  );
}
