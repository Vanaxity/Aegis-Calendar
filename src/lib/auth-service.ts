export const AuthService = {
    login: async (): Promise<string> => {
        return new Promise((resolve, reject) => {
            chrome.identity.getAuthToken({ interactive: true }, (token) => {
                if (chrome.runtime.lastError) {
                    console.error(chrome.runtime.lastError)
                    reject(chrome.runtime.lastError)
                } else if (token) {
                    resolve(token)
                } else {
                    reject(new Error("No token retrieved"))
                }
            })
        })
    },

    invalidateToken: async (token: string): Promise<void> => {
        return new Promise((resolve) => {
            chrome.identity.removeCachedAuthToken({ token }, () => {
                resolve()
            })
        })
    },

    logout: async () => {
        return new Promise<void>((resolve) => {
            chrome.identity.getAuthToken({ interactive: false }, (token) => {
                if (token) {
                    chrome.identity.removeCachedAuthToken({ token }, () => {
                        resolve()
                    })
                } else {
                    resolve()
                }
            })
        })
    },

    // Check if user is currently signed in (non-interactive)
    checkAuth: async (): Promise<string | null> => {
        return new Promise((resolve) => {
            chrome.identity.getAuthToken({ interactive: false }, (token) => {
                if (chrome.runtime.lastError || !token) {
                    resolve(null)
                } else {
                    resolve(token)
                }
            })
        })
    }
}
