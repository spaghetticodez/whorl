import Quickshell.Io
import QtQuick

Item {
  id: root
  required property string store
  property string active: ""
  property string queued: ""
  readonly property bool busy: active !== "" || queued !== ""
  signal saved()
  signal failed()

  // Each snapshot includes all previous changes. Serialize writes and keep
  // only the newest waiting snapshot; never mutate stdin mid-flight.
  function save(text) {
    root.queued = text
    root.startNext()
  }

  function startNext() {
    if (root.active || !root.queued || writer.running) return
    root.active = root.queued
    root.queued = ""
    writer.stdinEnabled = true
    writer.running = true
  }

  function finish(ok) {
    if (!root.active) return
    root.active = ""
    if (ok) root.saved()
    else root.failed()
    Qt.callLater(root.startNext)
  }

  Process {
    id: writer
    command: ["/usr/bin/python3", "-I", "-S",
              decodeURIComponent(Qt.resolvedUrl("tools/private_save.py").toString().replace(/^file:\/\//, "")), root.store]
    onStarted: {
      writer.write(root.active)
      writer.stdinEnabled = false
    }
    onExited: (code, status) => root.finish(code === 0 && status === 0)
    onRunningChanged: if (!running) Qt.callLater(function() {
      if (!writer.running && root.active) root.finish(false)
    })
  }
}
