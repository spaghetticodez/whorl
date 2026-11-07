pragma ComponentBehavior: Bound

import QtQuick
import QtQuick.Controls
import qs.Commons
import qs.Commons as Commons
import "SpiralModel.js" as SpiralModel

Rectangle {
  id: root

  property string page: "appearance"
  property var visual: SpiralModel.normalizeConfig({})
  property var favorites: []
  property bool busy: false
  property string saveError: ""

  signal presetRequested(string name)
  signal motionRequested(string mode)
  signal adjustmentRequested(string key, real value)
  signal applyRequested()
  signal cancelled()
  signal favoriteMoved(string id, int delta)
  signal favoriteRemoved(string id)

  color: Qt.rgba(Commons.Color.menu.background.r, Commons.Color.menu.background.g, Commons.Color.menu.background.b, 0.98)
  radius: 16
  border.width: 1
  border.color: Qt.rgba(Commons.Color.accent.r, Commons.Color.accent.g, Commons.Color.accent.b, 0.45)
  clip: true
  Keys.onEscapePressed: function(event) { root.cancelled(); event.accepted = true }

  // Consume panel-background clicks so they never dismiss the launcher beneath it.
  MouseArea { anchors.fill: parent; onWheel: function(wheel) { wheel.accepted = true } }

  Row {
    id: heading
    x: 20
    y: 16
    width: parent.width - 40
    spacing: 8
    Text {
      width: parent.width - 44
      height: 36
      verticalAlignment: Text.AlignVCenter
      text: root.page === "appearance" ? "APPEARANCE" : "FAVORITES"
      font.family: Style.font.menuFamily
      font.pixelSize: Style.font.heading
      font.bold: true
      font.letterSpacing: 1
      color: Commons.Color.accent
    }
    WhorlButton {
      objectName: "settingsClose"
      text: "×"
      width: 36
      enabled: !root.busy
      Accessible.name: "Close settings"
      onClicked: root.cancelled()
    }
  }

  Text {
    id: subtitle
    x: 20
    anchors.top: heading.bottom
    anchors.topMargin: 6
    width: parent.width - 40
    text: root.page === "appearance" ? "Live preview · Apply to keep" : "Your order on the spiral · changes save immediately"
    textFormat: Text.PlainText
    wrapMode: Text.Wrap
    font.family: Style.font.menuFamily
    font.pixelSize: Style.font.caption
    color: Commons.Color.muted
  }

  Flickable {
    id: appearanceScroll
    visible: root.page === "appearance"
    anchors { left: parent.left; right: parent.right; top: subtitle.bottom; bottom: errorText.top; margins: 20 }
    anchors.topMargin: 18
    clip: true
    boundsBehavior: Flickable.StopAtBounds
    contentHeight: appearanceBody.height + 8
    ScrollBar.vertical: ScrollBar { }
    Column {
      id: appearanceBody
      width: appearanceScroll.width
      spacing: 22
      enabled: !root.busy
      Row {
        width: parent.width
        spacing: 6
        Repeater {
          model: [{ key: "compact", label: "Compact" }, { key: "comfortable", label: "Comfortable" }, { key: "showcase", label: "Showcase" }]
          delegate: WhorlButton {
            required property var modelData
            width: (appearanceBody.width - 12) / 3
            objectName: "preset-" + modelData.key
            text: modelData.label
            onClicked: root.presetRequested(modelData.key)
          }
        }
      }
      Row {
        width: parent.width
        spacing: 6
        Text {
          width: 66
          height: 36
          text: "Motion"
          color: Commons.Color.foreground
          font.family: Style.font.menuFamily
          font.pixelSize: Style.font.body
          verticalAlignment: Text.AlignVCenter
        }
        Repeater {
          model: [{ key: "off", label: "Off" }, { key: "subtle", label: "Subtle" }, { key: "full", label: "Full" }]
          delegate: WhorlButton {
            required property var modelData
            objectName: "motion-" + modelData.key
            width: (appearanceBody.width - 90) / 3
            text: modelData.label
            checked: root.visual.animation.motion === modelData.key
            onClicked: root.motionRequested(modelData.key)
          }
        }
      }
      Repeater {
        model: [
          { key: "iconSize", label: "Icon size", min: 24, max: 160, step: 4 },
          { key: "turns", label: "Spiral turns", min: 0.25, max: 8, step: 0.05 },
          { key: "dimOpacity", label: "Background dimming", min: 0, max: 0.95, step: 0.05 },
          { key: "motionMs", label: "Transition duration", min: 0, max: 2000, step: 20 }
        ]
        delegate: Column {
          id: adjustment
          required property var modelData
          width: appearanceBody.width
          spacing: 8
          Row {
            width: parent.width
            Text {
              width: parent.width * 0.72
              text: adjustment.modelData.label
              font.family: Style.font.menuFamily
              font.pixelSize: Style.font.body
              color: Commons.Color.foreground
            }
            Text {
              width: parent.width * 0.28
              horizontalAlignment: Text.AlignRight
              text: adjustment.modelData.key === "motionMs" ? Math.round(control.value) + " ms"
                : adjustment.modelData.key === "turns" || adjustment.modelData.key === "dimOpacity"
                  ? control.value.toFixed(2) : Math.round(control.value)
              font.family: Style.font.menuFamily
              font.pixelSize: Style.font.body
              color: Commons.Color.accent
            }
          }
          Slider {
            id: control
            objectName: "appearance-" + adjustment.modelData.key
            width: parent.width
            from: adjustment.modelData.min
            to: adjustment.modelData.max
            stepSize: adjustment.modelData.step
            value: adjustment.modelData.key === "iconSize" ? root.visual.appearance.iconSize
              : adjustment.modelData.key === "turns" ? root.visual.spiral.turns
              : adjustment.modelData.key === "dimOpacity" ? root.visual.appearance.dimOpacity : root.visual.animation.orbitMs
            Accessible.name: adjustment.modelData.label
            onMoved: root.adjustmentRequested(adjustment.modelData.key, value)
            background: Rectangle {
              x: control.leftPadding
              y: control.topPadding + control.availableHeight / 2 - height / 2
              width: control.availableWidth
              height: 4
              radius: 2
              color: Commons.Color.muted
              Rectangle { width: control.visualPosition * parent.width; height: parent.height; radius: 2; color: Commons.Color.accent }
            }
            handle: Rectangle {
              x: control.leftPadding + control.visualPosition * (control.availableWidth - width)
              y: control.topPadding + control.availableHeight / 2 - height / 2
              implicitWidth: 18
              implicitHeight: 18
              radius: 9
              color: Commons.Color.accent
              border.width: control.activeFocus ? 3 : 1
              border.color: Commons.Color.foreground
            }
          }
        }
      }
      Text {
        width: parent.width
        text: "Same spiral. No extra services.\nReset look leaves your favorites and other settings alone."
        textFormat: Text.PlainText
        wrapMode: Text.Wrap
        font.family: Style.font.menuFamily
        font.pixelSize: Style.font.caption
        color: Commons.Color.muted
      }
    }
  }

  ListView {
    id: favoriteList
    visible: root.page === "favorites"
    anchors { left: parent.left; right: parent.right; top: subtitle.bottom; bottom: errorText.top; margins: 20 }
    anchors.topMargin: 18
    clip: true
    spacing: 8
    boundsBehavior: Flickable.StopAtBounds
    model: root.favorites
    ScrollBar.vertical: ScrollBar { }
    delegate: Rectangle {
      id: favoriteRow
      required property var modelData
      required property int index
      width: favoriteList.width
      height: 68
      radius: 8
      color: Qt.rgba(Commons.Color.accent.r, Commons.Color.accent.g, Commons.Color.accent.b, 0.06)
      Column {
        x: 12
        anchors.verticalCenter: parent.verticalCenter
        width: Math.max(24, parent.width - 142)
        spacing: 4
        Text {
          width: parent.width
          text: favoriteRow.modelData.name
          textFormat: Text.PlainText
          elide: Text.ElideRight
          font.family: Style.font.menuFamily
          font.pixelSize: Style.font.body
          color: Commons.Color.foreground
        }
        Text {
          width: parent.width
          text: favoriteRow.modelData.missing ? "Not installed" : favoriteRow.modelData.id
          textFormat: Text.PlainText
          elide: Text.ElideRight
          font.family: Style.font.menuFamily
          font.pixelSize: Style.font.caption
          color: Commons.Color.muted
        }
      }
      Row {
        anchors.right: parent.right
        anchors.rightMargin: 8
        anchors.verticalCenter: parent.verticalCenter
        spacing: 4
        WhorlButton {
          objectName: "favoriteUp-" + favoriteRow.index
          width: 34
          text: "↑"
          enabled: !root.busy && favoriteRow.index > 0
          Accessible.name: "Move favorite up"
          onClicked: root.favoriteMoved(favoriteRow.modelData.id, -1)
        }
        WhorlButton {
          objectName: "favoriteDown-" + favoriteRow.index
          width: 34
          text: "↓"
          enabled: !root.busy && favoriteRow.index < root.favorites.length - 1
          Accessible.name: "Move favorite down"
          onClicked: root.favoriteMoved(favoriteRow.modelData.id, 1)
        }
        WhorlButton {
          objectName: "favoriteRemove-" + favoriteRow.index
          width: 34
          text: "×"
          enabled: !root.busy
          Accessible.name: "Remove favorite"
          onClicked: root.favoriteRemoved(favoriteRow.modelData.id)
        }
      }
    }
    Text {
      width: parent.width
      visible: root.favorites.length === 0
      text: "No favorites yet.\nSelect an app and press Ctrl+P, or click its star."
      textFormat: Text.PlainText
      wrapMode: Text.Wrap
      font.family: Style.font.menuFamily
      font.pixelSize: Style.font.body
      color: Commons.Color.muted
    }
  }

  Text {
    id: errorText
    x: 20
    width: parent.width - 40
    anchors.bottom: footer.top
    anchors.bottomMargin: 12
    height: text ? implicitHeight : 0
    text: root.saveError
    textFormat: Text.PlainText
    wrapMode: Text.Wrap
    font.family: Style.font.menuFamily
    font.pixelSize: Style.font.caption
    color: Commons.Color.accent
  }
  Row {
    id: footer
    x: 20
    y: parent.height - height - 20
    width: parent.width - 40
    height: 36
    spacing: 8
    WhorlButton {
      objectName: "appearanceReset"
      visible: root.page === "appearance"
      text: "Reset look"
      width: (footer.width - 16) / 3
      enabled: !root.busy
      onClicked: root.presetRequested("comfortable")
    }
    WhorlButton {
      objectName: "settingsCancel"
      text: root.page === "appearance" ? "Cancel" : "Done"
      width: root.page === "appearance" ? (footer.width - 16) / 3 : footer.width
      enabled: !root.busy
      onClicked: root.cancelled()
    }
    WhorlButton {
      objectName: "appearanceApply"
      visible: root.page === "appearance"
      text: root.busy ? "Saving…" : "Apply"
      width: (footer.width - 16) / 3
      highlighted: true
      enabled: !root.busy
      onClicked: root.applyRequested()
    }
  }
}
