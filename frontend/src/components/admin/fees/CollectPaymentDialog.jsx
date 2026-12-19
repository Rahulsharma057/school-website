"use client";

import { useState, useEffect } from "react";

import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Grid,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from "@mui/material";

import CloseIcon from "@mui/icons-material/Close";
import ErrorOutlineIcon from "@mui/icons-material/ErrorOutline";

import { useCollectPayment } from "@/hooks/fees/useStudentFee";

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
};

const CONTROL_H = 32;

const PRIMARY_BTN_SX = {
  height: `${CONTROL_H}px`,
  px: 2,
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

const GHOST_BTN_SX = {
  height: `${CONTROL_H}px`,
  px: 1.5,
  fontSize: "12px",
  fontWeight: 600,
  textTransform: "none",
  borderRadius: "6px",
  boxShadow: "none",
  color: THEME.muted,
  borderColor: THEME.divider,
  bgcolor: "#fff",
  "&:hover": { borderColor: THEME.primary, color: THEME.primary, bgcolor: THEME.primarySoft },
};

const FIELD_SX = {
  "& .MuiOutlinedInput-root": {
    minHeight: `${CONTROL_H}px`,
    borderRadius: "6px",
    bgcolor: "#fff",
    fontSize: "12.5px",
    "& .MuiSelect-select": { py: 0.75, display: "flex", alignItems: "center", fontSize: "12.5px" },
    "& input": { fontSize: "12.5px", padding: "6px 10px" },
    "& .MuiOutlinedInput-notchedOutline": { borderColor: THEME.divider },
    "&:hover .MuiOutlinedInput-notchedOutline": { borderColor: THEME.primary },
    "&.Mui-focused .MuiOutlinedInput-notchedOutline": {
      borderColor: THEME.primary,
      borderWidth: "1px",
    },
  },
  "& .MuiFormHelperText-root": {
    fontSize: "11px",
    marginLeft: 0,
    marginTop: "3px",
    color: THEME.muted,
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
      maxHeight: 280,
      borderRadius: "6px",
      border: "1px solid",
      borderColor: THEME.divider,
      boxShadow: "0 4px 14px rgba(0,0,0,0.08)",
      "& .MuiMenuItem-root": { fontSize: "12.5px", minHeight: 30 },
      "& .Mui-selected": { bgcolor: `${THEME.primarySoft} !important` },
    },
  },
};

const PAYMENT_MODES = ["CASH", "CARD", "UPI", "BANK_TRANSFER", "CHEQUE", "OTHER"];

const fmtMoney = (n) => `₹${Number(n || 0).toLocaleString("en-IN")}`;

