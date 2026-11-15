import Quickshell
import QtQuick
import "SpiralModel.js" as SpiralModel
import "WhorlStrings.js" as WhorlStrings

ShellRoot {
  Timer {
    interval: 1
    running: true
    onTriggered: {
      var rows = [{ id: "notes", name: "笔记" }, { id: "calc", name: "Calculator" }]
      var matches = SpiralModel.filterAndRank(rows, "笔记", {}, {})
      var before = SpiralModel.normalizeConfig({ pinned: ["keep"] })
      var rejected = SpiralModel.parseConfigText("null", before)
      var et = WhorlStrings.buildStrings("et", { "common.search": "Otsi..." },
        SpiralModel.coreMenuLabels({ install: { label: "Paigalda" } }))
      var de = WhorlStrings.buildStrings("de", { "common.search": "Suchen..." }, {})
      var labels = SpiralModel.coreGateLabels(et)
      var ok = matches.length === 1 && matches[0].id === "notes"
        && !rejected.ok && rejected.value.pinned[0] === "keep"
        && WhorlStrings.tr(et, "state.noMatchesInSection", [labels.install, "ü"]) === "Menüüs Paigalda ei vasta otsingule „ü“ midagi · Esc tühjendab"
        && de["search.placeholder"] === "SUCHEN..."
        && SpiralModel.coreHotGates("paig", labels)[0] === "install"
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
