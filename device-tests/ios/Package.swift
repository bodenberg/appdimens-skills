// swift-tools-version: 5.9
import PackageDescription

let package = Package(
    name: "DeviceTests",
    platforms: [.iOS(.v17)],
    // A library product gives Xcode the scheme `DeviceTests`; a package with only tests has none.
    products: [.library(name: "DeviceTests", targets: ["DeviceScreens"])],
    dependencies: [
        // The dependency line the skill writes (the repository has no version tag yet).
        .package(url: "https://github.com/bodenberg/appdimens-ios", branch: "main"),
    ],
    targets: [
        .target(name: "DeviceScreens", dependencies: [.product(name: "AppDimensDynamic", package: "appdimens-ios")]),
        .testTarget(name: "DeviceTests", dependencies: ["DeviceScreens"] + ["AppDimensDynamic", "AppDimensFluid", "AppDimensPercent", "AppDimensPower", "AppDimensLogarithmic", "AppDimensInterpolated", "AppDimensDiagonal", "AppDimensPerimeter", "AppDimensFit", "AppDimensFill", "AppDimensDensity"].map { .product(name: $0, package: "appdimens-ios") }),
    ]
)
