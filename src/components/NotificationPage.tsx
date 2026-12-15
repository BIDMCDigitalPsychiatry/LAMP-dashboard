// Core Imports
import React, { useEffect, useState } from "react"
import {
  makeStyles,
  Box,
  Icon,
  Typography,
  Backdrop,
  AppBar,
  Toolbar,
  IconButton,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  Button,
} from "@material-ui/core"
import LAMP from "lamp-core"
import Streak from "./Streak"
import EmbeddedActivity from "./EmbeddedActivity"
import { getEvents } from "./Participant"
import { useTranslation } from "react-i18next"
import GroupActivity from "./GroupActivity"
import { spliceActivity, spliceCTActivity } from "./Researcher/ActivityList/ActivityMethods"
import { Service } from "./DBService/DBService"
import VisualPopup from "./VisualPopup"
import ModuleActivity from "./ModuleActivity"
import ResponsiveDialog from "./ResponsiveDialog"
import { FAVORITES_ENABLED } from "../featureFlags"
const useStyles = makeStyles((theme) => ({
  root: {
    width: "100%",
    marginTop: 20,
  },
  ribbonText: {
    fontSize: "16px",
    color: "rgba(0, 0, 0, 0.75)",
    fontWeight: 600,
    marginBottom: "30px",
    padding: "0 42px",
  },
  niceWork: {
    marginTop: "20%",
    "& h5": { fontSize: 25, fontWeight: 600, color: "rgba(0, 0, 0, 0.75)" },
  },
  toolbardashboard: {
    minHeight: 65,
    [theme.breakpoints.up("md")]: {
      paddingTop: "0 !important",
      width: "100%",
      maxWidth: "100% !important",
    },
    [theme.breakpoints.down("sm")]: {
      padding: "0 16px !important",
    },
    "& h5": {
      color: "rgba(0, 0, 0, 0.75)",
      textAlign: "center",
      fontWeight: "600",
      fontSize: 18,
      width: "100%",
      textTransform: "capitalize",
    },
  },
  inlineHeader: {
    background: "#FFFFFF",
    boxShadow: "none",
    "& h5": {
      fontSize: 25,
      paddingLeft: 20,
      color: "rgba(0, 0, 0, 0.75)",
      fontWeight: 600,
      lineHeight: "47px",
      textAlign: "left",
      [theme.breakpoints.down("sm")]: {
        paddingLeft: 16,
        lineHeight: "normal",
      },
    },
  },
  dialogueStyle: {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },
  dialogueCurve: { borderRadius: 10, maxWidth: 400 },
  MuiDialogPaperScrollPaper: {
    maxHeight: "100% !important",
  },
  closeButton: {
    position: "absolute",
    right: theme.spacing(1),
    top: theme.spacing(1),
    color: theme.palette.grey[500],
  },
  niceWorkbadge: { position: "relative" },
  dayNotification: {
    position: "absolute",
    top: 0,
    width: "100%",
    paddingTop: 50,
    "& h4": { fontSize: 40, fontWeight: 700, color: "#00765C", lineHeight: "38px" },
    "& h6": { color: "#00765C", fontSize: 16, fontWeight: 600 },
  },
  backdrop: {
    zIndex: theme.zIndex.drawer + 1,
    color: "#fff",
  },
}))

