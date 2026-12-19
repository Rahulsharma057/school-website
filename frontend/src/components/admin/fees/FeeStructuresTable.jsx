"use client";

import { useState } from "react";

import { Box, Stack, Tooltip, Typography } from "@mui/material";
import { DataGrid } from "@mui/x-data-grid";

import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import PersonAddIcon from "@mui/icons-material/PersonAdd";

import { useFeeStructures, useDeleteFeeStructure } from "@/hooks/fees/useFeeStructures";

import ConfirmationDialog from "@/components/common/ConfirmationDialog";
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
  danger: "#a32d2d",
  dangerSoft: "#fcebeb",
  info: "#185fa5",
  infoSoft: "#e6f1fb",
};

const ROW_H = 40;
const HEADER_H = 38;

function Tag({ label, bg, color, outlined }) {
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
        bgcolor: outlined ? "transparent" : bg,
        color,
        border: outlined ? "1px solid" : "none",
        borderColor: outlined ? THEME.divider : "transparent",
      }}
    >
      {label}
    </Box>
  );
}

function ActionBtn({ title, onClick, color, hoverBg, children }) {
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

export default function FeeStructuresTable({ onEdit, onAssign }) {
  const { data, isLoading, isError } = useFeeStructures();
  const deleteMutation = useDeleteFeeStructure();
  const [deleteId, setDeleteId] = useState(null);

  if (isLoading) {
    return (
      <Box sx={{ p: 2 }}>
        <LoadingSkeleton />
      </Box>
    );
  }

  if (isError) {
    return (
      <Box sx={{ py: 3 }}>
        <EmptyState title="Unable to load fee structures" />
      </Box>
    );
  }

  const rows = (data || []).map((s) => ({ ...s, id: s._id }));

  const columns = [
    {
      field: "sno",
      headerName: "S.No.",
      width: 64,
      sortable: false,
      filterable: false,
      align: "center",
      headerAlign: "center",
      // sorted/paginated order ke hisaab se S.No. (page 2 par 11, 12, ...)
      renderCell: ({ id, api }) => {
        const ids = api?.getSortedRowIds?.() || [];
        const index = ids.indexOf(id);
        return (
          <Typography sx={{ fontSize: "12.5px", color: THEME.muted }}>
            {index >= 0 ? index + 1 : ""}
          </Typography>
        );
      },
    },
    {
      field: "academicSession",
      headerName: "Session",
      flex: 1,
      minWidth: 130,
      renderCell: ({ value, row }) => (
        <Typography noWrap sx={{ fontSize: "12.5px", color: "#111" }}>
          {value?.displayName || value?.code || value?.name || row.academicYear || "--"}
        </Typography>
      ),
    },
    {
      field: "class",
      headerName: "Class",
      flex: 1,
      minWidth: 130,
      renderCell: ({ value }) => (
        <Typography noWrap sx={{ fontSize: "12.5px", fontWeight: 600, color: "#111" }}>
          {value?.className || "--"}
        </Typography>
      ),
    },
    {
      field: "section",
      headerName: "Section",
      width: 120,
      renderCell: ({ value }) =>
        value?.name ? (
          <Tag label={value.name} bg={THEME.infoSoft} color={THEME.info} />
        ) : (
          <Tag label="All Sections" color={THEME.muted} outlined />
        ),
    },
    {
      field: "components",
      headerName: "Heads",
      width: 90,
      align: "center",
      headerAlign: "center",
      renderCell: ({ value }) => (
        <Tag label={value?.length || 0} bg="#f1f2f4" color="#4b5563" />
      ),
    },
    {
      field: "total",
      headerName: "Total Amount",
      width: 140,
      align: "right",
      headerAlign: "right",
      sortable: false,
      valueGetter: (value, row) =>
        (row?.components || []).reduce((sum, c) => sum + (c.amount || 0), 0),
      renderCell: ({ row }) => {
        const total = (row.components || []).reduce((sum, c) => sum + (c.amount || 0), 0);
        return (
          <Typography
            sx={{ fontSize: "12.5px", fontWeight: 600, color: THEME.success, width: "100%" }}
          >
            ₹{total.toLocaleString("en-IN")}
          </Typography>
        );
      },
    },
    {
      field: "status",
      headerName: "Status",
      width: 100,
      align: "center",
      headerAlign: "center",
      renderCell: ({ value }) => (
        <Tag
          label={value ? "Active" : "Inactive"}
          bg={value ? THEME.successSoft : "#f1f2f4"}
          color={value ? THEME.success : "#4b5563"}
        />
      ),
    },
    {
      field: "actions",
      headerName: "Action",
      width: 124,
      sortable: false,
      filterable: false,
      align: "center",
      headerAlign: "center",
      renderCell: ({ row }) => (
        <Stack direction="row" spacing={0.5} justifyContent="center" sx={{ width: "100%" }}>
          <ActionBtn
            title="Assign to class/student"
            onClick={() => onAssign(row)}
            color={THEME.info}
            hoverBg={THEME.infoSoft}
          >
            <PersonAddIcon />
          </ActionBtn>

          <ActionBtn
            title="Edit"
            onClick={() => onEdit(row)}
            color={THEME.primary}
            hoverBg={THEME.primarySoft}
          >
            <EditIcon />
          </ActionBtn>

          <ActionBtn
            title="Delete"
            onClick={() => setDeleteId(row.id)}
            color={THEME.danger}
            hoverBg={THEME.dangerSoft}
          >
            <DeleteIcon />
          </ActionBtn>
        </Stack>
      ),
    },
  ];

  return (
    <>
      {rows.length === 0 ? (
        <Box sx={{ py: 3 }}>
          <EmptyState
            title="No fee structures yet"
            description="New Structure se ek class aur academic year ke liye template banayein."
          />
        </Box>
      ) : (
        // koi apna border nahi — parent page ka box hi outer border deta hai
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

              // CELLS — vertical centering (yahi alignment ka asli fix hai)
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
              "& .MuiDataGrid-cell--textRight": { justifyContent: "flex-end", textAlign: "right" },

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

      <ConfirmationDialog
        open={Boolean(deleteId)}
        title="Delete Fee Structure"
        message="This only works if no student has been assigned this structure yet."
        loading={deleteMutation.isPending}
        confirmText="Delete"
        onClose={() => setDeleteId(null)}
        onConfirm={() => deleteMutation.mutate(deleteId, { onSuccess: () => setDeleteId(null) })}
      />
    </>
  );
}