"use client";

import { useEffect, useState } from "react";

import { Button, Dialog, DialogActions, DialogContent, DialogTitle, Grid, MenuItem, Stack, TextField, Typography } from "@mui/material";
import { toast } from "react-toastify";
import { useQueryClient } from "@tanstack/react-query";

import { collectPayment } from "@/services/feePaymentService";

const PAYMENT_MODES = ["CASH", "CARD", "UPI", "BANK_TRANSFER", "CHEQUE", "OTHER"];

// Given the selected installments (ascending by installmentNo) and a
// total amount, fills the EARLIEST selected one first, then spills the
// remainder into the next selected one, and so on — same rule the
// backend already applies when no specific installmentNo is given, just
// scoped here to only the installments the admin actually checked
// (e.g. skip the 3rd one if it wasn't selected, instead of silently
// falling through to it).
function allocateAcrossSelected(selectedInstallments, amountToPay) {
  let remaining = Math.round(amountToPay * 100) / 100;
  const allocations = [];

  for (const inst of selectedInstallments) {
    if (remaining <= 0) break;
    const due = Math.round((inst.amount - inst.paidAmount) * 100) / 100;
    if (due <= 0) continue;
    const applied = Math.min(due, remaining);
    allocations.push({ installmentNo: inst.installmentNo, amount: applied });
    remaining = Math.round((remaining - applied) * 100) / 100;
  }

  return { allocations, leftover: remaining };
}

export default function CollectSelectedInstallmentsDialog({ open, onClose, studentFeeId, component, selectedInstallmentNos }) {
  const [amountPaid, setAmountPaid] = useState("");
  const [paymentMode, setPaymentMode] = useState("CASH");
  const [remarks, setRemarks] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const queryClient = useQueryClient();

  const selectedInstallments = component
    ? (component.installments || [])
        .filter((i) => selectedInstallmentNos?.includes(i.installmentNo))
        .sort((a, b) => a.installmentNo - b.installmentNo)
    : [];

  const totalDueForSelection = selectedInstallments.reduce(
    (sum, i) => sum + Math.round((i.amount - i.paidAmount) * 100) / 100,
    0,
  );

  useEffect(() => {
    if (open) {
      // Default to paying the full selected amount — admin can lower it
      // for a partial payment, same as the single-installment dialog.
      setAmountPaid(totalDueForSelection ? String(totalDueForSelection) : "");
      setPaymentMode("CASH");
      setRemarks("");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, component, selectedInstallmentNos]);

  if (!component || !selectedInstallments.length) return null;

  const handleSubmit = async () => {
    const amount = Number(amountPaid);
    if (!amount || amount <= 0) {
      toast.error("Enter a valid amount");
      return;
    }

    const { allocations, leftover } = allocateAcrossSelected(selectedInstallments, amount);

    if (leftover > 0.01) {
      toast.error(
        `Amount exceeds the ₹${totalDueForSelection.toLocaleString("en-IN")} due for the ${selectedInstallments.length} selected installment(s)`,
      );
      return;
    }

    if (!allocations.length) {
      toast.error("Nothing to collect for the selected installments");
      return;
    }

    setSubmitting(true);
    try {
      // Sequential, not parallel — each call recomputes the SAME
      // StudentFee document's totals, so they must apply in order.
      for (const a of allocations) {
        await collectPayment(studentFeeId, {
          componentId: component.componentId,
          installmentNo: a.installmentNo,
          amountPaid: a.amount,
          paymentMode,
          remarks,
        });
      }

      const remainderAfter = Math.round((totalDueForSelection - amount) * 100) / 100;
      if (remainderAfter > 0.01) {
        toast.success(
          `₹${amount.toLocaleString("en-IN")} collected across ${allocations.length} installment(s) — ₹${remainderAfter.toLocaleString("en-IN")} still due, carried to the next installment`,
        );
      } else {
        toast.success(`₹${amount.toLocaleString("en-IN")} collected across ${allocations.length} installment(s)`);
      }

      queryClient.invalidateQueries({ queryKey: ["student-fee", studentFeeId] });
      queryClient.invalidateQueries({ queryKey: ["payment-history", studentFeeId] });
      queryClient.invalidateQueries({ queryKey: ["class-fee-summary"] });
      queryClient.invalidateQueries({ queryKey: ["due-list"] });
      queryClient.invalidateQueries({ queryKey: ["fee-dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["all-payments"] });

      onClose();
    } catch (err) {
      toast.error(err?.response?.data?.message || "Payment failed");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth>
      <DialogTitle sx={{ fontWeight: 700 }}>
        Collect Payment — {component.name} ({selectedInstallments.length} installment{selectedInstallments.length === 1 ? "" : "s"} selected)
      </DialogTitle>
      <DialogContent>
        <Typography sx={{ fontSize: 13, color: "#71717a", mb: 2 }}>
          Selected: {selectedInstallments.map((i) => `#${i.installmentNo}`).join(", ")} — total due{" "}
          <b>₹{totalDueForSelection.toLocaleString("en-IN")}</b>
        </Typography>

        <Grid container spacing={2}>
          <Grid size={6}>
            <TextField
              fullWidth
              size="small"
              type="number"
              label="Amount (₹)"
              value={amountPaid}
              onChange={(e) => setAmountPaid(e.target.value)}
              helperText="Less than the full due? The earliest selected installment is paid first; the rest carries to the next."
            />
          </Grid>
          <Grid size={6}>
            <TextField select fullWidth size="small" label="Payment Mode" value={paymentMode} onChange={(e) => setPaymentMode(e.target.value)}>
              {PAYMENT_MODES.map((m) => (
                <MenuItem key={m} value={m}>{m.replace("_", " ")}</MenuItem>
              ))}
            </TextField>
          </Grid>
          <Grid size={12}>
            <TextField fullWidth size="small" label="Remarks (optional)" value={remarks} onChange={(e) => setRemarks(e.target.value)} />
          </Grid>
        </Grid>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        <Button onClick={onClose} sx={{ textTransform: "none", color: "#71717a" }}>Cancel</Button>
        <Button
          variant="contained"
          disableElevation
          disabled={submitting}
          onClick={handleSubmit}
          sx={{ bgcolor: "#15803d", textTransform: "none", fontWeight: 600, "&:hover": { bgcolor: "#166534" } }}
        >
          {submitting ? "Collecting..." : "Collect Payment"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
