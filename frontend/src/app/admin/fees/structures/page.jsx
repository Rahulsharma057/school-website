"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import {
  Box,
  Button,
  Dialog,
  DialogContent,
  DialogTitle,
  Paper,
  Stack,
  Tooltip,
  Typography,
  useMediaQuery,
  useTheme,
} from "@mui/material";

import AddOutlinedIcon from "@mui/icons-material/AddOutlined";
import CloseIcon from "@mui/icons-material/Close";
import LayersOutlinedIcon from "@mui/icons-material/LayersOutlined";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutline";
import PauseCircleOutlineIcon from "@mui/icons-material/PauseCircleOutline";
import CurrencyRupeeIcon from "@mui/icons-material/CurrencyRupee";

import FeeStructureForm from "@/components/admin/fees/FeeStructureForm";
import FeeStructuresTable from "@/components/admin/fees/FeeStructuresTable";
import { useFeeStructures } from "@/hooks/fees/useFeeStructures";

/* =========================================================
   THEME — baaki ERP pages wali same theme
========================================================= */

const THEME = {
  primary: "#6B12B7",
  primarySoft: "rgba(107, 18, 183, 0.08)",
  divider: "#e5e7eb",
  muted: "#6b7280",
  success: "#1d9e75",
  successSoft: "#e1f5ee",
  warning: "#854f0b",
  warningSoft: "#faeeda",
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

/* =========================================================
   PIECES
========================================================= */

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

        <Typography noWrap sx={{ fontSize: "16px", fontWeight: 700, color: "#111", lineHeight: 1.2 }}>
          {value}
        </Typography>
      </Box>
    </Paper>
  );
}

export default function FeeStructuresPage() {
  const router = useRouter();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));

  // wahi query — table ke saath cache share karta hai, extra request nahi
  const { data: structures = [], isLoading } = useFeeStructures();

  const [editData, setEditData] = useState(null);
  const [showForm, setShowForm] = useState(false);

  const openForCreate = () => {
    setEditData(null);
    setShowForm(true);
  };

  const openForEdit = (row) => {
    setEditData(row);
    setShowForm(true);
  };

  const closeForm = () => {
    setShowForm(false);
    setEditData(null);
  };

  const stats = useMemo(() => {
    const list = structures || [];
    const active = list.filter((s) => s.status).length;

    const total = list.reduce(
      (sum, s) => sum + (s.components || []).reduce((a, c) => a + (c.amount || 0), 0),
      0
    );

    return { total: list.length, active, inactive: list.length - active, amount: total };
  }, [structures]);

  const dash = isLoading ? "--" : null;

  return (
    <Box sx={{ width: "100%", px: { xs: 1.5, sm: 2, md: 2.5 }, py: 0 }}>
      {/* SUMMARY CARDS */}
      <Stack
        direction={{ xs: "column", sm: "row" }}
        spacing={1}
        sx={{ mb: 1.5, flexWrap: { sm: "wrap" }, rowGap: { sm: 1 } }}
      >
        <SummaryCard
          icon={<LayersOutlinedIcon />}
          label="Structures"
          value={dash ?? stats.total}
          color={THEME.primary}
          bg={THEME.primarySoft}
        />

        <SummaryCard
          icon={<CheckCircleOutlineIcon />}
          label="Active"
          value={dash ?? stats.active}
          color={THEME.success}
          bg={THEME.successSoft}
        />

        <SummaryCard
          icon={<PauseCircleOutlineIcon />}
          label="Inactive"
          value={dash ?? stats.inactive}
          color={THEME.warning}
          bg={THEME.warningSoft}
        />

        <SummaryCard
          icon={<CurrencyRupeeIcon />}
          label="Total Fee Value"
          value={dash ?? `₹${stats.amount.toLocaleString("en-IN")}`}
          color={THEME.info}
          bg={THEME.infoSoft}
        />
      </Stack>

      {/* MAIN BOX */}
      <Paper elevation={0} sx={{ ...CARD_SX, mb: 2 }}>
        <Stack
          direction={{ xs: "column", sm: "row" }}
          justifyContent="space-between"
          alignItems={{ xs: "stretch", sm: "center" }}
          spacing={1}
          sx={STRIP_SX}
        >
          <Box sx={{ minWidth: 0 }}>
            <Typography sx={{ fontSize: "15px", fontWeight: 600, color: "#111", lineHeight: 1.3 }}>
              Fee Structures
            </Typography>

            <Typography sx={{ fontSize: "11.5px", color: THEME.muted, mt: 0.25 }}>
              Class + academic year ke templates — students ko assign karne par fee records bante hain.
            </Typography>
          </Box>

          <Tooltip title="Naya fee structure banayein">
            <Button
              variant="contained"
              color="inherit"
              onClick={openForCreate}
              sx={{ ...PRIMARY_BTN_SX, flexShrink: 0 }}
            >
              <AddOutlinedIcon sx={{ fontSize: "16px", mr: 0.5 }} />
              New Structure
            </Button>
          </Tooltip>
        </Stack>

        {/* TABLE */}
        <FeeStructuresTable
          onEdit={openForEdit}
          onAssign={(row) => router.push(`/admin/fees/assign?structureId=${row._id}`)}
        />
      </Paper>

      {/* =====================================================
          CREATE / EDIT DIALOG
      ===================================================== */}
      <Dialog
        open={showForm}
        onClose={closeForm}
        fullWidth
        maxWidth="md"
        fullScreen={isMobile}
        scroll="paper"
        PaperProps={{ sx: { borderRadius: isMobile ? 0 : "8px" } }}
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
                {editData ? "Edit Fee Structure" : "New Fee Structure"}
              </Typography>

              <Typography sx={{ fontSize: "11.5px", color: THEME.muted, mt: 0.15 }}>
                {editData
                  ? "Is template ki class, session aur fee heads update karein."
                  : "Ek class aur academic year ke liye template banayein."}
              </Typography>
            </Box>

            <Box
              component="button"
              onClick={closeForm}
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

        <DialogContent
          sx={{
            p: { xs: 1.5, sm: 2 },
            pt: { xs: 2, sm: 2.5 },
            // form ka apna Paper/Card dialog ke andar double border/shadow na de
            "& > .MuiPaper-root, & > .MuiCard-root, & > form > .MuiPaper-root, & > form > .MuiCard-root":
              {
                boxShadow: "none !important",
                border: "none !important",
                backgroundColor: "transparent !important",
              },
            "& .MuiOutlinedInput-root": {
              fontSize: "12.5px",
              borderRadius: "6px",
              "& .MuiOutlinedInput-notchedOutline": { borderColor: THEME.divider },
              "&:hover .MuiOutlinedInput-notchedOutline": { borderColor: THEME.primary },
              "&.Mui-focused .MuiOutlinedInput-notchedOutline": {
                borderColor: THEME.primary,
                borderWidth: "1px",
              },
            },
            "& .MuiInputLabel-root": {
              fontSize: "12.5px",
              "&.Mui-focused": { color: THEME.primary },
            },
            "& .MuiButton-root": { textTransform: "none", fontSize: "12px", borderRadius: "6px" },
          }}
        >
          <FeeStructureForm editData={editData} clearEdit={closeForm} />
        </DialogContent>
      </Dialog>
    </Box>
  );
}