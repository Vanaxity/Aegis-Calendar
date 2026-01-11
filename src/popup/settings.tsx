import { useState, useEffect } from "react"
import { Shield, Bell, Slack, Calendar, Clock, ArrowLeft, Save, Sparkles, CheckCircle2, Target, Zap } from "lucide-react"
import { useStorage } from "@plasmohq/storage/hook"
import { Button } from "~components/ui/button"
import { CalendarService } from "~lib/calendar-service"
import { AuthService } from "~lib/auth-service"
import { AegisScheduler } from "~lib/scheduler-service"

export function SettingsView({ onBack }: { onBack: () => void }) {
    const [settings, setSettings] = useStorage("aegis_settings", {
        sleepTime: "22:00",
        wakeTime: "07:00",
        slackToken: "",
        isSlackEnabled: false,
        syncCalendars: [] as string[]
    })

    const [availableCalendars, setAvailableCalendars] = useState<any[]>([])
    const [isLoading, setIsLoading] = useState(false)
    const [saveSuccess, setSaveSuccess] = useState(false)
    const [focusDuration, setFocusDuration] = useState(90)
    const [focusTime, setFocusTime] = useState("09:00")
    const [isFocusScheduling, setIsFocusScheduling] = useState(false)

    useEffect(() => {
        const loadCalendars = async () => {
            const token = await AuthService.checkAuth()
            if (token) {
                const list = await CalendarService.listCalendars(token)
                setAvailableCalendars(list)
            }
        }
        loadCalendars()
    }, [])

    const handleSave = () => {
        setSaveSuccess(true)
        setTimeout(() => setSaveSuccess(false), 2000)
    }

    const toggleCalendarSync = (id: string) => {
        const current = settings.syncCalendars || []
        const next = current.includes(id)
            ? current.filter(cid => cid !== id)
            : [...current, id]
        setSettings({ ...settings, syncCalendars: next })
    }

    return (
        <div className="h-[600px] w-[500px] bg-slate-950 text-white flex flex-col p-6 overflow-hidden relative">
            {/* Background Glow */}
            <div className="absolute top-0 left-0 w-full h-full pointer-events-none opacity-20">
                <div className="absolute -top-[10%] -left-[10%] w-[50%] h-[50%] bg-blue-500/20 blur-[100px] rounded-full" />
            </div>

            <div className="relative z-10 flex items-center justify-between mb-8">
                <div className="flex items-center gap-3">
                    <Button variant="ghost" size="icon" onClick={onBack} className="text-slate-400 hover:text-white">
                        <ArrowLeft className="h-5 w-5" />
                    </Button>
                    <h1 className="text-xl font-black tracking-tight uppercase italic flex items-center gap-2">
                        System Configuration
                        <Sparkles className="h-4 w-4 text-emerald-400" />
                    </h1>
                </div>
            </div>

            <div className="relative z-10 flex-1 overflow-y-auto custom-scrollbar pr-2 space-y-6">

                {/* 1. Temporal Boundaries */}
                <section className="space-y-3">
                    <h3 className="text-[10px] font-black text-slate-500 uppercase tracking-widest flex items-center gap-2">
                        <Clock className="h-3 w-3" /> Temporal Boundaries
                    </h3>
                    <div className="grid grid-cols-2 gap-4">
                        <div className="bg-slate-900/40 border border-white/5 p-3 rounded-xl">
                            <label className="text-[8px] font-bold text-slate-500 uppercase italic">Wake Protocol</label>
                            <input
                                type="time"
                                value={settings.wakeTime}
                                onChange={(e) => setSettings({ ...settings, wakeTime: e.target.value })}
                                className="w-full bg-transparent border-none text-white font-mono text-lg focus:ring-0 cursor-pointer"
                            />
                        </div>
                        <div className="bg-slate-900/40 border border-white/5 p-3 rounded-xl">
                            <label className="text-[8px] font-bold text-slate-500 uppercase italic">Sleep Protocol</label>
                            <input
                                type="time"
                                value={settings.sleepTime}
                                onChange={(e) => setSettings({ ...settings, sleepTime: e.target.value })}
                                className="w-full bg-transparent border-none text-white font-mono text-lg focus:ring-0 cursor-pointer"
                            />
                        </div>
                    </div>
                </section>

                {/* 2. Privacy Shield (Multi-Calendar) */}
                <section className="space-y-3">
                    <h3 className="text-[10px] font-black text-slate-500 uppercase tracking-widest flex items-center gap-2">
                        <Shield className="h-3 w-3" /> Privacy Shield Mirrors
                    </h3>
                    <div className="space-y-2">
                        {availableCalendars.filter(c => c.id !== 'primary').map(cal => (
                            <div key={cal.id}
                                onClick={() => toggleCalendarSync(cal.id)}
                                className={`flex items-center justify-between p-3 rounded-xl border transition-all cursor-pointer ${settings.syncCalendars?.includes(cal.id)
                                    ? "bg-emerald-500/10 border-emerald-500/30"
                                    : "bg-slate-900/40 border-white/5 hover:border-white/10"
                                    }`}
                            >
                                <div className="flex items-center gap-3 truncate">
                                    <div className="w-2 h-2 rounded-full" style={{ backgroundColor: cal.backgroundColor }} />
                                    <span className="text-xs font-bold truncate">{cal.summary}</span>
                                </div>
                                {settings.syncCalendars?.includes(cal.id) && <CheckCircle2 className="h-4 w-4 text-emerald-500" />}
                            </div>
                        ))}
                    </div>
                    <p className="text-[7px] text-slate-600 font-bold uppercase ml-1"> Mirrored events appear as "Busy" on your work calendar. </p>
                </section>

                {/* 3. Neural Status (Slack) */}
                <section className="space-y-3">
                    <h3 className="text-[10px] font-black text-slate-500 uppercase tracking-widest flex items-center gap-2">
                        <Slack className="h-3 w-3" /> Neural Status Sync
                    </h3>
                    <div className="bg-slate-900/40 border border-white/5 p-4 rounded-2xl space-y-4">
                        <div className="flex justify-between items-center">
                            <span className="text-[11px] font-bold text-slate-300">Automate Slack Status</span>
                            <button
                                onClick={() => setSettings({ ...settings, isSlackEnabled: !settings.isSlackEnabled })}
                                className={`w-10 h-5 rounded-full transition-all ${settings.isSlackEnabled ? "bg-emerald-500" : "bg-slate-800"}`}
                            >
                                <div className={`w-3.5 h-3.5 bg-white rounded-full transition-all mt-0.75 mx-1 ${settings.isSlackEnabled ? "translate-x-5" : ""}`} />
                            </button>
                        </div>
                        <div className="space-y-2">
                            <label className="text-[8px] font-bold text-slate-500 uppercase italic">Slack Legacy Token</label>
                            <input
                                type="password"
                                value={settings.slackToken}
                                onChange={(e) => setSettings({ ...settings, slackToken: e.target.value })}
                                placeholder="xoxp-..."
                                className="w-full bg-slate-950/50 border border-white/5 rounded-lg px-3 py-2 text-xs font-mono text-emerald-400 focus:border-emerald-500/50 outline-none"
                            />
                        </div>
                    </div>
                </section>

                {/* 4. Focus Block Scheduler */}
                <section className="space-y-3">
                    <h3 className="text-[10px] font-black text-slate-500 uppercase tracking-widest flex items-center gap-2">
                        <Target className="h-3 w-3" /> Deep Work Blocks
                    </h3>
                    <div className="bg-slate-900/40 border border-white/5 p-4 rounded-2xl space-y-4">
                        <p className="text-[9px] font-bold text-slate-400 uppercase">Schedule dedicated focus time automatically</p>
                        <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-2">
                                <label className="text-[8px] font-bold text-slate-500 uppercase italic">Duration (min)</label>
                                <input
                                    type="number"
                                    value={focusDuration}
                                    onChange={(e) => setFocusDuration(parseInt(e.target.value) || 90)}
                                    className="w-full bg-slate-950/50 border border-white/5 rounded-lg px-3 py-2 text-white font-mono text-sm focus:border-emerald-500/50 outline-none"
                                    min="30"
                                    max="240"
                                />
                            </div>
                            <div className="space-y-2">
                                <label className="text-[8px] font-bold text-slate-500 uppercase italic">Start Time</label>
                                <input
                                    type="time"
                                    value={focusTime}
                                    onChange={(e) => setFocusTime(e.target.value)}
                                    className="w-full bg-slate-950/50 border border-white/5 rounded-lg px-3 py-2 text-white font-mono text-sm focus:border-emerald-500/50 outline-none"
                                />
                            </div>
                        </div>
                        <Button
                            onClick={async () => {
                                setIsFocusScheduling(true)
                                const token = await AuthService.checkAuth()
                                if (token) {
                                    await AegisScheduler.scheduleFocusBlock(token, focusDuration, focusTime)
                                    alert(`Focus block scheduled for tomorrow at ${focusTime}`)
                                }
                                setIsFocusScheduling(false)
                            }}
                            disabled={isFocusScheduling}
                            className="w-full bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 font-black uppercase text-[10px] tracking-widest h-10 rounded-xl"
                        >
                            {isFocusScheduling ? (
                                <span className="flex items-center gap-2 animate-pulse">
                                    <Zap className="h-3.5 w-3.5" /> Scheduling...
                                </span>
                            ) : (
                                <span className="flex items-center gap-2">
                                    <Target className="h-3.5 w-3.5" /> Schedule Tomorrow
                                </span>
                            )}
                        </Button>
                    </div>
                </section>

            </div>

            {/* Quick Actions */}
            <div className="relative z-10 pt-4 border-t border-white/5 flex gap-3">
                <Button
                    onClick={handleSave}
                    className="flex-1 bg-emerald-500 hover:bg-emerald-400 text-black font-black uppercase tracking-widest h-12 rounded-2xl relative overflow-hidden"
                >
                    {saveSuccess ? (
                        <span className="flex items-center gap-2 animate-bounce">
                            <CheckCircle2 className="h-5 w-5" /> Config Saved
                        </span>
                    ) : (
                        <span className="flex items-center gap-2">
                            <Save className="h-5 w-5" /> Commit Changes
                        </span>
                    )}
                </Button>
            </div>
        </div>
    )
}
