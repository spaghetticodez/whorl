import Quickshell
import Quickshell.Io
import QtQuick
import "SpiralModel.js" as SpiralModel

// Reads the same menu files as Omarchy's own menu and keeps only inert rows
// (id, parent, kind, label, icon). A read that is not a menu (mid-write)
// keeps the previous rows.
Item {
  id: root

  readonly property string omarchyPath: Quickshell.env("OMARCHY_PATH") || "/usr/share/omarchy"
  readonly property string defaultPath: root.omarchyPath + "/default/omarchy/omarchy-menu.jsonc"
  readonly property string userPath: Quickshell.env("HOME") + "/.config/omarchy/extensions/omarchy-menu.jsonc"
  property var defaultRows: []
  property var userRows: []
  // Omarchy menu.json for the display language; applied to default rows
  // before the user merge, as Omarchy does.
  property var menuCatalog: ({})
  readonly property var items: SpiralModel.mergeCoreMenus(
    SpiralModel.localizeCoreMenuRows(root.defaultRows, root.menuCatalog), root.userRows)

  function keep(previous, raw, required) {
    var rows = SpiralModel.parseCoreMenuText(raw)
    if (!rows || (required && rows.length === 0)) return previous
    return rows
  }

  FileView {
    path: root.defaultPath
    watchChanges: true
    printErrors: false
    onLoaded: root.defaultRows = root.keep(root.defaultRows, text(), true)
    onFileChanged: reload()
  }

  FileView {
    path: root.userPath
    watchChanges: true
    printErrors: false
    onLoaded: root.userRows = root.keep(root.userRows, text(), false)
    onLoadFailed: root.userRows = []
    onFileChanged: reload()
  }
}
