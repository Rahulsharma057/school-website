"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import {
  Box,
  InputAdornment,
  MenuItem,
  Paper,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import { DataGrid } from "@mui/x-data-grid";
import { toast } from "react-toastify";

import GroupsOutlinedIcon from "@mui/icons-material/GroupsOutlined";
import CurrencyRupeeIcon from "@mui/icons-material/CurrencyRupee";
import DoneAllIcon from "@mui/icons-material/DoneAll";
import ErrorOutlineIcon from "@mui/icons-material/ErrorOutline";
import SearchIcon from "@mui/icons-material/Search";
import RestartAltIcon from "@mui/icons-material/RestartAlt";

import { useClasses } from "@/hooks/useClasses";
import { useSectionsByClass } from "@/hooks/useSections";
import { useAcademicSessions } from "@/hooks/useAcademicSessions";
import { useStudentsByClass } from "@/hooks/useStudent";
import { useClassFeeSummary } from "@/hooks/fees/useStudentFee";

import LoadingSkeleton from "@/components/common/LoadingSkeleton";
import EmptyState from "@/components/common/EmptyState";

/* =========================================================
   THEME — baaki ERP pages wali same theme
========================================================= */

const THEME = {
  primary: "#6B12B7",
  primarySoft: "rgba(107, 18, 183, 0.08)",
  divider: "#e5e7eb",
  zebra: "#fafafa",
  muted: "#6b7280",
  success: "#1d9e75",
  successSoft: "#e1f5ee",
  warning: "#854f0b",
  warningSoft: "#faeeda",
  danger: "#a32d2d",
  dangerSoft: "#fcebeb",
  info: "#185fa5",
  infoSoft: "#e6f1fb",
};

const CONTROL_H = 32;
const ROW_H = 44;
const HEADER_H = 38;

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

const FIELD_SX = {
  "& .MuiOutlinedInput-root": {
    height: `${CONTROL_H}px`,
    borderRadius: "6px",
    bgcolor: "#fff",
    fontSize: "12.5px",
    "& .MuiSelect-select": { py: 0, display: "flex", alignItems: "center", fontSize: "12.5px" },
    "& input": { fontSize: "12.5px", padding: "6px 8px" },
    "& .MuiOutlinedInput-notchedOutline": { borderColor: THEME.divider },
    "&:hover .MuiOutlinedInput-notchedOutline": { borderColor: THEME.primary },
    "&.Mui-focused .MuiOutlinedInput-notchedOutline": {
      borderColor: THEME.primary,
      borderWidth: "1px",
    },
  },
};

const FIELD_LABEL_SX = {
  fontSize: "11px",
  fontWeight: 600,
  letterSpacing: "0.3px",
  textTransform: "uppercase",
  color: THEME.muted,
  mb: 0.5,
};

const MENU_PROPS = {
  PaperProps: {
    sx: {
      maxHeight: 300,
      borderRadius: "6px",
      border: "1px solid",
      borderColor: THEME.divider,
      boxShadow: "0 4px 14px rgba(0,0,0,0.08)",
      "& .MuiMenuItem-root": { fontSize: "12.5px", minHeight: 30 },
      "& .Mui-selected": { bgcolor: `${THEME.primarySoft} !important` },
    },
  },
};

const ICON_BTN_SX = {
  width: CONTROL_H,
  height: CONTROL_H,
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  cursor: "pointer",
  border: "1px solid",
  borderColor: THEME.divider,
  borderRadius: "6px",
  bgcolor: "#fff",
  color: THEME.muted,
  "&:hover": { color: THEME.primary, borderColor: THEME.primary, bgcolor: THEME.primarySoft },
  "&:disabled": {
    cursor: "default",
    color: "#c4c6ca",
    bgcolor: "#f7f7f9",
    "&:hover": { color: "#c4c6ca", borderColor: THEME.divider, bgcolor: "#f7f7f9" },
  },
};

const STATUS_STYLES = {
  PAID: { bg: THEME.successSoft, color: THEME.success },
  PARTIAL: { bg: THEME.warningSoft, color: THEME.warning },
  PENDING: { bg: "#f1f2f4", color: "#4b5563" },
};

