import { Target, CheckCircle2, Zap, Clock, BarChart3 } from "lucide-react"
import { cn } from "~lib/utils"

interface StatsCardProps {
    deepWorkHours: number
    totalTasks: number
    completedTasks: number
    focusScore?: number
}

export function StatsCard({ deepWorkHours, totalTasks, completedTasks, focusScore = 0 }: StatsCardProps) {
    const completionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0

    return (
        <div className="relative z-10 bg-slate-900/20 rounded-2xl border border-white/5 p-4 backdrop-blur-sm">
            <div className="flex items-center justify-between mb-4">
                <h3 className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] flex items-center gap-2">
                    <BarChart3 className="h-3.5 w-3.5" />
                    Performance Metrics
                </h3>
                <div className="flex items-center gap-1.5 bg-emerald-500/10 px-2 py-1 rounded-full border border-emerald-500/20">
                    <Zap className="h-3 w-3 text-emerald-400" />
                    <span className="text-[9px] font-black text-emerald-400 uppercase tracking-wider">Live</span>
                </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
                {/* Deep Work Hours */}
                <div className="bg-slate-950/40 border border-white/5 rounded-xl p-3 hover:border-emerald-500/20 transition-all group">
                    <div className="flex items-center gap-2 mb-2">
                        <div className="p-1.5 bg-emerald-500/10 rounded-lg border border-emerald-500/20">
                            <Clock className="h-3.5 w-3.5 text-emerald-400" />
                        </div>
                        <span className="text-[8px] font-bold text-slate-500 uppercase tracking-widest">Deep Work</span>
                    </div>
                    <div className="flex items-baseline gap-1">
                        <span className="text-2xl font-black text-white group-hover:text-emerald-400 transition-colors">
                            {deepWorkHours.toFixed(1)}
                        </span>
                        <span className="text-[10px] font-bold text-slate-600">hours</span>
                    </div>
                </div>

                {/* Task Completion */}
                <div className="bg-slate-950/40 border border-white/5 rounded-xl p-3 hover:border-purple-500/20 transition-all group">
                    <div className="flex items-center gap-2 mb-2">
                        <div className="p-1.5 bg-purple-500/10 rounded-lg border border-purple-500/20">
                            <CheckCircle2 className="h-3.5 w-3.5 text-purple-400" />
                        </div>
                        <span className="text-[8px] font-bold text-slate-500 uppercase tracking-widest">Completed</span>
                    </div>
                    <div className="flex items-baseline gap-1">
                        <span className="text-2xl font-black text-white group-hover:text-purple-400 transition-colors">
                            {completedTasks}
                        </span>
                        <span className="text-[10px] font-bold text-slate-600">/ {totalTasks}</span>
                    </div>
                </div>

                {/* Focus Score */}
                <div className="bg-slate-950/40 border border-white/5 rounded-xl p-3 hover:border-yellow-500/20 transition-all group">
                    <div className="flex items-center gap-2 mb-2">
                        <div className="p-1.5 bg-yellow-500/10 rounded-lg border border-yellow-500/20">
                            <Target className="h-3.5 w-3.5 text-yellow-400" />
                        </div>
                        <span className="text-[8px] font-bold text-slate-500 uppercase tracking-widest">Focus</span>
                    </div>
                    <div className="flex items-baseline gap-1">
                        <span className={cn(
                            "text-2xl font-black transition-colors",
                            focusScore >= 80 ? "text-emerald-400" :
                                focusScore >= 60 ? "text-yellow-400" :
                                    "text-orange-400"
                        )}>
                            {focusScore}
                        </span>
                        <span className="text-[10px] font-bold text-slate-600">%</span>
                    </div>
                </div>
            </div>

            {/* Progress Bar */}
            <div className="mt-4 space-y-2">
                <div className="flex justify-between items-center">
                    <span className="text-[8px] font-bold text-slate-600 uppercase tracking-widest">Daily Progress</span>
                    <span className="text-[9px] font-black text-emerald-400">{completionRate}%</span>
                </div>
                <div className="h-2 w-full bg-slate-950/50 rounded-full overflow-hidden border border-white/5">
                    <div
                        className={cn(
                            "h-full transition-all duration-500 rounded-full",
                            completionRate >= 75 ? "bg-gradient-to-r from-emerald-500 to-emerald-400" :
                                completionRate >= 50 ? "bg-gradient-to-r from-yellow-500 to-yellow-400" :
                                    "bg-gradient-to-r from-orange-500 to-orange-400"
                        )}
                        style={{ width: `${completionRate}%` }}
                    />
                </div>
            </div>
        </div>
    )
}
