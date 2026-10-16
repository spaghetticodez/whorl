import QtQuick
import QtQuick.Controls
import qs.Commons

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
    color: root.highlighted || root.checked ? Color.accent : Color.foreground
    horizontalAlignment: Text.AlignHCenter
    verticalAlignment: Text.AlignVCenter
    elide: Text.ElideRight
  }
  background: Rectangle {
    radius: 8
    color: root.down || root.hovered || root.checked
      ? Qt.rgba(Color.accent.r, Color.accent.g, Color.accent.b, 0.12) : Color.menu.background
    border.width: 1
    border.color: root.activeFocus || root.highlighted || root.checked ? Color.accent
      : Qt.rgba(Color.muted.r, Color.muted.g, Color.muted.b, 0.4)
  }
  HoverHandler { cursorShape: Qt.PointingHandCursor }
}
