"use client";

import { useEffect, useMemo, useState } from "react";

import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  IconButton,
  MenuItem,
  Paper,
  Select,
  Stack,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Tooltip,
  Typography,
} from "@mui/material";

import {
  Delete,
  InfoOutlined,
  WeekendOutlined,
  AddOutlined,
  Close,
  EventBusy,
  EventAvailable,
  DateRange,
} from "@mui/icons-material";

import {
  useHolidaysByYear,
  useAddHoliday,
  useUpdateHoliday,
  useDeleteHoliday,
} from "@/hooks/useHoliday";

import { useSchool, useUpdateSchool } from "@/hooks/useSchool";
import { useAuth } from "@/context/AuthContext";

const currentYear = new Date().getFullYear();

const EMPTY_FORM = { title: "", date: "", endDate: "", type: "SCHOOL", description: "" };

const WEEKEND_DAY_OPTIONS = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"];

const HOLIDAY_TYPES = [
  { value: "NATIONAL", label: "National" },
  { value: "SCHOOL", label: "School" },
  { value: "FESTIVAL", label: "Festival" },
  { value: "OTHER", label: "Other" },
];

/* =========================================================
   THEME — baaki ERP pages wali same theme
========================================================= */

const THEME = {
  primary: "#6B12B7",
  primarySoft: "rgba(107, 18, 183, 0.08)",
  primarySoftHover: "rgba(107, 18, 183, 0.14)",
  errorHover: "#e63e39",
  disabledBg: "#b0b3b8",
  disabledText: "#e0e0e0",
  divider: "#e5e7eb",
  zebra: "#fafafa",
  headerText: "#fff",
  muted: "#6b7280",

  success: "#1d9e75",
  successSoft: "#e1f5ee",
  warning: "#854f0b",
  warningSoft: "#faeeda",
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

const TH_SX = {
  bgcolor: THEME.primary,
  color: THEME.headerText,
  fontWeight: 600,
  fontSize: "11.5px",
  letterSpacing: "0.5px",
  borderBottom: "none",
  py: 1,
  px: 1.75,
  whiteSpace: "nowrap",
};

const TD_SX = {
  fontSize: "12.5px",
  borderBottom: "1px solid",
  borderColor: THEME.divider,
  py: 0.9,
  px: 1.75,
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

const PAGE_SIZE_OPTIONS = [10, 25, 50];

const TYPE_STYLE = {
  NATIONAL: { bg: THEME.infoSoft, color: THEME.info },
  SCHOOL: { bg: THEME.primarySoft, color: THEME.primary },
  FESTIVAL: { bg: THEME.warningSoft, color: THEME.warning },
  OTHER: { bg: "#f1f2f4", color: "#4b5563" },
};

const fmt = (d) =>
  new Date(d).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

/* =========================================================
   SMALL UI PIECES
========================================================= */

function Dot() {
  return (
    <Box
      sx={{ width: 3, height: 3, borderRadius: "50%", bgcolor: THEME.muted, flexShrink: 0 }}
    />
  );
}

function Tag({ label, bg, color }) {
  return (
    <Box
      component="span"
      sx={{
        display: "inline-flex",
        alignItems: "center",
        height: "21px",
        px: 1,
        borderRadius: "10px",
        bgcolor: bg,
        color,
        fontSize: "11px",
        fontWeight: 600,
        letterSpacing: "0.3px",
        whiteSpace: "nowrap",
      }}
    >
      {label}
    </Box>
  );
}

function SummaryCard({ icon, label, value, color, bg }) {
  return (
    <Paper elevation={0} sx={{ ...CARD_SX, px: 1.25, py: 1 }}>
      <Stack direction="row" alignItems="center" spacing={1} sx={{ minWidth: 0 }}>
        <Box
          sx={{
            width: 30,
            height: 30,
            flexShrink: 0,
            borderRadius: "6px",
            bgcolor: bg,
            color,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            "& svg": { fontSize: 17 },
          }}
        >
          {icon}
        </Box>

        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography
            noWrap
            sx={{
              fontSize: "10.5px",
              fontWeight: 600,
              color: THEME.muted,
              letterSpacing: "0.4px",
              textTransform: "uppercase",
              lineHeight: 1.3,
            }}
          >
            {label}
          </Typography>

          <Typography
            sx={{
              fontSize: "18px",
              lineHeight: 1.2,
              fontWeight: 600,
              color: "#111",
              fontVariantNumeric: "tabular-nums",
            }}
          >
            {value}
          </Typography>
        </Box>
      </Stack>
    </Paper>
  );
}

/* =========================================================
   PAGE
========================================================= */

export default function HolidaysPage() {
  const { user } = useAuth();

  // Deciding school holidays is an admin/principal call — accountant can
  // see this calendar (it drives payroll) but not add/edit/delete it; the
  // backend's write routes already reject ACCOUNTANT, this just keeps the
  // buttons from being shown only to 403 on click.
  const canManageHolidays = ["SUPER_ADMIN", "ADMIN", "PRINCIPAL"].includes(user?.role);

  const [year, setYear] = useState(currentYear);

  const { data: holidays = [], isLoading } = useHolidaysByYear(year);
  const { mutate: addHoliday, isPending } = useAddHoliday();
  const { mutate: updateHoliday } = useUpdateHoliday();
  const { mutate: deleteHoliday } = useDeleteHoliday();

  // Weekly off days live on the SAME School.weekendDays field the
  // /admin/school settings page edits — this is just a second, more
  // convenient place to reach the exact same value (not a separate
  // copy), so saving here from Holidays and saving there from School
  // Settings always stay in sync automatically. attendanceHelpers.js's
  // getWeekendDayIndexes() is what actually reads this for every
  // attendance-marking block and salary working-day calculation.
  const { data: school } = useSchool();
  const { mutate: updateSchool, isPending: savingWeekend } = useUpdateSchool();
  const [weekendDays, setWeekendDays] = useState(["SUN", "SAT"]);
  const [weekendDirty, setWeekendDirty] = useState(false);

  useEffect(() => {
    if (school && !weekendDirty) {
      setWeekendDays(school.weekendDays?.length ? school.weekendDays : ["SUN", "SAT"]);
    }
  }, [school, weekendDirty]);

  const handleWeekendChange = (_, next) => {
    setWeekendDays(next || []);
    setWeekendDirty(true);
  };

  const saveWeekendDays = () => {
    updateSchool(
      { weekendDays },
      {
        onSuccess: () => {
          setWeekendDirty(false);
          setWeekendOpen(false);
        },
      },
    );
  };

  const [form, setForm] = useState(EMPTY_FORM);

  // ab dono sections dialog me — page compact rehta hai
  const [weekendOpen, setWeekendOpen] = useState(false);
  const [addOpen, setAddOpen] = useState(false);

  const handleOpenAdd = () => {
    setForm(EMPTY_FORM);
    setAddOpen(true);
  };

  const handleCloseAdd = () => {
    if (isPending) return;
    setAddOpen(false);
  };

  const handleCloseWeekend = () => {
    if (savingWeekend) return;

    // bina save kiye band kiya to school ki value wapas
    if (weekendDirty) {
      setWeekendDays(school?.weekendDays?.length ? school.weekendDays : ["SUN", "SAT"]);
      setWeekendDirty(false);
    }

    setWeekendOpen(false);
  };

  const handleAdd = () => {
    if (!form.title || !form.date) return;
    addHoliday(
      { ...form, endDate: form.endDate || undefined },
      {
        onSuccess: () => {
          setForm(EMPTY_FORM);
          setAddOpen(false);
        },
      },
    );
  };

  const handleToggleActive = (holiday) => {
    updateHoliday({ id: holiday._id, data: { isActive: !holiday.isActive } });
  };

  const handleDelete = (id) => {
    if (confirm("Delete this holiday?")) deleteHoliday(id);
  };

  const yearOptions = [currentYear - 1, currentYear, currentYear + 1];

  /* ---- counts + pagination ---- */

  const activeCount = holidays.filter((h) => h.isActive !== false).length;
  const inactiveCount = Math.max(holidays.length - activeCount, 0);

  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  useEffect(() => {
    setPage(0);
  }, [year, holidays.length]);

  const pagedHolidays = useMemo(() => {
    const start = page * rowsPerPage;
    return holidays.slice(start, start + rowsPerPage);
  }, [holidays, page, rowsPerPage]);

  return (
    <Box sx={{ width: "100%", px: { xs: 1.5, sm: 2, md: 2.5 }, py: 0 }}>
      {/* =================================================
          SUMMARY — sabse upar
      ================================================= */}

      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: {
            xs: "repeat(2, minmax(0, 1fr))",
            md: "repeat(4, minmax(0, 1fr))",
          },
          gap: 1,
          mb: 1.25,
        }}
      >
        <SummaryCard
          icon={<DateRange />}
          label="Holidays"
          value={holidays.length}
          color={THEME.info}
          bg={THEME.infoSoft}
        />

        <SummaryCard
          icon={<EventAvailable />}
          label="Active"
          value={activeCount}
          color={THEME.success}
          bg={THEME.successSoft}
        />

        <SummaryCard
          icon={<EventBusy />}
          label="Inactive"
          value={inactiveCount}
          color={THEME.warning}
          bg={THEME.warningSoft}
        />

        <SummaryCard
          icon={<WeekendOutlined />}
          label="Weekly off"
          value={weekendDays.length}
          color={THEME.primary}
          bg={THEME.primarySoft}
        />
      </Box>

      {/* =================================================
          MAIN BOX
      ================================================= */}

      <Paper elevation={0} sx={{ ...CARD_SX, mb: 2 }}>
        {/* HEADER — title + filter + buttons, sab ek line me */}
        <Stack
          direction={{ xs: "column", md: "row" }}
          justifyContent="space-between"
          alignItems={{ xs: "stretch", md: "center" }}
          spacing={1}
          sx={{
            px: 2,
            py: 1.25,
            borderBottom: "1px solid",
            borderColor: THEME.divider,
            bgcolor: "#fcfcfd",
          }}
        >
          <Box sx={{ minWidth: 0 }}>
            <Stack direction="row" alignItems="center" spacing={0.5}>
              <Typography
                noWrap
                sx={{ fontSize: "15px", fontWeight: 600, color: "#111", lineHeight: 1.3 }}
              >
                Holiday Calendar
              </Typography>

              <Tooltip title="Holiday aur weekly off dono jagah apply hote hain — in dino par attendance mark nahi hoti aur salary ke working-day count se bhi nikal diye jate hain.">
                <InfoOutlined sx={{ fontSize: "15px", color: THEME.muted }} />
              </Tooltip>
            </Stack>

            <Stack direction="row" alignItems="center" spacing={0.75} sx={{ mt: 0.25 }}>
              <Typography sx={{ fontSize: "11.5px", color: THEME.muted }}>
                {holidays.length} holidays in {year}
              </Typography>

              <Dot />

              <Typography noWrap sx={{ fontSize: "11.5px", color: THEME.muted }}>
                Weekly off: {weekendDays.length ? weekendDays.join(", ") : "none"}
              </Typography>

              {weekendDirty && (
                <>
                  <Dot />
                  <Typography sx={{ fontSize: "11.5px", color: THEME.warning, fontWeight: 500 }}>
                    unsaved
                  </Typography>
                </>
              )}
            </Stack>
          </Box>

          {/* FILTER + ACTIONS */}
          <Stack
            direction={{ xs: "column", sm: "row" }}
            alignItems={{ xs: "stretch", sm: "center" }}
            spacing={0.75}
            sx={{ flexShrink: 0 }}
          >
            <Select
              size="small"
              value={year}
              onChange={(e) => setYear(e.target.value)}
              renderValue={(v) => `Year: ${v}`}
              sx={{ ...selectSx, width: { xs: "100%", sm: 126 }, flexShrink: 0 }}
            >
              {yearOptions.map((y) => (
                <MenuItem key={y} value={y} sx={{ fontSize: "13px" }}>
                  {y}
                </MenuItem>
              ))}
            </Select>

            {canManageHolidays && (
              <>
                <Button
                  size="small"
                  variant="outlined"
                  color="inherit"
                  onClick={() => setWeekendOpen(true)}
                  sx={{
                    ...BTN_SX,
                    minWidth: 142,
                    color: weekendDirty ? THEME.warning : THEME.muted,
                    borderColor: weekendDirty ? "#f0d9a8" : THEME.divider,
                    bgcolor: weekendDirty ? THEME.warningSoft : "#fff",
                    "&:hover": {
                      borderColor: THEME.primary,
                      backgroundColor: THEME.primarySoft,
                      color: THEME.primary,
                    },
                  }}
                >
                  <WeekendOutlined sx={ICON_SX} />
                  Weekly Off ({weekendDays.length})
                </Button>

                <Button
                  size="small"
                  variant="contained"
                  color="inherit"
                  onClick={handleOpenAdd}
                  sx={{
                    ...BTN_SX,
                    minWidth: 128,
                    background: `${THEME.primary} !important`,
                    color: "#fff",
                    "&:hover": { background: `${THEME.primary} !important` },
                    "&.Mui-disabled": {
                      background: `${THEME.disabledBg} !important`,
                      color: THEME.disabledText,
                    },
                  }}
                >
                  <AddOutlined sx={ICON_SX} />
                  Add Holiday
                </Button>
              </>
            )}
          </Stack>
        </Stack>

        {/* TABLE */}
        <TableContainer
          sx={{
            width: "100%",
            overflowX: "auto",
            "&::-webkit-scrollbar": { width: 6, height: 6 },
            "&::-webkit-scrollbar-thumb": { bgcolor: THEME.divider, borderRadius: 10 },
          }}
        >
          <Table size="small" sx={{ minWidth: 760 }}>
            <TableHead>
              <TableRow>
                <TableCell align="center" sx={{ ...TH_SX, width: 60 }}>
                  S.NO.
                </TableCell>
                <TableCell sx={{ ...TH_SX, minWidth: 220 }}>TITLE</TableCell>
                <TableCell sx={{ ...TH_SX, minWidth: 200 }}>DATE</TableCell>
                <TableCell sx={{ ...TH_SX, width: 120 }}>TYPE</TableCell>
                <TableCell align="center" sx={{ ...TH_SX, width: 100 }}>
                  ACTIVE
                </TableCell>
                {canManageHolidays && (
                  <TableCell align="center" sx={{ ...TH_SX, width: 90 }}>
                    ACTION
                  </TableCell>
                )}
              </TableRow>
            </TableHead>

            <TableBody>
              {pagedHolidays.map((h, index) => {
                const typeStyle = TYPE_STYLE[h.type] || TYPE_STYLE.OTHER;

                return (
                  <TableRow
                    key={h._id}
                    sx={{
                      bgcolor: index % 2 === 1 ? THEME.zebra : "#fff",
                      "&:hover": { bgcolor: THEME.primarySoft },
                      "&:last-child td": { borderBottom: 0 },
                    }}
                  >
                    <TableCell align="center" sx={{ ...TD_SX, color: THEME.muted }}>
                      {page * rowsPerPage + index + 1}
                    </TableCell>

                    <TableCell sx={TD_SX}>
                      <Stack direction="row" alignItems="center" spacing={0.5}>
                        <Typography
                          noWrap
                          sx={{ fontSize: "13px", fontWeight: 500, color: "#111" }}
                        >
                          {h.title}
                        </Typography>

                        {h.description && (
                          <Tooltip title={h.description}>
                            <InfoOutlined sx={{ fontSize: "15px", color: THEME.muted }} />
                          </Tooltip>
                        )}
                      </Stack>
                    </TableCell>

                    <TableCell sx={{ ...TD_SX, color: THEME.muted, whiteSpace: "nowrap" }}>
                      {fmt(h.date)}
                      {h.endDate ? ` — ${fmt(h.endDate)}` : ""}
                    </TableCell>

                    <TableCell sx={TD_SX}>
                      <Tag label={h.type} bg={typeStyle.bg} color={typeStyle.color} />
                    </TableCell>

                    <TableCell align="center" sx={TD_SX}>
                      <Switch
                        size="small"
                        checked={h.isActive !== false}
                        onChange={() => handleToggleActive(h)}
                        disabled={!canManageHolidays}
                        sx={{
                          "& .MuiSwitch-switchBase.Mui-checked": { color: THEME.primary },
                          "& .MuiSwitch-switchBase.Mui-checked + .MuiSwitch-track": {
                            backgroundColor: THEME.primary,
                          },
                        }}
                      />
                    </TableCell>

                    {canManageHolidays && (
                      <TableCell align="center" sx={TD_SX}>
                        <Tooltip title="Delete holiday">
                          <IconButton
                            size="small"
                            onClick={() => handleDelete(h._id)}
                            sx={{
                              color: "error.main",
                              "&:hover": { bgcolor: "rgba(230,62,57,0.08)" },
                            }}
                          >
                            <Delete sx={{ fontSize: "17px" }} />
                          </IconButton>
                        </Tooltip>
                      </TableCell>
                    )}
                  </TableRow>
                );
              })}

              {!isLoading && holidays.length === 0 && (
                <TableRow>
                  <TableCell
                    colSpan={canManageHolidays ? 6 : 5}
                    sx={{ ...TD_SX, borderBottom: "none", py: 4 }}
                  >
                    <Stack alignItems="center" spacing={0.75}>
                      <Box
                        sx={{
                          width: 44,
                          height: 44,
                          borderRadius: "8px",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          bgcolor: THEME.primarySoft,
                          color: THEME.primary,
                        }}
                      >
                        <EventBusy sx={{ fontSize: 22 }} />
                      </Box>

                      <Typography sx={{ fontSize: "13px", fontWeight: 500, color: "#111" }}>
                        No holidays added for {year}
                      </Typography>

                      <Typography sx={{ fontSize: "11.5px", color: THEME.muted }}>
                        {canManageHolidays
                          ? "Add Holiday se naya holiday add karein"
                          : "Admin ya principal hi holiday add kar sakte hain"}
                      </Typography>
                    </Stack>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>

        {/* PAGINATION */}
        {holidays.length > 0 && (
          <TablePagination
            component="div"
            count={holidays.length}
            page={page}
            onPageChange={(e, newPage) => setPage(newPage)}
            rowsPerPage={rowsPerPage}
            onRowsPerPageChange={(e) => {
              setRowsPerPage(Number(e.target.value));
              setPage(0);
            }}
            rowsPerPageOptions={PAGE_SIZE_OPTIONS}
            labelRowsPerPage="Rows:"
            labelDisplayedRows={({ from, to, count }) => `${from}-${to} of ${count}`}
            sx={{
              borderTop: "1px solid",
              borderColor: THEME.divider,
              minHeight: "42px",
              "& .MuiTablePagination-toolbar": { minHeight: "42px", px: 1.75 },
              "& .MuiTablePagination-selectLabel, & .MuiTablePagination-displayedRows": {
                fontSize: "12.5px",
                color: THEME.muted,
              },
              "& .MuiTablePagination-select": { fontSize: "12.5px" },
              "& .MuiTablePagination-actions .MuiIconButton-root": {
                color: THEME.muted,
                "&:hover": { backgroundColor: THEME.primarySoft, color: THEME.primary },
                "&.Mui-disabled": { color: THEME.disabledBg },
              },
            }}
          />
        )}
      </Paper>

      {/* =================================================
          WEEKLY OFF DIALOG
      ================================================= */}

      <Dialog
        open={weekendOpen}
        onClose={handleCloseWeekend}
        fullWidth
        maxWidth="xs"
        PaperProps={{ sx: { borderRadius: "8px" } }}
      >
        <DialogTitle sx={{ pb: 1, pt: 2 }}>
          <Stack direction="row" alignItems="flex-start" spacing={1}>
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography sx={{ fontSize: "16px", fontWeight: 600, color: "#111" }}>
                Weekly Off Days
              </Typography>

              <Typography sx={{ fontSize: "12.5px", color: THEME.muted }}>
                School band rehne wale din
              </Typography>
            </Box>

            <IconButton
              size="small"
              onClick={handleCloseWeekend}
              disabled={savingWeekend}
              sx={{ mt: -0.5 }}
            >
              <Close sx={{ fontSize: "18px" }} />
            </IconButton>
          </Stack>
        </DialogTitle>

        <Divider sx={{ borderColor: THEME.divider }} />

        <DialogContent sx={{ pt: 2.5 }}>
          <ToggleButtonGroup
            size="small"
            value={weekendDays}
            onChange={handleWeekendChange}
            sx={{
              flexWrap: "wrap",
              gap: 0.5,
              mb: 2,
              "& .MuiToggleButton-root": {
                px: 1.5,
                height: 30,
                fontSize: "12.5px",
                fontWeight: 500,
                textTransform: "none",
                color: THEME.muted,
                borderRadius: "6px !important",
                border: "1px solid !important",
                borderColor: `${THEME.divider} !important`,
                "&.Mui-selected": {
                  bgcolor: THEME.primary,
                  color: "#fff",
                  borderColor: `${THEME.primary} !important`,
                },
                "&.Mui-selected:hover": { bgcolor: THEME.primary },
              },
            }}
          >
            {WEEKEND_DAY_OPTIONS.map((d) => (
              <ToggleButton key={d} value={d}>
                {d.charAt(0) + d.slice(1).toLowerCase()}
              </ToggleButton>
            ))}
          </ToggleButtonGroup>

          <Alert
            severity="info"
            variant="outlined"
            sx={{ borderRadius: "6px", fontSize: "11.5px", py: 0.25 }}
          >
            Ye wahi setting hai jo School Settings → Weekend days me hai — yahan ya wahan
            badlo, value ek hi update hoti hai.
          </Alert>
        </DialogContent>

        <Divider sx={{ borderColor: THEME.divider }} />

        <DialogActions sx={{ px: 2.5, py: 1.5 }}>
          <Button
            onClick={handleCloseWeekend}
            disabled={savingWeekend}
            sx={{ ...BTN_SX, color: THEME.muted }}
          >
            Cancel
          </Button>

          <Button
            variant="contained"
            color="inherit"
            onClick={saveWeekendDays}
            disabled={savingWeekend || !weekendDirty}
            sx={{
              ...BTN_SX,
              minWidth: 130,
              background: `${THEME.primary} !important`,
              color: "#fff",
              "&:hover": { background: `${THEME.primary} !important` },
              "&.Mui-disabled": {
                background: `${THEME.disabledBg} !important`,
                color: THEME.disabledText,
              },
            }}
          >
            {savingWeekend ? "Saving..." : "Save Weekly Off"}
          </Button>
        </DialogActions>
      </Dialog>

      {/* =================================================
          ADD HOLIDAY DIALOG
      ================================================= */}

      <Dialog
        open={addOpen}
        onClose={handleCloseAdd}
        fullWidth
        maxWidth="sm"
        PaperProps={{ sx: { borderRadius: "8px" } }}
      >
        <DialogTitle sx={{ pb: 1, pt: 2 }}>
          <Stack direction="row" alignItems="flex-start" spacing={1}>
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography sx={{ fontSize: "16px", fontWeight: 600, color: "#111" }}>
                Add Holiday
              </Typography>

              <Typography sx={{ fontSize: "12.5px", color: THEME.muted }}>
                Year {year} ke calendar me naya holiday
              </Typography>
            </Box>

            <IconButton
              size="small"
              onClick={handleCloseAdd}
              disabled={isPending}
              sx={{ mt: -0.5 }}
            >
              <Close sx={{ fontSize: "18px" }} />
            </IconButton>
          </Stack>
        </DialogTitle>

        <Divider sx={{ borderColor: THEME.divider }} />

        <DialogContent sx={{ pt: 2.5 }}>
          <Stack spacing={2}>
            <TextField
              label="Title"
              size="small"
              fullWidth
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              sx={FIELD_SX}
            />

            <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
              <TextField
                type="date"
                size="small"
                label="Date"
                fullWidth
                required
                InputLabelProps={{ shrink: true }}
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                sx={FIELD_SX}
              />

              <TextField
                type="date"
                size="small"
                label="End Date"
                fullWidth
                InputLabelProps={{ shrink: true }}
                value={form.endDate}
                onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                helperText="Optional — multi-day holiday ke liye"
                sx={FIELD_SX}
              />
            </Stack>

            <Box>
              <Typography sx={{ fontSize: "12.5px", fontWeight: 600, mb: 0.5, color: "#111" }}>
                Type
              </Typography>

              <Select
                fullWidth
                size="small"
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value })}
                sx={{
                  fontSize: "13.5px",
                  "& .MuiOutlinedInput-notchedOutline": { borderColor: THEME.divider },
                  "&:hover .MuiOutlinedInput-notchedOutline": { borderColor: THEME.primary },
                  "&.Mui-focused .MuiOutlinedInput-notchedOutline": {
                    borderColor: THEME.primary,
                  },
                }}
              >
                {HOLIDAY_TYPES.map((t) => (
                  <MenuItem key={t.value} value={t.value} sx={{ fontSize: "13px" }}>
                    {t.label}
                  </MenuItem>
                ))}
              </Select>
            </Box>

            <TextField
              label="Description"
              size="small"
              fullWidth
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              helperText="Optional"
              sx={FIELD_SX}
            />
          </Stack>
        </DialogContent>

        <Divider sx={{ borderColor: THEME.divider }} />

        <DialogActions sx={{ px: 2.5, py: 1.5 }}>
          <Button
            onClick={handleCloseAdd}
            disabled={isPending}
            sx={{ ...BTN_SX, color: THEME.muted }}
          >
            Cancel
          </Button>

          <Button
            variant="contained"
            color="inherit"
            onClick={handleAdd}
            disabled={isPending || !form.title || !form.date}
            sx={{
              ...BTN_SX,
              minWidth: 130,
              background: `${THEME.primary} !important`,
              color: "#fff",
              "&:hover": { background: `${THEME.primary} !important` },
              "&.Mui-disabled": {
                background: `${THEME.disabledBg} !important`,
                color: THEME.disabledText,
              },
            }}
          >
            <AddOutlined sx={ICON_SX} />
            {isPending ? "Adding..." : "Add Holiday"}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}