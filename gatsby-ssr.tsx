import React from "react"
import type { GatsbySSR } from "gatsby"
import ThemeContextProvider from "./src/context/ThemeContextProvider"
import { ThemeMode } from "./src/types/theme"

export const wrapRootElement: GatsbySSR["wrapRootElement"] = ({ element }) => (
  <ThemeContextProvider>{element}</ThemeContextProvider>
)

// Runs before React hydrates so the stored theme paints on the first frame.
const themeInitScript = `(function () {
  var isDark = false
  try {
    isDark = Boolean(JSON.parse(localStorage.getItem("darkMode")))
  } catch (e) {}
  document.body.className = isDark ? "${ThemeMode.Dark}" : "${ThemeMode.Light}"
})()`

// Intro loader (brand book v1.0, "logo typing"): on the first page of each
// browser session, a full-screen panel shows "> " and types "praneeth-rdy" at
// 45ms a letter, holds, then fades out (about 1.1s in all). It lives outside
// the React root, so hydration never touches it. It is hidden unless the
// script below adds `intro-loading` to <html>, so visitors without JavaScript
// or with reduced motion never see it; a CSS failsafe hides it after 2s if the
// script stops. It reads the theme from the body class set by themeInitScript
// and never writes document.body.className itself. The CSS is inline so it
// applies before any stylesheet loads (and purgecss never sees it).
const INTRO_HANDLE = "praneeth-rdy"
const INTRO_STORAGE_KEY = "introShown"

const introLoaderStyle = `
#intro-loader { display: none; }
html.intro-loading #intro-loader {
  display: flex;
  position: fixed;
  inset: 0;
  z-index: 2147483000;
  align-items: center;
  justify-content: center;
  background: #f8f8f8;
  color: #131313;
  font-family: "Muli", "Mulish", sans-serif;
  font-weight: 700;
  font-size: clamp(28px, 6vw, 44px);
  letter-spacing: 0.05em;
  line-height: 1;
  animation: intro-loader-failsafe 0s linear 2s forwards;
}
html.intro-loading body.dark #intro-loader { background: #131313; color: #f8f8f8; }
#intro-loader .intro-wm { display: inline-flex; align-items: baseline; white-space: nowrap; }
#intro-loader .intro-prompt { margin-right: 0.3em; }
/* The hidden full handle reserves the final width, so the typed text grows
   left to right in place instead of re-centring on every letter. */
#intro-loader .intro-slot { display: inline-grid; }
#intro-loader .intro-ghost,
#intro-loader .intro-typed { grid-area: 1 / 1; display: inline-flex; align-items: baseline; }
#intro-loader .intro-ghost { visibility: hidden; }
#intro-loader .intro-cursor {
  display: inline-block;
  width: 0.62em;
  height: 0.1em;
  margin-left: 0.08em;
  background: #131313;
  animation: intro-loader-blink 1s step-end infinite;
}
.dark #intro-loader .intro-cursor { background: #dddddd; }
html.intro-loading #intro-loader.intro-done {
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.25s ease;
}
@keyframes intro-loader-blink { 50% { opacity: 0; } }
@keyframes intro-loader-failsafe {
  to { opacity: 0; visibility: hidden; pointer-events: none; }
}`

const introLoaderScript = `(function () {
  var el = document.getElementById("intro-loader")
  if (!el) return
  var play = false
  try {
    play =
      !sessionStorage.getItem("${INTRO_STORAGE_KEY}") &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches
    if (play) sessionStorage.setItem("${INTRO_STORAGE_KEY}", "1")
  } catch (e) {
    play = false
  }
  if (!play) {
    el.parentNode.removeChild(el)
    return
  }
  var root = document.documentElement
  root.classList.add("intro-loading")
  var out = el.querySelector(".intro-handle")
  var full = "${INTRO_HANDLE}"
  var typed = 0
  var started = false
  function finish() {
    el.classList.add("intro-done")
    setTimeout(function () {
      root.classList.remove("intro-loading")
      if (el.parentNode) el.parentNode.removeChild(el)
    }, 260)
  }
  function type() {
    typed++
    out.textContent = full.slice(0, typed)
    if (typed < full.length) setTimeout(type, 45)
    else setTimeout(finish, 250)
  }
  function start() {
    if (started) return
    started = true
    setTimeout(type, 100)
  }
  // Wait briefly for the web font so the handle types in Muli.
  try {
    document.fonts.load('700 1em "Muli"').then(start, start)
  } catch (e) {
    start()
  }
  setTimeout(start, 300)
})()`

export const onRenderBody: GatsbySSR["onRenderBody"] = ({
  setHeadComponents,
  setPreBodyComponents,
}) => {
  setHeadComponents([
    <style
      key="intro-loader-style"
      dangerouslySetInnerHTML={{ __html: introLoaderStyle }}
    />,
  ])
  setPreBodyComponents([
    <script
      key="theme-init"
      dangerouslySetInnerHTML={{ __html: themeInitScript }}
    />,
    <div key="intro-loader" id="intro-loader" aria-hidden="true">
      <span className="intro-wm">
        <span className="intro-prompt">&gt;</span>
        <span className="intro-slot">
          <span className="intro-ghost">
            {INTRO_HANDLE}
            <i className="intro-cursor" />
          </span>
          <span className="intro-typed">
            <span className="intro-handle" />
            <i className="intro-cursor" />
          </span>
        </span>
      </span>
    </div>,
    <script
      key="intro-loader-init"
      dangerouslySetInnerHTML={{ __html: introLoaderScript }}
    />,
  ])
}
