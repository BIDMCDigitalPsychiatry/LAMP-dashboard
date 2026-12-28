import React, { useEffect, useState } from "react"
import { Box, Typography } from "@material-ui/core"
import { useTranslation } from "react-i18next"
import LoginFrame from "./LoginFrame"
import { isInMobileApp, serverAddress } from "./helper"
import { useAccountSetupStyles } from "../AccountSetupWorkflow"
import { themeColors, radius } from "../theme/tokens"

const CONNECT_TIMEOUT_MS = 30000

// True once `waiting` has stayed true for CONNECT_TIMEOUT_MS.
export function useConnectTimedOut(waiting: boolean) {
  const [timedOut, setTimedOut] = useState(false)
  useEffect(() => {
    setTimedOut(false)
    if (!waiting) return
    const timer = setTimeout(() => setTimedOut(true), CONNECT_TIMEOUT_MS)
    return () => clearTimeout(timer)
  }, [waiting])
  return timedOut
}

export default function ConnectionErrorPage({ onBackToLogin }: { onBackToLogin: () => void }) {
  const classes = useAccountSetupStyles()
  const { t } = useTranslation()
  const server = serverAddress() || localStorage.getItem("lastServerSelected")

  return (
    <LoginFrame>
      <Typography component="h1" className={classes.title}>
        {t("Couldn't connect")}
      </Typography>
      <Typography className={classes.intro} style={{ marginBottom: 16 }}>
        {t("mindLAMP is taking a while to connect. Check your internet connection, then try again.")}
      </Typography>
      {!!server && (
        <Box textAlign="center" marginBottom={3.5}>
          <Box
            component="span"
            style={{
              display: "inline-block",
              padding: "6px 12px",
              borderRadius: radius.item,
              background: themeColors.surface,
              fontSize: 13,
              color: themeColors.textMuted,
            }}
          >
            {t("Server: {{address}}", { address: server })}
          </Box>
        </Box>
      )}
      <Box textAlign="center" marginBottom={1.5}>
        <button type="button" className={classes.verifyButton} onClick={() => window.location.reload()}>
          {t("Try again")}
        </button>
      </Box>
      <Box textAlign="center" marginBottom={2.5}>
        <button type="button" className={classes.linkButton} onClick={onBackToLogin}>
          {t("Back to login")}
        </button>
      </Box>
      <Typography className={classes.optionNote} style={{ textAlign: "center", color: themeColors.textMuted }}>
        {isInMobileApp()
          ? t("Still not working? Close and reopen the app, or contact your study team.")
          : t("Still not working? Check that you chose the right server, or contact your study team.")}
      </Typography>
    </LoginFrame>
  )
}
