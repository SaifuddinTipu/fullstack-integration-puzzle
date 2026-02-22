"use client";

import {
  Box,
  Chip,
  IconButton,
  List,
  ListItem,
  Paper,
  Stack,
  Switch,
  Tooltip,
  Typography
} from "@mui/material";
import DeleteIcon from "@mui/icons-material/Delete";
import { RuleRecord } from "@/lib/types";
import { deleteRule, toggleRule } from "@/lib/api";

interface RuleListProps {
  rules: RuleRecord[];
  onUpdated: (updated: RuleRecord) => void;
  onDeleted: (id: string) => void;
}

export default function RuleList({ rules, onUpdated, onDeleted }: RuleListProps) {
  const handleToggle = async (rule: RuleRecord) => {
    try {
      const updated = await toggleRule(rule._id, !rule.enabled);
      onUpdated(updated);
    } catch {
      // silently fail
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteRule(id);
      onDeleted(id);
    } catch {
      // silently fail
    }
  };

  function conditionsSummary(rule: RuleRecord): string {
    const parts = [
      rule.conditions.eventType,
      rule.conditions.minAmount != null ? `>= $${rule.conditions.minAmount}` : null,
      rule.conditions.accountId
    ].filter(Boolean);

    return parts.length > 0 ? parts.join(" · ") : "matches all events";
  }

  return (
    <Paper sx={{ p: 2.5, borderRadius: 3 }}>
      <Stack spacing={0.5} mb={1}>
        <Typography variant="h6" fontWeight={700}>
          Active Rules
        </Typography>
        <Typography variant="body2" color="text.secondary">
          {rules.length} rule{rules.length !== 1 ? "s" : ""} configured
        </Typography>
      </Stack>

      <List disablePadding>
        {rules.length === 0 ? (
          <Box sx={{ py: 3, textAlign: "center" }}>
            <Typography variant="body2" color="text.secondary">
              No rules yet — create one above
            </Typography>
          </Box>
        ) : (
          rules.map((rule) => (
            <ListItem
              key={rule._id}
              sx={{
                border: 1,
                borderColor: rule.enabled ? "success.light" : "grey.300",
                borderRadius: 2,
                mb: 1,
                px: 2,
                py: 1,
                bgcolor: rule.enabled ? "success.50" : "grey.50",
                opacity: rule.enabled ? 1 : 0.7,
                transition: "all 0.2s ease"
              }}
              disablePadding
            >
              <Box sx={{ flex: 1, minWidth: 0, mr: 1 }}>
                <Stack direction="row" alignItems="center" spacing={1}>
                  <Typography variant="subtitle2" fontWeight={600} noWrap>
                    {rule.name}
                  </Typography>
                  <Chip
                    size="small"
                    color={rule.enabled ? "success" : "default"}
                    label={rule.enabled ? "ON" : "OFF"}
                    sx={{ fontWeight: 700, fontSize: "0.65rem", height: 20 }}
                  />
                </Stack>
                <Typography variant="caption" color="text.secondary" noWrap>
                  {conditionsSummary(rule)}
                </Typography>
              </Box>

              <Stack direction="row" alignItems="center" spacing={0}>
                <Tooltip title={rule.enabled ? "Disable rule" : "Enable rule"}>
                  <Switch
                    size="small"
                    checked={rule.enabled}
                    onChange={() => handleToggle(rule)}
                    color="success"
                  />
                </Tooltip>
                <Tooltip title="Delete rule">
                  <IconButton
                    size="small"
                    onClick={() => handleDelete(rule._id)}
                    sx={{
                      color: "error.main",
                      "&:hover": { bgcolor: "error.50" }
                    }}
                  >
                    <DeleteIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
              </Stack>
            </ListItem>
          ))
        )}
      </List>
    </Paper>
  );
}
