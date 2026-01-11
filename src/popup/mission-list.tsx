import { ArrowLeft, Trash2, Target, Calendar, CheckCircle2 } from "lucide-react"
import { useStorage } from "@plasmohq/storage/hook"
import { Button } from "~components/ui/button"
import type { Mission } from "~lib/intelligence"
import { CalendarService } from "~lib/calendar-service"
import { AuthService } from "~lib/auth-service"

export function MissionList({ onBack, onSelect }: { onBack: () => void, onSelect: (id: string) => void }) {
    const [activeMissions, setActiveMissions] = useStorage<Mission[]>("activeMissions", [])

    const handleDelete = async (id: string, e: React.MouseEvent) => {
        e.stopPropagation()
        if (!confirm("TERMINATE MISSION? This will wipe all scheduled tasks from your calendar.")) return

        // 1. Find the mission to get task IDs
        const missionToDelete = activeMissions.find(m => m.id === id)
        if (missionToDelete) {
            try {
                const token = await AuthService.checkAuth()
                if (token) {
                    console.log(`Aegis: Neutralizing mission ${missionToDelete.title}...`)

                    // 2. Identify all Google Event IDs associated with this mission
                    const tasksWithEvents = missionToDelete.tasks.filter(t => t.googleEventId)

                    // Execute deletions in parallel for speed, but catch errors safely
                    await Promise.allSettled(tasksWithEvents.map(async (task) => {
                        try {
                            console.log(`Aegis: Deleting artifact ${task.googleEventId}`)
                            await CalendarService.deleteEvent(token, task.googleEventId!)
                        } catch (err) {
                            console.warn(`Failed to delete event artifact ${task.googleEventId}`, err)
                        }
                    }))
                }
            } catch (authErr) {
                console.error("Auth failed during cleanup", authErr)
            }
        }

        // 3. Remove from storage forcefully
        const next = activeMissions.filter(m => m.id !== id)

        console.log("Aegis: Committing storage update...", next)
        await setActiveMissions(next)
        console.log("Aegis: Mission terminated.")
    }

    return (
        <div className="h-[600px] w-full bg-slate-950 p-6 flex flex-col relative overflow-hidden">
            {/* Background */}
            <div className="absolute top-0 right-0 w-full h-full pointer-events-none opacity-10">
                <div className="absolute top-[-20%] right-[-20%] w-[70%] h-[70%] bg-blue-600 blur-[100px] rounded-full" />
            </div>

            <div className="relative z-10 flex items-center gap-4 mb-8">
                <Button variant="ghost" size="icon" onClick={onBack} className="text-slate-400 hover:text-white">
                    <ArrowLeft className="h-5 w-5" />
                </Button>
                <div>
                    <h2 className="text-xl font-black text-white uppercase italic tracking-tight">Active Operations</h2>
                    <p className="text-[10px] font-bold text-blue-500 uppercase tracking-widest">Mission Control</p>
                </div>
            </div>

            <div className="relative z-10 flex-1 overflow-y-auto custom-scrollbar space-y-4 pr-2">
                {activeMissions.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-full opacity-50 space-y-4">
                        <Target className="h-12 w-12 text-slate-700" />
                        <p className="text-xs font-bold text-slate-600 uppercase tracking-widest">No Active Missions</p>
                    </div>
                ) : (
                    activeMissions.map(mission => (
                        <div
                            key={mission.id}
                            onClick={() => onSelect(mission.id)}
                            className="bg-slate-900/50 border border-white/5 hover:border-blue-500/50 p-4 rounded-xl cursor-pointer group transition-all hover:bg-slate-900/80"
                        >
                            <div className="flex justify-between items-start mb-2">
                                <h3 className="font-bold text-white text-sm group-hover:text-blue-400 transition-colors uppercase tracking-tight">{mission.title}</h3>
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-6 w-6 text-slate-600 hover:text-red-400 -mt-1 -mr-1"
                                    onClick={(e) => handleDelete(mission.id, e)}
                                >
                                    <Trash2 className="h-3.5 w-3.5" />
                                </Button>
                            </div>

                            <p className="text-[10px] text-slate-400 mb-3 line-clamp-2">{mission.objective}</p>

                            <div className="flex items-center gap-4">
                                <div className="flex items-center gap-1.5 text-emerald-500 text-[10px] font-bold uppercase tracking-wider">
                                    <CheckCircle2 className="h-3 w-3" />
                                    {mission.tasks.filter(t => t.isCompleted).length}/{mission.tasks.length} Tasks
                                </div>
                                <div className="flex items-center gap-1.5 text-slate-500 text-[10px] font-bold uppercase tracking-wider">
                                    <Calendar className="h-3 w-3" />
                                    {new Date(mission.deadline).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                                </div>
                            </div>
                        </div>
                    ))
                )}
            </div>
        </div>
    )
}
