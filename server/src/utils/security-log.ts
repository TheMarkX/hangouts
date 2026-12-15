type SecurityLogLevel = "info" | "warn" | "error";

interface SecurityLogData {
  event: string;
  userId?: string;
  ipAddress?: string;
  details?: Record<string, string | number | boolean | null>;
}

function write(level: SecurityLogLevel, data: SecurityLogData) {
  const safeData = {
    timestamp: new Date().toISOString(),
    event: data.event,
    userId: data.userId,
    ipAddress: data.ipAddress,
    details: data.details,
  };

  // Never pass passwords, tokens, cookies, authorization headers,
  // reset links, or raw request bodies to this logger.
  const message = JSON.stringify(safeData);

  if (level === "error") console.error(message);
  else if (level === "warn") console.warn(message);
  else console.info(message);
}

export const securityLog = {
  info: (data: SecurityLogData) => write("info", data),
  warn: (data: SecurityLogData) => write("warn", data),
  error: (data: SecurityLogData) => write("error", data),
};