/* =========================================================
   PIECES
========================================================= */

function Tag({ label, bg, color }) {
  return (
    <Box
      component="span"
      sx={{
        display: "inline-block",
        px: 0.75,
        py: "2px",
        borderRadius: "4px",
        fontSize: "10.5px",
        fontWeight: 600,
        letterSpacing: "0.3px",
        lineHeight: 1.5,
        whiteSpace: "nowrap",
        bgcolor: bg,
        color,
      }}
    >
      {label}
    </Box>
  );
}

function SummaryCard({ icon, label, value, color, bg }) {
  return (
    <Paper
      elevation={0}
      sx={{
        flex: 1,
        minWidth: 0,
        px: 1.5,
        py: 1.25,
        display: "flex",
        alignItems: "center",
        gap: 1.25,
        border: "1px solid",
        borderColor: THEME.divider,
        borderRadius: "8px",
        bgcolor: "#fff",
      }}
    >
      <Box
        sx={{
          width: 32,
          height: 32,
          flexShrink: 0,
          borderRadius: "6px",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          bgcolor: bg,
          color,
          "& svg": { fontSize: "18px" },
        }}
      >
        {icon}
      </Box>

      <Box sx={{ minWidth: 0 }}>
        <Typography
          noWrap
          sx={{
            fontSize: "10.5px",
            fontWeight: 600,
            letterSpacing: "0.3px",
            textTransform: "uppercase",
            color: THEME.muted,
          }}
        >
          {label}
        </Typography>

        <Typography
          noWrap
          sx={{ fontSize: "16px", fontWeight: 700, color: "#111", lineHeight: 1.2 }}
        >
          {value}
        </Typography>
      </Box>
    </Paper>
  );
}

// null / undefined amount pe crash na ho
const fmtMoney = (n) => `₹${Number(n || 0).toLocaleString("en-IN")}`;

const getSessionLabel = (session) =>
  session?.displayName || session?.code || session?.name || "Untitled Session";

