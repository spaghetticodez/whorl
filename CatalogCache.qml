import Quickshell
import Quickshell.Io
import QtQuick
import "SpiralModel.js" as SpiralModel

Item {
  id: root

  function xdgStateHome() {
    var value = Quickshell.env("XDG_STATE_HOME") || ""
    return value.length > 1 && value[0] === "/" ? value : Quickshell.env("HOME") + "/.local/state"
  }

  readonly property string path: xdgStateHome() + "/spiral-launcher/catalog-cache.json"
  property var cache: null
  property bool loaded: false
  property bool warned: false

  function save(nextCache) {
    var normalized = SpiralModel.normalizeCatalogCache(nextCache)
    if (!normalized) return
    root.cache = normalized
    try {
      writer.save(JSON.stringify(normalized) + "\n")
      root.warned = false
    } catch (error) {
      if (!root.warned) console.warn("WHORL: unable to save catalog cache at " + root.path)
      root.warned = true
    }
  }

  FileView {
    id: cacheFile
    path: root.path
    printErrors: false
    onLoaded: {
      root.cache = SpiralModel.parseCatalogCacheText(text())
      root.loaded = true
    }
    onLoadFailed: root.loaded = true
  }

  PrivateWriter {
    id: writer
    store: "cache"
    onSaved: root.warned = false
    onFailed: if (!root.warned) {
      console.warn("WHORL: unable to save catalog cache at " + root.path)
      root.warned = true
    }
  }
}
