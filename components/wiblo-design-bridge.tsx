"use client"

import { useEffect } from "react"

const STYLE_PROPS = [
  "fontFamily", "fontSize", "fontWeight", "lineHeight", "letterSpacing", "textAlign", "color",
  "backgroundColor", "backgroundImage", "padding", "paddingTop", "paddingRight", "paddingBottom",
  "paddingLeft", "margin", "marginTop", "marginRight", "marginBottom", "marginLeft", "display",
  "flexDirection", "justifyContent", "alignItems", "gap", "borderRadius", "borderWidth",
  "borderColor", "borderStyle", "width", "height", "minWidth", "maxWidth", "minHeight", "maxHeight",
]

export function WibloDesignBridge() {
  useEffect(() => {
    let enabled = false
    let selectedEl: HTMLElement | null = null

    // Create highlight overlays
    const hoverHL = document.createElement("div")
    hoverHL.style.cssText = "position:fixed;pointer-events:none;border:2px solid #60a5fa;background:rgba(96,165,250,0.1);z-index:999998;display:none;box-sizing:border-box;"
    document.body.appendChild(hoverHL)

    const selectHL = document.createElement("div")
    selectHL.style.cssText = "position:fixed;pointer-events:none;border:2px solid #7156FF;background:rgba(113,86,255,0.1);z-index:999999;display:none;box-sizing:border-box;"
    const label = document.createElement("span")
    label.style.cssText = "position:absolute;top:-22px;left:0;background:#7156FF;color:#fff;font-size:11px;font-weight:500;padding:2px 6px;border-radius:3px;font-family:system-ui;white-space:nowrap;"
    selectHL.appendChild(label)
    document.body.appendChild(selectHL)

    const ignore = (el: HTMLElement) => !el || ["SCRIPT","STYLE","META","LINK","HEAD","HTML","NOSCRIPT"].includes(el.tagName)

    const getInfo = (el: HTMLElement) => {
      const cs = getComputedStyle(el)
      const r = el.getBoundingClientRect()
      const styles: Record<string,string> = {}
      STYLE_PROPS.forEach(p => { styles[p] = cs.getPropertyValue(p.replace(/[A-Z]/g, m => "-" + m.toLowerCase())) })

      // Generate selector
      const path: string[] = []
      let cur: HTMLElement | null = el
      while (cur && cur !== document.body) {
        let s = cur.tagName.toLowerCase()
        if (cur.id) { path.unshift("#" + cur.id); break }
        if (cur.className && typeof cur.className === "string") {
          const cls = cur.className.split(" ").filter(Boolean).slice(0, 2)
          if (cls.length) s += "." + cls.join(".")
        }
        path.unshift(s)
        cur = cur.parentElement
      }

      return {
        selector: path.join(" > "),
        tagName: el.tagName.toLowerCase(),
        className: typeof el.className === "string" ? el.className : "",
        id: el.id || null,
        textContent: el.childNodes.length === 1 && el.childNodes[0]?.nodeType === 3 ? el.textContent?.slice(0, 100) : null,
        rect: { top: r.top, left: r.left, width: r.width, height: r.height },
        styles,
      }
    }

    const onClick = (e: MouseEvent) => {
      if (!enabled) return
      const t = e.target as HTMLElement
      if (ignore(t)) return
      e.preventDefault()
      e.stopPropagation()
      selectedEl = t
      const r = t.getBoundingClientRect()
      selectHL.style.cssText = `position:fixed;pointer-events:none;border:2px solid #7156FF;background:rgba(113,86,255,0.1);z-index:999999;display:block;box-sizing:border-box;top:${r.top}px;left:${r.left}px;width:${r.width}px;height:${r.height}px;`
      label.textContent = t.tagName.toLowerCase()
      window.parent?.postMessage({ type: "ELEMENT_CLICKED", element: getInfo(t) }, "*")
    }

    const onOver = (e: MouseEvent) => {
      if (!enabled) return
      const t = e.target as HTMLElement
      if (ignore(t) || t === selectedEl) { hoverHL.style.display = "none"; return }
      const r = t.getBoundingClientRect()
      hoverHL.style.cssText = `position:fixed;pointer-events:none;border:2px solid #60a5fa;background:rgba(96,165,250,0.1);z-index:999998;display:block;box-sizing:border-box;top:${r.top}px;left:${r.left}px;width:${r.width}px;height:${r.height}px;`
    }

    const onOut = () => { if (enabled) hoverHL.style.display = "none" }

    const onMsg = (e: MessageEvent) => {
      if (e.data?.type === "DESIGN_MODE_ENABLE") {
        enabled = true
        document.body.style.cursor = "crosshair"
        document.addEventListener("click", onClick, true)
        document.addEventListener("mouseover", onOver, true)
        document.addEventListener("mouseout", onOut, true)
        window.parent?.postMessage({ type: "DESIGN_MODE_READY" }, "*")
      } else if (e.data?.type === "DESIGN_MODE_DISABLE") {
        enabled = false
        document.body.style.cursor = ""
        document.removeEventListener("click", onClick, true)
        document.removeEventListener("mouseover", onOver, true)
        document.removeEventListener("mouseout", onOut, true)
        hoverHL.style.display = "none"
        selectHL.style.display = "none"
        selectedEl = null
      }
    }

    window.addEventListener("message", onMsg)
    return () => {
      window.removeEventListener("message", onMsg)
      hoverHL.remove()
      selectHL.remove()
    }
  }, [])

  return null
}
