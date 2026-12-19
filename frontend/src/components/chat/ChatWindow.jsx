"use client";

import { useEffect, useRef, useState } from "react";

import {
  Box,
  Button,
  CircularProgress,
  Stack,
  TextField,
  Typography,
} from "@mui/material";

import {
  Send,
  LockOutlined,
  ChatBubbleOutline,
  GroupsOutlined,
} from "@mui/icons-material";

import { useMessages, useSendMessage } from "@/hooks/useChat";
import { useAuth } from "@/context/AuthContext";

/* =========================================================
   THEME — baaki ERP pages wali same theme
========================================================= */

const THEME = {
  primary: "#6B12B7",
  primarySoft: "rgba(107, 18, 183, 0.08)",
  divider: "#e5e7eb",
  zebra: "#fafafa",
  muted: "#6b7280",
  warning: "#854f0b",
  warningSoft: "#faeeda",
};

const CONTROL_H = 32;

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

const inputSx = {
  "& .MuiOutlinedInput-root": {
    minHeight: `${CONTROL_H}px`,
    borderRadius: "6px",
    bgcolor: "#fff",
    fontSize: "12.5px",
    "& textarea, & input": { fontSize: "12.5px" },
    "& .MuiOutlinedInput-notchedOutline": { borderColor: THEME.divider },
    "&:hover .MuiOutlinedInput-notchedOutline": { borderColor: THEME.primary },
    "&.Mui-focused .MuiOutlinedInput-notchedOutline": {
      borderColor: THEME.primary,
      borderWidth: "1px",
    },
  },
};

export default function ChatWindow({ group }) {
  const { user } = useAuth();
  const { data: messages = [], isLoading } = useMessages(group?._id);
  const { mutate: sendMessage, isPending } = useSendMessage();

  const [text, setText] = useState("");
  const bottomRef = useRef(null);

  useEffect(() => {
    // block: "nearest" — warna poora page scroll ho jata hai
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [messages.length]);

  // group badalte hi draft clear
  useEffect(() => {
    setText("");
  }, [group?._id]);

  const handleSend = () => {
    if (!text.trim() || !group?._id) return;
    sendMessage({ groupId: group._id, data: { text } }, { onSuccess: () => setText("") });
  };

  if (!group) {
    return (
      <Stack
        alignItems="center"
        justifyContent="center"
        spacing={0.75}
        sx={{ height: "100%", px: 2, bgcolor: "#fff" }}
      >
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
          }}
        >
          <ChatBubbleOutline sx={{ fontSize: 22 }} />
        </Box>

        <Typography sx={{ fontSize: "13px", fontWeight: 500, color: "#111" }}>
          Select a group
        </Typography>

        <Typography
          sx={{ fontSize: "11.5px", color: THEME.muted, textAlign: "center", maxWidth: 320 }}
        >
          Koi group chunein, uske messages yahan khulenge.
        </Typography>
      </Stack>
    );
  }

  return (
    <Box
      sx={{
        display: "flex",
        flexDirection: "column",
        height: "100%",
        minHeight: 0,
        minWidth: 0,
      }}
    >
      {/* HEADER */}
      <Stack
        direction="row"
        alignItems="center"
        spacing={1}
        sx={{
          px: { xs: 1.5, sm: 2 },
          py: 1,
          flexShrink: 0,
          borderBottom: "1px solid",
          borderColor: THEME.divider,
          bgcolor: "#fcfcfd",
        }}
      >
        <Box
          sx={{
            width: 28,
            height: 28,
            flexShrink: 0,
            borderRadius: "6px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            bgcolor: THEME.primarySoft,
            color: THEME.primary,
          }}
        >
          <GroupsOutlined sx={{ fontSize: "16px" }} />
        </Box>

        <Box sx={{ minWidth: 0, flex: 1 }}>
          <Typography
            noWrap
            sx={{ fontSize: "13.5px", fontWeight: 600, color: "#111", lineHeight: 1.3 }}
          >
            {group.name}
          </Typography>

          <Typography noWrap sx={{ fontSize: "11px", color: THEME.muted }}>
            {messages.length} message{messages.length === 1 ? "" : "s"}
          </Typography>
        </Box>

        {!group.allowMediaUpload && (
          <Stack
            direction="row"
            alignItems="center"
            spacing={0.4}
            sx={{
              flexShrink: 0,
              px: 0.75,
              py: "3px",
              borderRadius: "4px",
              bgcolor: THEME.warningSoft,
              color: THEME.warning,
            }}
          >
            <LockOutlined sx={{ fontSize: "13px" }} />

            <Typography
              sx={{
                fontSize: "10.5px",
                fontWeight: 600,
                display: { xs: "none", sm: "block" },
              }}
            >
              Media off
            </Typography>
          </Stack>
        )}
      </Stack>

      {/* MESSAGES */}
      <Box
        sx={{
          flex: 1,
          minHeight: 0,
          overflowY: "auto",
          px: { xs: 1.5, sm: 2 },
          py: 1.5,
          bgcolor: THEME.zebra,
          "&::-webkit-scrollbar": { width: 6 },
          "&::-webkit-scrollbar-thumb": { bgcolor: THEME.divider, borderRadius: 10 },
        }}
      >
        {isLoading ? (
          <Stack alignItems="center" sx={{ py: 5 }}>
            <CircularProgress size={22} sx={{ color: THEME.primary }} />
          </Stack>
        ) : (
          <Stack spacing={1}>
            {messages.map((m) => {
              const isMine = m.sender?._id === user?._id;

              return (
                <Box
                  key={m._id}
                  sx={{ display: "flex", justifyContent: isMine ? "flex-end" : "flex-start" }}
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
                    {!isMine && (
                      <Typography
                        sx={{
                          fontSize: "10.5px",
                          fontWeight: 600,
                          letterSpacing: "0.3px",
                          color: THEME.muted,
                          mb: 0.25,
                        }}
                      >
                        {m.sender?.name || "Unknown"}
                        {m.sender?.role ? ` · ${m.sender.role}` : ""}
                      </Typography>
                    )}

                    <Typography
                      sx={{ fontSize: "12.5px", lineHeight: 1.5, whiteSpace: "pre-wrap" }}
                    >
                      {m.text}
                    </Typography>
                  </Box>
                </Box>
              );
            })}

            {messages.length === 0 && (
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

            <div ref={bottomRef} />
          </Stack>
        )}
      </Box>

      {/* COMPOSER */}
      <Stack
        direction="row"
        spacing={0.75}
        alignItems="flex-end"
        sx={{
          px: { xs: 1.5, sm: 2 },
          py: 1,
          flexShrink: 0,
          borderTop: "1px solid",
          borderColor: THEME.divider,
          bgcolor: "#fff",
        }}
      >
        <TextField
          fullWidth
          size="small"
          multiline
          maxRows={4}
          placeholder="Type a message..."
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            // Enter bhejta hai, Shift+Enter nayi line
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              handleSend();
            }
          }}
          sx={inputSx}
        />

        <Button
          variant="contained"
          color="inherit"
          onClick={handleSend}
          disabled={isPending || !text.trim()}
          sx={{ ...PRIMARY_BTN_SX, minWidth: { xs: 44, sm: 92 }, px: { xs: 1, sm: 1.5 } }}
        >
          {isPending ? (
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
    </Box>
  );
}