import { useState, useRef } from "react"
import { useStorage } from "@plasmohq/storage/hook"
import { ArrowLeft, Clock, Zap, CheckCircle2, Sparkles, Plus, Mic, MicOff, Repeat, Timer } from "lucide-react"
import { Button } from "~components/ui/button"
import { Input } from "~components/ui/input"
import { type Mission, type Task, type Priority } from "~lib/intelligence"
import { AegisScheduler } from "~lib/scheduler-service"
import { AuthService } from "~lib/auth-service"
import { CalendarService } from "~lib/calendar-service"
import { VoiceService } from "~lib/voice-service"
import { cn } from "~lib/utils"

export function QuickTask({ onBack }: { onBack: () => void }) {
    const [activeMissions, setActiveMissions] = useStorage<Mission[]>("activeMissions", [])

    const [title, setTitle] = useState("")
    const [duration, setDuration] = useState("30")
    const [priority, setPriority] = useState<Priority>("High")
    const [isFlexible, setIsFlexible] = useState(false)
    const [isRecurring, setIsRecurring] = useState(false)
    const [recurrence, setRecurrence] = useState<"daily" | "weekly" | "monthly">("daily")
    const [bufferAfter, setBufferAfter] = useState(15)

    const [isSyncing, setIsSyncing] = useState(false)
    const [success, setSuccess] = useState(false)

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
                    setTitle(prev => prev + (prev ? " " : "") + text)
                    setIsListening(false)
                },
                (err) => {
                    console.error("Voice Error:", err)
                    setIsListening(false)
                },
                () => setIsListening(false)
            )
        }
    }

    const handleAddTask = async () => {
        if (!title) return
        setIsSyncing(true)

        try {
            const token = await AuthService.login()

            const newTask: Task = {
                id: crypto.randomUUID(),
                title,
                description: "Quick task added via Aegis Home",
                duration: parseInt(duration) || 30,
                priority,
                isCompleted: false,
                isFlexible,
                isRecurring,
                recurrence: isRecurring ? recurrence : undefined,
                bufferAfter
            }

            // Find or create the "General Tasks" container
            let missions = [...activeMissions]
            let generalMission = missions.find(m => m.title === "General Tasks" && m.status === "active")

            if (!generalMission) {
                generalMission = {
                    id: crypto.randomUUID(),
                    title: "General Tasks",
                    objective: "Daily task orchestration",
                    deadline: new Date().toLocaleDateString("en-CA"),
                    tasks: [],
                    focusScore: 0,
                    status: "active"
                }
                missions.push(generalMission)
            }

            generalMission.tasks.push(newTask)

            // Clear old Aegis blocks to reschedule everything optimally
            await CalendarService.wipeWeeklyAegisTasks(token)

            // Re-schedule all active missions
            const updatedMissions = []
            for (const m of missions) {
                const { tasks: scheduledTasks, focusScore } = await AegisScheduler.autoScheduleMission(token, m)
                updatedMissions.push({ ...m, tasks: scheduledTasks, focusScore })
            }

            await setActiveMissions(updatedMissions)

            setSuccess(true)
            setTimeout(onBack, 1500)
        } catch (e) {
            console.error("Quick Task Error:", e)
        } finally {
            setIsSyncing(false)
        }
    }

    return (
        <div className="h-[600px] w-full bg-slate-950 p-8 flex flex-col relative overflow-hidden">
            {/* Ambient Background */}
            <div className="absolute inset-0 pointer-events-none">
                <div className="absolute -top-32 -left-32 w-96 h-96 bg-emerald-600/10 rounded-full blur-[100px]" />
            </div>

            <div className="relative z-10 flex flex-col h-full">
                <div className="flex items-center gap-4 mb-10">
                    <Button variant="ghost" size="icon" onClick={onBack} className="text-slate-500 hover:text-white rounded-xl bg-white/5 border border-white/5">
                        <ArrowLeft className="h-5 w-5" />
                    </Button>
                    <div>
                        <h2 className="text-2xl font-black text-white leading-none uppercase italic">Quick Task</h2>
                        <p className="text-[10px] font-bold text-emerald-500 uppercase tracking-widest mt-1">Instant Orchestration</p>
                    </div>
                </div>

                <div className="space-y-6 flex-1 overflow-y-auto custom-scrollbar pr-2">
                    <div className="space-y-2">
                        <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Task Title</label>
                        <div className="relative group">
                            <Input
                                value={title}
                                onChange={(e) => setTitle(e.target.value)}
                                placeholder="What needs to be done?"
                                className="h-14 bg-slate-900/50 border-white/5 text-white font-bold rounded-2xl focus:border-emerald-500/50 transition-all pr-12"
                            />
                            <button
                                onClick={toggleVoice}
                                className={cn(
                                    "absolute right-2 top-1/2 -translate-y-1/2 p-2 rounded-xl border transition-all duration-300",
                                    isListening
                                        ? "bg-slate-900/60 border-red-500/40 shadow-[0_0_15px_rgba(239,68,68,0.1)]"
                                        : "bg-slate-900/60 border-white/10 text-emerald-500 hover:border-emerald-500/30"
                                )}
                            >
                                {isListening ? <MicOff size={16} className="text-red-500 animate-pulse" /> : <Mic size={16} />}
                            </button>
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Duration (min)</label>
                            <div className="relative">
                                <Clock className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                                <Input
                                    type="number"
                                    value={duration}
                                    onChange={(e) => setDuration(e.target.value)}
                                    className="h-14 pl-12 bg-slate-900/50 border-white/5 text-white font-mono font-bold rounded-2xl focus:border-emerald-500/50"
                                />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Priority</label>
                            <div className="flex gap-2">
                                {[
                                    { id: "Urgent", label: "Urgent", color: "bg-red-500", border: "border-red-500/50" },
                                    { id: "High", label: "Made", color: "bg-yellow-500", border: "border-yellow-500/50" },
                                    { id: "Normal", label: "Chill", color: "bg-emerald-500", border: "border-emerald-500/50" }
                                ].map((p) => (
                                    <button
                                        key={p.id}
                                        onClick={() => setPriority(p.id as Priority)}
                                        className={cn(
                                            "flex-1 h-14 rounded-2xl border text-[10px] font-black uppercase transition-all",
                                            priority === p.id
                                                ? `${p.color} ${p.border} text-slate-950 shadow-[0_0_15px_rgba(0,0,0,0.2)]`
                                                : "bg-slate-900/50 border-white/5 text-slate-500 hover:border-white/10"
                                        )}
                                    >
                                        {p.label}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>

                    <div className="flex items-center justify-between p-4 bg-slate-900/50 border border-white/5 rounded-2xl hover:border-emerald-500/20 transition-all cursor-pointer" onClick={() => setIsFlexible(!isFlexible)}>
                        <div className="flex items-center gap-3">
                            <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center transition-colors", isFlexible ? "bg-emerald-500 text-slate-950" : "bg-slate-800 text-slate-500")}>
                                <Sparkles size={18} />
                            </div>
                            <div>
                                <p className="text-[10px] font-black text-white uppercase tracking-widest">Optimal Slot Finding</p>
                                <p className="text-[8px] font-bold text-slate-500 uppercase italic">AI best-fit for packed schedules</p>
                            </div>
                        </div>
                        <div className={cn("w-10 h-5 rounded-full relative transition-colors p-1", isFlexible ? "bg-emerald-500" : "bg-slate-800")}>
                            <div className={cn("w-3 h-3 bg-white rounded-full transition-all", isFlexible ? "translate-x-5" : "translate-x-0")} />
                        </div>
                    </div>
                </div>

                {/* Habit Toggle */}
                <div className="flex items-center justify-between p-4 bg-slate-900/50 border border-white/5 rounded-2xl hover:border-purple-500/20 transition-all cursor-pointer" onClick={() => setIsRecurring(!isRecurring)}>
                    <div className="flex items-center gap-3">
                        <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center transition-colors", isRecurring ? "bg-purple-500 text-slate-950" : "bg-slate-800 text-slate-500")}>
                            <Repeat size={18} />
                        </div>
                        <div>
                            <p className="text-[10px] font-black text-white uppercase tracking-widest">Recurring Habit</p>
                            <p className="text-[8px] font-bold text-slate-500 uppercase italic">Auto-schedule daily/weekly</p>
                        </div>
                    </div>
                    <div className={cn("w-10 h-5 rounded-full relative transition-colors p-1", isRecurring ? "bg-purple-500" : "bg-slate-800")}>
                        <div className={cn("w-3 h-3 bg-white rounded-full transition-all", isRecurring ? "translate-x-5" : "translate-x-0")} />
                    </div>
                </div>

                {/* Recurrence Selector (only visible when isRecurring is true) */}
                {isRecurring && (
                    <div className="space-y-2 animate-in fade-in slide-in-from-top-2 duration-300">
                        <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Recurrence Pattern</label>
                        <div className="flex gap-2">
                            {[
                                { id: "daily", label: "Daily" },
                                { id: "weekly", label: "Weekly" },
                                { id: "monthly", label: "Monthly" }
                            ].map((r) => (
                                <button
                                    key={r.id}
                                    onClick={() => setRecurrence(r.id as any)}
                                    className={cn(
                                        "flex-1 h-12 rounded-xl border text-[10px] font-black uppercase transition-all",
                                        recurrence === r.id
                                            ? "bg-purple-500 border-purple-500/50 text-slate-950 shadow-[0_0_15px_rgba(168,85,247,0.2)]"
                                            : "bg-slate-900/50 border-white/5 text-slate-500 hover:border-white/10"
                                    )}
                                >
                                    {r.label}
                                </button>
                            ))}
                        </div>
                    </div>
                )}

                {/* Buffer After Editor */}
                <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Buffer Time (minutes)</label>
                    <div className="relative">
                        <Timer className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                        <Input
                            type="number"
                            value={bufferAfter}
                            onChange={(e) => setBufferAfter(parseInt(e.target.value) || 0)}
                            className="h-14 pl-12 bg-slate-900/50 border-white/5 text-white font-mono font-bold rounded-2xl focus:border-emerald-500/50"
                            min="0"
                            max="60"
                        />
                        <span className="absolute right-4 top-1/2 -translate-y-1/2 text-[8px] font-bold text-slate-600 uppercase">After task</span>
                    </div>
                </div>

                <div className="mt-auto">
                    <Button
                        className={cn(
                            "h-20 w-full text-xl font-black uppercase tracking-[0.2em] transition-all rounded-3xl shadow-2xl",
                            success ? "bg-emerald-600 text-white" : "bg-white text-slate-950 hover:bg-emerald-400 shadow-[0_0_30px_rgba(255,255,255,0.1)]"
                        )}
                        onClick={handleAddTask}
                        disabled={isSyncing || !title || success}
                    >
                        {isSyncing ? (
                            <span className="flex items-center gap-3 animate-pulse">
                                <Zap className="h-6 w-6 fill-current" />
                                Scheduling...
                            </span>
                        ) : success ? (
                            <span className="flex items-center gap-3">
                                <CheckCircle2 className="h-6 w-6" />
                                Synched!
                            </span>
                        ) : (
                            "Sync to Calendar"
                        )}
                    </Button>
                </div>
            </div>
        </div>
    )
}
