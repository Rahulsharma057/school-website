"use client";

import { useState } from "react";

import {
  Box,
  Button,
  Checkbox,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tooltip,
  Typography,
} from "@mui/material";

import PaymentIcon from "@mui/icons-material/Payment";
import TuneIcon from "@mui/icons-material/Tune";
import AddIcon from "@mui/icons-material/Add";
import DeleteIcon from "@mui/icons-material/Delete";
import DownloadIcon from "@mui/icons-material/Download";
import CurrencyRupeeIcon from "@mui/icons-material/CurrencyRupee";
import DoneAllIcon from "@mui/icons-material/DoneAll";
import ErrorOutlineIcon from "@mui/icons-material/ErrorOutline";
import PercentIcon from "@mui/icons-material/Percent";
import ReceiptLongOutlinedIcon from "@mui/icons-material/ReceiptLongOutlined";

import {
  useStudentFee,
  usePaymentHistory,
  useRemoveCustomComponent,
} from "@/hooks/fees/useStudentFee";
import { downloadReceiptPdf } from "@/utils/receiptPdf";

import LoadingSkeleton from "@/components/common/LoadingSkeleton";
import EmptyState from "@/components/common/EmptyState";
import ConfirmationDialog from "@/components/common/ConfirmationDialog";
import CollectPaymentDialog from "./CollectPaymentDialog";
import CollectSelectedInstallmentsDialog from "./CollectSelectedInstallmentsDialog";
import CustomizeComponentDialog from "./CustomizeComponentDialog";
import AddCustomComponentDialog from "./AddCustomComponentDialog";

/* =========================================================
   THEME — baaki ERP pages wali same theme
========================================================= */

const THEME = {
  primary: "#6B12B7",
  primarySoft: "rgba(107, 18, 183, 0.08)",
  primarySoftHover: "rgba(107, 18, 183, 0.14)",
  divider: "#e5e7eb",
  zebra: "#fafafa",
  headerText: "#fff",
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
  fontSize: "11px",
  fontWeight: 600,
  letterSpacing: "0.4px",
  textTransform: "uppercase",
  color: THEME.headerText,
  bgcolor: THEME.primary,
  borderBottom: "none",
  py: 0.85,
  px: 1.25,
  whiteSpace: "nowrap",
};

const TD_SX = {
  fontSize: "12.5px",
  color: "#111",
  py: 0.65,
  px: 1.25,
  borderBottom: "1px solid",
  borderColor: THEME.divider,
};

const GHOST_BTN_SX = {
  height: `${CONTROL_H}px`,
  px: 1.5,
  fontSize: "12px",
  fontWeight: 600,
  textTransform: "none",
  borderRadius: "6px",
  boxShadow: "none",
  color: THEME.muted,
  border: "1px solid",
  borderColor: THEME.divider,
  bgcolor: "#fff",
  "&:hover": { borderColor: THEME.primary, color: THEME.primary, bgcolor: THEME.primarySoft },
};

const PRIMARY_BTN_SX = {
  height: 28,
  px: 1.5,
  fontSize: "11.5px",
  fontWeight: 600,
  textTransform: "none",
  borderRadius: "6px",
  boxShadow: "none",
  bgcolor: THEME.primary,
  color: "#fff",
  "&:hover": { bgcolor: "#5a0f9c", boxShadow: "none" },
};

