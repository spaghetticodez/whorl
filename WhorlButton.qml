import QtQuick
import QtQuick.Controls
import qs.Commons
import qs.Commons as Commons

Button {
  id: root

  implicitWidth: Math.max(36, contentItem.implicitWidth + 24)
  implicitHeight: 36
  padding: 10
  focusPolicy: Qt.StrongFocus
  opacity: enabled ? 1 : 0.4
  font.family: Style.font.menuFamily
  font.pixelSize: Style.font.caption

  contentItem: Text {
    text: root.text
    textFormat: Text.PlainText
    font: root.font
    color: root.highlighted || root.checked ? Commons.Color.accent : Commons.Color.foreground
    horizontalAlignment: Text.AlignHCenter
    verticalAlignment: Text.AlignVCenter
    elide: Text.ElideRight
  }
  background: Rectangle {
    radius: 8
    color: root.down || root.hovered || root.checked
      ? Qt.rgba(Commons.Color.accent.r, Commons.Color.accent.g, Commons.Color.accent.b, 0.12) : Commons.Color.menu.background
    border.width: 1
    border.color: root.activeFocus || root.highlighted || root.checked ? Commons.Color.accent
      : Qt.rgba(Commons.Color.muted.r, Commons.Color.muted.g, Commons.Color.muted.b, 0.4)
  }
  HoverHandler { cursorShape: Qt.PointingHandCursor }
}
