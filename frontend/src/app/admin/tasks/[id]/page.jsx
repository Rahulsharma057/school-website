"use client";

import { useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";

import {
  Box,
  Button,
  CircularProgress,
  IconButton,
  Paper,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";

import {
  ArrowBack,
  Send,
  AssignmentOutlined,
  ChatBubbleOutline,
  PersonOutline,
  EventOutlined,
} from "@mui/icons-material";

import AdminGuard from "@/components/admin/AdminGuard";
import { useTaskById, useAddTaskMessage } from "@/hooks/useTask";
import { useAuth } from "@/context/AuthContext";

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
  warning: "#854f0b",
  warningSoft: "#faeeda",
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
};

const STATUS_STYLE = {
  PENDING: { bg: "#f1f2f4", color: "#4b5563", label: "Pending" },
  IN_PROGRESS: { bg: THEME.infoSoft, color: THEME.info, label: "In progress" },
  COMPLETED: { bg: THEME.successSoft, color: THEME.success, label: "Completed" },
  PROBLEM: { bg: THEME.dangerSoft, color: THEME.danger, label: "Problem" },
};

const PRIORITY_STYLE = {
  LOW: { bg: "#f1f2f4", color: "#4b5563" },
  MEDIUM: { bg: THEME.warningSoft, color: THEME.warning },
  HIGH: { bg: THEME.dangerSoft, color: THEME.danger },
};


function MetaItem({ icon, label, value }) {
  return (
    <Stack direction="row" alignItems="center" spacing={0.75} sx={{ minWidth: 0 }}>
      <Box sx={{ color: THEME.muted, display: "flex", "& svg": { fontSize: 15 } }}>{icon}</Box>

      <Typography noWrap sx={{ fontSize: "11.5px", color: THEME.muted }}>
        {label}:{" "}
        <Box component="span" sx={{ color: "#111", fontWeight: 500 }}>
          {value}
        </Box>
      </Typography>
    </Stack>
  );
}

function TaskDetailContent() {
  const { id } = useParams();
  const router = useRouter();
  const { user } = useAuth();

  const { data: task, isLoading } = useTaskById(id);
  const { mutate: sendMessage, isPending: sending } = useAddTaskMessage();

  const [messageText, setMessageText] = useState("");

  const threadRef = useRef(null);

  // naya message aate hi thread ko neeche scroll kar do
  useEffect(() => {
    if (threadRef.current) {
      threadRef.current.scrollTop = threadRef.current.scrollHeight;
    }
  }, [task?.messages?.length]);

  const handleSend = () => {
    if (!messageText.trim()) return;
    sendMessage({ id, data: { message: messageText } }, { onSuccess: () => setMessageText("") });
  };

  if (isLoading) {
    return (
      <Box sx={{ width: "100%", px: { xs: 1.5, sm: 2, md: 2.5 }, py: 0 }}>
        <Paper elevation={0} sx={{ ...CARD_SX }}>
          <Stack alignItems="center" sx={{ py: 6 }}>
            <CircularProgress size={26} sx={{ color: THEME.primary }} />
          </Stack>
        </Paper>
      </Box>
    );
  }

  if (!task) {
    return (
      <Box sx={{ width: "100%", px: { xs: 1.5, sm: 2, md: 2.5 }, py: 0 }}>
        <Paper elevation={0} sx={{ ...CARD_SX }}>
          <StatePanel
            icon={<AssignmentOutlined />}
            title="Task not found"
            description="Ye task delete ho chuka hai ya link galat hai."
          />

          <Stack alignItems="center" sx={{ pb: 3 }}>
            <Button
              size="small"
              variant="outlined"
              color="inherit"
              onClick={() => router.push("/admin/tasks")}
              sx={{ ...GHOST_BTN_SX, minWidth: 140 }}
            >
              <ArrowBack sx={ICON_SX} />
              Back to Tasks
            </Button>
          </Stack>
        </Paper>
      </Box>
    );
  }

  const statusStyle = STATUS_STYLE[task.status] || STATUS_STYLE.PENDING;
  const priorityStyle = PRIORITY_STYLE[task.priority] || PRIORITY_STYLE.LOW;

  return (
    <Box sx={{ width: "100%", px: { xs: 1.5, sm: 2, md: 2.5 }, py: 0 }}>
      {/* TASK BOX */}
      <Paper elevation={0} sx={{ ...CARD_SX, mb: 1.5 }}>
        <Stack
          direction={{ xs: "column", sm: "row" }}
          justifyContent="space-between"
          alignItems={{ xs: "stretch", sm: "flex-start" }}
          spacing={1}
          sx={STRIP_SX}
        >
          <Stack direction="row" alignItems="flex-start" spacing={1} sx={{ minWidth: 0 }}>
            <Tooltip title="Back to tasks">
              <IconButton
                size="small"
                onClick={() => router.push("/admin/tasks")}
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
                sx={{ fontSize: "15px", fontWeight: 600, color: "#111", lineHeight: 1.3 }}
              >
                {task.title}
              </Typography>

              <Typography sx={{ fontSize: "11.5px", color: THEME.muted, mt: 0.25 }}>
                {task.description || "No description"}
              </Typography>
            </Box>
          </Stack>

          <Stack direction="row" spacing={0.5} sx={{ flexShrink: 0 }}>
            <Tag label={task.priority} bg={priorityStyle.bg} color={priorityStyle.color} />
            <Tag label={statusStyle.label} bg={statusStyle.bg} color={statusStyle.color} />
          </Stack>
        </Stack>

        {/* META */}
        <Stack
          direction={{ xs: "column", sm: "row" }}
          spacing={{ xs: 0.5, sm: 2 }}
          flexWrap="wrap"
          rowGap={0.5}
          sx={{ px: 2, py: 1.25, bgcolor: "#fff" }}
        >
          <MetaItem
            icon={<PersonOutline />}
            label="Assigned to"
            value={task.assignedTo?.name || "--"}
          />

          <MetaItem
            icon={<PersonOutline />}
            label="Assigned by"
            value={task.assignedBy?.name || "--"}
          />

          {task.dueDate && (
            <MetaItem
              icon={<EventOutlined />}
              label="Due"
              value={new Date(task.dueDate).toLocaleDateString("en-IN")}
            />
          )}
        </Stack>
      </Paper>

      {/* DISCUSSION BOX */}
      <Paper elevation={0} sx={{ ...CARD_SX, mb: 2 }}>
        <Stack direction="row" alignItems="center" spacing={0.75} sx={STRIP_SX}>
          <ChatBubbleOutline sx={{ fontSize: "16px", color: THEME.primary }} />

          <Typography sx={{ fontSize: "13.5px", fontWeight: 600, color: "#111" }}>
            Discussion
          </Typography>

          {task.messages?.length > 0 && (
            <>
              <Dot />
              <Typography sx={{ fontSize: "11.5px", color: THEME.muted }}>
                {task.messages.length} messages
              </Typography>
            </>
          )}
        </Stack>

        {/* THREAD */}
        <Box
          ref={threadRef}
          sx={{
            px: { xs: 1.5, sm: 2 },
            py: 1.5,
            maxHeight: { xs: "calc(100vh - 420px)", md: "calc(100vh - 380px)" },
            minHeight: 220,
            overflowY: "auto",
            bgcolor: THEME.zebra,
            "&::-webkit-scrollbar": { width: 6 },
            "&::-webkit-scrollbar-thumb": { bgcolor: THEME.divider, borderRadius: 10 },
          }}
        >
          {task.messages?.length ? (
            <Stack spacing={1}>
              {task.messages.map((m) => {
                const isMine =
                  m.sender?._id === user?._id || m.sender?.name === user?.name;

                return (
                  <Box
                    key={m._id}
                    sx={{
                      display: "flex",
                      justifyContent: isMine ? "flex-end" : "flex-start",
                    }}
                  >
                    <Box
                      sx={{
                        maxWidth: { xs: "88%", sm: "72%" },
                        px: 1.25,
                        py: 0.9,
                        borderRadius: "8px",
                        border: "1px solid",
                        borderColor: isMine ? THEME.primary : THEME.divider,
                        bgcolor: isMine ? THEME.primary : "#fff",
                        color: isMine ? "#fff" : "#111",
                      }}
                    >
                      <Typography
                        sx={{
                          fontSize: "10.5px",
                          fontWeight: 600,
                          letterSpacing: "0.3px",
                          color: isMine ? "rgba(255,255,255,0.8)" : THEME.muted,
                          mb: 0.25,
                        }}
                      >
                        {m.sender?.name || "Unknown"}
                        {m.sender?.role ? ` · ${m.sender.role}` : ""}
                      </Typography>

                      <Typography
                        sx={{ fontSize: "12.5px", lineHeight: 1.5, whiteSpace: "pre-wrap" }}
                      >
                        {m.message}
                      </Typography>
                    </Box>
                  </Box>
                );
              })}
            </Stack>
          ) : (
            <Stack alignItems="center" justifyContent="center" spacing={0.5} sx={{ py: 4 }}>
              <ChatBubbleOutline sx={{ fontSize: 26, color: THEME.divider }} />

              <Typography sx={{ fontSize: "12.5px", fontWeight: 500, color: "#111" }}>
                No messages yet
              </Typography>

              <Typography sx={{ fontSize: "11.5px", color: THEME.muted }}>
                Niche se pehla message bhejein
              </Typography>
            </Stack>
          )}
        </Box>

        {/* COMPOSER */}
        <Stack
          direction="row"
          spacing={0.75}
          alignItems="center"
          sx={{
            px: { xs: 1.5, sm: 2 },
            py: 1,
            borderTop: "1px solid",
            borderColor: THEME.divider,
            bgcolor: "#fff",
          }}
        >
          <TextField
            fullWidth
            size="small"
            placeholder="Type a message..."
            value={messageText}
            onChange={(e) => setMessageText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            sx={{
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
            }}
          />

          <Button
            variant="contained"
            color="inherit"
            onClick={handleSend}
            disabled={sending || !messageText.trim()}
            sx={{ ...PRIMARY_BTN_SX, minWidth: { xs: 44, sm: 96 }, px: { xs: 1, sm: 1.5 } }}
          >
            {sending ? (
              <CircularProgress size={14} color="inherit" />
            ) : (
              <>
                <Send sx={{ fontSize: "16px", mr: { xs: 0, sm: 0.5 } }} />
                <Box component="span" sx={{ display: { xs: "none", sm: "inline" } }}>
                  Send
                </Box>
              </>
            )}
          </Button>
        </Stack>
      </Paper>
    </Box>
  );
}

export default function TaskDetailPage() {
  return (
    <AdminGuard>
      <TaskDetailContent />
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
              color: "#111",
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