import { GoogleGenerativeAI } from "@google/generative-ai"

export type Priority = "Urgent" | "High" | "Normal" | "Low";

export interface Task {
    id: string;
    title: string;
    description: string;
    duration: number; // in minutes
    priority: Priority;
    isCompleted: boolean;
    deadline?: string;
    preferredDate?: string; // Specific date preferred for this task
    preferredTime?: string; // Specific time preferred for this task (HH:mm)
    scheduledStart?: string;
    scheduledEnd?: string;
    isLocked?: boolean;
    googleEventId?: string;
    isFlexible?: boolean; // If true, scheduler finds the "optimal" slot vs just the next one
    isRecurring?: boolean;
    recurrence?: "daily" | "weekly" | "monthly";
    recurrenceEnds?: string; // Date string (YYYY-MM-DD or ISO) when recurrence stops
    bufferAfter?: number; // Minutes of buffer time after this task
    transparency?: "opaque" | "transparent"; // "opaque" = Busy, "transparent" = Free
    isSplittable?: boolean; // If true, AI can split this into multiple sessions
    subtasks?: { id: string; title: string; isCompleted: boolean }[];
    lastCompletedDate?: string; // ISO Date string of last completion (for habits)
}

export interface Habit {
    id: string;
    title: string;
    duration: number; // minutes
    startTimeWindow: string; // e.g., "09:00"
    endTimeWindow: string; // e.g., "11:00"
    days: string[]; // ["Mon", "Wed"]
}

export interface Mission {
    id: string;
    title: string;
    objective: string;
    deadline: string;
    tasks: Task[];
    habits?: Habit[];
    focusScore: number;
    status: "active" | "archived" | "draft";
}

const getApiKey = async () => {
    // Key managed via .env (PLASMO_PUBLIC_GEMINI_KEY)
    return process.env.PLASMO_PUBLIC_GEMINI_KEY || ""
}

