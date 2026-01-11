import { CalendarService } from "~lib/calendar-service"
import { AuthService } from "~lib/auth-service"

export { }

console.log("Aegis Background: Tactical Presence Established.")

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === "AEGIS_DELETE_EVENT") {
        const executeDelete = async () => {
            try {
                const token = await AuthService.checkAuth()
                if (token && request.eventId) {
                    await CalendarService.deleteEvent(token, request.eventId)
                    console.log(`Aegis Background: Event ${request.eventId} neutralized.`)
                    return { success: true }
                }
                return { success: false, error: "No Auth Token" }
            } catch (error: any) {
                console.error("Aegis Background: Deletion Failure", error)
                return { success: false, error: error.message }
            }
        }

        executeDelete().then(sendResponse)
        return true // Keep channel open for async
    }

    if (request.action === "AEGIS_AUTH_LOGIN") {
        AuthService.login()
            .then(token => sendResponse({ success: true, token }))
            .catch(error => sendResponse({ success: false, error: error.message || error }))
        return true
    }

    if (request.action === "AEGIS_CHECK_AUTH") {
        AuthService.checkAuth()
            .then(token => sendResponse({ success: true, token }))
            .catch(error => sendResponse({ success: false, error: error.message || error }))
        return true
    }

    if (request.action === "AEGIS_CREATE_EVENT") {
        const executeCreate = async () => {
            try {
                const token = await AuthService.checkAuth()
                if (token && request.event) {
                    // Use Calendar API to insert
                    // We need to implement insertEvent in CalendarService on the fly or inline here?
                    // Better to keep it clean. Let's assume CalendarService has it or use fetch directly.
                    // For speed, I will use fetch here if CalendarService is missing it, but I should check CalendarService first.
                    // Actually, I'll use CalendarService.createEvent if it exists, if not I'll inline the fetch.

                    const response = await fetch("https://www.googleapis.com/calendar/v3/calendars/primary/events", {
                        method: "POST",
                        headers: {
                            "Authorization": `Bearer ${token}`,
                            "Content-Type": "application/json"
                        },
                        body: JSON.stringify(request.event)
                    })
                    const data = await response.json()

                    if (response.ok) {
                        console.log(`Aegis Background: Event Created ${data.id}`)
                        return { success: true, eventId: data.id }
                    } else {
                        throw new Error(data.error?.message || "Creation Failed")
                    }
                }
                return { success: false, error: "No Auth Token" }
            } catch (error: any) {
                console.error("Aegis Background: Creation Failure", error)
                return { success: false, error: error.message }
            }
        }
        executeCreate().then(sendResponse)
        return true
    }

    if (request.action === "AEGIS_SET_WORK_TAB") {
        console.log("📡 [MESSAGE] AEGIS_SET_WORK_TAB received:", request)

        // User explicitly marks this tab as their focus
        // request.tabId comes from the sender usually, or explicit payload
        // If request comes from popup, sender.tab might be undefined, so we prefer payload
        const targetTabId = request.tabId || sender.tab?.id

        console.log(`[LOCK] Target tab ID: ${targetTabId}`)

        if (targetTabId) {
            const newState = {
                isActive: true,
                workTabId: targetTabId,
                distractionCount: 0,
                currentScore: 100, // Start fresh
                startTime: Date.now()
            }

            console.log("[LOCK] Setting state:", newState)

            chrome.storage.local.set({
                aegis_focus_state: newState
            }).then(() => {
                console.log(`✅ Aegis Focus: Work Tab Set to ${targetTabId}`)
                chrome.action.setBadgeText({ text: "100%" })
                chrome.action.setBadgeBackgroundColor({ color: "#10B981" }) // Green
                sendResponse({ success: true })
            }).catch(err => {
                console.error("❌ Failed to set focus state:", err)
                sendResponse({ success: false, error: err.message })
            })
        } else {
            console.error("❌ No tab ID available!")
            sendResponse({ success: false, error: "No tab ID" })
        }
        return true
    }

    if (request.action === "AEGIS_CLEAR_FOCUS") {
        console.log("📡 [MESSAGE] AEGIS_CLEAR_FOCUS received")
        chrome.storage.local.remove("aegis_focus_state").then(() => {
            console.log("✅ Focus state cleared")
            chrome.action.setBadgeText({ text: "" })
            sendResponse({ success: true })
        }).catch(err => {
            console.error("❌ Failed to clear focus state:", err)
            sendResponse({ success: false, error: err.message })
        })
        return true
    }
})

// === AEGIS FOCUS MONITORING SYSTEM ===
console.log("Aegis Focus Monitor: Listener Initialized")

chrome.tabs.onActivated.addListener(async (activeInfo) => {
    try {
        console.log(`[FOCUS] Tab activated: ${activeInfo.tabId}`)

        const storage = await chrome.storage.local.get("aegis_focus_state")
        const state = storage.aegis_focus_state

        console.log("[FOCUS] Current state:", state)

        if (state && state.isActive && state.workTabId) {
            console.log(`[FOCUS] Comparing: active=${activeInfo.tabId} vs locked=${state.workTabId}`)

            if (activeInfo.tabId !== state.workTabId) {
                // DISTRACTION DETECTED
                console.log("🚨 Aegis Focus: DISTRACTION DETECTED! Penalizing...")
                const currentScore = state.currentScore !== undefined ? state.currentScore : 100
                const newScore = Math.max(0, currentScore - 2) // -2 penalty per switch
                const newDistractions = (state.distractionCount || 0) + 1

                console.log(`[FOCUS] Score: ${currentScore} -> ${newScore}, Distractions: ${newDistractions}`)

                await chrome.storage.local.set({
                    aegis_focus_state: {
                        ...state,
                        currentScore: newScore,
                        distractionCount: newDistractions
                    }
                })

                chrome.action.setBadgeText({ text: `${newScore}%` })
                chrome.action.setBadgeBackgroundColor({ color: "#EF4444" }) // Red alert
            } else {
                // FOCUS RESTORED
                console.log("✅ Aegis Focus: Target Re-acquired.")
                const currentScore = state.currentScore !== undefined ? state.currentScore : 100

                chrome.action.setBadgeText({ text: `${currentScore}%` })
                chrome.action.setBadgeBackgroundColor({ color: "#10B981" }) // Green
            }
        } else {
            console.log("[FOCUS] Not active or no work tab set")
        }
    } catch (e) {
        console.error("❌ Focus Monitor Error:", e)
    }
})
