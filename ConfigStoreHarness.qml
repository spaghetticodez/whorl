import Quickshell
import QtQuick

ShellRoot {
  id: root
  property bool requested: false
  ConfigStore { id: store }

  Timer {
    interval: 80
    running: true
    repeat: true
    onTriggered: {
      if (Quickshell.env("WHORL_TEST_RELOAD") === "1") {
        if (store.config.pinned[0] === "test.desktop") {
          console.log("CONFIG_STORE_TEST PASS reload")
          Qt.quit()
        }
        return
      }
      if (!root.requested) {
        root.requested = true
        store.save({ pinned: ["test.desktop"] })
      } else if (store.pendingConfig === null) {
        var expectedFailure = Quickshell.env("WHORL_TEST_FAILURE") === "1"
        var valid = expectedFailure
          ? store.config.pinned.length === 0 && store.saveError.length > 0
          : store.config.pinned[0] === "test.desktop" && store.saveError.length === 0
        console.log("CONFIG_STORE_TEST " + (valid ? "PASS" : "FAIL")
                    + " expectedFailure=" + expectedFailure
                    + " pins=" + store.config.pinned.length
                    + " saveError=" + store.saveError)
        Qt.quit()
      }
    }
  }

  Timer {
    interval: 4000
    running: true
    onTriggered: {
      console.log("CONFIG_STORE_TEST TIMEOUT")
      Qt.quit()
    }
  }
}
