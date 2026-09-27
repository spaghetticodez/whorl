pragma ComponentBehavior: Bound

import Quickshell
import Quickshell.Hyprland
import Quickshell.Io
import Quickshell.Wayland
import QtQuick
import qs.Commons
import "SpiralModel.js" as SpiralModel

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
  property int selectedIndex: 0
  property real animatedShift: 0
  property var rows: []
  property int matchedCount: 0
  property var catalog: []
  property bool pointerArmed: false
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
  readonly property string catalogStatus: SpiralModel.catalogState(
    root.rows.length, root.catalogSourceReady && !root.catalogProviderFailed,
    root.catalogTimedOut, root.filterText.length > 0, root.catalog.length > 0)

  // Keep a complete config on the root from the first binding evaluation.
  // Loader creates this item before ConfigStore's child initializer is
  // guaranteed to have run, so binding through configStore.config directly
  // produces a transient undefined value during shell startup.
  property var config: SpiralModel.normalizeConfig({})
  readonly property color surface: Color.menu.background
  readonly property color foreground: Color.foreground
  readonly property color muted: Color.muted
  readonly property color accent: Color.accent
  readonly property color scrim: Color.menu.scrim
  readonly property int nodeSize: Math.round(config.appearance.iconSize + Style.space(18))
  readonly property real effectiveStartRadius: Math.min(config.spiral.startRadius, panel.height * 0.11)
  readonly property var targetScreen: root.resolveTargetScreen()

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
    if (!root.appLibrary) {
      var fallback = DesktopEntries.applications.values
      if (!fallback) throw new Error("DesktopEntries unavailable")
      return SpiralModel.normalizeFallbackCatalog(fallback)
    }
    if (typeof root.appLibrary.sortedEntries !== "function"
        || typeof root.appLibrary.entryName !== "function"
        || typeof root.appLibrary.entrySubtext !== "function")
      throw new Error("appLibrary unavailable")
    // Fetch the complete plain-text catalog so config aliases can match apps
    // that the host library's built-in name/keyword filter would omit.
    var hostRows = root.appLibrary.sortedEntries("")
    if (!hostRows || typeof hostRows.length !== "number") throw new Error("appLibrary unavailable")
    var entries = []
    for (var i = 0; i < hostRows.length; i++) {
      var item = hostRows[i].entry
      var id = String(root.entryValue(item, "id") || "")
      var name = root.appLibrary.entryName(item)
      if (!id || !name) continue
      entries.push({
        id: id,
        name: name,
        genericName: root.appLibrary.entrySubtext(item),
        keywords: root.entryValue(item, "keywords") || [],
        icon: String(root.entryValue(item, "icon") || "")
      })
    }
    return entries
  }

  function sourceFingerprint() {
    return SpiralModel.catalogFingerprint(DesktopEntries.applications.values || [])
  }

  function loadCatalog(forceRebuild) {
    try {
      if (root.appLibrary && (typeof root.appLibrary.sortedEntries !== "function"
          || typeof root.appLibrary.entryName !== "function"
          || typeof root.appLibrary.entrySubtext !== "function"))
        throw new Error("appLibrary unavailable")
      if (!root.appLibrary && !DesktopEntries.applications.values)
        throw new Error("DesktopEntries unavailable")
      var fingerprint = root.sourceFingerprint()
      var cached = forceRebuild ? null : catalogCache.cache
      var resolved = SpiralModel.resolveCatalogCache(cached, fingerprint, function() {
        return root.scanCatalogRows()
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
    var maxItems = root.config.spiral.maxItems
    var mixed = root.catalog.concat(SpiralModel.actionCatalogRows(root.config.actions))
    var resolved = SpiralModel.resolveActionConflicts(mixed)
    var entries = resolved.rows
    root.actionConflictMessage = resolved.conflicts.length
      ? "ACTION ID CONFLICT: \"" + resolved.conflicts[0].actionLabel + "\" (" + resolved.conflicts[0].id
        + "\") shares an id with app \"" + resolved.conflicts[0].app + "\" and was not loaded"
      : ""
    if (resolved.conflicts.length && !root.actionConflictWarned) {
      root.actionConflictWarned = true
      console.warn("WHORL: " + root.actionConflictMessage)
    }
    root.rows = SpiralModel.filterAndRank(entries, root.filterText, usageStore.usage, {
      maxItems: maxItems,
      pinned: root.config.pinned,
      hidden: root.config.hidden,
      aliases: root.config.aliases,
      now: Date.now()
    })
    root.matchedCount = SpiralModel.matchCount(entries, root.filterText, usageStore.usage, {
      pinned: root.config.pinned,
      hidden: root.config.hidden,
      aliases: root.config.aliases,
      now: Date.now()
    })
    if (root.rows.length === 0) root.selectedIndex = 0
    else root.selectedIndex = Math.max(0, Math.min(root.selectedIndex, root.rows.length - 1))
    root.animatedShift = root.selectedIndex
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
    shiftAnimation.enabled = false
    root.animatedShift = value
    shiftAnimation.enabled = true
  }

  function setFilter(value) {
    root.filterText = String(value || "")
    root.selectedIndex = 0
    root.snapShift(0)
    rebuildDebounce.restart()
  }

  function select(delta) {
    if (root.rows.length === 0) return
    root.pointerArmed = false
    root.selectIndex((root.selectedIndex + delta + root.rows.length) % root.rows.length)
  }

  function selectIndex(index) {
    if (root.rows.length === 0) return
    var next = Math.max(0, Math.min(index, root.rows.length - 1))
    var wraps = SpiralModel.prefersSnapShift(root.selectedIndex, next, root.rows.length)
    root.selectedIndex = next
    if (wraps) root.snapShift(next)
    else root.animatedShift = next
  }

  function toggleInSelectedList(key) {
    if (root.selectedIndex < 0 || root.selectedIndex >= root.rows.length) return
    var entry = root.rows[root.selectedIndex]
    var id = String((entry && entry.id) || "")
    if (!id) return
    var decision = SpiralModel.toggleConfigList(root.config, key, id)
    if (!decision.ok) {
      root.configFeedback = "LIMIT REACHED — " + (key === "pinned" ? "pins" : "hidden apps")
        + " are limited to " + decision.limit + "; remove one and retry"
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
    closeAnimation.stop()
    openAnimation.stop()
    root.filterText = ""
    root.selectedIndex = 0
    root.snapShift(0)
    root.pointerArmed = false
    root.focusWasAcquired = false
    root.wheelRemainder = 0
    root.configFeedback = ""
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
    openAnimation.duration = root.config.animation.openMs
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
    openAnimation.stop()
    root.closing = true
    root.notifyHostAfterClose = notifyHost
    closeAnimation.from = root.visualProgress
    closeAnimation.to = 0
    closeAnimation.duration = root.config.animation.closeMs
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
    if (!root.catalogSourceReady || root.catalogProviderFailed) return
    if (root.selectedIndex < 0 || root.selectedIndex >= root.rows.length) return
    var entry = root.rows[root.selectedIndex]
    openAnimation.stop()
    closeAnimation.stop()
    root.opened = false
    root.panelVisible = false
    root.visualProgress = 0
    root.hideFromHost()
    Qt.callLater(function() {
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
        if (dispatched === "host" || dispatched === "fallback") usageStore.record(entry.id)
      } catch (error) {
        console.warn("WHORL: app dispatch failed")
      }
    })
  }

  function pointFor(index) {
    return SpiralModel.spiralPoint(index, root.rows.length, root.animatedShift, {
      centerX: panel.width * (panel.width / panel.height > 2 ? 0.28 : 0.34),
      centerY: panel.height * 0.53,
      turns: root.config.spiral.turns,
      startRadius: root.effectiveStartRadius,
      endRadius: Math.min(panel.width * root.config.spiral.endRadiusRatio, panel.height * 0.46),
      startAngleDeg: root.config.spiral.startAngleDeg,
      direction: root.config.spiral.direction
    }, { x: 0, y: 0, width: panel.width, height: panel.height }, root.nodeSize * 0.65)
  }

  function handleWheel(delta) {
    root.wheelRemainder += delta
    if (Math.abs(root.wheelRemainder) < 80) return
    root.select(root.wheelRemainder < 0 ? 1 : -1)
    root.wheelRemainder = 0
  }

  ConfigStore {
    id: configStore
    onConfigChanged: {
      root.config = configStore.config || SpiralModel.normalizeConfig({})
      root.rebuild()
    }
  }
  CatalogCache { id: catalogCache }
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
    id: actionStartTimeout
    interval: 2000
    onTriggered: if (root.pendingActionId) {
      root.pendingActionId = ""
      console.warn("WHORL: action process start was not confirmed")
    }
  }

  Timer {
    id: rebuildDebounce
    interval: 35
    onTriggered: root.rebuild()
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
    NumberAnimation { duration: root.config.animation.orbitMs; easing.type: Easing.OutCubic }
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

    Item {
      id: visualLayer
      anchors.fill: parent
      enabled: root.panelVisible
      opacity: root.visualProgress
      scale: 0.985 + root.visualProgress * 0.015
      transformOrigin: Item.Center

    Rectangle {
      anchors.fill: parent
      color: root.scrim
      opacity: root.config.appearance.dimOpacity
    }

    MouseArea {
      anchors.fill: parent
      acceptedButtons: Qt.LeftButton
      onClicked: root.dismiss()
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
      startRadius: root.effectiveStartRadius
      endRadius: Math.min(panel.width * root.config.spiral.endRadiusRatio, panel.height * 0.46)
      turns: root.config.spiral.turns
      startAngleDeg: root.config.spiral.startAngleDeg
      clockwise: root.config.spiral.direction === "cw"
      showArm: root.config.appearance.showArm
      scanlines: root.config.appearance.scanlines
      armColor: root.foreground
      accentColor: root.accent
      hasSelection: root.catalogStatus === "ready" && root.rows.length > 0
      selectedX: root.rows.length > 0 ? root.pointFor(root.selectedIndex).x : centerX
      selectedY: root.rows.length > 0 ? root.pointFor(root.selectedIndex).y : centerY
    }

    Item {
      id: keyCatcher
      anchors.fill: parent
      focus: true
      onActiveFocusChanged: if (root.focusWasAcquired && !activeFocus && root.opened
                                && root.config.behaviour.closeOnFocusLoss) root.dismiss()
      Keys.priority: Keys.BeforeItem
      Keys.onPressed: function(event) {
        var backwards = event.key === Qt.Key_Tab && (event.modifiers & Qt.ShiftModifier)
        if (event.key === Qt.Key_Escape) {
          if (root.filterText) root.setFilter("")
          else root.dismiss()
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
    }

    Repeater {
      model: root.catalogStatus === "ready" ? root.rows.length : 0
      delegate: AppNode {
        required property int index
        readonly property var point: root.pointFor(index)
        readonly property real relativeIndex: index - root.animatedShift
        readonly property real behindOpacity: relativeIndex < -2.2 ? 0 : Math.max(0.16, 1 + relativeIndex / 2.2)
        readonly property real outerOpacity: point.progress > 1 ? Math.max(0, 1 - (point.progress - 1) * 3) : 1
        entry: root.rows[index]
        appLibrary: root.appLibrary
        selected: index === root.selectedIndex
        showLabel: selected || Math.abs(index - root.selectedIndex) === 1
        nodeSize: root.nodeSize * (selected ? 1 : root.config.appearance.outerIconScale + 0.22)
        surfaceColor: root.surface
        accentColor: root.accent
        textColor: root.foreground
        orbitMs: root.config.animation.orbitMs
        opacity: selected ? 1 : behindOpacity * outerOpacity
        x: point.x - width / 2
        y: point.y - height / 2
        onPointerMoved: root.pointerArmed = true
        onHovered: if (root.pointerArmed) root.selectIndex(index)
        onPicked: {
          if (root.selectedIndex === index) root.launchSelected()
          else {
            root.selectIndex(index)
          }
        }
      }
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
        text: "/  SPIRAL LAUNCHER · OMARCHY"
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
        text: root.filterText || "TYPE TO SEARCH"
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
      visible: root.rows.length > 0 && root.catalogStatus === "ready"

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
        text: "COPIED TO CLIPBOARD"
        color: root.accent
        font.family: Style.font.menuFamily
        font.pixelSize: Style.font.caption
        visible: root.idCopied
      }
      Rectangle { width: Math.min(parent.width, Style.space(260)); height: 1; color: root.accent; opacity: 0.6 }
      Text {
        textFormat: Text.PlainText
        text: {
          var shown = String(root.selectedIndex + 1).padStart(2, "0") + "  /  " + String(root.rows.length).padStart(2, "0")
          if (root.matchedCount > root.rows.length)
            return shown + "  ·  " + root.matchedCount + " MATCHED"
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
        text: root.catalogStatus === "loading" ? "LOADING"
              : root.catalogStatus === "error" ? "CATALOG UNAVAILABLE"
              : root.catalogStatus === "empty" ? "NO APPLICATIONS" : "NO MATCHES"
        color: root.accent
        font.family: Style.font.menuFamily
        font.pixelSize: Style.font.display
        font.bold: true
      }
      Text {
        width: Style.space(440)
        horizontalAlignment: Text.AlignHCenter
        textFormat: Text.PlainText
        text: root.catalogStatus === "loading" ? "Loading applications"
              : root.catalogStatus === "error" ? "Provider unavailable · Ctrl+R to retry; check shell logs"
              : root.catalogStatus === "empty" ? "No applications are available"
              : "No applications match “" + root.filterText + "”"
        color: root.muted
        font.family: Style.font.menuFamily
        font.pixelSize: Style.font.body
        elide: Text.ElideRight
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
        text: configStore.saveError || root.configFeedback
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
        text: "↑ ↓ ← →  NAVIGATE     TAB  NEXT     ENTER  LAUNCH     ESC  CLOSE"
        color: root.muted
        font.family: Style.font.menuFamily
        font.pixelSize: Style.font.caption
        font.letterSpacing: 1
      }
      Text {
        horizontalAlignment: Text.AlignHCenter
        text: "CTRL+P  PIN     CTRL+H  HIDE     CTRL+C  COPY ID"
        color: root.muted
        font.family: Style.font.menuFamily
        font.pixelSize: Style.font.caption
        font.letterSpacing: 1
      }
    }
    }
  }
}
