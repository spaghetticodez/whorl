import Quickshell
import QtQuick

ShellRoot {
  id: root
  property bool requested: false
  property int stage: 0
  property bool rapidSecondAccepted: false
  ConfigStore { id: store }
  UsageStore { id: usageStore }
  CatalogCache { id: cacheStore }


  Timer {
    interval: 80
    running: true
    repeat: true
    onTriggered: {
      var scenario = Quickshell.env("WHORL_TEST_SCENARIO")
      if (scenario === "fresh") {
        if (root.stage === 0 && cacheStore.loaded) {
          store.save({ pinned: ["fresh.desktop"] })
          usageStore.record("fresh.desktop")
          usageStore.record("fresh.desktop")
          cacheStore.save({ version: 1, fingerprint: "fresh", entries: [] })
          root.stage = 1
        } else if (root.stage > 0 && ++root.stage > 8 && store.pendingConfig === null) {
          console.log("FRESH finished", store.saveError.length === 0)
          Qt.quit()
        }
        return
      }
      if (scenario === "matrix") {
        if (root.stage === 0
            && store.config.pinned[0] === "seed.desktop"
            && usageStore.usage["seed.desktop"].count === 2
            && cacheStore.loaded) {
          store.save({ pinned: ["rapid-first.desktop"], hidden: ["exact-hidden.desktop"] })
          root.rapidSecondAccepted = store.save({ pinned: ["rapid-second.desktop"] })
          usageStore.record("seed.desktop")
          cacheStore.save({ version: 1, fingerprint: "fixture", entries: [
            { id: "seed.desktop", name: "Seed", icon: "fixture-icon" }
          ] })
          root.stage = 1
          return
        }
        if (root.stage === 1 && store.pendingConfig === null
            && store.config.pinned[0] === "rapid-first.desktop"
            && store.config.hidden[0] === "exact-hidden.desktop"
            && usageStore.usage["seed.desktop"].count === 3) {
          console.log("CONFIG_STORE_MATRIX READY_WATCH rapidSecondAccepted="
                      + root.rapidSecondAccepted)
          root.stage = 2
          return
        }
        if (root.stage === 2 && store.warned && usageStore.warned
            && store.config.pinned[0] === "rapid-first.desktop"
            && usageStore.usage["seed.desktop"].count === 3) {
          console.log("CONFIG_STORE_MATRIX INVALID_RETAINED")
          root.stage = 3
          return
        }
        if (root.stage === 3 && !store.warned && !usageStore.warned
            && store.config.pinned[0] === "external-good.desktop"
            && usageStore.usage["external-good.desktop"].count === 7) {
          console.log("CONFIG_STORE_MATRIX VALID_RELOADED")
          root.stage = 4
          return
        }
        if (root.stage === 4 && store.warned && usageStore.warned
            && store.config.pinned[0] === "external-good.desktop"
            && usageStore.usage["external-good.desktop"].count === 7) {
          console.log("CONFIG_STORE_MATRIX NULL_RETAINED")
          root.stage = 5
          store.save({ pinned: ["local-race.desktop"], hidden: ["race-hidden.desktop"] })
          console.log("CONFIG_STORE_MATRIX RACE_PENDING")
          return
        }
        if (root.stage === 5 && store.pendingConfig === null) {
          const raceOk = store.config.pinned[0] === "local-race.desktop"
            && store.config.hidden[0] === "race-hidden.desktop"
          console.log("CONFIG_STORE_MATRIX " + (raceOk ? "PASS" : "FAIL")
                      + " racePin=" + store.config.pinned[0])
          Qt.quit()
        }
        return
      }
      if (scenario === "retry") {
        if (root.stage === 0 && store.config.pinned[0] === "seed.desktop") {
          root.stage = 1
          store.save({ pinned: ["retry.desktop"] })
          return
        }
        if (root.stage === 1 && store.pendingConfig === null && store.saveError.length > 0) {
          console.log("CONFIG_STORE_RETRY READY")
          root.stage = 2
          return
        }
        if (root.stage === 2 && store.config.pinned[0] === "retry-trigger.desktop") {
          root.stage = 3
          store.save({ pinned: ["retry.desktop"] })
          return
        }
        if (root.stage === 3 && store.pendingConfig === null
            && store.config.pinned[0] === "retry.desktop" && store.saveError.length === 0) {
          console.log("CONFIG_STORE_RETRY PASS")
          Qt.quit()
        }
        return
      }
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
        const expectedFailure = Quickshell.env("WHORL_TEST_FAILURE") === "1"
        const valid = expectedFailure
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