export default function NotificationPage({ participant, activityId, mode, tab, ...props }) {
  const classes = useStyles()
  const [activity, setActivity] = useState(null)
  const [id, setId] = useState(activityId)
  const [openComplete, setOpenComplete] = React.useState(false)
  const [streak, setStreak] = useState(0)
  const [loading, setLoading] = useState(true)
  const { t } = useTranslation()
  const [response, setResponse] = useState(false)
  const [streakActivity, setStreakActivity] = useState(null)
  const [openNotFound, setOpenNotFound] = useState(false)
  const [tag, setTag] = useState(null)
  const [visualPopup, setVisualPopup] = useState(null)
  const [staticData, setStaticData] = useState(0)
  const [favoriteActivities, setFavoriteActivities] = useState<null | string[]>(null)

  useEffect(() => {
    if (!!activityId) {
      setId(activityId)
    }
  }, [activityId])

  useEffect(() => {
    // NOTE: the effect below gates activity loading on this being non-null, so
    // set an empty list rather than leaving it unset when favorites are off.
    if (!FAVORITES_ENABLED) {
      setFavoriteActivities([])
      return
    }
    ;(async () => {
      let tag =
        [await LAMP.Type.getAttachment(participant, "lamp.dashboard.favorite_activities")].map((y: any) =>
          !!y?.error ? undefined : y?.data
        )[0] ?? []
      setFavoriteActivities(tag)
    })()
  }, [])

  useEffect(() => {
    setLoading(true)
    setResponse(false)
    ;(async () => {
      if (!!favoriteActivities && !!id && !!LAMP.Auth) {
        LAMP.Activity.view(id)
          .then((data: any) => {
            if (!!data) {
              Service.getUserDataByKey("activitytags", [id], "id").then((tags) => {
                setTag(tags[0])
                const tag = tags[0]
                data =
                  data.spec === "lamp.survey"
                    ? spliceActivity({ raw: data, tag })
                    : spliceCTActivity({ raw: data, tag })
                setActivity(data)
                setLoading(false)
              })
            } else {
              setOpenNotFound(true)
              setLoading(false)
            }
          })
          .catch((e) => {
            if (!LAMP.Auth) {
              window.location.href = "/#/"
            } else {
              setOpenNotFound(true)
              setLoading(false)
            }
          })
      }
    })()
  }, [id, favoriteActivities])
  const [moduleActivity, setModuleActivity] = useState("")
  const [open, setOpen] = useState(false)

  const [module, setModule] = useState("")
  const returnResult = () => {
    setStreak(0)
    const activityFromModule = localStorage.getItem("activityFromModule")
    const moduleId = localStorage.getItem("moduleId")
    setModule(activityFromModule)
    if (mode === null) setResponse(true)
    else if (mode === "responseActivity") {
      const surveyId = localStorage.getItem("SurveyId")
      if (surveyId) {
        window.location.href = `/#/participant/${participant}/activity/${surveyId}?mode=dashboard`
        localStorage.removeItem("SurveyId")
      } else {
        window.location.href = `/#/participant/${participant}/assess `
      }
    } else if (!!activityFromModule && !!tab) {
      setModuleActivity(activityFromModule)
      setOpen(true)
    } else if (moduleId && !!tab) {
      window.location.href = `/#/participant/${participant?.id ?? participant}/module/${moduleId}`
      localStorage.removeItem("moduleId")
    } else if (tab === null || typeof tab === "undefined")
      window.location.href = `/#/participant/${participant}/assess `
    else if (!!tab) {
      window.location.href = `/#/participant/${participant}/${tab}`
    }
  }

  useEffect(() => {
    if (streak > 0) {
      setOpenComplete(true)
      setTimeout(() => {
        setOpenComplete(false)
        returnResult()
        setLoading(false)
      }, 5000)
    }
  }, [streak])

  const showStreak = (participant, activity) => {
    setLoading(true)
    setVisualPopup(null)
    setStreakActivity(tag?.streak ?? null)
    if (!!tag?.streak?.streak || typeof tag?.streak === "undefined") {
      getEvents(participant, activity.id).then((streak) => {
        setStreak(streak)
      })
    } else {
      returnResult()
      setLoading(false)
    }
  }

  const showVisualPopup = (activity) => {
    Service.getUserDataByKey("activitytags", [activity?.id], "id").then((tags) => {
      const tag = tags[0]
      if (
        typeof tag?.visualSettings !== "undefined" &&
        tag?.visualSettings != null &&
        tag?.visualSettings?.image !== "" &&
        !!tag?.visualSettings?.checked
      ) {
        setVisualPopup(tag?.visualSettings)
      } else {
        showStreak(participant, activity)
      }
    })
  }

  return (
    <div style={{ height: "100%" }}>
      {!!response && (
        <Box>
          <AppBar position="static" className={classes.inlineHeader}>
            <Toolbar className={classes.toolbardashboard}>
              <IconButton onClick={() => (window.location.href = "/#/")} color="default" aria-label="Menu">
                <Icon>arrow_back</Icon>
              </IconButton>
            </Toolbar>
          </AppBar>
          <Box textAlign="center" pb={4} className={classes.niceWork}>
            <Typography variant="h5" gutterBottom>
              {`${t("Success.")}` + "!"}
            </Typography>
            <Typography className={classes.ribbonText} component="p">
              {`${t("You have successfully completed your activity.")}`}
            </Typography>
            <Box textAlign="center" className={classes.niceWorkbadge}>
              <Icon>check_circle</Icon>
            </Box>
          </Box>
        </Box>
      )}
      {!response &&
        !loading &&
        (activity?.spec === "lamp.group" ? (
          <GroupActivity
            activity={activity}
            participant={participant}
            onComplete={(data) => {
              if (data === null) {
                if (mode === null) window.location.href = "/#/"
                else history.back()
              } else {
                showStreak(participant, activity)
              }
            }}
            noBack={false}
            tab={tab}
          />
        ) : (
          <EmbeddedActivity
            name={activity?.name}
            activity={activity}
            participant={participant}
            noBack={false}
            tab={tab}
            favoriteActivities={favoriteActivities}
            onComplete={(data) => {
              setStaticData(data?.static_data ?? {})
              if (data === null) {
                if (mode === null) window.location.href = "/#/"
                else history.back()
              } else if (data?.clickBack === true) {
                if (!!data && (!!data?.timestamp || !!data["timestamp/Date+Time"])) {
                  showVisualPopup(activity)
                } else {
                  if (mode === null) window.location.href = "/#/"
                  else history.back()
                }
              } else if (!!data && (!!data?.timestamp || !!data["timestamp/Date+Time"])) {
                showVisualPopup(activity)
              }
            }}
          />
        ))}
      <Streak
        open={openComplete}
        onClose={() => {
          setOpenComplete(false)
          returnResult()
          setLoading(false)
        }}
        popupClose={() => {
          setOpenComplete(false)
          setLoading(true)
        }}
        streak={streak}
        activity={streakActivity}
      />
      <Backdrop className={classes.backdrop} open={loading}>
        <CircularProgress color="inherit" />
      </Backdrop>
      <Dialog
        open={openNotFound}
        onClose={() => {
          setOpenNotFound(false)
          window.location.href = "/#/"
        }}
        aria-labelledby="alert-dialog-title"
        aria-describedby="alert-dialog-description"
      >
        <DialogContent>{t("Some error occured. This activity does not exist.")}</DialogContent>
        <DialogActions>
          <Button
            onClick={() => {
              setLoading(false)
              setOpenNotFound(false)
              history.back()
            }}
            color="primary"
          >
            {`${t("Ok")}`}
          </Button>
        </DialogActions>
      </Dialog>
      <VisualPopup
        open={visualPopup?.checked ?? false}
        image={visualPopup?.image}
        data={staticData}
        showStreak={() => showStreak(participant, activity)}
      />
      <ResponsiveDialog
        open={!!open}
        transient={module != "" ? true : false}
        animate
        fullScreen
        onClose={() => {
          setOpen(false)
          setId(localStorage.getItem("SurveyId") ?? "")
          localStorage.removeItem("activityFromModule")
        }}
      >
        <ModuleActivity type="activity" moduleId={moduleActivity} participant={participant} />
      </ResponsiveDialog>
    </div>
  )
}
