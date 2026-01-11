import { useState } from "react"
import { useStorage } from "@plasmohq/storage/hook"
import { Moon, Sun, ArrowRight, Zap } from "lucide-react"
import { Button } from "~components/ui/button"
import { Input } from "~components/ui/input"

export function Onboarding({ onComplete }: { onComplete: () => void }) {
    const [settings, setSettings] = useStorage("aegis_settings", {
        sleepTime: "22:00",
        wakeTime: "07:00",
        isOnboarded: false,
        lastOnboarded: 0
    })

    const [sleep, setSleep] = useState(settings.sleepTime)
    const [wake, setWake] = useState(settings.wakeTime)

    const handleFinish = async () => {
        await setSettings({
            sleepTime: sleep,
            wakeTime: wake,
            isOnboarded: true,
            lastOnboarded: Date.now()
        })
        onComplete()
    }

    return (
        <div className="h-[600px] w-full bg-slate-950 p-8 flex flex-col items-center justify-center relative overflow-hidden text-center">
            {/* Ambient Background */}
            <div className="absolute inset-0 pointer-events-none">
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-emerald-500/10 rounded-full blur-[120px]" />
            </div>

            <div className="relative z-10 space-y-8 w-full max-w-xs">
                <div>
                    <div className="w-16 h-16 bg-emerald-500/10 rounded-2xl flex items-center justify-center mx-auto mb-6 border border-emerald-500/20 shadow-[0_0_30px_rgba(16,185,129,0.2)]">
                        <Zap className="h-8 w-8 text-emerald-400" />
                    </div>
                    <h1 className="text-3xl font-black text-white uppercase italic tracking-tighter">Initialize Aegis</h1>
                    <p className="text-slate-500 font-bold text-[10px] uppercase tracking-[0.2em] mt-2">Establish your operational window</p>
                </div>

                <div className="space-y-6">
                    <div className="space-y-3">
                        <div className="flex items-center gap-2 text-emerald-500 italic font-black text-[10px] uppercase tracking-widest">
                            <Sun size={14} /> Wake Up Time
                        </div>
                        <Input
                            type="time"
                            value={wake}
                            onChange={(e) => setWake(e.target.value)}
                            className="h-14 bg-slate-900/50 border-white/5 text-white font-mono text-xl rounded-2xl text-center focus:border-emerald-500/50"
                        />
                    </div>

                    <div className="space-y-3">
                        <div className="flex items-center gap-2 text-blue-400 italic font-black text-[10px] uppercase tracking-widest">
                            <Moon size={14} /> Sleep Time
                        </div>
                        <Input
                            type="time"
                            value={sleep}
                            onChange={(e) => setSleep(e.target.value)}
                            className="h-14 bg-slate-900/50 border-white/5 text-white font-mono text-xl rounded-2xl text-center focus:border-emerald-500/50"
                        />
                    </div>
                </div>

                <Button
                    onClick={handleFinish}
                    className="h-16 w-full bg-white text-slate-950 hover:bg-emerald-400 font-black uppercase tracking-[0.2em] rounded-2xl shadow-[0_0_30px_rgba(255,255,255,0.1)] transition-all group"
                >
                    Establish Bridge
                    <ArrowRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" />
                </Button>
            </div>
        </div>
    )
}
