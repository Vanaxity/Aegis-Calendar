import { useState, useEffect } from "react"
import { useStorage } from "@plasmohq/storage/hook"
import { useAuthStore } from "~stores/auth-store"
import { GoalInput } from "./goal-input"
import { LoginScreen } from "./login-screen"
import { Dashboard } from "./dashboard"
import { QuickTask } from "./quick-task"
import { Onboarding } from "./onboarding"
import { SettingsView } from "./settings"
import { MissionList } from "./mission-list"

import "~style.css"

import { ErrorBoundary } from "~components/error-boundary"

function IndexPopup() {
    const { isAuthenticated, checkStatus, isLoading } = useAuthStore()
    const [view, setView] = useState("dashboard")
    const [settings, setSettings] = useStorage("aegis_settings", {
        sleepTime: "22:00",
        wakeTime: "07:00",
        isOnboarded: false,
        lastOnboarded: 0
    })

    useEffect(() => {
        checkStatus()
    }, [])

    useEffect(() => {
        if (isAuthenticated) {
            const now = Date.now()
            const oneWeek = 7 * 24 * 60 * 60 * 1000
            const isExpired = (now - (settings.lastOnboarded || 0)) > oneWeek

            if (!settings.isOnboarded || isExpired) {
                setView("onboarding")
            } else if (view === "onboarding" && settings.isOnboarded && !isExpired) {
                // If we were forced to onboarding by default state, but real state says we are good, go back
                setView("dashboard")
            }
        }
    }, [isAuthenticated, settings.isOnboarded, settings.lastOnboarded])

    if (isLoading) {
        return (
            <div className="dark flex h-[600px] w-[500px] flex-col items-center justify-center bg-slate-950 text-slate-500">
                <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-500 border-t-transparent"></div>
            </div>
        )
    }

    return (
        <div className="dark h-[600px] w-[500px] overflow-visible bg-slate-950">
            <ErrorBoundary>
                {!isAuthenticated ? (
                    <LoginScreen />
                ) : view === "onboarding" ? (
                    <Onboarding onComplete={() => setView("dashboard")} />
                ) : view === "dashboard" ? (
                    <Dashboard onViewChange={setView} />
                ) : view === "quick-task" ? (
                    <QuickTask onBack={() => setView("dashboard")} />
                ) : view === "settings" ? (
                    <SettingsView onBack={() => setView("dashboard")} />
                ) : view === "mission-list" ? (
                    <MissionList onBack={() => setView("dashboard")} onSelect={(id) => setView(`view-project-${id}`)} />
                ) : (
                    <GoalInput
                        onBack={() => setView("dashboard")}
                        mode={view.startsWith("view-project-") ? "view" : "new"}
                        projectId={view.startsWith("view-project-") ? view.replace("view-project-", "") : undefined}
                    />
                )}
            </ErrorBoundary>
        </div>
    )
}

export default IndexPopup
