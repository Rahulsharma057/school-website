"use client";

import { useEffect, useMemo, useState } from "react";

import {
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  IconButton,
  InputAdornment,
  LinearProgress,
  MenuItem,
  Paper,
  Select,
  Stack,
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
  PaidOutlined,
  AddCircleOutline,
  DownloadOutlined,
  EventNoteOutlined,
  ReceiptOutlined,
  Close,
  TuneOutlined,
  PersonOutline,
  AccountBalanceWalletOutlined,
  PendingActions,
  Search,
  Groups,
  HistoryOutlined,
  ArrowBack,
} from "@mui/icons-material";

import { useRouter } from "next/navigation";

import { useAllTeachers } from "@/hooks/useTeacher";

import {
  useSetSalaryStructure,
  useCurrentSalaryStructure,
  useGenerateMonthlySalary,
  useAddPayment,
  useTeacherSalaryHistory,
} from "@/hooks/useSalary";

import { useLeaveQuota, useSetLeaveQuota } from "@/hooks/useLeaveQuota";
import { useAddAdjustment, useAdjustments } from "@/hooks/useSalaryAdjustment";
import { useExportSalary, useExportAttendance } from "@/hooks/useExport";
import { useAuth } from "@/context/AuthContext";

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

const STATUS_STYLE = {
  PENDING: { bg: THEME.warningSoft, color: THEME.warning },
  PARTIAL: { bg: THEME.infoSoft, color: THEME.info },
  PAID: { bg: THEME.successSoft, color: THEME.success },
};

const currentYear = new Date().getFullYear();

const PAGE_SIZE_OPTIONS = [10, 25, 50];

const getTeacherUserId = (t) => t?.user?._id || "";
const getTeacherName = (t) => t?.user?.name || "Unknown";
const getTeacherEmail = (t) => t?.user?.email || "";

