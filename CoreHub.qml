pragma ComponentBehavior: Bound

import QtQuick
import qs.Commons
import qs.Commons as Commons
import "SpiralModel.js" as SpiralModel

// Fixed honeycomb of Omarchy menu sections at the spiral origin. It never
// orbits and never holds catalog rows; picking a gate only reports its id.
Item {
  id: root

  property real centerX: 0
  property real centerY: 0
  property real cellRadius: 22
  property var hotIds: []
  property string activeId: ""
  property bool showKeys: false
  property string pulseId: ""
  property real launchPulse: 0
  property string motionMode: "subtle"
  property color surfaceColor: Commons.Color.menu.background
  property color accentColor: Commons.Color.accent
  property color textColor: Commons.Color.foreground
  property string hoveredId: ""
  // Localized gate labels by id; falls back to the model's English label.
  property var labels: ({})

  readonly property var gates: SpiralModel.coreGates()
  readonly property var cells: SpiralModel.coreLayout(root.centerX, root.centerY, root.cellRadius)
  readonly property string captionText: {
    var ids = root.hoveredId ? [root.hoveredId] : (root.hotIds.length ? root.hotIds : (root.activeId ? [root.activeId] : []))
    if (!ids || ids.length === 0) return ""
    var labels = root.labels || ({})
    return ids.map(function(id) {
      var gate = SpiralModel.coreGateById(id)
      if (!gate) return ""
      return String(labels[id] || gate.label).toUpperCase() + (root.showKeys ? "  ALT+" + gate.key : "")
    }).filter(function(text) { return text.length > 0 }).join("   ·   ")
  }

  signal picked(string id)

  Repeater {
    model: root.gates.length
    delegate: Item {
      id: cell
      required property int index
      readonly property var gate: root.gates[index]
      readonly property var place: root.cells[index]
      readonly property bool hot: root.hotIds.indexOf(gate.id) >= 0
      readonly property bool hovered: root.hoveredId === gate.id
      readonly property bool lit: hot || hovered || root.activeId === gate.id
      readonly property real pulse: root.pulseId === gate.id && root.motionMode !== "off" ? root.launchPulse : 0

      objectName: "coreGate-" + gate.id
      width: root.cellRadius * 2
      height: root.cellRadius * 2
      x: place.x - width / 2
      y: place.y - height / 2
      scale: (lit ? 1.08 : 1) + pulse * 0.14
      Behavior on scale {
        enabled: cell.pulse === 0
        NumberAnimation { duration: root.motionMode === "off" ? 0 : 120; easing.type: Easing.OutBack }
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
          var radius = Math.min(width, height) / 2 - 1.5
          ctx.beginPath()
          for (var i = 0; i < 6; i++) {
            var angle = Math.PI / 3 * i - Math.PI / 2
            var px = cx + Math.cos(angle) * radius
            var py = cy + Math.sin(angle) * radius
            if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py)
          }
          ctx.closePath()
          ctx.fillStyle = root.surfaceColor
          ctx.globalAlpha = 0.9
          ctx.fill()
          if (cell.lit) {
            ctx.fillStyle = root.accentColor
            ctx.globalAlpha = 0.2
            ctx.fill()
          }
          ctx.strokeStyle = root.accentColor
          ctx.globalAlpha = cell.lit ? 1 : 0.55
          ctx.lineWidth = cell.lit ? 2.4 : (cell.index === 0 ? 1.8 : 1.2)
          ctx.stroke()
        }
        Connections {
          target: cell
          function onLitChanged() { hex.requestPaint() }
        }
        Connections {
          target: root
          function onSurfaceColorChanged() { hex.requestPaint() }
          function onAccentColorChanged() { hex.requestPaint() }
        }
      }

      Text {
        anchors.centerIn: parent
        textFormat: Text.PlainText
        text: cell.gate.glyph
        color: cell.lit ? root.textColor : root.accentColor
        font.family: cell.gate.glyphFont || Style.font.menuFamily
        font.pixelSize: Math.round(root.cellRadius * (cell.index === 0 ? 0.9 : 0.78))
      }

      Rectangle {
        anchors.right: parent.right
        anchors.bottom: parent.bottom
        anchors.rightMargin: -2
        anchors.bottomMargin: -2
        width: Math.max(16, root.cellRadius * 0.7)
        height: width
        radius: width / 2
        color: root.accentColor
        visible: root.showKeys
        Text {
          anchors.centerIn: parent
          textFormat: Text.PlainText
          text: cell.gate.key
          color: root.surfaceColor
          font.family: Style.font.menuFamily
          font.pixelSize: Math.max(9, parent.width * 0.62)
          font.bold: true
        }
      }

      MouseArea {
        anchors.fill: parent
        hoverEnabled: true
        cursorShape: Qt.PointingHandCursor
        onEntered: root.hoveredId = cell.gate.id
        onExited: if (root.hoveredId === cell.gate.id) root.hoveredId = ""
        onClicked: root.picked(cell.gate.id)
      }
    }
  }

  Rectangle {
    readonly property real clusterBottom: root.centerY + (Math.sqrt(3) * root.cellRadius + 4) * Math.sin(Math.PI / 3) + root.cellRadius
    x: root.centerX - width / 2
    y: clusterBottom + 10
    width: caption.implicitWidth + 22
    height: 26
    radius: 13
    color: root.surfaceColor
    opacity: root.captionText ? 0.94 : 0
    visible: opacity > 0
    Behavior on opacity { NumberAnimation { duration: root.motionMode === "off" ? 0 : 100 } }
    Text {
      id: caption
      anchors.centerIn: parent
      textFormat: Text.PlainText
      text: root.captionText
      color: root.accentColor
      font.family: Style.font.menuFamily
      font.pixelSize: Style.font.caption
      font.letterSpacing: 1.5
    }
  }
}
