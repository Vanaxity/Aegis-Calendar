import { Chrome, Shield } from "lucide-react"

import { Button } from "~components/ui/button"
import { useAuthStore } from "~stores/auth-store"
import { Card, CardContent } from "~components/ui/card"

export function LoginScreen() {
    const { login, isLoading } = useAuthStore()

    return (
        <div className="relative flex min-h-[600px] w-full flex-col items-center justify-center bg-slate-950 overflow-hidden text-center p-6">
            {/* Ambient Backdrops */}
            <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-indigo-900/20 rounded-full blur-[120px]" />
            <div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-blue-900/20 rounded-full blur-[100px]" />

            <div className="z-10 flex flex-col items-center gap-8">
                <div className="relative">
                    <div className="absolute inset-0 animate-pulse rounded-full bg-blue-500/20 blur-xl"></div>
                    <Shield className="relative h-24 w-24 text-blue-400" strokeWidth={1} />
                </div>

                <div className="space-y-2">
                    <h1 className="text-4xl font-bold text-white tracking-tighter">
                        Aegis Calendar
                    </h1>
                    <p className="text-slate-400 font-light text-lg">
                        Your Intelligent Calendar Concierge
                    </p>
                </div>

                <Card className="w-full bg-white/5 border-white/10 backdrop-blur-md">
                    <CardContent className="pt-6">
                        <Button
                            variant="outline"
                            className="w-full h-12 gap-3 text-lg border-white/20 bg-white/5 hover:bg-white/10 text-white transition-all"
                            onClick={login}
                            disabled={isLoading}
                        >
                            <Chrome className="h-5 w-5" />
                            {isLoading ? "Connecting..." : "Connect Google Calendar"}
                        </Button>
                        <p className="mt-4 text-xs text-slate-500 max-w-xs mx-auto">
                            Aegis requires access to your calendar to schedule tasks and optimize your day.
                        </p>
                    </CardContent>
                </Card>
            </div>
        </div>
    )
}
