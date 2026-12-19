"use client";

import { useMemo, useState } from "react";

import { Box, Paper, Stack, TextField, Tooltip, Typography } from "@mui/material";
import { DataGrid } from "@mui/x-data-grid";

import DownloadIcon from "@mui/icons-material/Download";
import ReceiptLongOutlinedIcon from "@mui/icons-material/ReceiptLongOutlined";
import CurrencyRupeeIcon from "@mui/icons-material/CurrencyRupee";
import TrendingUpOutlinedIcon from "@mui/icons-material/TrendingUpOutlined";
import EventOutlinedIcon from "@mui/icons-material/EventOutlined";
import RestartAltIcon from "@mui/icons-material/RestartAlt";

import { useAllPayments } from "@/hooks/fees/useAllPayments";
import { downloadReceiptPdf } from "@/utils/receiptPdf";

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
  info: "#185fa5",
  infoSoft: "#e6f1fb",
};

const CONTROL_H = 32;
const ROW_H = 40;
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
    "& input": { fontSize: "12.5px", padding: "6px 10px" },
    "& .MuiOutlinedInput-notchedOutline": { borderColor: THEME.divider },
    "&:hover .MuiOutlinedInput-notchedOutline": { borderColor: THEME.primary },
    "&.Mui-focused .MuiOutlinedInput-notchedOutline": {
      borderColor: THEME.primary,
      borderWidth: "1px",
    },
  },
};

