"use client";

import { useMemo, useState } from "react";
import {
  Box, Typography, Table, TableHead, TableBody, TableRow, TableCell,
  Chip, Button, MenuItem, Stack, Dialog, DialogTitle, Card, CardContent,
  DialogContent, DialogActions, TextField, ToggleButtonGroup, ToggleButton,
  Pagination, useMediaQuery, useTheme,
} from "@mui/material";
import { Check, Close } from "@mui/icons-material";
import { useAllLeaveRequests, useReviewLeaveRequest } from "@/hooks/useLeaveRequest";

const statusColor = { PENDING: "warning", APPROVED: "success", REJECTED: "error" };

// ======================================================
// UI TOKENS (AllLeads jaisa)
// ======================================================

const BRAND = "#6B12B7";
const LINE = "#e0e0e0";
const MUTED = "#6b7280";

const pageCardSx = {
  mt: 2,
  borderRadius: 2,
  boxShadow: "0 1px 4px rgba(0,0,0,0.10)",
};

const headCellSx = {
  bgcolor: BRAND,
  color: "#fff",
  fontWeight: 600,
  fontSize: 12,
  letterSpacing: 0.4,
  textTransform: "uppercase",
  whiteSpace: "nowrap",
  py: 1,
  px: 1.5,
  borderBottom: "none",
};

const bodyCellSx = {
  fontSize: 13,
  color: "#222",
  py: 0.75,
  px: 1.5,
  borderBottom: `1px solid ${LINE}`,
};

const chipSx = { height: 22, fontSize: 11, fontWeight: 600, borderRadius: 1 };

