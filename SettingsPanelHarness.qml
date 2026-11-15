import QtQuick
import QtQuick.Window
import QtTest
import Quickshell
import "SpiralModel.js" as SpiralModel
import "WhorlStrings.js" as WhorlStrings

ShellRoot {
  id: harness
  property var saved: SpiralModel.normalizeConfig({ pinned: ["alpha", "beta"] })
  property var draft: SpiralModel.normalizeConfig(saved)
  property var pins: ["alpha", "beta"]
  property int cancelled: 0
  property int moved: 0
  property int removed: 0
  property int phase: 0
  property bool failed: false

  function check(value, name) {
    if (!value) {
      console.log("SETTINGS_PANEL_TEST FAIL " + name)
      failed = true
      Qt.quit()
    }
    return value
  }
  function findItem(item, name) {
    if (item.objectName === name) return item
    var children = item.children || []
    for (var i = 0; i < children.length; i++) {
      var found = findItem(children[i], name)
      if (found) return found
    }
    return null
  }
  function click(name) {
    var item = findItem(window.contentItem, name)
    if (!check(item && item.visible && item.enabled, "target")) return
    check(events.mouseClick(item, item.width / 2, item.height / 2, Qt.LeftButton, Qt.NoModifier, 0), "click")
  }

  Window {
    id: window
    visible: true
    width: 520
    height: 760
    LauncherSettings {
      id: settings
      anchors.fill: parent
      anchors.margins: 16
      visual: harness.draft
      strings: WhorlStrings.buildStrings("et", ({}), ({}))
      favorites: SpiralModel.favoriteRows([{ id: "alpha", name: "Alpha" }, { id: "beta", name: "Beta" }], harness.pins)
      onPresetRequested: function(name) { harness.draft = SpiralModel.applyAppearancePreset(harness.draft, name) }
      onMotionRequested: function(mode) { harness.draft = SpiralModel.setMotionMode(harness.draft, mode) }
      onAdjustmentRequested: function(key, value) { harness.draft = SpiralModel.updateAppearance(harness.draft, key, value) }
      onCancelled: { harness.cancelled++; harness.draft = SpiralModel.normalizeConfig(harness.saved) }
      onFavoriteMoved: function(id, delta) {
        harness.pins = SpiralModel.moveFavorite({ pinned: harness.pins }, id, delta).pinned
        harness.moved++
      }
      onFavoriteRemoved: function(id) { harness.pins = harness.pins.filter(function(value) { return value !== id }); harness.removed++ }
    }
  }
  TestEvent { id: events }
  Timer {
    interval: 120
    running: true
    repeat: true
    onTriggered: {
      if (harness.failed) return
      if (harness.phase === 0) {
        var cancelButton = harness.findItem(window.contentItem, "settingsCancel")
        var showcase = harness.findItem(window.contentItem, "preset-showcase")
        if (!harness.check(cancelButton && cancelButton.text === "Loobu" && showcase && showcase.text === "Esitlus", "estonian-labels")) return
        harness.click("preset-showcase")
      } else if (harness.phase === 1) {
        if (!harness.check(harness.draft.appearance.iconSize === 80 && harness.saved.appearance.iconSize === 64
                            && harness.draft.animation.motion === "full", "preset-preview")) return
        harness.click("motion-off")
        var slider = harness.findItem(window.contentItem, "appearance-iconSize")
        slider.forceActiveFocus()
        events.keyClick(Qt.Key_Right, Qt.NoModifier, 0)
      } else if (harness.phase === 2) {
        if (!harness.check(harness.draft.appearance.iconSize === 84 && harness.draft.animation.motion === "off"
                            && harness.saved.animation.motion === "subtle", "slider-key-preview")) return
        harness.click("settingsCancel")
      } else if (harness.phase === 3) {
        if (!harness.check(harness.cancelled === 1 && harness.draft.appearance.iconSize === 64, "cancel-preview")) return
        settings.page = "favorites"
      } else if (harness.phase === 4) {
        harness.click("favoriteDown-0")
      } else if (harness.phase === 5) {
        if (!harness.check(harness.moved === 1 && harness.pins[0] === "beta", "favorite-reorder")) return
        harness.click("favoriteRemove-1")
      } else if (harness.phase === 6) {
        if (!harness.check(harness.removed === 1 && harness.pins.length === 1 && harness.pins[0] === "beta", "favorite-remove")) return
        settings.page = "appearance"
        settings.busy = true
      } else if (harness.phase === 7) {
        var apply = harness.findItem(window.contentItem, "appearanceApply")
        if (!harness.check(!apply.enabled, "save-lock")) return
        console.log("SETTINGS_PANEL_TEST PASS")
        Qt.quit()
      }
      harness.phase++
    }
  }
  Timer { interval: 5000; running: true; onTriggered: { console.log("SETTINGS_PANEL_TEST TIMEOUT"); Qt.quit() } }
}
