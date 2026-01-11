import React, { useState, useEffect } from "react"
import { Target, CheckCircle2, Zap, Clock, BarChart3, Play, Square, Pause, MousePointer2, AlertCircle } from "lucide-react"
import { useStorage } from "@plasmohq/storage/hook"
import { Storage } from "@plasmohq/storage"
import { cn } from "~lib/utils"

interface MetricProps {
    totalTasks: number
    completedTasks: number
    deepWorkScheduled: number // Scheduled hours
}

const storage = new Storage({ area: "local" })

export function FocusMetricSystem({ totalTasks, completedTasks, deepWorkScheduled }: MetricProps) {
    // FOCUS METRIC STATE
    // We use standard useState + listener to avoid conflicts with background script
    const [focusState, setFocusState] = useState<any>({
        isActive: false,
        workTabId: null,
        distractionCount: 0,
        lockedTabTitle: ""
    })

    // Initial load & Listener
    useEffect(() => {
        // 1. Initial Get
        chrome.storage.local.get("aegis_focus_state").then((data) => {
            if (data.aegis_focus_state) {
                setFocusState(data.aegis_focus_state)
            }
        })

        // 2. Listen for changes
        const listener = (changes: any, areaName: string) => {
            if (areaName === "local" && changes.aegis_focus_state) {
                // If newValue is undefined (key removed), reset to default
                setFocusState(changes.aegis_focus_state.newValue || {
                    isActive: false,
                    workTabId: null,
                    distractionCount: 0,
                    lockedTabTitle: ""
                })
            }
        }
        chrome.storage.onChanged.addListener(listener)
        return () => chrome.storage.onChanged.removeListener(listener)
    }, [])

    // Local state to show which tab *would* be locked
    const [currentTabTitle, setCurrentTabTitle] = useState("")

    useEffect(() => {
        const fetchTab = async () => {
            const tabs = await chrome.tabs.query({ active: true, currentWindow: true })
            if (tabs[0]?.title) {
                setCurrentTabTitle(tabs[0].title.substring(0, 20) + (tabs[0].title.length > 20 ? "..." : ""))
            }
        }
        fetchTab()
    }, [])

    // STOPWATCH STATE (Deep Work)
    // We count UP from zero.
    const [deepWorkRec, setDeepWorkRec] = useStorage("aegis_deep_work_record", 0) // Recorded Minutes
    const [timerState, setTimerState] = useStorage("aegis_timer_state", {
        isRunning: false,
        startTime: 0
    })
    const [elapsedSeconds, setElapsedSeconds] = useState(0)

    // Sync timer
    useEffect(() => {
        let interval: NodeJS.Timeout
        if (timerState.isRunning && timerState.startTime) {
            // Update elapsed time immediately
            setElapsedSeconds(Math.floor((Date.now() - timerState.startTime) / 1000))

            interval = setInterval(() => {
                setElapsedSeconds(Math.floor((Date.now() - timerState.startTime) / 1000))
            }, 1000)
        } else {
            setElapsedSeconds(0)
        }
        return () => clearInterval(interval)
    }, [timerState.isRunning, timerState.startTime])

    const toggleTimer = () => {
        if (timerState.isRunning) {
            // STOP: Add accumulated time to record
            const sessionMinutes = Math.floor((Date.now() - timerState.startTime) / 60000)
            if (sessionMinutes > 0) {
                setDeepWorkRec((prev) => (prev || 0) + sessionMinutes)
            }
            setTimerState({ ...timerState, isRunning: false, startTime: 0 })
        } else {
            // START: Begin counting from zero
            setTimerState({ ...timerState, isRunning: true, startTime: Date.now() })
        }
    }

    const toggleFocusMode = async (e?: React.MouseEvent) => {
        if (e) {
            e.preventDefault()
            e.stopPropagation()
        }

        if (focusState?.isActive) {
            // Send unlock message to background
            chrome.runtime.sendMessage({ action: "AEGIS_CLEAR_FOCUS" })
        } else {
            // Lock Current Tab
            // From Popup, we MUST query the tab ID explicitly
            const tabs = await chrome.tabs.query({ active: true, currentWindow: true })
            if (tabs[0]?.id) {
                chrome.runtime.sendMessage({
                    action: "AEGIS_SET_WORK_TAB",
                    tabId: tabs[0].id
                })
            } else {
                console.error("No active tab found to lock")
            }
        }
    }

    // CALCULATED STATS
    // Use currentScore from background script, not calculated from distractionCount
    const activeFocusScore = focusState?.currentScore ?? 100
    const totalDeepWorkHours = deepWorkScheduled + ((deepWorkRec || 0) / 60)

    // Display Logic
    const displayFocusScore = focusState?.isActive ? activeFocusScore : 100
    const displayTabName = focusState?.isActive
        ? ((focusState.lockedTabTitle || "").substring(0, 15) + ((focusState.lockedTabTitle || "").length > 15 ? "..." : ""))
        : currentTabTitle

    const formatTime = (totalSeconds: number) => {
        const h = Math.floor(totalSeconds / 3600)
        const m = Math.floor((totalSeconds % 3600) / 60)
        const s = totalSeconds % 60
        if (h > 0) {
            return `${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`
        }
        return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`
    }

    return (
        <div className="relative z-10 bg-slate-900/40 rounded-2xl border border-white/5 p-4 backdrop-blur-md">
            <div className="flex items-center justify-between mb-4">
                <h3 className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] flex items-center gap-2">
                    <BarChart3 className="h-3.5 w-3.5" />
                    Metric System
                </h3>
                <div className="flex items-center gap-1.5 bg-emerald-500/10 px-2 py-1 rounded-full border border-emerald-500/20">
                    <Zap className="h-3 w-3 text-emerald-400" />
                    <span className="text-[9px] font-black text-emerald-400 uppercase tracking-wider">Live</span>
                </div>
            </div>

            <div className="grid grid-cols-3 gap-3 mb-4">
                {/* 1. DEEP WORK (Stopwatch) */}
                <div className="bg-slate-950/60 border border-white/5 rounded-xl p-3 hover:border-emerald-500/20 transition-all group relative overflow-hidden">
                    <div className="flex items-center justify-between mb-2 relative z-10">
                        <div className="flex items-center gap-2">
                            <div className="p-1.5 bg-emerald-500/10 rounded-lg border border-emerald-500/20">
                                <Clock className={cn("h-3.5 w-3.5 text-emerald-400", timerState.isRunning && "animate-pulse")} />
                            </div>
                            <span className="text-[8px] font-bold text-slate-500 uppercase tracking-widest">Deep Work</span>
                        </div>
                    </div>

                    <div className="relative z-10">
                        {timerState.isRunning ? (
                            <div className="flex flex-col">
                                <span className="text-2xl font-black text-white font-mono tracking-wider">
                                    {formatTime(activeFocusScore > 0 ? elapsedSeconds : elapsedSeconds)} {/* Just elapsedSeconds */}
                                    {formatTime(elapsedSeconds)}
                                </span>
                                <button onClick={toggleTimer} className="text-[9px] font-bold text-red-400 hover:text-red-300 uppercase tracking-widest text-left mt-1 flex items-center gap-1">
                                    <Square size={8} fill="currentColor" /> End Session
                                </button>
                            </div>
                        ) : (
                            <div className="flex flex-col">
                                <div className="flex items-baseline gap-1">
                                    <span className="text-2xl font-black text-white group-hover:text-emerald-400 transition-colors">
                                        {totalDeepWorkHours.toFixed(1)}
                                    </span>
                                    <span className="text-[10px] font-bold text-slate-600">hrs</span>
                                </div>
                                <button onClick={toggleTimer} className="text-[9px] font-bold text-emerald-500 hover:text-emerald-400 uppercase tracking-widest text-left mt-1 flex items-center gap-1">
                                    <Play size={8} fill="currentColor" /> Start Flow
                                </button>
                            </div>
                        )}
                    </div>
                </div>

                {/* 2. FOCUS SCORE (Tab Tracking) */}
                <div className="bg-slate-950/60 border border-white/5 rounded-xl p-3 hover:border-yellow-500/20 transition-all group relative">
                    <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                            <div className={cn("p-1.5 rounded-lg border transition-colors", focusState?.isActive ? "bg-yellow-500/20 border-yellow-500/40" : "bg-yellow-500/10 border-yellow-500/20")}>
                                <Target className="h-3.5 w-3.5 text-yellow-400" />
                            </div>
                            <span className="text-[8px] font-bold text-slate-500 uppercase tracking-widest">Focus</span>
                        </div>
                    </div>

                    <div className="flex flex-col">
                        <div className="flex items-baseline gap-1">
                            <span className={cn(
                                "text-2xl font-black transition-colors",
                                displayFocusScore >= 80 ? "text-emerald-400" : displayFocusScore >= 60 ? "text-yellow-400" : "text-orange-400"
                            )}>
                                {Math.round(displayFocusScore)}
                            </span>
                            <span className="text-[10px] font-bold text-slate-600">%</span>
                        </div>

                        {focusState?.isActive ? (
                            <div className="mt-1">
                                <div className="text-[9px] font-bold text-slate-500 mb-1" title={focusState?.lockedTabTitle}>
                                    {displayTabName}
                                </div>
                                <button onClick={toggleFocusMode} className="text-[9px] font-bold text-orange-400 hover:text-orange-300 uppercase tracking-widest flex items-center gap-1">
                                    <Pause size={8} fill="currentColor" /> Unlock Tab
                                </button>
                            </div>
                        ) : (
                            <button onClick={toggleFocusMode} className="text-[9px] font-bold text-yellow-500 hover:text-yellow-400 uppercase tracking-widest mt-1 flex items-center gap-1" title={currentTabTitle ? `Lock: ${currentTabTitle}` : "Lock Current Tab"}>
                                <MousePointer2 size={8} /> Lock: {displayTabName || "Current"}
                            </button>
                        )}
                    </div>
                </div>

                {/* 3. TASKS DONE */}
                <div className="bg-slate-950/60 border border-white/5 rounded-xl p-3 hover:border-purple-500/20 transition-all group">
                    <div className="flex items-center gap-2 mb-2">
                        <div className="p-1.5 bg-purple-500/10 rounded-lg border border-purple-500/20">
                            <CheckCircle2 className="h-3.5 w-3.5 text-purple-400" />
                        </div>
                        <span className="text-[8px] font-bold text-slate-500 uppercase tracking-widest">Done</span>
                    </div>
                    <div className="flex items-baseline gap-1">
                        <span className="text-2xl font-black text-white group-hover:text-purple-400 transition-colors">
                            {completedTasks}
                        </span>
                        <span className="text-[10px] font-bold text-slate-600">/ {totalTasks}</span>
                    </div>
                    <div className="text-[8px] font-bold text-slate-600 uppercase mt-1">
                        Tasks Executed
                    </div>
                </div>
            </div>

            {focusState?.isActive && (
                <div className="mt-2 flex items-center gap-2 bg-yellow-500/10 border border-yellow-500/20 p-2 rounded-lg animate-pulse">
                    <AlertCircle size={12} className="text-yellow-500" />
                    <span className="text-[9px] font-bold text-yellow-500 uppercase tracking-wider">Locked: {focusState?.lockedTabTitle}. Switching reduces score.</span>
                </div>
            )}
        </div>
    )
}
