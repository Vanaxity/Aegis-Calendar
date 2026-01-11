import { useState, useEffect, useRef } from "react"
import { Calendar as CalendarIcon, Sparkles, ArrowRight, BrainCircuit, AlertCircle, ArrowLeft, CheckCircle2, Trash2, Zap, Shield, Clock, Hourglass, Plus, Mic, MicOff, Activity } from "lucide-react"
import { IntelligenceEngine, type Task, type Mission } from "~lib/intelligence"
import { AuthService } from "~lib/auth-service"
import { CalendarService } from "~lib/calendar-service"
import { AegisScheduler } from "~lib/scheduler-service"
import { VoiceService } from "~lib/voice-service"

import { Button } from "~components/ui/button"
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from "~components/ui/card"
import { Calendar } from "~components/ui/calendar"
import { Textarea } from "~components/ui/textarea"
import { cn } from "~lib/utils"

import { useStorage } from "@plasmohq/storage/hook"

export function GoalInput({ onBack, mode = "view", projectId }: { onBack?: () => void, mode?: "view" | "new", projectId?: string }) {
    const [activeMissions, setActiveMissions] = useStorage<Mission[]>("activeMissions", [])

    const [virtualMission, setVirtualMission] = useState<Mission | null>(null)

    const [goalText, setGoalText] = useState("")
    const [date, setDate] = useState<Date | undefined>(undefined)
    const [isCalendarOpen, setIsCalendarOpen] = useState(false)
    const [isLoading, setIsLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)

    const [isSyncing, setIsSyncing] = useState(false)
    const [syncSuccess, setSyncSuccess] = useState(false)

    // Voice State
    const [isListening, setIsListening] = useState(false)
    const recognitionRef = useRef<any>(null)

    const toggleVoice = () => {
        if (isListening) {
            if (recognitionRef.current) recognitionRef.current.stop()
            setIsListening(false)
        } else {
            setIsListening(true)
            recognitionRef.current = VoiceService.startListening(
                (text) => {
                    setGoalText(prev => prev + (prev ? " " : "") + text)
                    setIsListening(false)
                },
                (err) => {
                    console.error("Voice Error:", err)
                    setError("Voice recognition failed. Check permissions.")
                    setIsListening(false)
                },
                () => setIsListening(false)
            )
        }
    }

    const [virtualMissions, setVirtualMissions] = useState<Mission[]>([])

    // Effects
    useEffect(() => {
        if (mode === "view" && activeMissions.length > 0) {
            const mission = projectId
                ? activeMissions.find(m => m.id === projectId)
                : activeMissions[activeMissions.length - 1]

            if (mission) {
                setVirtualMissions([mission])
                setGoalText(mission.title)
                setDate(new Date(mission.deadline))
            }
        }
    }, [activeMissions, mode, projectId])

    const handleClearState = () => {
        setVirtualMissions([])
        setGoalText("")
        setDate(undefined)
        setError(null)
    }

    const handleIgnite = async () => {
        if (!goalText) return
        setIsLoading(true)
        setError(null)

        try {
            const dStr = date?.toLocaleDateString("en-CA")
            const missions = await IntelligenceEngine.decomposeGoal(goalText, dStr)

            // AUTOMATED EXECUTION PROTOCOL (Skip Preview)
            await executeMissions(missions)
        } catch (e: any) {
            console.error(e)
            setError(`Architecture Failed: ${e.message || "Unknown error"}`)
        } finally {
            setIsLoading(false)
        }
    }

    const executeMissions = async (missionsToExecute: Mission[]) => {
        setIsSyncing(true)
        setError(null)
        try {
            const token = await AuthService.login()
            // Optional: Wipe only if requested, but for "Ignite" we usually want a clean slate or smart merge.
            // Keeping wipe for now as it ensures fresh optimized schedule.
            await CalendarService.wipeWeeklyAegisTasks(token)

            const finalMissions: Mission[] = []
            for (const mission of missionsToExecute) {
                const { tasks: scheduledTasks, focusScore } = await AegisScheduler.autoScheduleMission(token, mission)
                finalMissions.push({ ...mission, tasks: scheduledTasks, focusScore })
            }

            // Merge with existing active missions
            const existing = [...activeMissions]
            finalMissions.forEach(newM => {
                const idx = existing.findIndex(e => e.title === newM.title && e.status === "active")
                if (idx !== -1) {
                    existing[idx] = newM
                } else {
                    existing.push(newM)
                }
            })

            await setActiveMissions(existing)
            setSyncSuccess(true)
            setTimeout(() => {
                setSyncSuccess(false)
                if (onBack) onBack()
            }, 1500)
        } catch (e: any) {
            console.error("Aegis Flow Error:", e)
            setError("Temporal Conflict: Neural bridge failed.")
        } finally {
            setIsSyncing(false)
        }
    }

    if (mode === "view") {
        if (virtualMissions.length === 0) {
            return (
                <div className="h-[600px] w-full bg-slate-950 flex flex-col items-center justify-center text-slate-500">
                    <p className="font-bold uppercase tracking-widest text-[10px] animate-pulse">Retrieving Mission Data...</p>
                    <button onClick={onBack} className="mt-4 text-[9px] underline hover:text-white">Return</button>
                </div>
            )
        }

        return (
            <div className="h-[600px] w-full bg-slate-950 p-6 overflow-y-auto custom-scrollbar relative">
                <div className="sticky top-0 left-0 w-full z-30 bg-slate-950/80 backdrop-blur-md pb-4 pt-2 -mt-2 mb-4 border-b border-white/5">
                    <div className="flex items-center gap-4">
                        <Button variant="ghost" size="icon" onClick={onBack} className="text-slate-500 hover:text-white rounded-xl bg-white/5 border border-white/5">
                            <ArrowLeft className="h-5 w-5" />
                        </Button>
                        <div>
                            <h2 className="text-xl font-black text-white leading-none uppercase italic">Mission Details</h2>
                        </div>
                    </div>
                </div>

                <div className="space-y-8 pb-32">
                    {virtualMissions.map((mission, mIdx) => (
                        <div key={mission.id || mIdx} className="space-y-4">
                            <h3 className="text-[10px] font-black text-emerald-500 uppercase tracking-[0.3em] pl-1">
                                {mission.title}
                            </h3>
                            <div className="space-y-3">
                                {mission.tasks.map((task, i) => (
                                    <Card key={i} className={cn(
                                        "bg-slate-900/40 border-white/5 hover:border-emerald-500/30 transition-all shadow-xl backdrop-blur-sm",
                                        task.isRecurring ? "border-purple-500/40 bg-purple-500/5" :
                                            task.priority === "Urgent" && "border-red-500/40 bg-red-500/5",
                                        task.priority === "High" && "border-yellow-500/40 bg-yellow-500/5",
                                        !task.isRecurring && task.priority === "Normal" && "border-emerald-500/40 bg-emerald-500/5"
                                    )}>
                                        <CardContent className="p-4 flex gap-4">
                                            <div className="flex flex-col items-center justify-center min-w-[50px] h-fit py-2 bg-black/40 rounded-xl border border-white/5">
                                                <Clock className="h-3 w-3 text-slate-500 mb-1" />
                                                <span className="font-mono font-black text-white text-xs">{task.duration}m</span>
                                            </div>
                                            <div className="flex-1">
                                                <div className="flex items-center justify-between mb-1">
                                                    <div className="flex items-center gap-2">
                                                        <h4 className="font-bold text-white text-sm tracking-tight">{task.title}</h4>
                                                        {task.isRecurring && <Activity size={12} className="text-purple-500 animate-pulse" />}
                                                    </div>
                                                    <span className={cn(
                                                        "text-[8px] font-black px-1.5 py-0.5 rounded-full border uppercase tracking-tighter",
                                                        task.isRecurring ? "bg-purple-500/20 text-purple-400 border-purple-500/20" :
                                                            task.priority === "Urgent" ? "bg-red-500/20 text-red-400 border-red-500/20" :
                                                                task.priority === "High" ? "bg-yellow-500/20 text-yellow-400 border-yellow-500/20" :
                                                                    "bg-emerald-500/20 text-emerald-400 border-emerald-500/20"
                                                    )}>
                                                        {task.isRecurring ? "HABIT" : task.priority === "High" ? "Made" : task.priority === "Normal" ? "Chill" : task.priority}
                                                    </span>
                                                </div>
                                                <p className="text-[10px] text-slate-500 font-medium leading-relaxed line-clamp-2">{task.description}</p>
                                                <div className="flex items-center gap-3 mt-2">
                                                    {task.preferredDate && (
                                                        <div className="flex items-center gap-1.5 text-slate-400 font-bold text-[8px] uppercase tracking-wider">
                                                            <CalendarIcon size={10} strokeWidth={3} />
                                                            {new Date(task.preferredDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                                                        </div>
                                                    )}
                                                    {task.preferredTime && (
                                                        <div className="flex items-center gap-1.5 text-emerald-500 font-black text-[8px] uppercase tracking-wider">
                                                            <Clock size={10} strokeWidth={3} />
                                                            {task.preferredTime}
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        </CardContent>
                                    </Card>
                                ))}
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        )
    }

    return (
        <div className="relative h-[600px] w-full bg-slate-950 overflow-hidden flex flex-col p-8">
            {/* Ambient Background */}
            <div className="absolute inset-0 pointer-events-none">
                <div className="absolute -top-32 -left-32 w-96 h-96 bg-emerald-600/20 rounded-full blur-[100px]" />
                <div className="absolute -bottom-32 -right-32 w-96 h-96 bg-blue-600/20 rounded-full blur-[100px]" />
            </div>

            <div className="relative z-10 flex flex-col h-full">
                <div className="mb-10">
                    <div className="flex items-center justify-between mb-4">
                        {onBack && (
                            <Button variant="ghost" size="icon" onClick={onBack} className="text-slate-500 hover:text-white -ml-4 bg-white/5 border border-white/5 rounded-xl">
                                <ArrowLeft className="h-5 w-5" />
                            </Button>
                        )}
                        <span className="text-[10px] font-black text-emerald-500 uppercase tracking-[0.2em] bg-emerald-500/10 px-3 py-1.5 rounded-full border border-emerald-500/20 shadow-[0_0_15px_rgba(16,185,129,0.1)]">Mission Protocol v2</span>
                    </div>
                    <h1 className="text-4xl font-black text-white tracking-tighter leading-none mb-3">
                        What do you <br />
                        <span className="text-emerald-500 italic">want to do?</span>
                    </h1>
                    <p className="text-slate-500 font-bold uppercase text-[9px] tracking-[0.25em]">Initiate Strategic Decomposition</p>
                </div>

                <div className="space-y-6 flex-1">
                    <div className="group relative">
                        <Textarea
                            placeholder="e.g. Master React Native and launch the MVP by Friday..."
                            className="min-h-[140px] bg-slate-900/40 border-white/5 text-white text-lg font-bold placeholder:text-slate-700 focus:border-emerald-500/40 transition-all rounded-2xl p-6 backdrop-blur-md"
                            value={goalText}
                            onChange={(e) => setGoalText(e.target.value)}
                        />
                        {/* Voice Trigger */}
                        <button
                            onClick={toggleVoice}
                            className={cn(
                                "absolute bottom-4 right-4 p-3 rounded-xl border transition-all duration-300",
                                isListening
                                    ? "bg-slate-900/60 border-red-500/40 shadow-[0_0_15px_rgba(239,68,68,0.1)]"
                                    : "bg-slate-900/60 border-white/10 text-emerald-500 hover:border-emerald-500/30"
                            )}
                        >
                            {isListening ? <MicOff className="h-5 w-5 text-red-500 animate-pulse" /> : <Mic className="h-5 w-5" />}
                        </button>
                    </div>
                </div>

                <div className="mt-auto pt-6">
                    {error && <div className="mb-4 text-red-500 text-[10px] font-black uppercase text-center tracking-widest bg-red-500/10 py-3 rounded-xl border border-red-500/20">{error}</div>}

                    <Button
                        className="h-20 w-full text-xl font-black uppercase tracking-[0.2em] bg-white text-slate-950 hover:bg-emerald-400 transition-all rounded-2xl shadow-[0_0_40px_rgba(255,255,255,0.1)] hover:scale-[1.02] active:scale-[0.98]"
                        onClick={handleIgnite}
                        disabled={isLoading || !goalText}
                    >
                        {isLoading ? (
                            <span className="flex items-center gap-3">
                                <Sparkles className="h-6 w-6 animate-pulse" />
                                Stratifying...
                            </span>
                        ) : (
                            <span className="flex items-center gap-3">
                                <Zap className="h-6 w-6 fill-current" />
                                Ignite Flow
                            </span>
                        )}
                    </Button>
                </div>
            </div>
        </div>
    )
}