export default function CollectFeeStudentList() {
  const router = useRouter();
  const [academicSessionId, setAcademicSessionId] = useState("");
  const [classId, setClassId] = useState("");
  const [sectionId, setSectionId] = useState("");
  const [search, setSearch] = useState("");

  // FIX: this screen used to source its "Class" dropdown from the
  // separate, unrelated SchoolClass model (a Syllabus-only catalog —
  // see classController.js/schoolClassController.js), so every
  // selection here produced an id that matched no actual student. It
  // now uses the same Class model StudentEnrollment itself references.
  const { data: classes = [] } = useClasses();
  const { data: academicSessions = [] } = useAcademicSessions();

  const selectedClass = classes.find((c) => c._id === classId) || null;
  const classHasSections = Boolean(selectedClass?.hasSections);

  const { data: sections = [], isLoading: sectionsLoading } = useSectionsByClass(
    classHasSections ? classId : undefined,
  );

  const handleClassChange = (value) => {
    setClassId(value);
    setSectionId(""); // changing class must never keep a stale section selected
  };

  const { data: studentsData, isLoading: loadingStudents } = useStudentsByClass(
    classId,
    { all: true, section: classHasSections ? sectionId : undefined },
    { enabled: Boolean(classId) && (!classHasSections || Boolean(sectionId)) },
  );
  const students = studentsData?.students || [];

  const { data: feeSummary, isLoading: loadingSummary } = useClassFeeSummary({
    classId: classId || undefined,
    academicSession: academicSessionId || undefined,
    sectionId: classHasSections ? sectionId || undefined : undefined,
  });

  // Merge the class roster with fee records (if a session is selected)
  // so every student shows up — including those with NO fee assigned
  // yet — rather than only the ones getClassFeeSummary already knows about.
  const rows = useMemo(() => {
    if (!students.length) return [];

    const feeByStudentId = new Map((feeSummary || []).map((f) => [String(f.student?._id), f]));

    return students
      .map((s) => {
        const fee = feeByStudentId.get(String(s._id));
        return {
          id: s._id,
          studentId: s._id,
          feeId: fee?._id || null,
          name: s.user?.name || "—",
          email: s.user?.email || "",
          rollNumber: s.rollNumber,
          admissionNumber: s.admissionNumber,
          hasFee: Boolean(fee),
          totalAmount: fee?.totalAmount ?? null,
          totalPaid: fee?.totalPaid ?? null,
          totalDue: fee?.totalDue ?? null,
          status: fee?.status || null,
        };
      })
      .filter((r) => {
        if (!search.trim()) return true;
        const q = search.toLowerCase();
        // rollNumber/admissionNumber can come back as a Number from the
        // API — coerce to string before calling string methods.
        return (
          r.name.toLowerCase().includes(q) ||
          String(r.rollNumber ?? "").toLowerCase().includes(q) ||
          String(r.admissionNumber ?? "").toLowerCase().includes(q)
        );
      });
  }, [students, feeSummary, search]);

  const classReady = Boolean(classId) && (!classHasSections || Boolean(sectionId));

  // =========================
  // TOP CARDS — selection hone tak "--"
  // =========================

  const stats = useMemo(() => {
    const withFee = rows.filter((r) => r.hasFee);

    return {
      students: rows.length,
      total: withFee.reduce((sum, r) => sum + Number(r.totalAmount || 0), 0),
      paid: withFee.reduce((sum, r) => sum + Number(r.totalPaid || 0), 0),
      due: withFee.reduce((sum, r) => sum + Number(r.totalDue || 0), 0),
      notAssigned: rows.length - withFee.length,
    };
  }, [rows]);

  const showStats = classReady && !loadingStudents;
  const dash = showStats ? null : "--";

  const columns = [
    {
      field: "name",
      headerName: "Student",
      flex: 1,
      minWidth: 200,
      renderCell: ({ row }) => (
        <Box sx={{ minWidth: 0 }}>
          <Typography noWrap sx={{ fontSize: "12.5px", fontWeight: 600, color: "#111" }}>
            {row.name}
          </Typography>

          <Typography noWrap sx={{ fontSize: "11px", color: THEME.muted }}>
            Roll #{row.rollNumber ?? "-"}
            {row.admissionNumber ? ` · Adm #${row.admissionNumber}` : ""}
          </Typography>
        </Box>
      ),
    },
    {
      field: "totalAmount",
      headerName: "Total",
      width: 120,
      align: "right",
      headerAlign: "right",
      renderCell: ({ row }) => (
        <Typography sx={{ fontSize: "12.5px", color: "#111", width: "100%" }}>
          {row.hasFee ? fmtMoney(row.totalAmount) : "--"}
        </Typography>
      ),
    },
    {
      field: "totalPaid",
      headerName: "Paid",
      width: 120,
      align: "right",
      headerAlign: "right",
      renderCell: ({ row }) => (
        <Typography
          sx={{ fontSize: "12.5px", fontWeight: 600, color: THEME.success, width: "100%" }}
        >
          {row.hasFee ? fmtMoney(row.totalPaid) : "--"}
        </Typography>
      ),
    },
    {
      field: "totalDue",
      headerName: "Due",
      width: 120,
      align: "right",
      headerAlign: "right",
      renderCell: ({ row }) => (
        <Typography
          sx={{
            fontSize: "12.5px",
            fontWeight: 700,
            width: "100%",
            color: !row.hasFee
              ? THEME.muted
              : Number(row.totalDue) > 0
                ? THEME.danger
                : THEME.success,
          }}
        >
          {row.hasFee ? fmtMoney(row.totalDue) : "--"}
        </Typography>
      ),
    },
    {
      field: "status",
      headerName: "Status",
      width: 130,
      sortable: false,
      align: "center",
      headerAlign: "center",
      renderCell: ({ row }) =>
        row.hasFee ? (
          <Tag
            label={row.status}
            bg={STATUS_STYLES[row.status]?.bg || "#f1f2f4"}
            color={STATUS_STYLES[row.status]?.color || "#4b5563"}
          />
        ) : (
          <Tag label="Not Assigned" bg={THEME.dangerSoft} color={THEME.danger} />
        ),
    },
  ];

  // =========================
  // RENDER
  // =========================

  return (
    <Box sx={{ width: "100%" }}>
      {/* SUMMARY CARDS */}
      <Stack
        direction={{ xs: "column", sm: "row" }}
        spacing={1}
        sx={{ mb: 1.5, flexWrap: { sm: "wrap" }, rowGap: { sm: 1 } }}
      >
        <SummaryCard
          icon={<GroupsOutlinedIcon />}
          label="Students"
          value={dash ?? stats.students}
          color={THEME.primary}
          bg={THEME.primarySoft}
        />

        <SummaryCard
          icon={<CurrencyRupeeIcon />}
          label="Total Fee"
          value={dash ?? fmtMoney(stats.total)}
          color={THEME.info}
          bg={THEME.infoSoft}
        />

        <SummaryCard
          icon={<DoneAllIcon />}
          label="Collected"
          value={dash ?? fmtMoney(stats.paid)}
          color={THEME.success}
          bg={THEME.successSoft}
        />

        <SummaryCard
          icon={<ErrorOutlineIcon />}
          label="Due"
          value={dash ?? fmtMoney(stats.due)}
          color={THEME.danger}
          bg={THEME.dangerSoft}
        />
      </Stack>

      {/* MAIN BOX */}
      <Paper elevation={0} sx={{ ...CARD_SX, mb: 2 }}>
        {/* HEADER — title + saare filters ek strip me */}
        <Stack
          direction={{ xs: "column", lg: "row" }}
          justifyContent="space-between"
          alignItems={{ xs: "stretch", lg: "flex-end" }}
          spacing={1.25}
          sx={STRIP_SX}
        >
          <Box sx={{ minWidth: 0, pb: { lg: 0.25 } }}>
            <Typography sx={{ fontSize: "15px", fontWeight: 600, color: "#111", lineHeight: 1.3 }}>
              Collect Fee
            </Typography>

            <Typography sx={{ fontSize: "11.5px", color: THEME.muted, mt: 0.25 }}>
              {showStats && stats.notAssigned > 0
                ? `${stats.students} students · ${stats.notAssigned} ko fee assign nahi hui`
                : "Student chunein — row par click karke fee collect karein."}
            </Typography>
          </Box>

          <Stack
            direction="row"
            spacing={0.75}
            alignItems="flex-end"
            flexWrap="wrap"
            rowGap={1}
            sx={{ flexShrink: 0 }}
          >
            <Box>
              <Typography sx={FIELD_LABEL_SX}>Session</Typography>

              <TextField
                select
                size="small"
                value={academicSessionId}
                onChange={(e) => setAcademicSessionId(e.target.value)}
                SelectProps={{
                  MenuProps: MENU_PROPS,
                  displayEmpty: true,
                  renderValue: (value) =>
                    value ? (
                      (() => {
                        const session = academicSessions.find((s) => s._id === value);
                        return session ? getSessionLabel(session) : "--";
                      })()
                    ) : (
                      <Box component="span" sx={{ color: THEME.muted }}>
                        Select Session
                      </Box>
                    ),
                }}
                sx={{ ...FIELD_SX, width: 170 }}
              >
                <MenuItem value="">
                  <em>Select Session</em>
                </MenuItem>
                {academicSessions.map((session) => (
                  <MenuItem key={session._id} value={session._id}>
                    {getSessionLabel(session)}
                    {session.isActive ? " (Active)" : ""}
                  </MenuItem>
                ))}
              </TextField>
            </Box>

            <Box>
              <Typography sx={FIELD_LABEL_SX}>Class</Typography>

              <TextField
                select
                size="small"
                value={classId}
                onChange={(e) => handleClassChange(e.target.value)}
                SelectProps={{
                  MenuProps: MENU_PROPS,
                  displayEmpty: true,
                  renderValue: (value) =>
                    value ? (
                      classes.find((c) => c._id === value)?.className || "--"
                    ) : (
                      <Box component="span" sx={{ color: THEME.muted }}>
                        Select Class
                      </Box>
                    ),
                }}
                sx={{ ...FIELD_SX, width: 150 }}
              >
                <MenuItem value="">
                  <em>Select Class</em>
                </MenuItem>
                {classes.map((c) => (
                  <MenuItem key={c._id} value={c._id}>
                    {c.className}
                  </MenuItem>
                ))}
              </TextField>
            </Box>

            {classHasSections && (
              <Box>
                <Typography sx={FIELD_LABEL_SX}>Section</Typography>

                <TextField
                  select
                  size="small"
                  value={sectionId}
                  onChange={(e) => setSectionId(e.target.value)}
                  disabled={sectionsLoading}
                  SelectProps={{
                    MenuProps: MENU_PROPS,
                    displayEmpty: true,
                    renderValue: (value) =>
                      value ? (
                        sections.find((s) => s._id === value)?.name || "--"
                      ) : (
                        <Box component="span" sx={{ color: THEME.muted }}>
                          {sectionsLoading ? "Loading..." : "Select"}
                        </Box>
                      ),
                  }}
                  sx={{ ...FIELD_SX, width: 120 }}
                >
                  <MenuItem value="">
                    <em>{sectionsLoading ? "Loading..." : "Select Section"}</em>
                  </MenuItem>
                  {sections.map((section) => (
                    <MenuItem key={section._id} value={section._id}>
                      {section.name}
                    </MenuItem>
                  ))}
                </TextField>
              </Box>
            )}

            <Box>
              <Typography sx={FIELD_LABEL_SX}>Search</Typography>

              <TextField
                size="small"
                placeholder="Name / roll / admission no."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchIcon sx={{ fontSize: "16px", color: THEME.muted }} />
                    </InputAdornment>
                  ),
                }}
                sx={{ ...FIELD_SX, width: { xs: "100%", sm: 220 } }}
              />
            </Box>

            <Tooltip title="Reset filters">
              <Box component="span">
                <Box
                  component="button"
                  disabled={!classId && !academicSessionId && !search}
                  onClick={() => {
                    setAcademicSessionId("");
                    setClassId("");
                    setSectionId("");
                    setSearch("");
                  }}
                  sx={ICON_BTN_SX}
                >
                  <RestartAltIcon sx={{ fontSize: "17px" }} />
                </Box>
              </Box>
            </Tooltip>
          </Stack>
        </Stack>

        {/* SESSION HINT — fee totals ke liye session zaroori hai */}
        {classReady && !academicSessionId && (
          <Stack
            direction="row"
            alignItems="center"
            spacing={0.75}
            sx={{
              mx: 2,
              mt: 1.5,
              px: 1.25,
              py: 0.9,
              borderRadius: "6px",
              border: "1px solid",
              borderColor: "#f0d9a8",
              bgcolor: THEME.warningSoft,
            }}
          >
            <ErrorOutlineIcon sx={{ fontSize: "16px", color: THEME.warning }} />

            <Typography sx={{ fontSize: "11.5px", color: THEME.warning }}>
              Fee totals dekhne ke liye Academic Session chunein.
            </Typography>
          </Stack>
        )}

        {/* TABLE */}
        {!classReady ? (
          <Box sx={{ py: 3 }}>
            <EmptyState
              title={!classId ? "Select a class to begin" : "Select a section"}
              description={
                !classId
                  ? "Upar se class chunein, uske students yahan dikhenge."
                  : "Is class me sections hain — ek section chunein."
              }
            />
          </Box>
        ) : loadingStudents || (academicSessionId && loadingSummary) ? (
          <Box sx={{ p: 2 }}>
            <LoadingSkeleton />
          </Box>
        ) : rows.length === 0 ? (
          <Box sx={{ py: 3 }}>
            <EmptyState
              title="No students found"
              description="Is class/section me koi active student nahi, ya search se match nahi hua."
            />
          </Box>
        ) : (
          <Box sx={{ width: "100%", bgcolor: "#fff" }}>
            <DataGrid
              autoHeight
              rows={rows}
              columns={columns}
              disableRowSelectionOnClick
              disableColumnMenu
              onRowClick={(params) => {
                // FIX: this used to push to /admin/fees/collect/:studentId, a
                // route that doesn't exist — every click 404'd. The actual
                // fee detail page lives at /admin/fees/students/:id and takes
                // the StudentFee document's own id, not the student's.
                if (!params.row.hasFee || !params.row.feeId) {
                  toast.info("No fee assigned to this student yet — use Assign Fee first.");
                  return;
                }
                router.push(`/admin/fees/students/${params.row.feeId}`);
              }}
              getRowHeight={() => ROW_H}
              columnHeaderHeight={HEADER_H}
              pageSizeOptions={[10, 25, 50, 100]}
              initialState={{ pagination: { paginationModel: { pageSize: 25, page: 0 } } }}
              getRowClassName={(params) =>
                params.indexRelativeToCurrentPage % 2 === 1 ? "zebra-row" : ""
              }
              sx={{
                border: "none",
                cursor: "pointer",
                fontSize: "12.5px",
                "--DataGrid-containerBackground": THEME.primary,

                // HEADER — purple, white, uppercase
                "& .MuiDataGrid-columnHeaders": {
                  bgcolor: THEME.primary,
                  borderBottom: "none",
                },
                "& .MuiDataGrid-columnHeader": {
                  bgcolor: THEME.primary,
                  color: "#fff",
                  px: 1.25,
                  "&:focus, &:focus-within": { outline: "none" },
                },
                "& .MuiDataGrid-columnHeaderTitle": {
                  fontSize: "11px",
                  fontWeight: 600,
                  letterSpacing: "0.4px",
                  textTransform: "uppercase",
                  color: "#fff",
                },
                "& .MuiDataGrid-columnSeparator": { color: "rgba(255,255,255,0.22)" },

                // SORT / MENU ICONS — white, bina grey circle ke
                "& .MuiDataGrid-iconButtonContainer": {
                  visibility: "visible",
                  width: "auto",
                  marginLeft: "2px",
                },
                "& .MuiDataGrid-iconButtonContainer .MuiIconButton-root": {
                  color: "#fff",
                  padding: "2px",
                  backgroundColor: "transparent",
                  "&:hover": { backgroundColor: "transparent" },
                  "&:active": { backgroundColor: "transparent" },
                  "&.Mui-focusVisible": { backgroundColor: "transparent" },
                  "& .MuiTouchRipple-root": { display: "none" },
                },
                "& .MuiDataGrid-sortIcon, & .MuiDataGrid-menuIcon, & .MuiDataGrid-menuIconButton": {
                  color: "#fff !important",
                  opacity: 1,
                  fill: "#fff",
                },

                // CELLS — vertical centering (alignment ka asli fix)
                "& .MuiDataGrid-cell": {
                  display: "flex",
                  alignItems: "center",
                  borderBottom: "1px solid",
                  borderColor: THEME.divider,
                  fontSize: "12.5px",
                  color: "#111",
                  px: 1.25,
                  "&:focus, &:focus-within": { outline: "none" },
                },
                "& .MuiDataGrid-cell--textCenter": { justifyContent: "center" },
                "& .MuiDataGrid-cell--textRight": {
                  justifyContent: "flex-end",
                  textAlign: "right",
                },

                "& .zebra-row": { bgcolor: THEME.zebra },
                "& .MuiDataGrid-row:hover": { bgcolor: THEME.primarySoft },
                "& .MuiDataGrid-row.Mui-hovered": { bgcolor: THEME.primarySoft },
                "& .MuiDataGrid-row:last-of-type .MuiDataGrid-cell": { borderBottom: "none" },

                // FOOTER / PAGINATION
                "& .MuiDataGrid-footerContainer": {
                  borderTop: "1px solid",
                  borderColor: THEME.divider,
                  minHeight: 42,
                  bgcolor: "#fcfcfd",
                },
                "& .MuiTablePagination-root": { fontSize: "11.5px", color: THEME.muted },
                "& .MuiTablePagination-selectLabel, & .MuiTablePagination-displayedRows": {
                  fontSize: "11.5px",
                  m: 0,
                },
                "& .MuiTablePagination-select": { fontSize: "11.5px" },
              }}
            />
          </Box>
        )}
      </Paper>
    </Box>
  );
}