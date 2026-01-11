import React, { useState, useEffect } from "react"
import { X, CheckCircle2, Calendar, LayoutList, Brain, ChevronUp, ChevronDown, Zap, Shield, Target, Clock, Check, BarChart3, Lock, Music, Sparkles, Activity, RefreshCw } from "lucide-react"
import { useStorage } from "@plasmohq/storage/hook"
import { Storage } from "@plasmohq/storage"
import { type Mission, type Task, type Priority } from "~lib/intelligence"
import { AuthService } from "~lib/auth-service"
import { AegisScheduler } from "~lib/scheduler-service"

// AEGIS FLOW - REINFORCED INLINE CSS (Premium AI Calendar Clone)
const REINFORCED_CSS = `
.aegis-viewport-container {
    position: fixed !important;
    top: 15px !important;
    left: 50% !important;
    transform: translateX(-50%) !important;
    z-index: 2147483647 !important;
    font-family: 'Inter', -apple-system, system-ui, sans-serif !important;
    pointer-events: none !important;
}

.aegis-main-shell {
    pointer-events: auto !important;
    transition: all 0.5s cubic-bezier(0.16, 1, 0.3, 1) !important;
    color: #f8fafc !important;
    user-select: none !important;
}

/* PILL STYLING */
.is-pill {
    background: rgba(10, 12, 18, 0.9) !important;
    backdrop-filter: blur(20px) saturate(180%) !important;
    -webkit-backdrop-filter: blur(20px) saturate(180%) !important;
    border: 1px solid rgba(255, 255, 255, 0.1) !important;
    border-radius: 40px !important;
    padding: 8px 18px !important;
    cursor: pointer !important;
    box-shadow: 0 10px 40px -10px rgba(0, 0, 0, 0.7) !important;
    display: flex !important;
    align-items: center !important;
    gap: 12px !important;
}

.is-pill:hover {
    background: rgba(15, 18, 25, 0.98) !important;
    transform: translateY(-2px) !important;
    border-color: rgba(16, 185, 129, 0.4) !important;
}

.aegis-icon-orb {
    width: 28px !important;
    height: 28px !important;
    border-radius: 50% !important;
    background: rgba(16, 185, 129, 0.1) !important;
    border: 1px solid rgba(16, 185, 129, 0.3) !important;
    display: flex !important;
    align-items: center !important;
    justify-content: center !important;
    color: #10b981 !important;
}

.aegis-pill-title {
    font-size: 13px !important;
    font-weight: 700 !important;
    letter-spacing: -0.01em !important;
}

/* PANEL STYLING */
.is-expanded {
    width: 400px !important;
    background: #020617 !important;
    background: linear-gradient(180deg, rgba(15, 23, 42, 0.99), rgba(2, 6, 23, 0.99)) !important;
    backdrop-filter: blur(40px) saturate(200%) !important;
    border: 1px solid rgba(255, 255, 255, 0.15) !important;
    border-radius: 24px !important;
    box-shadow: 0 50px 100px -20px rgba(0, 0, 0, 1) !important;
    overflow: hidden !important;
}

.aegis-header {
    display: flex !important;
    justify-content: space-between !important;
    align-items: center !important;
    padding: 24px !important;
    border-bottom: 1px solid rgba(255, 255, 255, 0.05) !important;
}

.aegis-brand-main {
    font-weight: 950 !important;
    font-size: 18px !important;
    letter-spacing: -0.02em !important;
}

.aegis-score-badge {
    display: flex !important;
    align-items: center !important;
    gap: 6px !important;
    background: rgba(16, 185, 129, 0.1) !important;
    color: #10b981 !important;
    padding: 4px 10px !important;
    border-radius: 20px !important;
    font-size: 11px !important;
    font-weight: 700 !important;
}

/* TASK LISTS & CARDS */
.aegis-body {
    max-height: 400px !important;
    overflow-y: auto !important;
    padding: 16px !important;
}

.aegis-task-card {
    background: rgba(255, 255, 255, 0.02) !important;
    border: 1px solid rgba(255, 255, 255, 0.05) !important;
    border-radius: 12px !important;
    padding: 16px !important;
    margin-bottom: 10px !important;
    display: flex !important;
    gap: 14px !important;
    cursor: pointer !important;
    transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1) !important;
}

.aegis-task-card:hover {
    background: rgba(255, 255, 255, 0.04) !important;
    border-color: rgba(16, 185, 129, 0.3) !important;
    transform: scale(1.02) !important;
}

.aegis-task-card.is-done {
    opacity: 0.3 !important;
    filter: grayscale(0.8) !important;
}

.aegis-check-circle {
    width: 20px !important;
    height: 20px !important;
    border-radius: 6px !important;
    border: 1.5px solid rgba(255, 255, 255, 0.15) !important;
    display: flex !important;
    align-items: center !important;
    justify-content: center !important;
    transition: all 0.2s !important;
    margin-top: 2px !important;
}

.is-done .aegis-check-circle {
    background: #10b981 !important;
    border-color: #10b981 !important;
    color: #020617 !important;
}

.aegis-task-content { flex: 1 !important; }

.aegis-task-header { display: flex !important; justify-content: space-between !important; align-items: flex-start !important; }

.aegis-task-title { 
    font-weight: 700 !important; 
    font-size: 14px !important; 
    color: white !important;
    margin-bottom: 4px !important;
}

.aegis-task-meta {
    display: flex !important;
    align-items: center !important;
    gap: 12px !important;
    margin-top: 8px !important;
}

.aegis-meta-item {
    display: flex !important;
    align-items: center !important;
    gap: 4px !important;
    font-size: 10px !important;
    color: #94a3b8 !important;
}

.priority-urgent { color: #ef4444 !important; font-weight: 800 !important; }
.priority-high { color: #f59e0b !important; font-weight: 700 !important; }
.priority-normal { color: #10b981 !important; font-weight: 700 !important; }

/* SCROLLBAR */
.custom-scrollbar::-webkit-scrollbar { width: 3px !important; }
.custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(255, 255, 255, 0.1) !important; border-radius: 10px !important; }

.aegis-footer {
    padding: 16px 24px !important;
    background: rgba(0, 0, 0, 0.2) !important;
    border-top: 1px solid rgba(255, 255, 255, 0.05) !important;
    display: flex !important;
    justify-content: space-between !important;
    align-items: center !important;
}

.aegis-stat {
    font-size: 11px !important;
    color: #475569 !important;
    font-weight: 600 !important;
}

.aegis-stat b { color: #94a3b8 !important; }

.aegis-sonic-btn {
    all: unset !important;
    display: flex !important;
    align-items: center !important;
    gap: 6px !important;
    background: rgba(16, 185, 129, 0.1) !important;
    color: #10b981 !important;
    padding: 6px 12px !important;
    border-radius: 12px !important;
    font-size: 10px !important;
    font-weight: 800 !important;
    cursor: pointer !important;
    transition: all 0.2s !important;
    text-decoration: none !important;
    border: 1px solid rgba(16, 185, 129, 0.2) !important;
}

.aegis-sonic-btn:hover {
    background: rgba(16, 185, 129, 0.2) !important;
    transform: translateY(-1px) !important;
    box-shadow: 0 4px 12px rgba(16, 185, 129, 0.2) !important;
}

.aegis-nav-btn:hover {
    color: #f8fafc !important;
    background: rgba(255,255,255,0.05) !important;
    border-radius: 4px !important;
}

@keyframes spin {
    from { transform: rotate(0deg); }
    to { transform: rotate(360deg); }
}

.animate-spin {
    animation: spin 1s linear infinite !important;
}
`

