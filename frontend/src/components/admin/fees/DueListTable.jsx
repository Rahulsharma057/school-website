"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import {
  Box,
  Button,
  InputAdornment,
  MenuItem,
  Paper,
  Stack,
  Switch,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";

import { DataGrid } from "@mui/x-data-grid";
import SmsIcon from "@mui/icons-material/Sms";
import SearchIcon from "@mui/icons-material/Search";
import RestartAltIcon from "@mui/icons-material/RestartAlt";
import GroupsOutlinedIcon from "@mui/icons-material/GroupsOutlined";
import ErrorOutlineIcon from "@mui/icons-material/ErrorOutline";
import DoneAllIcon from "@mui/icons-material/DoneAll";
import PhoneDisabledIcon from "@mui/icons-material/PhoneDisabled";
import { toast } from "react-toastify";

import { useClasses } from "@/hooks/useClasses";
import { useSectionsByClass } from "@/hooks/useSections";
import { useAcademicSessions } from "@/hooks/useAcademicSessions";
import { useDueList } from "@/hooks/fees/useStudentFee";

import { buildSmsLink, buildDueReminderMessage } from "@/utils/smsHelper";

import LoadingSkeleton from "@/components/common/LoadingSkeleton";
import EmptyState from "@/components/common/EmptyState";
import SendReminderQueueDialog from "./SendReminderQueueDialog";

/* =========================================================
   THEME — baaki ERP pages wali same theme
========================================================= */

