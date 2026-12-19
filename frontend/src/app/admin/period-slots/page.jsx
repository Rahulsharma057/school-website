"use client";

import { useMemo, useState } from "react";

import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControlLabel,
  IconButton,
  Paper,
  Stack,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";

import {
  Delete,
  ScheduleOutlined,
  AddOutlined,
  Close,
  FreeBreakfast,
  MenuBook,
} from "@mui/icons-material";

import AdminGuard from "@/components/admin/AdminGuard";

import {
  usePeriodSlots,
  useCreatePeriodSlot,
  useDeletePeriodSlot,
} from "@/hooks/usePeriodSlot";

/* =========================================================
   THEME — baaki ERP pages wali same theme
========================================================= */

const THEME = {
  primary: "#6B12B7",
  primarySoft: "rgba(107, 18, 183, 0.08)",
  primarySoftHover: "rgba(107, 18, 183, 0.14)",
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
  dangerBorder: "#f0b9b9",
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

const inputSx = {
  "& .MuiOutlinedInput-root": {
    height: `${CONTROL_H}px`,
    borderRadius: "6px",
    bgcolor: "#fff",
    fontSize: "12.5px",
    "& input": { fontSize: "12.5px", padding: "6px 8px" },
    "& .MuiOutlinedInput-notchedOutline": { borderColor: THEME.divider },
    "&:hover .MuiOutlinedInput-notchedOutline": { borderColor: THEME.primary },
    "&.Mui-focused .MuiOutlinedInput-notchedOutline": {
      borderColor: THEME.primary,
      borderWidth: "1px",
    },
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


const EMPTY_FORM = {
  periodNumber: "",
  label: "",
  startTime: "",
  endTime: "",
  isBreak: false,
};

function PeriodSlotsContent() {
  const { data: slots = [] } = usePeriodSlots();
  const { mutate: createSlot, isPending } = useCreatePeriodSlot();
  const { mutate: deleteSlot } = useDeletePeriodSlot();

  const [form, setForm] = useState(EMPTY_FORM);
  const [addOpen, setAddOpen] = useState(false);

  const handleOpenAdd = () => {
    setForm(EMPTY_FORM);
    setAddOpen(true);
  };

  const handleCloseAdd = () => {
    if (isPending) return;
    setAddOpen(false);
  };

  const handleCreate = () => {
    if (!form.periodNumber || !form.startTime || !form.endTime) return;

    createSlot(
      { ...form, periodNumber: Number(form.periodNumber) },
      {
        onSuccess: () => {
          setForm(EMPTY_FORM);
          setAddOpen(false);
        },
      },
    );
  };

  const counts = useMemo(() => {
    const breaks = slots.filter((s) => s.isBreak).length;
    return { total: slots.length, breaks, teaching: slots.length - breaks };
  }, [slots]);

  return (
    <Box sx={{ width: "100%", px: { xs: 1.5, sm: 2, md: 2.5 }, py: 0 }}>
      {/* SUMMARY */}
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: {
            xs: "repeat(3, minmax(0, 1fr))",
          },
          gap: 1,
          mb: 1.25,
        }}
      >
        <SummaryCard
          icon={<ScheduleOutlined />}
          label="Periods"
          value={counts.total}
          color={THEME.info}
          bg={THEME.infoSoft}
        />

        <SummaryCard
          icon={<MenuBook />}
          label="Teaching"
          value={counts.teaching}
          color={THEME.primary}
          bg={THEME.primarySoft}
        />

        <SummaryCard
          icon={<FreeBreakfast />}
          label="Breaks"
          value={counts.breaks}
          color={THEME.warning}
          bg={THEME.warningSoft}
        />
      </Box>

      {/* MAIN BOX */}
      <Paper elevation={0} sx={{ ...CARD_SX, mb: 2 }}>
        {/* HEADER — title + action, ek line me */}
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
              Period Slots
            </Typography>

            <Typography sx={{ fontSize: "11.5px", color: THEME.muted, mt: 0.25 }}>
              School ke periods aur unki timing — sabhi class timetables me yahi use hote hain
            </Typography>
          </Box>

          <Button
            size="small"
            variant="contained"
            color="inherit"
            onClick={handleOpenAdd}
            sx={{ ...PRIMARY_BTN_SX, minWidth: 124, flexShrink: 0 }}
          >
            <AddOutlined sx={ICON_SX} />
            Add Period
          </Button>
        </Stack>

        {/* TABLE */}
        <TableContainer sx={{ width: "100%", overflowX: "auto" }}>
          <Table size="small" sx={{ width: "100%", minWidth: 620 }}>
            <TableHead>
              <TableRow>
                <TableCell sx={{ ...TH_SX, width: 120 }}>PERIOD</TableCell>
                <TableCell sx={{ ...TH_SX, minWidth: 180 }}>LABEL</TableCell>
                <TableCell sx={{ ...TH_SX, minWidth: 160 }}>TIME</TableCell>
                <TableCell sx={{ ...TH_SX, width: 120 }}>TYPE</TableCell>
                <TableCell align="center" sx={{ ...TH_SX, width: 90 }}>
                  ACTION
                </TableCell>
              </TableRow>
            </TableHead>

            <TableBody>
              {slots.map((s, index) => (
                <TableRow
                  key={s._id}
                  sx={{
                    bgcolor: index % 2 === 1 ? THEME.zebra : "#fff",
                    "&:hover": { bgcolor: THEME.primarySoft },
                    "&:last-child td": { borderBottom: 0 },
                  }}
                >
                  <TableCell sx={{ ...TD_SX, fontWeight: 500, color: "#111" }}>
                    Period {s.periodNumber}
                  </TableCell>

                  <TableCell sx={{ ...TD_SX, color: THEME.muted }}>{s.label || "--"}</TableCell>

                  <TableCell sx={{ ...TD_SX, color: THEME.muted, whiteSpace: "nowrap" }}>
                    {s.startTime} — {s.endTime}
                  </TableCell>

                  <TableCell sx={TD_SX}>
                    <Tag
                      label={s.isBreak ? "Break" : "Class"}
                      bg={s.isBreak ? THEME.warningSoft : THEME.primarySoft}
                      color={s.isBreak ? THEME.warning : THEME.primary}
                    />
                  </TableCell>

                  <TableCell align="center" sx={TD_SX}>
                    <Tooltip title="Delete period">
                      <IconButton
                        size="small"
                        onClick={() => deleteSlot(s._id)}
                        sx={{
                          color: "error.main",
                          "&:hover": { bgcolor: "rgba(230,62,57,0.08)" },
                        }}
                      >
                        <Delete sx={{ fontSize: "17px" }} />
                      </IconButton>
                    </Tooltip>
                  </TableCell>
                </TableRow>
              ))}

              {slots.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} sx={{ ...TD_SX, borderBottom: "none", p: 0 }}>
                    <StatePanel
                      icon={<ScheduleOutlined />}
                      title="No periods defined yet"
                      description="Add Period se school ke periods aur unki timing set karein."
                    />
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>

      {/* ADD PERIOD DIALOG */}
      <Dialog
        open={addOpen}
        onClose={handleCloseAdd}
        fullWidth
        maxWidth="xs"
        PaperProps={{ sx: { borderRadius: "8px" } }}
      >
        <DialogTitle sx={{ pb: 1, pt: 2 }}>
          <Stack direction="row" alignItems="flex-start" spacing={1}>
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <Typography sx={{ fontSize: "16px", fontWeight: 600, color: "#111" }}>
                Add Period
              </Typography>

              <Typography sx={{ fontSize: "12.5px", color: THEME.muted }}>
                Period number, timing aur type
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
            <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
              <TextField
                label="Period No."
                size="small"
                type="number"
                required
                fullWidth
                value={form.periodNumber}
                onChange={(e) => setForm({ ...form, periodNumber: e.target.value })}
                sx={FIELD_SX}
              />

              <TextField
                label="Label"
                size="small"
                fullWidth
                placeholder="e.g. Lunch Break"
                value={form.label}
                onChange={(e) => setForm({ ...form, label: e.target.value })}
                helperText="Optional"
                sx={FIELD_SX}
              />
            </Stack>

            <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
              <TextField
                label="Start Time"
                size="small"
                type="time"
                required
                fullWidth
                InputLabelProps={{ shrink: true }}
                value={form.startTime}
                onChange={(e) => setForm({ ...form, startTime: e.target.value })}
                sx={FIELD_SX}
              />

              <TextField
                label="End Time"
                size="small"
                type="time"
                required
                fullWidth
                InputLabelProps={{ shrink: true }}
                value={form.endTime}
                onChange={(e) => setForm({ ...form, endTime: e.target.value })}
                sx={FIELD_SX}
              />
            </Stack>

            <Box
              sx={{
                border: "1px solid",
                borderColor: form.isBreak ? THEME.warningBorder : THEME.divider,
                borderRadius: "6px",
                bgcolor: form.isBreak ? THEME.warningSoft : "#fff",
                px: 1.5,
                py: 0.75,
              }}
            >
              <FormControlLabel
                sx={{ m: 0, width: "100%", justifyContent: "space-between" }}
                labelPlacement="start"
                control={
                  <Switch
                    checked={form.isBreak}
                    onChange={(e) => setForm({ ...form, isBreak: e.target.checked })}
                    sx={{
                      "& .MuiSwitch-switchBase.Mui-checked": { color: THEME.warning },
                      "& .MuiSwitch-switchBase.Mui-checked + .MuiSwitch-track": {
                        backgroundColor: THEME.warning,
                      },
                    }}
                  />
                }
                label={
                  <Box>
                    <Typography sx={{ fontSize: "12.5px", fontWeight: 600, color: "#111" }}>
                      Break / Recess
                    </Typography>

                    <Typography sx={{ fontSize: "11px", color: THEME.muted }}>
                      Break periods timetable me assign nahi hote
                    </Typography>
                  </Box>
                }
              />
            </Box>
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
            onClick={handleCreate}
            disabled={isPending || !form.periodNumber || !form.startTime || !form.endTime}
            sx={{ ...PRIMARY_BTN_SX, minWidth: 124 }}
          >
            <AddOutlined sx={ICON_SX} />
            {isPending ? "Adding..." : "Add Period"}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}

export default function PeriodSlotsPage() {
  return (
    <AdminGuard>
      <PeriodSlotsContent />
    </AdminGuard>
  );
}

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

function Tag({ icon, label, bg, color }) {
  return (
    <Box
      component="span"
      sx={{
        display: "inline-flex",
        alignItems: "center",
        gap: "4px",
        height: "21px",
        px: 1,
        borderRadius: "10px",
        bgcolor: bg,
        color,
        fontSize: "11px",
        fontWeight: 600,
        letterSpacing: "0.2px",
        whiteSpace: "nowrap",
        "& svg": { fontSize: "13px" },
      }}
    >
      {icon}
      {label}
    </Box>
  );
}

function SummaryCard({ icon, label, value, color, bg, active, onClick }) {
  return (
    <Paper
      elevation={0}
      onClick={onClick}
      sx={{
        ...CARD_SX,
        px: 1.25,
        py: 1,
        ...(onClick && { cursor: "pointer" }),
        borderColor: active ? THEME.primary : THEME.divider,
        bgcolor: active ? THEME.primarySoft : "#fff",
        transition: "border-color .15s ease, background-color .15s ease",
        ...(onClick && { "&:hover": { borderColor: THEME.primary } }),
      }}
    >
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
              color: active ? THEME.primary : THEME.muted,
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
              color: value === "--" ? THEME.muted : "#111",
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

function StatePanel({ icon, title, description, action }) {
  return (
    <Stack alignItems="center" justifyContent="center" spacing={0.75} sx={{ py: 5, px: 2 }}>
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
          "& svg": { fontSize: 22 },
        }}
      >
        {icon}
      </Box>

      <Typography sx={{ fontSize: "13px", fontWeight: 500, color: "#111" }}>{title}</Typography>

      <Typography
        sx={{ fontSize: "11.5px", color: THEME.muted, textAlign: "center", maxWidth: 420 }}
      >
        {description}
      </Typography>

      {action}
    </Stack>
  );
}