import type { PlasmoCSConfig, PlasmoGetInlineAnchor } from "plasmo"
import { MissionControl } from "~components/MissionControl"
import cssText from "data-text:~/components/MissionControl.css"

export const config: PlasmoCSConfig = {
    matches: ["https://*/*"]
}

export const getInlineAnchor: PlasmoGetInlineAnchor = async () =>
    document.body

export const getStyle = () => {
    const style = document.createElement("style")
    style.textContent = cssText
    style.id = "aegis-hud-styles"
    return style
}

const MissionControlOverlay = () => {
    return <MissionControl />
}

export default MissionControlOverlay
