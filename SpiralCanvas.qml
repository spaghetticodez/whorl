import QtQuick

Canvas {
  id: root

  property real centerX: width * 0.34
  property real centerY: height * 0.52
  property real startRadius: 88
  property real endRadius: Math.min(width * 0.42, height * 0.46)
  property real turns: 2.15
  property real startAngleDeg: 210
  property bool clockwise: true
  property bool showArm: true
  property bool scanlines: false
  property color armColor: "white"
  property color accentColor: "white"
  property real selectedX: centerX
  property real selectedY: centerY
  property bool hasSelection: false
  property var trailPoints: []
  property real trailOpacity: 0
  onTrailPointsChanged: requestPaint()
  onTrailOpacityChanged: requestPaint()

  onWidthChanged: requestPaint()
  onHeightChanged: requestPaint()
  onCenterXChanged: requestPaint()
  onCenterYChanged: requestPaint()
  onStartRadiusChanged: requestPaint()
  onEndRadiusChanged: requestPaint()
  onTurnsChanged: requestPaint()
  onStartAngleDegChanged: requestPaint()
  onClockwiseChanged: requestPaint()
  onShowArmChanged: requestPaint()
  onScanlinesChanged: requestPaint()
  onArmColorChanged: requestPaint()
  onAccentColorChanged: requestPaint()
  onSelectedXChanged: requestPaint()
  onSelectedYChanged: requestPaint()
  onHasSelectionChanged: requestPaint()

  onPaint: {
    var ctx = getContext("2d")
    ctx.reset()
    if (root.showArm) {
      ctx.beginPath()
      for (var i = 0; i <= 240; i++) {
        var progress = i / 240
        var theta = progress * root.turns * Math.PI * 2
        var radius = root.startRadius + (root.endRadius - root.startRadius) * progress
        var angle = root.startAngleDeg * Math.PI / 180 + (root.clockwise ? 1 : -1) * theta
        var x = root.centerX + Math.cos(angle) * radius
        var y = root.centerY + Math.sin(angle) * radius
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y)
      }
      ctx.strokeStyle = root.armColor
      ctx.globalAlpha = 0.26
      ctx.lineWidth = 1.4
      ctx.setLineDash([5, 8])
      ctx.stroke()
    }
    if (root.trailOpacity > 0 && root.trailPoints.length > 1) {
      ctx.setLineDash([])
      ctx.lineCap = "round"
      ctx.strokeStyle = root.accentColor
      for (var segment = 1; segment < root.trailPoints.length; segment++) {
        var tail = root.trailPoints[segment - 1]
        var head = root.trailPoints[segment]
        var strength = segment / (root.trailPoints.length - 1)
        ctx.globalAlpha = root.trailOpacity * strength * 0.9
        ctx.lineWidth = 1 + strength * 3
        ctx.beginPath()
        ctx.moveTo(tail.x, tail.y)
        ctx.lineTo(head.x, head.y)
        ctx.stroke()
      }
    }
    if (root.hasSelection) {
      ctx.setLineDash([])
      ctx.globalAlpha = 0.08
      ctx.fillStyle = root.accentColor
      ctx.beginPath()
      ctx.arc(root.selectedX, root.selectedY, 90, 0, Math.PI * 2)
      ctx.fill()
    }
    if (root.scanlines) {
      ctx.setLineDash([])
      ctx.strokeStyle = root.armColor
      ctx.globalAlpha = 0.035
      ctx.lineWidth = 1
      for (var y = 0.5; y < root.height; y += 5) {
        ctx.beginPath()
        ctx.moveTo(0, y)
        ctx.lineTo(root.width, y)
        ctx.stroke()
      }
    }
  }
}
