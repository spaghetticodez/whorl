import Quickshell
import QtQuick
import qs.Commons
import qs.Commons as Commons

Item {
  id: root

  property var entry: null
  property var appLibrary: null
  property bool selected: false
  property bool favorite: false
  property bool showLabel: false
  property real nodeSize: 76
  property color surfaceColor: Commons.Color.menu.background
  property color accentColor: Commons.Color.accent
  property color textColor: Commons.Color.foreground
  property int orbitMs: 180
  property string motionMode: "subtle"
  property bool animationActive: false
  property int quickNumber: 0
  property real launchPulse: 0
  // Magnetic lean toward the pointer (selected node only), in pixels.
  property real pullX: 0
  property real pullY: 0
  Behavior on pullX { NumberAnimation { duration: root.motionMode === "off" ? 0 : 90; easing.type: Easing.OutCubic } }
  Behavior on pullY { NumberAnimation { duration: root.motionMode === "off" ? 0 : 90; easing.type: Easing.OutCubic } }
  transform: Translate { x: root.pullX; y: root.pullY }
  readonly property bool ringSpinning: root.selected && root.visible && root.animationActive && root.motionMode === "full"

  signal picked()

  width: nodeSize
  height: nodeSize
  scale: (selected ? 1.2 : 1) + (root.motionMode === "off" ? 0 : root.launchPulse * 0.12)
  z: selected ? 20 : 2

  Behavior on scale {
    enabled: root.launchPulse === 0
    NumberAnimation { duration: root.motionMode === "off" ? 0 : root.orbitMs; easing.type: Easing.OutBack }
  }

  Canvas {
    id: hex
    anchors.fill: parent
    antialiasing: true
    onWidthChanged: requestPaint()
    onHeightChanged: requestPaint()
    onPaint: {
      var ctx = getContext("2d")
      ctx.reset()
      var cx = width / 2
      var cy = height / 2
      var radius = Math.min(width, height) * 0.46
      ctx.beginPath()
      for (var i = 0; i < 6; i++) {
        var angle = Math.PI / 3 * i - Math.PI / 2
        var px = cx + Math.cos(angle) * radius
        var py = cy + Math.sin(angle) * radius
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py)
      }
      ctx.closePath()
      ctx.fillStyle = root.surfaceColor
      ctx.globalAlpha = root.selected ? 0.96 : 0.78
      ctx.fill()
      ctx.globalAlpha = root.selected ? 1 : 0.45
      ctx.strokeStyle = root.selected ? root.accentColor : root.textColor
      ctx.lineWidth = root.selected ? 3 : 1
      ctx.stroke()
    }
    Connections {
      target: root
      function onSelectedChanged() { hex.requestPaint() }
      function onSurfaceColorChanged() { hex.requestPaint() }
      function onAccentColorChanged() { hex.requestPaint() }
      function onTextColorChanged() { hex.requestPaint() }
    }
  }

  Canvas {
    id: selectionRing
    anchors.fill: parent
    anchors.margins: -9
    visible: root.selected
    opacity: 0.85
    rotation: 0
    onPaint: {
      var ctx = getContext("2d")
      ctx.reset()
      ctx.strokeStyle = root.accentColor
      ctx.lineWidth = 2
      ctx.setLineDash([9, 8])
      ctx.beginPath()
      var cx = width / 2
      var cy = height / 2
      var radius = Math.min(width, height) / 2 - 2
      for (var i = 0; i < 6; i++) {
        var angle = Math.PI / 3 * i - Math.PI / 2
        var px = cx + Math.cos(angle) * radius
        var py = cy + Math.sin(angle) * radius
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py)
      }
      ctx.closePath()
      ctx.stroke()
    }
    onWidthChanged: requestPaint()
    onHeightChanged: requestPaint()
    Connections {
      target: root
      function onAccentColorChanged() { selectionRing.requestPaint() }
    }
    NumberAnimation on rotation {
      running: root.ringSpinning
      loops: Animation.Infinite
      from: 0
      to: 360
      duration: 4800
    }
  }

  onEntryChanged: icon.errored = false
  readonly property bool coreRow: root.entry !== null && root.entry !== undefined && root.entry.recordType === "core"

  // Core rows carry an Omarchy menu glyph instead of a desktop icon name.
  Text {
    anchors.centerIn: parent
    visible: root.coreRow
    textFormat: Text.PlainText
    text: root.coreRow ? String(root.entry.glyph || "") : ""
    color: root.selected ? root.accentColor : root.textColor
    font.family: root.coreRow && root.entry.glyphFont ? root.entry.glyphFont : Style.font.menuFamily
    font.pixelSize: Math.round(root.nodeSize * 0.4)
  }

  Image {
    id: icon
    anchors.centerIn: parent
    visible: !root.coreRow
    width: Math.round(root.nodeSize * 0.52)
    height: width
    fillMode: Image.PreserveAspectFit
    asynchronous: true
    sourceSize.width: width * Screen.devicePixelRatio
    sourceSize.height: height * Screen.devicePixelRatio
    property bool errored: false
    property string fallbackSource: Quickshell.iconPath("application-x-executable", true)
    source: {
      if (icon.errored) return icon.fallbackSource
      if (!root.entry || root.coreRow) return ""
      if (root.appLibrary) return root.appLibrary.iconSource(root.entry.icon)
      var themed = Quickshell.iconPath(String(root.entry.icon || ""), true)
      return themed || icon.fallbackSource
    }
    onStatusChanged: {
      if (status === Image.Error && !errored) errored = true
    }
  }

  Rectangle {
    anchors.right: parent.right
    anchors.top: parent.top
    width: Math.max(18, root.nodeSize * 0.25)
    height: width
    radius: width / 2
    visible: root.entry && root.entry.recordType === "action"
    color: root.accentColor

    Text {
      anchors.centerIn: parent
      text: "A"
      color: root.surfaceColor
      font.family: Style.font.menuFamily
      font.pixelSize: Math.max(10, parent.width * 0.58)
      font.bold: true
    }
  }

  Rectangle {
    anchors.left: parent.left
    anchors.top: parent.top
    width: Math.max(18, root.nodeSize * 0.25)
    height: width
    radius: width / 2
    visible: root.favorite
    color: root.accentColor
    Text {
      anchors.centerIn: parent
      text: root.quickNumber > 0 ? String(root.quickNumber) : "★"
      color: root.surfaceColor
      font.pixelSize: Math.max(10, parent.width * 0.65)
    }
  }

  Rectangle {
    anchors.horizontalCenter: parent.horizontalCenter
    anchors.top: parent.bottom
    anchors.topMargin: 7
    width: Math.min(labelText.implicitWidth + 18, 180)
    height: 28
    radius: 14
    color: root.surfaceColor
    opacity: root.showLabel ? 0.94 : 0
    visible: opacity > 0
    Behavior on opacity { NumberAnimation { duration: root.motionMode === "off" ? 0 : 100 } }

    Text {
      id: labelText
      anchors.centerIn: parent
      width: parent.width - 12
      textFormat: Text.PlainText
      text: String((root.entry && root.entry.name) || "")
      color: root.textColor
      font.family: Style.font.menuFamily
      font.pixelSize: Style.font.bodySmall
      horizontalAlignment: Text.AlignHCenter
      elide: Text.ElideRight
    }
  }

  // Click only. Hover is tracked once by the launcher's magnetic pointer, so
  // nodes take no hover events (a node sliding under a still cursor would
  // otherwise report motion).
  MouseArea {
    anchors.fill: parent
    anchors.margins: -8
    hoverEnabled: false
    cursorShape: Qt.PointingHandCursor
    onClicked: root.picked()
  }
}
