import Quickshell
import QtQuick
import "SpiralModel.js" as SpiralModel

ShellRoot {
  Timer {
    interval: 1
    running: true
    onTriggered: {
      var rows = [{ id: "notes", name: "笔记" }, { id: "calc", name: "Calculator" }]
      var matches = SpiralModel.filterAndRank(rows, "笔记", {}, {})
      var before = SpiralModel.normalizeConfig({ pinned: ["keep"] })
      var rejected = SpiralModel.parseConfigText("null", before)
      var ok = matches.length === 1 && matches[0].id === "notes"
        && !rejected.ok && rejected.value.pinned[0] === "keep"
      console.log("MODEL_RUNTIME_TEST " + (ok ? "PASS" : "FAIL"))
      Qt.quit()
    }
  }
  Timer {
    interval: 3000
    running: true
    onTriggered: { console.log("MODEL_RUNTIME_TEST TIMEOUT"); Qt.quit() }
  }
}