export default function SalaryPage() {
  const router = useRouter();
  const { user } = useAuth();

  // Basic pay and yearly leave quota are compensation decisions — kept to
  // admin/principal (backend rejects these two routes for ACCOUNTANT too).
  // Running payroll itself (generate/pay/adjust) is open to accountant.
  const canSetCompensation = ["SUPER_ADMIN", "ADMIN", "PRINCIPAL"].includes(user?.role);

  const { data: teachers = [] } = useAllTeachers();

  // teacherId = jis teacher par abhi kaam ho raha hai (dialog / history).
  // Saare salary hooks isi id par chalte hain.
  const [teacherId, setTeacherId] = useState("");

  const [year, setYear] = useState(currentYear);
  const [month, setMonth] = useState(new Date().getMonth() + 1);

  const [search, setSearch] = useState("");

  // history view — ek teacher ka payroll detail
  const [historyFor, setHistoryFor] = useState(null);

  const { data: structure } = useCurrentSalaryStructure(teacherId);
  const { data: history = [] } = useTeacherSalaryHistory(teacherId);
  const { data: quota } = useLeaveQuota(teacherId, year);

  const { mutate: setStructure, isPending: settingStructure } = useSetSalaryStructure();
  const { mutate: generateSalary, isPending: generating } = useGenerateMonthlySalary();
  const { mutate: addPayment, isPending: paying } = useAddPayment();
  const { mutate: setQuota, isPending: settingQuota } = useSetLeaveQuota();
  const { mutate: addAdjustment, isPending: adjusting } = useAddAdjustment();
  const { mutate: exportSalary, isPending: exportingSalary } = useExportSalary();
  const { mutate: exportAttendance, isPending: exportingAttendance } = useExportAttendance();

  /* ---- DIALOG STATE ---- */

  // Salary Setup ab ek hi dialog — basic salary + joining date + leave quota
  const [setupOpen, setSetupOpen] = useState(false);
  const [setupForm, setSetupForm] = useState({
    basicSalary: "",
    joiningDate: "",
    totalPaidLeaves: "",
  });

  const [generateOpen, setGenerateOpen] = useState(false);
  const [genForm, setGenForm] = useState({ month: new Date().getMonth() + 1, year: currentYear });

  const [payDialog, setPayDialog] = useState(null);
  const [payAmount, setPayAmount] = useState("");
  const [payNote, setPayNote] = useState("");

  const [adjustDialog, setAdjustDialog] = useState(null); // salary record
  const [adjustType, setAdjustType] = useState("DEDUCTION");
  const [adjustAmount, setAdjustAmount] = useState("");
  const [adjustReason, setAdjustReason] = useState("");

  const { data: adjustments = [] } = useAdjustments(adjustDialog?._id);

  const activeTeacher = useMemo(
    () => teachers.find((t) => getTeacherUserId(t) === teacherId),
    [teachers, teacherId],
  );

  // dialog khula ho aur structure/quota aa jaye to form prefill kar do
  useEffect(() => {
    if (!setupOpen) return;

    setSetupForm({
      basicSalary: structure?.basicSalary ? String(structure.basicSalary) : "",
      joiningDate: structure?.joiningDate ? String(structure.joiningDate).slice(0, 10) : "",
      totalPaidLeaves: quota?.totalPaidLeaves ? String(quota.totalPaidLeaves) : "",
    });
  }, [setupOpen, structure, quota]);

  /* ---- ROW ACTIONS ---- */

  const openSetup = (t) => {
    setTeacherId(getTeacherUserId(t));
    setSetupForm({ basicSalary: "", joiningDate: "", totalPaidLeaves: "" });
    setSetupOpen(true);
  };

  const openGenerate = (t) => {
    setTeacherId(getTeacherUserId(t));
    setGenForm({ month, year });
    setGenerateOpen(true);
  };

  const openHistory = (t) => {
    setTeacherId(getTeacherUserId(t));
    setHistoryFor(t);
  };

  const closeHistory = () => {
    setHistoryFor(null);
  };

  /* ---- SUBMITS ---- */

  const handleSaveSetup = () => {
    const id = teacherId;
    if (!id) return;

    const wantsStructure = setupForm.basicSalary && setupForm.joiningDate;
    const wantsQuota = Boolean(setupForm.totalPaidLeaves);

    if (!wantsStructure && !wantsQuota) return;

    if (wantsQuota) {
      setQuota({ teacherId: id, year, totalPaidLeaves: Number(setupForm.totalPaidLeaves) });
    }

    if (wantsStructure) {
      setStructure(
        {
          teacherId: id,
          basicSalary: Number(setupForm.basicSalary),
          joiningDate: setupForm.joiningDate,
        },
        { onSuccess: () => setSetupOpen(false) },
      );
      return;
    }

    setSetupOpen(false);
  };

  const handleGenerate = () => {
    if (!teacherId) return;

    generateSalary(
      {
        teacherId,
        month: Number(genForm.month),
        year: Number(genForm.year),
      },
      { onSuccess: () => setGenerateOpen(false) },
    );
  };

  const handlePaySubmit = () => {
    if (!payDialog || !payAmount) return;

    addPayment(
      { id: payDialog._id, data: { amount: Number(payAmount), note: payNote } },
      {
        onSuccess: () => {
          setPayDialog(null);
          setPayAmount("");
          setPayNote("");
        },
      },
    );
  };

  const handleAddAdjustment = () => {
    if (!adjustDialog || !adjustAmount || !adjustReason) return;

    addAdjustment({
      monthlySalaryId: adjustDialog._id,
      type: adjustType,
      amount: Number(adjustAmount),
      reason: adjustReason,
    });

    setAdjustAmount("");
    setAdjustReason("");
  };

  /* ---- TEACHER LIST ---- */

  const filteredTeachers = useMemo(() => {
    const q = search.trim().toLowerCase();
    const withUser = teachers.filter((t) => getTeacherUserId(t));

    if (!q) return withUser;

    return withUser.filter(
      (t) =>
        getTeacherName(t).toLowerCase().includes(q) ||
        getTeacherEmail(t).toLowerCase().includes(q),
    );
  }, [teachers, search]);

  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  useEffect(() => {
    setPage(0);
  }, [search, teachers.length]);

  const pagedTeachers = useMemo(() => {
    const start = page * rowsPerPage;
    return filteredTeachers.slice(start, start + rowsPerPage);
  }, [filteredTeachers, page, rowsPerPage]);

  /* ---- HISTORY SUMMARY ---- */

  const pendingDue = useMemo(
    () =>
      history.reduce(
        (sum, h) => sum + Math.max((h.netSalary ?? h.calculatedSalary) - h.paidAmount, 0),
        0,
      ),
    [history],
  );

  const quotaPercent = quota?.totalPaidLeaves
    ? Math.min((quota.usedPaidLeaves / quota.totalPaidLeaves) * 100, 100)
    : 0;

  const yearOptions = [currentYear - 1, currentYear, currentYear + 1];

  /* =====================================================
     HISTORY VIEW — ek teacher ka payroll
  ===================================================== */

  if (historyFor) {
    return (
      <Box sx={{ width: "100%", px: { xs: 1.5, sm: 2, md: 2.5 }, py: 0 }}>
        {/* SUMMARY */}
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
            icon={<AccountBalanceWalletOutlined />}
            label="Basic salary"
            value={structure ? money(structure.basicSalary) : "--"}
            hint={
              structure?.joiningDate
                ? `Joined ${new Date(structure.joiningDate).toLocaleDateString("en-IN")}`
                : "Not set yet"
            }
            color={THEME.primary}
            bg={THEME.primarySoft}
          />

          <SummaryCard
            icon={<EventNoteOutlined />}
            label={`Paid leave ${year}`}
            value={quota ? `${quota.usedPaidLeaves}/${quota.totalPaidLeaves}` : "--"}
            hint={quota ? `${Math.round(quotaPercent)}% used` : "Quota not set"}
            color={THEME.info}
            bg={THEME.infoSoft}
          />

          <SummaryCard
            icon={<PaidOutlined />}
            label="Salary records"
            value={history.length}
            hint="generated months"
            color={THEME.success}
            bg={THEME.successSoft}
          />

          <SummaryCard
            icon={<PendingActions />}
            label="Pending dues"
            value={money(pendingDue)}
            hint="across all months"
            color={THEME.warning}
            bg={THEME.warningSoft}
          />
        </Box>

        <Paper elevation={0} sx={{ ...CARD_SX, mb: 2 }}>
          {/* HEADER — back + title + actions */}
          <Stack
            direction={{ xs: "column", md: "row" }}
            justifyContent="space-between"
            alignItems={{ xs: "stretch", md: "center" }}
            spacing={1}
            sx={STRIP_SX}
          >
            <Stack direction="row" alignItems="center" spacing={1} sx={{ minWidth: 0 }}>
              <Tooltip title="Back to teachers">
                <IconButton
                  size="small"
                  onClick={closeHistory}
                  sx={{
                    width: CONTROL_H,
                    height: CONTROL_H,
                    flexShrink: 0,
                    border: "1px solid",
                    borderColor: THEME.divider,
                    borderRadius: "6px",
                    color: THEME.muted,
                    bgcolor: "#fff",
                    "&:hover": {
                      color: THEME.primary,
                      bgcolor: THEME.primarySoft,
                      borderColor: THEME.primary,
                    },
                  }}
                >
                  <ArrowBack sx={{ fontSize: "17px" }} />
                </IconButton>
              </Tooltip>

              <Box sx={{ minWidth: 0 }}>
                <Typography
                  noWrap
                  sx={{ fontSize: "15px", fontWeight: 600, color: "#111", lineHeight: 1.3 }}
                >
                  {getTeacherName(historyFor)}
                </Typography>

                <Stack direction="row" alignItems="center" spacing={0.75} sx={{ mt: 0.25 }}>
                  <Typography noWrap sx={{ fontSize: "11.5px", color: THEME.muted }}>
                    {getTeacherEmail(historyFor) || "--"}
                  </Typography>

                  <Dot />

                  <Typography sx={{ fontSize: "11.5px", color: THEME.muted }}>{year}</Typography>

                  {!structure && (
                    <>
                      <Dot />
                      <Typography
                        sx={{ fontSize: "11.5px", color: THEME.warning, fontWeight: 500 }}
                      >
                        structure not set
                      </Typography>
                    </>
                  )}
                </Stack>
              </Box>
            </Stack>

            <Stack
              direction="row"
              spacing={0.75}
              alignItems="center"
              flexWrap="wrap"
              rowGap={0.75}
              sx={{ flexShrink: 0 }}
            >
              {canSetCompensation && (
                <Button
                  size="small"
                  variant="outlined"
                  color="inherit"
                  onClick={() => openSetup(historyFor)}
                  sx={{ ...GHOST_BTN_SX, minWidth: 132 }}
                >
                  <TuneOutlined sx={ICON_SX} />
                  Salary Setup
                </Button>
              )}

              <Button
                size="small"
                variant="contained"
                color="inherit"
                onClick={() => openGenerate(historyFor)}
                disabled={!structure}
                sx={{ ...PRIMARY_BTN_SX, minWidth: 148 }}
              >
                <AddCircleOutline sx={ICON_SX} />
                Generate Salary
              </Button>
            </Stack>
          </Stack>

          {/* LEAVE QUOTA BAR */}
          {quota?.totalPaidLeaves ? (
            <Box
              sx={{
                px: 2,
                py: 1,
                borderBottom: "1px solid",
                borderColor: THEME.divider,
                bgcolor: THEME.zebra,
              }}
            >
              <Stack
                direction="row"
                alignItems="center"
                justifyContent="space-between"
                spacing={1}
                sx={{ mb: 0.5 }}
              >
                <Typography sx={{ fontSize: "11.5px", color: THEME.muted }}>
                  Paid leave used — {quota.usedPaidLeaves} of {quota.totalPaidLeaves}
                </Typography>

                <Typography sx={{ fontSize: "11.5px", fontWeight: 600, color: THEME.primary }}>
                  {Math.round(quotaPercent)}%
                </Typography>
              </Stack>

              <LinearProgress
                variant="determinate"
                value={quotaPercent}
                sx={{
                  height: 3,
                  borderRadius: 2,
                  bgcolor: THEME.primarySoft,
                  "& .MuiLinearProgress-bar": { bgcolor: THEME.primary, borderRadius: 2 },
                }}
              />
            </Box>
          ) : null}

          {history.length === 0 ? (
            <StatePanel
              icon={<PaidOutlined />}
              title="No salary records yet"
              description={
                structure
                  ? "Use Generate Salary to create a monthly salary record."
                  : "Set the salary structure first, then generate a monthly salary."
              }
            />
          ) : (
            <TableContainer
              sx={{
                width: "100%",
                overflowX: "auto",
                "&::-webkit-scrollbar": { width: 6, height: 6 },
                "&::-webkit-scrollbar-thumb": { bgcolor: THEME.divider, borderRadius: 10 },
              }}
            >
              <Table size="small" sx={{ width: "100%", minWidth: 1020 }}>
                <TableHead>
                  <TableRow>
                    <TableCell sx={{ ...TH_SX, minWidth: 130 }}>MONTH</TableCell>
                    <TableCell align="center" sx={{ ...TH_SX, width: 120 }}>
                      P / H / A
                    </TableCell>
                    <TableCell align="center" sx={{ ...TH_SX, width: 110 }}>
                      PL / UL
                    </TableCell>
                    <TableCell align="center" sx={{ ...TH_SX, width: 130 }}>
                      W / HOL / WO
                    </TableCell>
                    <TableCell align="right" sx={{ ...TH_SX, width: 110 }}>
                      BASE
                    </TableCell>
                    <TableCell align="right" sx={{ ...TH_SX, width: 130 }}>
                      NET SALARY
                    </TableCell>
                    <TableCell sx={{ ...TH_SX, width: 150 }}>PAID</TableCell>
                    <TableCell align="center" sx={{ ...TH_SX, width: 100 }}>
                      STATUS
                    </TableCell>
                    <TableCell align="center" sx={{ ...TH_SX, width: 150 }}>
                      ACTION
                    </TableCell>
                  </TableRow>
                </TableHead>

                <TableBody>
                  {history.map((h, index) => {
                    const net = h.netSalary ?? h.calculatedSalary;
                    const paidPercent = net ? Math.min((h.paidAmount / net) * 100, 100) : 0;
                    const statusStyle = STATUS_STYLE[h.status] || STATUS_STYLE.PENDING;

                    return (
                      <TableRow
                        key={h._id}
                        sx={{
                          bgcolor: index % 2 === 1 ? THEME.zebra : "#fff",
                          "&:hover": { bgcolor: THEME.primarySoft },
                          "&:last-child td": { borderBottom: 0 },
                        }}
                      >
                        <TableCell sx={{ ...TD_SX, fontWeight: 500, color: "#111" }}>
                          {months[h.month - 1]} {h.year}
                        </TableCell>

                        <TableCell align="center" sx={{ ...TD_SX, color: THEME.muted }}>
                          {h.presentDays} / {h.halfDays} / {h.absentDays}
                        </TableCell>

                        <TableCell align="center" sx={{ ...TD_SX, color: THEME.muted }}>
                          {h.paidLeaveDays} / {h.unpaidLeaveDays}
                        </TableCell>

                        <TableCell align="center" sx={{ ...TD_SX, color: THEME.muted }}>
                          {h.workingDays} / {h.holidayDays ?? 0} / {h.weekendDays ?? 0}
                        </TableCell>

                        <TableCell align="right" sx={{ ...TD_SX, color: THEME.muted }}>
                          {money(h.calculatedSalary)}
                        </TableCell>

                        <TableCell align="right" sx={TD_SX}>
                          <Typography sx={{ fontSize: "13px", fontWeight: 600, color: "#111" }}>
                            {money(net)}
                          </Typography>

                          {(h.totalDeductions > 0 || h.totalBonus > 0) && (
                            <Typography sx={{ fontSize: "10.5px", color: THEME.muted }}>
                              {h.totalDeductions > 0 && `-${money(h.totalDeductions)} `}
                              {h.totalBonus > 0 && `+${money(h.totalBonus)}`}
                            </Typography>
                          )}
                        </TableCell>

                        <TableCell sx={TD_SX}>
                          <Typography sx={{ fontSize: "12.5px", color: "#111" }}>
                            {money(h.paidAmount)}
                          </Typography>

                          <LinearProgress
                            variant="determinate"
                            value={paidPercent}
                            sx={{
                              mt: 0.4,
                              height: 3,
                              borderRadius: 2,
                              bgcolor: THEME.divider,
                              "& .MuiLinearProgress-bar": {
                                bgcolor: paidPercent >= 100 ? THEME.success : THEME.primary,
                                borderRadius: 2,
                              },
                            }}
                          />
                        </TableCell>

                        <TableCell align="center" sx={TD_SX}>
                          <Tag label={h.status} bg={statusStyle.bg} color={statusStyle.color} />
                        </TableCell>

                        <TableCell align="center" sx={TD_SX}>
                          <Stack direction="row" spacing={0.5} justifyContent="center">
                            <Tooltip title="Salary slip">
                              <IconButton
                                size="small"
                                onClick={() =>
                                  router.push(
                                    `/admin/salary/slip?teacherId=${teacherId}&month=${h.month}&year=${h.year}`,
                                  )
                                }
                                sx={{
                                  color: THEME.primary,
                                  "&:hover": { bgcolor: THEME.primarySoft },
                                }}
                              >
                                <ReceiptOutlined sx={{ fontSize: "17px" }} />
                              </IconButton>
                            </Tooltip>

                            <Tooltip title="Adjust (bonus / deduction)">
                              <IconButton
                                size="small"
                                onClick={() => setAdjustDialog(h)}
                                sx={{
                                  color: THEME.muted,
                                  "&:hover": {
                                    bgcolor: THEME.primarySoft,
                                    color: THEME.primary,
                                  },
                                }}
                              >
                                <TuneOutlined sx={{ fontSize: "17px" }} />
                              </IconButton>
                            </Tooltip>

                            <Tooltip
                              title={h.status === "PAID" ? "Already fully paid" : "Add payment"}
                            >
                              <span>
                                <IconButton
                                  size="small"
                                  disabled={h.status === "PAID"}
                                  onClick={() => setPayDialog(h)}
                                  sx={{
                                    color: THEME.success,
                                    "&:hover": { bgcolor: THEME.successSoft },
                                  }}
                                >
                                  <PaidOutlined sx={{ fontSize: "17px" }} />
                                </IconButton>
                              </span>
                            </Tooltip>
                          </Stack>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </Paper>

        {renderDialogs()}
      </Box>
    );
  }

  /* =====================================================
     TEACHERS LIST — default view
  ===================================================== */

  function renderDialogs() {
    return (
      <>
        {/* ============ SALARY SETUP (structure + leave quota) ============ */}
        <Dialog
          open={setupOpen}
          onClose={() => !settingStructure && !settingQuota && setSetupOpen(false)}
          fullWidth
          maxWidth="xs"
          PaperProps={{ sx: { borderRadius: "8px" } }}
        >
          <DialogTitle sx={{ pb: 1, pt: 2 }}>
            <Stack direction="row" alignItems="flex-start" spacing={1}>
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography sx={{ fontSize: "16px", fontWeight: 600, color: "#111" }}>
                  Salary Setup
                </Typography>

                <Typography noWrap sx={{ fontSize: "12.5px", color: THEME.muted }}>
                  {activeTeacher ? getTeacherName(activeTeacher) : "Teacher"} · {year}
                </Typography>
              </Box>

              <IconButton
                size="small"
                onClick={() => setSetupOpen(false)}
                disabled={settingStructure || settingQuota}
                sx={{ mt: -0.5 }}
              >
                <Close sx={{ fontSize: "18px" }} />
              </IconButton>
            </Stack>
          </DialogTitle>

          <Divider sx={{ borderColor: THEME.divider }} />

          <DialogContent sx={{ pt: 2.5 }}>
            <Stack spacing={2}>
              <Typography
                sx={{
                  fontSize: "10.5px",
                  fontWeight: 600,
                  color: THEME.muted,
                  letterSpacing: "0.4px",
                  textTransform: "uppercase",
                }}
              >
                Salary structure
              </Typography>

              <TextField
                label="Basic Salary (₹)"
                size="small"
                type="number"
                fullWidth
                value={setupForm.basicSalary}
                onChange={(e) => setSetupForm({ ...setupForm, basicSalary: e.target.value })}
                sx={FIELD_SX}
              />

              <TextField
                label="Joining Date"
                size="small"
                type="date"
                fullWidth
                InputLabelProps={{ shrink: true }}
                value={setupForm.joiningDate}
                onChange={(e) => setSetupForm({ ...setupForm, joiningDate: e.target.value })}
                helperText="Per-day salary isi se calculate hoti hai"
                sx={FIELD_SX}
              />

              <Divider sx={{ borderColor: THEME.divider }} />

              <Typography
                sx={{
                  fontSize: "10.5px",
                  fontWeight: 600,
                  color: THEME.muted,
                  letterSpacing: "0.4px",
                  textTransform: "uppercase",
                }}
              >
                Paid leave quota ({year})
              </Typography>

              {quota && (
                <Box
                  sx={{
                    px: 1.5,
                    py: 1,
                    borderRadius: "6px",
                    bgcolor: THEME.zebra,
                    border: "1px solid",
                    borderColor: THEME.divider,
                  }}
                >
                  <Typography sx={{ fontSize: "12px", color: THEME.muted }}>
                    Abhi tak use hue: <b>{quota.usedPaidLeaves}</b> / {quota.totalPaidLeaves}
                  </Typography>
                </Box>
              )}

              <TextField
                label="Total Paid Leaves / Year"
                size="small"
                type="number"
                fullWidth
                value={setupForm.totalPaidLeaves}
                onChange={(e) =>
                  setSetupForm({ ...setupForm, totalPaidLeaves: e.target.value })
                }
                sx={FIELD_SX}
              />
            </Stack>
          </DialogContent>

          <Divider sx={{ borderColor: THEME.divider }} />

          <DialogActions sx={{ px: 2.5, py: 1.5 }}>
            <Button
              onClick={() => setSetupOpen(false)}
              disabled={settingStructure || settingQuota}
              sx={{ ...BTN_SX, color: THEME.muted }}
            >
              Cancel
            </Button>

            <Button
              variant="contained"
              color="inherit"
              onClick={handleSaveSetup}
              disabled={
                settingStructure ||
                settingQuota ||
                (!(setupForm.basicSalary && setupForm.joiningDate) &&
                  !setupForm.totalPaidLeaves)
              }
              sx={{ ...PRIMARY_BTN_SX, minWidth: 130 }}
            >
              {settingStructure || settingQuota ? "Saving..." : "Save Setup"}
            </Button>
          </DialogActions>
        </Dialog>

        {/* ============ GENERATE SALARY ============ */}
        <Dialog
          open={generateOpen}
          onClose={() => !generating && setGenerateOpen(false)}
          fullWidth
          maxWidth="xs"
          PaperProps={{ sx: { borderRadius: "8px" } }}
        >
          <DialogTitle sx={{ pb: 1, pt: 2 }}>
            <Stack direction="row" alignItems="flex-start" spacing={1}>
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography sx={{ fontSize: "16px", fontWeight: 600, color: "#111" }}>
                  Generate Monthly Salary
                </Typography>

                <Typography noWrap sx={{ fontSize: "12.5px", color: THEME.muted }}>
                  {activeTeacher ? getTeacherName(activeTeacher) : "Teacher"}
                </Typography>
              </Box>

              <IconButton
                size="small"
                onClick={() => setGenerateOpen(false)}
                disabled={generating}
                sx={{ mt: -0.5 }}
              >
                <Close sx={{ fontSize: "18px" }} />
              </IconButton>
            </Stack>
          </DialogTitle>

          <Divider sx={{ borderColor: THEME.divider }} />

          <DialogContent sx={{ pt: 2.5 }}>
            <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
              <Box sx={{ flex: 1 }}>
                <Typography
                  sx={{ fontSize: "12.5px", fontWeight: 600, mb: 0.5, color: "#111" }}
                >
                  Month
                </Typography>

                <Select
                  fullWidth
                  size="small"
                  value={genForm.month}
                  onChange={(e) => setGenForm({ ...genForm, month: e.target.value })}
                  sx={{ fontSize: "13.5px" }}
                >
                  {months.map((m, i) => (
                    <MenuItem key={i + 1} value={i + 1} sx={{ fontSize: "13px" }}>
                      {m}
                    </MenuItem>
                  ))}
                </Select>
              </Box>

              <TextField
                size="small"
                type="number"
                label="Year"
                value={genForm.year}
                onChange={(e) => setGenForm({ ...genForm, year: e.target.value })}
                sx={{ ...FIELD_SX, width: { xs: "100%", sm: 120 } }}
              />
            </Stack>

            {!structure && (
              <Typography sx={{ mt: 1.5, fontSize: "11.5px", color: THEME.danger }}>
                Salary structure set karein, tabhi salary generate hogi.
              </Typography>
            )}
          </DialogContent>

          <Divider sx={{ borderColor: THEME.divider }} />

          <DialogActions sx={{ px: 2.5, py: 1.5 }}>
            <Button
              onClick={() => setGenerateOpen(false)}
              disabled={generating}
              sx={{ ...BTN_SX, color: THEME.muted }}
            >
              Cancel
            </Button>

            <Button
              variant="contained"
              color="inherit"
              onClick={handleGenerate}
              disabled={generating || !structure}
              sx={{ ...PRIMARY_BTN_SX, minWidth: 148 }}
            >
              <AddCircleOutline sx={ICON_SX} />
              {generating ? "Generating..." : "Generate Salary"}
            </Button>
          </DialogActions>
        </Dialog>

        {/* ============ PAYMENT ============ */}
        <Dialog
          open={!!payDialog}
          onClose={() => !paying && setPayDialog(null)}
          fullWidth
          maxWidth="xs"
          PaperProps={{ sx: { borderRadius: "8px" } }}
        >
          <DialogTitle sx={{ pb: 1, pt: 2 }}>
            <Stack direction="row" alignItems="flex-start" spacing={1}>
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography sx={{ fontSize: "16px", fontWeight: 600, color: "#111" }}>
                  Add Payment
                </Typography>

                <Typography sx={{ fontSize: "12.5px", color: THEME.muted }}>
                  {payDialog ? `${months[payDialog.month - 1]} ${payDialog.year}` : ""}
                </Typography>
              </Box>

              <IconButton
                size="small"
                onClick={() => setPayDialog(null)}
                disabled={paying}
                sx={{ mt: -0.5 }}
              >
                <Close sx={{ fontSize: "18px" }} />
              </IconButton>
            </Stack>
          </DialogTitle>

          <Divider sx={{ borderColor: THEME.divider }} />

          <DialogContent sx={{ pt: 2.5 }}>
            <Stack spacing={2}>
              {payDialog && (
                <Box
                  sx={{
                    px: 1.5,
                    py: 1,
                    borderRadius: "6px",
                    bgcolor: THEME.warningSoft,
                    border: "1px solid",
                    borderColor: THEME.warningBorder,
                  }}
                >
                  <Typography sx={{ fontSize: "12px", color: THEME.warning }}>
                    Due:{" "}
                    <b>
                      {money(
                        (payDialog.netSalary ?? payDialog.calculatedSalary) -
                          payDialog.paidAmount,
                      )}
                    </b>
                  </Typography>
                </Box>
              )}

              <TextField
                label="Amount (₹)"
                type="number"
                size="small"
                fullWidth
                required
                value={payAmount}
                onChange={(e) => setPayAmount(e.target.value)}
                sx={FIELD_SX}
              />

              <TextField
                label="Note"
                size="small"
                fullWidth
                value={payNote}
                onChange={(e) => setPayNote(e.target.value)}
                helperText="Optional"
                sx={FIELD_SX}
              />
            </Stack>
          </DialogContent>

          <Divider sx={{ borderColor: THEME.divider }} />

          <DialogActions sx={{ px: 2.5, py: 1.5 }}>
            <Button
              onClick={() => setPayDialog(null)}
              disabled={paying}
              sx={{ ...BTN_SX, color: THEME.muted }}
            >
              Cancel
            </Button>

            <Button
              variant="contained"
              color="inherit"
              onClick={handlePaySubmit}
              disabled={paying || !payAmount}
              sx={{ ...PRIMARY_BTN_SX, minWidth: 140 }}
            >
              {paying ? "Saving..." : "Save Payment"}
            </Button>
          </DialogActions>
        </Dialog>

        {/* ============ ADJUSTMENT ============ */}
        <Dialog
          open={!!adjustDialog}
          onClose={() => setAdjustDialog(null)}
          fullWidth
          maxWidth="xs"
          PaperProps={{ sx: { borderRadius: "8px" } }}
        >
          <DialogTitle sx={{ pb: 1, pt: 2 }}>
            <Stack direction="row" alignItems="flex-start" spacing={1}>
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography sx={{ fontSize: "16px", fontWeight: 600, color: "#111" }}>
                  Salary Adjustment
                </Typography>

                <Typography sx={{ fontSize: "12.5px", color: THEME.muted }}>
                  {adjustDialog
                    ? `${months[adjustDialog.month - 1]} ${adjustDialog.year}`
                    : ""}
                </Typography>
              </Box>

              <IconButton size="small" onClick={() => setAdjustDialog(null)} sx={{ mt: -0.5 }}>
                <Close sx={{ fontSize: "18px" }} />
              </IconButton>
            </Stack>
          </DialogTitle>

          <Divider sx={{ borderColor: THEME.divider }} />

          <DialogContent sx={{ pt: 2.5 }}>
            <Stack spacing={2}>
              <ToggleButtonGroup
                value={adjustType}
                exclusive
                size="small"
                onChange={(e, val) => val && setAdjustType(val)}
                sx={{
                  gap: 0.5,
                  "& .MuiToggleButton-root": {
                    height: 30,
                    px: 2,
                    fontSize: "12.5px",
                    fontWeight: 500,
                    textTransform: "none",
                    borderRadius: "6px !important",
                    border: "1px solid !important",
                    borderColor: `${THEME.divider} !important`,
                    color: THEME.muted,
                  },
                  "& .MuiToggleButton-root.Mui-selected": {
                    bgcolor: adjustType === "DEDUCTION" ? THEME.dangerSoft : THEME.successSoft,
                    color: adjustType === "DEDUCTION" ? THEME.danger : THEME.success,
                    borderColor: `${
                      adjustType === "DEDUCTION" ? THEME.danger : THEME.success
                    } !important`,
                  },
                }}
              >
                <ToggleButton value="DEDUCTION">Deduction</ToggleButton>
                <ToggleButton value="BONUS">Bonus</ToggleButton>
              </ToggleButtonGroup>

              <TextField
                label="Amount (₹)"
                type="number"
                size="small"
                fullWidth
                required
                value={adjustAmount}
                onChange={(e) => setAdjustAmount(e.target.value)}
                sx={FIELD_SX}
              />

              <TextField
                label="Reason"
                size="small"
                fullWidth
                required
                multiline
                rows={2}
                value={adjustReason}
                onChange={(e) => setAdjustReason(e.target.value)}
                sx={FIELD_SX}
              />

              <Button
                variant="contained"
                color="inherit"
                onClick={handleAddAdjustment}
                disabled={adjusting || !adjustAmount || !adjustReason}
                sx={{ ...PRIMARY_BTN_SX, alignSelf: "flex-start", minWidth: 150 }}
              >
                {adjusting ? "Adding..." : "Add Adjustment"}
              </Button>

              {adjustments.length > 0 && (
                <Box>
                  <Typography
                    sx={{
                      fontSize: "10.5px",
                      fontWeight: 600,
                      color: THEME.muted,
                      letterSpacing: "0.4px",
                      textTransform: "uppercase",
                      mb: 0.5,
                    }}
                  >
                    Previous adjustments
                  </Typography>

                  <Box
                    sx={{
                      border: "1px solid",
                      borderColor: THEME.divider,
                      borderRadius: "6px",
                      overflow: "hidden",
                    }}
                  >
                    {adjustments.map((a, i) => (
                      <Stack
                        key={a._id}
                        direction="row"
                        justifyContent="space-between"
                        alignItems="center"
                        spacing={1}
                        sx={{
                          px: 1.25,
                          py: 0.75,
                          bgcolor: i % 2 === 1 ? THEME.zebra : "#fff",
                          borderBottom: i === adjustments.length - 1 ? "none" : "1px solid",
                          borderColor: THEME.divider,
                        }}
                      >
                        <Typography sx={{ fontSize: "12px", color: "#111", minWidth: 0 }}>
                          {a.reason}
                        </Typography>

                        <Typography
                          sx={{
                            fontSize: "12px",
                            fontWeight: 600,
                            whiteSpace: "nowrap",
                            color: a.type === "DEDUCTION" ? THEME.danger : THEME.success,
                          }}
                        >
                          {a.type === "DEDUCTION" ? "-" : "+"}
                          {money(a.amount)}
                        </Typography>
                      </Stack>
                    ))}
                  </Box>
                </Box>
              )}
            </Stack>
          </DialogContent>

          <Divider sx={{ borderColor: THEME.divider }} />

          <DialogActions sx={{ px: 2.5, py: 1.5 }}>
            <Button onClick={() => setAdjustDialog(null)} sx={{ ...BTN_SX, color: THEME.muted }}>
              Close
            </Button>
          </DialogActions>
        </Dialog>
      </>
    );
  }

  return (
    <Box sx={{ width: "100%", px: { xs: 1.5, sm: 2, md: 2.5 }, py: 0 }}>
      {/* SUMMARY */}
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "repeat(2, minmax(0, 1fr))" },
          gap: 1,
          mb: 1.25,
        }}
      >
        <SummaryCard
          icon={<Groups />}
          label="Teachers"
          value={filteredTeachers.length}
          hint="payroll list"
          color={THEME.info}
          bg={THEME.infoSoft}
        />

        <SummaryCard
          icon={<EventNoteOutlined />}
          label="Payroll period"
          value={`${months[month - 1]} ${year}`}
          hint="export & generate default"
          color={THEME.primary}
          bg={THEME.primarySoft}
        />
      </Box>

      {/* MAIN BOX */}
      <Paper elevation={0} sx={{ ...CARD_SX, mb: 2 }}>
        {/* HEADER — title + search + month/year */}
        <Stack
          direction={{ xs: "column", lg: "row" }}
          justifyContent="space-between"
          alignItems={{ xs: "stretch", lg: "center" }}
          spacing={1}
          sx={STRIP_SX}
        >
          <Box sx={{ minWidth: 0 }}>
            <Typography
              noWrap
              sx={{ fontSize: "15px", fontWeight: 600, color: "#111", lineHeight: 1.3 }}
            >
              Teacher Salary &amp; Leave
            </Typography>

            <Typography noWrap sx={{ fontSize: "11.5px", color: THEME.muted, mt: 0.25 }}>
              {filteredTeachers.length} teachers · setup, generate aur export har row se
            </Typography>
          </Box>

          <Stack
            direction={{ xs: "column", sm: "row" }}
            alignItems={{ xs: "stretch", sm: "center" }}
            spacing={0.75}
            sx={{ flexShrink: 0 }}
          >
            <TextField
              size="small"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search teacher..."
              sx={{
                width: { xs: "100%", sm: 210 },
                flexShrink: 0,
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
              }}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start" sx={{ mr: 0.5 }}>
                    <Search sx={{ fontSize: "16px", color: THEME.muted }} />
                  </InputAdornment>
                ),
                endAdornment: search ? (
                  <InputAdornment position="end">
                    <IconButton size="small" onClick={() => setSearch("")} sx={{ p: 0.25 }}>
                      <Close sx={{ fontSize: "15px" }} />
                    </IconButton>
                  </InputAdornment>
                ) : null,
              }}
            />

            <Select
              size="small"
              value={month}
              onChange={(e) => setMonth(Number(e.target.value))}
              sx={{ ...selectSx, width: { xs: "100%", sm: 142 }, flexShrink: 0 }}
            >
              {months.map((m, i) => (
                <MenuItem key={i + 1} value={i + 1} sx={{ fontSize: "13px" }}>
                  {m}
                </MenuItem>
              ))}
            </Select>

            <Select
              size="small"
              value={year}
              onChange={(e) => setYear(Number(e.target.value))}
              renderValue={(v) => `Year: ${v}`}
              sx={{ ...selectSx, width: { xs: "100%", sm: 126 }, flexShrink: 0 }}
            >
              {yearOptions.map((y) => (
                <MenuItem key={y} value={y} sx={{ fontSize: "13px" }}>
                  {y}
                </MenuItem>
              ))}
            </Select>
          </Stack>
        </Stack>

        {/* TEACHERS TABLE */}
        {filteredTeachers.length === 0 ? (
          <StatePanel
            icon={<PersonOutline />}
            title="No teachers found"
            description="Try changing your search."
          />
        ) : (
          <>
            <TableContainer
              sx={{
                width: "100%",
                overflowX: "auto",
                "&::-webkit-scrollbar": { width: 6, height: 6 },
                "&::-webkit-scrollbar-thumb": { bgcolor: THEME.divider, borderRadius: 10 },
              }}
            >
              <Table size="small" sx={{ width: "100%", minWidth: 820 }}>
                <TableHead>
                  <TableRow>
                    <TableCell align="center" sx={{ ...TH_SX, width: 56 }}>
                      S.NO.
                    </TableCell>
                    <TableCell sx={{ ...TH_SX, minWidth: 200 }}>TEACHER</TableCell>
                    <TableCell sx={{ ...TH_SX, minWidth: 210 }}>EMAIL</TableCell>
                    <TableCell align="center" sx={{ ...TH_SX, width: 300 }}>
                      ACTION
                    </TableCell>
                  </TableRow>
                </TableHead>

                <TableBody>
                  {pagedTeachers.map((t, index) => {
                    const id = getTeacherUserId(t);
                    const name = getTeacherName(t);

                    return (
                      <TableRow
                        key={id}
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
                          <Stack direction="row" alignItems="center" spacing={1}>
                            <Box
                              sx={{
                                width: 26,
                                height: 26,
                                flexShrink: 0,
                                borderRadius: "50%",
                                bgcolor: THEME.primarySoft,
                                color: THEME.primary,
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                fontSize: "11px",
                                fontWeight: 600,
                              }}
                            >
                              {name.charAt(0).toUpperCase()}
                            </Box>

                            <Typography
                              noWrap
                              sx={{ fontSize: "13px", fontWeight: 500, color: "#111" }}
                            >
                              {name}
                            </Typography>
                          </Stack>
                        </TableCell>

                        <TableCell sx={{ ...TD_SX, color: THEME.muted }}>
                          {getTeacherEmail(t) || "--"}
                        </TableCell>

                        <TableCell align="center" sx={TD_SX}>
                          <Stack
                            direction="row"
                            spacing={0.5}
                            justifyContent="center"
                            alignItems="center"
                          >
                            {canSetCompensation && (
                              <Tooltip title="Salary setup & leave quota">
                                <IconButton
                                  size="small"
                                  onClick={() => openSetup(t)}
                                  sx={{
                                    color: THEME.muted,
                                    "&:hover": {
                                      bgcolor: THEME.primarySoft,
                                      color: THEME.primary,
                                    },
                                  }}
                                >
                                  <TuneOutlined sx={{ fontSize: "17px" }} />
                                </IconButton>
                              </Tooltip>
                            )}

                            <Tooltip title={`Download attendance (${months[month - 1]})`}>
                              <span>
                                <IconButton
                                  size="small"
                                  disabled={exportingAttendance}
                                  onClick={() =>
                                    exportAttendance({ teacherId: id, month, year })
                                  }
                                  sx={{
                                    color: THEME.muted,
                                    "&:hover": {
                                      bgcolor: THEME.primarySoft,
                                      color: THEME.primary,
                                    },
                                  }}
                                >
                                  <EventNoteOutlined sx={{ fontSize: "17px" }} />
                                </IconButton>
                              </span>
                            </Tooltip>

                            <Tooltip title={`Download salary (${year})`}>
                              <span>
                                <IconButton
                                  size="small"
                                  disabled={exportingSalary}
                                  onClick={() => exportSalary({ teacherId: id, year })}
                                  sx={{
                                    color: THEME.success,
                                    "&:hover": { bgcolor: THEME.successSoft },
                                  }}
                                >
                                  <DownloadOutlined sx={{ fontSize: "17px" }} />
                                </IconButton>
                              </span>
                            </Tooltip>

                            <Button
                              size="small"
                              variant="outlined"
                              color="inherit"
                              onClick={() => openGenerate(t)}
                              sx={{
                                height: "28px",
                                minHeight: "28px",
                                minWidth: 96,
                                px: 1,
                                fontSize: "11.5px",
                                fontWeight: 500,
                                textTransform: "none",
                                boxShadow: "none",
                                borderRadius: "6px",
                                color: THEME.primary,
                                borderColor: THEME.primary,
                                "&:hover": {
                                  borderColor: THEME.primary,
                                  bgcolor: THEME.primarySoft,
                                },
                              }}
                            >
                              <AddCircleOutline sx={{ fontSize: "14px", mr: 0.5 }} />
                              Generate
                            </Button>

                            <Button
                              size="small"
                              variant="contained"
                              color="inherit"
                              onClick={() => openHistory(t)}
                              sx={{
                                height: "28px",
                                minHeight: "28px",
                                minWidth: 92,
                                px: 1,
                                fontSize: "11.5px",
                                fontWeight: 500,
                                textTransform: "none",
                                boxShadow: "none",
                                borderRadius: "6px",
                                background: `${THEME.primary} !important`,
                                color: "#fff",
                                "&:hover": { background: `${THEME.primary} !important` },
                              }}
                            >
                              <HistoryOutlined sx={{ fontSize: "14px", mr: 0.5 }} />
                              Payroll
                            </Button>
                          </Stack>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </TableContainer>

            <TablePagination
              component="div"
              count={filteredTeachers.length}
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
          </>
        )}
      </Paper>

      {renderDialogs()}
    </Box>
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

function SummaryCard({ icon, label, value, hint, color, bg }) {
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
            noWrap
            sx={{
              fontSize: "17px",
              lineHeight: 1.25,
              fontWeight: 600,
              color: value === "--" ? THEME.muted : "#111",
              fontVariantNumeric: "tabular-nums",
            }}
          >
            {value}
          </Typography>

          {hint && (
            <Typography noWrap sx={{ fontSize: "10.5px", color: THEME.muted, lineHeight: 1.3 }}>
              {hint}
            </Typography>
          )}
        </Box>
      </Stack>
    </Paper>
  );
}

function StatePanel({ icon, title, description }) {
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
    </Stack>
  );
}