const STATUS_STYLES = {
  PAID: { bg: THEME.successSoft, color: THEME.success },
  PARTIAL: { bg: THEME.warningSoft, color: THEME.warning },
  PENDING: { bg: "#f1f2f4", color: "#4b5563" },
  OVERDUE: { bg: THEME.dangerSoft, color: THEME.danger },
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

function SummaryCard({ icon, label, value, color, bg, percent }) {
  return (
    <Paper
      elevation={0}
      sx={{
        flex: 1,
        minWidth: 170,
        px: 1.5,
        py: 1.25,
        border: "1px solid",
        borderColor: THEME.divider,
        borderRadius: "8px",
        bgcolor: "#fff",
      }}
    >
      <Stack direction="row" alignItems="center" spacing={1.25}>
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
      </Stack>

      {percent != null && (
        <Box
          sx={{ mt: 0.9, height: 4, borderRadius: 10, bgcolor: THEME.divider, overflow: "hidden" }}
        >
          <Box
            sx={{
              width: `${Math.min(100, Math.max(0, Number(percent) || 0))}%`,
              height: "100%",
              borderRadius: 10,
              bgcolor: color,
            }}
          />
        </Box>
      )}
    </Paper>
  );
}

function IconBtn({ title, onClick, color, hoverBg, children }) {
  return (
    <Tooltip title={title}>
      <Box
        component="button"
        onClick={onClick}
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
          color,
          "&:hover": { bgcolor: hoverBg, borderColor: color },
          "& svg": { fontSize: "15px" },
        }}
      >
        {children}
      </Box>
    </Tooltip>
  );
}

// null / undefined amount pe crash na ho
const fmtMoney = (n) => `₹${Number(n || 0).toLocaleString("en-IN")}`;

const fmtDate = (value) => {
  if (!value) return "--";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "--";
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
};

