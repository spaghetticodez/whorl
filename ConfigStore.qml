import Quickshell
import Quickshell.Io
import QtQuick
import "SpiralModel.js" as SpiralModel

Item {
  id: root

  function xdgConfigHome() {
    var value = Quickshell.env("XDG_CONFIG_HOME") || ""
    return value.length > 1 && value[0] === "/" ? value : Quickshell.env("HOME") + "/.config"
  }

  readonly property string path: xdgConfigHome() + "/omarchy/spiral-launcher.json"
  property var config: SpiralModel.normalizeConfig({})
  property bool warned: false
  property var pendingConfig: null
  property string saveError: ""

  function applyText(raw) {
    var parsed = SpiralModel.parseConfigText(raw, root.config)
    if (parsed.ok) {
      root.config = parsed.value
      root.warned = false
    } else if (!root.warned) {
      console.warn("WHORL: ignoring malformed config at " + root.path)
      root.warned = true
    }
  }

  function save(nextConfig) {
    if (root.pendingConfig !== null) {
      root.saveError = "CONFIG SAVE PENDING — please wait and retry"
      return false
    }
    root.pendingConfig = SpiralModel.normalizeConfig(nextConfig)
    root.saveError = ""
    try {
      writer.save(JSON.stringify(root.pendingConfig, null, 2) + "\n")
    } catch (error) {
      root.saveFailed()
      return false
    }
    return true
  }

  function saveFailed() {
    root.pendingConfig = null
    root.saveError = "CONFIG NOT SAVED — check config file permissions and retry"
    console.warn("WHORL: unable to save config at " + root.path)
  }

  FileView {
    id: configFile
    path: root.path
    watchChanges: true
    printErrors: false
    onLoaded: if (root.pendingConfig === null) root.applyText(text())
    onFileChanged: if (root.pendingConfig === null) reload()
    onLoadFailed: if (!root.config) root.config = SpiralModel.normalizeConfig({})
  }

  PrivateWriter {
    id: writer
    store: "config"
    onSaved: {
      if (root.pendingConfig !== null) {
        root.config = root.pendingConfig
        root.pendingConfig = null
        root.saveError = ""
      }
      root.warned = false
    }
    onFailed: root.saveFailed()
  }
}
