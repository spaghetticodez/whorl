pragma ComponentBehavior: Bound

import Quickshell
import Quickshell.Hyprland
import Quickshell.Io
import Quickshell.Wayland
import QtQuick
import qs.Commons
import qs.Commons as Commons
import "SpiralModel.js" as SpiralModel
import "WhorlStrings.js" as WhorlStrings

Item {
  id: root

  property var shell: null
  property var manifest: null
  readonly property var appLibrary: root.shell ? root.shell.appLibrary : null

  property bool opened: false
  property bool panelVisible: false
  property bool closing: false
  property bool notifyHostAfterClose: false
  property real visualProgress: 0
  property string filterText: ""
  property bool favoritesOnly: false
  property string settingsPage: ""
  property var appearanceDraft: null
  property bool appearanceSaving: false
  property bool altHeld: false
  property bool launching: false
  property var queuedLaunch: null
  property real launchPulse: 0
  readonly property var motion: SpiralModel.motionProfile(root.visualConfig)
  readonly property var visualConfig: root.appearanceDraft
    ? SpiralModel.mergeAppearance(root.config, root.appearanceDraft) : root.config
  onMotionChanged: if (root.motion.mode === "off") { trailFade.stop(); root.trailStrength = 0 }
  property int selectedIndex: 0
  property real animatedShift: 0
  property int trailFromIndex: 0
  property int trailToIndex: 0
  property real trailStrength: 0
  readonly property var trailPoints: root.opened && !root.settingsPage && root.trailStrength > 0
    ? root.trailFor(root.trailFromIndex, root.trailToIndex, root.rows.length, root.animatedShift,
      panel.width, panel.height, root.visualConfig, root.nodeSize, root.motion.mode) : []
  property var rows: []
  property int matchedCount: 0
  property var catalog: []
  property bool pointerArmed: false
  // Last pointer position in scene coordinates; hover selects only after the
  // pointer itself moves, not when nodes slide under a still cursor.
  property var lastPointer: null
  // Magnetic pointer mode: while the mouse drives, the spiral holds still and
  // the nearest node is selected; keyboard and wheel orbit as before.
  property bool pointerDriving: false
  // Spiral position the pointer mode rests at. It changes only when the
  // pointer pauses (dwell), never while the mouse moves.
  property real pointerShift: 0
  property int dwellTarget: -1
  property bool settling: false
  readonly property int dwellPickMs: 350
  readonly property int dwellHomeMs: 700
  property real magnetPullX: 0
  property real magnetPullY: 0
  property bool unwinding: false
  readonly property real magnetRadius: root.nodeSize * 0.8
  property bool focusWasAcquired: false
  property real wheelRemainder: 0
  property bool idCopied: false
  property string actionConflictMessage: ""
  property bool actionConflictWarned: false
  property string configFeedback: ""
  property string pendingActionId: ""
  property bool catalogSourceReady: false
  property bool catalogTimedOut: false
  property bool catalogProviderFailed: false
  property bool catalogWarned: false
  property string coreSection: ""
  readonly property string catalogStatus: root.coreSection
    ? (root.rows.length > 0 ? "ready" : "no-matches")
    : SpiralModel.catalogState(
      root.rows.length, root.catalogSourceReady && !root.catalogProviderFailed,
      root.catalogTimedOut, root.filterText.length > 0, root.catalog.length > 0)

  // Keep a complete config on the root from the first binding evaluation.
  // Loader creates this item before ConfigStore's child initializer is
  // guaranteed to have run, so binding through configStore.config directly
  // produces a transient undefined value during shell startup.
  property var config: SpiralModel.normalizeConfig({})
  readonly property color surface: Commons.Color.menu.background
  readonly property color foreground: Commons.Color.foreground
  readonly property color muted: Commons.Color.muted
  readonly property color accent: Commons.Color.accent
  readonly property color scrim: Commons.Color.menu.scrim
  readonly property int nodeSize: Math.round(root.visualConfig.appearance.iconSize + Style.space(18))
  readonly property int visibleFavoriteCount: root.rows.filter(function(row) {
    return root.config.pinned.indexOf(row.id) >= 0
  }).length
  readonly property var selectedPoint: root.pointFor(root.selectedIndex, root.rows.length,
    root.animatedShift, panel.width, panel.height, root.visualConfig, root.nodeSize)
  readonly property var dividerPoint: root.pointFor(root.visibleFavoriteCount - 0.5, root.rows.length,
    root.animatedShift, panel.width, panel.height, root.visualConfig, root.nodeSize)
  readonly property var targetScreen: root.resolveTargetScreen()
  readonly property var coreHot: root.coreSection ? [] : SpiralModel.coreHotGates(root.filterText, root.gateLabels)
  readonly property real coreCell: SpiralModel.coreCellRadius(panel.height)
  // Display strings follow Omarchy's language; English per-string fallback.
  readonly property var strings: WhorlStrings.buildStrings(languageSource.language,
    languageSource.shellStrings, SpiralModel.coreMenuLabels(languageSource.menuCatalog))
  readonly property var gateLabels: SpiralModel.coreGateLabels(root.strings)
  onStringsChanged: if (root.opened) root.rebuild()

  function actionText() {
    return { url: WhorlStrings.tr(root.strings, "action.url"), theme: WhorlStrings.tr(root.strings, "action.theme") }
  }

  function coreText(section) {
    var gate = root.gateLabels[section] || section
    return {
      gate: gate,
      submenu: WhorlStrings.tr(root.strings, "core.submenu", [gate]),
      opener: WhorlStrings.tr(root.strings, "core.opener", [gate]),
      all: WhorlStrings.tr(root.strings, "core.all", [gate]),
      whole: WhorlStrings.tr(root.strings, "core.whole", [gate])
    }
  }

  function focusedScreen(screens) {
    var monitor = Hyprland.focusedMonitor
    var name = monitor ? String(monitor.name || "") : ""
    for (var i = 0; i < screens.length; i++) {
      if (String(screens[i].name || "") === name) return screens[i]
    }
    return null
  }

  function resolveTargetScreen() {
    var screens = Quickshell.screens || []
    if (screens.length === 0) return null
    var preference = root.config.behaviour.monitor
    if (typeof preference === "number")
      return preference < screens.length ? screens[preference] : (root.focusedScreen(screens) || screens[0])
    if (preference === "primary") return screens[0]
    return root.focusedScreen(screens) || screens[0]
  }

  function entryValue(entry, key) {
    try { return entry && entry[key] !== undefined ? entry[key] : "" } catch (error) { return "" }
  }

  function scanCatalogRows() {
    var fallback = DesktopEntries.applications.values
    if (!fallback) throw new Error("DesktopEntries unavailable")
    return SpiralModel.normalizeFallbackCatalog(fallback)
  }

  function loadCatalog(forceRebuild) {
    try {
      // Validate and fingerprint the selected provider before consulting cache.
      // A host failure must not be hidden by an unchanged DesktopEntries list.
      var hostRows = root.appLibrary ? SpiralModel.scanHostCatalog(root.appLibrary) : null
      var fallback = hostRows === null ? DesktopEntries.applications.values : null
      if (hostRows === null && !fallback) throw new Error("DesktopEntries unavailable")
      var fingerprint = hostRows !== null
        ? "host:" + SpiralModel.catalogFingerprint(hostRows)
        : "fallback:" + SpiralModel.catalogFingerprint(fallback)
      var cached = forceRebuild ? null : catalogCache.cache
      var resolved = SpiralModel.resolveCatalogCache(cached, fingerprint, function() {
        return hostRows !== null ? hostRows : root.scanCatalogRows()
      })
      root.catalog = resolved.entries
      root.catalogSourceReady = true
      root.catalogProviderFailed = false
      root.catalogTimedOut = false
      root.catalogWarned = false
      if (!resolved.hit) catalogCache.save(resolved.cache)
    } catch (error) {
      root.catalogProviderFailed = true
      root.catalogSourceReady = false
      root.catalog = []
      if (!root.catalogWarned) {
        console.warn("WHORL: application catalog provider unavailable (" + (root.appLibrary ? "appLibrary" : "DesktopEntries") + ")")
        root.catalogWarned = true
      }
    }
  }

  function rebuild() {
    trailFade.stop()
    root.trailStrength = 0
    if (root.coreSection) {
      root.actionConflictMessage = ""
      root.rows = SpiralModel.filterCoreRows(
        SpiralModel.coreSectionRows(coreMenu.items, root.coreSection, root.coreText(root.coreSection)), root.filterText)
      root.matchedCount = root.rows.length
      root.selectedIndex = Math.max(0, Math.min(root.selectedIndex, root.rows.length - 1))
      root.animatedShift = root.pointerDriving ? root.clampPointerShift() : root.selectedIndex
      return
    }
    var maxItems = root.config.spiral.maxItems
    var mixed = root.catalogSourceReady && !root.catalogProviderFailed
      ? root.catalog.concat(SpiralModel.actionCatalogRows(root.config.actions, root.actionText())) : []
    var resolved = SpiralModel.resolveActionConflicts(mixed)
    var entries = resolved.rows
    root.actionConflictMessage = resolved.conflicts.length
      ? WhorlStrings.tr(root.strings, "feedback.conflict",
        [resolved.conflicts[0].actionLabel, resolved.conflicts[0].id, resolved.conflicts[0].app])
      : ""
    if (resolved.conflicts.length && !root.actionConflictWarned) {
      root.actionConflictWarned = true
      console.warn("WHORL: " + WhorlStrings.tr(null, "feedback.conflict",
        [resolved.conflicts[0].actionLabel, resolved.conflicts[0].id, resolved.conflicts[0].app]))
    }
    root.rows = SpiralModel.filterAndRank(entries, root.filterText, usageStore.usage, {
      maxItems: maxItems,
      pinned: root.config.pinned,
      favoritesOnly: root.favoritesOnly,
      hidden: root.config.hidden,
      aliases: root.config.aliases,
      now: Date.now()
    })
    root.matchedCount = SpiralModel.matchCount(entries, root.filterText, usageStore.usage, {
      pinned: root.config.pinned,
      favoritesOnly: root.favoritesOnly,
      hidden: root.config.hidden,
      aliases: root.config.aliases,
      now: Date.now()
    })
    if (root.rows.length === 0) root.selectedIndex = 0
    else root.selectedIndex = Math.max(0, Math.min(root.selectedIndex, root.rows.length - 1))
    // While the mouse drives, the spiral keeps its resting position so it
    // never slides away from the pointer (e.g. a catalog refresh or a pin).
    root.animatedShift = root.pointerDriving ? root.clampPointerShift() : root.selectedIndex
  }

  function warmCatalog(forceRebuild) {
    if (!catalogCache.loaded) {
      if (!catalogWarmup.running) catalogWarmup.restart()
      return
    }
    root.loadCatalog(forceRebuild === true)
    root.rebuild()
    if (root.catalogSourceReady) catalogWarmup.stop()
  }

  function retryCatalog() {
    root.catalogTimedOut = false
    root.catalogSourceReady = false
    root.catalogProviderFailed = false
    root.catalogWarned = false
    root.catalog = []
    root.rebuild()
    catalogWarmup.restart()
    root.warmCatalog(true)
  }

  function snapShift(value) {
    trailFade.stop()
    root.trailStrength = 0
    shiftAnimation.enabled = false
    root.animatedShift = value
    shiftAnimation.enabled = true
  }

  function setFilter(value) {
    root.filterText = String(value || "")
    root.releasePointer()
    root.selectedIndex = 0
    root.snapShift(0)
    root.rebuild()
  }

  function setView(favoritesOnly) {
    if (root.appearanceSaving || root.launching) return
    root.altHeld = false
    root.appearanceDraft = null
    root.settingsPage = ""
    root.coreSection = ""
    root.favoritesOnly = favoritesOnly === true
    root.setFilter(root.filterText)
    Qt.callLater(function() { if (root.opened) keyCatcher.forceActiveFocus() })
  }

  function openSettings(page) {
    if (root.appearanceSaving || root.launching || configStore.pendingConfig !== null) return
    if (page !== "appearance" && page !== "favorites") return
    root.altHeld = false
    trailFade.stop()
    root.trailStrength = 0
    root.appearanceDraft = page === "appearance" ? SpiralModel.normalizeConfig(root.config) : null
    root.settingsPage = page
    Qt.callLater(function() { settingsPanel.forceActiveFocus() })
  }

  function cancelSettings() {
    if (root.appearanceSaving) return
    root.altHeld = false
    root.appearanceDraft = null
    root.settingsPage = ""
    Qt.callLater(function() { if (root.opened) keyCatcher.forceActiveFocus() })
  }

  function previewMotion(mode) {
    if (root.settingsPage !== "appearance" || root.appearanceSaving) return
    root.appearanceDraft = SpiralModel.setMotionMode(root.appearanceDraft, mode)
  }

  function previewPreset(name) {
    if (root.settingsPage !== "appearance" || root.appearanceSaving) return
    root.appearanceDraft = SpiralModel.applyAppearancePreset(root.appearanceDraft, name)
  }

  function previewAppearance(key, value) {
    if (root.settingsPage !== "appearance" || root.appearanceSaving) return
    root.appearanceDraft = SpiralModel.updateAppearance(root.appearanceDraft, key, value)
  }

  function applyAppearance() {
    if (!root.appearanceDraft || root.settingsPage !== "appearance" || root.appearanceSaving) return
    root.appearanceSaving = true
    if (!configStore.save(SpiralModel.mergeAppearance(root.config, root.appearanceDraft)))
      root.appearanceSaving = false
  }

  function syncConfig(next) {
    var selected = root.rows[root.selectedIndex]
    root.config = next || SpiralModel.normalizeConfig({})
    if (root.appearanceSaving) {
      root.appearanceSaving = false
      root.appearanceDraft = null
      root.settingsPage = ""
      Qt.callLater(function() { if (root.opened) keyCatcher.forceActiveFocus() })
    }
    root.rebuild()
    if (selected) {
      for (var i = 0; i < root.rows.length; i++) {
        if (root.rows[i].id === selected.id) {
          root.selectedIndex = i
          root.snapShift(i)
          break
        }
      }
    }
  }

  function select(delta) {
    if (root.rows.length === 0) return
    root.pointerArmed = false
    root.releasePointer()
    root.selectIndex((root.selectedIndex + delta + root.rows.length) % root.rows.length)
  }

  function selectIndex(index) {
    if (root.rows.length === 0 || root.launching || root.settingsPage) return
    root.unwinding = false
    root.settling = false
    var previous = root.selectedIndex
    var next = Math.max(0, Math.min(index, root.rows.length - 1))
    var wraps = SpiralModel.prefersSnapShift(previous, next, root.rows.length)
    root.selectedIndex = next
    if (wraps) root.snapShift(next)
    else root.animatedShift = next
    if (previous !== next && !wraps && root.motion.mode !== "off") {
      root.trailFromIndex = previous
      root.trailToIndex = next
      root.trailStrength = 1
      trailFade.restart()
    }
  }

  function toggleInSelectedList(key) {
    if (root.coreSection) return
    if (root.selectedIndex < 0 || root.selectedIndex >= root.rows.length) return
    var entry = root.rows[root.selectedIndex]
    var id = String((entry && entry.id) || "")
    if (!id) return
    var decision = SpiralModel.toggleConfigList(root.config, key, id)
    if (!decision.ok) {
      root.configFeedback = WhorlStrings.tr(root.strings,
        key === "pinned" ? "feedback.limitPins" : "feedback.limitHidden", [decision.limit])
      return
    }
    root.configFeedback = ""
    configStore.save(decision.config)
  }

  function copySelectedId() {
    if (root.selectedIndex < 0 || root.selectedIndex >= root.rows.length) return
    var entry = root.rows[root.selectedIndex]
    var id = String((entry && entry.id) || "")
    if (!id) return
    Quickshell.clipboardText = id
    root.idCopied = true
    copiedTimer.restart()
  }

  function hideFromHost() {
    if (root.shell && typeof root.shell.hide === "function")
      root.shell.hide((root.manifest && root.manifest.id) || "spaghetticodez.spiral-launcher")
  }

  function open(payloadJson) {
    root.cancelLaunch()
    root.appearanceDraft = null
    root.settingsPage = ""
    closeAnimation.stop()
    openAnimation.stop()
    root.filterText = ""
    root.coreSection = ""
    root.selectedIndex = 0
    root.snapShift(0)
    root.pointerArmed = false
    root.lastPointer = null
    root.releasePointer()
    root.focusWasAcquired = false
    root.wheelRemainder = 0
    root.configFeedback = ""
    languageSource.refresh()
    root.warmCatalog()
    if (root.appLibrary && typeof root.appLibrary.refreshIcons === "function") root.appLibrary.refreshIcons()
    if (!root.catalogSourceReady) catalogWarmup.restart()
    root.closing = false
    root.notifyHostAfterClose = false
    root.panelVisible = true
    root.opened = true
    root.visualProgress = 0
    openAnimation.from = 0
    openAnimation.to = 1
    openAnimation.duration = root.motion.openMs
    openAnimation.start()
    Qt.callLater(function() {
      keyCatcher.forceActiveFocus()
      root.focusWasAcquired = keyCatcher.activeFocus
    })
  }

  function close() {
    root.opened = false
    if (root.panelVisible && !root.closing) root.beginClose(false)
  }

  function dismiss() {
    if (!root.panelVisible || root.closing) return
    root.opened = false
    root.beginClose(true)
  }

  function beginClose(notifyHost) {
    root.cancelLaunch()
    trailFade.stop()
    root.trailStrength = 0
    root.appearanceDraft = null
    root.settingsPage = ""
    openAnimation.stop()
    root.closing = true
    root.notifyHostAfterClose = notifyHost
    closeAnimation.from = root.visualProgress
    closeAnimation.to = 0
    closeAnimation.duration = root.motion.closeMs
    closeAnimation.start()
  }

  function finishClose() {
    var notifyHost = root.notifyHostAfterClose
    root.panelVisible = false
    root.closing = false
    root.notifyHostAfterClose = false
    if (notifyHost) root.hideFromHost()
  }

  function toggle() {
    if (root.opened) root.dismiss(); else root.open("{}")
  }

  function launchSelected() {
    if (root.rows.length === 0) {
      // Inside an unwound section a no-match Enter does nothing (Esc clears).
      if (root.coreSection) return
      // No app matches: Enter opens the first core gate the query lights up.
      var hot = SpiralModel.coreHotGates(root.filterText, root.gateLabels)
      if (hot.length > 0) root.openCoreGate(hot[0])
      return
    }
    if (root.selectedIndex < 0 || root.selectedIndex >= root.rows.length) return
    root.queueLaunch(root.rows[root.selectedIndex])
  }

  function openCoreGate(id) {
    var gate = SpiralModel.coreGateById(id)
    if (!gate) return
    // First press unwinds a section onto the spiral; pressing the active
    // section again (or a gate without a section) opens it in Omarchy.
    if (SpiralModel.coreSectionUnwinds(gate.id) && root.coreSection !== gate.id) {
      root.enterCoreSection(gate.id)
      return
    }
    root.queueLaunch({ id: gate.id, name: (root.gateLabels && root.gateLabels[gate.id]) || gate.label,
      recordType: "core", coreKind: "section", route: gate.id })
  }

  function enterCoreSection(id) {
    if (!SpiralModel.coreSectionUnwinds(id)) return
    if (!root.opened || root.closing || root.launching || root.settingsPage || root.appearanceSaving) return
    root.altHeld = false
    root.pointerArmed = false
    root.releasePointer()
    root.coreSection = id
    root.filterText = ""
    root.selectedIndex = 0
    root.rebuild()
    root.unwindSpiral()
  }

  function exitCoreSection() {
    if (!root.coreSection || root.launching) return
    root.pointerArmed = false
    root.releasePointer()
    root.coreSection = ""
    root.filterText = ""
    root.selectedIndex = 0
    root.rebuild()
    root.unwindSpiral()
  }

  // Rows flow in from beyond the end of the arm along the same spiral.
  function unwindSpiral() {
    if (root.motion.mode === "off" || root.rows.length < 2) {
      root.snapShift(0)
      return
    }
    root.snapShift(-Math.max(3, root.rows.length * 0.6))
    root.settling = false
    root.unwinding = true
    Qt.callLater(function() { root.animatedShift = 0 })
  }

  function launchFavorite(slot) {
    if (!root.catalogSourceReady || root.catalogProviderFailed) return
    var entries = root.catalog.concat(SpiralModel.actionCatalogRows(root.config.actions, root.actionText()))
    var entry = SpiralModel.favoriteSlot(entries, root.config.pinned, root.config.hidden, slot)
    if (entry) root.queueLaunch(entry)
  }

  function cancelLaunch() {
    launchPulseAnimation.stop()
    root.launching = false
    root.queuedLaunch = null
    root.launchPulse = 0
    root.altHeld = false
  }

  function queueLaunch(entry) {
    if (!entry || !root.opened || root.closing || root.launching || root.settingsPage || root.appearanceSaving) return
    // Core gates hand off to the Omarchy menu and do not depend on the app catalog.
    var core = entry.recordType === "core"
    if (!core && (!root.catalogSourceReady || root.catalogProviderFailed)) return
    root.queuedLaunch = entry
    root.launching = true
    root.altHeld = false
    root.launchPulse = 0
    if (root.motion.pulseMs === 0) root.finishLaunch()
    else launchPulseAnimation.restart()
  }

  function finishLaunch() {
    if (!root.launching || !root.queuedLaunch) return
    var core = root.queuedLaunch.recordType === "core"
    if (!root.opened || root.closing || (!core && (!root.catalogSourceReady || root.catalogProviderFailed))) {
      root.cancelLaunch()
      return
    }
    var entry = root.queuedLaunch
    root.cancelLaunch()
    trailFade.stop()
    root.trailStrength = 0
    openAnimation.stop()
    closeAnimation.stop()
    root.opened = false
    root.panelVisible = false
    root.visualProgress = 0
    root.hideFromHost()
    Qt.callLater(function() {
      if (entry.recordType === "core") {
        var handoff = SpiralModel.coreRouteDecision(entry)
        if (!handoff || handoff.type !== "process") return
        if (menuProcess.running) {
          console.warn("WHORL: core menu handoff skipped; previous handoff still running")
          return
        }
        try {
          menuProcess.command = [handoff.program].concat(handoff.arguments)
          menuProcess.running = true
        } catch (error) {
          console.warn("WHORL: core menu handoff could not start")
        }
        return
      }
      if (entry.recordType === "action") {
        var decision = SpiralModel.actionDispatchDecision(entry)
        if (!decision || decision.type !== "process" || root.pendingActionId || actionProcess.running) return
        root.pendingActionId = entry.id
        actionStartTimeout.restart()
        try {
          actionProcess.command = [decision.program].concat(decision.arguments)
          actionProcess.running = true
        } catch (error) {
          root.pendingActionId = ""
          actionStartTimeout.stop()
          console.warn("WHORL: action process could not start")
        }
        return
      }
      var launchEntry = entry
      if (!root.appLibrary && !entry.launchTarget) {
        var values = DesktopEntries.applications.values || []
        for (var i = 0; i < values.length; i++) {
          if (String(root.entryValue(values[i], "id") || "") === String(entry.id || "")) {
            launchEntry = Object.assign({}, entry, { launchTarget: values[i] })
            break
          }
        }
      }
      try {
        var dispatched = SpiralModel.dispatchLaunch(launchEntry, root.appLibrary)
        var selector = dispatched === "host" || dispatched === "fallback" ? dispatched : "none"
        console.info("WHORL: app dispatch selector attempt " + selector)
        if (dispatched === "host" || dispatched === "fallback") usageStore.record(entry.id)
      } catch (error) {
        console.warn("WHORL: app dispatch failed")
      }
    })
  }

  function trailFor(from, to, count, shift, w, h, visual, size, mode) {
    return SpiralModel.trailIndices(from, to, count, mode, visual.spiral.turns).map(function(index) {
      return root.pointFor(index, count, shift, w, h, visual, size)
    })
  }

  function pointFor(index, count, shift, w, h, visual, size) {
    return SpiralModel.spiralPoint(index, count, shift, {
      centerX: w * (w / h > 2 ? 0.28 : 0.34),
      centerY: h * 0.53,
      turns: visual.spiral.turns,
      startRadius: SpiralModel.coreStartRadius(Math.min(visual.spiral.startRadius, h * 0.11),
        SpiralModel.coreCellRadius(h), size),
      endRadius: Math.min(w * visual.spiral.endRadiusRatio, h * 0.46),
      startAngleDeg: visual.spiral.startAngleDeg,
      direction: visual.spiral.direction
    }, { x: 0, y: 0, width: w, height: h }, size * 0.65)
  }

  // Arms hover selection only when the pointer's scene position changes.
  // A node animating under a still cursor reports a move at the same scene
  // point, which must not steal the keyboard selection.
  function notePointer(sceneX, sceneY) {
    var last = root.lastPointer
    var moved = last !== null && (Math.abs(sceneX - last.x) > 0.5 || Math.abs(sceneY - last.y) > 0.5)
    if (moved) root.pointerArmed = true
    root.lastPointer = { x: sceneX, y: sceneY }
    return moved
  }

  function releasePointer() {
    dwellTimer.stop()
    root.dwellTarget = -1
    root.pointerDriving = false
    root.magnetPullX = 0
    root.magnetPullY = 0
  }

  function clampPointerShift() {
    root.pointerShift = Math.max(0, Math.min(root.pointerShift, root.rows.length - 1))
    return root.pointerShift
  }

  // Dwell: resting on a node turns the spiral so it comes to the front;
  // resting on empty space turns the spiral home so every row is reachable.
  function settlePointer() {
    if (!root.pointerDriving || !root.opened || root.closing || root.launching || root.settingsPage) return
    var target = root.dwellTarget >= 0 ? root.dwellTarget : 0
    if (root.dwellTarget >= 0 && root.dwellTarget !== root.selectedIndex) return
    if (target === root.pointerShift) return
    root.magnetPullX = 0
    root.magnetPullY = 0
    root.pointerShift = target
    if (root.motion.mode === "off") {
      root.snapShift(target)
      return
    }
    root.unwinding = false
    root.settling = true
    root.animatedShift = target
  }

  function magnetPoints() {
    var points = []
    for (var i = 0; i < root.rows.length; i++) {
      var point = root.pointFor(i, root.rows.length, root.animatedShift, panel.width, panel.height,
        root.visualConfig, root.nodeSize)
      points.push({ index: i, x: point.x, y: point.y,
        opacity: SpiralModel.nodeOpacity(i, root.animatedShift, point.progress, i === root.selectedIndex) })
    }
    return points
  }

  function updateMagnetPull(x, y) {
    var center = root.pointFor(root.selectedIndex, root.rows.length, root.animatedShift, panel.width, panel.height,
      root.visualConfig, root.nodeSize)
    var pull = SpiralModel.magnetPull(center, { x: x, y: y }, root.magnetRadius, root.nodeSize * 0.12)
    root.magnetPullX = pull.x
    root.magnetPullY = pull.y
  }

  // Real pointer motion takes over: the spiral holds still while the
  // nearest node inside the magnet radius is selected, and turns only once
  // the pointer pauses (settlePointer).
  function pointerAt(x, y) {
    if (!root.notePointer(x, y)) return
    if (!root.opened || root.closing || root.launching || root.settingsPage || root.rows.length === 0) return
    if (!root.pointerDriving) {
      root.pointerDriving = true
      // Keyboard-driven layouts rest with the selection at the front.
      root.pointerShift = root.selectedIndex
    }
    var pick = SpiralModel.magnetPick(root.magnetPoints(), { x: x, y: y }, root.selectedIndex, root.magnetRadius, 0.82)
    if (pick >= 0 && pick !== root.selectedIndex) root.selectedIndex = pick
    if (pick >= 0) root.updateMagnetPull(x, y)
    else {
      root.magnetPullX = 0
      root.magnetPullY = 0
    }
    root.dwellTarget = pick
    dwellTimer.interval = pick >= 0 ? root.dwellPickMs : root.dwellHomeMs
    dwellTimer.restart()
  }

  // Background click: launch the selected node if the pointer is on it,
  // select another node the magnet points at, otherwise dismiss.
  function pointerClick(x, y) {
    if (root.rows.length === 0 || root.catalogStatus !== "ready") {
      root.dismiss()
      return
    }
    var pick = SpiralModel.magnetPick(root.magnetPoints(), { x: x, y: y }, root.selectedIndex, root.magnetRadius, 0.82)
    if (pick < 0) root.dismiss()
    else if (pick === root.selectedIndex) root.launchSelected()
    else if (!root.launching && !root.settingsPage) root.selectedIndex = pick
  }

  function handleWheel(delta) {
    root.wheelRemainder += delta
    if (Math.abs(root.wheelRemainder) < 80) return
    root.select(root.wheelRemainder < 0 ? 1 : -1)
    root.wheelRemainder = 0
  }

  ConfigStore {
    id: configStore
    onConfigChanged: root.syncConfig(configStore.config)
    onSaveErrorChanged: if (saveError && pendingConfig === null) root.appearanceSaving = false
  }
  CatalogCache { id: catalogCache }
  LanguageSource { id: languageSource }
  CoreMenuSource {
    id: coreMenu
    menuCatalog: languageSource.menuCatalog
    onItemsChanged: if (root.coreSection) root.rebuild()
  }
  UsageStore { id: usageStore; onUsageChanged: if (root.opened && !root.filterText) root.rebuild() }
  Process {
    id: actionProcess
    running: false
    command: []
    onStarted: {
      var confirmed = SpiralModel.confirmActionStart(root.pendingActionId)
      root.pendingActionId = confirmed.pending
      actionStartTimeout.stop()
      if (confirmed.recordId) usageStore.record(confirmed.recordId)
    }
    onRunningChanged: if (!running && root.pendingActionId) {
      root.pendingActionId = ""
      actionStartTimeout.stop()
      console.warn("WHORL: action process did not start")
    }
  }
  Timer {
    id: dwellTimer
    interval: 350
    repeat: false
    onTriggered: root.settlePointer()
  }
  Timer {
    id: actionStartTimeout
    interval: 2000
    onTriggered: if (root.pendingActionId) {
      root.pendingActionId = ""
      console.warn("WHORL: action process start was not confirmed")
    }
  }
  // Core gates only: fixed `omarchy menu summon <section>` argv, no usage record.
  Process {
    id: menuProcess
    running: false
    command: []
  }

  Connections {
    target: root.appLibrary
    function onAppsChanged() { if (root.opened) appChangeDebounce.restart() }
  }

  Connections {
    target: DesktopEntries.applications
    function onValuesChanged() {
      if (root.opened && !root.appLibrary) appChangeDebounce.restart()
    }
  }

  onAppLibraryChanged: if (root.opened) root.warmCatalog()

  Timer {
    id: catalogWarmup
    interval: 100
    repeat: true
    property int attempts: 0
    onTriggered: {
      attempts += 1
      root.warmCatalog()
      if (attempts >= 10) {
        root.catalogTimedOut = !root.catalogSourceReady
        stop()
      }
    }
    onRunningChanged: if (running) attempts = 0
  }

  Timer {
    id: appChangeDebounce
    interval: 180
    onTriggered: root.warmCatalog(true)
  }

  Timer {
    id: copiedTimer
    interval: 1200
    onTriggered: root.idCopied = false
  }

  Behavior on animatedShift {
    id: shiftAnimation
    NumberAnimation {
      // Unwinds and pointer dwell turns are the slow, soft turns.
      duration: root.unwinding || root.settling ? root.motion.unwindMs : root.motion.orbitMs
      easing.type: root.unwinding || root.settling ? Easing.OutQuint : Easing.OutCubic
    }
  }

  NumberAnimation {
    id: trailFade
    target: root
    property: "trailStrength"
    from: 1
    to: 0
    duration: root.motion.trailMs
    easing.type: Easing.OutQuad
  }
  NumberAnimation {
    id: launchPulseAnimation
    target: root
    property: "launchPulse"
    from: 0
    to: 1
    duration: root.motion.pulseMs
    easing.type: Easing.OutCubic
    onFinished: root.finishLaunch()
  }

  NumberAnimation { id: openAnimation; target: root; property: "visualProgress"; easing.type: Easing.OutCubic }
  NumberAnimation {
    id: closeAnimation
    target: root
    property: "visualProgress"
    easing.type: Easing.InCubic
    onStopped: if (root.closing && root.visualProgress <= 0.001) root.finishClose()
  }

  PanelWindow {
    id: panel
    screen: root.targetScreen
    visible: root.panelVisible
    anchors { top: true; bottom: true; left: true; right: true }
    color: "transparent"
    WlrLayershell.namespace: "spaghetticodez-spiral-launcher"
    WlrLayershell.layer: WlrLayer.Overlay
    WlrLayershell.keyboardFocus: WlrKeyboardFocus.Exclusive
    exclusionMode: ExclusionMode.Ignore

    FocusScope {
      id: visualLayer
      anchors.fill: parent
      focus: true
      enabled: root.panelVisible
      onActiveFocusChanged: {
        if (!activeFocus) {
          root.altHeld = false
          if (root.launching) root.cancelLaunch()
          if (root.focusWasAcquired && root.opened && root.config.behaviour.closeOnFocusLoss) root.dismiss()
        }
      }
      opacity: root.visualProgress
      scale: 0.985 + root.visualProgress * 0.015
      transformOrigin: Item.Center

    Rectangle {
      anchors.fill: parent
      color: root.scrim
      opacity: root.visualConfig.appearance.dimOpacity
    }

    MouseArea {
      anchors.fill: parent
      acceptedButtons: Qt.LeftButton
      hoverEnabled: true
      onPositionChanged: function(mouse) { root.pointerAt(mouse.x, mouse.y) }
      onExited: { root.magnetPullX = 0; root.magnetPullY = 0 }
      onClicked: function(mouse) { root.pointerClick(mouse.x, mouse.y) }
      onWheel: function(wheel) {
        root.handleWheel(wheel.angleDelta.y)
        wheel.accepted = true
      }
    }

    SpiralCanvas {
      id: spiralCanvas
      anchors.fill: parent
      centerX: panel.width * (panel.width / panel.height > 2 ? 0.28 : 0.34)
      centerY: panel.height * 0.53
      startRadius: SpiralModel.coreStartRadius(Math.min(root.visualConfig.spiral.startRadius, panel.height * 0.11),
        root.coreCell, root.nodeSize)
      endRadius: Math.min(panel.width * root.visualConfig.spiral.endRadiusRatio, panel.height * 0.46)
      turns: root.visualConfig.spiral.turns
      startAngleDeg: root.visualConfig.spiral.startAngleDeg
      clockwise: root.visualConfig.spiral.direction === "cw"
      showArm: root.visualConfig.appearance.showArm
      scanlines: root.visualConfig.appearance.scanlines
      armColor: root.foreground
      accentColor: root.accent
      trailPoints: root.trailPoints
      trailOpacity: root.trailStrength
      hasSelection: root.catalogStatus === "ready" && root.rows.length > 0
      selectedX: root.rows.length > 0 ? root.selectedPoint.x : centerX
      selectedY: root.rows.length > 0 ? root.selectedPoint.y : centerY
    }

    Rectangle {
      width: 2
      height: 24
      color: root.accent
      opacity: 0.65
      visible: !root.favoritesOnly && !root.filterText && !root.coreSection && root.visibleFavoriteCount > 0
        && root.visibleFavoriteCount < root.rows.length && root.catalogStatus === "ready"
      x: root.dividerPoint.x - width / 2
      y: root.dividerPoint.y - height / 2
      rotation: root.dividerPoint.angle * 180 / Math.PI
    }

    Item {
      id: keyCatcher
      anchors.fill: parent
      focus: true
      Keys.priority: Keys.BeforeItem
      Keys.onPressed: function(event) {
        if (!root.opened || root.launching) {
          if (root.opened && event.key === Qt.Key_Escape) root.dismiss()
          event.accepted = true
          return
        }
        if (root.settingsPage) {
          if (event.key === Qt.Key_Escape) root.cancelSettings()
          event.accepted = true
          return
        }
        if (event.key === Qt.Key_Alt) {
          root.altHeld = true
          event.accepted = true
          return
        }
        if (event.modifiers === Qt.AltModifier && event.key >= Qt.Key_1 && event.key <= Qt.Key_9) {
          if (!event.isAutoRepeat) root.launchFavorite(event.key - Qt.Key_0)
          event.accepted = true
          return
        }
        if (event.modifiers === Qt.AltModifier && event.key >= Qt.Key_A && event.key <= Qt.Key_Z) {
          var gate = SpiralModel.coreGateForKey(String.fromCharCode(event.key))
          if (gate) {
            if (!event.isAutoRepeat) root.openCoreGate(gate.id)
            event.accepted = true
            return
          }
        }
        var backwards = event.key === Qt.Key_Tab && (event.modifiers & Qt.ShiftModifier)
        if (event.key === Qt.Key_Escape) {
          if (root.filterText) root.setFilter("")
          else if (root.coreSection) root.exitCoreSection()
          else root.dismiss()
          event.accepted = true
        } else if (event.key === Qt.Key_F && (event.modifiers & Qt.ControlModifier)) {
          root.setView(!root.favoritesOnly)
          event.accepted = true
        } else if (event.key === Qt.Key_F1) {
          root.openSettings("appearance")
          event.accepted = true
        } else if (event.key === Qt.Key_F2) {
          root.openSettings("favorites")
          event.accepted = true
        } else if (event.key === Qt.Key_R && (event.modifiers & Qt.ControlModifier)
                   && root.catalogStatus === "error") {
          root.retryCatalog()
          event.accepted = true
        } else if (event.key === Qt.Key_Backspace && (event.modifiers & Qt.ControlModifier)) {
          root.setFilter("")
          event.accepted = true
        } else if (event.key === Qt.Key_P && (event.modifiers & Qt.ControlModifier)) {
          root.toggleInSelectedList("pinned")
          event.accepted = true
        } else if (event.key === Qt.Key_H && (event.modifiers & Qt.ControlModifier)) {
          root.toggleInSelectedList("hidden")
          event.accepted = true
        } else if (event.key === Qt.Key_C && (event.modifiers & Qt.ControlModifier)) {
          root.copySelectedId()
          event.accepted = true
        } else if (event.key === Qt.Key_Backspace) {
          root.setFilter(SpiralModel.removeLastCodePoint(root.filterText))
          event.accepted = true
        } else if (event.key === Qt.Key_Left || event.key === Qt.Key_Up || backwards) {
          root.select(-1)
          event.accepted = true
        } else if (event.key === Qt.Key_Right || event.key === Qt.Key_Down || event.key === Qt.Key_Tab) {
          root.select(1)
          event.accepted = true
        } else if (event.key === Qt.Key_Return || event.key === Qt.Key_Enter) {
          root.launchSelected()
          event.accepted = true
        } else if (event.text && event.text.length > 0
                   && (event.modifiers === Qt.NoModifier || event.modifiers === Qt.ShiftModifier)) {
          root.setFilter(root.filterText + event.text)
          event.accepted = true
        }
      }
      Keys.onReleased: function(event) {
        if (event.key === Qt.Key_Alt || !(event.modifiers & Qt.AltModifier)) root.altHeld = false
      }
    }

    Repeater {
      model: root.catalogStatus === "ready" ? root.rows.length : 0
      delegate: AppNode {
        required property int index
        readonly property var point: root.pointFor(index, root.rows.length, root.animatedShift,
          panel.width, panel.height, root.visualConfig, root.nodeSize)
        entry: root.rows[index]
        appLibrary: root.appLibrary
        selected: index === root.selectedIndex
        favorite: root.config.pinned.indexOf(String((entry && entry.id) || "")) >= 0
        quickNumber: root.altHeld && !root.settingsPage && entry && root.config.hidden.indexOf(entry.id) < 0
          ? SpiralModel.favoriteNumber(entry.id, root.config.pinned) : 0
        motionMode: root.motion.mode
        animationActive: root.opened && root.panelVisible && !root.closing
        launchPulse: root.queuedLaunch && entry && root.queuedLaunch.id === entry.id ? root.launchPulse : 0
        enabled: !root.settingsPage && !root.appearanceSaving && !root.launching
        showLabel: selected || Math.abs(index - root.selectedIndex) === 1
        nodeSize: root.nodeSize * (selected ? 1 : root.visualConfig.appearance.outerIconScale + 0.22)
        surfaceColor: root.surface
        accentColor: root.accent
        textColor: root.foreground
        orbitMs: root.motion.orbitMs
        opacity: SpiralModel.nodeOpacity(index, root.animatedShift, point.progress, selected)
        x: point.x - width / 2
        y: point.y - height / 2
        pullX: selected && root.pointerDriving ? root.magnetPullX : 0
        pullY: selected && root.pointerDriving ? root.magnetPullY : 0
        onPicked: {
          if (root.selectedIndex === index) root.launchSelected()
          else if (root.pointerDriving) root.selectedIndex = index
          else root.selectIndex(index)
        }
      }
    }

    CoreHub {
      id: coreHub
      objectName: "coreHub"
      anchors.fill: parent
      z: 10
      centerX: spiralCanvas.centerX
      centerY: spiralCanvas.centerY
      cellRadius: root.coreCell
      hotIds: root.coreHot
      activeId: root.coreSection
      labels: root.gateLabels
      showKeys: root.altHeld && !root.settingsPage
      pulseId: root.queuedLaunch && root.queuedLaunch.recordType === "core" ? String(root.queuedLaunch.route) : ""
      launchPulse: root.launchPulse
      motionMode: root.motion.mode
      surfaceColor: root.surface
      accentColor: root.accent
      textColor: root.foreground
      enabled: !root.settingsPage && !root.appearanceSaving && !root.launching
      onPicked: function(id) { root.openCoreGate(id) }
    }

    Row {
      anchors.left: parent.left
      anchors.top: parent.top
      anchors.leftMargin: Math.max(Style.space(30), parent.width * 0.035)
      anchors.topMargin: Math.max(Style.space(24), parent.height * 0.04)
      spacing: Style.space(10)

      Text {
        text: "WHORL"
        color: root.accent
        font.family: Style.font.menuFamily
        font.pixelSize: Style.font.display
        font.bold: true
        font.letterSpacing: 3
      }
      Text {
        anchors.baseline: parent.children[0].baseline
        text: WhorlStrings.tr(root.strings, "header.tagline")
        visible: panel.width >= 1500
        color: root.muted
        font.family: Style.font.menuFamily
        font.pixelSize: Style.font.caption
        font.letterSpacing: 1
      }
    }

    Rectangle {
      id: searchPill
      anchors.horizontalCenter: parent.horizontalCenter
      anchors.top: parent.top
      anchors.topMargin: Math.max(Style.space(26), parent.height * 0.045)
      width: Math.min(parent.width * 0.3, Style.space(430))
      height: Math.max(Style.space(42), Style.font.heading + Style.space(20))
      radius: height / 2
      color: root.surface
      border.width: 1
      border.color: root.filterText ? root.accent : root.muted

      Text {
        anchors.fill: parent
        anchors.leftMargin: Style.space(20)
        anchors.rightMargin: Style.space(20)
        verticalAlignment: Text.AlignVCenter
        textFormat: Text.PlainText
        text: root.filterText || (root.coreSection
          ? WhorlStrings.tr(root.strings, "search.section", [String(root.gateLabels[root.coreSection] || "").toUpperCase()])
          : WhorlStrings.tr(root.strings, "search.placeholder"))
        color: root.filterText ? root.foreground : root.muted
        font.family: Style.font.menuFamily
        font.pixelSize: Style.font.body
        font.letterSpacing: root.filterText ? 0 : 1.5
        elide: Text.ElideRight
      }
    }

    Column {
      id: detail
      width: panel.width / panel.height > 2 ? panel.width * 0.3 : panel.width * 0.32
      anchors.right: parent.right
      anchors.rightMargin: Math.max(Style.space(42), parent.width * 0.07)
      anchors.verticalCenter: parent.verticalCenter
      spacing: Style.space(12)
      visible: root.rows.length > 0 && root.catalogStatus === "ready" && !root.settingsPage

      Text {
        width: parent.width
        textFormat: Text.PlainText
        text: root.rows.length ? root.rows[root.selectedIndex].name : ""
        color: root.foreground
        font.family: Style.font.menuFamily
        font.pixelSize: Math.min(Style.font.displayLarge, panel.height * 0.065)
        font.bold: true
        wrapMode: Text.Wrap
      }
      Text {
        width: parent.width
        textFormat: Text.PlainText
        text: root.rows.length ? (root.rows[root.selectedIndex].genericName || root.rows[root.selectedIndex].id) : ""
        color: root.muted
        font.family: Style.font.menuFamily
        font.pixelSize: Style.font.heading
        elide: Text.ElideRight
      }
      Text {
        width: parent.width
        textFormat: Text.PlainText
        text: root.rows.length ? root.rows[root.selectedIndex].id : ""
        color: root.muted
        font.family: Style.font.menuFamily
        font.pixelSize: Style.font.caption
        elide: Text.ElideRight
      }
      Text {
        width: parent.width
        textFormat: Text.PlainText
        text: WhorlStrings.tr(root.strings, "detail.copied")
        color: root.accent
        font.family: Style.font.menuFamily
        font.pixelSize: Style.font.caption
        visible: root.idCopied
      }
      WhorlButton {
        objectName: "selectedFavorite"
        visible: !root.coreSection
        text: root.rows.length && root.config.pinned.indexOf(root.rows[root.selectedIndex].id) >= 0
          ? WhorlStrings.tr(root.strings, "detail.favorite") : WhorlStrings.tr(root.strings, "detail.addFavorite")
        focusPolicy: Qt.NoFocus
        enabled: configStore.pendingConfig === null && !root.launching
        onClicked: root.toggleInSelectedList("pinned")
      }
      Rectangle { width: Math.min(parent.width, Style.space(260)); height: 1; color: root.accent; opacity: 0.6 }
      Text {
        textFormat: Text.PlainText
        text: {
          var shown = String(root.selectedIndex + 1).padStart(2, "0") + "  /  " + String(root.rows.length).padStart(2, "0")
          if (root.matchedCount > root.rows.length)
            return shown + "  ·  " + WhorlStrings.tr(root.strings, "detail.matched", [root.matchedCount])
          return shown
        }
        color: root.accent
        font.family: Style.font.menuFamily
        font.pixelSize: Style.font.body
        font.letterSpacing: 2
      }
    }

    Column {
      anchors.centerIn: parent
      spacing: Style.space(8)
      visible: root.catalogStatus !== "ready"
      Text {
        width: Style.space(440)
        horizontalAlignment: Text.AlignHCenter
        textFormat: Text.PlainText
        text: root.catalogStatus === "loading" ? WhorlStrings.tr(root.strings, "state.loading")
              : root.catalogStatus === "error" ? WhorlStrings.tr(root.strings, "state.unavailable")
              : root.catalogStatus === "empty"
                ? WhorlStrings.tr(root.strings, root.favoritesOnly ? "state.noFavorites" : "state.noApps")
              : WhorlStrings.tr(root.strings, "state.noMatches")
        color: root.accent
        font.family: Style.font.menuFamily
        font.pixelSize: Style.font.display
        font.bold: true
      }
      Text {
        width: Style.space(440)
        horizontalAlignment: Text.AlignHCenter
        textFormat: Text.PlainText
        text: root.catalogStatus === "loading" ? WhorlStrings.tr(root.strings, "state.loadingHint")
              : root.catalogStatus === "error" ? WhorlStrings.tr(root.strings, "state.unavailableHint")
              : root.catalogStatus === "empty"
                ? WhorlStrings.tr(root.strings, root.favoritesOnly ? "state.noFavoritesHint" : "state.noAppsHint")
              : root.coreSection
                ? WhorlStrings.tr(root.strings, "state.noMatchesInSection", [root.gateLabels[root.coreSection], root.filterText])
              : root.coreHot.length > 0
                ? WhorlStrings.tr(root.strings, "state.noMatchesOpens", [root.filterText, root.gateLabels[root.coreHot[0]]])
              : WhorlStrings.tr(root.strings, "state.noMatchesFor", [root.filterText])
        color: root.muted
        font.family: Style.font.menuFamily
        font.pixelSize: Style.font.body
        elide: Text.ElideRight
      }
    }

    readonly property bool settingsBusy: root.launching || root.appearanceSaving || configStore.pendingConfig !== null

    Row {
      anchors.horizontalCenter: searchPill.horizontalCenter
      anchors.top: searchPill.bottom
      anchors.topMargin: 12
      spacing: 6
      WhorlButton {
        objectName: "viewAll"
        text: WhorlStrings.tr(root.strings, "view.all")
        checked: !root.favoritesOnly
        focusPolicy: Qt.NoFocus
        enabled: !root.appearanceSaving && !root.launching
        onClicked: root.setView(false)
      }
      WhorlButton {
        objectName: "viewFavorites"
        text: WhorlStrings.tr(root.strings, "view.favorites")
        checked: root.favoritesOnly
        focusPolicy: Qt.NoFocus
        enabled: !root.appearanceSaving && !root.launching
        onClicked: root.setView(true)
      }
    }

    Row {
      anchors.right: parent.right
      anchors.rightMargin: Math.max(Style.space(30), parent.width * 0.035)
      anchors.top: searchPill.top
      spacing: 8
      WhorlButton {
        objectName: "manageFavorites"
        text: WhorlStrings.tr(root.strings, "view.manageFavorites")
        focusPolicy: Qt.NoFocus
        enabled: !visualLayer.settingsBusy
        onClicked: root.openSettings("favorites")
      }
      WhorlButton {
        objectName: "openAppearance"
        text: WhorlStrings.tr(root.strings, "view.appearance")
        focusPolicy: Qt.NoFocus
        enabled: !visualLayer.settingsBusy
        onClicked: root.openSettings("appearance")
      }
    }

    LauncherSettings {
      id: settingsPanel
      objectName: "settingsPanel"
      z: 40
      anchors.right: parent.right
      anchors.rightMargin: Math.max(Style.space(30), parent.width * 0.035)
      anchors.top: searchPill.bottom
      anchors.topMargin: 70
      width: Math.min(440, panel.width * 0.4)
      height: Math.min(620, panel.height - y - 110)
      visible: root.settingsPage !== ""
      page: root.settingsPage
      visual: root.visualConfig
      favorites: SpiralModel.favoriteRows(root.catalog.concat(SpiralModel.actionCatalogRows(root.config.actions)), root.config.pinned)
      busy: visualLayer.settingsBusy
      saveError: WhorlStrings.translateKnown(root.strings, configStore.saveError)
      strings: root.strings
      onMotionRequested: function(mode) { root.previewMotion(mode) }
      onPresetRequested: function(name) { root.previewPreset(name) }
      onAdjustmentRequested: function(key, value) { root.previewAppearance(key, value) }
      onApplyRequested: root.applyAppearance()
      onCancelled: root.cancelSettings()
      onFavoriteMoved: function(id, delta) { configStore.save(SpiralModel.moveFavorite(root.config, id, delta)) }
      onFavoriteRemoved: function(id) {
        if (root.config.pinned.indexOf(id) < 0) return
        var decision = SpiralModel.toggleConfigList(root.config, "pinned", id)
        if (decision.ok) configStore.save(decision.config)
      }
    }

    Column {
      id: conflictBanner
      anchors.horizontalCenter: parent.horizontalCenter
      anchors.bottom: parent.bottom
      anchors.bottomMargin: Math.max(Style.space(64), parent.height * 0.09)
      visible: root.actionConflictMessage.length > 0 || root.configFeedback.length > 0
               || configStore.saveError.length > 0
      spacing: Style.space(4)
      Text {
        width: Math.min(panel.width * 0.6, Style.space(620))
        horizontalAlignment: Text.AlignHCenter
        wrapMode: Text.Wrap
        textFormat: Text.PlainText
        text: root.actionConflictMessage
        visible: root.actionConflictMessage.length > 0
        color: root.accent
        font.family: Style.font.menuFamily
        font.pixelSize: Style.font.caption
        font.letterSpacing: 1
      }
      Text {
        width: Math.min(panel.width * 0.6, Style.space(620))
        horizontalAlignment: Text.AlignHCenter
        wrapMode: Text.Wrap
        textFormat: Text.PlainText
        text: WhorlStrings.translateKnown(root.strings, configStore.saveError) || root.configFeedback
        visible: text.length > 0
        color: root.accent
        font.family: Style.font.menuFamily
        font.pixelSize: Style.font.caption
        font.letterSpacing: 1
      }
    }

    Column {
      anchors.horizontalCenter: parent.horizontalCenter
      anchors.bottom: parent.bottom
      anchors.bottomMargin: Math.max(Style.space(22), parent.height * 0.04)
      spacing: Style.space(6)
      Text {
        horizontalAlignment: Text.AlignHCenter
        text: root.launching ? WhorlStrings.tr(root.strings, "footer.launching")
          : root.coreSection ? WhorlStrings.tr(root.strings, "footer.navSection")
          : WhorlStrings.tr(root.strings, "footer.nav")
        color: root.muted
        font.family: Style.font.menuFamily
        font.pixelSize: Style.font.caption
        font.letterSpacing: 1
      }
      Text {
        horizontalAlignment: Text.AlignHCenter
        text: WhorlStrings.tr(root.strings, root.altHeld ? "footer.keysAlt" : "footer.keys")
        color: root.muted
        font.family: Style.font.menuFamily
        font.pixelSize: Style.font.caption
        font.letterSpacing: 1
      }
    }
    }
  }
}
