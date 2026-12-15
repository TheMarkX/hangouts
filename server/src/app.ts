import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import authRoutes from "./routes/auth.routes.js";
import { issueCsrfToken } from "./middlewares/csrf.js";
import { authConfig } from "./config/auth.js";

const app = express();

app.disable("x-powered-by");

app.use(helmet({
  crossOriginResourcePolicy: { policy: "same-site" },
}));

app.use(cors({
  origin(origin, callback) {
    if (!origin || !authConfig.trustedOrigins.includes(origin)) {
      callback(new Error("Origin not allowed by CORS."));
      return;
    }

    callback(null, true);
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "X-CSRF-Token"],
}));

app.use(express.json({ limit: "20kb" }));
app.use(express.urlencoded({ extended: false, limit: "20kb" }));
app.use(cookieParser());

app.get("/api/health", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "Hangouts API is running.",
    timestamp: new Date().toISOString(),
  });
});

// The browser obtains a CSRF cookie and token before making mutations.
app.get("/api/auth/csrf", issueCsrfToken);

app.use("/api/auth", authRoutes);

app.use((_req, res) => {
  res.status(404).json({
    success: false,
    message: "Endpoint not found.",
  });
});

app.use((
  error: unknown,
  _req: express.Request,
  res: express.Response,
  _next: express.NextFunction
) => {
  // Do not return internal exception details to the browser.
  console.error("Unhandled request error:", error);

  res.status(500).json({
    success: false,
    message: "An unexpected server error occurred.",
  });
});

export default app;
