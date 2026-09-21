import Quickshell
import Quickshell.Io
import QtQuick
import "SpiralModel.js" as SpiralModel

Item {
  id: root

  function xdgStateHome() {
    var value = Quickshell.env("XDG_STATE_HOME")
    return value.length > 1 && value[0] === "/" ? value : Quickshell.env("HOME") + "/.local/state"
  }

  readonly property string path: xdgStateHome() + "/spiral-launcher/usage.json"
  property var usage: ({})
  property bool warned: false

  function applyText(raw) {
    var parsed = SpiralModel.parseUsageResult(raw, root.usage, Date.now())
    if (parsed.ok) {
      root.usage = parsed.value
      root.warned = false
    } else if (!root.warned) {
      console.warn("WHORL: ignoring malformed usage state at " + root.path)
      root.warned = true
    }
  }

  function record(desktopId) {
    root.usage = SpiralModel.recordLaunch(root.usage, desktopId, Date.now())
    try {
      usageFile.setText(JSON.stringify(root.usage, null, 2) + "\n")
      root.warned = false
    } catch (error) {
      if (!root.warned) console.warn("WHORL: unable to save usage state at " + root.path)
      root.warned = true
    }
  }

  FileView {
    id: usageFile
    path: root.path
    watchChanges: true
    atomicWrites: true
    printErrors: false
    onLoaded: root.applyText(text())
    onSaved: root.warned = false
    onSaveFailed: if (!root.warned) {
      console.warn("WHORL: unable to save usage state at " + root.path)
      root.warned = true
    }
    onFileChanged: reload()
    onLoadFailed: if (!root.warned) {
      console.warn("WHORL: usage state unavailable at " + root.path)
      root.warned = true
    }
  }
}
