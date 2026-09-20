import Quickshell
import Quickshell.Io
import QtQuick
import "SpiralModel.js" as SpiralModel

Item {
  id: root

  readonly property string path: Quickshell.env("HOME") + "/.local/state/spiral-launcher/usage.json"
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
