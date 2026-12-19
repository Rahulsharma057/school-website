"use client";

import { Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";

import {
  Box,
  Button,
  CircularProgress,
  Paper,
  Stack,
  Typography,
} from "@mui/material";

import { Download, Print, ArrowBack, ReceiptLongOutlined } from "@mui/icons-material";

import { useTeacherSalaryHistory } from "@/hooks/useSalary";
import { useAllTeachers } from "@/hooks/useTeacher";
import { useSchoolPublicInfo } from "@/hooks/useSchool";
import SalarySlipDocument from "@/components/salary/SalarySlipDocument";

/* =========================================================
   THEME — baaki ERP pages wali same theme
========================================================= */

const THEME = {
  primary: "#6B12B7",
  primarySoft: "rgba(107, 18, 183, 0.08)",
  disabledBg: "#b0b3b8",
  disabledText: "#e0e0e0",
  divider: "#e5e7eb",
  zebra: "#fafafa",
  headerText: "#fff",
  muted: "#6b7280",

  success: "#1d9e75",
  successSoft: "#e1f5ee",
  successBorder: "#a9ddc9",
  warning: "#854f0b",
  warningSoft: "#faeeda",
  warningBorder: "#f0d9a8",
  danger: "#a32d2d",
  dangerSoft: "#fcebeb",
  info: "#185fa5",
  infoSoft: "#e6f1fb",
};

const CONTROL_H = 32;

const BTN_SX = {
  height: `${CONTROL_H}px`,
  minHeight: `${CONTROL_H}px`,
  px: 1.5,
  fontWeight: 500,
  fontSize: "12.5px",
  textTransform: "none",
  boxShadow: "none",
  borderRadius: "6px",
  whiteSpace: "nowrap",
};

const ICON_SX = { fontSize: "16px", marginRight: "5px" };

const CARD_SX = {
  border: "1px solid",
  borderColor: THEME.divider,
  borderRadius: "8px",
  overflow: "hidden",
  bgcolor: "#fff",
};

const STRIP_SX = {
  px: 2,
  py: 1.25,
  borderBottom: "1px solid",
  borderColor: THEME.divider,
  bgcolor: "#fcfcfd",
};

const TH_SX = {
  bgcolor: THEME.primary,
  color: THEME.headerText,
  fontWeight: 600,
  fontSize: "11.5px",
  letterSpacing: "0.5px",
  borderBottom: "none",
  py: 1,
  px: 1.5,
  whiteSpace: "nowrap",
};

const TD_SX = {
  fontSize: "12.5px",
  borderBottom: "1px solid",
  borderColor: THEME.divider,
  py: 0.85,
  px: 1.5,
};

const selectSx = {
  height: `${CONTROL_H}px`,
  bgcolor: "#fff",
  borderRadius: "6px",
  fontSize: "12.5px",

  "& .MuiOutlinedInput-notchedOutline": { borderColor: THEME.divider },
  "&:hover .MuiOutlinedInput-notchedOutline": { borderColor: THEME.primary },
  "&.Mui-focused .MuiOutlinedInput-notchedOutline": {
    borderColor: THEME.primary,
    borderWidth: 1,
  },

  "& .MuiSelect-select": {
    display: "flex",
    alignItems: "center",
    py: 0,
    px: 1.25,
    fontSize: "12.5px",
  },
};

const FIELD_SX = {
  "& .MuiInputBase-input": { fontSize: "13.5px" },
  "& .MuiInputLabel-root": { fontSize: "13.5px" },
  "& .MuiFormHelperText-root": { fontSize: "11.5px", marginLeft: "2px" },
  "& label.Mui-focused": { color: THEME.primary },
  "& .MuiOutlinedInput-root.Mui-focused .MuiOutlinedInput-notchedOutline": {
    borderColor: THEME.primary,
  },
};

const PRIMARY_BTN_SX = {
  ...BTN_SX,
  background: `${THEME.primary} !important`,
  color: "#fff",
  "&:hover": { background: `${THEME.primary} !important` },
  "&.Mui-disabled": {
    background: `${THEME.disabledBg} !important`,
    color: THEME.disabledText,
  },
};

const GHOST_BTN_SX = {
  ...BTN_SX,
  color: THEME.muted,
  borderColor: THEME.divider,
  bgcolor: "#fff",
  "&:hover": {
    borderColor: THEME.primary,
    backgroundColor: THEME.primarySoft,
    color: THEME.primary,
  },
  "&.Mui-disabled": {
    borderColor: THEME.divider,
    color: THEME.disabledBg,
    bgcolor: "#fff",
  },
};

const money = (n) => `₹${Number(n || 0).toLocaleString("en-IN")}`;


const months = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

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
      <Box sx={{ width: "100%", px: { xs: 1.5, sm: 2, md: 2.5 }, py: 0 }}>
        <Paper elevation={0} sx={{ ...CARD_SX }}>
          <Stack alignItems="center" sx={{ py: 6 }}>
            <CircularProgress size={26} sx={{ color: THEME.primary }} />
          </Stack>
        </Paper>
      </Box>
    );
  }

  if (!record) {
    return (
      <Box sx={{ width: "100%", px: { xs: 1.5, sm: 2, md: 2.5 }, py: 0 }}>
        <Paper elevation={0} sx={{ ...CARD_SX }}>
          <Stack alignItems="center" spacing={0.75} sx={{ py: 5, px: 2 }}>
            <Box
              sx={{
                width: 44,
                height: 44,
                mb: 0.5,
                borderRadius: "8px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                bgcolor: THEME.primarySoft,
                color: THEME.primary,
              }}
            >
              <ReceiptLongOutlined sx={{ fontSize: 22 }} />
            </Box>

            <Typography sx={{ fontSize: "13px", fontWeight: 500, color: "#111" }}>
              No salary record found
            </Typography>

            <Typography
              sx={{
                fontSize: "11.5px",
                color: THEME.muted,
                textAlign: "center",
                maxWidth: 420,
              }}
            >
              Is teacher / month ke liye salary abhi generate nahi hui hai.
            </Typography>

            <Button
              size="small"
              variant="outlined"
              color="inherit"
              onClick={() => router.push("/admin/salary")}
              sx={{ ...GHOST_BTN_SX, mt: 1, minWidth: 140 }}
            >
              <ArrowBack sx={ICON_SX} />
              Back to Salary
            </Button>
          </Stack>
        </Paper>
      </Box>
    );
  }

  return (
    <Box sx={{ width: "100%", px: { xs: 1.5, sm: 2, md: 2.5 }, py: 0 }}>
      {/* TOOLBAR */}
      <Paper elevation={0} className="no-print" sx={{ ...CARD_SX, mb: 1.5 }}>
        <Stack
          direction={{ xs: "column", sm: "row" }}
          justifyContent="space-between"
          alignItems={{ xs: "stretch", sm: "center" }}
          spacing={1}
          sx={STRIP_SX}
        >
          <Box sx={{ minWidth: 0 }}>
            <Typography
              noWrap
              sx={{ fontSize: "15px", fontWeight: 600, color: "#111", lineHeight: 1.3 }}
            >
              Salary Slip
            </Typography>

            <Typography noWrap sx={{ fontSize: "11.5px", color: THEME.muted, mt: 0.25 }}>
              {teacherProfile?.user?.name || "Teacher"} · {months[month - 1] || ""} {year}
            </Typography>
          </Box>

          <Stack direction="row" spacing={0.75} alignItems="center" sx={{ flexShrink: 0 }}>
            <Button
              size="small"
              variant="outlined"
              color="inherit"
              onClick={() => router.push("/admin/salary")}
              sx={{ ...GHOST_BTN_SX, minWidth: 92 }}
            >
              <ArrowBack sx={ICON_SX} />
              Back
            </Button>

            <Button
              size="small"
              variant="outlined"
              color="inherit"
              onClick={() => window.print()}
              sx={{ ...GHOST_BTN_SX, minWidth: 92 }}
            >
              <Print sx={ICON_SX} />
              Print
            </Button>

            <Button
              size="small"
              variant="contained"
              color="inherit"
              onClick={() => window.print()}
              sx={{ ...PRIMARY_BTN_SX, minWidth: 138 }}
            >
              <Download sx={ICON_SX} />
              Download PDF
            </Button>
          </Stack>
        </Stack>
      </Paper>

      {/* SLIP */}
      <Box
        className="pdf-page"
        sx={{
          width: "210mm",
          minHeight: "297mm",
          maxWidth: "100%",
          backgroundColor: "#fff",
          border: "1px solid",
          borderColor: THEME.divider,
          borderRadius: "8px",
          mx: "auto",
          mb: 2,
          p: "12mm",
          boxSizing: "border-box",
        }}
      >
        <SalarySlipDocument
          record={record}
          teacherName={teacherProfile?.user?.name}
          teacherProfile={teacherProfile}
          school={school}
        />
      </Box>

      {/* Same print pattern already used by /portal/final-results/pdf and /portal/salary/slip */}
      <style jsx global>{`
        @page {
          size: A4;
          margin: 0;
        }
        @media print {
          html,
          body {
            margin: 0 !important;
            padding: 0 !important;
            background: white !important;
          }
          body * {
            visibility: hidden;
          }
          .pdf-page,
          .pdf-page * {
            visibility: visible;
          }
          .pdf-page {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            min-height: auto !important;
            padding: 0 !important;
            margin: 0 !important;
            border: none !important;
            border-radius: 0 !important;
            background: white !important;
          }
          .no-print {
            display: none !important;
          }
          table {
            page-break-inside: avoid;
          }
        }
      `}</style>
    </Box>
  );
}

export default function AdminSalarySlipPage() {
  return (
    <Suspense
      fallback={
        <Box sx={{ display: "flex", justifyContent: "center", py: 6 }}>
          <CircularProgress size={26} sx={{ color: THEME.primary }} />
        </Box>
      }
    >
      <SlipContent />
    </Suspense>
  );
}