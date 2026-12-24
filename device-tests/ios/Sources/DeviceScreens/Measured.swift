import SwiftUI

/// Sizes of the nodes marked with `.measured(name)`, in points.
@MainActor enum Measured { static var sizes: [String: CGRect] = [:] }

extension View {
    func measured(_ name: String) -> some View {
        background(GeometryReader { g in
            Color.clear.onAppear { Measured.sizes[name] = g.frame(in: .global) }
        })
    }
}