export default function StudentFeeDetail({ studentFeeId }) {
  const { data: studentFee, isLoading, isError } = useStudentFee(studentFeeId);
  const { data: payments } = usePaymentHistory(studentFeeId);
  const removeComponent = useRemoveCustomComponent(studentFeeId);

  const [payDialog, setPayDialog] = useState(null); // component
  const [customizeDialog, setCustomizeDialog] = useState(null); // component
  const [addCustomOpen, setAddCustomOpen] = useState(false);
  const [removeTarget, setRemoveTarget] = useState(null); // componentId

  // Checkbox-selected installments, per component — { [componentId]: [installmentNo, ...] }.
  // Lets an admin pick exactly which installments a single payment should
  // apply to (e.g. #1 and #2 of a 416+416 split), instead of either
  // targeting one specific installment or auto-spreading across every
  // unpaid one regardless of which were actually intended.
  const [selectedInstallments, setSelectedInstallments] = useState({});
  const [collectSelectedDialog, setCollectSelectedDialog] = useState(null); // component

  const toggleInstallmentSelection = (componentId, installmentNo) => {
    setSelectedInstallments((prev) => {
      const current = prev[componentId] || [];
      const next = current.includes(installmentNo)
        ? current.filter((n) => n !== installmentNo)
        : [...current, installmentNo];
      return { ...prev, [componentId]: next };
    });
  };

  if (isLoading) {
    return (
      <Box sx={{ width: "100%" }}>
        <Paper elevation={0} sx={CARD_SX}>
          <Box sx={{ p: 2 }}>
            <LoadingSkeleton />
          </Box>
        </Paper>
      </Box>
    );
  }

  if (isError || !studentFee) {
    return (
      <Box sx={{ width: "100%" }}>
        <Paper elevation={0} sx={CARD_SX}>
          <Box sx={{ py: 3 }}>
            <EmptyState title="Unable to load fee record" />
          </Box>
        </Paper>
      </Box>
    );
  }

  const student = studentFee.student;
  const progress =
    studentFee.totalAmount > 0
      ? Math.round((studentFee.totalPaid / studentFee.totalAmount) * 100)
      : 0;

  const handleDownloadReceipt = (payment) => {
    downloadReceiptPdf(payment, {
      studentName: student?.user?.name,
      rollNumber: student?.rollNumber,
      className: studentFee.class
        ? `${studentFee.class.className || ""}${studentFee.section?.name ? ` - ${studentFee.section.name}` : ""}`.trim()
        : "",
      academicYear:
        studentFee.academicSession?.displayName ||
        studentFee.academicSession?.code ||
        studentFee.academicYear,
    });
  };

  const statusStyle = STATUS_STYLES[studentFee.status] || STATUS_STYLES.PENDING;

  return (
    <Box sx={{ width: "100%" }}>
      {/* STUDENT HEADER */}
      <Paper elevation={0} sx={{ ...CARD_SX, mb: 1.5 }}>
        <Stack
          direction={{ xs: "column", sm: "row" }}
          justifyContent="space-between"
          alignItems={{ xs: "stretch", sm: "center" }}
          spacing={1}
          sx={STRIP_SX}
        >
          <Box sx={{ minWidth: 0 }}>
            <Stack direction="row" alignItems="baseline" spacing={0.75} sx={{ minWidth: 0 }}>
              <Typography
                noWrap
                sx={{ fontSize: "15px", fontWeight: 600, color: "#111", lineHeight: 1.3 }}
              >
                {student?.user?.name || "Student"}
              </Typography>

              <Typography sx={{ fontSize: "11.5px", color: THEME.muted, flexShrink: 0 }}>
                Roll #{student?.rollNumber ?? "-"}
              </Typography>
            </Stack>

            <Typography sx={{ fontSize: "11.5px", color: THEME.muted, mt: 0.25 }}>
              {studentFee.academicSession?.displayName ||
                studentFee.academicSession?.code ||
                studentFee.academicYear}
              {studentFee.class?.className && ` · ${studentFee.class.className}`}
              {studentFee.section?.name && ` - ${studentFee.section.name}`}
            </Typography>
          </Box>

          <Box sx={{ flexShrink: 0 }}>
            <Tag label={studentFee.status} bg={statusStyle.bg} color={statusStyle.color} />
          </Box>
        </Stack>
      </Paper>

      {/* SUMMARY CARDS */}
      <Stack direction="row" flexWrap="wrap" gap={1} sx={{ mb: 1.5 }}>
        <SummaryCard
          icon={<CurrencyRupeeIcon />}
          label="Total Amount"
          value={fmtMoney(studentFee.totalAmount)}
          color={THEME.info}
          bg={THEME.infoSoft}
        />

        <SummaryCard
          icon={<DoneAllIcon />}
          label="Paid"
          value={fmtMoney(studentFee.totalPaid)}
          color={THEME.success}
          bg={THEME.successSoft}
        />

        <SummaryCard
          icon={<ErrorOutlineIcon />}
          label="Due"
          value={fmtMoney(studentFee.totalDue)}
          color={Number(studentFee.totalDue) > 0 ? THEME.danger : THEME.success}
          bg={Number(studentFee.totalDue) > 0 ? THEME.dangerSoft : THEME.successSoft}
        />

        <SummaryCard
          icon={<PercentIcon />}
          label="Collected"
          value={`${progress}%`}
          color={THEME.primary}
          bg={THEME.primarySoft}
          percent={progress}
        />
      </Stack>

      {/* FEE COMPONENTS */}
      <Paper elevation={0} sx={{ ...CARD_SX, mb: 1.5 }}>
        <Stack
          direction={{ xs: "column", sm: "row" }}
          justifyContent="space-between"
          alignItems={{ xs: "stretch", sm: "center" }}
          spacing={1}
          sx={STRIP_SX}
        >
          <Box sx={{ minWidth: 0 }}>
            <Typography sx={{ fontSize: "13.5px", fontWeight: 600, color: "#111" }}>
              Fee Components
            </Typography>

            <Typography sx={{ fontSize: "11.5px", color: THEME.muted, mt: 0.25 }}>
              {studentFee.components.length} component
              {studentFee.components.length === 1 ? "" : "s"}
            </Typography>
          </Box>

          <Button
            onClick={() => setAddCustomOpen(true)}
            sx={{ ...GHOST_BTN_SX, flexShrink: 0 }}
          >
            <AddIcon sx={{ fontSize: "16px", mr: 0.5 }} />
            Add Custom Component
          </Button>
        </Stack>

        <Stack spacing={1.25} sx={{ p: 1.5 }}>
          {studentFee.components.map((c) => {
            const due = c.installments.reduce((sum, i) => sum + (i.amount - i.paidAmount), 0);
            const selectedForThisComponent = selectedInstallments[c.componentId] || [];
            const selectedTotal = c.installments
              .filter((i) => selectedForThisComponent.includes(i.installmentNo))
              .reduce((sum, i) => sum + Math.round((i.amount - i.paidAmount) * 100) / 100, 0);

            return (
              <Box
                key={c.componentId}
                sx={{
                  border: "1px solid",
                  borderColor: THEME.divider,
                  borderRadius: "8px",
                  overflow: "hidden",
                }}
              >
                {/* COMPONENT HEADER */}
                <Stack
                  direction="row"
                  justifyContent="space-between"
                  alignItems="center"
                  spacing={1}
                  sx={{
                    px: 1.5,
                    py: 1,
                    borderBottom: c.waived ? "none" : "1px solid",
                    borderColor: THEME.divider,
                    bgcolor: THEME.zebra,
                  }}
                >
                  <Stack
                    direction="row"
                    alignItems="center"
                    spacing={0.75}
                    flexWrap="wrap"
                    rowGap={0.5}
                    sx={{ minWidth: 0 }}
                  >
                    <Typography sx={{ fontSize: "12.5px", fontWeight: 600, color: "#111" }}>
                      {c.name}
                    </Typography>

                    <Tag label={c.category} bg="#f1f2f4" color="#4b5563" />

                    {c.isCustom && <Tag label="Custom" bg={THEME.infoSoft} color={THEME.info} />}

                    {c.waived && <Tag label="Waived" bg="#f1f2f4" color="#4b5563" />}

                    {!c.waived && (
                      <Tag
                        label={due > 0 ? `Due ${fmtMoney(due)}` : "Fully paid"}
                        bg={due > 0 ? THEME.dangerSoft : THEME.successSoft}
                        color={due > 0 ? THEME.danger : THEME.success}
                      />
                    )}
                  </Stack>

                  <Stack direction="row" spacing={0.5} alignItems="center" sx={{ flexShrink: 0 }}>
                    {!c.waived && due > 0 && (
                      <IconBtn
                        title="Collect payment"
                        onClick={() => setPayDialog(c)}
                        color={THEME.success}
                        hoverBg={THEME.successSoft}
                      >
                        <PaymentIcon />
                      </IconBtn>
                    )}

                    <IconBtn
                      title="Customize for this student"
                      onClick={() => setCustomizeDialog(c)}
                      color={THEME.primary}
                      hoverBg={THEME.primarySoft}
                    >
                      <TuneIcon />
                    </IconBtn>

                    {c.isCustom && c.installments.every((i) => i.paidAmount === 0) && (
                      <IconBtn
                        title="Remove custom component"
                        onClick={() => setRemoveTarget(c.componentId)}
                        color={THEME.danger}
                        hoverBg={THEME.dangerSoft}
                      >
                        <DeleteIcon />
                      </IconBtn>
                    )}
                  </Stack>
                </Stack>

                {!c.waived && (
                  <>
                    <TableContainer sx={{ overflowX: "auto" }}>
                      <Table size="small" sx={{ minWidth: 520 }}>
                        <TableHead>
                          <TableRow>
                            <TableCell padding="checkbox" sx={{ ...TH_SX, width: 42 }} />
                            <TableCell sx={{ ...TH_SX, width: 50 }}>#</TableCell>
                            <TableCell sx={{ ...TH_SX, minWidth: 120 }}>Due Date</TableCell>
                            <TableCell align="right" sx={{ ...TH_SX, width: 110 }}>
                              Amount
                            </TableCell>
                            <TableCell align="right" sx={{ ...TH_SX, width: 110 }}>
                              Paid
                            </TableCell>
                            <TableCell align="center" sx={{ ...TH_SX, width: 110 }}>
                              Status
                            </TableCell>
                          </TableRow>
                        </TableHead>

                        <TableBody>
                          {c.installments.map((i) => {
                            const isUnpaid = i.paidAmount < i.amount;
                            const checked = selectedForThisComponent.includes(i.installmentNo);

                            return (
                              <TableRow
                                key={i.installmentNo}
                                sx={{
                                  bgcolor: checked ? THEME.primarySoft : "transparent",
                                  "&:nth-of-type(even)": {
                                    bgcolor: checked ? THEME.primarySoft : THEME.zebra,
                                  },
                                  "&:hover": {
                                    bgcolor: checked ? THEME.primarySoftHover : THEME.primarySoft,
                                  },
                                }}
                              >
                                <TableCell padding="checkbox" sx={TD_SX}>
                                  {isUnpaid && (
                                    <Checkbox
                                      size="small"
                                      checked={checked}
                                      onChange={() =>
                                        toggleInstallmentSelection(c.componentId, i.installmentNo)
                                      }
                                      sx={{
                                        p: 0.5,
                                        color: "#c4c6ca",
                                        "&.Mui-checked": { color: THEME.primary },
                                      }}
                                    />
                                  )}
                                </TableCell>

                                <TableCell sx={{ ...TD_SX, color: THEME.muted }}>
                                  {i.installmentNo}
                                </TableCell>

                                <TableCell sx={TD_SX}>{fmtDate(i.dueDate)}</TableCell>

                                <TableCell align="right" sx={TD_SX}>
                                  {fmtMoney(i.amount)}
                                </TableCell>

                                <TableCell
                                  align="right"
                                  sx={{ ...TD_SX, fontWeight: 600, color: THEME.success }}
                                >
                                  {fmtMoney(i.paidAmount)}
                                </TableCell>

                                <TableCell align="center" sx={TD_SX}>
                                  <Tag
                                    label={i.status}
                                    bg={STATUS_STYLES[i.status]?.bg || "#f1f2f4"}
                                    color={STATUS_STYLES[i.status]?.color || "#4b5563"}
                                  />
                                </TableCell>
                              </TableRow>
                            );
                          })}
                        </TableBody>
                      </Table>
                    </TableContainer>

                    {selectedForThisComponent.length > 0 && (
                      <Stack
                        direction={{ xs: "column", sm: "row" }}
                        alignItems={{ xs: "stretch", sm: "center" }}
                        justifyContent="space-between"
                        spacing={1}
                        sx={{
                          px: 1.5,
                          py: 1,
                          borderTop: "1px solid",
                          borderColor: THEME.divider,
                          bgcolor: THEME.primarySoft,
                        }}
                      >
                        <Typography
                          sx={{ fontSize: "11.5px", fontWeight: 600, color: THEME.primary }}
                        >
                          {selectedForThisComponent.length} installment
                          {selectedForThisComponent.length === 1 ? "" : "s"} selected —{" "}
                          {fmtMoney(selectedTotal)} due
                        </Typography>

                        <Button
                          variant="contained"
                          color="inherit"
                          disableElevation
                          onClick={() => setCollectSelectedDialog(c)}
                          sx={{ ...PRIMARY_BTN_SX, flexShrink: 0 }}
                        >
                          Collect Selected
                        </Button>
                      </Stack>
                    )}
                  </>
                )}
              </Box>
            );
          })}
        </Stack>
      </Paper>

      {/* PAYMENT HISTORY */}
      <Paper elevation={0} sx={{ ...CARD_SX, mb: 2 }}>
        <Stack direction="row" alignItems="center" spacing={0.75} sx={STRIP_SX}>
          <ReceiptLongOutlinedIcon sx={{ fontSize: "16px", color: THEME.primary }} />

          <Typography sx={{ fontSize: "13.5px", fontWeight: 600, color: "#111" }}>
            Payment History
          </Typography>

          {payments?.length > 0 && (
            <Typography sx={{ fontSize: "11.5px", color: THEME.muted }}>
              · {payments.length} payment{payments.length === 1 ? "" : "s"}
            </Typography>
          )}
        </Stack>

        {!payments?.length ? (
          <Box sx={{ py: 3 }}>
            <EmptyState
              title="No payments recorded yet"
              description="Component ke saamne wale ₹ button se payment collect karein."
            />
          </Box>
        ) : (
          <TableContainer sx={{ overflowX: "auto" }}>
            <Table size="small" sx={{ minWidth: 760 }}>
              <TableHead>
                <TableRow>
                  <TableCell sx={{ ...TH_SX, minWidth: 130 }}>Receipt #</TableCell>
                  <TableCell sx={{ ...TH_SX, minWidth: 150 }}>Component</TableCell>
                  <TableCell align="right" sx={{ ...TH_SX, width: 110 }}>
                    Amount
                  </TableCell>
                  <TableCell align="center" sx={{ ...TH_SX, width: 120 }}>
                    Mode
                  </TableCell>
                  <TableCell sx={{ ...TH_SX, minWidth: 130 }}>Collected By</TableCell>
                  <TableCell sx={{ ...TH_SX, width: 130 }}>Date</TableCell>
                  <TableCell align="center" sx={{ ...TH_SX, width: 90 }}>
                    Receipt
                  </TableCell>
                </TableRow>
              </TableHead>

              <TableBody>
                {payments.map((p) => (
                  <TableRow
                    key={p._id}
                    sx={{
                      "&:nth-of-type(even)": { bgcolor: THEME.zebra },
                      "&:hover": { bgcolor: THEME.primarySoft },
                    }}
                  >
                    <TableCell sx={{ ...TD_SX, fontFamily: "monospace", fontWeight: 600 }}>
                      {p.receiptNumber || "--"}
                    </TableCell>

                    <TableCell sx={TD_SX}>
                      {p.componentName}
                      {p.installmentNo ? ` #${p.installmentNo}` : ""}
                    </TableCell>

                    <TableCell
                      align="right"
                      sx={{ ...TD_SX, fontWeight: 600, color: THEME.success }}
                    >
                      {fmtMoney(p.amountPaid)}
                    </TableCell>

                    <TableCell align="center" sx={TD_SX}>
                      <Tag
                        label={String(p.paymentMode || "--").replace(/_/g, " ")}
                        bg="#f1f2f4"
                        color="#4b5563"
                      />
                    </TableCell>

                    <TableCell sx={TD_SX}>{p.collectedBy?.name || "--"}</TableCell>

                    <TableCell sx={TD_SX}>{fmtDate(p.paymentDate)}</TableCell>

                    <TableCell align="center" sx={TD_SX}>
                      <IconBtn
                        title="Download receipt"
                        onClick={() => handleDownloadReceipt(p)}
                        color={THEME.primary}
                        hoverBg={THEME.primarySoft}
                      >
                        <DownloadIcon />
                      </IconBtn>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Paper>

      <CollectPaymentDialog
        open={Boolean(payDialog)}
        onClose={() => setPayDialog(null)}
        studentFeeId={studentFeeId}
        component={payDialog}
      />

      <CollectSelectedInstallmentsDialog
        open={Boolean(collectSelectedDialog)}
        onClose={() => {
          if (collectSelectedDialog) {
            setSelectedInstallments((prev) => ({
              ...prev,
              [collectSelectedDialog.componentId]: [],
            }));
          }
          setCollectSelectedDialog(null);
        }}
        studentFeeId={studentFeeId}
        component={collectSelectedDialog}
        selectedInstallmentNos={
          collectSelectedDialog ? selectedInstallments[collectSelectedDialog.componentId] || [] : []
        }
      />

      <CustomizeComponentDialog
        open={Boolean(customizeDialog)}
        onClose={() => setCustomizeDialog(null)}
        studentFeeId={studentFeeId}
        component={customizeDialog}
      />

      <AddCustomComponentDialog
        open={addCustomOpen}
        onClose={() => setAddCustomOpen(false)}
        studentFeeId={studentFeeId}
      />

      <ConfirmationDialog
        open={Boolean(removeTarget)}
        title="Remove Component"
        message="This will remove this custom fee component from the student's record."
        loading={removeComponent.isPending}
        confirmText="Remove"
        onClose={() => setRemoveTarget(null)}
        onConfirm={() => removeComponent.mutate(removeTarget, { onSuccess: () => setRemoveTarget(null) })}
      />
    </Box>
  );
}