import Quickshell
import Quickshell.Io
import QtQuick
import "SpiralModel.js" as SpiralModel

Item {
  id: root

  function xdgConfigHome() {
    var value = Quickshell.env("XDG_CONFIG_HOME")
    return value.length > 1 && value[0] === "/" ? value : Quickshell.env("HOME") + "/.config"
  }

  readonly property string path: xdgConfigHome() + "/omarchy/spiral-launcher.json"
  property var config: SpiralModel.normalizeConfig({})
  property bool warned: false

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
    var normalized = SpiralModel.normalizeConfig(nextConfig)
    configFile.setText(JSON.stringify(normalized, null, 2) + "\n")
    root.config = normalized
  }

  FileView {
    id: configFile
    path: root.path
    watchChanges: true
    atomicWrites: true
    printErrors: false
    onLoaded: root.applyText(text())
    onSaved: root.warned = false
    onFileChanged: reload()
    onLoadFailed: if (!root.config) root.config = SpiralModel.normalizeConfig({})
  }
}
