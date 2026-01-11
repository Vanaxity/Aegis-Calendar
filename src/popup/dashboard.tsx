import { useState, useEffect } from "react"
import { useStorage } from "@plasmohq/storage/hook"
import { BrainCircuit, Milestone, CheckSquare, Settings, Zap, LogOut, Trash2, BarChart3, Activity, Command, Music, Plus, Shield, Clock, Calendar } from "lucide-react"
import { cn } from "~lib/utils"
import { Button } from "~components/ui/button"
import { Card, CardContent } from "~components/ui/card"
import { AuthService } from "~lib/auth-service"
import { CalendarService } from "~lib/calendar-service"
import { IntelligenceEngine, type Mission } from "~lib/intelligence"
import { SlackService } from "~lib/slack-service"
import { FocusMetricSystem } from "~components/FocusMetricSystem"

// Aegis Flow Dashboard: The Temporal Command Center
export function Dashboard({ onViewChange }: { onViewChange: (view: string) => void }) {
    const [activeMissions, setActiveMissions] = useStorage<Mission[]>("activeMissions", [])
    const [events, setEvents] = useStorage<any[]>("aegis_events", [])
    const [aegisSettings] = useStorage("aegis_settings", { slackToken: "", isSlackEnabled: false } as any)

    useEffect(() => {
        const fetchEvents = async () => {
            try {
                const token = await AuthService.checkAuth()
                if (token) {
                    const fetchedEvents = await CalendarService.getUpcomingEvents(token)
                    setEvents(fetchedEvents)
                }
            } catch (e) {
                console.error("Failed to background fetch events", e)
            }
        }
        fetchEvents()
    }, [])

    const missions = activeMissions || []
    const handleSimulation = async () => {
        const missionId = crypto.randomUUID()
        const mission: Mission = {
            id: missionId,
            title: "Mars Strategic Base",
            objective: "Establish first human outpost on the Red Planet",
            deadline: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
            status: "active",
            focusScore: 88,
            tasks: [
                {
                    id: crypto.randomUUID(),
                    title: "Oxygen Scrubber Check",
                    description: "Critical life support maintenance",
                    duration: 45,
                    priority: "Urgent",
                    isCompleted: false
                },
                {
                    id: crypto.randomUUID(),
                    title: "Soil Sample Analysis",
                    description: "Check for microbial life in Sector 7",
                    duration: 120,
                    priority: "High",
                    isCompleted: false
                },
                {
                    id: crypto.randomUUID(),
                    title: "Stargazing Habit",
                    description: "Maintain mental health calibration",
                    duration: 30,
                    priority: "Normal",
                    isCompleted: false,
                    isRecurring: true,
                    recurrence: "daily"
                }
            ]
        }
        await setActiveMissions([...missions, mission])
    }

    const [isWiping, setIsWiping] = useState(false)
    const handleWipeWeek = async () => {
        if (!confirm("Neutralize all Aegis schedule blocks for the next 7 days?")) return
        setIsWiping(true)
        try {
            const token = await AuthService.checkAuth()
            if (token) await CalendarService.wipeWeeklyAegisTasks(token)

            if (token) await CalendarService.wipeWeeklyAegisTasks(token)

            // NUKE PROTOCOL: Complete annihilation of all active plans to reset the board.
            console.log("Aegis: NUKING ALL SYSTEMS")
            await setActiveMissions([])
            await setEvents([])
        } catch (e) {
            console.error("Wipe failed", e)
        } finally {
            setIsWiping(false)
        }
    }

    const [isShieldActive, setIsShieldActive] = useStorage("isShieldActive", false)
    const [currentTime, setCurrentTime] = useState(new Date())

    useEffect(() => {
        const timer = setInterval(() => setCurrentTime(new Date()), 60000)
        return () => clearInterval(timer)
    }, [])

    const today = new Date().toDateString()
    const todayTasks = missions.flatMap((m: Mission) => m.tasks || [])
        .filter((t: any) => t.scheduledStart && new Date(t.scheduledStart).toDateString() === today)
        .sort((a: any, b: any) => new Date(a.scheduledStart!).getTime() - new Date(b.scheduledStart!).getTime())

    const deepWorkMinutes = todayTasks
        .filter((t: any) => t.priority === "Urgent" || t.priority === "High")
        .reduce((acc: number, t: any) => acc + t.duration, 0)

    const totalTasks = missions.reduce((acc, m) => acc + (m.tasks?.length || 0), 0)
    const completedTasks = missions.reduce((acc, m) => acc + (m.tasks?.filter(t => t.isCompleted || (t.isRecurring && t.lastCompletedDate === today)).length || 0), 0)
    const focusScore = missions.length > 0
        ? Math.round(missions.reduce((acc, m) => acc + (m.focusScore || 0), 0) / missions.length)
        : 0

    const handleShieldToggle = async () => {
        const newValue = !isShieldActive
        setIsShieldActive(newValue)
        if (newValue) {
            try {
                const token = await AuthService.checkAuth()
                if (token) {
                    const settingsStr = await chrome.storage.local.get("aegis_settings")
                    const settings = settingsStr.aegis_settings || { sleepTime: "22:00", wakeTime: "07:00" }
                    const [wakeH, wakeM] = settings.wakeTime.split(":").map(Number)
                    const [sleepH, sleepM] = settings.sleepTime.split(":").map(Number)

                    const start = new Date(); start.setHours(wakeH, wakeM, 0, 0)
                    const duration = (sleepH - wakeH) * 60 + (sleepM - wakeM)

                    await CalendarService.createEvent(token, "shield", {
                        id: "shield-today",
                        title: "SHIELD: Deep Work Protocol",
                        description: "Automated defense of temporal space. No meetings permitted.",
                        duration,
                        priority: "Urgent",
                        isCompleted: false,
                        transparency: "opaque"
                    }, start)

                    // SLACK INTEGRATION: Automated Defense Status
                    if (aegisSettings.isSlackEnabled && aegisSettings.slackToken) {
                        await SlackService.setFocusMode(aegisSettings.slackToken, duration)
                    }

                    alert("Aegis Shield Activated: Your day and status are now defended.")
                }
            } catch (e) {
                console.error("Shield failed", e)
            }
        } else {
            // SLACK INTEGRATION: Return to standard frequency
            if (aegisSettings.isSlackEnabled && aegisSettings.slackToken) {
                await SlackService.clearStatus(aegisSettings.slackToken)
            }
        }
    }

    return (
        <div className="h-[600px] w-[500px] bg-slate-950 text-white flex flex-col p-6 overflow-hidden relative">
            <div className="absolute top-0 left-0 w-full h-full pointer-events-none opacity-20">
                <div className="absolute -top-[10%] -left-[10%] w-[50%] h-[50%] bg-emerald-500/30 blur-[100px] rounded-full" />
                <div className="absolute -bottom-[10%] -right-[10%] w-[50%] h-[50%] bg-blue-500/30 blur-[100px] rounded-full" />
            </div>

            <div className="relative z-10 flex items-center justify-between mb-8 shrink-0">
                <div className="flex items-center gap-3">
                    <div className="p-2 bg-emerald-500/10 rounded-xl border border-emerald-500/20 shadow-[0_0_15px_rgba(16,185,129,0.2)]">
                        <Command className="h-5 w-5 text-emerald-400" />
                    </div>
                    <div>
                        <h1 className="text-lg font-black tracking-tight text-white uppercase italic">Aegis Flow</h1>
                        <div className="flex items-center gap-1.5 text-[10px] text-emerald-500/70 font-bold uppercase tracking-widest">
                            <Activity className="h-3 w-3" />
                            System Optimal
                        </div>
                    </div>
                </div>

                <div className="flex items-center gap-4">
                    <div
                        onClick={() => onViewChange("mission-list")}
                        className="flex flex-col items-end cursor-pointer hover:opacity-80 transition-opacity"
                    >
                        <span className="text-[10px] font-black text-white leading-none">{missions.length}</span>
                        <span className="text-[7px] font-bold text-slate-500 uppercase tracking-widest">Active Plans</span>
                    </div>
                    <div
                        onClick={handleShieldToggle}
                        className={cn(
                            "flex flex-col items-center justify-center w-10 h-10 rounded-xl border transition-all cursor-pointer",
                            isShieldActive ? "bg-red-500/20 border-red-500/40 shadow-[0_0_15px_rgba(239,68,68,0.2)]" : "bg-slate-900/40 border-white/5 hover:border-white/10"
                        )}
                    >
                        <Shield className={cn("h-4 w-4", isShieldActive ? "text-red-400 animate-pulse" : "text-slate-500")} />
                        <span className="text-[6px] font-black uppercase mt-0.5">{isShieldActive ? "ON" : "OFF"}</span>
                    </div>
                </div>
            </div>

            <div className="flex-1 overflow-y-auto custom-scrollbar -mr-6 pr-6 pb-4 relative z-10">
                {/* Primary Action Zone: Single Massive Glowing Command Button */}
                <div className="relative flex flex-col items-center justify-center mb-10 mt-2">
                    <div className="relative group">
                        <button
                            onClick={() => onViewChange("new-project")}
                            className="relative w-36 h-36 rounded-[40px] bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center transition-all duration-700 hover:scale-110 hover:shadow-[0_0_80px_rgba(16,185,129,0.3)] group-active:scale-95 overflow-hidden"
                        >
                            {/* Internal Dynamic Glow */}
                            <div className="absolute inset-0 bg-gradient-to-tr from-emerald-500/30 via-transparent to-blue-500/20 opacity-0 group-hover:opacity-100 transition-opacity duration-700" />

                            {/* The Glassmorphism Plus */}
                            <div className="relative z-10 w-20 h-20 flex items-center justify-center">
                                <div className="absolute inset-0 bg-white/5 backdrop-blur-xl rounded-full border border-white/10 shadow-[inset_0_0_20px_rgba(255,255,255,0.05)]" />
                                <Plus className="relative z-20 h-10 w-10 text-emerald-400 drop-shadow-[0_0_15px_rgba(52,211,153,0.8)]" strokeWidth={4} />
                            </div>

                            {/* Outer Pulsing Rings */}
                            <div className="absolute inset-0 border-2 border-emerald-400/30 rounded-[40px] scale-90 opacity-0 group-hover:opacity-100 group-hover:scale-110 transition-all duration-700" />
                            <div className="absolute inset-0 border border-emerald-400/20 rounded-[40px] animate-ping opacity-0 group-hover:opacity-50" />
                        </button>

                        {/* Floating Label */}
                        <div className="absolute -bottom-10 left-1/2 -translate-x-1/2 whitespace-nowrap text-center">
                            <span className="text-[12px] font-black text-emerald-500 uppercase tracking-[0.4em] drop-shadow-[0_0_10px_rgba(16,185,129,0.5)]">
                                Initiate Flow
                            </span>
                            <div className="text-[8px] font-black text-slate-500 uppercase tracking-widest mt-1 opacity-60">
                                Projects • Tasks • Habits
                            </div>
                        </div>
                    </div>
                </div>

                {/* Metric System Command Center */}
                <div className="relative mb-8">
                    <FocusMetricSystem
                        deepWorkScheduled={deepWorkMinutes / 60}
                        totalTasks={totalTasks}
                        completedTasks={completedTasks}
                    />
                </div>

                {/* Daily Tactical Timeline */}
                <div className="relative mb-8 bg-slate-900/20 rounded-2xl border border-white/5 p-4 backdrop-blur-sm">
                    <div className="flex justify-between items-center mb-4">
                        <h3 className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] flex items-center gap-2">
                            <Clock className="h-3.5 w-3.5" />
                            Today's Protocol
                        </h3>
                        <span className="text-[9px] font-bold text-emerald-500/50 bg-emerald-500/5 px-2 py-0.5 rounded-full border border-emerald-500/10">
                            {currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                    </div>

                    <div className="space-y-3 max-h-[120px] overflow-y-auto custom-scrollbar pr-2">
                        {todayTasks.length > 0 ? todayTasks.map((task: any) => {
                            const startTime = new Date(task.scheduledStart!)
                            const isPast = startTime < currentTime
                            const isOngoing = isPast && new Date(startTime.getTime() + task.duration * 60000) > currentTime

                            return (
                                <div key={task.id} className={cn(
                                    "flex items-start gap-3 relative pl-4 border-l transition-all",
                                    isOngoing ? "border-emerald-500/50" : "border-slate-800",
                                    isPast && !isOngoing ? "opacity-40" : "opacity-100"
                                )}>
                                    {/* Timeline Dot */}
                                    <div className={cn(
                                        "absolute -left-[4.5px] top-1 w-2 h-2 rounded-full border-2 bg-slate-950",
                                        isOngoing ? "border-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]" : "border-slate-800",
                                        task.priority === "Urgent" && !isPast ? "border-red-500" : ""
                                    )} />

                                    <div className="flex-1 min-w-0">
                                        <div className="flex justify-between items-start gap-2">
                                            <p className="text-[11px] font-bold text-white truncate group-hover:text-emerald-400 transition-colors">
                                                {task.title}
                                            </p>
                                            <span className="text-[9px] font-mono font-bold text-slate-500 whitespace-nowrap">
                                                {startTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                            </span>
                                        </div>
                                        <div className="flex items-center gap-2 mt-0.5">
                                            <span className={cn(
                                                "text-[7px] px-1 rounded font-black uppercase tracking-tighter",
                                                task.isRecurring ? "bg-purple-500/10 text-purple-500" :
                                                    task.priority === "Urgent" ? "bg-red-500/10 text-red-500" :
                                                        task.priority === "High" ? "bg-yellow-500/10 text-yellow-500" :
                                                            "bg-emerald-500/10 text-emerald-500"
                                            )}>
                                                {task.isRecurring ? "HABIT" : task.priority === "Urgent" ? "P1" : task.priority === "High" ? "P2" : "P3"}
                                            </span>
                                            <span className="text-[7px] text-slate-600 font-bold uppercase tracking-widest">{task.duration}m block</span>
                                        </div>
                                    </div>
                                </div>
                            )
                        }) : (
                            <div className="py-4 flex flex-col items-center justify-center opacity-40">
                                <Calendar className="h-4 w-4 text-slate-500 mb-1" />
                                <p className="text-[8px] font-bold text-slate-600 uppercase">Clear Sky Protocol</p>
                            </div>
                        )}
                    </div>
                </div>

                <div className="relative mb-8">
                    <div className="flex justify-between items-center mb-4">
                        <h3 className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] flex items-center gap-2">
                            <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
                            Active Plans ({missions.length})
                        </h3>
                        <Button
                            variant="ghost"
                            size="sm"
                            className="text-[9px] font-bold text-slate-500 hover:text-emerald-400 uppercase tracking-widest gap-2"
                            onClick={() => onViewChange("project")}
                        >
                            <BarChart3 className="h-3 w-3" />
                            Overview
                        </Button>
                    </div>

                    <div className="space-y-3">
                        {missions.length > 0 ? missions.map((mission) => {
                            const mTasks = mission.tasks || []
                            const mCompleted = mTasks.filter(t => t.isCompleted || (t.isRecurring && t.lastCompletedDate === today)).length
                            const mProgress = mTasks.length > 0 ? Math.round((mCompleted / mTasks.length) * 100) : 0

                            return (
                                <Card
                                    key={mission.id}
                                    className="bg-slate-900/40 border border-white/5 shadow-xl backdrop-blur-md hover:border-emerald-500/30 transition-all cursor-pointer group relative overflow-hidden"
                                    onClick={() => onViewChange(`view-project-${mission.id}`)}
                                >
                                    <CardContent className="p-3">
                                        <div className="flex justify-between items-start mb-2">
                                            <div className="max-w-[80%]">
                                                <h2 className="font-bold text-sm text-white group-hover:text-emerald-400 transition-colors truncate">
                                                    {mission.title}
                                                </h2>
                                                <div className="flex items-center gap-2 mt-1">
                                                    <span className="text-[8px] bg-emerald-500/10 text-emerald-500 px-1.5 py-0.5 rounded border border-emerald-500/20 font-bold uppercase tracking-tighter">
                                                        {mTasks.length} Tasks
                                                    </span>
                                                    <span className="text-[8px] text-slate-500 font-bold uppercase tracking-tighter">
                                                        {mProgress}% Complete
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                        <div className="h-1 w-full bg-slate-950 rounded-full overflow-hidden">
                                            <div
                                                className="h-full bg-emerald-500 transition-all duration-500"
                                                style={{ width: `${mProgress}%` }}
                                            />
                                        </div>
                                    </CardContent>
                                </Card>
                            )
                        }) : (
                            <div className="py-12 flex flex-col items-center justify-center border border-dashed border-white/5 rounded-2xl bg-white/[0.02]">
                                <Milestone className="h-8 w-8 text-slate-800 mb-3" />
                                <p className="text-[10px] font-bold text-slate-600 uppercase tracking-widest">No Active Plans</p>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Footer Control Deck */}
            <div className="relative z-10 shrink-0 flex items-center justify-between pt-4 border-t border-white/5 bg-slate-950/50 backdrop-blur-xl">
                <div className="flex items-center gap-4">
                    <button
                        onClick={handleSimulation}
                        className="flex items-center gap-2 text-[10px] font-bold text-slate-600 hover:text-emerald-400 transition-colors uppercase tracking-widest"
                    >
                        <Zap className="h-3 w-3" />
                        Try Demo
                    </button>
                    <a
                        href="https://www.youtube.com/watch?v=Yu7zZvH60ag&list=RDYu7zZvH60ag&start_radio=1"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-2 text-[10px] font-bold text-slate-600 hover:text-emerald-400 transition-colors uppercase tracking-widest no-underline"
                    >
                        <Music className="h-3 w-3" />
                        Sonic Focus
                    </a>
                </div>

                <div className="flex gap-2">
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-600 hover:text-orange-400 hover:bg-orange-400/10 rounded-lg" onClick={handleWipeWeek}>
                        <Trash2 className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-600 hover:text-red-400 hover:bg-red-400/10 rounded-lg" onClick={AuthService.logout}>
                        <LogOut className="h-4 w-4" />
                    </Button>
                    <Button
                        variant="ghost"
                        className="h-8 px-3 text-[10px] font-bold text-slate-600 hover:text-emerald-400 hover:bg-emerald-400/5 rounded-lg border border-transparent hover:border-emerald-500/10"
                        onClick={() => onViewChange("settings")}
                    >
                        <Settings className="h-3.5 w-3.5 mr-2" />
                        SYSTEM
                    </Button>
                </div>
            </div>
        </div >
    )
}