export const IntelligenceEngine = {
    decomposeGoal: async (goal: string, deadline?: string): Promise<Mission[]> => {
        let attempts = 0;
        const maxAttempts = 3;

        while (attempts < maxAttempts) {
            try {
                const apiKey = await getApiKey()
                const genAI = new GoogleGenerativeAI(apiKey)
                // Use the requested model
                const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash-exp" })

                const finalDeadline = deadline || new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toLocaleDateString("en-CA")

                const prompt = `
                SYSTEM: You are Aegis, a hyper-intelligent temporal strategist for your user, Master Sam.
                OBJECTIVE: Translate Master Sam's raw brain-dump into a structured Tactical Execution Plan.
                
                CONTEXT:
                - Current Time: "${new Date().toLocaleTimeString()}"
                - Date: "${new Date().toDateString()}"
                - Horizon: "${finalDeadline}"
                
                INPUT: "${goal}"

                INSTRUCTIONS:
                1. EXTRACT: specific tasks, habits, and meetings.
                2. DECOMPOSE: explicit "projects" into sub-steps.
                3. ENRICH: Assign realistic durations.
                4. TIME RANGES: If a range is given (e.g. "9am - 12pm" or "900 am till 1200 pm"):
                   - Set 'preferredTime' to the START time (e.g. "09:00").
                   - Calculate 'duration' in minutes (e.g. 180).
                   - Set 'isFlexible' to false.
                   - CRITICAL: REMOVE the time description from the 'title'.
                5. PROTECT: Identify habits ("every day"). 
                   - If input implies a date range (e.g. "from Jan 10 to 16"), set 'recurrenceEnds' to the end date.
                6. CLEANUP: Remove special characters. Ensure Title is short and punchy (e.g. "Solve LeetCode" not "Solve leetcode from..."). REMOVE date references (e.g. "on Jan 13") from the title if they are effectively handled by the deadline/schedule.

                FEW-SHOT EXAMPLES:
                
                Input: "Run from Jan 10 to Jan 16"
                Output: { "missions": [{ "title": "Morning Run", "tasks": [{ "title": "Morning Run", "isRecurring": true, "recurrenceEnds": "2026-01-16" }] }] }

                Input: "Solve LeetCode from 900 am till 1200 pm"
                Output:
                {
                    "missions": [
                        {
                            "title": "LeetCode Grind",
                            "tasks": [
                                {
                                    "title": "Solve LeetCode Problems",
                                    "duration": 180,
                                    "priority": "High",
                                    "isFlexible": false,
                                    "preferredTime": "09:00"
                                }
                            ]
                        }
                    ]
                }

                RULES:
                - Return ONLY valid JSON.
                - 'recurrenceEnds' must be YYYY-MM-DD.
                - Use "High" as default priority.
                
                JSON STRUCTURE:
                {
                    "missions": [
                        {
                            "title": "string",
                            "tasks": [
                                {
                                    "title": "string",
                                    "description": "string",
                                    "duration": number (minutes),
                                    "priority": "Urgent" | "High" | "Normal",
                                    "isFlexible": boolean,
                                    "preferredDate": "YYYY-MM-DD" | null,
                                    "preferredTime": "HH:mm" | null,
                                    "isRecurring": boolean,
                                    "recurrence": "daily" | "weekly" | null,
                                    "recurrenceEnds": "YYYY-MM-DD" | null,
                                    "bufferAfter": number (default 15),
                                    "transparency": "opaque" | "transparent"
                                }
                            ]
                        }
                    ]
                }
            `

                const result = await model.generateContent(prompt)
                const response = await result.response
                const text = response.text()

                console.log("[AI DEBUG] Raw AI Response:", text)

                // Clean markdown logic if present
                const jsonString = text.replace(/```json/g, "").replace(/```/g, "").trim()

                let rawData;
                try {
                    // Try finding JSON block boundaries
                    const start = jsonString.indexOf('{')
                    const end = jsonString.lastIndexOf('}')
                    if (start !== -1 && end !== -1) {
                        rawData = JSON.parse(jsonString.substring(start, end + 1))
                    } else {
                        rawData = JSON.parse(jsonString)
                    }
                } catch (e) {
                    console.warn("JSON Parse Failed, falling back to manual extraction", e)
                    throw e
                }

                console.log("[AI DEBUG] Parsed missions:", JSON.stringify(rawData.missions, null, 2))

                const missions: Mission[] = rawData.missions.map((m: any) => ({
                    id: crypto.randomUUID(),
                    title: m.title || "Tactical Operation",
                    objective: m.title,
                    deadline: finalDeadline,
                    status: "active",
                    focusScore: 85, // Default high score for AI plans
                    tasks: m.tasks.map((t: any) => ({
                        ...t,
                        id: crypto.randomUUID(),
                        isCompleted: false,
                        priority: t.priority || "High",
                        deadline: t.preferredDate || finalDeadline,
                        duration: t.duration || 60,
                        bufferAfter: t.bufferAfter || 15
                    }))
                }))

                return missions

            } catch (error) {
                attempts++;
                console.error(`Aegis Intelligence Attempt ${attempts} Failed:`, error)
                if (attempts >= maxAttempts) {
                    // Fallback to local simulation ONLY after max attempts
                    console.warn("🔄 AEGIS: AI Failed after retries. Falling back to Simulation Mode.")
                    return [IntelligenceEngine.getSimulationMission(goal, deadline || new Date().toISOString(), crypto.randomUUID())]
                }
                // Small backoff before retry
                await new Promise(resolve => setTimeout(resolve, 1000 * attempts));
            }
        }
        // Should be unreachable due to return in loop
        return []
    },

    // Local Neural Engine (Rule-Based Fallback when Cloud AI is offline)
    getSimulationMission: (goal: string, deadline: string, id: string): Mission => {
        // Pre-process: Protect "a.m." "p.m." so they don't split
        const protectedGoal = goal.replace(/([ap])\.m\./gi, "$1m")
            .replace(/(\d)(?::)(\d)/g, "$1$2") // remove colons from times temporarily

        // 1. Detect Date Range (Horizon)
        // Regex for "from [Date] to [Date]" supporting various formats
        const dateRangeMatch = goal.match(/from\s+([a-zA-Z0-9\s,]+?)\s+to\s+([a-zA-Z0-9\s,]+)/i)
        let extractedDeadline = deadline
        let recurrenceEnds: string | undefined = undefined

        if (dateRangeMatch) {
            try {
                const endStr = dateRangeMatch[2]
                const currentYear = new Date().getFullYear()
                const endDate = new Date(`${endStr} ${currentYear}`)

                if (!isNaN(endDate.getTime())) {
                    recurrenceEnds = endDate.toLocaleDateString("en-CA") // e.g. 2026-01-16
                    extractedDeadline = recurrenceEnds
                    console.log("Aegis Simulation: Detected Horizon ->", recurrenceEnds)
                }
            } catch (e) {
                console.warn("Date parse failed in simulation", e)
            }
        }

        // 2. Smarter Splitting
        // Split on punctuation, newlines, and specific connector words that imply new tasks.
        const rawSegments = protectedGoal.split(/(?:[.;!?\n]+| and then | but first | plus | also, )/i)
            .map(s => s.trim())
            .filter(s => {
                const clean = s.toLowerCase().trim()
                if (clean.length < 3) return false
                // Banned filler words (standalone)
                const banned = /^(also|plus|then|and|so)$/i
                return !banned.test(clean)
            })

        const tasks: Task[] = rawSegments.map(segment => {
            const taskId = crypto.randomUUID()
            let title = segment
            let duration = 60 // default
            let priority: Priority = "High"
            let isFlexible = true
            let preferredTime: string | undefined = undefined
            let isRecurring = false
            let recurrence: "daily" | "weekly" | "monthly" | undefined = undefined

            // Clean start of sentence filler words
            title = title.replace(/^(also|plus|and|then|so),?\s*/i, "")

            // 1. Extract Duration with upgraded regex
            const durMatch = title.match(/(\d+(?:\.\d+)?)\s*(hours?|hrs?|h|minutes?|mins?|m)\b/i)
            if (durMatch) {
                const val = parseFloat(durMatch[1])
                const unit = durMatch[2].toLowerCase()
                if (unit.startsWith("h")) {
                    duration = Math.round(val * 60)
                } else {
                    duration = Math.round(val)
                }
                console.log(`Aegis Intelligence: Parsed duration -> ${duration}m`)
            }

            // 2. Check for Recurring
            if (/every|daily|weekly|habit/i.test(title)) {
                isRecurring = true
                recurrence = "daily" // Default to daily for "every"
                if (/weekly/i.test(title)) recurrence = "weekly"
                isFlexible = false // Habits usually have a set slot or rhythm
            }

            // NEW: Extract Specific Date (e.g., "13th jan", "january 13", "on jan 13")
            let preferredDate: string | undefined = undefined
            const currentYear = new Date().getFullYear()

            // Match patterns like: "13th jan", "jan 13", "january 13", "on jan 13"
            const datePattern = /(?:on\s+)?(\d{1,2})(?:st|nd|rd|th)?\s+(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)/i
            const datePatternReverse = /(?:on\s+)?(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+(\d{1,2})(?:st|nd|rd|th)?/i

            const dateMatch1 = title.match(datePattern)
            const dateMatch2 = title.match(datePatternReverse)

            const monthMap: Record<string, number> = {
                jan: 0, january: 0, feb: 1, february: 1, mar: 2, march: 2,
                apr: 3, april: 3, may: 4, jun: 5, june: 5,
                jul: 6, july: 6, aug: 7, august: 7, sep: 8, september: 8,
                oct: 9, october: 9, nov: 10, november: 10, dec: 11, december: 11
            }

            if (dateMatch1) {
                const day = parseInt(dateMatch1[1])
                const monthStr = dateMatch1[2].toLowerCase().slice(0, 3)
                const month = monthMap[monthStr]

                if (month !== undefined && day >= 1 && day <= 31) {
                    const dateObj = new Date(currentYear, month, day)
                    preferredDate = dateObj.toLocaleDateString("en-CA") // YYYY-MM-DD
                    console.log(`Aegis Simulation: Extracted date -> ${preferredDate}`)

                    // Remove date from title
                    title = title.replace(dateMatch1[0], "").trim()
                }
            } else if (dateMatch2) {
                const day = parseInt(dateMatch2[2])
                const monthStr = dateMatch2[1].toLowerCase().slice(0, 3)
                const month = monthMap[monthStr]

                if (month !== undefined && day >= 1 && day <= 31) {
                    const dateObj = new Date(currentYear, month, day)
                    preferredDate = dateObj.toLocaleDateString("en-CA") // YYYY-MM-DD
                    console.log(`Aegis Simulation: Extracted date -> ${preferredDate}`)

                    // Remove date from title
                    title = title.replace(dateMatch2[0], "").trim()
                }
            }

            // 2. Extract Specific Time
            // Support "from X to Y" or "at X" or "around X till Y"
            // Handles: "from 1000 am to 1200 pm", "10am-12pm", "at 5pm", "around 10 pm till 11 pm"
            const rangeMatch = title.match(/(?:from|between|around)\s*(\d{1,4})\s*(am|pm)?\.?\s*(?:to|till|-)\s*(\d{1,4})\s*(am|pm)?/i)
            const atMatch = title.match(/(?:at|by)\s*(\d{1,2})(?::(\d{2}))?\s*(am|pm)?/i)

            if (rangeMatch) {
                // Parse Range
                // formats: 1000, 10, 10:00. simplified parsing:
                const parseTime = (numStr: string, mer: string) => {
                    let h = 0, m = 0
                    if (numStr.length >= 3) { // 1000 or 1230
                        h = parseInt(numStr.slice(0, -2))
                        m = parseInt(numStr.slice(-2))
                    } else {
                        h = parseInt(numStr)
                    }
                    if (mer) {
                        mer = mer.toLowerCase()
                        if (mer === "pm" && h < 12) h += 12
                        if (mer === "am" && h === 12) h = 0
                    }
                    return { h, m }
                }

                const t1 = parseTime(rangeMatch[1], rangeMatch[2])
                const t2 = parseTime(rangeMatch[3], rangeMatch[4]) // approx

                preferredTime = `${t1.h.toString().padStart(2, '0')}:${t1.m.toString().padStart(2, '0')}`

                // Calculate duration
                let startMin = t1.h * 60 + t1.m
                let endMin = t2.h * 60 + t2.m
                if (endMin < startMin) endMin += 24 * 60 // crosses midnight
                duration = endMin - startMin

                isFlexible = false

                // Clean title
                title = title.replace(rangeMatch[0], "").trim()
            }
            else if (atMatch) {
                let h = parseInt(atMatch[1])
                const m = atMatch[2] ? parseInt(atMatch[2]) : 0
                const mer = atMatch[3] ? atMatch[3].toLowerCase() : null

                if (mer === "pm" && h < 12) h += 12
                if (mer === "am" && h === 12) h = 0

                preferredTime = `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`
                isFlexible = false
            }

            // 4. Priorities
            if (/urgent|asap|now|critical|must/i.test(title)) priority = "Urgent"
            else if (/chill|maybe|later/i.test(title)) priority = "Normal"

            // 5. Cleanup Common Phrases and artifacts
            title = title
                .replace(/\bi (?:want|need|have|must) to\b/gi, "")
                .replace(/\bmake sure to\b/gi, "")
                .replace(/\b(?:at|on|around)\b/gi, "") // Remove leftover prepositions
                .replace(/\s{2,}/g, " ") // Collapse multiple spaces
                .trim()

            // Capitalize
            title = title.charAt(0).toUpperCase() + title.slice(1)

            return {
                id: taskId,
                title: title || "Untitled Task",
                description: `Auto-parsed: "${segment}"`,
                duration,
                priority,
                isCompleted: false,
                isFlexible,
                preferredDate, // ADD THIS
                preferredTime,
                isRecurring,
                recurrence,
                recurrenceEnds, // APPLY THE HORIZON
                bufferAfter: 15,
                transparency: (priority === "Normal" ? "transparent" : "opaque") as "opaque" | "transparent"
            }
        }).filter(t => t.title.length > 3) // Final filter for empty titles

        return {
            id,
            title: "Constructed Plan: " + (tasks[0]?.title.substring(0, 20) || "Mission") + "...",
            objective: goal,
            deadline: extractedDeadline,
            focusScore: 85,
            tasks,
            status: "active"
        }
    }
}
