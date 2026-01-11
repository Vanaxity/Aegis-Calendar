import type { Task, Mission } from "./intelligence"

export const CalendarService = {
    createEvent: async (token: string, missionId: string, task: Task, startTime: Date) => {
        const endTime = new Date(startTime.getTime() + task.duration * 60000)

        // Color Mapping: 11: Red (Urgent), 5: Yellow (High), 10: Green (Normal)
        const priorityColor: Record<string, string> = {
            "Urgent": "11",
            "High": "5",
            "Normal": "10"
        }

        // SANITIZATION: Kill the "Question Marks" by replacing non-ASCII chars
        const sanitizedTitle = (task.title || "Untitled").replace(/[\u2013\u2014]/g, "-").replace(/[^\x00-\x7F]/g, "").trim();

        const event: any = {
            summary: sanitizedTitle, // REMOVED EMOJI PREFIX to allow clean rendering
            description: task.description,
            // Habits = 3 (Purple/Grape), Urgent = 11 (Red), High = 5 (Yellow), Normal = 10 (Green/Basil)
            colorId: task.isRecurring ? "3" : (priorityColor[task.priority] || "10"),
            transparency: task.transparency || "opaque",
            start: {
                dateTime: startTime.toISOString(),
                timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
            },
            end: {
                dateTime: endTime.toISOString(),
                timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
            },
            extendedProperties: {
                private: {
                    aegisTaskId: task.id,
                    aegisMissionId: missionId,
                }
            },
            reminders: {
                useDefault: false,
                overrides: [
                    { method: 'popup', minutes: 10 },
                ],
            },
        }

        if (task.isRecurring) {
            let rrule = `RRULE:FREQ=${(task.recurrence || 'daily').toUpperCase()}`
            if (task.recurrenceEnds) {
                // Format YYYY-MM-DD to YYYYMMDD
                const ymd = task.recurrenceEnds.replace(/-/g, "")
                // Set UNTIL to end of that day in UTC to ensure the last day is included
                rrule += `;UNTIL=${ymd}T235959Z`
            }
            event.recurrence = [rrule]
        }

        const response = await fetch(
            "https://www.googleapis.com/calendar/v3/calendars/primary/events",
            {
                method: "POST",
                headers: {
                    Authorization: `Bearer ${token}`,
                    "Content-Type": "application/json",
                },
                body: JSON.stringify(event),
            }
        )

        if (!response.ok) {
            // Handle 403 or other errors gracefully?
            throw new Error(`Calendar API Error: ${response.statusText}`)
        }

        return await response.json()
    },

    // Multi-Calendar Intelligence (Feature 9 & 10)
    listCalendars: async (token: string) => {
        const response = await fetch("https://www.googleapis.com/calendar/v3/users/me/calendarList", {
            headers: { Authorization: `Bearer ${token}` }
        })
        if (!response.ok) throw new Error("Aegis: Failed to access neural calendar list.")
        const data = await response.json()
        return data.items || []
    },

    getEventsFromCalendar: async (token: string, calendarId: string, start: Date, end: Date) => {
        const response = await fetch(
            `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(calendarId)}/events?timeMin=${start.toISOString()}&timeMax=${end.toISOString()}&singleEvents=true`,
            { headers: { Authorization: `Bearer ${token}` } }
        )
        if (!response.ok) throw new Error(`Aegis: Failed to probe calendar ${calendarId}`)
        const data = await response.json()
        return data.items || []
    },

    // Privacy Shield: Mirror events from source to target as "Busy"
    syncPrivateEvents: async (token: string, sourceId: string, targetId: string = "primary") => {
        const now = new Date()
        const oneWeekOut = new Date(); oneWeekOut.setDate(now.getDate() + 7)

        const sourceEvents = await CalendarService.getEventsFromCalendar(token, sourceId, now, oneWeekOut)
        const existingMirrors = await CalendarService.getEventsFromCalendar(token, targetId, now, oneWeekOut)

        // Filter for events that haven't been mirrored yet
        for (const event of sourceEvents) {
            if (event.transparency === "transparent") continue // Skip free events

            // Check if already mirrored using a unique private property
            const alreadySyncing = existingMirrors.some((m: any) =>
                m.extendedProperties?.private?.aegisSourceId === event.id
            )

            if (!alreadySyncing) {
                const mirrorEvent = {
                    summary: "🛡️ Busy (Aegis Shield)",
                    description: "Private event mirrored by Aegis Flow.",
                    transparency: "opaque",
                    start: event.start,
                    end: event.end,
                    extendedProperties: {
                        private: {
                            aegisSourceId: event.id,
                            aegisSync: "true"
                        }
                    }
                }

                await fetch(`https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(targetId)}/events`, {
                    method: "POST",
                    headers: {
                        Authorization: `Bearer ${token}`,
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify(mirrorEvent)
                })
            }
        }
        return true
    },

    // Automated Calendar Scheduling Service
    batchSchedule: async (token: string, mission: Mission) => {
        const startDate = new Date()
        startDate.setDate(startDate.getDate() + 1) // Start tomorrow
        startDate.setHours(9, 0, 0, 0) // Start at 9 AM

        for (const task of mission.tasks) {
            await CalendarService.createEvent(token, mission.id, task, startDate)

            // Buffer Intelligence: next task starts after duration + 15 min buffer
            startDate.setMinutes(startDate.getMinutes() + task.duration + 15)
        }
    },

    getUpcomingEvents: async (token: string) => {
        const now = new Date()
        const endOfDay = new Date()
        endOfDay.setHours(23, 59, 59)
        return CalendarService.getUpcomingEventsInRange(token, now, endOfDay)
    },

    getUpcomingEventsInRange: async (token: string, start: Date, end: Date) => {
        const response = await fetch(
            `https://www.googleapis.com/calendar/v3/calendars/primary/events?timeMin=${start.toISOString()}&timeMax=${end.toISOString()}&singleEvents=true&orderBy=startTime`,
            {
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            }
        )

        if (!response.ok) throw new Error("Failed to fetch events")
        const data = await response.json()
        return data.items || []
    },

    // NEW: Delete a specific event
    deleteEvent: async (token: string, eventId: string) => {
        const response = await fetch(
            `https://www.googleapis.com/calendar/v3/calendars/primary/events/${eventId}`,
            {
                method: "DELETE",
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            }
        )
        if (!response.ok && response.status !== 404) {
            throw new Error(`Failed to delete event ${eventId}: ${response.statusText}`)
        }
    },

    // NEW: Wipe all Aegis tasks for the upcoming week
    wipeWeeklyAegisTasks: async (token: string) => {
        const now = new Date()
        const oneWeekLater = new Date()
        oneWeekLater.setDate(now.getDate() + 7)

        const response = await fetch(
            `https://www.googleapis.com/calendar/v3/calendars/primary/events?timeMin=${now.toISOString()}&timeMax=${oneWeekLater.toISOString()}&singleEvents=true`,
            {
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            }
        )

        if (!response.ok) throw new Error("Failed to fetch events for wipeout")
        const data = await response.json()
        const events = data.items || []

        const aegisEvents = events.filter((e: any) =>
            e.extendedProperties?.private?.aegisTaskId || (e.summary && e.summary.includes('🛡️'))
        )

        console.log(`Aegis: Targeted ${aegisEvents.length} tasks for neutralization.`)

        const eventsToDelete = new Set<string>()

        for (const event of aegisEvents) {
            // If it's an instance of a recurring habit, nuke the MASTER event to kill the series
            if (event.recurringEventId) {
                eventsToDelete.add(event.recurringEventId)
            } else {
                eventsToDelete.add(event.id)
            }
        }

        console.log(`Aegis: Targeted ${eventsToDelete.size} unique event series for neutralization.`)

        for (const eventId of eventsToDelete) {
            try {
                await CalendarService.deleteEvent(token, eventId)
            } catch (err) {
                console.warn(`Aegis: Cleanup of event ${eventId} failed, skipping...`, err)
            }
        }
    }
}
