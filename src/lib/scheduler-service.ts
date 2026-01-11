import { CalendarService } from "./calendar-service"
import type { Task, Mission, Priority } from "./intelligence"

export interface TimeSlot {
    start: Date;
    end: Date;
}

export const AegisScheduler = {
    autoScheduleMission: async (token: string, mission: Mission): Promise<{ tasks: Task[], focusScore: number }> => {
        console.log("Aegis Flow: Commencing Strategic Reconciliation...")

        const now = new Date()
        const rangeEnd = new Date()
        rangeEnd.setDate(now.getDate() + 14) // Lookahead 14 days

        const settingsStr = await chrome.storage.local.get("aegis_settings")
        const settings = settingsStr.aegis_settings || { sleepTime: "22:00", wakeTime: "07:00" }
        const wakeHour = parseInt(settings.wakeTime.split(":")[0])
        const wakeMin = parseInt(settings.wakeTime.split(":")[1])
        const sleepHour = parseInt(settings.sleepTime.split(":")[0])

        const busyEvents = await CalendarService.getUpcomingEventsInRange(token, now, rangeEnd)

        // Load Balancing Map: "YYYY-MM-DD" -> Minutes Scheduled
        const dailyWorkLoad: Record<string, number> = {}
        const getDateKey = (d: Date) => d.toLocaleDateString("en-CA")

        const busySlots: TimeSlot[] = busyEvents.map((e: any) => {
            const start = new Date(e.start.dateTime || e.start.date)
            const end = new Date(e.end.dateTime || e.end.date)
            // Pre-fill workload from existing events
            const dayKey = getDateKey(start)
            const duration = (end.getTime() - start.getTime()) / 60000
            dailyWorkLoad[dayKey] = (dailyWorkLoad[dayKey] || 0) + duration
            return { start, end }
        })

        const scheduledTasks: Task[] = []

        // Sort: Fixed Time > Urgent > High > Normal (Flexible last to fill gaps)
        const priorityScore: Record<Priority, number> = { "Urgent": 4, "High": 3, "Normal": 2, "Low": 1 }
        const sortedTasks = [...mission.tasks].sort((a, b) => {
            if (a.preferredDate || a.preferredTime) return -1 // Fixed constraints first
            if (b.preferredDate || b.preferredTime) return 1
            if (a.isFlexible !== b.isFlexible) return a.isFlexible ? 1 : -1
            return priorityScore[b.priority] - priorityScore[a.priority]
        })

        const MAX_DAILY_MINUTES = 360 // 6 Hours Deep Work Cap

        for (const task of sortedTasks) {
            let taskDuration = task.duration
            let slotFound = false
            let currentSearchTime = new Date()

            // INTELLIGENT START TIME STRATEGY
            if (task.preferredDate) {
                // strict date
                const [y, m, d] = task.preferredDate.split("-").map(Number)
                currentSearchTime = new Date(y, m - 1, d)
                console.log(`[SCHEDULER DEBUG] Parsing preferredDate: ${task.preferredDate}`)
                console.log(`[SCHEDULER DEBUG] Created local date: ${currentSearchTime.toString()}`)

                if (task.preferredTime) {
                    const [h, min] = task.preferredTime.split(":").map(Number)
                    currentSearchTime.setHours(h, min, 0, 0)
                    console.log(`[SCHEDULER DEBUG] Set time to ${task.preferredTime}, result: ${currentSearchTime.toString()}`)
                    console.log(`[SCHEDULER DEBUG] ISO String (UTC): ${currentSearchTime.toISOString()}`)
                } else {
                    currentSearchTime.setHours(wakeHour, wakeMin, 0, 0)
                }
                // If past, fix
                if (currentSearchTime < now) {
                    currentSearchTime = new Date()
                    currentSearchTime.setHours(currentSearchTime.getHours() + 1, 0, 0, 0)
                }

            } else if (task.preferredTime) {
                // "Every day at 6pm" or just "At 6pm"
                const [h, min] = task.preferredTime.split(":").map(Number)
                currentSearchTime = new Date()
                currentSearchTime.setHours(h, min, 0, 0)
                if (currentSearchTime < now) currentSearchTime.setDate(currentSearchTime.getDate() + 1)
            } else {
                // Totally flexible
                currentSearchTime.setHours(currentSearchTime.getHours() + 1, 0, 0, 0)
            }

            const taskRangeEnd = new Date(currentSearchTime)
            taskRangeEnd.setDate(taskRangeEnd.getDate() + 10) // Search window

            while (!slotFound) {
                const dayKey = getDateKey(currentSearchTime)
                const currentDailyLoad = dailyWorkLoad[dayKey] || 0
                const hour = currentSearchTime.getHours()
                const isExplicitTime = !!task.preferredTime

                // 1. SLEEP PROTECTION
                if (!isExplicitTime && (hour < wakeHour || hour >= sleepHour)) {
                    // Skip to next morning
                    currentSearchTime.setDate(currentSearchTime.getDate() + 1)
                    currentSearchTime.setHours(wakeHour, wakeMin, 0, 0)
                    continue
                }

                // 2. BURNOUT PROTECTION (Load Balancing)
                // If today is full and task is flexible, push to tomorrow immediately
                if (task.isFlexible && !isExplicitTime && currentDailyLoad > MAX_DAILY_MINUTES) {
                    currentSearchTime.setDate(currentSearchTime.getDate() + 1)
                    currentSearchTime.setHours(wakeHour, wakeMin, 0, 0)
                    continue
                }

                // 3. CONFLICT CHECK
                const prospectiveEnd = new Date(currentSearchTime.getTime() + taskDuration * 60000)
                const bufferMs = (task.bufferAfter || 15) * 60000
                const endWithBuffer = new Date(prospectiveEnd.getTime() + bufferMs)

                const hasConflict = busySlots.some(busy =>
                    (currentSearchTime < busy.end && endWithBuffer > busy.start)
                )

                if (!hasConflict) {
                    // SUCCESS: Schedule it
                    task.scheduledStart = currentSearchTime.toISOString()
                    task.scheduledEnd = prospectiveEnd.toISOString()

                    console.log(`[SCHEDULER DEBUG] Task "${task.title}" scheduled:`)
                    console.log(`[SCHEDULER DEBUG]   Local time: ${currentSearchTime.toString()}`)
                    console.log(`[SCHEDULER DEBUG]   ISO (UTC): ${task.scheduledStart}`)
                    console.log(`[SCHEDULER DEBUG]   preferredDate: ${task.preferredDate}`)
                    console.log(`[SCHEDULER DEBUG]   preferredTime: ${task.preferredTime}`)

                    const result = await CalendarService.createEvent(token, mission.id, task, currentSearchTime)
                    task.googleEventId = result.id

                    // Update Local State
                    busySlots.push({ start: new Date(currentSearchTime), end: new Date(endWithBuffer) })
                    dailyWorkLoad[dayKey] = (dailyWorkLoad[dayKey] || 0) + taskDuration

                    scheduledTasks.push(task)
                    slotFound = true

                    // RECURRENCE PROJECTION
                    // If this is a habit, we must block this slot for future days so we don't double-book
                    if (task.isRecurring) {
                        const freq = task.recurrence === "weekly" ? 7 : 1 // daily default
                        let nextInstance = new Date(currentSearchTime)

                        while (true) {
                            nextInstance.setDate(nextInstance.getDate() + freq)
                            if (nextInstance > rangeEnd) break
                            if (task.recurrenceEnds && getDateKey(nextInstance) > task.recurrenceEnds) break

                            const nextEnd = new Date(nextInstance.getTime() + taskDuration * 60000 + bufferMs)

                            // Block the slot in our local map
                            busySlots.push({ start: new Date(nextInstance), end: nextEnd })

                            // Add load to that future day
                            const nextKey = getDateKey(nextInstance)
                            dailyWorkLoad[nextKey] = (dailyWorkLoad[nextKey] || 0) + taskDuration
                        }
                    }

                } else {
                    // CONFLICT HANDLING
                    if (isExplicitTime) {
                        // "At 6pm" busy? Try "At 6pm" tomorrow.
                        currentSearchTime.setDate(currentSearchTime.getDate() + 1)
                    } else {
                        // Flexible? Slide 30 mins
                        currentSearchTime = new Date(currentSearchTime.getTime() + (30 * 60000))
                    }

                    // Stop searching if too far
                    if (currentSearchTime > taskRangeEnd) break
                }
            }
        }

        // Focus Score based on tomorrow's load + today's remaining
        const today = new Date().toDateString()
        const todayTaskMinutes = scheduledTasks
            .filter(t => t.scheduledStart && new Date(t.scheduledStart).toDateString() === today)
            .reduce((total, t) => total + t.duration, 0)

        const focusScore = Math.min(100, Math.round((todayTaskMinutes / 480) * 100))

        return { tasks: scheduledTasks, focusScore }
    },

    /**
     * Reconcile local state with Google Calendar Reality
     * - Removes tasks that were manually deleted from Calendar
     * - Imports manual Calendar events as Aegis Tasks
     */
    syncReality: async (token: string, currentMissions: Mission[]): Promise<{ missions: Mission[], events: any[] }> => {
        console.log("Aegis Flow: Syncing Reality...")

        const start = new Date()
        start.setHours(0, 0, 0, 0)
        const end = new Date()
        end.setDate(end.getDate() + 7) // Extended Lookahead: 7 Days to catch upcoming manual events
        end.setHours(23, 59, 59, 999)

        // 1. Fetch REALITY
        console.log(`Fetch events from ${start} to ${end}`)
        const gcalEvents = await CalendarService.getUpcomingEventsInRange(token, start, end)
        const gcalEventIds = new Set(gcalEvents.map((e: any) => e.id))
        console.log(`Found ${gcalEvents.length} distinct events on GCal.`)

        // 2. GHOST BUSTING (Clean up deleted tasks)
        // We will mutate a clone of missions
        let updatedMissions = JSON.parse(JSON.stringify(currentMissions)) as Mission[]

        updatedMissions.forEach(m => {
            m.tasks = m.tasks.filter(t => {
                // If task claims to be on GCal, but isn't there, it was nuked by user.
                if (t.googleEventId) {
                    // Check if it was supposed to be in our window
                    // If scheduledStart is way in future, gcalEvents won't have it, so we skip check
                    const taskTime = t.scheduledStart ? new Date(t.scheduledStart) : null
                    if (taskTime && taskTime >= start && taskTime <= end) {
                        // FIX: For recurring events, we must check if any *instances* exist
                        // The fetched gcalEvents (singleEvents=true) will have 'recurringEventId' pointing to our t.googleEventId
                        const exists = gcalEvents.some(e => {
                            if (e.id === t.googleEventId) return true
                            if (e.recurringEventId === t.googleEventId) return true
                            return false
                        })

                        if (!exists) {
                            console.log(`Aegis: Ghost task detected and removed: ${t.title} (ID: ${t.googleEventId})`)
                            return false // DELETE
                        } else {
                            // console.log(`Aegis: Task Verified: ${t.title}`)
                        }
                    }
                }
                return true
            })
        })

        // 3. REALITY IMPORT (Ingest custom events)
        const knownEventIds = new Set<string>()
        updatedMissions.forEach(m => m.tasks.forEach(t => {
            if (t.googleEventId) knownEventIds.add(t.googleEventId)
        }))

        const newImportTasks: Task[] = []

        for (const event of gcalEvents) {
            // If we don't know it, IMPORT IT. 
            // We removed 'transparency' check so even "Free" events show up as tasks.
            const title = event.summary || "Untitled Event"
            // Skip holidays/calendars usually
            if (title.includes("Holiday") || title.includes("Focus Time")) continue

            const startTime = new Date(event.start?.dateTime || event.start?.date)
            const endTime = new Date(event.end?.dateTime || event.end?.date)
            const duration = Math.round((endTime.getTime() - startTime.getTime()) / 60000)

            // IMPORT MAIN EVENT
            if (!knownEventIds.has(event.id)) {
                // Create Ad-Hoc Task
                newImportTasks.push({
                    id: crypto.randomUUID(),
                    title: title,
                    description: event.description || "Imported from Google Calendar",
                    duration: duration,
                    priority: "Normal", // Assume normal for external: user made it, so it's a priority
                    isCompleted: false,
                    isFlexible: false,
                    scheduledStart: startTime.toISOString(),
                    scheduledEnd: endTime.toISOString(),
                    googleEventId: event.id,
                    isRecurring: false, // We treat them as single instances for now
                    transparency: event.transparency || "opaque"
                })
            }
        }

        // 4. MERGE IMPORTS
        if (newImportTasks.length > 0) {
            console.log(`Aegis: Importing ${newImportTasks.length} external events.`)

            // Find or Create "Daily Reality" Mission
            let realityMission = updatedMissions.find(m => m.title === "Daily Reality")
            if (!realityMission) {
                realityMission = {
                    id: crypto.randomUUID(),
                    title: "Daily Reality",
                    objective: "External obligations and calendar events",
                    deadline: new Date().toISOString(), // Always valid
                    status: "active",
                    focusScore: 100,
                    tasks: []
                }
                updatedMissions.unshift(realityMission) // Put at top
            }

            // Add unique tasks only (double check ID)
            const existingIds = new Set(realityMission.tasks.map(t => t.googleEventId))
            newImportTasks.forEach(t => {
                if (!existingIds.has(t.googleEventId)) {
                    realityMission!.tasks.push(t)
                }
            })
        }

        return { missions: updatedMissions, events: gcalEvents }
    },

    /**
     * Schedule a dedicated Focus Block for deep work
     * @param token - Auth token
     * @param durationMinutes - Length of focus block (default 90 min)
     * @param preferredTime - Preferred start time (HH:mm format)
     */
    scheduleFocusBlock: async (token: string, durationMinutes: number = 90, preferredTime?: string): Promise<boolean> => {
        try {
            const settingsStr = await chrome.storage.local.get("aegis_settings")
            const settings = settingsStr.aegis_settings || { sleepTime: "22:00", wakeTime: "07:00" }

            const now = new Date()
            const tomorrow = new Date(now)
            tomorrow.setDate(tomorrow.getDate() + 1)

            // Use preferred time or default to wake time
            const timeStr = preferredTime || settings.wakeTime
            const [hour, min] = timeStr.split(":").map(Number)

            const focusStart = new Date(tomorrow)
            focusStart.setHours(hour, min, 0, 0)

            // Create the focus block task
            const focusTask: Task = {
                id: crypto.randomUUID(),
                title: "🎯 Deep Work Session",
                description: "Dedicated focus time for high-priority work. No interruptions.",
                duration: durationMinutes,
                priority: "Urgent",
                isCompleted: false,
                isFlexible: false,
                bufferAfter: 15,
                transparency: "opaque"
            }

            // Schedule it directly to calendar
            await CalendarService.createEvent(token, "focus-block", focusTask, focusStart)

            return true
        } catch (e) {
            console.error("Focus Block Scheduling Failed:", e)
            return false
        }
    }
}
