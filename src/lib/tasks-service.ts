import type { Task, Mission } from "./intelligence"

export const TasksService = {
    getOrCreateTaskList: async (token: string, name: string = "Aegis Missions") => {
        console.log("Aegis Tasks: Searching for list:", name)
        try {
            const response = await fetch("https://www.googleapis.com/tasks/v1/users/@me/lists", {
                headers: { Authorization: `Bearer ${token}` }
            })

            if (!response.ok) {
                if (response.status === 401 || response.status === 403) throw new Error("AUTH_SCOPE_REQUIRED")
                throw new Error(`List fetch failed: ${response.status}`)
            }

            const data = await response.json()
            const lists = data.items || []
            const existingList = lists.find((l: any) => l.title === name)

            if (existingList) {
                console.log("Aegis Tasks: Using existing list:", existingList.id)
                return existingList.id
            }

            console.log("Aegis Tasks: Creating new mission list...")
            const createResponse = await fetch("https://www.googleapis.com/tasks/v1/users/@me/lists", {
                method: "POST",
                headers: {
                    Authorization: `Bearer ${token}`,
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ title: name })
            })

            const newList = await createResponse.json()
            return newList.id
        } catch (err) {
            console.error("Aegis Tasks: List Management Error", err)
            throw err
        }
    },

    createTask: async (token: string, taskListId: string, task: Task) => {
        const newTask = {
            title: `${task.priority === "High" ? "🚨 " : "🛡️ "}${task.title}`,
            notes: `${task.description}\n\n[AEGIS MISSION DIRECTIVE]`,
        }

        const response = await fetch(`https://www.googleapis.com/tasks/v1/lists/${taskListId}/tasks`, {
            method: "POST",
            headers: {
                Authorization: `Bearer ${token}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify(newTask)
        })

        if (!response.ok) {
            console.error("Aegis Tasks: Task Insertion Failed", await response.text())
            throw new Error(`Sync Error: ${response.status}`)
        }
    },

    syncMissionToTasks: async (token: string, mission: Mission) => {
        console.log("Aegis Sync: Initiating Bridge...")
        const taskListId = await TasksService.getOrCreateTaskList(token)

        for (const task of mission.tasks) {
            console.log("Aegis Sync: Deploying task...", task.title)
            await TasksService.createTask(token, taskListId, task)
        }
        console.log("Aegis Sync: Bridge established successfully.")
    }
}