export default function CollectPaymentDialog({ open, onClose, studentFeeId, component }) {
  const [installmentNo, setInstallmentNo] = useState("");
  const [amountPaid, setAmountPaid] = useState("");
  const [paymentMode, setPaymentMode] = useState("CASH");
  const [remarks, setRemarks] = useState("");

  const mutation = useCollectPayment(studentFeeId);

  useEffect(() => {
    if (open) {
      setInstallmentNo("");
      setAmountPaid("");
      setPaymentMode("CASH");
      setRemarks("");
    }
  }, [open, component]);

  if (!component) return null;

  const unpaidInstallments = (component.installments || []).filter((i) => i.paidAmount < i.amount);
  const totalDue = unpaidInstallments.reduce((sum, i) => sum + (i.amount - i.paidAmount), 0);

  // chune hue installment ka apna due — warna poore component ka
  const selectedInstallment = installmentNo
    ? unpaidInstallments.find((i) => String(i.installmentNo) === String(installmentNo))
    : null;

  const dueForSelection = selectedInstallment
    ? selectedInstallment.amount - selectedInstallment.paidAmount
    : totalDue;

  const amount = Number(amountPaid);
  const isOverPaying = amount > 0 && amount > dueForSelection;

  const handleSubmit = () => {
    const amount = Number(amountPaid);
    if (!amount || amount <= 0) return;

    mutation.mutate(
      {
        componentId: component.componentId,
        installmentNo: installmentNo ? Number(installmentNo) : undefined,
        amountPaid: amount,
        paymentMode,
        remarks,
      },
      { onSuccess: () => onClose() },
    );
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="xs"
      fullWidth
      PaperProps={{ sx: { borderRadius: "8px" } }}
    >
      <DialogTitle
        sx={{
          px: 2,
          py: 1.25,
          borderBottom: "1px solid",
          borderColor: THEME.divider,
          bgcolor: "#fcfcfd",
        }}
      >
        <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={1}>
          <Box sx={{ minWidth: 0 }}>
            <Typography sx={{ fontSize: "13.5px", fontWeight: 600, color: "#111" }}>
              Collect Payment
            </Typography>

            <Typography noWrap sx={{ fontSize: "11.5px", color: THEME.muted, mt: 0.15 }}>
              {component.name}
            </Typography>
          </Box>

          <Box
            component="button"
            onClick={onClose}
            sx={{
              width: 26,
              height: 26,
              flexShrink: 0,
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              border: "none",
              borderRadius: "5px",
              cursor: "pointer",
              bgcolor: "transparent",
              color: THEME.muted,
              "&:hover": { bgcolor: THEME.primarySoft, color: THEME.primary },
            }}
          >
            <CloseIcon sx={{ fontSize: "17px" }} />
          </Box>
        </Stack>
      </DialogTitle>

      <DialogContent sx={{ px: 2, py: 2 }}>
        {/* DUE STRIP */}
        <Stack
          direction="row"
          alignItems="center"
          justifyContent="space-between"
          spacing={1}
          sx={{
            mt: 0.5,
            mb: 1.5,
            px: 1.25,
            py: 0.9,
            borderRadius: "6px",
            border: "1px solid",
            borderColor: THEME.divider,
            bgcolor: THEME.zebra,
          }}
        >
          <Typography sx={{ fontSize: "11.5px", color: THEME.muted }}>
            {selectedInstallment
              ? `Installment #${selectedInstallment.installmentNo} ka due`
              : "Is component ka total due"}
          </Typography>

          <Typography sx={{ fontSize: "13px", fontWeight: 700, color: THEME.success }}>
            {fmtMoney(dueForSelection)}
          </Typography>
        </Stack>

        <Grid container spacing={1.5}>
          <Grid size={12}>
            <Typography sx={FIELD_LABEL_SX}>Installment</Typography>

            <TextField
              select
              fullWidth
              size="small"
              value={installmentNo}
              onChange={(e) => setInstallmentNo(e.target.value)}
              helperText="Blank chhodein to earliest unpaid se auto-allocate hoga"
              SelectProps={{ MenuProps: MENU_PROPS, displayEmpty: true }}
              sx={FIELD_SX}
            >
              <MenuItem value="">Auto-allocate across earliest unpaid</MenuItem>
              {unpaidInstallments.map((i) => (
                <MenuItem key={i.installmentNo} value={i.installmentNo}>
                  #{i.installmentNo} — Due {fmtMoney(i.amount - i.paidAmount)}
                </MenuItem>
              ))}
            </TextField>
          </Grid>

          <Grid size={{ xs: 12, sm: 6 }}>
            <Stack
              direction="row"
              alignItems="center"
              justifyContent="space-between"
              spacing={1}
              sx={{ mb: 0.5 }}
            >
              <Typography sx={{ ...FIELD_LABEL_SX, mb: 0 }}>Amount (₹)</Typography>

              <Box
                component="button"
                type="button"
                disabled={dueForSelection <= 0}
                onClick={() => setAmountPaid(String(dueForSelection))}
                sx={{
                  border: "none",
                  bgcolor: "transparent",
                  cursor: "pointer",
                  p: 0,
                  fontSize: "11px",
                  fontWeight: 600,
                  color: THEME.primary,
                  "&:hover": { textDecoration: "underline" },
                  "&:disabled": { color: THEME.muted, cursor: "default", textDecoration: "none" },
                }}
              >
                Full due
              </Box>
            </Stack>

            <TextField
              fullWidth
              size="small"
              type="number"
              placeholder="0"
              value={amountPaid}
              onChange={(e) => setAmountPaid(e.target.value)}
              inputProps={{ min: 0 }}
              sx={FIELD_SX}
            />
          </Grid>

          <Grid size={{ xs: 12, sm: 6 }}>
            <Typography sx={FIELD_LABEL_SX}>Payment Mode</Typography>

            <TextField
              select
              fullWidth
              size="small"
              value={paymentMode}
              onChange={(e) => setPaymentMode(e.target.value)}
              SelectProps={{ MenuProps: MENU_PROPS }}
              sx={FIELD_SX}
            >
              {PAYMENT_MODES.map((m) => (
                <MenuItem key={m} value={m}>
                  {m.replace("_", " ")}
                </MenuItem>
              ))}
            </TextField>
          </Grid>

          <Grid size={12}>
            <Typography sx={FIELD_LABEL_SX}>Remarks (optional)</Typography>

            <TextField
              fullWidth
              size="small"
              placeholder="e.g. cheque no., reference"
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              sx={FIELD_SX}
            />
          </Grid>
        </Grid>

        {/* OVERPAY WARNING */}
        {isOverPaying && (
          <Stack
            direction="row"
            alignItems="center"
            spacing={0.75}
            sx={{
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
              Amount due se zyada hai — due {fmtMoney(dueForSelection)}.
            </Typography>
          </Stack>
        )}
      </DialogContent>

      <DialogActions
        sx={{
          px: 2,
          py: 1.25,
          borderTop: "1px solid",
          borderColor: THEME.divider,
          bgcolor: "#fcfcfd",
        }}
      >
        <Button variant="outlined" color="inherit" onClick={onClose} sx={GHOST_BTN_SX}>
          Cancel
        </Button>

        <Button
          variant="contained"
          color="inherit"
          disableElevation
          disabled={mutation.isPending || !amount || amount <= 0}
          onClick={handleSubmit}
          sx={PRIMARY_BTN_SX}
        >
          {mutation.isPending ? "Collecting..." : `Collect ${amount > 0 ? fmtMoney(amount) : "Payment"}`}
        </Button>
      </DialogActions>
    </Dialog>
  );
}