const THEME = {
  primary: "#6B12B7",
  primarySoft: "rgba(107, 18, 183, 0.08)",
  primarySoftHover: "rgba(107, 18, 183, 0.14)",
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

const PRIMARY_BTN_SX = {
  height: `${CONTROL_H}px`,
  px: 1.5,
  fontSize: "12px",
  fontWeight: 600,
  textTransform: "none",
  borderRadius: "6px",
  boxShadow: "none",
  bgcolor: THEME.primary,
  color: "#fff",
  "&:hover": { bgcolor: "#5a0f9c", boxShadow: "none" },
  "&.Mui-disabled": { bgcolor: "#b0b3b8", color: "#e0e0e0" },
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

const fmtMoney = (n) => `₹${Number(n || 0).toLocaleString("en-IN")}`;

const getSessionLabel = (session) =>
  session?.displayName || session?.code || session?.name || "Untitled Session";

export default function DueListTable() {
  const router = useRouter();

  const [academicSessionId, setAcademicSessionId] = useState("");
  const [classId, setClassId] = useState("");
  const [sectionId, setSectionId] = useState("");
  const [onlyOverdue, setOnlyOverdue] = useState(false);
  const [search, setSearch] = useState("");

  // MUI X DataGrid v9 uses Set for selected row IDs
  const [selectedIds, setSelectedIds] = useState(new Set());

  const [queueOpen, setQueueOpen] = useState(false);

  const { data: classesData } = useClasses();
  const classes = classesData || [];
  const { data: academicSessions = [] } = useAcademicSessions();

  const selectedClass = useMemo(() => classes.find((c) => c._id === classId) || null, [classes, classId]);
  const classHasSections = Boolean(selectedClass?.hasSections);
  const { data: sections = [], isLoading: sectionsLoading } = useSectionsByClass(
    classHasSections ? classId : undefined,
  );

  const handleClassChange = (value) => {
    setClassId(value);
    setSectionId(""); // changing class must never keep a stale section selected
  };

  const { data, isLoading, isError } = useDueList({
    classId: classId || undefined,
    academicSession: academicSessionId || undefined,
    sectionId: classHasSections ? sectionId || undefined : undefined,
    onlyOverdue: onlyOverdue ? "true" : undefined,
  });

  // --------------------------------------------------
  // Rows
  // --------------------------------------------------

  const rows = useMemo(() => {
    const mapped = (data || []).map((r) => ({
      ...r,
      id: r._id,
    }));

    if (!search.trim()) {
      return mapped;
    }

    const q = search.trim().toLowerCase();

    return mapped.filter((r) => {
      const name = r.student?.user?.name || "";
      const roll = r.student?.rollNumber;

      return (
        name.toLowerCase().includes(q) ||
        String(roll ?? "")
          .toLowerCase()
          .includes(q)
      );
    });
  }, [data, search]);

  // --------------------------------------------------
  // Build reminder
  // --------------------------------------------------

  const buildReminderFor = (row) => {
    const name = row.student?.user?.name || "Student";
    const phone = row.student?.parent?.phone || null;

    const message = buildDueReminderMessage({
      studentName: name,

      className: row.class
        ? `${row.class.className || ""}${row.section?.name ? ` - ${row.section.name}` : ""}`.trim()
        : "",

      totalDue: row.totalDue,

      academicYear: row.academicYear,
    });

    return {
      id: row.id,
      name,
      phone,
      message,
    };
  };

  // --------------------------------------------------
  // Single reminder
  // --------------------------------------------------

  const handleSingleRemind = (row) => {
    const { phone, message } = buildReminderFor(row);

    if (!phone) {
      toast.error(
        `No parent phone on file for ${
          row.student?.user?.name || "this student"
        }`,
      );

      return;
    }

    const link = buildSmsLink(phone, message);

    window.location.href = link;
  };

  // --------------------------------------------------
  // Selected reminder queue
  // --------------------------------------------------

  const selectedQueue = useMemo(() => {
    return rows.filter((row) => selectedIds.has(row.id)).map(buildReminderFor);
  }, [rows, selectedIds]);

  // --------------------------------------------------
  // Top cards
  // --------------------------------------------------

  const stats = useMemo(() => {
    const noPhone = rows.filter((r) => !r.student?.parent?.phone).length;

    return {
      students: rows.length,
      due: rows.reduce((sum, r) => sum + Number(r.totalDue || 0), 0),
      paid: rows.reduce((sum, r) => sum + Number(r.totalPaid || 0), 0),
      noPhone,
    };
  }, [rows]);

  const hasFilters = Boolean(academicSessionId || classId || sectionId || search || onlyOverdue);

  const resetFilters = () => {
    setAcademicSessionId("");
    setClassId("");
    setSectionId("");
    setSearch("");
    setOnlyOverdue(false);
  };

  // --------------------------------------------------
  // DataGrid columns
  // --------------------------------------------------

  const columns = [
    {
      field: "student",
      headerName: "Student",
      flex: 1,
      minWidth: 190,
      sortable: false,

      renderCell: ({ row }) => (
        <Box sx={{ minWidth: 0 }}>
          <Typography noWrap sx={{ fontSize: "12.5px", fontWeight: 600, color: "#111" }}>
            {row.student?.user?.name || "--"}
          </Typography>

          <Typography noWrap sx={{ fontSize: "11px", color: THEME.muted }}>
            Roll #{row.student?.rollNumber ?? "-"}
          </Typography>
        </Box>
      ),
    },

    {
      field: "class",
      headerName: "Class",
      width: 100,

      renderCell: ({ value }) => (
        <Typography noWrap sx={{ fontSize: "12.5px", color: "#111" }}>
          {value?.className || "--"}
        </Typography>
      ),
    },

    {
      field: "section",
      headerName: "Section",
      width: 90,
      align: "center",
      headerAlign: "center",

      renderCell: ({ value }) =>
        value?.name ? (
          <Tag label={value.name} bg={THEME.infoSoft} color={THEME.info} />
        ) : (
          <Typography sx={{ fontSize: "12.5px", color: THEME.muted }}>--</Typography>
        ),
    },

    {
      field: "phone",
      headerName: "Parent Phone",
      width: 140,
      sortable: false,

      renderCell: ({ row }) =>
        row.student?.parent?.phone ? (
          <Typography noWrap sx={{ fontSize: "12.5px", color: "#111" }}>
            {row.student.parent.phone}
          </Typography>
        ) : (
          <Tag label="Not on file" bg="#f1f2f4" color="#4b5563" />
        ),
    },

    {
      field: "totalAmount",
      headerName: "Total",
      width: 110,
      align: "right",
      headerAlign: "right",

      renderCell: ({ value }) => (
        <Typography sx={{ fontSize: "12.5px", color: "#111", width: "100%" }}>
          {fmtMoney(value)}
        </Typography>
      ),
    },

    {
      field: "totalPaid",
      headerName: "Paid",
      width: 110,
      align: "right",
      headerAlign: "right",

      renderCell: ({ value }) => (
        <Typography
          sx={{ fontSize: "12.5px", fontWeight: 600, color: THEME.success, width: "100%" }}
        >
          {fmtMoney(value)}
        </Typography>
      ),
    },

    {
      field: "totalDue",
      headerName: "Due",
      width: 120,
      align: "right",
      headerAlign: "right",

      renderCell: ({ value }) => (
        <Typography
          sx={{ fontSize: "12.5px", fontWeight: 700, color: THEME.danger, width: "100%" }}
        >
          {fmtMoney(value)}
        </Typography>
      ),
    },

    {
      field: "status",
      headerName: "Status",
      width: 105,
      align: "center",
      headerAlign: "center",

      renderCell: ({ value }) => (
        <Tag
          label={value}
          bg={value === "PARTIAL" ? THEME.warningSoft : THEME.dangerSoft}
          color={value === "PARTIAL" ? THEME.warning : THEME.danger}
        />
      ),
    },

    {
      field: "actions",
      headerName: "Remind",
      width: 86,
      sortable: false,
      filterable: false,
      align: "center",
      headerAlign: "center",

      renderCell: ({ row }) => {
        const phone = row.student?.parent?.phone;

        return (
          <Tooltip title={phone ? "Send SMS reminder" : "No parent phone on file"}>
            <Box component="span">
              <Box
                component="button"
                disabled={!phone}
                onClick={(e) => {
                  e.stopPropagation();
                  handleSingleRemind(row);
                }}
                sx={{
                  width: 26,
                  height: 26,
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  cursor: "pointer",
                  border: "1px solid",
                  borderColor: THEME.divider,
                  borderRadius: "5px",
                  bgcolor: "#fff",
                  color: THEME.success,
                  "&:hover": { bgcolor: THEME.successSoft, borderColor: THEME.success },
                  "&:disabled": {
                    cursor: "default",
                    color: "#c4c6ca",
                    bgcolor: "#f7f7f9",
                    "&:hover": { borderColor: THEME.divider, bgcolor: "#f7f7f9" },
                  },
                }}
              >
                <SmsIcon sx={{ fontSize: "15px" }} />
              </Box>
            </Box>
          </Tooltip>
        );
      },
    },
  ];

  // --------------------------------------------------
  // UI
  // --------------------------------------------------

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
          value={isLoading ? "--" : stats.students}
          color={THEME.primary}
          bg={THEME.primarySoft}
        />

        <SummaryCard
          icon={<ErrorOutlineIcon />}
          label="Total Due"
          value={isLoading ? "--" : fmtMoney(stats.due)}
          color={THEME.danger}
          bg={THEME.dangerSoft}
        />

        <SummaryCard
          icon={<DoneAllIcon />}
          label="Collected"
          value={isLoading ? "--" : fmtMoney(stats.paid)}
          color={THEME.success}
          bg={THEME.successSoft}
        />

        <SummaryCard
          icon={<PhoneDisabledIcon />}
          label="No Phone"
          value={isLoading ? "--" : stats.noPhone}
          color={THEME.warning}
          bg={THEME.warningSoft}
        />
      </Stack>

      {/* MAIN BOX */}
      <Paper elevation={0} sx={{ ...CARD_SX, mb: 2 }}>
        {/* HEADER — title + filters + send reminders */}
        <Stack
          direction={{ xs: "column", lg: "row" }}
          justifyContent="space-between"
          alignItems={{ xs: "stretch", lg: "flex-end" }}
          spacing={1.25}
          sx={STRIP_SX}
        >
          <Box sx={{ minWidth: 0, pb: { lg: 0.25 } }}>
            <Typography sx={{ fontSize: "15px", fontWeight: 600, color: "#111", lineHeight: 1.3 }}>
              Due List
            </Typography>

            <Typography sx={{ fontSize: "11.5px", color: THEME.muted, mt: 0.25 }}>
              Pending dues wale students — row par click karke record kholein.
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
            {/* Academic Session */}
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
                  renderValue: (value) => {
                    if (!value) return "All sessions";
                    const session = academicSessions.find((s) => s._id === value);
                    return session ? getSessionLabel(session) : "--";
                  },
                }}
                sx={{ ...FIELD_SX, width: 165 }}
              >
                <MenuItem value="">All sessions</MenuItem>
                {academicSessions.map((session) => (
                  <MenuItem key={session._id} value={session._id}>
                    {getSessionLabel(session)}
                    {session.isActive ? " (Active)" : ""}
                  </MenuItem>
                ))}
              </TextField>
            </Box>

            {/* Class */}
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
                    value ? classes.find((c) => c._id === value)?.className || "--" : "All classes",
                }}
                sx={{ ...FIELD_SX, width: 140 }}
              >
                <MenuItem value="">All classes</MenuItem>

                {classes.map((c) => (
                  <MenuItem key={c._id} value={c._id}>
                    {c.className}
                  </MenuItem>
                ))}
              </TextField>
            </Box>

            {/* Section — only meaningful once a sectioned class is picked */}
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
                      value
                        ? sections.find((s) => s._id === value)?.name || "--"
                        : sectionsLoading
                          ? "Loading..."
                          : "All sections",
                  }}
                  sx={{ ...FIELD_SX, width: 120 }}
                >
                  <MenuItem value="">All sections</MenuItem>
                  {sections.map((section) => (
                    <MenuItem key={section._id} value={section._id}>
                      {section.name}
                    </MenuItem>
                  ))}
                </TextField>
              </Box>
            )}

            {/* Search */}
            <Box>
              <Typography sx={FIELD_LABEL_SX}>Search</Typography>

              <TextField
                size="small"
                placeholder="Name / roll no."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchIcon sx={{ fontSize: "16px", color: THEME.muted }} />
                    </InputAdornment>
                  ),
                }}
                sx={{ ...FIELD_SX, width: { xs: "100%", sm: 190 } }}
              />
            </Box>

            {/* Overdue */}
            <Stack
              direction="row"
              alignItems="center"
              spacing={0.25}
              sx={{
                height: `${CONTROL_H}px`,
                pl: 1,
                pr: 0.5,
                border: "1px solid",
                borderColor: onlyOverdue ? THEME.primary : THEME.divider,
                borderRadius: "6px",
                bgcolor: onlyOverdue ? THEME.primarySoft : "#fff",
              }}
            >
              <Typography
                sx={{
                  fontSize: "11.5px",
                  fontWeight: 600,
                  whiteSpace: "nowrap",
                  color: onlyOverdue ? THEME.primary : THEME.muted,
                }}
              >
                Only Overdue
              </Typography>

              <Switch
                size="small"
                checked={onlyOverdue}
                onChange={(e) => setOnlyOverdue(e.target.checked)}
                sx={{
                  "& .MuiSwitch-switchBase.Mui-checked": { color: THEME.primary },
                  "& .MuiSwitch-switchBase.Mui-checked + .MuiSwitch-track": {
                    backgroundColor: THEME.primary,
                  },
                }}
              />
            </Stack>

            <Tooltip title={hasFilters ? "Reset filters" : "Koi filter laga nahi hai"}>
              <Box component="span">
                <Box
                  component="button"
                  disabled={!hasFilters}
                  onClick={resetFilters}
                  sx={ICON_BTN_SX}
                >
                  <RestartAltIcon sx={{ fontSize: "17px" }} />
                </Box>
              </Box>
            </Tooltip>

            {/* Send reminders */}
            <Button
              startIcon={<SmsIcon sx={{ fontSize: "16px" }} />}
              disabled={selectedIds.size === 0}
              onClick={() => setQueueOpen(true)}
              variant="contained"
              color="inherit"
              disableElevation
              sx={{ ...PRIMARY_BTN_SX, flexShrink: 0 }}
            >
              Send Reminders {selectedIds.size > 0 ? `(${selectedIds.size})` : ""}
            </Button>
          </Stack>
        </Stack>

        {/* SELECTION STRIP */}
        {selectedIds.size > 0 && (
          <Stack
            direction="row"
            alignItems="center"
            justifyContent="space-between"
            spacing={1}
            sx={{
              px: 2,
              py: 0.75,
              borderBottom: "1px solid",
              borderColor: THEME.divider,
              bgcolor: THEME.primarySoft,
            }}
          >
            <Typography sx={{ fontSize: "11.5px", fontWeight: 600, color: THEME.primary }}>
              {selectedIds.size} selected
              {selectedQueue.filter((q) => !q.phone).length > 0
                ? ` · ${selectedQueue.filter((q) => !q.phone).length} without phone`
                : ""}
            </Typography>

            <Box
              component="button"
              onClick={() => setSelectedIds(new Set())}
              sx={{
                border: "none",
                bgcolor: "transparent",
                cursor: "pointer",
                p: 0,
                fontSize: "11px",
                fontWeight: 600,
                color: THEME.primary,
                "&:hover": { textDecoration: "underline" },
              }}
            >
              Clear selection
            </Box>
          </Stack>
        )}

        {/* Loading */}
        {isLoading ? (
          <Box sx={{ p: 2 }}>
            <LoadingSkeleton />
          </Box>
        ) : isError ? (
          <Box sx={{ py: 3 }}>
            <EmptyState title="Unable to load due list" />
          </Box>
        ) : rows.length === 0 ? (
          <Box sx={{ py: 3 }}>
            <EmptyState
              title="No dues found"
              description={
                search
                  ? "Search se koi student match nahi hua."
                  : "Yahan ke saare fee records fully paid hain, ya filter se match nahi hue."
              }
            />
          </Box>
        ) : (
          <Box sx={{ width: "100%", bgcolor: "#fff" }}>
            <DataGrid
              autoHeight
              rows={rows}
              columns={columns}
              checkboxSelection
              disableRowSelectionOnClick
              disableColumnMenu
              // MUI X DataGrid v9 selection model
              rowSelectionModel={{
                type: "include",
                ids: selectedIds,
              }}
              onRowSelectionModelChange={(model) => {
                setSelectedIds(model.ids);
              }}
              // checkbox / remind cell par click navigate na kare
              onCellClick={(params) => {
                if (params.field === "__check__" || params.field === "actions") return;
                router.push(`/admin/fees/students/${params.id}`);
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

                // CHECKBOXES — header wala white, rows wala purple
                "& .MuiDataGrid-columnHeader .MuiCheckbox-root": { color: "#fff" },
                "& .MuiDataGrid-cell .MuiCheckbox-root": {
                  color: "#c4c6ca",
                  "&.Mui-checked, &.MuiCheckbox-indeterminate": { color: THEME.primary },
                },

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
                "& .MuiDataGrid-cellCheckbox": { justifyContent: "center" },

                "& .zebra-row": { bgcolor: THEME.zebra },
                "& .MuiDataGrid-row:hover": { bgcolor: THEME.primarySoft },
                "& .MuiDataGrid-row.Mui-selected": {
                  bgcolor: THEME.primarySoft,
                  "&:hover": { bgcolor: THEME.primarySoftHover },
                },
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

      {/* Reminder Queue */}
      <SendReminderQueueDialog
        open={queueOpen}
        onClose={() => setQueueOpen(false)}
        queue={selectedQueue}
      />
    </Box>
  );
}