export const MissionControl: React.FC = () => {
    const [isExpanded, setIsExpanded] = useState(false)
    const [activeTab, setActiveTab] = useState<"plan" | "events">("plan")
    const [selectedDate, setSelectedDate] = useState(new Date())
    const [manualDateOverride, setManualDateOverride] = useState(false) // Track manual date changes
    const [isSyncing, setIsSyncing] = useState(false)
    const [dismissedMeetings, setDismissedMeetings] = useState<string[]>([])
    const [activeView, setActiveView] = useState<'dashboard' | 'mission' | 'settings'>('dashboard')

    // Live link to Aegis Strategic Storage
    const [activeMissions, setActiveMissions] = useStorage<Mission[]>("activeMissions", [])
    const [aegisEvents, setAegisEvents] = useStorage<any[]>("aegis_events", [])

    const missions = activeMissions || []
    const todayStr = new Date().toDateString()

    // URL OBSERVER: Auto-detect Google Calendar Date View (only if not manually overridden)
    useEffect(() => {
        const checkGCalDate = () => {
            // Skip if user manually selected a date
            if (manualDateOverride) return

            // Support: /day/YYYY/M/D
            const dayMatch = window.location.href.match(/day\/(\d{4})\/(\d{1,2})\/(\d{1,2})/)
            if (dayMatch) {
                const [_, y, m, d] = dayMatch
                const viewDate = new Date(parseInt(y), parseInt(m) - 1, parseInt(d))

                // Only update if significantly different (check Day string)
                setSelectedDate(prev => {
                    if (prev.toDateString() !== viewDate.toDateString()) {
                        console.log("Aegis: Detected GCal Navigation ->", viewDate.toDateString())
                        return viewDate
                    }
                    return prev
                })
            }
        }

        const interval = setInterval(checkGCalDate, 1000)
        return () => clearInterval(interval)
    }, [manualDateOverride])

    // REALITY SYNC: Reconcile GCal <-> Aegis
    const performSync = async (interactive: boolean = false) => {
        console.log(`MANUAL SYNC: INITIATED (Interactive: ${interactive})`)
        setIsSyncing(true)

        // VISUAL FEEDBACK: Force at least 800ms spin so user feels the power
        const spinPromise = new Promise(resolve => setTimeout(resolve, 800))

        // Helper to message background for auth
        const msgAuth = (type: "AEGIS_CHECK_AUTH" | "AEGIS_AUTH_LOGIN") => {
            return new Promise<string | null>((resolve) => {
                chrome.runtime.sendMessage({ action: type }, (response) => {
                    if (chrome.runtime.lastError) console.error(chrome.runtime.lastError)
                    resolve(response && response.success ? response.token : null)
                })
            })
        }

        try {
            let token = await msgAuth("AEGIS_CHECK_AUTH")

            // If no token and user explicitly clicked Sync, force login
            if (!token && interactive) {
                console.log("Aegis: Token missing. Elevating permissions.")
                token = await msgAuth("AEGIS_AUTH_LOGIN")
            }

            console.log("MANUAL SYNC: Token status", !!token)

            if (token) {
                // Pass current INT of the missions, checking specifically for drift
                const { missions: updatedMissions, events: realityEvents } = await AegisScheduler.syncReality(token, activeMissions)

                // Only update if difference found (naive check length for now, or just force update)
                // For now, force update to be safe
                await setActiveMissions(updatedMissions)
                await setAegisEvents(realityEvents)
                console.log("Aegis Reality Sync: Complete.")
            } else {
                console.warn("Aegis: Sync aborted. No Auth Token.")
            }
        } catch (e) {
            console.error("Sync Failed", e)
        } finally {
            await spinPromise // Wait for animation
            setIsSyncing(false)
        }
    }

    useEffect(() => {
        performSync(false) // Auto-sync (silent)
    }, []) // Run once on mount

    // Sort and filter tasks for display
    // EXCLUDE "Daily Reality" (Imported Events) from Tactical Plan. They belong in "Calendar Events".
    const allTasks = missions
        .filter(m => m.title !== "Daily Reality")
        .flatMap(m => (m.tasks || []).map(t => ({ ...t, missionId: m.id })))
        .filter(t => {
            if (t.isRecurring) {
                // For habits, hide if completed TODAY (or selected date, handled later)
                // Actually, initial filter should just hide completed if checking that logic
                return t.lastCompletedDate !== todayStr
            }
            return !t.isCompleted
        }) // HIDE COMPLETED to "delete" them from view
        .sort((a, b) => {
            // Sort by time if scheduled, else by priority
            if (a.scheduledStart && b.scheduledStart) return new Date(a.scheduledStart).getTime() - new Date(b.scheduledStart).getTime()
            if (a.priority === "Urgent" && b.priority !== "Urgent") return -1
            if (b.priority === "Urgent") return 1
            return 0
        })

    // DATE-SPECIFIC task counts for footer (matches currently selected date)
    const selectedDateStr = selectedDate.toLocaleDateString("en-CA")
    const completedTasksCount = missions
        .flatMap(m => m.title === "Daily Reality" ? [] : (m.tasks || []))
        .filter(t => {
            // Check if task is relevant for selected date
            const isRelevantForDate = (() => {
                if (t.isRecurring) {
                    // Recurring task: check if it's valid for this date
                    if (t.recurrenceEnds && selectedDateStr > t.recurrenceEnds) return false
                    if (t.scheduledStart) {
                        const scheduledDate = t.scheduledStart.split('T')[0]
                        if (scheduledDate > selectedDateStr) return false
                    }
                    if (t.preferredDate && selectedDateStr < t.preferredDate) return false
                    return true
                }

                // One-time task: check if scheduled/preferred for this date
                if (t.scheduledStart) {
                    return new Date(t.scheduledStart).toLocaleDateString("en-CA") === selectedDateStr
                }
                if (t.preferredDate) return t.preferredDate === selectedDateStr

                // Unscheduled tasks default to today only
                return selectedDateStr === new Date().toLocaleDateString("en-CA")
            })()

            if (!isRelevantForDate) return false

            // Check if completed
            if (t.isRecurring) return t.lastCompletedDate === selectedDate.toDateString()
            return t.isCompleted
        }).length

    const totalTasksCount = missions
        .flatMap(m => m.title === "Daily Reality" ? [] : (m.tasks || []))
        .filter(t => {
            // Same relevance check for total count
            if (t.isRecurring) {
                if (t.recurrenceEnds && selectedDateStr > t.recurrenceEnds) return false
                if (t.scheduledStart) {
                    const scheduledDate = t.scheduledStart.split('T')[0]
                    if (scheduledDate > selectedDateStr) return false
                }
                if (t.preferredDate && selectedDateStr < t.preferredDate) return false
                return true
            }

            if (t.scheduledStart) {
                return new Date(t.scheduledStart).toLocaleDateString("en-CA") === selectedDateStr
            }
            if (t.preferredDate) return t.preferredDate === selectedDateStr

            return selectedDateStr === new Date().toLocaleDateString("en-CA")
        }).length

    const focusScore = missions.length > 0
        ? Math.round(missions.reduce((acc, m) => acc + (m.focusScore || 0), 0) / missions.length)
        : 0

    const toggleTask = async (missionId: string, taskId: string, e: React.MouseEvent) => {
        e.stopPropagation()
        const missions = [...activeMissions]
        const mIdx = missions.findIndex(m => m.id === missionId)
        if (mIdx === -1) return

        const mission = { ...missions[mIdx] }
        const tIdx = mission.tasks.findIndex(t => t.id === taskId)
        if (tIdx === -1) return

        const task = { ...mission.tasks[tIdx] }

        // LOCKING LOGIC REPAIR
        if (task.isLocked) {
            console.log("Task is locked. Interaction prevented.")
            return // Simply exit if locked
        }

        const currentToday = new Date().toDateString()

        if (task.isRecurring) {
            // Habit Logic: Toggle daily completion state
            if (task.lastCompletedDate === currentToday) {
                task.lastCompletedDate = undefined // Unmark
            } else {
                task.lastCompletedDate = currentToday // Mark done for today
            }
            // CRITICAL: Prevent deletion of master calendar event for recurring habits
        } else {
            // Standard Task Logic
            task.isCompleted = !task.isCompleted

            // SYNC: If completed and has a calendar event, clear it from the baseline
            // Only for ONE-OFF tasks
            if (task.isCompleted && task.googleEventId) {
                chrome.runtime.sendMessage({
                    action: "AEGIS_DELETE_EVENT",
                    eventId: task.googleEventId
                })
            }
        }

        mission.tasks[tIdx] = task
        missions[mIdx] = mission

        // AUTO-HIDE logic for completions
        // Note: We avoid auto-archiving recurring missions just because one day is done.
        const allCompleted = mission.tasks.every(t => {
            if (t.isRecurring) return t.lastCompletedDate === currentToday
            return t.isCompleted
        })

        // Only archive if NO recurring tasks exist (pure project)
        if (allCompleted && !mission.tasks.some(t => t.isRecurring)) {
            console.log(`Mission ${mission.title} completed. Auto-archiving.`)
            const updatedMissions = missions.filter(m => m.id !== missionId)
            await setActiveMissions(updatedMissions)
            return
        }

        await setActiveMissions(missions)
    }

    const formatEventTime = (dateTime: string) => {
        if (!dateTime) return "All Day"
        const date = new Date(dateTime)
        return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true })
    }

    const getScheduledLabel = (start?: string) => {
        if (!start) return "Auto-scheduling..."
        const date = new Date(start)
        const isToday = date.toDateString() === new Date().toDateString()
        const dayLabel = isToday ? "Today" : date.toLocaleDateString([], { weekday: 'short' })
        const timeLabel = date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', hour12: true })
        return `${dayLabel} @ ${timeLabel}`
    }

    // INTELLIGENT SONIC FOCUS
    const getSonicFocusLink = () => {
        // AI DJ: Analyze current workload to select optimal frequency
        const allTitles = missions.flatMap(m => m.tasks || []).filter(t => !t.isCompleted).map(t => t.title.toLowerCase()).join(" ")

        if (allTitles.includes("math") || allTitles.includes("physic") || allTitles.includes("calc") || allTitles.includes("equation")) {
            return "https://www.youtube.com/watch?v=4rUBt4Vf97M" // Oppenheimer / Tenet / Interstellar Score (Intensity)
        }
        if (allTitles.includes("code") || allTitles.includes("dev") || allTitles.includes("program") || allTitles.includes("hack") || allTitles.includes("engineer")) {
            return "https://www.youtube.com/watch?v=4xDzrJKXOOY" // Cyberpunk / Synthwave (Flow)
        }
        if (allTitles.includes("write") || allTitles.includes("read") || allTitles.includes("study") || allTitles.includes("essay") || allTitles.includes("research")) {
            return "https://www.youtube.com/watch?v=jfKfPfyJRdk" // Lofi Girl / Classical (Calm)
        }

        return "https://www.youtube.com/watch?v=Yu7zZvH60ag" // Default Deep Focus
    }

    // FEATURE: Add Manual Buffer
    const addBuffer = async (event: any) => {
        const missions = [...activeMissions]
        let supportMission = missions.find(m => m.title === "Tactical Support")

        if (!supportMission) {
            supportMission = {
                id: crypto.randomUUID(),
                title: "Tactical Support",
                objective: "Ad-hoc buffer zones and preparation protocols",
                deadline: new Date().toISOString(),
                status: "active",
                focusScore: 100,
                tasks: []
            }
            missions.push(supportMission)
        }

        const bufferId = `buffer-${event.id}`
        // Check for duplicates
        if (supportMission.tasks.some(t => t.id === bufferId)) {
            console.log("Buffer already exists.")
            return
        }

        const evtEnd = new Date(event.end?.dateTime || event.end?.date)
        const bufferEnd = new Date(evtEnd.getTime() + 15 * 60000)

        // 1. Create on Google Calendar FIRST to get ID
        const gcalEvent = {
            summary: `Decompress: ${event.summary || 'Meeting'}`,
            description: "Manual buffer zone.",
            start: { dateTime: evtEnd.toISOString() },
            end: { dateTime: bufferEnd.toISOString() }
        }

        let googleEventId: string | undefined = undefined

        try {
            googleEventId = await new Promise<string | undefined>((resolve) => {
                chrome.runtime.sendMessage({
                    action: "AEGIS_CREATE_EVENT",
                    event: gcalEvent
                }, (response) => {
                    if (response && response.success) {
                        resolve(response.eventId)
                    } else {
                        console.error("Buffer sync failed:", response?.error)
                        resolve(undefined)
                    }
                })
            })
        } catch (e) {
            console.error("Buffer creation exception", e)
        }

        const newTask: Task = {
            id: bufferId,
            title: gcalEvent.summary,
            description: gcalEvent.description || "Manual buffer zone.",
            duration: 15,
            priority: "Low",
            isCompleted: false,
            isFlexible: false,
            scheduledStart: evtEnd.toISOString(),
            scheduledEnd: bufferEnd.toISOString(),
            isRecurring: false,
            googleEventId: googleEventId // Linked immediately
        }

        supportMission.tasks.push(newTask)
        await setActiveMissions(missions)
        console.log("Buffer added. Linked ID:", googleEventId)
    }

    return (
        <div className="aegis-viewport-container">
            <style>{REINFORCED_CSS}</style>

            <div className={`aegis-main-shell ${isExpanded ? 'is-expanded' : 'is-pill'}`}
                onClick={() => !isExpanded && setIsExpanded(true)}>

                {!isExpanded ? (
                    <div className="aegis-pill-content" style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <div className="aegis-icon-orb">
                            {isSyncing ? (
                                <RefreshCw size={14} className="animate-spin" />
                            ) : (
                                <Zap size={14} fill="currentColor" />
                            )}
                        </div>
                        <span className="aegis-pill-title">
                            {(() => {
                                // Calculate actually active tasks for TODAY
                                const activeTaskCount = missions.flatMap(m => m.title === "Daily Reality" ? [] : (m.tasks || [])).filter(t => {
                                    const selDateStr = new Date().toLocaleDateString("en-CA");

                                    if (t.isCompleted) return false // Task is done
                                    if (t.isRecurring && t.lastCompletedDate === todayStr) return false // Habit done today

                                    // STRICT EXCLUSION
                                    if (t.scheduledStart && new Date(t.scheduledStart).toLocaleDateString("en-CA") > selDateStr) return false;
                                    if (t.preferredDate && t.preferredDate > selDateStr) return false;

                                    // Check if task is relevant for TODAY
                                    if (t.scheduledStart && !new Date(t.scheduledStart).toLocaleDateString("en-CA").startsWith(selDateStr)) return false
                                    if (t.preferredDate && t.preferredDate !== selDateStr) return false

                                    // Simplified:
                                    // Unscheduled -> True (Today default)
                                    // Scheduled -> Must match Today

                                    // We already filtered futures above.
                                    // Just return true if no date (Todo for today)
                                    if (!t.scheduledStart && !t.preferredDate) return true;

                                    // If we are here, it matches one of the dates.
                                    return true
                                }).length

                                return activeTaskCount === 0 ? "Init Aegis Flow" : `${activeTaskCount} Task${activeTaskCount > 1 ? 's' : ''} Pending`
                            })()}
                        </span>
                    </div>
                ) : (
                    <div className="aegis-panel-content">
                        <div className="aegis-header">
                            <div>
                                <div className="aegis-brand-main">Aegis Flow</div>
                                <div style={{ fontSize: '10px', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em', marginTop: '4px' }}>
                                    Adaptive Schedule Orchestration
                                </div>
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center' }}>
                                <div className="aegis-score-badge">
                                    <BarChart3 size={12} />
                                    {focusScore}% Focus
                                </div>
                                <button
                                    className={`aegis-close-btn ${isSyncing ? 'animate-spin' : ''}`}
                                    style={{ marginLeft: '8px', color: '#64748b', cursor: 'pointer', background: 'none', border: 'none' }}
                                    onClick={(e) => { e.stopPropagation(); performSync(true); }}
                                    title="Force Reality Sync"
                                >
                                    <RefreshCw size={14} />
                                </button>
                                <button className="aegis-close-btn" style={{ marginLeft: '12px' }} onClick={(e) => { e.stopPropagation(); setIsExpanded(false); }}>
                                    <X size={18} />
                                </button>
                            </div>
                        </div>

                        {/* TAB SWITCHER */}
                        <div style={{ display: 'flex', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                            <button
                                onClick={(e) => { e.stopPropagation(); setActiveTab("plan"); setActiveView('dashboard'); }}
                                style={{
                                    flex: 1,
                                    padding: '12px',
                                    background: 'transparent',
                                    border: 'none',
                                    color: activeTab === 'plan' ? '#10b981' : '#64748b',
                                    fontWeight: 700,
                                    fontSize: '11px',
                                    textTransform: 'uppercase',
                                    borderBottom: activeTab === 'plan' ? '2px solid #10b981' : 'none',
                                    cursor: 'pointer'
                                }}
                            >
                                Tactical Plan
                            </button>
                            <button
                                onClick={(e) => { e.stopPropagation(); setActiveTab("events") }}
                                style={{
                                    flex: 1,
                                    padding: '12px',
                                    background: 'transparent',
                                    border: 'none',
                                    color: activeTab === 'events' ? '#3b82f6' : '#64748b',
                                    fontWeight: 700,
                                    fontSize: '11px',
                                    textTransform: 'uppercase',
                                    borderBottom: activeTab === 'events' ? '2px solid #3b82f6' : 'none',
                                    cursor: 'pointer'
                                }}
                            >
                                Calendar Events
                            </button>
                        </div>

                        {/* WAR ROOM PROTOCOL: Immediate Join Button */}
                        {(() => {
                            const now = new Date().getTime()
                            const upcomingMeeting = aegisEvents.find((e: any) => {
                                // Skip if dismissed
                                if (dismissedMeetings.includes(e.id)) return false

                                const start = new Date(e.start?.dateTime || e.start?.date).getTime()
                                const diff = (start - now) / 60000
                                // Show if starting in 15 mins or started < 10 mins ago
                                return diff > -10 && diff < 15 && (e.hangoutLink || e.location)
                            })

                            if (upcomingMeeting) {
                                const link = upcomingMeeting.hangoutLink || upcomingMeeting.location
                                return (
                                    <div style={{ padding: '12px 16px', background: 'rgba(239, 68, 68, 0.1)', borderBottom: '1px solid rgba(239, 68, 68, 0.2)', boxSizing: 'border-box', width: '100%' }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                                            <div style={{ fontSize: '10px', color: '#ef4444', fontWeight: '800', letterSpacing: '0.05em' }}>
                                                WAR ROOM ACTIVE • IMMINENT OPERATION
                                            </div>
                                            <button
                                                onClick={(e) => { e.stopPropagation(); setDismissedMeetings(prev => [...prev, upcomingMeeting.id]) }}
                                                style={{ background: 'none', border: 'none', color: '#ef4444', opacity: 0.5, cursor: 'pointer', padding: 0 }}
                                            >
                                                <X size={12} />
                                            </button>
                                        </div>
                                        <div style={{ display: 'flex', gap: '8px' }}>
                                            <a
                                                href={link}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                onClick={() => {
                                                    // Auto-dismiss after short delay to allow tab switch
                                                    setTimeout(() => setDismissedMeetings(prev => [...prev, upcomingMeeting.id]), 5000)
                                                }}
                                                style={{
                                                    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
                                                    flex: 1, padding: '10px', borderRadius: '8px',
                                                    background: '#ef4444', color: 'white', fontWeight: '700', fontSize: '12px',
                                                    textDecoration: 'none', boxShadow: '0 4px 12px rgba(239, 68, 68, 0.3)'
                                                }}
                                            >
                                                JOIN {upcomingMeeting.summary.slice(0, 15)}...
                                            </a>
                                            <button style={{
                                                padding: '0 12px', borderRadius: '8px', border: '1px solid rgba(239, 68, 68, 0.3)',
                                                background: 'rgba(255,255,255,0.05)', color: '#ef4444', fontWeight: '600', fontSize: '10px', cursor: 'pointer'
                                            }} onClick={() => addBuffer(upcomingMeeting)} title="Add 15m Buffer After">
                                                + BUFFER
                                            </button>
                                        </div>
                                    </div>
                                )
                            }
                        })()}

                        <div className="aegis-body custom-scrollbar">
                            {activeTab === "plan" ? (
                                <>
                                    {/* DATE NAVIGATOR */}
                                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 8px 12px 8px', marginBottom: '8px', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                                        <button
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                const d = new Date(selectedDate); d.setDate(d.getDate() - 1);
                                                setSelectedDate(d);
                                                setManualDateOverride(true); // Prevent URL observer from overriding
                                            }}
                                            className="aegis-nav-btn"
                                            style={{ background: 'transparent', border: 'none', color: '#94a3b8', cursor: 'pointer', padding: '4px' }}
                                        >
                                            <ChevronDown size={16} style={{ transform: 'rotate(90deg)' }} />
                                        </button>
                                        <div style={{ fontSize: '12px', fontWeight: '700', color: '#e2e8f0', letterSpacing: '0.05em', textTransform: 'uppercase' }}>
                                            {selectedDate.toDateString() === new Date().toDateString() ? "Today" : selectedDate.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}
                                        </div>
                                        <button
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                const d = new Date(selectedDate); d.setDate(d.getDate() + 1);
                                                setSelectedDate(d);
                                                setManualDateOverride(true); // Prevent URL observer from overriding
                                            }}
                                            className="aegis-nav-btn"
                                            style={{ background: 'transparent', border: 'none', color: '#94a3b8', cursor: 'pointer', padding: '4px' }}
                                        >
                                            <ChevronDown size={16} style={{ transform: 'rotate(-90deg)' }} />
                                        </button>
                                    </div>

                                    {/* FILTERED TASKS */}
                                    {(() => {
                                        // 1. Current view tasks (Strict matches for selectedDate)
                                        const currentTasks = allTasks.filter(task => {
                                            const selDateStr = selectedDate.toLocaleDateString("en-CA");

                                            // Check recurrence
                                            if (task.isRecurring) {
                                                // END Bound
                                                if (task.recurrenceEnds && selDateStr > task.recurrenceEnds) return false;

                                                // STRICT START/SCHEDULE CHECK
                                                // If the scheduler put this on Jan 12, do NOT show on Jan 11.
                                                if (task.scheduledStart) {
                                                    const scheduledDate = task.scheduledStart.split('T')[0];
                                                    // If scheduled for future, hide
                                                    if (scheduledDate > selDateStr) return false;
                                                }

                                                // REALITY VERIFICATION (Anti-Zombie Logic)
                                                // Only check for Today. Future events might not be loaded in 'aegisEvents' yet.
                                                if (selDateStr === new Date().toLocaleDateString("en-CA") && task.googleEventId && aegisEvents && aegisEvents.length > 0) {
                                                    const hasRealInstance = aegisEvents.some((e: any) => {
                                                        // Check ID (Master or Instance)
                                                        const isMatch = e.id === task.googleEventId || e.recurringEventId === task.googleEventId
                                                        if (!isMatch) return false

                                                        // Check Date
                                                        const eDate = (e.start.dateTime || e.start.date || "").split('T')[0]
                                                        return eDate === selDateStr
                                                    })

                                                    if (!hasRealInstance) return false // User killed it in GCal, so we hide it here.
                                                }

                                                // Global Start Date Bound
                                                if (task.preferredDate && selDateStr < task.preferredDate) return false;

                                                return true;
                                            }

                                            // Check strict dates
                                            if (task.scheduledStart) {
                                                // Robust Check: Compare YYYY-MM-DD in LOCAL TIME
                                                // This fixes the bug where Late Night UTC tasks disappear
                                                return new Date(task.scheduledStart).toLocaleDateString("en-CA") === selDateStr
                                            }
                                            if (task.preferredDate) return task.preferredDate === selDateStr;

                                            // FALLBACK SAFETY GUARD:
                                            // Ensure no future tasks accidentally leak into Today via the default fallback
                                            if (task.scheduledStart) {
                                                if (new Date(task.scheduledStart).toLocaleDateString("en-CA") > selDateStr) return false
                                            }
                                            if (task.preferredDate && task.preferredDate > selDateStr) return false;

                                            // Unscheduled defaults to Today Only
                                            return selectedDate.toDateString() === new Date().toDateString();
                                        });

                                        // 2. Upcoming tasks
                                        const futureTasks = allTasks.filter(task => {
                                            if (task.isCompleted) return false;

                                            const todayEnd = new Date(selectedDate);
                                            todayEnd.setHours(23, 59, 59, 999);

                                            // Recurring tasks logic
                                            if (task.isRecurring) {
                                                const prefDate = task.preferredDate ? new Date(task.preferredDate) : null;
                                                // If preferred date is in future > todayEnd
                                                if (prefDate && prefDate > todayEnd) return true;
                                                return false;
                                            }

                                            // Scheduled tasks logic
                                            if (task.scheduledStart) {
                                                const startDate = new Date(task.scheduledStart);
                                                return startDate > todayEnd;
                                            }

                                            // Preferred Date logic
                                            if (task.preferredDate) {
                                                // preferredDate is usually YYYY-MM-DD
                                                return task.preferredDate > selectedDate.toLocaleDateString("en-CA");
                                            }

                                            // Deadline Logic (Catch-all for upcoming inputs)
                                            if (task.deadline) {
                                                const dDate = new Date(task.deadline).toLocaleDateString("en-CA");
                                                const todayStr = selectedDate.toLocaleDateString("en-CA");
                                                if (dDate > todayStr) return true;
                                            }

                                            return false;
                                        });

                                        return (
                                            <>
                                                {currentTasks.length === 0 ? (
                                                    <div style={{ textAlign: 'center', padding: '30px 0', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                                                        <Shield size={24} style={{ color: '#334155', marginBottom: '12px' }} />
                                                        <div style={{ color: '#475569', fontSize: '13px', fontWeight: '600' }}>No Active Threats</div>
                                                        <div style={{ color: '#334155', fontSize: '11px', marginTop: '4px' }}>Sector Clear.</div>
                                                    </div>
                                                ) : (
                                                    currentTasks.map((task: any, idx: number) => (
                                                        <div
                                                            key={task.id || idx}
                                                            className={`aegis-task-card ${task.isCompleted ? 'is-done' : ''}`}
                                                            onClick={(e) => toggleTask(task.missionId, task.id, e)}
                                                            style={{ cursor: task.isLocked ? 'not-allowed' : 'pointer', opacity: task.isLocked ? 0.8 : 1 }}
                                                        >
                                                            <div className="aegis-check-circle" style={{ borderColor: task.isLocked ? '#475569' : undefined }}>
                                                                {task.isLocked ? <Lock size={10} className="text-slate-500" /> : (task.isCompleted && <Check size={14} strokeWidth={3} />)}
                                                            </div>
                                                            <div className="aegis-task-content">
                                                                <div className="aegis-task-header">
                                                                    <div className="aegis-task-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                                        {task.title}
                                                                        {task.isFlexible && <Sparkles size={10} style={{ color: '#10b981' }} />}
                                                                        {task.isRecurring && <Activity size={10} className="animate-pulse" style={{ color: '#a855f7' }} />}
                                                                    </div>
                                                                    {task.isLocked && <Lock size={10} style={{ color: '#ef4444', animation: 'pulse 2s infinite' }} />}
                                                                </div>

                                                                {/* HUD Subtasks */}
                                                                {task.subtasks && task.subtasks.length > 0 && (
                                                                    <div style={{ marginTop: '8px', borderLeft: '1px solid rgba(255,255,255,0.05)', paddingLeft: '12px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                                                                        {task.subtasks.map((st: any) => (
                                                                            <div key={st.id} style={{ fontSize: '10px', color: st.isCompleted ? '#475569' : '#94a3b8', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                                                                <div style={{ width: '4px', height: '4px', borderRadius: '50%', background: st.isCompleted ? '#10b981' : '#334155' }} />
                                                                                <span style={{ textDecoration: st.isCompleted ? 'line-through' : 'none' }}>{st.title}</span>
                                                                            </div>
                                                                        ))}
                                                                    </div>
                                                                )}

                                                                <div className="aegis-task-meta">
                                                                    <div className="aegis-meta-item">
                                                                        <Clock size={10} />
                                                                        {task.duration}m
                                                                    </div>
                                                                    <div className="aegis-meta-item">
                                                                        <Calendar size={10} />
                                                                        {/* DYNAMIC LABEL LOGIC */}
                                                                        {task.isRecurring ? (
                                                                            task.preferredTime ? `Daily @ ${task.preferredTime}` : "Daily Pattern"
                                                                        ) : (
                                                                            getScheduledLabel(task.scheduledStart)
                                                                        )}
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    ))
                                                )}

                                                {/* UPCOMING / FUTURE SECTION */}
                                                {futureTasks.length > 0 && selectedDate.toDateString() === new Date().toDateString() && (
                                                    <div style={{ marginTop: '16px' }}>
                                                        <div style={{ fontSize: '10px', fontWeight: '700', color: '#475569', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '8px', paddingLeft: '4px' }}>
                                                            Approaching Horizons ({futureTasks.length})
                                                        </div>
                                                        {futureTasks.slice(0, 5).map((task: any, idx: number) => (
                                                            <div key={'fut-' + idx} style={{
                                                                background: 'rgba(255,255,255,0.01)',
                                                                border: '1px dashed rgba(255,255,255,0.05)',
                                                                borderRadius: '8px',
                                                                padding: '10px',
                                                                marginBottom: '6px',
                                                                display: 'flex',
                                                                alignItems: 'center',
                                                                gap: '10px',
                                                                opacity: 0.6
                                                            }}>
                                                                <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#3b82f6' }} />
                                                                <div style={{ flex: 1 }}>
                                                                    <div style={{ fontSize: '12px', color: '#94a3b8', fontWeight: '600' }}>{task.title}</div>
                                                                    <div style={{ fontSize: '10px', color: '#64748b' }}>
                                                                        {task.isRecurring ? `Starts ${task.preferredDate || 'Soon'}` : (
                                                                            task.scheduledStart ? new Date(task.scheduledStart).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' }) : (task.deadline || 'Upcoming')
                                                                        )}
                                                                    </div>
                                                                </div>
                                                            </div>
                                                        ))}
                                                    </div>
                                                )}
                                            </>
                                        )
                                    })()}
                                </>
                            ) : (
                                // CALENDAR EVENTS VIEW
                                <>
                                    {/* DATE NAVIGATOR (Same as Tactical Plan) */}
                                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 8px 12px 8px', marginBottom: '8px', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                                        <button
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                const d = new Date(selectedDate); d.setDate(d.getDate() - 1);
                                                setSelectedDate(d);
                                                setManualDateOverride(true);
                                            }}
                                            className="aegis-nav-btn"
                                            style={{ background: 'transparent', border: 'none', color: '#94a3b8', cursor: 'pointer', padding: '4px' }}
                                        >
                                            <ChevronDown size={16} style={{ transform: 'rotate(90deg)' }} />
                                        </button>
                                        <div style={{ fontSize: '12px', fontWeight: '700', color: '#e2e8f0', letterSpacing: '0.05em', textTransform: 'uppercase' }}>
                                            {selectedDate.toDateString() === new Date().toDateString() ? "Today" : selectedDate.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}
                                        </div>
                                        <button
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                const d = new Date(selectedDate); d.setDate(d.getDate() + 1);
                                                setSelectedDate(d);
                                                setManualDateOverride(true);
                                            }}
                                            className="aegis-nav-btn"
                                            style={{ background: 'transparent', border: 'none', color: '#94a3b8', cursor: 'pointer', padding: '4px' }}
                                        >
                                            <ChevronDown size={16} style={{ transform: 'rotate(-90deg)' }} />
                                        </button>
                                    </div>

                                    {/* FILTERED EVENTS */}
                                    {aegisEvents && aegisEvents.length > 0 ? (
                                        (() => {
                                            const filteredEvents = aegisEvents.filter(event => {
                                                // Filter events to match selected date
                                                const eventDate = new Date(event.start?.dateTime || event.start?.date)
                                                const eventDateStr = eventDate.toLocaleDateString("en-CA")
                                                return eventDateStr === selectedDateStr
                                            })

                                            return filteredEvents.length > 0 ? (
                                                filteredEvents.map((event, idx) => {
                                                    const isAllDay = !!event.start.date
                                                    const eventTime = new Date(event.start?.dateTime || event.start?.date)
                                                    const isPast = !isAllDay && eventTime < new Date()

                                                    return (
                                                        <div key={idx} className="aegis-task-card" style={{ opacity: isPast ? 0.5 : 1, position: 'relative' }}>
                                                            <div style={{ width: '4px', background: isAllDay ? '#3b82f6' : '#f97316', borderRadius: '2px', marginRight: '12px' }} />
                                                            <div className="aegis-task-content">
                                                                <div className="aegis-task-title" style={{ fontSize: '13px', color: '#e2e8f0' }}>{event.summary}</div>
                                                                <div className="aegis-task-meta">
                                                                    <div className="aegis-meta-item" style={{ color: '#94a3b8' }}>
                                                                        {isAllDay ? <Calendar size={10} /> : <Clock size={10} />}
                                                                        {isAllDay ? "All Day" : eventTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                                                    </div>
                                                                    <div className="aegis-meta-item" style={{ color: '#64748b' }}>
                                                                        {event.description ? 'Has details' : 'Event'}
                                                                    </div>
                                                                </div>
                                                            </div>
                                                            {/* MANUAL BUFFER ACTION: Only for time-specific, future events */}
                                                            {!isPast && !isAllDay && (
                                                                <button
                                                                    onClick={(e) => { e.stopPropagation(); addBuffer(event); }}
                                                                    style={{
                                                                        background: 'rgba(255,255,255,0.05)',
                                                                        border: '1px solid rgba(255,255,255,0.1)',
                                                                        borderRadius: '6px',
                                                                        color: '#94a3b8',
                                                                        fontSize: '9px',
                                                                        fontWeight: '700',
                                                                        padding: '4px 8px',
                                                                        cursor: 'pointer',
                                                                        marginLeft: '8px'
                                                                    }}
                                                                >
                                                                    + COMPRESS
                                                                </button>
                                                            )}
                                                        </div>
                                                    )
                                                })
                                            ) : (
                                                <div style={{ textAlign: 'center', padding: '60px 0' }}>
                                                    <Calendar size={32} style={{ color: '#1e293b', marginBottom: '16px' }} />
                                                    <div style={{ color: '#475569', fontSize: '13px', fontWeight: '600' }}>No Events on This Date</div>
                                                    <div style={{ color: '#334155', fontSize: '11px', marginTop: '4px' }}>Your calendar is clear.</div>
                                                </div>
                                            )
                                        })()
                                    ) : (
                                        <div style={{ textAlign: 'center', padding: '60px 0' }}>
                                            <Calendar size={32} style={{ color: '#1e293b', marginBottom: '16px' }} />
                                            <div style={{ color: '#475569', fontSize: '13px', fontWeight: '600' }}>No Events Synced</div>
                                            <div style={{ color: '#334155', fontSize: '11px', marginTop: '4px' }}>Connect your calendar to view events.</div>
                                        </div>
                                    )}
                                </>
                            )}

                            <div className="aegis-footer">
                                <div className="aegis-stat">
                                    Completed: <b>{completedTasksCount}</b>/{totalTasksCount}
                                </div>
                                <a
                                    href={getSonicFocusLink()}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="aegis-sonic-btn"
                                    onClick={(e) => e.stopPropagation()}
                                >
                                    <Music size={12} />
                                    SONIC FOCUS
                                </a>
                            </div>
                        </div>
                    </div>
                )
                }
            </div>
        </div>
    )
}