const MODE_STYLE = {
  CASH: { bg: THEME.successSoft, color: THEME.success },
  UPI: { bg: THEME.primarySoft, color: THEME.primary },
  CARD: { bg: THEME.infoSoft, color: THEME.info },
  CHEQUE: { bg: THEME.warningSoft, color: THEME.warning },
  BANK_TRANSFER: { bg: THEME.infoSoft, color: THEME.info },
  ONLINE: { bg: THEME.infoSoft, color: THEME.info },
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

const fmtDate = (value) => {
  if (!value) return "--";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "--";
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
};

const fmtTime = (value) => {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
};

export default function PaymentsTable() {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const { data, isLoading, isError } = useAllPayments({
    from: from || undefined,
    to: to || undefined,
  });

  const rows = useMemo(
    () => (data?.payments || []).map((p) => ({ ...p, id: p._id })),
    [data]
  );

  const count = data?.count ?? rows.length;
  const collected = data?.totalCollected ?? 0;
  const avg = count > 0 ? Math.round(collected / count) : 0;

  const rangeLabel =
    from && to
      ? `${fmtDate(from)} — ${fmtDate(to)}`
      : from
        ? `${fmtDate(from)} se`
        : to
          ? `${fmtDate(to)} tak`
          : "All time";

  const handleDownload = (row) => {
    downloadReceiptPdf(row, {
      studentName: row.student?.user?.name,
      rollNumber: row.student?.rollNumber,
    });
  };

  const columns = [
    {
      field: "receiptNumber",
      headerName: "Receipt #",
      width: 140,
      renderCell: ({ value }) => (
        <Typography noWrap sx={{ fontSize: "12.5px", fontWeight: 600, color: "#111" }}>
          {value || "--"}
        </Typography>
      ),
    },
    {
      field: "student",
      headerName: "Student",
      flex: 1,
      minWidth: 170,
      sortable: false,
      renderCell: ({ value }) => (
        <Box sx={{ minWidth: 0 }}>
          <Typography noWrap sx={{ fontSize: "12.5px", fontWeight: 600, color: "#111" }}>
            {value?.user?.name || "--"}
          </Typography>

          {value?.rollNumber != null && (
            <Typography noWrap sx={{ fontSize: "11px", color: THEME.muted }}>
              Roll #{value.rollNumber}
            </Typography>
          )}
        </Box>
      ),
    },
    {
      field: "componentName",
      headerName: "Component",
      flex: 1,
      minWidth: 140,
      renderCell: ({ value }) => (
        <Typography noWrap sx={{ fontSize: "12.5px", color: "#111" }}>
          {value || "--"}
        </Typography>
      ),
    },
    {
      field: "amountPaid",
      headerName: "Amount",
      width: 120,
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
      field: "paymentMode",
      headerName: "Mode",
      width: 120,
      align: "center",
      headerAlign: "center",
      renderCell: ({ value }) => {
        if (!value) return <Typography sx={{ fontSize: "12.5px", color: THEME.muted }}>--</Typography>;
        const style = MODE_STYLE[value] || { bg: "#f1f2f4", color: "#4b5563" };
        return <Tag label={String(value).replace(/_/g, " ")} bg={style.bg} color={style.color} />;
      },
    },
    {
      field: "collectedBy",
      headerName: "Collected By",
      flex: 1,
      minWidth: 140,
      sortable: false,
      renderCell: ({ value }) => (
        <Typography noWrap sx={{ fontSize: "12.5px", color: "#111" }}>
          {value?.name || "--"}
        </Typography>
      ),
    },
    {
      field: "paymentDate",
      headerName: "Date",
      width: 140,
      renderCell: ({ value }) => (
        <Box sx={{ minWidth: 0 }}>
          <Typography noWrap sx={{ fontSize: "12.5px", color: "#111" }}>
            {fmtDate(value)}
          </Typography>

          {fmtTime(value) && (
            <Typography noWrap sx={{ fontSize: "11px", color: THEME.muted }}>
              {fmtTime(value)}
            </Typography>
          )}
        </Box>
      ),
    },
    {
      field: "actions",
      headerName: "Receipt",
      width: 90,
      sortable: false,
      filterable: false,
      align: "center",
      headerAlign: "center",
      renderCell: ({ row }) => (
        <Tooltip title="Download receipt">
          <Box
            component="button"
            onClick={() => handleDownload(row)}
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
              color: THEME.primary,
              "&:hover": { bgcolor: THEME.primarySoft, borderColor: THEME.primary },
            }}
          >
            <DownloadIcon sx={{ fontSize: "15px" }} />
          </Box>
        </Tooltip>
      ),
    },
  ];

  return (
    <Box sx={{ width: "100%" }}>
      {/* SUMMARY CARDS */}
      <Stack
        direction={{ xs: "column", sm: "row" }}
        spacing={1}
        sx={{ mb: 1.5, flexWrap: { sm: "wrap" }, rowGap: { sm: 1 } }}
      >
        <SummaryCard
          icon={<ReceiptLongOutlinedIcon />}
          label="Payments"
          value={isLoading ? "--" : count}
          color={THEME.primary}
          bg={THEME.primarySoft}
        />

        <SummaryCard
          icon={<CurrencyRupeeIcon />}
          label="Total Collected"
          value={isLoading ? "--" : fmtMoney(collected)}
          color={THEME.success}
          bg={THEME.successSoft}
        />

        <SummaryCard
          icon={<TrendingUpOutlinedIcon />}
          label="Avg / Payment"
          value={isLoading ? "--" : fmtMoney(avg)}
          color={THEME.info}
          bg={THEME.infoSoft}
        />

        <SummaryCard
          icon={<EventOutlinedIcon />}
          label="Range"
          value={rangeLabel}
          color={THEME.warning}
          bg={THEME.warningSoft}
        />
      </Stack>

      {/* MAIN BOX */}
      <Paper elevation={0} sx={{ ...CARD_SX, mb: 2 }}>
        {/* HEADER — title + date filters ek line me */}
        <Stack
          direction={{ xs: "column", md: "row" }}
          justifyContent="space-between"
          alignItems={{ xs: "stretch", md: "center" }}
          spacing={1}
          sx={STRIP_SX}
        >
          <Box sx={{ minWidth: 0 }}>
            <Typography sx={{ fontSize: "15px", fontWeight: 600, color: "#111", lineHeight: 1.3 }}>
              All Payments
            </Typography>

            <Typography sx={{ fontSize: "11.5px", color: THEME.muted, mt: 0.25 }}>
              Audit trail — har payment, kisne li, kab li.
            </Typography>
          </Box>

          <Stack
            direction="row"
            spacing={0.75}
            alignItems="center"
            flexWrap="wrap"
            rowGap={0.75}
            sx={{ flexShrink: 0 }}
          >
            <TextField
              size="small"
              type="date"
              label="From"
              InputLabelProps={{ shrink: true, sx: { fontSize: "12px" } }}
              value={from}
              onChange={(e) => setFrom(e.target.value)}
              sx={{ ...FIELD_SX, width: 150 }}
            />

            <TextField
              size="small"
              type="date"
              label="To"
              InputLabelProps={{ shrink: true, sx: { fontSize: "12px" } }}
              value={to}
              onChange={(e) => setTo(e.target.value)}
              sx={{ ...FIELD_SX, width: 150 }}
            />

            <Tooltip title={from || to ? "Clear date filter" : "Koi filter laga nahi hai"}>
              <Box component="span">
                <Box
                  component="button"
                  disabled={!from && !to}
                  onClick={() => {
                    setFrom("");
                    setTo("");
                  }}
                  sx={{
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
                    "&:hover": {
                      color: THEME.primary,
                      borderColor: THEME.primary,
                      bgcolor: THEME.primarySoft,
                    },
                    "&:disabled": {
                      cursor: "default",
                      color: "#c4c6ca",
                      bgcolor: "#f7f7f9",
                      "&:hover": { color: "#c4c6ca", borderColor: THEME.divider, bgcolor: "#f7f7f9" },
                    },
                  }}
                >
                  <RestartAltIcon sx={{ fontSize: "17px" }} />
                </Box>
              </Box>
            </Tooltip>
          </Stack>
        </Stack>

        {/* TABLE */}
        {isLoading ? (
          <Box sx={{ p: 2 }}>
            <LoadingSkeleton />
          </Box>
        ) : isError ? (
          <Box sx={{ py: 3 }}>
            <EmptyState title="Unable to load payments" />
          </Box>
        ) : rows.length === 0 ? (
          <Box sx={{ py: 3 }}>
            <EmptyState
              title="No payments in this range"
              description={
                from || to
                  ? "Date range badalkar dekhein ya filter clear karein."
                  : "Abhi tak koi payment collect nahi hui."
              }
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
              getRowHeight={() => ROW_H}
              columnHeaderHeight={HEADER_H}
              pageSizeOptions={[10, 25, 50, 100]}
              initialState={{ pagination: { paginationModel: { pageSize: 10, page: 0 } } }}
              getRowClassName={(params) =>
                params.indexRelativeToCurrentPage % 2 === 1 ? "zebra-row" : ""
              }
              sx={{
                border: "none",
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