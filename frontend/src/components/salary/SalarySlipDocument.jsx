"use client";

import { Box, Divider, Grid, Table, TableBody, TableCell, TableRow, Typography } from "@mui/material";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

const money = (v) => `₹${Number(v || 0).toLocaleString("en-IN")}`;

// Pure presentational — takes the ACTUAL saved MonthlySalary record as
// the only source of truth (never recomputes or invents a figure).
// Shared by the teacher self-service slip page and the admin/HR slip
// page so both can never drift into showing different numbers for the
// same record.
export default function SalarySlipDocument({ record, teacherName, teacherProfile, school }) {
  if (!record) return null;

  return (
    <Box className="salary-slip-page">
      {/* HEADER */}
      <Box sx={{ textAlign: "center", mb: 2 }}>
        {school?.logo && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={school.logo} alt="" style={{ height: 50, marginBottom: 6 }} />
        )}
        <Typography sx={{ fontSize: 20, fontWeight: 800 }}>{school?.name || "School"}</Typography>
        {school?.address?.city && (
          <Typography sx={{ fontSize: 11, color: "#52525b" }}>
            {[school.address.street, school.address.city, school.address.state].filter(Boolean).join(", ")}
          </Typography>
        )}
        <Typography sx={{ fontSize: 14, fontWeight: 700, mt: 1.5, textTransform: "uppercase", letterSpacing: 0.5 }}>
          Salary Slip — {MONTHS[record.month - 1]} {record.year}
        </Typography>
      </Box>

      <Divider sx={{ mb: 2 }} />

      {/* EMPLOYEE DETAILS */}
      <Grid container spacing={1} sx={{ mb: 2, fontSize: 13 }}>
        <Grid item xs={6}><b>Employee Name:</b> {teacherName || "—"}</Grid>
        <Grid item xs={6}><b>Employee ID:</b> {teacherProfile?.employeeId || "—"}</Grid>
        <Grid item xs={6}><b>Salary Month:</b> {MONTHS[record.month - 1]} {record.year}</Grid>
        <Grid item xs={6}><b>Status:</b> {record.status}</Grid>
      </Grid>

      {/* ATTENDANCE SUMMARY */}
      <Typography sx={{ fontSize: 12, fontWeight: 700, mb: 0.5 }}>Attendance Summary</Typography>
      <Table size="small" sx={{ mb: 2, border: "1px solid #e4e4e7" }}>
        <TableBody>
          <TableRow>
            <TableCell sx={{ fontWeight: 600 }}>Working Days</TableCell>
            <TableCell>{record.workingDays}</TableCell>
            <TableCell sx={{ fontWeight: 600 }}>Present Days</TableCell>
            <TableCell>{record.presentDays}</TableCell>
          </TableRow>
          <TableRow>
            <TableCell sx={{ fontWeight: 600 }}>Half Days</TableCell>
            <TableCell>{record.halfDays}</TableCell>
            <TableCell sx={{ fontWeight: 600 }}>Absent Days</TableCell>
            <TableCell>{record.absentDays}</TableCell>
          </TableRow>
          <TableRow>
            <TableCell sx={{ fontWeight: 600 }}>Paid Leave</TableCell>
            <TableCell>{record.paidLeaveDays}</TableCell>
            <TableCell sx={{ fontWeight: 600 }}>Unpaid Leave</TableCell>
            <TableCell>{record.unpaidLeaveDays}</TableCell>
          </TableRow>
          <TableRow>
            <TableCell sx={{ fontWeight: 600 }}>Holiday Days</TableCell>
            <TableCell>{record.holidayDays ?? 0}</TableCell>
            <TableCell sx={{ fontWeight: 600 }}>Weekly Off Days</TableCell>
            <TableCell>{record.weekendDays ?? 0}</TableCell>
          </TableRow>
        </TableBody>
      </Table>

      {/* EARNINGS / DEDUCTIONS */}
      <Typography sx={{ fontSize: 12, fontWeight: 700, mb: 0.5 }}>Earnings &amp; Deductions</Typography>
      <Table size="small" sx={{ mb: 2, border: "1px solid #e4e4e7" }}>
        <TableBody>
          <TableRow>
            <TableCell sx={{ fontWeight: 600 }}>Basic Salary</TableCell>
            <TableCell>{money(record.basicSalary)}</TableCell>
          </TableRow>
          <TableRow>
            <TableCell sx={{ fontWeight: 600 }}>Calculated Salary (attendance-adjusted)</TableCell>
            <TableCell>{money(record.calculatedSalary)}</TableCell>
          </TableRow>
          <TableRow>
            <TableCell sx={{ fontWeight: 600 }}>Bonus (+)</TableCell>
            <TableCell>{money(record.totalBonus)}</TableCell>
          </TableRow>
          <TableRow>
            <TableCell sx={{ fontWeight: 600 }}>Deductions (−)</TableCell>
            <TableCell>{money(record.totalDeductions)}</TableCell>
          </TableRow>
          <TableRow sx={{ "& td": { fontWeight: 800, borderTop: "2px solid #18181b" } }}>
            <TableCell>Net Salary</TableCell>
            <TableCell>{money(record.netSalary)}</TableCell>
          </TableRow>
          <TableRow>
            <TableCell sx={{ fontWeight: 600 }}>Paid So Far</TableCell>
            <TableCell>{money(record.paidAmount)}</TableCell>
          </TableRow>
          <TableRow>
            <TableCell sx={{ fontWeight: 600 }}>Due</TableCell>
            <TableCell>{money(record.dueAmount)}</TableCell>
          </TableRow>
        </TableBody>
      </Table>

      {/* PAYMENT HISTORY — only if the record actually has payments logged */}
      {Array.isArray(record.payments) && record.payments.length > 0 && (
        <>
          <Typography sx={{ fontSize: 12, fontWeight: 700, mb: 0.5 }}>Payment History</Typography>
          <Table size="small" sx={{ mb: 2, border: "1px solid #e4e4e7" }}>
            <TableBody>
              {record.payments.map((p, i) => (
                <TableRow key={i}>
                  <TableCell>{p.date ? new Date(p.date).toLocaleDateString("en-IN") : "—"}</TableCell>
                  <TableCell>{money(p.amount)}</TableCell>
                  <TableCell>{p.note || ""}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </>
      )}

      <Typography sx={{ fontSize: 10, color: "#71717a", mt: 3, textAlign: "center" }}>
        This is a computer-generated salary slip and does not require a signature.
      </Typography>
    </Box>
  );
}
