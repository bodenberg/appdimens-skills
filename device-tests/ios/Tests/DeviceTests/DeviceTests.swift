import SwiftUI
import UIKit
import XCTest
import AppDimensDensity
import AppDimensDiagonal
import AppDimensDynamic
import AppDimensFill
import AppDimensFit
import AppDimensFluid
import AppDimensInterpolated
import AppDimensLogarithmic
import AppDimensPercent
import AppDimensPerimeter
import AppDimensPower

/// Sizes of the nodes marked with `.measured(name)`, in points.
@MainActor enum Measured { static var sizes: [String: CGRect] = [:] }

extension View {
    func measured(_ name: String) -> some View {
        background(GeometryReader { g in
            Color.clear.onAppear { Measured.sizes[name] = g.frame(in: .global) }
        })
    }
}

/// Records real sizes; device-tests/check.mjs compares them with the kit.
@MainActor final class DeviceTests: XCTestCase {
    private func emit(_ window: UIWindow, _ fields: [String: Any]) {
        var o = fields
        o["platform"] = "ios"
        o["w"] = Double(window.bounds.width)
        o["h"] = Double(window.bounds.height)
        o["dpi"] = Double(AppDimens.configuration.displayScale) * 160
        let data = try! JSONSerialization.data(withJSONObject: o, options: [.sortedKeys])
        print("ADRESULT " + String(data: data, encoding: .utf8)!)
    }

    private func window(_ w: CGFloat, _ h: CGFloat) -> UIWindow {
        let window = UIWindow(frame: CGRect(x: 0, y: 0, width: w, height: h))
        AppDimens.update(.current(window: window))
        return window
    }

    func testTokens() {
        for (w, h) in [(393.0, 852.0), (375.0, 667.0), (440.0, 956.0), (820.0, 1180.0), (852.0, 393.0)] {
            let win = window(w, h)
            let tokens: [(String, CGFloat)] = [
                ("sdp", 16.sdp), ("hdp", 16.hdp), ("wdp", 16.wdp), ("sdpa", 16.sdpa), ("asdp", 16.asdp), ("ahdp", 16.ahdp), ("asdpa", 16.asdpa),
                ("fsdp", 16.fsdp), ("psdp", 16.psdp), ("pwsdp", 16.pwsdp), ("isdp", 16.isdp), ("logsdp", 16.logsdp), ("dgsdp", 16.dgsdp),
                ("prsdp", 16.prsdp), ("ftsdp", 16.ftsdp), ("flsdp", 16.flsdp), ("dsdp", 16.dsdp), ("ssp", 16.ssp), ("assp", 16.assp),
            ]
            for (name, value) in tokens { emit(win, ["token": name, "base": 16, "value": Double(value)]) }
        }
    }

    /// Eval c13: SwiftUI screen designed on 393 × 852, laid out in a real window.
    func testProfileHeader() {
        let win = window(393, 852)
        win.rootViewController = UIHostingController(rootView: ProfileHeader(name: "Alex", email: "alex@example.com").measured("header").appDimens())
        win.isHidden = false
        win.layoutIfNeeded()
        RunLoop.main.run(until: Date().addingTimeInterval(1))
        let s = Measured.sizes
        guard let avatar = s["avatar"], let name = s["name"], let header = s["header"] else { return XCTFail("nothing measured: \(s)") }
        for (node, design, value) in [
            ("avatar", 64, avatar.width), ("gap", 16, name.minX - avatar.maxX), ("vertical padding", 12, avatar.minY - header.minY),
        ] as [(String, Int, CGFloat)] {
            emit(win, ["screen": "c13 header", "name": node, "design": design, "value": Double(value), "tol": 0.35])
        }
        // The full screen (List, toggles) only has to render.
        win.rootViewController = UIHostingController(rootView: SettingsView().appDimens())
        win.layoutIfNeeded()
        RunLoop.main.run(until: Date().addingTimeInterval(1))
        XCTAssertFalse(win.rootViewController!.view.subviews.isEmpty)
    }
}
