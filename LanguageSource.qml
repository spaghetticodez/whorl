import Quickshell
import Quickshell.Io
import QtQuick
import "WhorlStrings.js" as WhorlStrings

// Follows Omarchy's display language (~/.config/omarchy/language, or
// OMARCHY_LANGUAGE_FILE) and loads Omarchy's own shell and menu catalogs for
// it. Read-only: WHORL never writes the language file.
Item {
  id: root

  readonly property string omarchyPath: Quickshell.env("OMARCHY_PATH") || "/usr/share/omarchy"
  readonly property string configHome: Quickshell.env("XDG_CONFIG_HOME") || (Quickshell.env("HOME") + "/.config")
  readonly property string languagePath: Quickshell.env("OMARCHY_LANGUAGE_FILE") || (root.configHome + "/omarchy/language")
  property string language: "en"
  property var shellStrings: ({})
  property var menuCatalog: ({})

  // Called on every open so a language switch is picked up even if the
  // file watcher missed the file being created.
  function refresh() {
    languageFile.reload()
  }

  FileView {
    id: languageFile
    path: root.languagePath
    watchChanges: true
    printErrors: false
    onLoaded: root.language = WhorlStrings.normalizeLanguage(text())
    onLoadFailed: root.language = "en"
    onFileChanged: reload()
  }

  FileView {
    path: root.language === "en" ? "" : root.omarchyPath + "/default/i18n/" + root.language + "/shell.json"
    watchChanges: true
    printErrors: false
    onLoaded: root.shellStrings = WhorlStrings.parseCatalog(text())
    onLoadFailed: root.shellStrings = ({})
    onPathChanged: if (!path) root.shellStrings = ({})
    onFileChanged: reload()
  }

  FileView {
    path: root.language === "en" ? "" : root.omarchyPath + "/default/i18n/" + root.language + "/menu.json"
    watchChanges: true
    printErrors: false
    onLoaded: root.menuCatalog = WhorlStrings.parseCatalog(text())
    onLoadFailed: root.menuCatalog = ({})
    onPathChanged: if (!path) root.menuCatalog = ({})
    onFileChanged: reload()
  }
}
