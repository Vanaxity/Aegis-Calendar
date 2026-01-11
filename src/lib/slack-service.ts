
export const SlackService = {
    updateStatus: async (token: string, statusText: string, statusEmoji: string, durationMinutes: number = 0) => {
        if (!token) return;

        const expiration = durationMinutes > 0
            ? Math.floor(Date.now() / 1000) + (durationMinutes * 60)
            : 0;

        const profile = {
            status_text: statusText,
            status_emoji: statusEmoji,
            status_expiration: expiration
        };

        try {
            const response = await fetch("https://slack.com/api/users.profile.set", {
                method: "POST",
                headers: {
                    "Authorization": `Bearer ${token}`,
                    "Content-Type": "application/json; charset=utf-8"
                },
                body: JSON.stringify({ profile })
            });

            const data = await response.json();
            if (!data.ok) {
                console.error("Aegis Slack Error:", data.error);
                return false;
            }
            return true;
        } catch (e) {
            console.error("Neural Bridge Failed (Slack):", e);
            return false;
        }
    },

    setFocusMode: async (token: string, duration: number) => {
        return SlackService.updateStatus(token, "In Focus (Shielded by Aegis)", ":shield:", duration);
    },

    clearStatus: async (token: string) => {
        return SlackService.updateStatus(token, "", "", 0);
    }
};
