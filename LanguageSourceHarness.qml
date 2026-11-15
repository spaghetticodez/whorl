import Quickshell
import QtQuick
import "SpiralModel.js" as SpiralModel
import "WhorlStrings.js" as WhorlStrings

// Host-only check of LanguageSource with real FileViews. The test runner
// points OMARCHY_LANGUAGE_FILE at a private file it rewrites between phases.
ShellRoot {
  id: harness
  property int phase: 0

  LanguageSource { id: source }

  function report(name, ok) {
    console.log("LANGUAGE_SOURCE_TEST " + name + " " + (ok ? "PASS" : "FAIL"))
  }

  Timer {
    interval: 400
    running: true
    repeat: true
    onTriggered: {
      var labels = SpiralModel.coreGateLabels(WhorlStrings.buildStrings(source.language,
        source.shellStrings, SpiralModel.coreMenuLabels(source.menuCatalog)))
      if (harness.phase === 0) {
        harness.report("initial-et", source.language === "et" && labels.install === "Paigalda"
          && source.shellStrings["common.search"] === "Otsi...")
        console.log("LANGUAGE_SOURCE_READY de")
      } else if (harness.phase === 2) {
        source.refresh()
      } else if (harness.phase === 3) {
        harness.report("switch-de", source.language === "de" && labels.install === "Installieren")
        console.log("LANGUAGE_SOURCE_READY missing")
      } else if (harness.phase === 5) {
        source.refresh()
      } else if (harness.phase === 6) {
        harness.report("missing-en", source.language === "en" && labels.install === "Install"
          && Object.keys(source.menuCatalog).length === 0)
        Qt.quit()
      }
      harness.phase++
    }
  }
  Timer { interval: 8000; running: true; onTriggered: { console.log("LANGUAGE_SOURCE_TEST TIMEOUT"); Qt.quit() } }
}
