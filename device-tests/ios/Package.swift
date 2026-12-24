// swift-tools-version: 5.9
import PackageDescription

let package = Package(
    name: "DeviceTests",
    platforms: [.iOS(.v17)],
    dependencies: [
        // The dependency line the skill writes (the repository has no version tag yet).
        .package(url: "https://github.com/bodenberg/appdimens-ios", branch: "main"),
    ],
    targets: [
        .testTarget(name: "DeviceTests", dependencies: ["AppDimensDynamic", "AppDimensFluid", "AppDimensPercent", "AppDimensPower", "AppDimensLogarithmic", "AppDimensInterpolated", "AppDimensDiagonal", "AppDimensPerimeter", "AppDimensFit", "AppDimensFill", "AppDimensDensity"].map { .product(name: $0, package: "appdimens-ios") }),
    ]
)
