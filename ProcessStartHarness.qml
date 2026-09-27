import Quickshell
import Quickshell.Io
import QtQuick
import "SpiralModel.js" as SpiralModel

ShellRoot {
  id: root
  property string pending: "missing"
  property int starts: 0
  property int phase: 0

  Process {
    id: probe
    running: false
    command: ["/no-such-whorl-test-executable"]
    onStarted: {
      var result = SpiralModel.confirmActionStart(root.pending)
      root.pending = result.pending
      root.starts += result.recordId ? 1 : 0
    }
  }

  Timer {
    interval: 120
    running: true
    repeat: true
    onTriggered: {
      if (root.phase === 0) {
        probe.running = true
        root.phase = 1
      } else if (root.phase === 1) {
        if (root.starts !== 0) {
          console.log("PROCESS_START_TEST FAIL missing started")
          Qt.quit()
          return
        }
        root.pending = "present"
        probe.command = ["/usr/bin/true"]
        probe.running = true
        root.phase = 2
      } else {
        console.log("PROCESS_START_TEST " + (root.starts === 1 && root.pending === "" ? "PASS" : "FAIL"))
        Qt.quit()
      }
    }
  }
}
