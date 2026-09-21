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

  FileView {
    id: configFile
    path: root.path
    watchChanges: true
    printErrors: false
    onLoaded: root.applyText(text())
    onFileChanged: reload()
    onLoadFailed: if (!root.config) root.config = SpiralModel.normalizeConfig({})
  }
}