export default function LeaveRequestsPage() {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));

  const [statusFilter, setStatusFilter] = useState("PENDING");
  const { data: leaves = [] } = useAllLeaveRequests(statusFilter ? { status: statusFilter } : {});
  const { mutate: reviewLeave, isPending } = useReviewLeaveRequest();

  const [reviewDialog, setReviewDialog] = useState(null); // { leave, action }
  const [leaveType, setLeaveType] = useState("PAID");
  const [reviewNote, setReviewNote] = useState("");

  // client-side pagination
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const totalCount = leaves.length;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const currentPage = Math.min(page, totalPages);
  const startIndex = (currentPage - 1) * pageSize;

  const pagedLeaves = useMemo(
    () => leaves.slice(startIndex, startIndex + pageSize),
    [leaves, startIndex, pageSize]
  );

  const openReview = (leave, action) => {
    setReviewDialog({ leave, action });
    setLeaveType("PAID");
    setReviewNote("");
  };

  const handleSubmitReview = () => {
    if (!reviewDialog) return;

    const payload = {
      status: reviewDialog.action, // APPROVED / REJECTED
      reviewNote,
    };
    if (reviewDialog.action === "APPROVED") {
      payload.leaveType = leaveType;
    }

    reviewLeave(
      { id: reviewDialog.leave._id, data: payload },
      { onSuccess: () => setReviewDialog(null) }
    );
  };

  const daysBetween = (from, to) =>
    Math.ceil((new Date(to) - new Date(from)) / (1000 * 60 * 60 * 24)) + 1;

  return (
    <Box sx={{ minHeight: "100vh", bgcolor: "#f7f6fb", px: { xs: 1.25, sm: 2, md: 0.5 } }}>
      <Card sx={pageCardSx}>
        <CardContent>
          {/* TOOLBAR: title left, status filter right */}
          <Box
            sx={{
              display: { md: "flex", xs: "block" },
              justifyContent: "space-between",
              alignItems: "center",
              mb: 2,
            }}
          >
            <Box sx={{ px: 1, mb: { md: 0, xs: 1.5 } }}>
              <Typography sx={{ fontSize: "18px", fontWeight: 600, color: "black" }}>
                Leave Requests
              </Typography>
              <Typography sx={{ fontSize: 12, color: MUTED }}>
                Review and approve/reject teacher leave applications
              </Typography>
            </Box>

            <ToggleButtonGroup
              value={statusFilter}
              exclusive
              size="small"
              onChange={(e, val) => {
                if (val !== null) {
                  setStatusFilter(val);
                  setPage(1);
                }
              }}
              sx={{
                bgcolor: "#fff",
                overflowX: "auto",
                maxWidth: "100%",
                "& .MuiToggleButton-root": {
                  height: "35px",
                  textTransform: "none",
                  fontSize: 13,
                  fontWeight: 500,
                  px: 2,
                  color: MUTED,
                  borderColor: LINE,
                  "&.Mui-selected": { bgcolor: BRAND, color: "#fff" },
                  "&.Mui-selected:hover": { bgcolor: BRAND },
                },
              }}
            >
              <ToggleButton value="PENDING">Pending</ToggleButton>
              <ToggleButton value="APPROVED">Approved</ToggleButton>
              <ToggleButton value="REJECTED">Rejected</ToggleButton>
              <ToggleButton value="">All</ToggleButton>
            </ToggleButtonGroup>
          </Box>

          {/* TABLE */}
          <Box
            sx={{
              width: "100%",
              overflowX: "auto",
              border: `1px solid ${LINE}`,
              borderRadius: 1,
            }}
          >
            <Table size="small" sx={{ minWidth: 860, tableLayout: "fixed" }}>
              <TableHead>
                <TableRow>
                  <TableCell align="center" sx={{ ...headCellSx, width: 60 }}>S.No.</TableCell>
                  <TableCell sx={{ ...headCellSx, width: "18%" }}>Teacher</TableCell>
                  <TableCell sx={{ ...headCellSx, width: 200 }}>Dates</TableCell>
                  <TableCell align="center" sx={{ ...headCellSx, width: 70 }}>Days</TableCell>
                  <TableCell sx={headCellSx}>Reason</TableCell>
                  <TableCell sx={{ ...headCellSx, width: 170 }}>Status</TableCell>
                  <TableCell align="center" sx={{ ...headCellSx, width: 190 }}>Action</TableCell>
                </TableRow>
              </TableHead>

              <TableBody>
                {pagedLeaves.map((l, index) => (
                  <TableRow
                    key={l._id}
                    hover
                    sx={{
                      "&:hover": { bgcolor: "#f9f5fd" },
                      "&:last-child td": { borderBottom: 0 },
                    }}
                  >
                    <TableCell align="center" sx={bodyCellSx}>
                      {startIndex + index + 1}
                    </TableCell>

                    <TableCell sx={bodyCellSx}>
                      <Typography noWrap sx={{ fontSize: 13, fontWeight: 600 }}>
                        {l.teacher?.name || "--"}
                      </Typography>
                    </TableCell>

                    <TableCell sx={bodyCellSx}>
                      {new Date(l.fromDate).toLocaleDateString("en-IN")} - {new Date(l.toDate).toLocaleDateString("en-IN")}
                      {l.isHalfDay && (
                        <Chip label="Half Day" size="small" variant="outlined" sx={{ ...chipSx, ml: 0.5 }} />
                      )}
                    </TableCell>

                    <TableCell align="center" sx={bodyCellSx}>
                      {daysBetween(l.fromDate, l.toDate)}
                    </TableCell>

                    <TableCell sx={bodyCellSx}>
                      <Typography
                        sx={{
                          fontSize: 13,
                          display: "-webkit-box",
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: "vertical",
                          overflow: "hidden",
                        }}
                        title={l.reason}
                      >
                        {l.reason || "--"}
                      </Typography>
                    </TableCell>

                    <TableCell sx={bodyCellSx}>
                      <Chip label={l.status} size="small" color={statusColor[l.status]} sx={chipSx} />
                      {l.leaveType && (
                        <Chip
                          label={l.leaveType}
                          size="small"
                          variant="outlined"
                          sx={{ ...chipSx, ml: 0.5 }}
                        />
                      )}
                    </TableCell>

                    <TableCell align="center" sx={bodyCellSx}>
                      {l.status === "PENDING" ? (
                        <Stack direction="row" spacing={0.75} justifyContent="center">
                          <Button
                            size="small"
                            color="success"
                            variant="outlined"
                            onClick={() => openReview(l, "APPROVED")}
                            sx={{ height: 28, fontSize: 12, textTransform: "none", px: 1 }}
                          >
                            <Check sx={{ fontSize: 15, mr: 0.4 }} />
                            Approve
                          </Button>
                          <Button
                            size="small"
                            color="error"
                            variant="outlined"
                            onClick={() => openReview(l, "REJECTED")}
                            sx={{ height: 28, fontSize: 12, textTransform: "none", px: 1 }}
                          >
                            <Close sx={{ fontSize: 15, mr: 0.4 }} />
                            Reject
                          </Button>
                        </Stack>
                      ) : (
                        "--"
                      )}
                    </TableCell>
                  </TableRow>
                ))}

                {leaves.length === 0 && (
                  <TableRow>
                    <TableCell
                      colSpan={7}
                      align="center"
                      sx={{ py: 4, fontSize: 13, color: MUTED, borderBottom: 0 }}
                    >
                      No leave requests
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </Box>

          {/* PAGINATION */}
          {totalCount > 0 && (
            <Stack
              direction={{ xs: "column", sm: "row" }}
              alignItems="center"
              justifyContent="space-between"
              spacing={1}
              sx={{ p: 1, mt: 2, borderTop: `1px solid ${LINE}` }}
            >
              <Typography sx={{ fontSize: 12.5, color: MUTED }}>
                Showing {startIndex + 1}–{Math.min(startIndex + pageSize, totalCount)} of {totalCount}
              </Typography>

              <Stack direction="row" alignItems="center" spacing={1.5}>
                <Stack direction="row" alignItems="center" spacing={0.75}>
                  <Typography sx={{ fontSize: 12.5, color: MUTED }}>Rows</Typography>
                  <TextField
                    select
                    size="small"
                    value={pageSize}
                    onChange={(e) => {
                      setPageSize(Number(e.target.value));
                      setPage(1);
                    }}
                    sx={{
                      "& .MuiOutlinedInput-root": { fontSize: 13, height: 30, bgcolor: "#fff" },
                      "& .MuiOutlinedInput-root.Mui-focused fieldset": { borderColor: BRAND },
                    }}
                  >
                    {[10, 25, 50, 100].map((n) => (
                      <MenuItem key={n} value={n} sx={{ fontSize: 13 }}>
                        {n}
                      </MenuItem>
                    ))}
                  </TextField>
                </Stack>

                <Pagination
                  count={totalPages}
                  page={currentPage}
                  onChange={(_, value) => setPage(value)}
                  size="small"
                  shape="rounded"
                  siblingCount={isMobile ? 0 : 1}
                  sx={{
                    "& .MuiPaginationItem-root": { fontSize: 12.5 },
                    "& .MuiPaginationItem-root.Mui-selected": {
                      bgcolor: BRAND,
                      color: "#fff",
                      "&:hover": { bgcolor: BRAND },
                    },
                  }}
                />
              </Stack>
            </Stack>
          )}
        </CardContent>
      </Card>

      {/* Review Dialog */}
      <Dialog open={!!reviewDialog} onClose={() => setReviewDialog(null)} PaperProps={{ sx: { borderRadius: 3, minWidth: 380 } }}>
        <DialogTitle sx={{ fontWeight: 700 }}>
          {reviewDialog?.action === "APPROVED" ? "Approve Leave" : "Reject Leave"}
        </DialogTitle>
        <DialogContent sx={{ display: "flex", flexDirection: "column", gap: 2, pt: 1 }}>
          {reviewDialog?.action === "APPROVED" && (
            <TextField
              select
              size="small"
              value={leaveType}
              onChange={(e) => setLeaveType(e.target.value)}
              sx={{ mt: 1 }}
            >
              <MenuItem value="PAID">Paid Leave</MenuItem>
              <MenuItem value="UNPAID">Unpaid Leave</MenuItem>
            </TextField>
          )}
          <TextField
            label="Note (optional)"
            size="small"
            multiline
            rows={2}
            value={reviewNote}
            onChange={(e) => setReviewNote(e.target.value)}
            sx={{ mt: reviewDialog?.action === "APPROVED" ? 0 : 1 }}
          />
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={() => setReviewDialog(null)} sx={{ textTransform: "none" }}>Cancel</Button>
          <Button
            variant="contained"
            onClick={handleSubmitReview}
            disabled={isPending}
            color={reviewDialog?.action === "APPROVED" ? "success" : "error"}
            sx={{ textTransform: "none", fontWeight: 600, borderRadius: 2 }}
          >
            {isPending ? "Saving..." : "Confirm"}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}